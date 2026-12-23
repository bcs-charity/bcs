/* BCS CMS publish broker (Cloudflare Worker, free tier).
   Verifies the editor's Google ID token server-side, checks the allowlist,
   then commits to GitHub with a token that never reaches the browser.
   Secrets (wrangler secret put): GITHUB_TOKEN (fine-grained, bcs-charity/bcs
   only, Contents read/write). Vars: GOOGLE_CLIENT_ID, ALLOWLIST (comma
   separated), REPO, ALLOWED_ORIGIN. */
const ALLOWED_PATHS = [/^content\/site\.json$/, /^[a-z0-9-]+\.html$/];

export default {
  async fetch(req, env) {
    // Custom-domain readiness: reflect only known editor origins. This is
    // CORS only; real security is the Google token + allowlist below.
    // NOTE: editing this file does not redeploy the Worker. The trial
    // subdomain origin was added 23 Dec 2026; Google OAuth origins must
    // also list it for CMS sign-in there.
    const knownOrigins = ['https://frekland.github.io',
      'https://bcs-charity.github.io',
      'https://bereavementcareandsupport.co.uk',
      'https://www.bereavementcareandsupport.co.uk',
      'https://new.bereavementcareandsupport.co.uk'];
    const reqOrigin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': knownOrigins.includes(reqOrigin)
        ? reqOrigin : (env.ALLOWED_ORIGIN || 'https://frekland.github.io'),
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const json = (obj, status) => new Response(JSON.stringify(obj),
      { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true }, 200);
    if (url.pathname !== '/' && url.pathname !== '/publish')
      return json({ error: 'Unknown route: ' + url.pathname }, 404);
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

    const repo = String(env.REPO || 'bcs-charity/bcs').trim().replace(/^\/+|\/+$/g, '');
    const ghToken = String(env.GITHUB_TOKEN || '').trim();
    if (!ghToken) return json({ error: 'Worker is missing its GITHUB_TOKEN secret' }, 500);
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo))
      return json({ error: 'Worker REPO var is malformed: ' + repo }, 500);
    const api = `https://api.github.com/repos/${repo}/contents/` +
      path.split('/').map(encodeURIComponent).join('/');
    const ghHeaders = {
      Authorization: `Bearer ${ghToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'bcs-cms-worker',
    };
    const ghError = async (res, stage) => {
      let detail = '';
      try { detail = (await res.json()).message || ''; } catch {}
      const hint = res.status === 404
        ? ' — GitHub returns 404 when the worker token cannot access ' + repo +
          ' or lacks Contents read/write on it; check the fine-grained token scope'
        : '';
      return json({ error: `GitHub ${stage} failed (${res.status})` +
        (detail ? ': ' + detail : '') + hint }, 502);
    };
    let sha;
    const cur = await fetch(api + '?ref=main', { headers: ghHeaders });
    if (cur.ok) sha = (await cur.json()).sha;
    else if (cur.status !== 404 || path === 'content/site.json')
      return ghError(cur, 'read of ' + path);

    const put = await fetch(api, {
      method: 'PUT', headers: { ...ghHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: (message || 'CMS publish') + ` (${info.email})`,
        content: btoa(unescape(encodeURIComponent(content))),
        branch: 'main', ...(sha ? { sha } : {}),
      }),
    });
    if (!put.ok) return ghError(put, 'publish of ' + path);
    const result = await put.json();
    return json({ ok: true, commit: result.commit && result.commit.sha }, 200);
  },
};
