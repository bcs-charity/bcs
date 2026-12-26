# Twin gate — Cloudflare Pages (prepared 26 Dec 2026, not deployed)

Status: code prepared and tested locally. **Not enabled.** The twin still
serves from GitHub Pages, where `functions/` and `_headers` are inert
files and change nothing. No DNS change has been made. Enabling the gate
is a separate, deliberate step (see sequence below); until then nothing
about the live 123 Reg site, the twin hostname or email changes.

## What the gate does once deployed to Cloudflare Pages

`functions/_middleware.js` runs before every static asset, so it gates
all routes: every page, `languages.html`, `admin/`, CSS/JS, images,
PDFs/documents, redirect stubs, `404.html`, and any future `/go/<form>`
route. `_headers` adds `X-Robots-Tag: noindex, nofollow` to all paths.

- Named credentials (e.g. Dave, Jon), individually revocable by editing
  the secret; bump `BCS_GATE_VERSION` to invalidate every session.
- Passwords stored only as PBKDF2-HMAC-SHA256 hashes in a Pages secret.
  Plaintext passwords never enter the repo, docs or chat.
- Signed, HttpOnly, Secure, SameSite=Lax session cookie (name, expiry,
  gate version only — no personal data). Default 30 days, max 90.
- Deep links return to the requested page after login; `next` is
  restricted to same-origin paths (no open redirect).
- Logout: `/__gate/logout`. Health check (no content): `/__gate/health`.
- Best-effort per-isolate login throttling (10 failures / 10 minutes
  per IP+name). Add Cloudflare rate-limit rules later if the zone moves.
- Only unauthenticated pass-through: `/.well-known/acme-challenge/*`
  for certificate issuance; it serves no twin content.

**Fail closed:** if `BCS_GATE_CREDENTIALS` or `BCS_GATE_SECRET` is
absent or malformed on Cloudflare, every route returns 503
"setup required" and no twin content is served. A misconfigured deploy
can never silently become public.

## Secrets to set in the Cloudflare Pages dashboard

Production (and Preview, if previews are used) environment variables,
marked as secrets:

- `BCS_GATE_CREDENTIALS` — comma-separated
  `name:pbkdf2$<iterations>$<salt-b64>$<hash-b64>` entries.
- `BCS_GATE_SECRET` — long random string (32+ characters), HMAC key.
- Optional: `BCS_GATE_VERSION` (default `1`),
  `BCS_GATE_TTL_DAYS` (default `30`, max `90`).

Generate one credential entry locally (password typed at the prompt,
never saved; paste only the printed hash entry into the dashboard):

```bash
node -e "const c=require('crypto'),r=require('readline').createInterface({input:process.stdin,output:process.stdout});r.question('Name (e.g. dave): ',n=>r.question('Password: ',p=>{const s=c.randomBytes(16),i=210000,h=c.pbkdf2Sync(p,s,i,32,'sha256');console.log(n.trim().toLowerCase()+':pbkdf2\$'+i+'\$'+s.toString('base64')+'\$'+h.toString('base64'));r.close()}))"
```

Generate `BCS_GATE_SECRET` with `openssl rand -base64 48` or equivalent.

## Enabling sequence (separate approval; not done here)

1. Record current DNS for `new.bereavementcareandsupport.co.uk`
   (type, target, TTL) and GitHub Pages settings for rollback.
2. Create the Cloudflare Pages project from `bcs-charity/bcs`,
   production branch `main`, no build command, output directory root.
   Set the gate secrets **before** first deploy is shared, or accept
   the fail-closed 503 until they are set.
3. Prove the gate on the `pages.dev` hostname and a preview URL:
   signed-out homepage, deep page, `languages.html`, `admin/`, a PDF,
   an image, CSS/JS — all must return the login page with no twin
   content. Wrong password rejected; Dave/Jon login, deep-link return,
   logout, cookie persistence on phone and PC.
4. Associate custom domain `new.bereavementcareandsupport.co.uk` in
   Pages, wait for certificate, then change **only** the `new` CNAME
   to `<project>.pages.dev`. Do not touch apex, www, MX or TXT records;
   live 123 Reg site and email are unaffected.
5. Re-test gate, admin Google sign-in and CMS publish/undo on the
   custom hostname.
6. Close the bypass: remove the GitHub Pages custom domain and
   unpublish/disable Pages for `bcs-charity/bcs` so the old
   `github.io` route no longer serves the twin. The public repo source
   remains visible unless visibility is changed later; never commit
   gate secrets or restricted Google Form responder URLs.
7. Rollback: point the `new` CNAME back to the recorded GitHub Pages
   target and re-enable Pages custom domain/HTTPS.

## Forms behind the gate

Gate protection covers the twin pages, not a Google Form responder URL
placed in the public repo. Charity forms stay `simulated` in
`functional.js` until Dave/Beans create charity-owned restricted forms
with proven notifications/viewers and TEST deletion. Then set that
form's mode to `google-form-link` or `google-form-embed` with the
charity URL (or an authenticated `/go/<form>` redirect) — see the
`FORM_CONFIG` comment in `functional.js`. The legacy `google-form`
mode is now an alias for the honest link pattern and can never claim
typed answers were sent.

## Contact-form required fields (parity choice, 26 Dec 2026)

The three contact forms disagreed (homepage required everything;
contact page required Name/Email/Phone; Get Help required Email/Phone
with Name optional). Aligned to the least-blocking consistent set:
**Name and Email required; Phone and Message optional** on all three.
Rationale: the office needs to know who is writing and one reply route;
requiring a phone number can block a bereaved person who cannot face a
call, and an empty message with a name/email is still a valid request
for contact. Labels/asterisks match the required attributes. This
matches the Google Forms design field set; Dave can tighten it later
if the office finds it needs phone numbers.
