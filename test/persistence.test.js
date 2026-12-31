'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, fakeStorage } = require('./harness');

const KEY = 'volleyro:state';
const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

// Play a few rallies, a sub and a rotation so there is real state to save.
function playSome(app) {
  app.click('log-win'); // side-out: rotate, now serving
  app.click('log-win');
  app.click('log-loss');
  app.sub('Setter', 'Opposite 2');
  app.click('toggle-log');
}

test('state is saved after a change and resumed on reload', () => {
  const storage = fakeStorage();
  const first = loadApp({ storage });
  playSome(first);
  const expected = {
    score: first.score(), mode: first.mode(), label: first.courtLabel(),
    court: first.court(), bench: first.bench(), log: first.log(), set: first.setLabel()
  };

  const second = loadApp({ storage });
  assert.equal(second.score(), expected.score);
  assert.equal(second.mode(), expected.mode);
  assert.equal(second.courtLabel(), expected.label);
  assert.deepEqual(second.court(), expected.court);
  assert.deepEqual(second.bench(), expected.bench);
  assert.deepEqual(second.log(), expected.log);
  assert.equal(second.setLabel(), expected.set);
  assert.equal(second.bannerShown(), true);
  assert.match(second.bannerText(), /Set 1, 2-1/);
});

test('log visibility and the selected player survive a reload', () => {
  const storage = fakeStorage();
  const first = loadApp({ storage });
  first.click('toggle-log');
  first.tapPlayer('Middle 1');
  const second = loadApp({ storage });
  assert.equal(second.el('toggle-log').textContent, 'Show log');
  assert.equal(second.court().find((c) => c.selected).name, 'Middle 1');
});

test('undo history survives a reload', () => {
  const storage = fakeStorage();
  const first = loadApp({ storage });
  first.click('log-win');
  first.click('log-win');
  const second = loadApp({ storage });
  assert.equal(second.score(), '2-0');
  second.click('undo-rally');
  assert.equal(second.score(), '1-0');
  second.click('undo-rally');
  assert.equal(second.score(), '0-0');
  assert.equal(second.mode(), 'Receive');
  assert.equal(second.rotation(), 1);
  assert.equal(second.el('undo-rally').disabled, true);
});

test('a finished set resumes as finished, and the next set number persists', () => {
  const storage = fakeStorage();
  const first = loadApp({ storage });
  first.click('log-win');
  for (let i = 0; i < 24; i += 1) first.click('log-win');
  assert.equal(first.setOver(), true);
  const second = loadApp({ storage });
  assert.equal(second.setOver(), true);
  assert.equal(second.score(), '25-0');
  second.click('next-set');
  const third = loadApp({ storage });
  assert.equal(third.setLabel(), 'Set 2');
  assert.equal(third.score(), '0-0');
});

test('a fresh visit starts clean with no resume banner', () => {
  const app = loadApp({ storage: fakeStorage() });
  assert.equal(app.bannerShown(), false);
  assert.equal(app.score(), '0-0');
});

test('"Keep going" dismisses the resume banner and keeps the match', () => {
  const storage = fakeStorage();
  playSome(loadApp({ storage }));
  const app = loadApp({ storage });
  app.click('keep-going');
  assert.equal(app.bannerShown(), false);
  assert.equal(app.score(), '2-1');
});

test('"Start over" clears the match and the saved copy once confirmed', () => {
  const storage = fakeStorage();
  playSome(loadApp({ storage }));
  const app = loadApp({ storage });
  app.click('start-over');
  assert.equal(app.confirms.length, 1);
  assert.equal(app.score(), '0-0');
  assert.equal(app.bannerShown(), false);
  const again = loadApp({ storage });
  assert.equal(again.score(), '0-0');
  assert.equal(again.bannerShown(), false);
  assert.equal(again.court()[0].name, 'Setter');
});

test('declining "Start over" keeps the match and the saved copy', () => {
  const storage = fakeStorage();
  playSome(loadApp({ storage }));
  const app = loadApp({ storage, confirmAnswer: false });
  app.click('start-over');
  assert.equal(app.score(), '2-1');
  assert.equal(app.bannerShown(), true);
  assert.equal(loadApp({ storage }).score(), '2-1');
});

test('a save from another version is discarded and the app starts clean', () => {
  const storage = fakeStorage();
  playSome(loadApp({ storage }));
  const saved = JSON.parse(storage.getItem(KEY));
  storage.setItem(KEY, JSON.stringify({ ...saved, version: saved.version + 1 }));
  const app = loadApp({ storage });
  assert.equal(app.score(), '0-0');
  assert.equal(app.bannerShown(), false);
  assert.equal(storage.getItem(KEY), null);
});

test('unreadable or damaged saves are discarded, never crash', () => {
  const good = (() => {
    const storage = fakeStorage();
    playSome(loadApp({ storage }));
    return JSON.parse(storage.getItem(KEY));
  })();
  const bad = [
    'not json{',
    'null',
    '42',
    JSON.stringify({}),
    JSON.stringify({ ...good, state: { ...good.state, setNumber: 9 } }),
    JSON.stringify({ ...good, state: { ...good.state, scores: { us: -1, opp: 0 } } }),
    JSON.stringify({ ...good, state: { ...good.state, currentMode: 'sideways' } }),
    JSON.stringify({ ...good, state: { ...good.state, lineup: good.state.lineup.slice(1) } }),
    JSON.stringify({ ...good, state: { ...good.state, lineup: ['p1', 'p1', 'p1', 'p1', 'p1', 'p1'] } }),
    JSON.stringify({ ...good, state: { ...good.state, bench: ['zz', 'p8', 'p9', 'p10', 'p11'] } }),
    JSON.stringify({ ...good, undoStack: [{ nonsense: true }] }),
    JSON.stringify({ ...good, undoStack: 'nope' }),
    JSON.stringify({ ...good, state: { ...good.state, rallyHistory: [{ won: true, copy: '<img onerror=x>', score: '1-0' }] } })
  ];
  for (const text of bad) {
    const storage = fakeStorage({ [KEY]: text });
    const app = loadApp({ storage });
    assert.equal(app.score(), '0-0', text);
    assert.equal(app.mode(), 'Receive', text);
    assert.equal(app.bannerShown(), false, text);
    assert.equal(storage.getItem(KEY), null, text);
    app.click('log-win');
    assert.equal(app.score(), '1-0', text);
  }
});

test('storage that throws never breaks the app', () => {
  const boom = () => { throw new Error('storage blocked'); };
  const storage = { getItem: boom, setItem: boom, removeItem: boom };
  const app = loadApp({ storage });
  app.click('log-win');
  app.rotateMatch();
  assert.equal(app.score(), '1-0');
});

test('the app works when localStorage does not exist at all', () => {
  const app = loadApp();
  app.click('log-win');
  assert.equal(app.score(), '1-0');
});

test('the saved record holds players by id plus a version', () => {
  const storage = fakeStorage();
  loadApp({ storage }).click('log-win');
  const saved = JSON.parse(storage.getItem(KEY));
  assert.equal(typeof saved.version, 'number');
  assert.deepEqual(saved.state.lineup, ['p4', 'p3', 'p2', 'p5', 'p6', 'p1']);
  assert.equal(saved.undoStack.length, 1);
});

// Written by the released app (before study mode) after: won, won, lost, Opposite 2 in
// for Setter, log hidden. Task intent: a saved match from the old version still resumes.
const RELEASED_SAVE = fs.readFileSync(path.join(__dirname, 'released-save.json'), 'utf8');

test('a match saved by the previous release resumes with its score, lineup, log and undo', () => {
  const app = loadApp({ storage: fakeStorage({ [KEY]: RELEASED_SAVE }) });
  assert.equal(app.score(), '2-1');
  assert.equal(app.mode(), 'Receive');
  assert.equal(app.courtLabel(), 'Rot 2');
  assert.deepEqual(app.court().map((c) => c.name), ['Outside 1', 'Middle 1', 'Opposite', 'Outside 2', 'Middle 2', 'Opposite 2']);
  assert.equal(app.court().find((c) => c.selected).name, 'Opposite 2');
  assert.equal(app.log()[0], 'Lost Lost serve -> back to receive. Rot 2 · Setter in 6, Mode: receive. 2-1');
  assert.equal(app.el('toggle-log').textContent, 'Show log');
  app.click('undo-rally');
  assert.equal(app.score(), '2-0');
  app.click('undo-rally');
  app.click('undo-rally');
  assert.equal(app.score(), '0-0');
  assert.equal(app.court()[0].name, 'Setter');
});

// --- offline shell -------------------------------------------------------

test('the manifest is relative and its icons exist', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.ok(manifest.name && manifest.short_name);
  assert.ok(!manifest.start_url.startsWith('/'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512'));
  for (const icon of manifest.icons) assert.ok(fs.existsSync(path.join(ROOT, icon.src)), icon.src);
  assert.ok(fs.existsSync(path.join(ROOT, manifest.start_url)));
});

const PAGES_BASE = 'https://user.github.io/VolleyRo/';

test('the app registers the service worker with a subpath-safe URL and scope after load', () => {
  const calls = [];
  const navigator = { serviceWorker: { register: (url, opts) => { calls.push([url, opts]); return Promise.resolve(); } } };
  const app = loadApp({ navigator });
  assert.equal(calls.length, 0);
  app.fireWindow('load');
  assert.equal(calls.length, 1);
  const [url, opts] = calls[0];
  for (const u of [url, opts.scope]) {
    assert.ok(new URL(u, PAGES_BASE + 'index.html').pathname.startsWith('/VolleyRo/'), u);
  }
  assert.ok(fs.existsSync(path.join(ROOT, url)));
});

// Run sw.js against a fake service-worker scope.
function loadWorker(cacheNames) {
  const listeners = {};
  const store = new Map(cacheNames.map((n) => [n, new Map()]));
  const installed = [];
  class Request {
    constructor(url, { cache = 'default' } = {}) { this.url = url; this.cache = cache; }
  }
  const caches = {
    keys: async () => [...store.keys()],
    delete: async (n) => store.delete(n),
    open: async (n) => {
      if (!store.has(n)) store.set(n, new Map());
      const c = store.get(n);
      return { addAll: async (requests) => requests.forEach((r) => { installed.push(r); c.set(r.url, true); }), match: async (r) => c.get(typeof r === 'string' ? r : r.url), put: async () => {} };
    }
  };
  const self = { addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting: async () => {}, clients: { claim: async () => { self.claimed = true; } }, location: { origin: 'http://x' } };
  vm.runInNewContext(read('sw.js'), { self, caches, URL, Request, fetch: async () => { throw new Error('offline'); }, Response: { error: () => 'error' } });
  const run = async (type) => {
    let p;
    listeners[type]({ waitUntil: (x) => { p = x; } });
    await p;
  };
  return { store, run, self, installed };
}

test('service worker caches the whole shell on install, and every shell file exists', async () => {
  const w = loadWorker([]);
  await w.run('install');
  const [name] = [...w.store.keys()];
  assert.match(name, /^volleyro-/);
  const cached = [...w.store.get(name).keys()];
  assert.ok(cached.includes('index.html') && cached.includes('app.js') && cached.includes('styles.css'));
  for (const file of cached) {
    if (file !== './') assert.ok(fs.existsSync(path.join(ROOT, file)), file);
  }
});

test('service worker removes only older volleyro caches on activate', async () => {
  const w = loadWorker([]);
  await w.run('install');
  const [current] = [...w.store.keys()];
  w.store.set('volleyro-old', new Map());
  w.store.set('other-app', new Map());
  await w.run('activate');
  assert.deepEqual([...w.store.keys()].sort(), [current, 'other-app'].sort());
  assert.equal(w.self.claimed, true);
});

// Task intent: CACHE_VERSION is bumped, so an installed copy drops the released files.
test('the new worker replaces the released cache', async () => {
  const w = loadWorker(['volleyro-v1']);
  await w.run('install');
  await w.run('activate');
  assert.equal(w.store.has('volleyro-v1'), false);
  assert.equal(w.store.size, 1);
});

// Task intent: the update reaches an installed copy whole, never a new page with an old script.
test('the new worker fetches its files past the HTTP cache', async () => {
  const w = loadWorker([]);
  await w.run('install');
  assert.ok(w.installed.length > 0);
  assert.deepEqual(w.installed.filter((r) => r.cache !== 'reload').map((r) => r.url), []);
});
