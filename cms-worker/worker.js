/* BCS CMS publish broker (Cloudflare Worker, free tier).
   Verifies the editor's Google ID token server-side, checks the allowlist,
   then commits to GitHub with a token that never reaches the browser.
   Secrets (wrangler secret put): GITHUB_TOKEN (fine-grained, frekland/bcs
   only, Contents read/write). Vars: GOOGLE_CLIENT_ID, ALLOWLIST (comma
   separated), REPO, ALLOWED_ORIGIN. */
const ALLOWED_PATHS = [/^content\/site\.json$/, /^[a-z0-9-]+\.html$/];

export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || 'https://frekland.github.io',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const json = (obj, status) => new Response(JSON.stringify(obj),
      { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true }, 200);
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

    let body;
    try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
    const { path, content, message } = body || {};
    const auth = req.headers.get('Authorization') || '';
    const idToken = auth.startsWith('Bearer ') ? auth.slice(7) : (body && body.idToken);
    if (!idToken) return json({ error: 'missing token' }, 401);
    if (!path || typeof content !== 'string')
      return json({ error: 'Missing fields' }, 400);
    if (!ALLOWED_PATHS.some(rx => rx.test(path)))
      return json({ error: 'Path not allowed' }, 403);
    if (content.length > 200000) return json({ error: 'Too large' }, 413);

    // Verify Google ID token (signature/expiry via Google's tokeninfo).
    const infoRes = await fetch(
      'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
    if (!infoRes.ok) return json({ error: 'Invalid sign-in' }, 401);
    const info = await infoRes.json();
    if (info.aud !== env.GOOGLE_CLIENT_ID) return json({ error: 'Wrong audience' }, 401);
    if (info.email_verified !== 'true' && info.email_verified !== true)
      return json({ error: 'Email not verified' }, 401);
    const allow = (env.ALLOWLIST || '').split(',').map(s => s.trim().toLowerCase());
    if (!allow.includes((info.email || '').toLowerCase()))
      return json({ error: 'Not authorised' }, 403);

    const repo = env.REPO || 'frekland/bcs';
    const api = `https://api.github.com/repos/${repo}/contents/${path}`;
    const ghHeaders = {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'bcs-cms-worker',
    };
    let sha;
    const cur = await fetch(api + '?ref=main', { headers: ghHeaders });
    if (cur.ok) sha = (await cur.json()).sha;

    const put = await fetch(api, {
      method: 'PUT', headers: { ...ghHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: (message || 'CMS publish') + ` (${info.email})`,
        content: btoa(unescape(encodeURIComponent(content))),
        branch: 'main', ...(sha ? { sha } : {}),
      }),
    });
    if (!put.ok) return json({ error: 'GitHub publish failed: ' + put.status }, 502);
    const result = await put.json();
    return json({ ok: true, commit: result.commit && result.commit.sha }, 200);
  },
};
