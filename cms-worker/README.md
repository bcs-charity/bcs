# BCS CMS — switching on secure Google sign-in publishing

The admin page (`/admin/`) works today in local preview mode, and can
publish with a personal GitHub token pasted into the tab. For Dave to
publish with **only his Google sign-in** (no GitHub account, no token),
two one-time setup steps are needed. Neither can be done from the static
site itself, because GitHub Pages cannot hold secrets or verify sign-ins.

## 1. Google OAuth client ID (5 minutes, Jon)
1. console.cloud.google.com → create/select a project.
2. APIs & Services → OAuth consent screen: External, app name
   "Bereavement Care website editor", your email as contact. No scopes
   beyond the defaults (openid, email, profile).
3. Credentials → Create credentials → OAuth client ID → Web application.
4. Authorised JavaScript origins: `https://frekland.github.io`,
   `https://new.bereavementcareandsupport.co.uk` and
   `https://bcs-charity.github.io` (add the real domain origin later
   if the site moves).
5. Copy the client ID into `admin/config.js` → `googleClientId`.

## 2. Publish broker (Cloudflare Worker, free)
1. Create a fine-grained GitHub token: only repository `bcs-charity/bcs` (resource owner:
   the `bcs-charity` organisation),
   Contents: Read and write, nothing else. Expiry 1 year (diary the renewal).
2. Deploy `worker.js` as a Cloudflare Worker (dashboard paste or wrangler).
3. Set vars: `GOOGLE_CLIENT_ID` (same as above),
   `ALLOWLIST=davescott121@gmail.com,jlscott.uk@gmail.com`,
   `REPO=bcs-charity/bcs`,
   `ALLOWED_ORIGIN=https://new.bereavementcareandsupport.co.uk`.
4. Set secret: `GITHUB_TOKEN` = the token from step 1.
5. Put the worker URL into `admin/config.js` → `brokerUrl`, push, done.

After that: Dave signs in with Google, edits, previews, publishes. The
worker re-verifies his identity and allowlist on every publish, restricts
writes to `content/site.json` and new top-level pages, and the GitHub
token never reaches any browser. Every publish is a commit, so undo and
full history come free.

## Security model
- Allowlist (both editors, equal privileges): davescott121@gmail.com,
  jlscott.uk@gmail.com. Enforced server-side in the worker; the admin
  page check is only a UI gate.
- No passwords, no user database, no shared secrets in the repo.
- The GitHub token lives only as the Worker secret `GITHUB_TOKEN`,
  scoped to this one repository, Contents read/write, nothing else.
  Redeploying the Worker must preserve bindings/secrets
  (`keep_bindings`) and never read the secret value back.
- Every request re-verifies the Google ID token with Google
  (signature/expiry via tokeninfo) and pins audience, issuer, expiry
  and verified email before the allowlist check. CORS origin
  reflection is not a security control and is not relied on.
- Writes are fenced: `content/site.json`, creation of a new top-level
  page (existing pages cannot be overwritten through the broker), and
  picture upload below. Nothing else in the repo is reachable, even
  with a valid editor sign-in.
- Known limits, accepted for a two-editor charity site: no rate
  limiting beyond Cloudflare/Google/GitHub platform limits (an attacker
  still needs a valid allowlisted Google sign-in first); a compromised
  editor Google account can publish content/pictures until removed
  from the allowlist — every publish is a named commit, so it is
  visible and undoable; tokeninfo is a network call to Google per
  publish (fine at this scale).

## Picture upload (`POST /upload-picture`, added 23 Dec 2026)

Used by Advanced → Change a picture (homepage slots) and by the pencil
editor on any picture. The editor previews the picture in context
first; nothing is live until they confirm.

- Same authentication and allowlist as publishing. Signed-out and
  non-allowlist requests are rejected before any GitHub call.
- Alt text is required (3–300 characters) and stored with the
  reference; the UI enforces it too, but the worker is the authority.
- Type is decided by magic bytes, never by filename or claimed MIME
  type. Only JPEG, PNG and WebP are accepted, with structural checks
  (JPEG end marker, PNG IHDR/IEND, WebP RIFF size/chunk). SVG is
  refused (it can carry script); GIF/AVIF are refused (not needed).
  The stored extension comes from the detected type.
- Size cap 5 MiB decoded (rejected on encoded length before decoding
  where possible); dimension caps 6000px per side and 24 megapixels,
  parsed from the image header, against decompression-bomb images.
- The stored name is server-generated:
  `assets/img/uploads/YYYYMMDD-<slug>-<12 hex>.<ext>`. The client
  filename only hints the slug (basename, `[a-z0-9-]` only); no path
  traversal or overwrite of an existing file is possible.
- The target is validated: one of the three homepage media slots, or
  an inline override for a top-level page with a structural key
  matching `tag:index(/tag:index)*`. The client cannot choose the
  stored path or write arbitrary site.json content — the worker reads
  the current `content/site.json` from the current head, sets only
  that one reference, and commits picture + reference as ONE atomic
  commit (Git Data API: blobs → tree → commit → non-force ref update).
  A concurrent publish makes the ref update fail with a safe 409
  instead of being overwritten.
- Undo: CMS "Undo the last change" (or pencil Undo publish) restores
  the previous site.json, removing the reference. The uploaded file
  remains in the repo/history as an orphan; it is not linked from the
  site. Periodic tidy-up of orphans is a Jon job, not Dave's.
- The browser shrinks pictures to max 1600px and re-encodes them
  before upload, which strips EXIF/GPS metadata from phone photos.
  That is a privacy/size convenience only — a hand-crafted request
  bypassing the browser still faces every server-side check above,
  but could retain EXIF in a ≤5 MiB JPEG; editors are trusted for
  content, and this is documented rather than hidden.
- Tests: `node --test cms-worker/worker.test.mjs` (15 tests, mocked
  Google/GitHub: signed-out, non-allowlist, wrong audience, missing
  alt, renamed executable/SVG/GIF, oversize, absurd dimensions,
  traversal targets/names, atomic commit shape, concurrent-publish
  409, publish fencing, existing-page overwrite refusal).
