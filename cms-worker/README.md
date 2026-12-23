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
- Until the worker is live, publishing requires a personal fine-grained
  GitHub token kept only in the browser tab (sessionStorage).
