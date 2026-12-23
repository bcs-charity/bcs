/* BCS CMS publish broker (Cloudflare Worker, free tier).
   Verifies the editor's Google ID token server-side, checks the allowlist,
   then commits to GitHub with a token that never reaches the browser.
   Secrets (wrangler secret put): GITHUB_TOKEN (fine-grained, bcs-charity/bcs
   only, Contents read/write). Vars: GOOGLE_CLIENT_ID, ALLOWLIST (comma
   separated), REPO, ALLOWED_ORIGIN.

   Routes:
     GET  /health          -> { ok: true }
     POST /publish         -> commit content/site.json, or create ONE new
                              top-level page (existing pages cannot be
                              overwritten through this route)
     POST /upload-picture  -> validate a new picture (magic bytes, size,
                              dimensions), give it a server-generated name
                              under assets/img/uploads/, and commit the
                              picture AND its reference in content/site.json
                              as a single atomic commit. Undoing the
                              reference (CMS "Undo the last change") is
                              enough to unpublish; the file stays in history.

   Security review: see cms-worker/README.md ("Security model" and
   "Picture upload"). Tests: cms-worker/worker.test.mjs (node --test). */

const ALLOWED_PATHS = [/^content\/site\.json$/, /^[a-z0-9-]+\.html$/];
const MEDIA_SLOTS = ['homeHero', 'homeListen', 'homeDonate'];
const MAX_PICTURE_BYTES = 5 * 1024 * 1024; // 5 MiB decoded
const MAX_PICTURE_DIMENSION = 6000;        // px per side
const MAX_PICTURE_PIXELS = 24 * 1000 * 1000;
const KNOWN_ORIGINS = ['https://frekland.github.io',
  'https://bcs-charity.github.io',
  'https://bereavementcareandsupport.co.uk',
  'https://www.bereavementcareandsupport.co.uk',
  'https://new.bereavementcareandsupport.co.uk'];

export default {
  async fetch(req, env) {
    // Custom-domain readiness: reflect only known editor origins. This is
    // CORS only; real security is the Google token + allowlist below.
    const reqOrigin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': KNOWN_ORIGINS.includes(reqOrigin)
        ? reqOrigin : (env.ALLOWED_ORIGIN || 'https://frekland.github.io'),
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const json = (obj, status) => new Response(JSON.stringify(obj),
      { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    const url = new URL(req.url);
    if (url.pathname === '/health') return json({ ok: true }, 200);
    if (url.pathname !== '/' && url.pathname !== '/publish' &&
        url.pathname !== '/upload-picture')
      return json({ error: 'Unknown route: ' + url.pathname }, 404);
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

    let body;
    try { body = await req.json(); } catch { return json({ error: 'Bad JSON' }, 400); }

    const auth = await authenticate(req, body, env);
    if (auth.error) return json({ error: auth.error }, auth.status);

    const gh = githubClient(env);
    if (gh.error) return json({ error: gh.error }, 500);

    if (url.pathname === '/upload-picture')
      return uploadPicture(body, auth.email, gh, json);
    return publish(body, auth.email, gh, json);
  },
};

/* Verify the Google ID token server-side and check the allowlist.
   The allowlist itself is unchanged: Dave and Jon only, from env. */
async function authenticate(req, body, env) {
  const header = req.headers.get('Authorization') || '';
  const idToken = header.startsWith('Bearer ') ? header.slice(7)
    : (body && body.idToken);
  if (!idToken || typeof idToken !== 'string')
    return { error: 'missing token', status: 401 };
  // Signature/expiry/audience are checked by Google's tokeninfo endpoint;
  // we additionally pin issuer, audience, expiry and verified email here.
  const infoRes = await fetch(
    'https://oauth2.googleapis.com/tokeninfo?id_token=' +
    encodeURIComponent(idToken));
  if (!infoRes.ok) return { error: 'Invalid sign-in', status: 401 };
  const info = await infoRes.json();
  if (info.aud !== env.GOOGLE_CLIENT_ID)
    return { error: 'Wrong audience', status: 401 };
  if (info.iss !== 'accounts.google.com' &&
      info.iss !== 'https://accounts.google.com')
    return { error: 'Wrong issuer', status: 401 };
  if (!info.exp || Number(info.exp) * 1000 < Date.now())
    return { error: 'Sign-in expired', status: 401 };
  if (info.email_verified !== 'true' && info.email_verified !== true)
    return { error: 'Email not verified', status: 401 };
  const allow = (env.ALLOWLIST || '').split(',')
    .map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!allow.includes((info.email || '').toLowerCase()))
    return { error: 'Not authorised', status: 403 };
  return { email: info.email.toLowerCase() };
}

function githubClient(env) {
  const repo = String(env.REPO || 'bcs-charity/bcs').trim()
    .replace(/^\/+|\/+$/g, '');
  const token = String(env.GITHUB_TOKEN || '').trim();
  if (!token) return { error: 'Worker is missing its GITHUB_TOKEN secret' };
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo))
    return { error: 'Worker REPO var is malformed: ' + repo };
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'bcs-cms-worker',
  };
  async function call(method, path, payload) {
    const res = await fetch('https://api.github.com/repos/' + repo + path, {
      method,
      headers: payload
        ? { ...headers, 'Content-Type': 'application/json' } : headers,
      body: payload ? JSON.stringify(payload) : undefined,
    });
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    return { ok: res.ok, status: res.status, data };
  }
  return { repo, call };
}

function ghFailure(json, res, stage, repo) {
  const detail = (res.data && res.data.message) || '';
  const hint = res.status === 404
    ? ' — GitHub returns 404 when the worker token cannot access ' + repo +
      ' or lacks Contents read/write on it; check the fine-grained token scope'
    : '';
  return json({ error: `GitHub ${stage} failed (${res.status})` +
    (detail ? ': ' + detail : '') + hint }, 502);
}

/* Existing route: publish content/site.json, or create a new page.
   Hardening (23 Dec 2026): an existing top-level .html page can no
   longer be overwritten through the broker — no CMS flow needs that
   (page edits go through site.json), and it stops a compromised editor
   account replacing e.g. index.html wholesale. */
async function publish(body, email, gh, json) {
  const { path, content, message } = body || {};
  if (!path || typeof content !== 'string')
    return json({ error: 'Missing fields' }, 400);
  if (!ALLOWED_PATHS.some(rx => rx.test(path)))
    return json({ error: 'Path not allowed' }, 403);
  if (content.length > 200000) return json({ error: 'Too large' }, 413);

  const api = '/contents/' + path.split('/').map(encodeURIComponent).join('/');
  let sha;
  const cur = await gh.call('GET', api + '?ref=main');
  if (cur.ok) sha = cur.data.sha;
  else if (cur.status !== 404 || path === 'content/site.json')
    return ghFailure(json, cur, 'read of ' + path, gh.repo);
  if (sha && path.endsWith('.html'))
    return json({ error: 'That page already exists. Edit it with the ' +
      'pencils instead of creating it again.' }, 409);

  const put = await gh.call('PUT', api, {
    message: (String(message || 'CMS publish').slice(0, 200)) + ` (${email})`,
    content: btoa(unescape(encodeURIComponent(content))),
    branch: 'main', ...(sha ? { sha } : {}),
  });
  if (!put.ok) return ghFailure(json, put, 'publish of ' + path, gh.repo);
  return json({ ok: true, commit: put.data.commit && put.data.commit.sha }, 200);
}

/* ---------------- picture upload ---------------- */

async function uploadPicture(body, email, gh, json) {
  const alt = typeof (body && body.alt) === 'string'
    ? body.alt.replace(/\s+/g, ' ').trim() : '';
  if (alt.length < 3 || alt.length > 300 || /[<>]/.test(alt))
    return json({ error: 'Please describe the picture in a few words ' +
      '(for people who cannot see it).' }, 400);

  const target = validateTarget(body && body.target);
  if (!target)
    return json({ error: 'That picture slot is not recognised.' }, 400);

  const bytes = decodeBase64(body && body.dataBase64);
  if (!bytes)
    return json({ error: 'The picture did not arrive properly. ' +
      'Please try again.' }, 400);
  if (bytes.length === 0 || bytes.length > MAX_PICTURE_BYTES)
    return json({ error: 'That picture is too large (over 5 MB). ' +
      'Please choose a smaller one.' }, 413);

  // Type is decided by the file's own magic bytes, never by the name or
  // type the browser claims. SVG/GIF/AVIF are deliberately not accepted:
  // SVG can carry script, and the site needs none of them.
  const kind = sniffImage(bytes);
  if (!kind)
    return json({ error: 'That file is not a JPEG, PNG or WebP picture.' }, 415);
  const dims = imageDimensions(bytes, kind);
  if (!dims || dims.width < 1 || dims.height < 1 ||
      dims.width > MAX_PICTURE_DIMENSION ||
      dims.height > MAX_PICTURE_DIMENSION ||
      dims.width * dims.height > MAX_PICTURE_PIXELS)
    return json({ error: 'That picture has unusual dimensions and ' +
      'cannot be used.' }, 415);

  // Server-generated name: the client's filename is only a hint for the
  // readable part, slugified to [a-z0-9-]; no path can be influenced.
  const path = 'assets/img/uploads/' + pictureName(body.filename, alt, kind.ext);

  // Base everything on the current head so a concurrent publish is
  // either included or makes the ref update fail safely (never a
  // silent overwrite).
  const ref = await gh.call('GET', '/git/ref/heads/main');
  if (!ref.ok) return ghFailure(json, ref, 'read of main branch', gh.repo);
  const headSha = ref.data.object.sha;
  const head = await gh.call('GET', '/git/commits/' + headSha);
  if (!head.ok) return ghFailure(json, head, 'read of latest commit', gh.repo);

  const siteFile = await gh.call('GET',
    '/contents/content/site.json?ref=' + headSha);
  if (!siteFile.ok)
    return ghFailure(json, siteFile, 'read of content/site.json', gh.repo);
  let site;
  try {
    site = JSON.parse(decodeURIComponent(escape(
      atob(String(siteFile.data.content).replace(/\n/g, '')))));
  } catch {
    return json({ error: 'The website words file could not be read.' }, 502);
  }
  if (target.type === 'media') {
    site.media = site.media || {};
    site.media[target.slot] = { src: path, alt };
  } else {
    site.inline = site.inline || {};
    site.inline[target.page] = site.inline[target.page] || {};
    site.inline[target.page][target.key] = { src: path, alt };
  }
  const siteText = JSON.stringify(site, null, 2) + '\n';

  const imgBlob = await gh.call('POST', '/git/blobs',
    { content: body.dataBase64.replace(/\s/g, ''), encoding: 'base64' });
  if (!imgBlob.ok) return ghFailure(json, imgBlob, 'picture upload', gh.repo);
  const siteBlob = await gh.call('POST', '/git/blobs', {
    content: btoa(unescape(encodeURIComponent(siteText))),
    encoding: 'base64',
  });
  if (!siteBlob.ok) return ghFailure(json, siteBlob, 'words upload', gh.repo);

  const tree = await gh.call('POST', '/git/trees', {
    base_tree: head.data.tree.sha,
    tree: [
      { path, mode: '100644', type: 'blob', sha: imgBlob.data.sha },
      { path: 'content/site.json', mode: '100644', type: 'blob',
        sha: siteBlob.data.sha },
    ],
  });
  if (!tree.ok) return ghFailure(json, tree, 'commit preparation', gh.repo);

  const commit = await gh.call('POST', '/git/commits', {
    message: 'CMS picture upload: ' + path.split('/').pop() + ` (${email})`,
    tree: tree.data.sha,
    parents: [headSha],
  });
  if (!commit.ok) return ghFailure(json, commit, 'commit', gh.repo);

  const update = await gh.call('PATCH', '/git/refs/heads/main',
    { sha: commit.data.sha, force: false });
  if (!update.ok)
    return json({ error: 'Someone else published at the same moment. ' +
      'Nothing was overwritten — please try again.' }, 409);

  return json({ ok: true, commit: commit.data.sha, path, src: path, alt }, 200);
}

function validateTarget(t) {
  if (!t || typeof t !== 'object') return null;
  if (t.type === 'media' && MEDIA_SLOTS.includes(t.slot))
    return { type: 'media', slot: t.slot };
  if (t.type === 'inline' &&
      typeof t.page === 'string' && /^[a-z0-9-]+\.html$/.test(t.page) &&
      typeof t.key === 'string' && t.key.length <= 300 &&
      /^[a-z][a-z0-9]*:\d+(\/[a-z][a-z0-9]*:\d+)*$/.test(t.key))
    return { type: 'inline', page: t.page, key: t.key };
  return null;
}

function decodeBase64(s) {
  if (typeof s !== 'string' || !s) return null;
  const clean = s.replace(/\s/g, '');
  // Reject early on encoded size so a huge body is not decoded first.
  if (clean.length > Math.ceil(MAX_PICTURE_BYTES * 4 / 3) + 4)
    return new Uint8Array(MAX_PICTURE_BYTES + 1);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return null;
  try {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch { return null; }
}

function sniffImage(b) {
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff &&
      b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9)
    return { type: 'jpeg', ext: 'jpg' };
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 33 && png.every((v, i) => b[i] === v) &&
      ascii(b, 12, 4) === 'IHDR' &&
      ascii(b, b.length - 8, 4) === 'IEND')
    return { type: 'png', ext: 'png' };
  if (b.length >= 21 && ascii(b, 0, 4) === 'RIFF' &&
      ascii(b, 8, 4) === 'WEBP' &&
      ['VP8 ', 'VP8L', 'VP8X'].includes(ascii(b, 12, 4)) &&
      riffSize(b) === b.length - 8)
    return { type: 'webp', ext: 'webp' };
  return null;
}

function ascii(b, off, len) {
  let s = '';
  for (let i = 0; i < len && off + i < b.length; i++)
    s += String.fromCharCode(b[off + i]);
  return s;
}
function riffSize(b) {
  return b[4] | (b[5] << 8) | (b[6] << 16) | (b[7] << 24);
}
function be32(b, off) {
  return ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) |
    b[off + 3]) >>> 0;
}

function imageDimensions(b, kind) {
  if (kind.type === 'png')
    return { width: be32(b, 16), height: be32(b, 20) };
  if (kind.type === 'webp') {
    const chunk = ascii(b, 12, 4);
    if (chunk === 'VP8X' && b.length >= 30)
      return {
        width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)),
        height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)),
      };
    if (chunk === 'VP8L' && b.length >= 25) {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
    }
    if (chunk === 'VP8 ' && b.length >= 30)
      return {
        width: (b[26] | (b[27] << 8)) & 0x3fff,
        height: (b[28] | (b[29] << 8)) & 0x3fff,
      };
    return null;
  }
  // JPEG: walk segments to the start-of-frame marker.
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf &&
        marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return { height: (b[i + 5] << 8) | b[i + 6],
               width: (b[i + 7] << 8) | b[i + 8] };
    if (marker === 0xda) return null; // scan data before any frame header
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2) return null;
    i += 2 + len;
  }
  return null;
}

function pictureName(filename, alt, ext) {
  const hint = String(filename || '').split(/[\\/]/).pop()
    .replace(/\.[a-z0-9]+$/i, '') || alt;
  const slug = hint.toLowerCase().normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
    .replace(/-+$/, '') || 'picture';
  const now = new Date();
  const date = now.getUTCFullYear() +
    String(now.getUTCMonth() + 1).padStart(2, '0') +
    String(now.getUTCDate()).padStart(2, '0');
  const rand = new Uint8Array(6);
  crypto.getRandomValues(rand);
  const suffix = [...rand].map(v => v.toString(16).padStart(2, '0')).join('');
  return `${date}-${slug}-${suffix}.${ext}`;
}
