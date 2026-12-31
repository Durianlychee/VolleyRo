'use strict';
// Zero-dependency harness: runs the real, unmodified app.js inside node:vm
// against a tiny fake DOM, then drives it through its own buttons.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.listeners = {};
    this.dataset = {};
    this.attributes = {};
    this.className = '';
    this.textContent = '';
    this.disabled = false;
    this.classes = new Set();
    this.selectedIndex = -1;
    this.html = '';
    this.raw = '';
    const props = {};
    this.style = {
      setProperty: (name, value) => { props[name] = String(value); },
      getPropertyValue: (name) => props[name] ?? ''
    };
  }

  set innerHTML(v) {
    this.html = v;
    if (v === '') {
      this.children = [];
      this.selectedIndex = -1;
    }
  }

  get innerHTML() { return this.html; }

  appendChild(c) {
    this.children.push(c);
    if (this.tagName === 'SELECT' && this.selectedIndex < 0) this.selectedIndex = 0;
    return c;
  }

  setAttribute(name, value) { this.attributes[name] = String(value); }

  getAttribute(name) { return this.attributes[name] ?? null; }

  focus() {}

  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }

  fire(type) { (this.listeners[type] || []).forEach((fn) => fn({ target: this })); }

  click() {
    if (!this.disabled) this.fire('click');
  }

  get classList() {
    return {
      toggle: (c, on) => (on ? this.classes.add(c) : this.classes.delete(c)),
      contains: (c) => this.classes.has(c)
    };
  }

  get value() {
    return this.tagName === 'SELECT' ? (this.children[this.selectedIndex]?.value ?? '') : this.raw;
  }

  set value(v) {
    if (this.tagName === 'SELECT') this.selectedIndex = this.children.findIndex((o) => o.value === v);
    else this.raw = v;
  }

  querySelector() { return (this.inner ||= new El('button')); }
}

const SELECTS = new Set(['on-court-select', 'bench-select']);

// VOLLEYRO_APP points the harness at another copy of app.js (for example the
// pre-fix version, to confirm the bug tests fail there).
const APP_PATH = process.env.VOLLEYRO_APP || path.join(__dirname, '..', 'app.js');

// A minimal in-memory localStorage; pass the same one to a second loadApp to
// simulate reloading the page.
function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    data
  };
}

function loadApp({ confirmAnswer = true, wakeLock, session, storage, navigator } = {}) {
  const windowListeners = {};
  const els = {};
  const confirms = [];
  const docListeners = {};
  const document = {
    visibilityState: 'visible',
    addEventListener: (type, fn) => { (docListeners[type] ||= []).push(fn); },
    getElementById: (id) => {
      if (!els[id]) {
        els[id] = new El(SELECTS.has(id) ? 'select' : 'div');
        // Matches index.html, where the banner and the study bar start hidden.
        if (id === 'resume-banner' || id === 'study-bar') els[id].classes.add('is-hidden');
      }
      return els[id];
    },
    createElement: (tag) => new El(tag)
  };
  const confirm = (message) => {
    confirms.push(message);
    return typeof confirmAnswer === 'function' ? confirmAnswer(message) : confirmAnswer;
  };
  const src = fs.readFileSync(APP_PATH, 'utf8');
  const sandbox = {
    document,
    console,
    confirm,
    window: { confirm, addEventListener: (t, fn) => { windowListeners[t] = fn; } },
    navigator: navigator || (wakeLock ? { wakeLock } : {})
  };
  if (session) sandbox.sessionStorage = session;
  if (storage) sandbox.localStorage = storage;
  vm.runInNewContext(src, sandbox, { filename: APP_PATH });

  const strip = (s) => s.replace(/<[^>]*>/g, '').trim();
  const part = (html, cls) => ((html.match(new RegExp(`class="${cls}">([^<]*)<`)) || [])[1] || '').trim();
  const court = () => els.court.children.map((b) => {
    return {
      role: part(b.html, 'role'),
      name: part(b.html, 'name'),
      pos: part(b.html, 'pos-label'),
      serving: b.html.includes('server-badge'),
      libero: b.className.split(' ').includes('libero'),
      swap: part(b.html, 'swap-badge'),
      selected: b.className.split(' ').includes('selected'),
      front: b.className.split(' ').includes('front-row'),
      label: b.getAttribute('aria-label'),
      pressed: b.getAttribute('aria-pressed'),
      x: Number(b.style.getPropertyValue('--x') || parseFloat(b.style.left)),
      y: Number(b.style.getPropertyValue('--y') || parseFloat(b.style.top))
    };
  });
  const card = (name) => els.court.children[court().findIndex((c) => c.name === name)];
  const select = els['on-court-select'];
  const benchSelect = els['bench-select'];

  return {
    els,
    setVisibility(state) {
      document.visibilityState = state;
      (docListeners.visibilitychange || []).forEach((fn) => fn({}));
    },
    confirms,
    fireWindow: (type) => windowListeners[type]?.(),
    court,
    el: (id) => document.getElementById(id),
    click: (id) => document.getElementById(id).click(),
    tapPlayer: (name) => card(name).click(),
    // Changes the match's rotation the way a user does: preview the next one, then use it.
    rotateMatch() {
      this.click('study-start');
      this.click('rotate-lineup');
      this.click('study-use');
    },
    studying: () => !document.getElementById('study-bar').classList.contains('is-hidden'),
    announced: () => document.getElementById('announce').textContent,
    chooseBench: (name) => {
      // Options read "<role> <label>"; match the label exactly so "Outside 1" never picks "Outside 3".
      const opt = benchSelect.children.find((o) => o.textContent.slice(o.textContent.indexOf(' ') + 1) === name);
      benchSelect.value = opt.value;
    },
    sub(outName, inName) {
      this.tapPlayer(outName);
      this.chooseBench(inName);
      this.click('make-sub');
    },
    score: () => `${els['score-us'].textContent}-${els['score-opp'].textContent}`,
    mode: () => els['mode-label'].textContent || 'Receive',
    rotation: () => Number((els['context-line'].textContent.match(/Rotation (\d)\b/) || [])[1]),
    // Rotation label shown in the context line, for example "Rotation 2 · Setter in 6".
    contextLabel: () => (els['context-line'].textContent.match(/(Rotation \d[^.,]*)\.$/) || [])[1],
    // Rotation label above the court map, for example "Rot 2 · Setter in 6".
    courtLabel: () => els['rot-label'].textContent,
    status: () => els['sub-status'].textContent,
    // The "With libero" switch and the note under the court label.
    setLibero: (on) => {
      const toggle = document.getElementById('libero-toggle');
      toggle.checked = on;
      toggle.fire('change');
    },
    liberoOn: () => Boolean(document.getElementById('libero-toggle').checked),
    liberoNote: () => (els['libero-note'].classList.contains('is-hidden') ? '' : els['libero-note'].textContent),
    subTarget: () => select.children[select.selectedIndex].textContent,
    // The players offered; the "Choose a player" placeholder has no value.
    options: () => select.children.filter((o) => o.value).map((o) => o.textContent),
    bench: () => benchSelect.children.map((o) => o.textContent),
    log: () => els['rally-log'].children.map((li) => strip(li.html).replace(/\s+/g, ' ')),
    setLabel: () => els['set-label'].textContent,
    setOver: () => !els['set-end'].classList.contains('is-hidden'),
    setEndText: () => els['set-end-text'].textContent,
    nextSetLabel: () => els['next-set'].textContent,
    bannerShown: () => !els['resume-banner'].classList.contains('is-hidden'),
    bannerText: () => els['resume-text'].textContent
  };
}

// Fake Screen Wake Lock API: counts requests and tracks which locks are held.
function fakeWakeLock({ fail = false } = {}) {
  const api = {
    requests: 0,
    held: 0,
    async request(type) {
      api.requests += 1;
      if (fail) throw new Error('NotAllowedError');
      api.held += 1;
      let released = false;
      const listeners = [];
      return {
        type,
        addEventListener: (name, fn) => listeners.push(fn),
        async release() {
          if (released) return;
          released = true;
          api.held -= 1;
          listeners.forEach((fn) => fn());
        },
        // What a browser does when the page is hidden.
        drop() {
          if (released) return;
          released = true;
          api.held -= 1;
          listeners.forEach((fn) => fn());
        }
      };
    }
  };
  return api;
}

function fakeSession(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); }
  };
}

module.exports = { loadApp, fakeStorage, fakeWakeLock, fakeSession };
