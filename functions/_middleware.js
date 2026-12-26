/* Bereavement Care twin gate — Cloudflare Pages Functions middleware.
 *
 * INERT on GitHub Pages (which ignores functions/): the twin keeps
 * serving exactly as before until it is deployed to Cloudflare Pages.
 * On Cloudflare this runs before every static asset, so it gates all
 * routes: pages, languages.html, admin/, CSS/JS, images, PDFs,
 * redirect stubs, 404 and any future /go/<form> route.
 *
 * FAIL CLOSED: if the gate secrets are absent or malformed on
 * Cloudflare, every route returns 503 "setup required" and no twin
 * content is served. There is no public fallback.
 *
 * Required Pages environment secrets (dashboard only, never in repo):
 *   BCS_GATE_CREDENTIALS  named credentials, comma-separated:
 *                         name:pbkdf2$<iterations>$<salt-b64>$<hash-b64>
 *                         e.g. dave:pbkdf2$210000$....$....,jon:pbkdf2$...
 *                         Generate with the command in docs/gate-cloudflare-pages.md.
 *   BCS_GATE_SECRET       long random string; HMAC key for the session cookie.
 * Optional:
 *   BCS_GATE_VERSION      bump to invalidate all existing cookies (default "1").
 *   BCS_GATE_TTL_DAYS     session length in days (default 30, max 90).
 *
 * Session: signed HttpOnly Secure SameSite=Lax cookie holding only
 * credential name, expiry and gate version. Logout at /__gate/logout.
 * Deep links return to the requested page after login; `next` is
 * restricted to same-origin paths so it cannot become an open redirect.
 * The only unauthenticated pass-through is the ACME challenge path,
 * which certificate issuance may need and which serves no content.
 */

const COOKIE = 'bcs_gate';
const LOGIN_PATH = '/__gate/login';
const LOGOUT_PATH = '/__gate/logout';
const HEALTH_PATH = '/__gate/health';
const MAX_TTL_DAYS = 90;

// Best-effort per-isolate login throttling. Not durable across isolates;
// add Cloudflare rate-limit rules later if the DNS zone moves.
const attempts = new Map();

function b64urlEncode(bytes) {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') +
    '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function b64Decode(str) {
  const bin = atob(str);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
const enc = new TextEncoder();
const dec = new TextDecoder();

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function parseCredentials(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const out = new Map();
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const idx = trimmed.indexOf(':');
    if (idx < 1) return null;
    const name = trimmed.slice(0, idx).trim().toLowerCase();
    const spec = trimmed.slice(idx + 1).trim();
    const m = spec.match(/^pbkdf2\$(\d+)\$([A-Za-z0-9+/=]+)\$([A-Za-z0-9+/=]+)$/);
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(name) || !m) return null;
    const iterations = Number(m[1]);
    if (!Number.isInteger(iterations) || iterations < 50000 || iterations > 2000000) return null;
    let salt, hash;
    try { salt = b64Decode(m[2]); hash = b64Decode(m[3]); } catch { return null; }
    if (salt.length < 12 || hash.length < 32) return null;
    out.set(name, { iterations, salt, hash });
  }
  return out.size ? out : null;
}

export function gateConfig(env) {
  const credentials = parseCredentials(env && env.BCS_GATE_CREDENTIALS);
  const secret = env && env.BCS_GATE_SECRET;
  if (!credentials || !secret || typeof secret !== 'string' || secret.length < 32) return null;
  let ttlDays = Number((env && env.BCS_GATE_TTL_DAYS) || 30);
  if (!Number.isFinite(ttlDays) || ttlDays < 1) ttlDays = 30;
  ttlDays = Math.min(ttlDays, MAX_TTL_DAYS);
  return {
    credentials,
    secret,
    version: String((env && env.BCS_GATE_VERSION) || '1'),
    ttlSeconds: Math.floor(ttlDays * 86400),
  };
}

async function pbkdf2(password, salt, iterations, length) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, length * 8);
  return new Uint8Array(bits);
}

export async function verifyPassword(cfg, name, password) {
  const cred = cfg.credentials.get(String(name || '').trim().toLowerCase());
  // Derive against a dummy salt for unknown names so timing does not
  // reveal which credential names exist.
  const salt = cred ? cred.salt : enc.encode('bcs-gate-dummy-salt');
  const iterations = cred ? cred.iterations : 210000;
  const derived = await pbkdf2(String(password || ''), salt, iterations, 32);
  if (!cred) return false;
  return timingSafeEqual(derived, cred.hash.subarray(0, 32));
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

export async function makeCookieValue(cfg, name, nowSeconds) {
  const payload = [name, nowSeconds + cfg.ttlSeconds, cfg.version].join('|');
  const sig = await hmac(cfg.secret, payload);
  return b64urlEncode(enc.encode(payload)) + '.' + b64urlEncode(sig);
}

export async function verifyCookieValue(cfg, value, nowSeconds) {
  if (!value || typeof value !== 'string') return null;
  const dot = value.indexOf('.');
  if (dot < 1) return null;
  let payload, sig;
  try {
    payload = dec.decode(b64urlDecode(value.slice(0, dot)));
    sig = b64urlDecode(value.slice(dot + 1));
  } catch { return null; }
  const expected = await hmac(cfg.secret, payload);
  if (!timingSafeEqual(sig, expected)) return null;
  const parts = payload.split('|');
  if (parts.length !== 3) return null;
  const [name, expRaw, version] = parts;
  if (version !== cfg.version) return null;
  if (!cfg.credentials.has(name)) return null;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= nowSeconds) return null;
  return name;
}

export function safeNext(raw) {
  if (!raw || typeof raw !== 'string') return '/';
  let decoded;
  try { decoded = decodeURIComponent(raw); } catch { return '/'; }
  // Same-origin absolute path only: no scheme, no //host, no backslash
  // tricks, no control characters, never back to the gate itself.
  if (!decoded.startsWith('/') || decoded.startsWith('//') ||
      decoded.includes('\\') || /[\u0000-\u001f]/.test(decoded) ||
      decoded.startsWith('/__gate/')) return '/';
  return decoded;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function gateHeaders(extra) {
  return Object.assign({
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  }, extra || {});
}

function loginPage(next, error, status) {
  const html = '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex, nofollow">' +
    '<title>Bereavement Care — private preview</title>' +
    '<style>body{font-family:Arial,sans-serif;margin:0;background:#f4f6f1;color:#1b1b1b}' +
    'main{max-width:420px;margin:10vh auto;padding:28px;background:#fff;border-radius:12px;' +
    'box-shadow:0 8px 30px rgba(0,0,0,.12)}label{display:block;margin:16px 0 6px;font-weight:700}' +
    'input{width:100%;box-sizing:border-box;padding:12px;font:inherit;border:1px solid #999;border-radius:8px}' +
    'button{width:100%;margin-top:20px;padding:14px;font:inherit;font-weight:700;border:0;' +
    'border-radius:999px;background:#14512a;color:#fff;cursor:pointer}' +
    '.err{color:#8b0000;font-weight:700}</style></head><body><main>' +
    '<h1>Bereavement Care</h1><p>This is a private preview of the new website. ' +
    'Please sign in to continue.</p>' +
    (error ? '<p class="err" role="alert">' + escapeHtml(error) + '</p>' : '') +
    '<form method="post" action="' + LOGIN_PATH + '">' +
    '<input type="hidden" name="next" value="' + escapeHtml(next) + '">' +
    '<label for="u">Name</label><input id="u" name="username" autocomplete="username" required>' +
    '<label for="p">Password</label><input id="p" name="password" type="password" ' +
    'autocomplete="current-password" required>' +
    '<button type="submit">Sign in</button></form>' +
    '<p>Need bereavement support now? Call <a href="tel:02084275720">020 8427 5720</a> ' +
    'or visit <a href="https://bereavementcareandsupport.co.uk/">bereavementcareandsupport.co.uk</a>.</p>' +
    '</main></body></html>';
  return new Response(html, {
    status: status || 401,
    headers: gateHeaders({ 'Content-Type': 'text/html; charset=utf-8' }),
  });
}

function setupRequired() {
  return new Response(
    'Bereavement Care private preview: gate setup required. ' +
    'No content is served until BCS_GATE_CREDENTIALS and BCS_GATE_SECRET ' +
    'are configured as Cloudflare Pages secrets.',
    { status: 503, headers: gateHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }) });
}

function readCookie(request) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0 && part.slice(0, idx).trim() === COOKIE) {
      return part.slice(idx + 1).trim();
    }
  }
  return null;
}

function throttled(key, nowMs) {
  const rec = attempts.get(key);
  if (!rec) return false;
  if (nowMs - rec.first > 10 * 60 * 1000) { attempts.delete(key); return false; }
  return rec.count >= 10;
}
function recordAttempt(key, nowMs) {
  const rec = attempts.get(key);
  if (!rec || nowMs - rec.first > 10 * 60 * 1000) attempts.set(key, { first: nowMs, count: 1 });
  else rec.count += 1;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  // Certificate issuance only; serves no twin content.
  if (path.startsWith('/.well-known/acme-challenge/')) return next();

  const cfg = gateConfig(env);
  if (!cfg) return setupRequired();

  const nowSeconds = Math.floor(Date.now() / 1000);

  if (path === HEALTH_PATH) {
    return new Response('ok', { status: 200, headers: gateHeaders({ 'Content-Type': 'text/plain' }) });
  }

  if (path === LOGOUT_PATH) {
    return new Response(null, {
      status: 303,
      headers: gateHeaders({
        Location: '/',
        'Set-Cookie': COOKIE + '=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax',
      }),
    });
  }

  if (path === LOGIN_PATH) {
    if (request.method !== 'POST') {
      return loginPage(safeNext(url.searchParams.get('next')), null, 401);
    }
    let form;
    try { form = await request.formData(); } catch {
      return loginPage('/', 'Please try again.', 400);
    }
    const name = String(form.get('username') || '').trim().toLowerCase();
    const password = String(form.get('password') || '');
    const dest = safeNext(String(form.get('next') || '/'));
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const throttleKey = ip + '|' + name;
    if (throttled(throttleKey, Date.now())) {
      return loginPage(dest, 'Too many attempts. Please wait a few minutes and try again.', 429);
    }
    const ok = await verifyPassword(cfg, name, password);
    if (!ok) {
      recordAttempt(throttleKey, Date.now());
      return loginPage(dest, 'That name or password was not recognised.', 401);
    }
    attempts.delete(throttleKey);
    const value = await makeCookieValue(cfg, name, nowSeconds);
    return new Response(null, {
      status: 303,
      headers: gateHeaders({
        Location: dest,
        'Set-Cookie': COOKIE + '=' + value + '; Path=/; Max-Age=' + cfg.ttlSeconds +
          '; HttpOnly; Secure; SameSite=Lax',
      }),
    });
  }

  const user = await verifyCookieValue(cfg, readCookie(request), nowSeconds);
  if (!user) {
    if (request.method === 'GET' || request.method === 'HEAD') {
      return loginPage(safeNext(path + url.search), null, 401);
    }
    return new Response('Sign in required.', {
      status: 401, headers: gateHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }),
    });
  }

  const response = await next();
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Cache-Control', 'private, no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(response.body, {
    status: response.status, statusText: response.statusText, headers,
  });
}
