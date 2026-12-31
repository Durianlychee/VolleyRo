(() => {
  // The lineup is stored in rotational-position order: lineup[i] is the player
  // in position i + 1 (1 = right back, the server; 2 = right front; ... 6 = middle back).
  // Rotating clockwise moves everyone down one position, so position 2 becomes the
  // next server and position 1 moves to position 6.
  const POSITIONS = [
    { num: 1, code: 'RB' },
    { num: 2, code: 'RF' },
    { num: 3, code: 'MF' },
    { num: 4, code: 'LF' },
    { num: 5, code: 'LB' },
    { num: 6, code: 'MB' }
  ];

  const POSITION_NAMES = ['right back', 'right front', 'middle front', 'left front', 'left back', 'middle back'];

  // Positions 2, 3 and 4 are the front row; 1, 5 and 6 the back row.
  const FRONT_ROW = new Set([2, 3, 4]);

  // Where each rotational position stands, per rotation, for serve and receive.
  // layouts[mode][rotationIndex][i] is the spot for position i + 1.
  // Coordinates are percentages of the 9 x 9 m half court: x left -> right, y net -> end line,
  // so the FIVB attack line is at y 33.3. The server's spot is stored inside the court and
  // styles.css draws it behind the end line.
  // The comments name who stands there with the default 5-1 lineup.
  const layouts = {
    serve: [
      // Rotation 1: front OPP-M1-OH1, back OH2-M2-S1
      [
        { x: 84, y: 92 }, // 1 RB: S1 (server)
        { x: 76, y: 24 }, // 2 RF: OH1
        { x: 50, y: 20 }, // 3 MF: M1
        { x: 22, y: 24 }, // 4 LF: OPP
        { x: 26, y: 60 }, // 5 LB: OH2
        { x: 52, y: 60 } // 6 MB: M2
      ],
      // Rotation 2: front OH2-OPP-M1, back M2-S1-OH1
      [
        { x: 84, y: 92 }, // 1 RB: OH1 (server)
        { x: 76, y: 24 }, // 2 RF: M1
        { x: 50, y: 24 }, // 3 MF: OPP
        { x: 22, y: 24 }, // 4 LF: OH2
        { x: 26, y: 70 }, // 5 LB: M2
        { x: 52, y: 70 } // 6 MB: S1
      ],
      // Rotation 3: front M2-OH2-OPP, back S1-OH1-M1
      [
        { x: 84, y: 92 }, // 1 RB: M1 (server)
        { x: 82, y: 26 }, // 2 RF: OPP
        { x: 56, y: 22 }, // 3 MF: OH2
        { x: 30, y: 24 }, // 4 LF: M2
        { x: 40, y: 70 }, // 5 LB: S1
        { x: 58, y: 70 } // 6 MB: OH1
      ],
      // Rotation 4: front S1-M2-OH2, back OH1-M1-OPP
      [
        { x: 84, y: 92 }, // 1 RB: OPP (server)
        { x: 76, y: 24 }, // 2 RF: OH2
        { x: 50, y: 20 }, // 3 MF: M2
        { x: 22, y: 24 }, // 4 LF: S1
        { x: 26, y: 70 }, // 5 LB: OH1
        { x: 52, y: 70 } // 6 MB: M1
      ],
      // Rotation 5: front OH1-S1-M2, back M1-OPP-OH2
      [
        { x: 84, y: 92 }, // 1 RB: OH2 (server)
        { x: 76, y: 24 }, // 2 RF: M2
        { x: 50, y: 20 }, // 3 MF: S1
        { x: 22, y: 24 }, // 4 LF: OH1
        { x: 26, y: 70 }, // 5 LB: M1
        { x: 52, y: 70 } // 6 MB: OPP
      ],
      // Rotation 6: front M1-OH1-S1, back OPP-OH2-M2
      [
        { x: 84, y: 92 }, // 1 RB: M2 (server)
        { x: 76, y: 24 }, // 2 RF: S1
        { x: 50, y: 20 }, // 3 MF: OH1
        { x: 22, y: 24 }, // 4 LF: M1
        { x: 26, y: 70 }, // 5 LB: OPP
        { x: 52, y: 70 } // 6 MB: OH2
      ]
    ],
    receive: [
      // Conventional 5-1 receive: the two outside hitters and the back-row middle pass;
      // the setter and the opposite stay out of the passing line.
      // Rotation 1 receive: S1 tucked behind OH1 at the right sideline; passers OH2-M2-OH1
      [
        { x: 92, y: 54 }, // 1 RB: S1
        { x: 76, y: 48 }, // 2 RF: OH1 (passes)
        { x: 50, y: 24 }, // 3 MF: M1
        { x: 22, y: 28 }, // 4 LF: OPP
        { x: 26, y: 60 }, // 5 LB: OH2 (passes)
        { x: 52, y: 60 } // 6 MB: M2 (passes)
      ],
      // Rotation 2 receive: S1 up behind OPP; passers OH2-M2-OH1 spread across the court
      [
        { x: 78, y: 62 }, // 1 RB: OH1 (passes)
        { x: 76, y: 24 }, // 2 RF: M1
        { x: 40, y: 24 }, // 3 MF: OPP
        { x: 18, y: 54 }, // 4 LF: OH2 (passes)
        { x: 46, y: 62 }, // 5 LB: M2 (passes)
        { x: 62, y: 40 } // 6 MB: S1
      ],
      // Rotation 3 receive: S1 tucked behind M2 at the left net; passers OH2-OH1-M1
      [
        { x: 82, y: 64 }, // 1 RB: M1 (passes)
        { x: 78, y: 28 }, // 2 RF: OPP
        { x: 28, y: 60 }, // 3 MF: OH2 (passes)
        { x: 10, y: 20 }, // 4 LF: M2
        { x: 12, y: 38 }, // 5 LB: S1
        { x: 55, y: 64 } // 6 MB: OH1 (passes)
      ],
      // Rotation 4 receive: S1 far left at the net, OPP deep right; passers OH1-M1-OH2
      [
        { x: 86, y: 86 }, // 1 RB: OPP
        { x: 68, y: 46 }, // 2 RF: OH2 (passes)
        { x: 50, y: 24 }, // 3 MF: M2
        { x: 8, y: 34 }, //  4 LF: S1
        { x: 30, y: 72 }, // 5 LB: OH1 (passes)
        { x: 52, y: 62 } // 6 MB: M1 (passes)
      ],
      // Rotation 5 receive: S1 at the net, OPP deep behind; passers OH1-M1-OH2
      [
        { x: 80, y: 64 }, // 1 RB: OH2 (passes)
        { x: 76, y: 24 }, // 2 RF: M2
        { x: 50, y: 20 }, // 3 MF: S1
        { x: 20, y: 58 }, // 4 LF: OH1 (passes)
        { x: 45, y: 64 }, // 5 LB: M1 (passes)
        { x: 60, y: 88 } // 6 MB: OPP
      ],
      // Rotation 6 receive: S1 front right, M1 at the left net, OPP deep left; passers OH1-OH2-M2
      [
        { x: 82, y: 64 }, // 1 RB: M2 (passes)
        { x: 76, y: 24 }, // 2 RF: S1
        { x: 22, y: 58 }, // 3 MF: OH1 (passes)
        { x: 8, y: 22 }, //  4 LF: M1
        { x: 14, y: 86 }, // 5 LB: OPP
        { x: 52, y: 64 } // 6 MB: OH2 (passes)
      ]
    ]
  };

  // 5-1 in rotation 1, listed by position: setter serving in 1, outside hitter in 2,
  // middle in 3, opposite in 4, outside hitter in 5, middle in 6.
  // Players are named by role (no real names) so each token teaches the role at a glance.
  // Every label is unique, so dropdowns and status messages never mix two players up.
  const defaultLineup = [
    { id: 'p1', role: 'S1', label: 'Setter' },
    { id: 'p4', role: 'OH1', label: 'Outside 1' },
    { id: 'p3', role: 'M1', label: 'Middle 1' },
    { id: 'p2', role: 'OPP', label: 'Opposite' },
    { id: 'p5', role: 'OH2', label: 'Outside 2' },
    { id: 'p6', role: 'M2', label: 'Middle 2' }
  ];

  const defaultBench = [
    { id: 'p7', role: 'OPP', label: 'Opposite 2' },
    { id: 'p8', role: 'OH1', label: 'Outside 3' },
    { id: 'p9', role: 'M1', label: 'Middle 3' },
    { id: 'p10', role: 'M2', label: 'Middle 4' },
    { id: 'p11', role: 'OH2', label: 'Outside 4' }
  ];

  // The optional libero (FIVB 19) is not one of the six rotating players. Under the
  // "With libero" switch the libero stands in for the middle blocker in the back row,
  // in the middle's spot, and never serves or plays in the front row. The lineup
  // keeps the real six, so rotation and serving order are the same with it on or off.
  const LIBERO = { id: 'libero', role: 'L', label: 'Libero' };
  const BACK_ROW_COVER_ORDER = [5, 4, 0]; // lineup indexes: position 6, then 5, then 1
  const isMiddle = (player) => /^M\d*$/.test(player.role);

  // FIVB 6.2: a set is won by the first team to 25 points with a two-point lead;
  // the deciding fifth set is played to 15.
  const SET_TARGET = 25;
  const DECIDING_SET = 5;
  const DECIDING_SET_TARGET = 15;

  // --- Persistence -------------------------------------------------------
  // The whole match is saved to localStorage after every change and restored on
  // load. Players are stored by id and rebuilt from the roster above. Bump
  // STATE_VERSION whenever the saved shape changes: an older or otherwise
  // unrecognised save is discarded rather than guessed at.
  const STORAGE_KEY = 'volleyro:state';
  const STATE_VERSION = 1;
  const roster = [...defaultLineup, ...defaultBench];
  const rosterById = new Map(roster.map((player) => [player.id, player]));

  // localStorage can be missing or throw (private mode, blocked storage), so the
  // app always works without it.
  function getStorage() {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage;
    } catch (err) {
      return null;
    }
  }

  const isCount = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const isMode = (m) => m === 'serve' || m === 'receive';
  const isPlainText = (t) => typeof t === 'string' && t.length < 400 && !t.includes('<');

  // Turn saved player ids back into roster players, or null if they are not
  // exactly the roster split into six on court and five on the bench.
  function unpackPlayers(lineupIds, benchIds) {
    if (!Array.isArray(lineupIds) || !Array.isArray(benchIds)) return null;
    if (lineupIds.length !== defaultLineup.length || benchIds.length !== defaultBench.length) return null;
    const ids = [...lineupIds, ...benchIds];
    if (new Set(ids).size !== roster.length || !ids.every((id) => rosterById.has(id))) return null;
    return {
      lineup: lineupIds.map((id) => rosterById.get(id)),
      bench: benchIds.map((id) => rosterById.get(id))
    };
  }

  function unpackHistory(items) {
    if (!Array.isArray(items) || items.length > 20) return null;
    const ok = items.every((item) => item && typeof item.won === 'boolean'
      && isPlainText(item.copy) && isPlainText(item.score));
    return ok ? items.map((item) => ({ won: item.won, copy: item.copy, score: item.score })) : null;
  }

  // One saved match state (the live one or an undo snapshot) -> app state, or null.
  function unpackState(raw) {
    if (!raw || typeof raw !== 'object' || !raw.scores) return null;
    const players = unpackPlayers(raw.lineup, raw.bench);
    const history = unpackHistory(raw.rallyHistory);
    const valid = players && history
      && isCount(raw.scores.us, 199) && isCount(raw.scores.opp, 199)
      && Number.isInteger(raw.setNumber) && raw.setNumber >= 1 && raw.setNumber <= DECIDING_SET
      && isCount(raw.rotationIndex, 5)
      && isMode(raw.currentMode)
      && (raw.setStartMode === null || isMode(raw.setStartMode));
    if (!valid) return null;
    return {
      scores: { us: raw.scores.us, opp: raw.scores.opp },
      lineup: players.lineup,
      bench: players.bench,
      rotationIndex: raw.rotationIndex,
      currentMode: raw.currentMode,
      selectedOnCourt: players.lineup.some((p) => p.id === raw.selectedOnCourt)
        ? raw.selectedOnCourt
        : null,
      setNumber: raw.setNumber,
      setStartMode: raw.setStartMode,
      rallyHistory: history
    };
  }

  function packState(state) {
    return {
      scores: { ...state.scores },
      lineup: state.lineup.map((p) => p.id),
      bench: state.bench.map((p) => p.id),
      rotationIndex: state.rotationIndex,
      currentMode: state.currentMode,
      selectedOnCourt: state.selectedOnCourt,
      setNumber: state.setNumber,
      setStartMode: state.setStartMode,
      rallyHistory: state.rallyHistory.map((item) => ({ ...item }))
    };
  }

  // The saved match, or null when there is none or it cannot be trusted
  // (not JSON, another version, damaged). A bad save is removed.
  function loadSavedState() {
    const storage = getStorage();
    if (!storage) return null;
    try {
      const text = storage.getItem(STORAGE_KEY);
      if (text === null) return null;
      const saved = JSON.parse(text);
      if (saved && saved.version === STATE_VERSION && saved.state && Array.isArray(saved.undoStack)) {
        const state = unpackState(saved.state);
        const undo = saved.undoStack.map(unpackState);
        if (state && undo.every(Boolean) && typeof saved.logExpanded === 'boolean') {
          return { state, undo, logExpanded: saved.logExpanded, withLibero: saved.withLibero === true };
        }
      }
      storage.removeItem(STORAGE_KEY);
    } catch (err) {
      try { storage.removeItem(STORAGE_KEY); } catch (ignored) { /* nothing more to do */ }
    }
    return null;
  }

  const scores = { us: 0, opp: 0 };
  // Only the current set number is tracked, so the fifth-set target applies.
  let setNumber = 1;
  // The phase (serve or receive) we were in for the set's first rally. FIVB 12.1:
  // the team that did not serve first in one set serves first in the next, except
  // the deciding set and a new match, where a coin toss decides.
  let setStartMode = null;
  const rallyHistory = [];
  // Snapshots of the full match state taken before each undoable change (a rally, a new
  // set, a studied rotation used in the match), newest last.
  const undoStack = [];
  let lineup = [...defaultLineup];
  let bench = [...defaultBench];
  let currentMode = 'receive';
  let rotationIndex = 0;
  let selectedOnCourt = null;
  // A preview of another rotation or phase, as { rotationIndex, mode }, or null. Never
  // saved, and only useStudy takes it into the match.
  let study = null;
  let logExpanded = true;
  // A lesson setting rather than match state: off for a first lesson on the bare 5-1,
  // and kept through reset, new sets and undo.
  let withLibero = false;

  const els = {
    court: document.getElementById('court'),
    rotLabel: document.getElementById('rot-label'),
    liberoToggle: document.getElementById('libero-toggle'),
    liberoNote: document.getElementById('libero-note'),
    modeLabel: document.getElementById('mode-label'),
    toggleMode: document.getElementById('toggle-mode'),
    rotate: document.getElementById('rotate-lineup'),
    studyStart: document.getElementById('study-start'),
    studyBar: document.getElementById('study-bar'),
    studyPrev: document.getElementById('study-prev'),
    studyUse: document.getElementById('study-use'),
    studyExit: document.getElementById('study-exit'),
    selectionNote: document.getElementById('selection-note'),
    announce: document.getElementById('announce'),
    barScore: document.getElementById('bar-score'),
    scoreUs: document.getElementById('score-us'),
    scoreOpp: document.getElementById('score-opp'),
    logWin: document.getElementById('log-win'),
    logLoss: document.getElementById('log-loss'),
    undo: document.getElementById('undo-rally'),
    logList: document.getElementById('rally-log'),
    logSummary: document.getElementById('log-summary'),
    toggleLog: document.getElementById('toggle-log'),
    contextLine: document.getElementById('context-line'),
    onCourtSelect: document.getElementById('on-court-select'),
    benchSelect: document.getElementById('bench-select'),
    makeSub: document.getElementById('make-sub'),
    subStatus: document.getElementById('sub-status'),
    benchList: document.getElementById('bench-list'),
    reset: document.getElementById('reset-match'),
    setLabel: document.getElementById('set-label'),
    rallyButtons: document.getElementById('rally-buttons'),
    setEnd: document.getElementById('set-end'),
    setEndText: document.getElementById('set-end-text'),
    nextSet: document.getElementById('next-set'),
    awakeWrap: document.getElementById('awake-wrap'),
    awakeToggle: document.getElementById('keep-awake'),
    awakeStatus: document.getElementById('awake-status'),
    resumeBanner: document.getElementById('resume-banner'),
    resumeText: document.getElementById('resume-text'),
    startOver: document.getElementById('start-over'),
    keepGoing: document.getElementById('keep-going')
  };

  // Keep-screen-awake switch (Screen Wake Lock API). Off by default. The choice is
  // remembered for this browser session only, and the switch is hidden where the
  // API is missing. The browser drops the lock whenever the page is hidden, so it
  // is requested again when the page becomes visible.
  const AWAKE_KEY = 'volleyro-keep-awake';
  const wakeSupported = typeof navigator !== 'undefined' && !!navigator.wakeLock
    && typeof navigator.wakeLock.request === 'function';
  let wakeWanted = false;
  let wakeSentinel = null;
  let wakePending = false;

  function readAwakeChoice() {
    try { return sessionStorage.getItem(AWAKE_KEY) === '1'; } catch (err) { return false; }
  }

  function saveAwakeChoice(on) {
    try { sessionStorage.setItem(AWAKE_KEY, on ? '1' : '0'); } catch (err) { /* choice just is not kept */ }
  }

  function setAwakeStatus(message) {
    els.awakeStatus.textContent = message;
  }

  async function acquireWakeLock() {
    if (!wakeSupported || !wakeWanted || wakeSentinel || wakePending) return;
    if (document.visibilityState === 'hidden') return;
    wakePending = true;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      if (!wakeWanted) {
        // Switched off while the request was in flight.
        sentinel.release().catch(() => {});
        return;
      }
      wakeSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeSentinel === sentinel) wakeSentinel = null;
      });
      setAwakeStatus('Screen will stay on.');
    } catch (err) {
      els.awakeToggle.checked = false;
      wakeWanted = false;
      saveAwakeChoice(false);
      setAwakeStatus('Could not keep the screen awake on this device.');
    } finally {
      wakePending = false;
    }
  }

  function releaseWakeLock() {
    const sentinel = wakeSentinel;
    wakeSentinel = null;
    if (sentinel) sentinel.release().catch(() => {});
  }

  function setKeepAwake(on) {
    wakeWanted = on;
    saveAwakeChoice(on);
    if (on) {
      acquireWakeLock();
    } else {
      releaseWakeLock();
      setAwakeStatus('');
    }
  }

  function initWakeLock() {
    if (!wakeSupported) return;
    els.awakeWrap.hidden = false;
    els.awakeToggle.addEventListener('change', (evt) => setKeepAwake(!!evt.target.checked));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') acquireWakeLock();
    });
    if (readAwakeChoice()) {
      els.awakeToggle.checked = true;
      setKeepAwake(true);
    }
  }


  // Write the current match to localStorage; called after every change.
  function saveState() {
    const storage = getStorage();
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify({
        version: STATE_VERSION,
        state: packState(snapshot()),
        undoStack: undoStack.map(packState),
        logExpanded,
        withLibero
      }));
    } catch (err) {
      // Storage full or blocked: the app keeps working, it just will not resume.
    }
  }

  function applySavedState(saved) {
    const { state } = saved;
    scores.us = state.scores.us;
    scores.opp = state.scores.opp;
    setNumber = state.setNumber;
    setStartMode = state.setStartMode;
    lineup = state.lineup;
    bench = state.bench;
    rotationIndex = state.rotationIndex;
    currentMode = state.currentMode;
    selectedOnCourt = state.selectedOnCourt;
    rallyHistory.push(...state.rallyHistory);
    undoStack.push(...saved.undo);
    logExpanded = saved.logExpanded;
    withLibero = saved.withLibero;
  }

  // True unless the saved match is still the untouched starting position.
  function hasProgress(saved) {
    const { state } = saved;
    const untouched = saved.undo.length === 0 && state.scores.us === 0 && state.scores.opp === 0
      && state.setNumber === 1 && state.rotationIndex === 0
      && state.lineup.every((player, i) => player.id === defaultLineup[i].id);
    return !untouched;
  }

  function showResumeBanner(visible) {
    els.resumeBanner.classList.toggle('is-hidden', !visible);
    if (visible) {
      els.resumeText.textContent = `Welcome back: resumed Set ${setNumber}, ${scores.us}-${scores.opp}.`;
    }
  }

  // What the court is showing: the match, or the study preview of it.
  function view() {
    if (!study) return { players: lineup, index: rotationIndex, mode: currentMode };
    const steps = (study.rotationIndex - rotationIndex + 6) % 6;
    return { players: rotated(lineup, steps), index: study.rotationIndex, mode: study.mode };
  }

  // The lineup after `steps` clockwise rotations.
  function rotated(players, steps) {
    return [...players.slice(steps), ...players.slice(0, steps)];
  }

  function renderPhase() {
    const { mode } = view();
    els.modeLabel.textContent = mode === 'serve' ? 'Serve' : 'Receive';
    els.modeLabel.dataset.state = mode;
    els.court.dataset.phase = mode;
    els.toggleMode.textContent = mode === 'serve' ? 'Switch to receive' : 'Switch to serve';
  }

  // A phase switch can bring the libero in or out. Returns that change in words;
  // `report` also shows it in the status line, for callers that set no status of their own.
  function setMode(mode, report = false) {
    const before = liberoCover();
    currentMode = mode;
    renderPhase();
    renderCourt();
    renderSelects();
    updateContext();
    const change = liberoChangeText(before, liberoCover());
    if (report && change) showStatus(change, 'info');
    return change;
  }

  function toggleMode() {
    if (study) {
      study.mode = study.mode === 'serve' ? 'receive' : 'serve';
      renderView();
      announceView('Study.', liberoNoteText());
      return;
    }
    announceView('', setMode(currentMode === 'serve' ? 'receive' : 'serve', true));
    saveState();
  }

  // Coaches name a 5-1 rotation by where the setter stands. Play order runs
  // Rot 1-6 while the setter moves 1, 6, 5, 4, 3, 2, so the label shows both,
  // read from the lineup itself. With no setter on court only the play order shows.
  function setterPosition(players) {
    const index = players.findIndex((player) => /^S\d*$/.test(player.role));
    return index < 0 ? null : POSITIONS[index].num;
  }

  function rotationLabel(word = 'Rot', players = lineup, index = rotationIndex) {
    const setter = setterPosition(players);
    const base = `${word} ${index + 1}`;
    return setter === null ? base : `${base} · Setter in ${setter}`;
  }

  // The app's one spoken summary: a polite live region. Each call replaces the text, so
  // whatever one change has to say goes into a single call.
  function announce(...parts) {
    els.announce.textContent = parts.filter(Boolean).join(' ');
  }

  function announceView(lead = '', extra = '') {
    const { players, index, mode } = view();
    const phase = mode === 'serve' ? 'Serving' : 'Receiving';
    const place = rotationLabel('Rotation', players, index).replace(' · ', ', ');
    announce(lead, `${place}. ${phase}.`, extra);
  }

  function announceScore(lead = '', extra = '') {
    const winner = setWinner();
    const set = winner ? ` Set ${setNumber} won by ${winner === 'us' ? 'us' : 'the opponents'}.` : '';
    announceView(`${lead ? `${lead} ` : ''}Us ${scores.us}, opponents ${scores.opp}.${set}`, extra);
  }

  // The middle the libero stands in for, as { index, middle } (index into the lineup),
  // or null: switch off, no middle in the back row, or the middle is in position 1
  // in the serve phase (the libero never serves, FIVB 19.3.1.4, so the middle serves).
  function liberoCover(players = lineup, mode = currentMode) {
    if (!withLibero) return null;
    for (const index of BACK_ROW_COVER_ORDER) {
      if (index === 0 && mode === 'serve') continue;
      if (isMiddle(players[index])) return { index, middle: players[index] };
    }
    return null;
  }

  // What the libero is doing right now, in words, for the note under the court label.
  function liberoNoteText() {
    if (!withLibero) return '';
    const { players, mode } = view();
    const cover = liberoCover(players, mode);
    const middles = players.map((player, index) => ({ player, index })).filter(({ player }) => isMiddle(player));
    const front = middles.filter(({ index }) => FRONT_ROW.has(POSITIONS[index].num));
    const frontNote = front.length ? ` ${front.map(({ player }) => player.role).join(' and ')} in the front row.` : '';
    if (cover) {
      const pos = POSITIONS[cover.index];
      return `Libero in for ${cover.middle.role} at position ${pos.num} (${pos.code}).${frontNote}`;
    }
    const server = middles.find(({ index }) => index === 0);
    if (mode === 'serve' && server) {
      return `${server.player.role} serves from position 1 and stays in: the libero never serves, so the libero is off until the serve is over.${frontNote}`;
    }
    return `No middle in the back row, so the libero is off.${frontNote}`;
  }

  // What changed for the libero between two covers, for the status line after a rotation.
  function liberoChangeText(before, after) {
    const sameMiddle = before && after && before.middle.id === after.middle.id;
    if (sameMiddle) return '';
    const parts = [];
    if (before) {
      const index = lineup.findIndex((player) => player.id === before.middle.id);
      const num = index < 0 ? null : POSITIONS[index].num;
      if (num !== null && FRONT_ROW.has(num)) {
        parts.push(`${before.middle.role} rotates to the front row (position ${num}): libero out, ${before.middle.role} back in.`);
      } else if (num === 1) {
        parts.push(`${before.middle.role} is in position 1 to serve: libero out, ${before.middle.role} stays in.`);
      } else {
        parts.push(`Libero out, ${before.middle.role} back in.`);
      }
    }
    if (after) {
      parts.push(`Libero in for ${after.middle.role} at position ${POSITIONS[after.index].num}.`);
    }
    return parts.join(' ');
  }

  function renderLiberoNote() {
    els.liberoToggle.checked = withLibero;
    const note = liberoNoteText();
    els.liberoNote.textContent = note;
    els.liberoNote.classList.toggle('is-hidden', !withLibero);
  }

  // The six court buttons are made once and updated in place, so a focused button keeps
  // focus when it is chosen. Button i always shows position i + 1.
  function courtButtons() {
    if (els.court.children.length === 0) {
      POSITIONS.forEach((pos, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.addEventListener('click', () => selectPlayer(view().players[index].id));
        els.court.appendChild(btn);
      });
    }
    return els.court.children;
  }

  function renderCourt() {
    const buttons = courtButtons();
    const { players, index: rotation, mode } = view();
    const layout = layouts[mode][rotation];
    // The player in position 1 serves (FIVB 12.2.2.2), whatever their role.
    const serverId = mode === 'serve' ? players[0].id : null;
    const cover = liberoCover(players, mode);
    els.rotLabel.textContent = `${study ? 'Study: ' : ''}${rotationLabel('Rot', players, rotation)}`;
    renderLiberoNote();
    let chosen = 'Tap a player to choose them.';
    players.forEach((slotPlayer, index) => {
      const spot = layout[index];
      const pos = POSITIONS[index];
      const covered = cover !== null && cover.index === index;
      // The token shows whoever is on court; selection and serving follow the
      // lineup slot, so tapping the libero targets the middle they replaced.
      const player = covered ? LIBERO : slotPlayer;
      const btn = buttons[index];
      const row = FRONT_ROW.has(pos.num) ? 'front' : 'back';
      const classes = ['player', `${row}-row`];
      const selected = selectedOnCourt === slotPlayer.id;
      const serving = serverId === slotPlayer.id;
      if (selected) classes.push('selected');
      if (covered) classes.push('libero');
      if (serving) classes.push('serving');
      btn.className = classes.join(' ');
      btn.style.setProperty('--x', String(spot.x));
      btn.style.setProperty('--y', String(spot.y));
      const who = covered ? `Libero, in for ${slotPlayer.role}` : `${player.label}, ${player.role}`;
      const where = `position ${pos.num}, ${POSITION_NAMES[index]}, ${row} row`;
      btn.setAttribute('aria-label', `${who}, ${where}${serving ? ', serving' : ''}`);
      btn.setAttribute('aria-pressed', String(selected));
      if (selected) chosen = `Chosen: ${who}, ${where}.`;
      const serverBadge = serving ? '<span class="server-badge">Serving</span>' : '';
      const swapBadge = covered ? `<span class="swap-badge">for ${slotPlayer.role}</span>` : '';
      btn.innerHTML = `<span class="role">${player.role}</span>
        <span class="name">${player.label}</span>
        ${serverBadge}
        ${swapBadge}
        <span class="where"><span class="pos-label">${pos.code}</span> <span class="row-label">${row}</span></span>`;
    });
    els.selectionNote.textContent = chosen;
  }

  function selectPlayer(id) {
    selectedOnCourt = id;
    renderSelects();
    renderCourt();
    if (!study) saveState();
  }

  function renderStudy() {
    const on = study !== null;
    els.studyBar.classList.toggle('is-hidden', !on);
    els.studyStart.classList.toggle('is-hidden', on);
    els.court.dataset.study = String(on);
  }

  function renderView() {
    renderStudy();
    renderPhase();
    renderCourt();
  }

  function startStudy() {
    study = { rotationIndex, mode: currentMode };
    renderView();
    announceView('Study mode. The match is not changed.');
    // The button just pressed is now hidden.
    els.rotate.focus();
  }

  function stepStudy(steps) {
    if (!study) return;
    study.rotationIndex = (study.rotationIndex + steps + 6) % 6;
    renderView();
    announceView('Study.', liberoNoteText());
  }

  // Match actions call this so the court shows what they change.
  function endStudy() {
    if (!study) return;
    study = null;
    renderView();
  }

  function exitStudy() {
    endStudy();
    announceView('Back to the match.', liberoNoteText());
    els.studyStart.focus();
  }

  // Take the previewed rotation and phase into the match, as one undoable step.
  function useStudy() {
    if (!study) return;
    const { rotationIndex: target, mode } = study;
    if (target === rotationIndex && mode === currentMode) {
      exitStudy();
      return;
    }
    study = null;
    undoStack.push(snapshot());
    const before = liberoCover();
    lineup = rotated(lineup, (target - rotationIndex + 6) % 6);
    rotationIndex = target;
    const change = liberoChangeText(before, liberoCover(lineup, mode));
    setMode(mode);
    renderStudy();
    updateUndo();
    saveState();
    const phase = mode === 'serve' ? 'serving' : 'receiving';
    showStatus(`Match set to ${rotationLabel('Rotation')}, ${phase}. Undo steps back.${change ? ` ${change}` : ''}`, 'info');
    announceView('Match changed.', change);
    els.studyStart.focus();
  }

  function setTarget() {
    return setNumber === DECIDING_SET ? DECIDING_SET_TARGET : SET_TARGET;
  }

  // 'us' or 'opp' once the current set has been won, otherwise null.
  function setWinner() {
    const lead = scores.us - scores.opp;
    if (Math.max(scores.us, scores.opp) < setTarget() || Math.abs(lead) < 2) return null;
    return lead > 0 ? 'us' : 'opp';
  }

  function renderScores() {
    els.scoreUs.textContent = scores.us;
    els.scoreOpp.textContent = scores.opp;
    els.setLabel.textContent = `Set ${setNumber}`;
    els.barScore.innerHTML = `<span>Set ${setNumber}</span> <span>Us ${scores.us} : ${scores.opp} Opp</span>`;
    renderSetEnd();
  }

  // When the set is won, swap the rally buttons for the "start next set" prompt.
  // The state is derived from the score, so undoing the winning point reopens the set.
  function renderSetEnd() {
    const winner = setWinner();
    els.rallyButtons.classList.toggle('set-over', Boolean(winner));
    els.setEnd.classList.toggle('is-hidden', !winner);
    els.logWin.disabled = Boolean(winner);
    els.logLoss.disabled = Boolean(winner);
    if (!winner) return;
    const who = winner === 'us' ? 'Us' : 'Opp';
    els.setEndText.textContent = `Set ${setNumber} won by ${who}, ${scores.us}-${scores.opp}.`;
    els.nextSet.textContent = setNumber === DECIDING_SET ? 'Start new match' : `Start set ${setNumber + 1}`;
  }

  function renderSelects() {
    const chosen = lineup.find((p) => p.id === selectedOnCourt);
    selectedOnCourt = chosen ? chosen.id : null;
    els.onCourtSelect.innerHTML = '';
    if (!chosen) {
      const none = document.createElement('option');
      none.value = '';
      none.textContent = 'Choose a player';
      els.onCourtSelect.appendChild(none);
    }
    const cover = liberoCover();
    lineup.forEach((player, index) => {
      const option = document.createElement('option');
      const pos = POSITIONS[index];
      const liberoIn = cover !== null && cover.index === index ? ' (libero in)' : '';
      option.value = player.id;
      option.textContent = `${pos.num} (${pos.code}) - ${player.role} ${player.label}${liberoIn}`;
      els.onCourtSelect.appendChild(option);
    });
    els.onCourtSelect.value = selectedOnCourt || '';

    const priorBench = els.benchSelect.value;
    els.benchSelect.innerHTML = '';
    bench.forEach((player) => {
      const option = document.createElement('option');
      option.value = player.id;
      option.textContent = `${player.role} ${player.label}`;
      els.benchSelect.appendChild(option);
    });
    if (bench.length > 0) {
      const match = bench.find((p) => p.id === priorBench) || bench[0];
      els.benchSelect.value = match.id;
    }
  }

  function renderBench() {
    els.benchList.innerHTML = '';
    bench.forEach((player) => {
      const card = document.createElement('div');
      card.className = 'bench-card';
      card.innerHTML = `<div class="pill">${player.role}</div>
        <div class="bench-name">${player.label}</div>
        <button class="ghost tiny" data-id="${player.id}">Select</button>`;
      card.querySelector('button').addEventListener('click', () => {
        els.benchSelect.value = player.id;
        setStatus(`${player.label} ready to sub`, 'info');
      });
      els.benchList.appendChild(card);
    });
  }

  function applyLogVisibility() {
    els.logList.classList.toggle('is-hidden', !logExpanded);
    els.toggleLog.textContent = logExpanded ? 'Hide log' : 'Show log';
  }

  function updateLogSummary() {
    if (!rallyHistory.length) {
      els.logSummary.textContent = 'No rallies logged yet.';
      return;
    }
    const latest = rallyHistory[0];
    els.logSummary.textContent = `Latest ${latest.score}: ${latest.copy}`;
  }

  function renderLog() {
    els.logList.innerHTML = '';
    rallyHistory.slice(0, 15).forEach((item) => {
      const li = document.createElement('li');
      const result = item.won ? 'Won' : 'Lost';
      const tag = item.won ? 'pill win' : 'pill loss';
      li.innerHTML = `<span class="${tag}">${result}</span>
        <span class="log-copy">${item.copy}</span>
        <span class="log-score">${item.score}</span>`;
      els.logList.appendChild(li);
    });
    updateLogSummary();
    applyLogVisibility();
  }

  function updateContext() {
    const modeCopy = currentMode === 'serve'
      ? 'Serving: follow the rotation lane, then move to perimeter defense.'
      : 'Receiving: honor overlaps, then flow to attack after first contact.';
    els.contextLine.textContent = `${modeCopy} ${rotationLabel('Rotation')}.`;
  }

  // The status line on screen. It is not a live region: use setStatus to have it spoken,
  // or include the news in the announcement that follows.
  function showStatus(message, tone = 'muted') {
    els.subStatus.textContent = message;
    els.subStatus.dataset.tone = tone;
  }

  function setStatus(message, tone = 'muted') {
    showStatus(message, tone);
    announce(message);
  }

  function updateUndo() {
    els.undo.disabled = undoStack.length === 0;
  }

  // `phaseAfter` is the phase play continues in: a side-out win rotates while still in
  // receive but goes on to serve, and the libero change depends on which phase it is.
  function rotateLineup(phaseAfter) {
    const before = liberoCover();
    lineup = rotated(lineup, 1);
    rotationIndex = (rotationIndex + 1) % 6;
    const change = liberoChangeText(before, liberoCover(lineup, phaseAfter));
    showStatus(`Rotation advanced clockwise after a side-out.${change ? ` ${change}` : ''}`, 'info');
    renderCourt();
    renderSelects();
    updateContext();
    return change;
  }

  function makeSubstitution() {
    if (!els.onCourtSelect.value || !els.benchSelect.value) {
      setStatus('Choose a player on court and a bench player first.', 'alert');
      return;
    }
    const courtIndex = lineup.findIndex((p) => p.id === els.onCourtSelect.value);
    const benchIndex = bench.findIndex((p) => p.id === els.benchSelect.value);
    if (courtIndex < 0 || benchIndex < 0) {
      setStatus('Cannot find selection; refresh and try again.', 'alert');
      return;
    }
    endStudy();
    const incoming = bench.splice(benchIndex, 1)[0];
    const outgoing = lineup[courtIndex];
    lineup[courtIndex] = incoming;
    bench.push(outgoing);
    selectedOnCourt = incoming.id;
    setStatus(`${incoming.label} (${incoming.role}) in for ${outgoing.label}.`, 'info');
    renderSelects();
    renderBench();
    renderCourt();
    updateContext();
    saveState();
    announce(els.subStatus.textContent, liberoNoteText());
  }

  function snapshot() {
    return {
      scores: { ...scores },
      lineup: [...lineup],
      bench: [...bench],
      rotationIndex,
      currentMode,
      selectedOnCourt,
      setNumber,
      setStartMode,
      rallyHistory: rallyHistory.map((item) => ({ ...item }))
    };
  }

  function logRally(won) {
    if (setWinner()) return;
    endStudy();
    undoStack.push(snapshot());
    const before = currentMode;
    if (scores.us + scores.opp === 0) setStartMode = before;
    let libero = '';
    if (won) {
      scores.us += 1;
      if (before === 'receive') {
        libero = rotateLineup('serve');
        setMode('serve');
      }
    } else {
      scores.opp += 1;
      if (before === 'serve') {
        libero = setMode('receive', true);
      }
    }
    renderScores();

    const note = won
      ? before === 'receive' ? 'Side-out, we serve.' : 'Held serve.'
      : before === 'serve' ? 'Lost serve.' : 'Still receiving.';
    const winner = setWinner();
    const setNote = winner ? ` Set ${setNumber} won by ${winner === 'us' ? 'Us' : 'Opp'}.` : '';
    const copy = `${note} ${rotationLabel()}.${setNote}`;
    rallyHistory.unshift({
      won,
      copy,
      score: `${scores.us}-${scores.opp}`
    });
    if (rallyHistory.length > 20) {
      rallyHistory.pop();
    }
    renderLog();
    updateContext();
    updateUndo();
    saveState();
    announceScore('', libero);
  }

  // Start the next set (or, after the fifth, a new match at set 1): the score and
  // log clear, players return to their Rotation 1 positions (substitutes stay on),
  // and the team that received first last set serves first (in sets 2 to 4; the
  // deciding set and a new match keep the phase, as a coin toss decides). Undo can step back.
  function startNextSet() {
    if (!setWinner()) return;
    endStudy();
    undoStack.push(snapshot());
    setNumber = setNumber === DECIDING_SET ? 1 : setNumber + 1;
    const tossDecides = setNumber === 1 || setNumber === DECIDING_SET;
    const nextMode = tossDecides ? currentMode : setStartMode === 'serve' ? 'receive' : 'serve';
    setStartMode = null;
    scores.us = 0;
    scores.opp = 0;
    rallyHistory.length = 0;
    // Undo the clockwise rotations so position 1 again holds the Rotation 1 server.
    const back = (6 - rotationIndex) % 6;
    lineup = [...lineup.slice(back), ...lineup.slice(0, back)];
    rotationIndex = 0;
    selectedOnCourt = null;
    setMode(nextMode);
    renderScores();
    renderSelects();
    renderCourt();
    renderLog();
    updateUndo();
    const phase = nextMode === 'serve' ? 'serving' : 'receiving';
    const toss = tossDecides ? ' A coin toss decides who serves first: use the switch button by the court to change it.' : '';
    showStatus(`Set ${setNumber} started: 0-0, Rotation 1, ${phase} first.${toss}`, 'info');
    saveState();
    announceScore(`Set ${setNumber} started.`, `${toss} ${liberoNoteText()}`.trim());
  }

  // Restore the score, set, lineup, bench, rotation and serve/receive phase from
  // just before the most recent undoable change.
  function undoRally() {
    const prior = undoStack.pop();
    if (!prior) {
      setStatus('Nothing to undo yet.', 'muted');
      updateUndo();
      return;
    }
    endStudy();
    const undidSetStart = prior.setNumber !== setNumber;
    // Using a studied rotation is undoable too, and leaves the score as it was.
    const undidRally = prior.scores.us !== scores.us || prior.scores.opp !== scores.opp;
    setNumber = prior.setNumber;
    setStartMode = prior.setStartMode;
    scores.us = prior.scores.us;
    scores.opp = prior.scores.opp;
    lineup = prior.lineup;
    bench = prior.bench;
    rotationIndex = prior.rotationIndex;
    if (!prior.lineup.some((p) => p.id === selectedOnCourt)) selectedOnCourt = prior.selectedOnCourt;
    rallyHistory.length = 0;
    rallyHistory.push(...prior.rallyHistory);
    setMode(prior.currentMode);
    renderScores();
    renderSelects();
    renderBench();
    renderCourt();
    renderLog();
    updateUndo();
    const phase = prior.currentMode === 'serve' ? 'serving' : 'receiving';
    saveState();
    announceScore('Undone.', liberoNoteText());
    if (undidSetStart) {
      showStatus(`Back to the end of Set ${setNumber}: ${scores.us}-${scores.opp}.`, 'info');
      return;
    }
    const what = undidRally ? 'Undid last rally' : 'Undid the study mode change';
    showStatus(`${what}: ${scores.us}-${scores.opp}, ${rotationLabel('Rotation')}, ${phase}.`, 'info');
  }

  function resetMatch() {
    const confirmed = confirm('Reset the session? This clears the score, the set number, the rally log and all substitutions.');
    if (!confirmed) {
      setStatus('Reset cancelled. Nothing was cleared.', 'muted');
      return;
    }
    endStudy();
    scores.us = 0;
    scores.opp = 0;
    setNumber = 1;
    setStartMode = null;
    rallyHistory.length = 0;
    undoStack.length = 0;
    lineup = [...defaultLineup];
    bench = [...defaultBench];
    rotationIndex = 0;
    selectedOnCourt = null;
    setMode('receive');
    renderScores();
    renderSelects();
    renderBench();
    renderCourt();
    renderLog();
    updateUndo();
    showResumeBanner(false);
    saveState();
    showStatus('Session reset. Set 1, back in receive to start.', 'info');
    announceScore('Session reset.', liberoNoteText());
  }

  function toggleLibero() {
    withLibero = Boolean(els.liberoToggle.checked);
    renderCourt();
    renderSelects();
    setStatus(
      withLibero
        ? 'Libero on: the libero replaces the back-row middle, who returns on reaching the front row. The libero never serves.'
        : 'Libero off: the bare 5-1, with both middles playing every rotation.',
      'info'
    );
    announce(els.subStatus.textContent, liberoNoteText());
    saveState();
  }

  function toggleLogList() {
    logExpanded = !logExpanded;
    applyLogVisibility();
    saveState();
  }

  function initEvents() {
    els.toggleMode.addEventListener('click', toggleMode);
    els.studyStart.addEventListener('click', startStudy);
    els.studyPrev.addEventListener('click', () => stepStudy(-1));
    els.rotate.addEventListener('click', () => stepStudy(1));
    els.studyUse.addEventListener('click', useStudy);
    els.studyExit.addEventListener('click', exitStudy);
    els.liberoToggle.addEventListener('change', toggleLibero);
    els.makeSub.addEventListener('click', makeSubstitution);
    els.logWin.addEventListener('click', () => logRally(true));
    els.logLoss.addEventListener('click', () => logRally(false));
    els.undo.addEventListener('click', undoRally);
    els.nextSet.addEventListener('click', startNextSet);
    els.reset.addEventListener('click', resetMatch);
    els.toggleLog.addEventListener('click', toggleLogList);
    els.onCourtSelect.addEventListener('change', (evt) => selectPlayer(evt.target.value || null));
    els.startOver.addEventListener('click', resetMatch);
    els.keepGoing.addEventListener('click', () => showResumeBanner(false));
  }

  function renderAll() {
    renderStudy();
    setMode(currentMode);
    renderScores();
    renderSelects();
    renderBench();
    renderCourt();
    renderLog();
    updateContext();
    updateUndo();
    showStatus('Tap a player on court to choose them for a sub.', 'info');
  }

  // Cache the app shell so it opens offline after the first visit.
  function registerServiceWorker() {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
    });
  }

  const saved = loadSavedState();
  if (saved) applySavedState(saved);
  initEvents();
  initWakeLock();
  renderAll();
  if (saved && hasProgress(saved)) {
    showResumeBanner(true);
    showStatus('Resumed where you left off. Tap a player on court to choose them for a sub.', 'info');
  }
  registerServiceWorker();
})();
