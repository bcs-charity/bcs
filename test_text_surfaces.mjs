// BCS text translation surfaces (26 Dec 2026): draft wizards, leaflet,
// knowledge-pack shell, shared no-translators wording, Azure audio.
// Run from repo root: node test_text_surfaces.mjs
import fs from 'fs';

let fail = 0;
const check = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++; };
const read = (p) => fs.readFileSync(p, 'utf8');
const esc = (s) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');

const consolidated = JSON.parse(read('docs/translations/text-translations-consolidated-2026-12-26.json'));
check('consolidated source is 191x7 draft', consolidated.source_items === 191 &&
  consolidated.translations_count === 1337 && consolidated.status === 'draft-native-unchecked');

const win = {};
new Function('window', read('assets/text-surfaces-data.js'))(win);
const langs = ['en', 'ro', 'gu', 'pa', 'ta', 'ur', 'pl', 'ar'];
check('data has en + 7 languages x 191 items, all non-empty',
  langs.every(l => win.BCS_TEXT[l] && Object.keys(win.BCS_TEXT[l]).length === 191 &&
    Object.values(win.BCS_TEXT[l]).every(v => typeof v === 'string' && v.trim().length > 0)));
check('data matches consolidated translations exactly',
  consolidated.languages.every(l => Object.entries(consolidated.translations)
    .every(([k, v]) => win.BCS_TEXT[l][k] === v[l])));

const engine = read('assets/text-surfaces.js');
const portal = read('languages.html');
check('portal mounts text surfaces + scripts, still noindex',
  portal.includes('id="textSurfaces"') && portal.includes('assets/text-surfaces-data.js?v=1') &&
  portal.includes('assets/text-surfaces.js?v=2') && portal.includes('name="robots" content="noindex"'));
check('no storage/sending/analytics in engine',
  !/localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|document\.cookie/.test(engine));
check('no autoplay', !/autoplay/.test(engine) && engine.includes('data-audio'));
check('placeholders resolved to real values in engine',
  engine.includes("phone: '020 8427 5720'") && engine.includes("charity_number: '1157002'") &&
  engine.includes('The Lodge, 64 Pinner Rd, Harrow HA1 4HZ') &&
  engine.includes('admin@bereavementcareandsupport.co.uk'));
check('crisis English authoritative with numbers',
  engine.includes('The English wording is authoritative') && engine.includes('116 123') &&
  engine.includes('85258') && engine.includes('0800 1111'));
check('all four wizards + leaflet + knowledge + shared present',
  ['dropin', 'children', 'support_us', 'supporting_someone'].every(id => engine.includes(id + ': {')) &&
  engine.includes('leafletHtml') && engine.includes('knowledgeHtml') && engine.includes('sharedHtml'));
check('leaflet download + print shell', engine.includes('data-leaflet-download') &&
  engine.includes('data-leaflet-print') && portal.includes('body.print-leaflet'));

// Render each language with a DOM stub and drive wizard clicks.
function renderLang(code) {
  const el = { innerHTML: '', scrollIntoView() {} };
  let clickHandler = null;
  const documentStub = {
    getElementById: (id) => id === 'textSurfaces' ? el :
      { innerHTML: '', scrollIntoView() {}, textContent: '' },
    addEventListener: (ev, fn) => { if (ev === 'click') clickHandler = fn; },
    createElement: () => ({}), head: { appendChild() {} },
    body: { classList: { add() {}, remove() {} } }
  };
  const windowStub = { BCS_TEXT: win.BCS_TEXT };
  new Function('window', 'document', 'location', 'Audio', 'URL', 'Blob', engine)(
    windowStub, documentStub, { hash: '#' + code }, function () {}, URL, Blob);
  const click = (dataset) => clickHandler({
    target: { closest: () => ({ dataset, hasAttribute: () => false, textContent: '' }) }
  });
  return { html: () => el.innerHTML, click };
}

for (const code of langs) {
  const r = renderLang(code);
  let h = r.html();
  const draft = win.BCS_TEXT[code]['shared.draft'];
  check(code + ' renders draft label + shared no-translators + 4 wizards + leaflet + knowledge',
    h.includes(esc(draft)) && h.includes(esc(win.BCS_TEXT[code]['shared.english_service'])) &&
    ['ts-dropin', 'ts-children', 'ts-support_us', 'ts-supporting_someone', 'ts-leaflet', 'ts-knowledge', 'ts-crisis']
      .every(id => h.includes('id="' + id + '"')));
  check(code + ' no unresolved placeholders rendered', !/\{(phone|charity_number|address|email|website)\}/.test(h));
  // drop-in: Monday -> groups incl. Mill Hill/Uxbridge, not Wealdstone-only Thursday
  r.click({ wiz: 'dropin', val: 'monday' });
  h = r.html();
  check(code + ' dropin Monday ending lists Monday groups + bring-translator wording',
    h.includes('Mill Hill') && h.includes('Uxbridge Footprints') &&
    h.includes(esc(win.BCS_TEXT[code]['dropin.bring_translator'])));
  // children: school + referral -> consent/referral fields
  r.click({ wiz: 'children', val: 'school' });
  r.click({ wiz: 'children', val: 'referral' });
  h = r.html();
  check(code + ' children referral ending has consent + no-surname + language wording',
    h.includes(esc(win.BCS_TEXT[code]['children.parent_consent'])) &&
    h.includes(esc(win.BCS_TEXT[code]['children.no_child_surname'])) &&
    h.includes(esc(win.BCS_TEXT[code]['children.language_children'])));
  // support us: donate -> once
  r.click({ wiz: 'support_us', val: 'donate' });
  r.click({ wiz: 'support_us', val: 'once' });
  h = r.html();
  check(code + ' support-us donate ending no-pressure + donate button',
    h.includes(esc(win.BCS_TEXT[code]['support_us.no_pressure'])) &&
    h.includes(esc(win.BCS_TEXT[code]['support_us.donate_button'])));
  // supporting someone: friend + urgent -> safety + English crisis
  r.click({ wiz: 'supporting_someone', val: 'friend' });
  r.click({ wiz: 'supporting_someone', val: 'urgent' });
  h = r.html();
  check(code + ' supporting urgent ending safety + English-authoritative crisis',
    h.includes(esc(win.BCS_TEXT[code]['supporting_someone.safety'])) &&
    h.includes('The English wording is authoritative'));
  // back/restart work
  r.click({ restart: 'dropin' });
  check(code + ' restart returns dropin to day question',
    r.html().includes(win.BCS_TEXT[code]['dropin.q_day']));
}

// Audio: 8 language files x 7 surfaces, valid MP3 data URIs.
const surfaces = ['shared', 'dropin', 'children', 'support_us', 'supporting_someone', 'leaflet', 'knowledge_pack'];
for (const code of langs) {
  const w2 = {};
  new Function('window', read('assets/audio-text-' + code + '.js'))(w2);
  const clips = w2.BCS_AUDIO[code];
  check(code + ' audio has 7 valid mp3 clips', surfaces.every(s => {
    const uri = clips[s];
    if (!uri || !uri.startsWith('data:audio/mpeg;base64,')) return false;
    const buf = Buffer.from(uri.split(',')[1], 'base64');
    return buf.length > 50000 && (buf[0] === 0xff || buf.slice(0, 3).toString() === 'ID3');
  }));
}

// Welcome Listen: lazy Azure clips en + 7, draft label, toggle/single playback.
check('welcome audio lazy-loaded, no eager script, draft label, pause state',
  !portal.includes('<script src="assets/audio-p2-data.js"></script>') &&
  portal.includes("sc.src='assets/audio-p2-data.js?v=1'") &&
  portal.includes('Draft audio — native speaker not checked yet.') &&
  portal.includes('aria-pressed="false" onclick="playWelcome(this)"') &&
  portal.includes('⏸') && portal.includes('bcsStopAudio') && portal.includes('bcsStopSpeech'));
check('all Listen controls share single-playback state, second press pauses',
  engine.includes('window.__BCS_AUDIO_STATE') && portal.includes('window.__BCS_AUDIO_STATE') &&
  engine.includes('st.audio.paused') && engine.includes('stopSpeech(); stopAudio();') &&
  engine.includes("setBtn(btn, label, true)") && engine.includes('restoreAudioBtn'));
{
  const w3 = {};
  new Function('window', read('assets/audio-p2-data.js'))(w3);
  check('welcome audio has en + 7 valid mp3 clips', langs.every(code => {
    const uri = w3.P2_AUDIO[code];
    if (!uri || !uri.startsWith('data:audio/mpeg;base64,')) return false;
    const buf = Buffer.from(uri.split(',')[1], 'base64');
    return buf.length > 150000 && (buf[0] === 0xff || buf.slice(0, 3).toString() === 'ID3');
  }));
}

// RTL in-page switch: hashchange reload must not restore LTR horizontal
// scroll into RTL (view shifted sideways, right edge clipped on phone).
check('RTL switch resets horizontal scroll, preserves vertical via history state',
  portal.includes('html,body{overflow-x:hidden;overflow-x:clip;max-width:100%}') &&
  portal.includes("history.replaceState({bcsLangY:window.scrollY},'')") &&
  portal.includes("history.scrollRestoration='manual'") &&
  portal.includes('window.scrollTo(0,y)') &&
  portal.indexOf('bcsLangY') < portal.indexOf('<style>'));

// Dave/Jon 26 Dec: three spare Get help start boxes removed from portal;
// wizard entry, crisis route and phone fallback must remain.
check('three Get help start boxes removed, wizard/crisis/fallback preserved',
  !portal.includes('<h2>${t[18]}</h2>') &&
  !portal.includes('[[19,20],[21,22],[23,24]]') &&
  portal.includes('<section class="card wizard" id="wizard"') &&
  portal.includes('116 123') && portal.includes('85258') && portal.includes('0800 1111') &&
  portal.includes('tel:+442084275720'));

console.log(fail ? `\n${fail} FAILURES` : '\nALL PASS');
process.exit(fail ? 1 : 0);
