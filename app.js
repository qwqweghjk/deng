(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var gridEl = $('grid');
  var moveNumEl = $('moveNum');
  var bestLabelEl = $('bestLabel');
  var subLabelEl = $('subLabel');
  var hintLineEl = $('hintLine');
  var tabsEl = $('tabs');
  var maskEl = $('mask');
  var cardMaskEl = $('cardMask');
  var passMaskEl = $('passMask');
  var introEl = $('intro');
  var badgeEl = $('badge');

  var today = new Date();
  var dateKey = ymd(today);
  var LEVEL_MAX = 30;
  var BUILD = 0;

  // 成绩卡右下角二维码，指向在线版本
  var CARD_QR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAZAAAAGQAQMAAAC6caSPAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAACMklEQVR4nO3bS3KDMAwGYGVYZMkROApHw0fjKByBJYtMVPTwgzZNN7XrzvxaECfxl5XGyMIhQvQZnGMnup2XRUfD+UEgmpgfckkBAtKCHJ6fMttiSCOPieNoBgFpRGbJ0NWTWPOXaJH8DZnc5ZsDBORvSE5iX1tBQHogms5nbHbzNwcC0j+xUPK08cic3fvqAgSkBsmhZOQgFayVCsNJftiLgYBUIJdY2GaPNpucvAsQkAok3vfZi9eYybK26qXI5AMEpFtiMfKqs/1CXryWscmnM4OAtCDnlkkKhKJFkBqqiyzHuiZfkxgEpDah1OL37VTw2V7BaugX56+vICAtiOSokltcSUP8JXPks6ayVAAB6ZDMn/pVDxttqbXK9paKB6kgIFUJS6lAvruSUZ4YUovA3sdMBgGpTQ5P4ms6B+nuh/w09S6ZXJQKICCVyeyZnG/+u+2pltRLfXnfBwHpibC1COKFyhYBF7FZ7xUEpAWJazLHztWSTkFrlWCjI00FAWlCbIHVJM5Hoh6pVNAk5lelAghIPZLbUKE8of9lv68vICB9kkssz6J9NflEXZjvUYKANCCcY78+u9psYY4tAr5srEBAqhJ/JT8FraehcueKUiZvKd9BQBqQWbJ0Lf8zUrahYp7rfX8FAfknhO24KWnypz4BH1Y5xKIXBKQpyRsrP4DCZXyT/CAgv04sbqmCHYqc3gpyffYKAlKR5Mgt/t3bULqnGmw2v96LgYD0QRA9xgdY2+B55ppWlwAAAABJRU5ErkJggg==';

  // ===== 可以改的配置 =====
  var CONFIG = {
    author: '63697258636',  // 你的小红书号，会印在成绩卡上
    freeLevels: 10,      // 前多少关免费
    passHead: '灯',      // 口令格式：灯 + 四位月日 + 亮，例如 灯1213亮
    passTail: '亮',
    passHint: '前 10 关随便玩。第 11 关开始要口令，口令每天换一次，私信作者要当天的口令。'
  };

  function ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function md(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function todayKey() { return ymd(new Date()); }

  /* ================= 分享深链 =================
     ?d=20261213  打开某一天的每日关
     ?lv=12       直接进第 12 关（要口令的关卡照样弹口令） */
  var BASE_URL = 'https://qwqweghjk.github.io/deng/';
  var DEEP = (function () {
    var out = {};
    var q = String((typeof location !== 'undefined' && location.search) || '').replace(/^\?/, '');
    var parts = q ? q.split('&') : [];
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      if (!kv[0]) continue;
      try { out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } catch (e) {}
    }
    return out;
  })();

  function deepDay() {
    var s = String(DEEP.d || '');
    if (!/^\d{8}$/.test(s)) return false;
    var y = +s.slice(0, 4), mo = +s.slice(4, 6), da = +s.slice(6, 8);
    var t = new Date(y, mo - 1, da);
    if (t.getFullYear() !== y || t.getMonth() !== mo - 1 || t.getDate() !== da) return false;
    today = t;
    dateKey = ymd(t);
    return true;
  }
  function deepLevel() {
    var n = parseInt(DEEP.lv, 10);
    return (n >= 1 && n <= 30) ? n : 0;
  }
  function shareLink() {
    if (game.mode === 'daily') return BASE_URL + '?d=' + dateKey.replace(/-/g, '');
    if (game.mode === 'level') return BASE_URL + '?lv=' + game.level;
    if (game.challenge) {
      return BASE_URL + '?seed=' + encodeURIComponent(game.seed) + '&p=' + game.presses + '&sz=' + game.size;
    }
    return BASE_URL;
  }

  /* ================= 平台能力（window.xhs） ================= */
  function api() { return (window.xhs && window.xhs.miniTool) || null; }
  function has(name) {
    var mt = api();
    return !!(mt && typeof mt[name] === 'function');
  }
  function readBuild() {
    var lo = window.xhs && window.xhs.launchOptions;
    var env = lo && lo.miniToolEnv;
    var b = Number(env && env.buildVersion) || 0;
    if (b) BUILD = b;
  }
  function ver() { return Math.floor(BUILD / 1000); }
  function atLeast(v) { return ver() >= v; }

  /* ================= 本地缓存 =================
     小红书容器内用容器 Storage；普通浏览器（GitHub Pages / itch 等）用 localStorage */
  function webStorage() {
    try { return window.localStorage || null; } catch (e) { return null; }
  }

  var Store = {
    cache: {},
    get: function (k) {
      var v = this.cache[k];
      return v === undefined ? null : v;
    },
    num: function (k) {
      var v = this.get(k);
      return v === null ? 0 : (Number(v) || 0);
    },
    set: function (k, v) {
      var s = String(v);
      this.cache[k] = s;
      var mt = api();
      if (mt && typeof mt.setStorage === 'function') {
        try { mt.setStorage({ key: k, data: s, fail: function () {} }); } catch (e) {}
        return;
      }
      var ls = webStorage();
      if (ls) { try { ls.setItem(k, s); } catch (e) {} }
    }
  };

  function loadStore(done) {
    var mt = api();
    if (!mt || typeof mt.getStorageInfo !== 'function' || typeof mt.getStorage !== 'function') {
      var ls = webStorage();
      if (ls) {
        try {
          for (var j = 0; j < ls.length; j++) {
            var lk = ls.key(j);
            if (lk && lk.indexOf('deng:') === 0) Store.cache[lk] = ls.getItem(lk);
          }
        } catch (e) {}
      }
      done();
      return;
    }
    var keys = [];
    var i = 0;
    function next() {
      if (i >= keys.length) { done(); return; }
      var k = keys[i++];
      try {
        mt.getStorage({
          key: k,
          success: function (res) {
            if (res && typeof res.data === 'string') Store.cache[k] = res.data;
            next();
          },
          fail: function () { next(); }
        });
      } catch (e) { next(); }
    }
    try {
      mt.getStorageInfo({
        success: function (res) {
          keys = (res && res.keys) ? res.keys.slice() : [];
          next();
        },
        fail: function () { done(); }
      });
    } catch (e) { done(); }
  }

  /* ================= 口令 ================= */
  function expectedPass() {
    var d = new Date();
    return CONFIG.passHead + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + CONFIG.passTail;
  }
  function unlockedToday() { return Store.get('deng:pass') === todayKey(); }
  function needPass(level) { return level > CONFIG.freeLevels && !unlockedToday(); }

  var game = {
    mode: 'daily', level: 1, size: 5,
    initial: [], state: [], history: [],
    optimal: 0, budget: 0, won: false,
    startedAt: 0, usedMs: 0, seed: ''
  };

  var hintTimer = 0;
  var actx = null;
  var soundOn = true;
  var cardData = '';

  /* ================= 音效 ================= */
  function ac() {
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
    }
    return actx;
  }
  function tone(freq, dur, type, vol, delay) {
    if (!soundOn) return;
    var c = ac();
    if (!c) return;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.16));
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + (dur || 0.16) + 0.04);
  }
  function sfxClick() { tone(720, 0.05, 'square', 0.04); }
  function sfxLit(step) { tone(520 + step * 45, 0.12, 'sine', 0.06, 0.02); }
  function sfxOver() { tone(190, 0.18, 'sawtooth', 0.045); }
  function sfxWin() {
    [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.26, 'sine', 0.07, i * 0.09); });
  }

  /* ================= 工具 ================= */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clockText(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  /* ================= 棋盘逻辑 ================= */
  function neighbors(i, S) {
    var r = Math.floor(i / S), c = i % S, out = [i];
    if (r > 0) out.push(i - S);
    if (r < S - 1) out.push(i + S);
    if (c > 0) out.push(i - 1);
    if (c < S - 1) out.push(i + 1);
    return out;
  }

  // 求“把当前局面全部点亮”的所有按法（按步数升序）
  function solve(state, S) {
    var N = S * S, i, j, c, k, sel, tmp;
    var rows = [];
    for (i = 0; i < N; i++) {
      var mask = 0;
      var nb = neighbors(i, S);
      for (j = 0; j < nb.length; j++) mask |= (1 << nb[j]);
      rows.push({ mask: mask, rhs: state[i] ? 0 : 1 });
    }
    var pivots = [];
    var row = 0;
    for (c = 0; c < N && row < N; c++) {
      sel = -1;
      for (k = row; k < N; k++) { if ((rows[k].mask >>> c) & 1) { sel = k; break; } }
      if (sel < 0) continue;
      tmp = rows[row]; rows[row] = rows[sel]; rows[sel] = tmp;
      for (k = 0; k < N; k++) {
        if (k !== row && ((rows[k].mask >>> c) & 1)) {
          rows[k].mask ^= rows[row].mask;
          rows[k].rhs ^= rows[row].rhs;
        }
      }
      pivots.push(c);
      row++;
    }
    for (k = row; k < N; k++) { if (rows[k].mask === 0 && rows[k].rhs === 1) return []; }

    var isPivot = {};
    for (i = 0; i < pivots.length; i++) isPivot[pivots[i]] = true;
    var free = [];
    for (c = 0; c < N; c++) if (!isPivot[c]) free.push(c);

    var particular = new Array(N).fill(0);
    for (i = 0; i < pivots.length; i++) particular[pivots[i]] = rows[i].rhs;

    var basis = [];
    for (var fi = 0; fi < free.length; fi++) {
      var f = free[fi];
      var v = new Array(N).fill(0);
      v[f] = 1;
      for (i = 0; i < pivots.length; i++) {
        var s = 0;
        for (var fj = 0; fj < free.length; fj++) {
          if ((rows[i].mask >>> free[fj]) & 1) s ^= v[free[fj]];
        }
        v[pivots[i]] = rows[i].rhs ^ s;
      }
      basis.push(v);
    }

    var sols = [];
    var total = Math.min(1 << basis.length, 256);
    for (var m = 0; m < total; m++) {
      var x = particular.slice();
      for (var b = 0; b < basis.length; b++) {
        if ((m >>> b) & 1) { for (i = 0; i < N; i++) x[i] ^= basis[b][i]; }
      }
      var presses = [];
      for (i = 0; i < N; i++) if (x[i]) presses.push(i);
      sols.push(presses);
    }
    sols.sort(function (a, b2) { return a.length - b2.length; });
    return sols;
  }

  function makePuzzle(seedText, S, presses) {
    var rnd = rng(hash(seedText));
    var picked = {};
    var count = 0, guard = 0;
    while (count < presses && guard++ < 400) {
      var idx = Math.floor(rnd() * S * S);
      if (!picked[idx]) { picked[idx] = true; count++; }
    }
    var st = new Array(S * S).fill(true);
    for (var key in picked) {
      var nb = neighbors(Number(key), S);
      for (var j = 0; j < nb.length; j++) st[nb[j]] = !st[nb[j]];
    }
    return st;
  }

  /* ================= 存档读取 ================= */
  function readStreak() {
    try { return JSON.parse(Store.get('deng:streak') || 'null'); } catch (e) { return null; }
  }
  function aliveStreak() {
    var s = readStreak();
    if (!s || !s.d) return 0;
    var y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    return (s.d === dateKey || s.d === ymd(y)) ? (s.n || 0) : 0;
  }
  function bumpStreak() {
    var s = readStreak();
    if (s && s.d === dateKey) return s.n || 1;
    var y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    var n = (s && s.d === ymd(y)) ? (s.n || 0) + 1 : 1;
    Store.set('deng:streak', JSON.stringify({ d: dateKey, n: n }));
    return n;
  }
  function dailyBest() {
    var v = Store.get('deng:daily:' + dateKey);
    return v === null ? null : Number(v);
  }
  function saveDailyBest(m) {
    var cur = dailyBest();
    if (cur === null || m < cur) Store.set('deng:daily:' + dateKey, String(m));
  }

  /* ================= 渲染 ================= */
  function buildGrid() {
    var N = game.size * game.size;
    gridEl.className = 'grid g' + game.size;
    gridEl.innerHTML = '';
    for (var i = 0; i < N; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cell';
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 格');
      (function (idx) {
        b.addEventListener('click', function () { onCell(idx); });
      })(i);
      gridEl.appendChild(b);
    }
  }

  function render() {
    var cells = gridEl.children;
    for (var i = 0; i < game.state.length; i++) {
      cells[i].classList.toggle('on', !!game.state[i]);
      cells[i].setAttribute('aria-pressed', game.state[i] ? 'true' : 'false');
    }
    moveNumEl.textContent = String(game.history.length);
    moveNumEl.classList.toggle('over', game.history.length > game.budget && !game.won);
    bestLabelEl.textContent = game.won ? ('最少 ' + game.optimal + ' 步') : ('预算 ' + game.budget + ' 步');
    $('btnUndo').disabled = game.won || !game.history.length;
    $('btnHint').disabled = game.won;
  }

  function paintHead() {
    var yest = aliveStreak();
    var sub;
    if (game.mode === 'daily') {
      var best = dailyBest();
      var yb = Store.get('deng:daily:' + ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)));
      sub = md(today);
      if (best !== null) sub += ' · 今日已过 ' + best + ' 步';
      if (yest) sub += ' · 连续 ' + yest + ' 天';
      if (best === null && yb !== null) sub += ' · 昨天 ' + yb + ' 步';
      if (best === null && !yest && yb === null) sub += ' · 每日一关';
    } else if (game.mode === 'level') {
      sub = '第 ' + game.level + ' 关 / ' + LEVEL_MAX + ' · ' + game.size + '×' + game.size;
      if (game.level > CONFIG.freeLevels && !unlockedToday()) sub += ' · 需口令';
    } else {
      if (game.challenge) {
        sub = '挑战局 · ' + game.size + '×' + game.size + ' · 同一盘面比步数';
      } else {
        var rc = Store.num('deng:random:clears');
        sub = '随机局 · ' + game.size + '×' + game.size + (rc ? (' · 已过 ' + rc + ' 局') : '');
      }
    }
    subLabelEl.textContent = sub;
    var tabs = tabsEl.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('on', tabs[i].getAttribute('data-mode') === game.mode);
    }
  }

  /* ================= 开局 ================= */
  function startRound(cfg) {
    var tries = 0, state = null, sols = null;
    do {
      state = makePuzzle(cfg.seed + (tries ? '#' + tries : ''), cfg.size, cfg.presses);
      sols = solve(state, cfg.size);
      tries++;
    } while ((!sols.length || sols[0].length < 2) && tries < 60);

    game.mode = cfg.mode;
    game.level = cfg.level || 1;
    game.size = cfg.size;
    game.seed = cfg.seed;
    game.presses = cfg.presses;
    game.challenge = !!cfg.challenge;
    game.initial = state.slice();
    game.state = state.slice();
    game.history = [];
    game.won = false;
    game.startedAt = 0;
    game.usedMs = 0;
    game.optimal = sols[0].length;
    game.budget = game.optimal + 2;

    buildGrid();
    clearHint();
    hintLineEl.textContent = '';
    badgeEl.classList.remove('show');
    maskEl.classList.remove('show');
    cardMaskEl.classList.remove('show');
    paintHead();
    render();
    keepAwake(true);
  }

  function startDaily() {
    startRound({ mode: 'daily', size: 5, presses: 7, seed: 'daily-' + dateKey });
  }
  function startLevel(n) {
    var size = n <= 8 ? 3 : (n <= 16 ? 4 : 5);
    var presses;
    if (size === 3) presses = [2, 3, 3, 4, 4, 4, 5, 5][n - 1];
    else if (size === 4) presses = [4, 4, 5, 5, 6, 6, 7, 7][n - 9];
    else presses = [7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13][n - 17];
    startRound({ mode: 'level', level: n, size: size, presses: presses, seed: 'lv-' + n });
  }
  function randCode() {
    return Date.now().toString(36) + '-' + Math.floor(Math.random() * 1679616).toString(36);
  }
  function startRandom() {
    var presses = 8 + Math.floor(Math.random() * 4);
    startRound({ mode: 'random', size: 5, presses: presses, seed: randCode() });
  }
  function startChallenge(seed, presses, size) {
    startRound({ mode: 'random', size: size || 5, presses: presses || 9, seed: seed, challenge: true });
  }

  function keepAwake(on) {
    var mt = api();
    if (!mt || typeof mt.setKeepScreenOn !== 'function' || !atLeast(9550)) return;
    try { mt.setKeepScreenOn({ keepScreenOn: !!on, fail: function () {} }); } catch (e) {}
  }

  /* ================= 口令弹层 ================= */
  var pendingLevel = 1;

  function askPass(level) {
    pendingLevel = level;
    $('passInput').value = '';
    $('passTip').textContent = '';
    passMaskEl.classList.add('show');
    setTimeout(function () { try { $('passInput').focus(); } catch (e) {} }, 60);
  }

  function tryPass() {
    var v = String($('passInput').value || '').replace(/\s/g, '');
    if (v && v === expectedPass()) {
      Store.set('deng:pass', todayKey());
      passMaskEl.classList.remove('show');
      toast('解锁了，今天都能玩');
      startLevel(pendingLevel);
    } else {
      $('passTip').textContent = '口令不对 · 去看今天的笔记评论区';
    }
  }

  /* ================= 交互 ================= */
  function flip(i) {
    var before = game.state.slice();
    var nb = neighbors(i, game.size);
    for (var j = 0; j < nb.length; j++) game.state[nb[j]] = !game.state[nb[j]];
    var cells = gridEl.children;
    for (var k = 0; k < game.state.length; k++) {
      if (game.state[k] !== before[k]) {
        cells[k].classList.remove('flip');
        void cells[k].offsetWidth;
        cells[k].classList.add('flip');
      }
    }
  }

  function onCell(i) {
    if (game.won) return;
    if (!game.startedAt) game.startedAt = Date.now();
    game.history.push(i);
    flip(i);
    clearHint();
    hintLineEl.textContent = '';
    sfxClick();
    var m = game.history.length;
    if (m > game.budget) sfxOver(); else sfxLit(m);
    if (m === game.budget + 1) toast('超出预算了，还能继续，只是拿不到三星');
    render();
    if (game.state.every(Boolean)) finish();
  }

  function undo() {
    if (game.won || !game.history.length) return;
    var i = game.history.pop();
    flip(i);
    clearHint();
    hintLineEl.textContent = '';
    render();
  }

  function clearHint() {
    if (hintTimer) { clearTimeout(hintTimer); hintTimer = 0; }
    var cells = gridEl.children;
    for (var i = 0; i < cells.length; i++) cells[i].classList.remove('hint');
  }

  function showHint() {
    if (game.won) return;
    if (!game.history.length) game.startedAt = Date.now();
    var sols = solve(game.state, game.size);
    if (!sols.length) { toast('这一局没有解'); return; }
    var best = sols[0];
    if (!best.length) return;
    clearHint();
    gridEl.children[best[0]].classList.add('hint');
    hintLineEl.textContent = '还要 ' + best.length + ' 步 · 先按高亮的这一格';
    hintTimer = setTimeout(function () {
      clearHint();
      hintTimer = 0;
    }, 3200);
  }

  /* ================= 结算 ================= */
  function finish() {
    game.won = true;
    game.usedMs = game.startedAt ? (Date.now() - game.startedAt) : 0;
    var m = game.history.length;
    var opt = game.optimal;
    var stars = m <= opt ? 3 : (m <= opt + 2 ? 2 : 1);

    var extra = [];
    if (game.mode === 'daily') {
      saveDailyBest(m);
      var n = bumpStreak();
      var bestToday = dailyBest();
      extra.push('连续 ' + n + ' 天');
      if (bestToday !== null && bestToday !== m) extra.push('今日最佳 ' + bestToday + ' 步');
      $('btnNext').style.display = 'none';
      $('streakLine').textContent = '下一关 · --:--:--';
      tick();
    } else if (game.mode === 'level') {
      var prog = Store.num('deng:level');
      if (game.level > prog) Store.set('deng:level', String(game.level));
      $('btnNext').style.display = '';
      $('btnNext').textContent = game.level >= LEVEL_MAX ? '从头再闯' : '下一关';
      $('streakLine').textContent = '已通关第 ' + game.level + ' 关';
    } else {
      var rc = Store.num('deng:random:clears') + 1;
      Store.set('deng:random:clears', String(rc));
      extra.push('随机局第 ' + rc + ' 局');
      $('btnNext').style.display = '';
      $('btnNext').textContent = '再来一局';
      $('streakLine').textContent = '累计已过 ' + rc + ' 局';
    }

    $('winMoves').textContent = m + ' 步';
    $('winMsg').textContent = m <= opt ? '一步没多走，最短解' : (m <= opt + 2 ? '压着预算过线' : '绕了几步，最短是 ' + opt + ' 步');
    $('winStars').textContent = '★★★☆☆☆'.slice(3 - stars, 6 - stars);
    $('winMeta').textContent = '最少 ' + opt + ' 步 · 用时 ' + clockText(game.usedMs) + (extra.length ? ' · ' + extra.join(' · ') : '');

    paintHead();
    render();
    badgeEl.classList.add('show');
    sfxWin();
    keepAwake(false);
    maskEl.classList.add('show');
  }

  /* ================= 成绩卡 ================= */
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) { g.roundRect(x, y, w, h, r); return; }
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function modeText() {
    if (game.mode === 'daily') return '每日一关';
    if (game.mode === 'level') return '闯关 · 第 ' + game.level + ' 关';
    if (game.challenge) return '挑战局';
    return '随机局';
  }

  var qrImg = null;
  function preloadQR() {
    if (qrImg || !CARD_QR) return;
    qrImg = new Image();
    qrImg.onerror = function () { qrImg = { failed: true }; };
    qrImg.src = CARD_QR;
  }

  function drawCard(qr) {
    var W = 720, H = 1080;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var FONT = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
    var S = game.size;

    g.fillStyle = '#0b0e14';
    g.fillRect(0, 0, W, H);
    var rg = g.createRadialGradient(W / 2, -80, 0, W / 2, -80, 680);
    rg.addColorStop(0, 'rgba(255,194,75,.24)');
    rg.addColorStop(1, 'rgba(255,194,75,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, W, H);

    g.textAlign = 'center';
    g.fillStyle = '#eef2f9';
    g.font = '800 84px ' + FONT;
    g.fillText('点灯', W / 2, 130);

    g.fillStyle = '#8b95ab';
    g.font = '400 32px ' + FONT;
    g.fillText(md(today) + ' · ' + modeText(), W / 2, 186);

    // 棋盘（开局样式，保留这一局的样子）
    var total = 430, gap = 14;
    var cell = (total - gap * (S - 1)) / S;
    var ox = (W - total) / 2, oy = 222;
    for (var i = 0; i < game.initial.length; i++) {
      var r = Math.floor(i / S), c = i % S;
      var x = ox + c * (cell + gap), y = oy + r * (cell + gap);
      roundRect(g, x, y, cell, cell, cell * 0.24);
      if (game.initial[i]) {
        var lg = g.createRadialGradient(x + cell * .34, y + cell * .28, 4, x + cell / 2, y + cell / 2, cell * .74);
        lg.addColorStop(0, '#fff0c2');
        lg.addColorStop(.46, '#ffc24b');
        lg.addColorStop(1, '#ff9d3c');
        g.fillStyle = lg;
        g.shadowColor = 'rgba(255,194,75,.55)';
        g.shadowBlur = 22;
        g.fill();
        g.shadowBlur = 0;
      } else {
        g.fillStyle = '#1a1f2b';
        g.fill();
      }
    }

    // 完成徽章
    var by = oy + total + 58;
    var label = '✓ 全部点亮';
    g.font = '700 32px ' + FONT;
    var tw = g.measureText(label).width;
    var pw = tw + 52, ph = 56;
    roundRect(g, (W - pw) / 2, by - 40, pw, ph, 28);
    g.fillStyle = 'rgba(255,194,75,.14)';
    g.fill();
    g.strokeStyle = 'rgba(255,194,75,.6)';
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#ffc24b';
    g.fillText(label, W / 2, by - 2);

    // 成绩
    var m = game.history.length;
    var stars = m <= game.optimal ? 3 : (m <= game.optimal + 2 ? 2 : 1);
    g.fillStyle = '#ffc24b';
    g.font = '800 50px ' + FONT;
    g.fillText(m + ' 步 · ' + clockText(game.usedMs), W / 2, 782);
    g.fillStyle = '#ffc24b';
    g.font = '700 42px ' + FONT;
    g.fillText('★★★☆☆☆'.slice(3 - stars, 6 - stars), W / 2, 832);

    g.fillStyle = '#c9d2e2';
    g.font = '500 30px ' + FONT;
    var meta = '最少 ' + game.optimal + ' 步';
    if (game.mode === 'daily') meta += ' · 连续 ' + aliveStreak() + ' 天';
    g.fillText(meta, W / 2, 872);

    // 底部入口板：二维码 + 引导文案
    roundRect(g, 36, 888, 648, 166, 30);
    g.fillStyle = 'rgba(255,255,255,.045)';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.10)';
    g.lineWidth = 2;
    g.stroke();

    if (qr) {
      try { g.drawImage(qr, 56, 898, 146, 146); } catch (e) {}
      g.textAlign = 'left';
      g.fillStyle = '#eef2f9';
      g.font = '700 38px ' + FONT;
      g.fillText(game.mode === 'daily' ? '扫码玩这一关' : '扫码玩每日一关', 222, 968);
      g.fillStyle = '#8b95ab';
      g.font = '400 28px ' + FONT;
      g.fillText('@' + CONFIG.author + ' · 每天一关', 222, 1014);
    } else {
      g.textAlign = 'center';
      g.fillStyle = '#eef2f9';
      g.font = '700 38px ' + FONT;
      g.fillText(game.mode === 'daily' ? '扫码玩这一关' : '扫码玩每日一关', W / 2, 972);
      g.fillStyle = '#8b95ab';
      g.font = '400 28px ' + FONT;
      g.fillText('@' + CONFIG.author + ' · 每天一关', W / 2, 1016);
    }

    return cv.toDataURL('image/png');
  }

  function openCard() {
    if (!game.won) { toast('先通关再生成成绩卡'); return; }
    preloadQR();

    var done = false;
    function render() {
      if (done) return;
      done = true;
      var img = (qrImg && !qrImg.failed && qrImg.naturalWidth > 0) ? qrImg : null;
      cardData = drawCard(img);
      $('cardImg').src = cardData;
      cardMaskEl.classList.add('show');
    }

    if (!qrImg || qrImg.failed || qrImg.naturalWidth > 0) { render(); return; }
    qrImg.onload = render;
    setTimeout(render, 800);
  }
  function shareText() {
    var m = game.history.length;
    var stars = m <= game.optimal ? 3 : (m <= game.optimal + 2 ? 2 : 1);
    return '点灯 · ' + md(today) + ' · ' + modeText() + ' · ' + m + ' 步 ' + clockText(game.usedMs)
      + ' · ' + '★★★☆☆☆'.slice(3 - stars, 6 - stars) + ' · 最少 ' + game.optimal + ' 步 · @' + CONFIG.author + ' ' + shareLink();
  }

  // 平台不支持时只提示，不伪装成功
  function needApp(what) {
    toast('在 App 里打开才能' + what);
  }

  function downloadCard() {
    try {
      var a = document.createElement('a');
      a.href = cardData;
      a.download = '点灯-' + todayKey() + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('已开始下载图片');
    } catch (e) { toast('长按图片即可保存'); }
  }

  function saveCard() {
    if (!cardData) { openCard(); return; }
    var mt = api();
    if (!mt || typeof mt.saveImageToPhotosAlbum !== 'function' || !atLeast(9420)) { downloadCard(); return; }
    // 必须在点击回调里同步发起，平台安全检测不允许在异步回调中写相册
    mt.saveImageToPhotosAlbum({
      filePath: cardData,
      success: function () { toast('已存到相册'); },
      fail: function () { toast('没存成，检查相册权限'); }
    });
  }

  function fallbackCopy(t) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      toast(ok ? '文案已复制，去评论里粘贴' : '复制失败，请手动选择文字');
    } catch (e) { toast('复制失败，请手动选择文字'); }
  }

  function copyText(t) {
    var cb = null;
    try { cb = navigator.clipboard; } catch (e) {}
    if (cb && typeof cb.writeText === 'function') {
      cb.writeText(t).then(function () { toast('文案已复制，去评论里粘贴'); }, function () { fallbackCopy(t); });
      return;
    }
    fallbackCopy(t);
  }

  function postComment() {
    if (!cardData) { openCard(); return; }
    var mt = api();
    if (!mt || typeof mt.writeTempFile !== 'function' || typeof mt.interactionOpenApi !== 'function' || !atLeast(9490)) {
      copyText(shareText());
      return;
    }
    mt.writeTempFile({
      data: cardData,
      success: function (res) {
        var p = res && res.filePath;
        var payload = { action: 'post_comment', content: shareText() };
        if (p) payload.media_bean = [{ media_type: 'image', cover_image_url: p }];
        mt.interactionOpenApi({
          payload: payload,
          saveToAlbum: false,
          fail: function () { toast('评论区没打开，稍后再试'); }
        });
      },
      fail: function () { needApp('发到评论区'); }
    });
  }

  function toast(text) {
    var el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  function tick() {
    if (game.mode !== 'daily' || !game.won) return;
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
    var s = Math.max(0, Math.floor((next - now) / 1000));
    if (s <= 0) {
      today = new Date();
      dateKey = ymd(today);
      startDaily();
      toast('新的一天，新的一局');
      return;
    }
    var h = String(Math.floor(s / 3600)).padStart(2, '0');
    var m2 = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    var ss = String(s % 60).padStart(2, '0');
    $('streakLine').textContent = '下一关 · ' + h + ':' + m2 + ':' + ss;
  }

  /* ================= 绑定 ================= */
  $('btnUndo').addEventListener('click', undo);
  $('btnHint').addEventListener('click', showHint);
  $('btnShare').addEventListener('click', openCard);
  $('btnShareWin').addEventListener('click', openCard);
  $('btnSaveCard').addEventListener('click', saveCard);
  $('btnComment').addEventListener('click', postComment);
  $('btnCloseCard').addEventListener('click', function () { cardMaskEl.classList.remove('show'); });
  $('btnClose').addEventListener('click', function () { maskEl.classList.remove('show'); });
  $('btnStart').addEventListener('click', function () {
    introEl.classList.remove('show');
    Store.set('deng:seen', '1');
  });
  $('btnRules').addEventListener('click', function () { introEl.classList.add('show'); });
  $('btnSound').addEventListener('click', function () {
    soundOn = !soundOn;
    Store.set('deng:sound', soundOn ? '1' : '0');
    updateSoundLabel();
    if (soundOn) sfxClick();
  });
  $('btnReward').addEventListener('click', function () {
    var mt = api();
    if (!mt || typeof mt.rewardAuthor !== 'function') { toast('这里还打不开赞赏'); return; }
    try {
      mt.rewardAuthor({ fail: function () { toast('赞赏还没开通'); } });
    } catch (e) { toast('赞赏还没开通'); }
  });

  $('btnNext').addEventListener('click', function () {
    maskEl.classList.remove('show');
    if (game.mode === 'level') {
      var nextLv = game.level >= LEVEL_MAX ? 1 : game.level + 1;
      if (needPass(nextLv)) { askPass(nextLv); return; }
      startLevel(nextLv);
    } else {
      startRandom();
    }
  });

  $('btnPassOk').addEventListener('click', tryPass);
  $('btnPassClose').addEventListener('click', function () { passMaskEl.classList.remove('show'); });
  $('passInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); tryPass(); }
  });

  tabsEl.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('.tab') : null;
    if (!t) return;
    var mode = t.getAttribute('data-mode');
    if (mode === 'daily') startDaily();
    else if (mode === 'level') {
      var lv = Math.min(LEVEL_MAX, Math.max(1, Store.num('deng:level') ? Store.num('deng:level') + 1 : 1));
      if (needPass(lv)) { askPass(lv); return; }
      startLevel(lv);
    } else startRandom();
  });

  gridEl.addEventListener('keydown', function (e) {
    var idx = Array.prototype.indexOf.call(gridEl.children, e.target);
    if (idx < 0) return;
    var S = game.size, next = -1;
    if (e.key === 'ArrowLeft' && idx % S > 0) next = idx - 1;
    if (e.key === 'ArrowRight' && idx % S < S - 1) next = idx + 1;
    if (e.key === 'ArrowUp' && idx >= S) next = idx - S;
    if (e.key === 'ArrowDown' && idx < S * (S - 1)) next = idx + S;
    if (next >= 0) { e.preventDefault(); gridEl.children[next].focus(); }
  });

  window.addEventListener('resize', function () {
    document.documentElement.style.setProperty('--app-height', window.innerHeight + 'px');
  });

  /* ================= 启动 ================= */
  function updateSoundLabel() {
    $('btnSound').textContent = '音效：' + (soundOn ? '开' : '关');
  }

  function setupReward() {
    var mt = api();
    if (!mt || typeof mt.rewardAuthor !== 'function' || !atLeast(9533)) return;
    $('btnReward').style.display = '';
  }

  function relabelForWeb() {
    if (api()) return;
    var s = $('btnSaveCard'), c = $('btnComment');
    if (s) s.textContent = '保存图片';
    if (c) c.textContent = '复制文案';
  }

  function start() {
    soundOn = Store.get('deng:sound') !== '0';
    updateSoundLabel();
    $('passNote').textContent = CONFIG.passHint || ('前 ' + CONFIG.freeLevels + ' 关随便玩。第 ' + (CONFIG.freeLevels + 1)
      + ' 关开始要口令，口令每天换一次，写在今天的笔记评论区置顶。');
    if (Store.get('deng:seen') === '1') introEl.classList.remove('show');
    else introEl.classList.add('show');
    setupReward();
    relabelForWeb();
    deepDay();
    var lv = deepLevel();
    if (DEEP.seed) {
      var p = parseInt(DEEP.p, 10) || 9;
      var sz = parseInt(DEEP.sz, 10) || 5;
      if (p >= 1 && p <= 30 && (sz === 3 || sz === 4 || sz === 5)) startChallenge(String(DEEP.seed).slice(0, 40), p, sz);
      else startDaily();
    } else if (lv && !needPass(lv)) { startLevel(lv); }
    else { startDaily(); if (lv) askPass(lv); }
    setInterval(tick, 1000);
  }

  var started = false;
  function once() {
    if (started) return;
    started = true;
    start();
  }

  function boot() {
    readBuild();
    var mt = api();
    if (!BUILD && mt && typeof mt.getLaunchOptions === 'function') {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        loadStore(once);
      }, 700);
      try {
        mt.getLaunchOptions({
          success: function (res) {
            var env = res && res.miniToolEnv;
            var b = Number(env && env.buildVersion) || 0;
            if (b) BUILD = b;
          },
          fail: function () {},
          complete: function () {
            if (done) return;
            done = true;
            clearTimeout(timer);
            loadStore(once);
          }
        });
      } catch (e) {
        clearTimeout(timer);
        done = true;
        loadStore(once);
      }
    } else {
      loadStore(once);
    }
  }

  document.documentElement.style.setProperty('--app-height', window.innerHeight + 'px');
  boot();
})();

