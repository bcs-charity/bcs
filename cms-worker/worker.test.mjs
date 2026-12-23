// BCS CMS broker tests. Run: node --test cms-worker/worker.test.mjs
// Google tokeninfo and the GitHub API are mocked; no network, no secrets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';

const ENV = {
  GOOGLE_CLIENT_ID: 'test-client',
  ALLOWLIST: 'davescott121@gmail.com,jlscott.uk@gmail.com',
  REPO: 'bcs-charity/bcs',
  GITHUB_TOKEN: 'test-token-not-real',
  ALLOWED_ORIGIN: 'https://new.bereavementcareandsupport.co.uk',
};

// Minimal valid images (headers + terminators the broker checks).
function jpeg(width = 800, height = 600) {
  const b = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, ...Array(14).fill(0),
    0xff, 0xc0, 0x00, 0x11, 0x08, height >> 8, height & 255,
    width >> 8, width & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1,
    0xff, 0xd9];
  return Buffer.from(b).toString('base64');
}
function png(width = 10, height = 10) {
  const b = Buffer.alloc(45);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b);
  b.writeUInt32BE(13, 8); b.write('IHDR', 12);
  b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20);
  b.write('IEND', 37);
  return b.toString('base64');
}

let githubCalls;
function mockFetch({ email = 'jlscott.uk@gmail.com', aud = 'test-client',
                     tokenOk = true, refUpdateOk = true,
                     existingPage = false } = {}) {
  githubCalls = [];
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    const reply = (status, data) => ({
      ok: status >= 200 && status < 300, status,
      json: async () => data,
    });
    if (u.includes('oauth2.googleapis.com')) {
      if (!tokenOk) return reply(400, { error: 'invalid_token' });
      return reply(200, {
        aud, iss: 'https://accounts.google.com', email,
        email_verified: 'true',
        exp: String(Math.floor(Date.now() / 1000) + 3600),
      });
    }
    const path = u.replace('https://api.github.com/repos/bcs-charity/bcs', '');
    const body = opts.body ? JSON.parse(opts.body) : null;
    githubCalls.push({ method: opts.method || 'GET', path, body });
    if (path === '/git/ref/heads/main')
      return reply(200, { object: { sha: 'headsha' } });
    if (path === '/git/commits/headsha')
      return reply(200, { tree: { sha: 'treesha' } });
    if (path.startsWith('/contents/content/site.json?ref=headsha'))
      return reply(200, { sha: 'sitesha', content: Buffer.from(
        JSON.stringify({ media: {}, announcement: { text: 'hi' } }))
        .toString('base64') });
    if (path === '/git/blobs') return reply(201, { sha: 'blob-' + githubCalls.length });
    if (path === '/git/trees') return reply(201, { sha: 'newtree' });
    if (path === '/git/commits') return reply(201, { sha: 'newcommit' });
    if (path === '/git/refs/heads/main')
      return refUpdateOk ? reply(200, {}) : reply(422, { message: 'not fast forward' });
    if (path.startsWith('/contents/') && (opts.method || 'GET') === 'GET') {
      if (path.includes('.html') && existingPage)
        return reply(200, { sha: 'pagesha' });
      if (path.includes('content/site.json'))
        return reply(200, { sha: 'sitesha' });
      return reply(404, { message: 'Not Found' });
    }
    if (path.startsWith('/contents/') && opts.method === 'PUT')
      return reply(200, { commit: { sha: 'putcommit' } });
    return reply(500, { message: 'unexpected ' + path });
  };
}

async function call(path, body, token = 'good-token') {
  const res = await worker.fetch(new Request('https://worker.example' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(body),
  }), ENV);
  return { status: res.status, data: await res.json() };
}
const upload = (over = {}) => ({
  alt: 'Volunteers at the coffee morning',
  filename: 'coffee morning.jpg',
  dataBase64: jpeg(),
  target: { type: 'media', slot: 'homeHero' },
  ...over,
});

test('health is public, unknown routes 404', async () => {
  mockFetch();
  const res = await worker.fetch(
    new Request('https://worker.example/health'), ENV);
  assert.equal(res.status, 200);
  assert.equal((await call('/nope', {})).status, 404);
});

test('signed-out upload and publish are rejected 401', async () => {
  mockFetch();
  assert.equal((await call('/upload-picture', upload(), null)).status, 401);
  assert.equal((await call('/publish',
    { path: 'content/site.json', content: '{}' }, null)).status, 401);
  assert.equal(githubCalls.length, 0);
});

test('invalid Google token rejected 401', async () => {
  mockFetch({ tokenOk: false });
  assert.equal((await call('/upload-picture', upload())).status, 401);
});

test('non-allowlist Google account rejected 403, nothing committed', async () => {
  mockFetch({ email: 'someone.else@example.com' });
  const r = await call('/upload-picture', upload());
  assert.equal(r.status, 403);
  assert.equal(githubCalls.length, 0);
});

test('wrong audience rejected 401', async () => {
  mockFetch({ aud: 'other-app' });
  assert.equal((await call('/upload-picture', upload())).status, 401);
});

test('alt text is required', async () => {
  mockFetch();
  for (const alt of ['', '  ', 'x', undefined])
    assert.equal((await call('/upload-picture', upload({ alt }))).status, 400);
});

test('magic bytes decide type: renamed executable and SVG rejected', async () => {
  mockFetch();
  const exe = Buffer.from('MZ\x90\x00 not a picture').toString('base64');
  assert.equal((await call('/upload-picture',
    upload({ dataBase64: exe, filename: 'photo.jpg' }))).status, 415);
  const svg = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
  assert.equal((await call('/upload-picture',
    upload({ dataBase64: svg, filename: 'photo.svg' }))).status, 415);
  const gif = Buffer.from('GIF89a......').toString('base64');
  assert.equal((await call('/upload-picture',
    upload({ dataBase64: gif }))).status, 415);
  assert.equal(githubCalls.length, 0);
});

test('oversize picture rejected 413 before GitHub', async () => {
  mockFetch();
  const big = Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64');
  assert.equal((await call('/upload-picture',
    upload({ dataBase64: big }))).status, 413);
  assert.equal(githubCalls.length, 0);
});

test('absurd dimensions rejected', async () => {
  mockFetch();
  assert.equal((await call('/upload-picture',
    upload({ dataBase64: png(20000, 20000) }))).status, 415);
});

test('bad targets rejected (slot, traversal page, traversal key)', async () => {
  mockFetch();
  for (const target of [
    { type: 'media', slot: 'footer' },
    { type: 'inline', page: '../admin.html', key: 'img:1' },
    { type: 'inline', page: 'index.html', key: '../../etc' },
    { type: 'inline', page: 'index.html', key: 'img:1/../../x' },
    null, 'homeHero',
  ]) assert.equal((await call('/upload-picture', upload({ target }))).status, 400);
});

test('happy path: one atomic commit with picture + reference, safe name', async () => {
  mockFetch();
  const r = await call('/upload-picture', upload({
    filename: '../../../etc/passwd.jpg',
  }));
  assert.equal(r.status, 200);
  assert.match(r.data.path,
    /^assets\/img\/uploads\/\d{8}-passwd-[0-9a-f]{12}\.jpg$/);
  const tree = githubCalls.find(c => c.path === '/git/trees');
  assert.equal(tree.body.base_tree, 'treesha');
  assert.deepEqual(tree.body.tree.map(t => t.path).sort(),
    ['content/site.json', r.data.path].sort());
  const commit = githubCalls.find(c => c.path === '/git/commits');
  assert.deepEqual(commit.body.parents, ['headsha']);
  assert.match(commit.body.message, /jlscott\.uk@gmail\.com/);
  // site.json blob carries the reference + alt, other content preserved
  const blobs = githubCalls.filter(c => c.path === '/git/blobs');
  const site = JSON.parse(Buffer.from(blobs[1].body.content, 'base64').toString());
  assert.equal(site.media.homeHero.src, r.data.path);
  assert.equal(site.media.homeHero.alt, 'Volunteers at the coffee morning');
  assert.equal(site.announcement.text, 'hi');
  const ref = githubCalls.find(c => c.path === '/git/refs/heads/main');
  assert.equal(ref.body.force, false);
});

test('inline target writes inline override; PNG extension from magic', async () => {
  mockFetch();
  const r = await call('/upload-picture', upload({
    dataBase64: png(), filename: 'photo.jpg',
    target: { type: 'inline', page: 'training.html', key: 'section:2/div:0/img:1' },
  }));
  assert.equal(r.status, 200);
  assert.match(r.data.path, /\.png$/);
  const blobs = githubCalls.filter(c => c.path === '/git/blobs');
  const site = JSON.parse(Buffer.from(blobs[1].body.content, 'base64').toString());
  assert.equal(site.inline['training.html']['section:2/div:0/img:1'].src, r.data.path);
});

test('concurrent publish: ref update failure is a safe 409', async () => {
  mockFetch({ refUpdateOk: false });
  const r = await call('/upload-picture', upload());
  assert.equal(r.status, 409);
  assert.match(r.data.error, /Nothing was overwritten/);
});

test('publish site.json still works; paths fenced', async () => {
  mockFetch();
  const ok = await call('/publish',
    { path: 'content/site.json', content: '{"a":1}', message: 'CMS publish' });
  assert.equal(ok.status, 200);
  for (const path of ['admin/admin.js', 'assets/img/x.jpg', '../site.json',
                      'cms-worker/worker.js'])
    assert.equal((await call('/publish', { path, content: 'x' })).status, 403);
});

test('existing page cannot be overwritten; new page can be created', async () => {
  mockFetch({ existingPage: true });
  const r = await call('/publish', { path: 'index.html', content: '<html>' });
  assert.equal(r.status, 409);
  mockFetch({ existingPage: false });
  const created = await call('/publish',
    { path: 'coffee-morning.html', content: '<html>' });
  assert.equal(created.status, 200);
});
