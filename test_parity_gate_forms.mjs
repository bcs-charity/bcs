// BCS twin parity fixes (26 Dec 2026): honest form modes, contact
// required-field alignment, Advanced Personal Info link, no prototype
// routes/panels in the twin, and the Cloudflare Pages gate middleware.
// Run from repo root: node test_parity_gate_forms.mjs
import fs from 'fs';
import crypto from 'crypto';
import { onRequest, parseCredentials, gateConfig, verifyPassword,
         makeCookieValue, verifyCookieValue, safeNext } from './functions/_middleware.js';

let fail = 0;
const check = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++; };
const read = (p) => fs.readFileSync(p, 'utf8');

/* ---- forms: no false send, simulated default ---- */
const fn = read('functional.js');
check('no google-form false-send (window.open + done(true))',
  !/window\.open\(cfg\.googleFormUrl/.test(fn));
check('legacy google-form is honest link alias',
  fn.includes("cfg.mode === 'google-form-link' || cfg.mode === 'google-form'"));
check('link and embed modes implemented',
  fn.includes('google-form-embed') && fn.includes('embedded=true') &&
  fn.includes('sent only when you press Submit'));
check('all forms simulated with null URLs by default',
  (fn.match(/mode: 'simulated', googleFormUrl: null, endpoint: null/g) || []).length === 6);
check('simulated submit keeps typed answers (no reset in demo path)',
  fn.includes('Typed answers stay in the form'));
check('endpoint failure keeps answers and says so',
  fn.includes('Your answers are still in the form below'));
check('google URL validation restricts host/path or /go/ route',
  fn.includes("u.hostname === 'docs.google.com'") && fn.includes('/go\\/'));

/* ---- contact required alignment: Name* Email* only ---- */
for (const file of ['index.html', 'contact-us-1.html', 'how-we-can-help-you.html']) {
  const html = read(file);
  const form = html.match(/<form[^>]*data-sim-form="contact"[^>]*>(.*?)<\/form>/s)[1];
  const req = {};
  for (const m of form.matchAll(/<(?:input|textarea|select)([^>]*)>/g)) {
    const name = (m[1].match(/name="([^"]*)"/) || [])[1];
    if (name) req[name] = /\brequired\b/.test(m[1]);
  }
  check(file + ' contact required = Name+Email only',
    req.Name === true && req.Email === true && req.Phone === false && req.Message === false);
}

/* ---- Advanced Personal Info: direct Drive mirror, no advert warning ---- */
const api = read('advanced-personal-info.html');
const res = read('resources.html');
const drive = 'https://drive.google.com/file/d/10ZfTyV1RirKJlCOR_U409MAgE2sFSF3h/view?usp=share_link';
check('advert warning removed (button goes straight to Drive)',
  !api.includes('An advert may show first'));
check('both Advanced Personal Info occurrences use same Drive mirror',
  api.includes(drive) && res.includes(drive));

/* ---- no hidden Possible panels / prototype routes in twin ---- */
const index = read('index.html');
check('index has no possible-home panel', !index.includes('possible-home'));
check('index has no prototype links',
  !/possible-2|bcs-prototypes|design=possible/.test(index));
check('no prototype route files',
  !fs.existsSync('possible-2.html') && !fs.existsSync('possible.html') &&
  !fs.existsSync('prototype.html'));
const designJs = read('design.js');
check('design.js forces Original (Possible ignored on every host)',
  designJs.includes("return 'original';") &&
  designJs.includes('Design switcher retired'));

/* ---- gate middleware ---- */
const salt = crypto.randomBytes(16);
const hash = crypto.pbkdf2Sync('correct horse battery', salt, 210000, 32, 'sha256');
const creds = 'dave:pbkdf2$210000$' + salt.toString('base64') + '$' + hash.toString('base64');
const env = { BCS_GATE_CREDENTIALS: creds, BCS_GATE_SECRET: 'x'.repeat(48) };
const cfg = gateConfig(env);
check('valid env parses', !!cfg && cfg.credentials.has('dave'));
check('absent secrets fail closed (config null)', gateConfig({}) === null);
check('short secret rejected', gateConfig({ BCS_GATE_CREDENTIALS: creds, BCS_GATE_SECRET: 'short' }) === null);
check('malformed credentials rejected', parseCredentials('dave:plaintext') === null);
check('weak iterations rejected',
  parseCredentials('dave:pbkdf2$1000$' + salt.toString('base64') + '$' + hash.toString('base64')) === null);
check('correct password verifies', await verifyPassword(cfg, 'dave', 'correct horse battery'));
check('wrong password rejected', !(await verifyPassword(cfg, 'dave', 'wrong')));
check('unknown name rejected', !(await verifyPassword(cfg, 'mallory', 'correct horse battery')));

const now = Math.floor(Date.now() / 1000);
const cookie = await makeCookieValue(cfg, 'dave', now);
check('cookie verifies', (await verifyCookieValue(cfg, cookie, now)) === 'dave');
check('tampered cookie rejected',
  (await verifyCookieValue(cfg, cookie.slice(0, -2) + 'AA', now)) === null);
check('expired cookie rejected',
  (await verifyCookieValue(cfg, await makeCookieValue(cfg, 'dave', now - 40 * 86400), now)) === null);
const cfgV2 = gateConfig({ ...env, BCS_GATE_VERSION: '2' });
check('version bump invalidates cookie',
  (await verifyCookieValue(cfgV2, cookie, now)) === null);

check('safeNext keeps deep link', safeNext('/languages.html#ro') === '/languages.html#ro');
check('safeNext blocks open redirect', safeNext('//evil.example/') === '/' &&
  safeNext('https://evil.example/') === '/' && safeNext('/\\evil') === '/');
check('safeNext blocks gate loop', safeNext('/__gate/login') === '/');

const nextOk = async () => new Response('TWIN CONTENT', { status: 200 });
const call = (req, e = env) => onRequest({ request: req, env: e, next: nextOk });

// Fail closed without secrets: 503, no content.
let r = await call(new Request('https://new.example/'), {});
check('no secrets -> 503 setup required, no content',
  r.status === 503 && !(await r.text()).includes('TWIN CONTENT'));
// Unauthenticated deep link -> login page, no content, next preserved.
r = await call(new Request('https://new.example/languages.html'));
let body = await r.text();
check('unauthenticated -> 401 login, no twin content',
  r.status === 401 && body.includes('private preview') && !body.includes('TWIN CONTENT'));
check('login preserves deep-link next', body.includes('/languages.html'));
check('login page noindex + no-store',
  r.headers.get('x-robots-tag') === 'noindex, nofollow' &&
  r.headers.get('cache-control') === 'no-store');
// Assets/admin gated too.
for (const p of ['/admin/', '/assets/img/logo.png', '/assets/docs/x.pdf', '/functional.js', '/404.html']) {
  r = await call(new Request('https://new.example' + p));
  check('gated: ' + p, r.status === 401 && !(await r.text()).includes('TWIN CONTENT'));
}
// ACME pass-through.
r = await call(new Request('https://new.example/.well-known/acme-challenge/abc'), {});
check('ACME challenge passes through even unconfigured', r.status === 200);
// Wrong login.
const login = (u, p, nxt) => new Request('https://new.example/__gate/login', {
  method: 'POST', body: new URLSearchParams({ username: u, password: p, next: nxt }),
});
r = await call(login('dave', 'wrong', '/languages.html'));
check('wrong password -> 401 generic', r.status === 401 &&
  (await r.text()).includes('not recognised'));
// Correct login -> 303 to deep link + HttpOnly cookie.
r = await call(login('dave', 'correct horse battery', '/languages.html'));
const setCookie = r.headers.get('set-cookie') || '';
check('correct login -> 303 deep link', r.status === 303 &&
  r.headers.get('location') === '/languages.html');
check('session cookie HttpOnly Secure SameSite=Lax',
  setCookie.includes('HttpOnly') && setCookie.includes('Secure') &&
  setCookie.includes('SameSite=Lax') && setCookie.startsWith('bcs_gate='));
// Authenticated request passes with noindex/private headers.
const cookiePair = setCookie.split(';')[0];
r = await call(new Request('https://new.example/admin/', { headers: { Cookie: cookiePair } }));
check('authenticated -> content + noindex/private',
  r.status === 200 && (await r.text()) === 'TWIN CONTENT' &&
  r.headers.get('x-robots-tag') === 'noindex, nofollow' &&
  r.headers.get('cache-control') === 'private, no-store');
// Logout clears cookie.
r = await call(new Request('https://new.example/__gate/logout'));
check('logout clears cookie', r.status === 303 &&
  (r.headers.get('set-cookie') || '').includes('Max-Age=0'));
// Health reveals nothing.
r = await call(new Request('https://new.example/__gate/health'));
check('health ok, no content', r.status === 200 && (await r.text()) === 'ok');

check('_headers noindex for Cloudflare Pages',
  read('_headers').includes('X-Robots-Tag: noindex, nofollow'));


/* ---- phone-audit fixes (26 Dec 2026) ---- */
const css = read('styles.css');
check('banner consistent black on bright home+inner (v43)',
  css.includes('body:not(:has(.prod-hero)) .announce a#rotmsg{background:transparent!important;color:#000!important'));
check('mobile menu first row clears close button',
  css.includes('body.open header nav{padding-top:104px}'));
check('mobile chevrons enlarged', css.includes('.navitem>a .chev{font-size:26px'));
check('mobile open submenu forced visible',
  css.includes('body.open .navitem.open .dropdown{display:block!important}'));
check('long email addresses wrap', css.includes('a[href^="mailto:"]{overflow-wrap:anywhere'));
check('homepage message label visible', css.includes('.bc-field-label-ta{display:block}'));
check('loaded player keeps title + Drive fallback',
  fn.includes('bcs-player-title') && fn.includes('open it in Google Drive'));
check('upcoming events renumber after past items hide',
  fn.includes('Renumber visible Upcoming Events'));
check('Advanced form button same-tab (phone tap navigates)',
  !read('advanced-personal-info.html').includes('usp=share_link" target="_blank" rel="noopener">Get the form'));
const easy = [...read('index.html').matchAll(/easyfundraising\.org\.uk\/causes\/([a-z-]+)\//g)].map(m=>m[1]);
check('Easyfundraising links use known bcharrow cause',
  easy.length > 0 && easy.every(x => x === 'bcharrow'));

check('scrolled open-menu close always high contrast (no hover needed)',
  css.includes('body.open header.shrunk{background:transparent!important') &&
  css.includes('body.open header.shrunk .burger{color:#fff!important;background:#161616!important;border:2px solid #fff!important'));
check('homepage message label not duplicated by placeholder',
  !read('index.html').includes('placeholder="How can we help?"'));
check('player loading state signposted and cleared on load',
  fn.includes('bcs-player-loading') && fn.includes("box.setAttribute('aria-busy', 'true')") &&
  fn.includes("frame.addEventListener('load'"));

/* ---- v43 desktop + phone retest ---- */
check('burger close SVG+Close fixed pill (v44)', designJs.includes('viewBox="0 0 18 18"') && designJs.includes('>Close</span>') && designJs.includes('position:fixed!important;top:12px!important;right:12px!important;z-index:9999!important') && css.includes('body.open .burger{position:fixed!important'));
check('burger close no lone times glyph', !designJs.includes("open?'\\u00d7'"));
check('active nav by pathname', designJs.includes("'resources.html':'podcast'") && designJs.includes("'previous-conferences-1.html':'podcast'"));
check('shrunk header visual height + margin footprint', css.includes('header.shrunk{height:118px;margin-bottom:64px'));
check('anchor scroll-margin', css.includes('[id]{scroll-margin-top:200px}'));
check('dropdown fits desktop', css.includes('.dropdown{max-height:calc(100vh - 200px)'));
check('duplicate GET HELP hidden wide', css.includes('.navitem[data-nav="gethelp2"]{display:none!important}'));
check('hero one line wide', css.includes('.prod-hero h1{max-width:760px;width:auto;font-size:48px'));
check('contact labels visible not placeholder-only', css.includes('.bc-contact-form label,') && !read('contact-us-1.html').includes('placeholder='));
check('player hint persists after load', fn.includes('Player loaded') && !fn.includes('loading.parentNode.removeChild(loading)'));
check('referral hash opens form', fn.includes('Direct #referral-form load'));
check('advanced dedup + Drive warning', !read('advanced-personal-info.html').includes('This is your funeral') && read('advanced-personal-info.html').includes('opens a document in Google Drive'));
check('donate select not tap', read('you-can-donate-here-1.html').includes('Please select the green'));
check('editorial meta removed', !read('previous-events-1.html').includes('No day or venue'));
check('carousel no page scroll', read('previous-conferences-1.html').includes('t.scrollLeft=i*t.clientWidth'));
check('cache bust v46', read('index.html').includes('styles.css?v=46') && read('index.html').includes('design.js?v=38') && read('index.html').includes('functional.js?v=11'));
check('demo phone no-wrap', css.includes('.sim-demo-note a[href^="tel:"]{white-space:nowrap}'));
check('advanced title/h1/no top-nav underline', read('advanced-personal-info.html').includes('<title>Advanced Personal Information') && read('advanced-personal-info.html').includes('bc-page-h1') && designJs.includes("'advanced-personal-info.html':null") && !designJs.includes("'advanced-personal-info.html':'podcast'") && !designJs.includes("'advanced-personal-info.html':'gethelp'"));
check('video hint below not overlay, select wording', fn.includes('bcs-video-hint-below') && fn.includes('Select to play') && !fn.includes('Tap to play'));
check('donate exact button + new tab note', read('you-can-donate-here-1.html').includes('HERE\u201d button above (opens NowDonate in a new tab)'));
check('contact H1 in hero panel, one H1', (read('contact-us-1.html').match(/<h1/g)||[]).length===1 && read('contact-us-1.html').includes('bc-contact-hero-panel'));
check('contact hero tightened + panel visible phone', css.includes('.bc-contact-hero img{height:100%;min-height:360px;max-height:460px') && css.includes('.bc-contact-hero>div>div{display:flex}'));

console.log(fail ? '\n' + fail + ' FAILURES' : '\nAll checks passed');
process.exit(fail ? 1 : 0);
