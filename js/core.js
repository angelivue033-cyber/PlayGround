/* Coilbound — core helpers, run state, growth milestones, weapon picks. */
(function () {
  'use strict';

  const CB = window.CB = window.CB || {};
  const D = window.CB_DATA;
  CB.D = D;
  CB.TAU = Math.PI * 2;
  CB.MAX_WLV = 4;
  CB.WEAPON_BY_ID = Object.create(null);
  for (const w of D.WEAPONS) CB.WEAPON_BY_ID[w.id] = w;
  CB.BOON_BY_ID = Object.create(null);
  for (const b of D.BOONS) CB.BOON_BY_ID[b.id] = b;

  CB.DIRS = {
    up: { x: 0, y: -1, name: 'up' },
    down: { x: 0, y: 1, name: 'down' },
    left: { x: -1, y: 0, name: 'left' },
    right: { x: 1, y: 0, name: 'right' }
  };

  const $ = CB.$ = (id) => document.getElementById(id);
  const clamp = CB.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = CB.lerp = (a, b, t) => a + (b - a) * t;
  const rand = CB.rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  CB.randInt = (a, b) => Math.floor(rand(a, b + 1));
  CB.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  CB.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  CB.weightedPick = function (items, weightFn) {
    let total = 0;
    for (const it of items) total += weightFn(it);
    let r = Math.random() * total;
    for (const it of items) {
      r -= weightFn(it);
      if (r <= 0) return it;
    }
    return items[items.length - 1];
  };
  const dist2 = CB.dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  CB.dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));
  CB.angleDiff = (a, b) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  CB.lerpAngle = (a, b, t) => a + CB.angleDiff(a, b) * t;
  CB.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  CB.hash2 = function (x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  CB.fmt = (n) => Math.round(n).toLocaleString('en-US');

  /* ------------------------------------------------------------ best run */
  CB.best = { score: 0, wave: 0, length: 0, kills: 0 };
  CB.loadBest = function () {
    try {
      const raw = localStorage.getItem('coilbound-best');
      if (raw) {
        const b = JSON.parse(raw);
        if (b && typeof b.score === 'number') CB.best = { score: b.score, wave: b.wave || 0, length: b.length || 0, kills: b.kills || 0 };
      }
    } catch (e) { /* storage unavailable */ }
  };
  CB.submitBest = function (S) {
    if (S.score > CB.best.score) {
      CB.best = { score: S.score, wave: S.wave || 0, length: CB.getLength(S), kills: S.kills || 0 };
      try { localStorage.setItem('coilbound-best', JSON.stringify(CB.best)); } catch (e) { /* ignore */ }
      return true;
    }
    return false;
  };

  /* --------------------------------------------------------------- state */
  CB.createState = function (preview) {
    const st = {
      preview: !!preview,
      state: preview ? 'menu' : 'playing',
      cols: 24, rows: 16,
      wave: 0, waveActive: false, intermission: 0, waveStartLength: D.START_LENGTH,
      time: 0, score: 0, kills: 0, applesEaten: 0, wallSlams: 0, bossKills: 0, selfBites: 0,
      hp: 100, maxHp: 100, iframes: 0, wallIFrames: 0, hitFlash: 0, vignette: 0, deathT: 0,
      dmgMult: 1, killGrowthBonus: 0, appleHealBonus: 0, appleRate: 1, speedBonus: 1,
      growth: {
        pending: 0,
        prevMilestone: D.START_LENGTH,
        nextMilestone: Math.ceil(D.START_LENGTH * D.GROWTH_FACTOR),
        picks: 0,
        pendingPicks: 0,
        gained: 0
      },
      snake: {
        segments: [], prevSegments: [], dir: CB.DIRS.right, dirQueue: [],
        stepTimer: 0, stepInterval: 0.146, bumpT: 0, lastCut: 0
      },
      enemies: [], queue: [], spawnTimer: 0, spawnInterval: 0.85,
      apples: [], corpses: [], fangs: [], globs: [], mines: [], pools: [],
      enemyBullets: [], zaps: [], beams: [], rings: [], particles: [], texts: [],
      appleTimer: 8, weaponLv: Object.create(null), weaponCd: Object.create(null),
      haloAngle: 0, boss: null, waveBoss: null, levelChoices: [],
      cam: { x: 12, y: 8, snap: true, shake: 0, viewW: 27, viewH: 17, tile: 40, current: null },
      newBest: false, cause: '', overText: ''
    };
    for (const w of D.WEAPONS) { st.weaponLv[w.id] = 0; st.weaponCd[w.id] = 0; }
    return st;
  };

  CB.initSnake = function (S, hx, hy, dir) {
    const sg = S.snake;
    sg.dir = dir;
    sg.dirQueue = [];
    sg.segments = [];
    for (let i = 0; i < D.START_LENGTH; i++) sg.segments.push({ x: hx - dir.x * i, y: hy - dir.y * i });
    sg.prevSegments = sg.segments.map((s) => ({ x: s.x, y: s.y }));
    sg.stepInterval = CB.getStepInterval(S);
    sg.stepTimer = S.preview ? sg.stepInterval : 0;
    sg.bumpT = 0;
  };

  CB.getLength = function (S) {
    return S.snake.segments.length + S.growth.pending;
  };

  CB.getStepInterval = function (S) {
    const base = clamp(0.146 - 0.00010 * CB.getLength(S), 0.086, 0.146);
    return Math.max(0.062, base / S.speedBonus);
  };

  function interpPoint(S, i) {
    const sg = S.snake, segs = sg.segments, prev = sg.prevSegments;
    const c = segs[i];
    const p = prev[i] || prev[prev.length - 1] || c;
    const t = clamp(sg.stepTimer / sg.stepInterval, 0, 1);
    return { x: p.x + (c.x - p.x) * t + 0.5, y: p.y + (c.y - p.y) * t + 0.5 };
  }

  CB.getHeadPos = function (S) {
    const sg = S.snake, c = sg.segments[0];
    const p = sg.prevSegments[0] || c;
    const t = clamp(sg.stepTimer / sg.stepInterval, 0, 1);
    return { x: p.x + (c.x - p.x) * t + 0.5, y: p.y + (c.y - p.y) * t + 0.5 };
  };

  CB.getTailPos = function (S) {
    const sg = S.snake;
    return interpPoint(S, sg.segments.length - 1);
  };

  CB.getSnakePoints = function (S) {
    const n = S.snake.segments.length;
    const out = new Array(n);
    for (let i = 0; i < n; i++) out[i] = interpPoint(S, i);
    return out;
  };

  const DIR_ORDER = ['up', 'right', 'down', 'left'];

  CB.deflectDir = function (S, fromDir) {
    const sg = S.snake, head = sg.segments[0];
    const curIdx = DIR_ORDER.indexOf(fromDir.name);
    const candidates = [
      CB.DIRS[DIR_ORDER[(curIdx + 1) % 4]],
      CB.DIRS[DIR_ORDER[(curIdx + 3) % 4]],
      CB.DIRS[fromDir.name === 'left' ? 'right' : fromDir.name === 'right' ? 'left' : fromDir.name === 'up' ? 'down' : 'up']
    ];
    const occupied = new Set();
    for (let i = 0; i < sg.segments.length - 1; i++) occupied.add(sg.segments[i].x + ',' + sg.segments[i].y);
    let fallback = null;
    for (const d of candidates) {
      const nx = head.x + d.x, ny = head.y + d.y;
      if (nx < 0 || nx >= S.cols || ny < 0 || ny >= S.rows) continue;
      if (!fallback) fallback = d;
      if (!occupied.has(nx + ',' + ny)) return d;
    }
    return fallback || CB.DIRS[DIR_ORDER[(curIdx + 2) % 4]];
  };

  /* -------------------------------------------------------------- growth */
  CB.addGrowth = function (S, n) {
    if (!n) return;
    const g = S.growth;
    g.pending += n;
    g.gained += n;
    while (CB.getLength(S) >= g.nextMilestone) {
      g.prevMilestone = g.nextMilestone;
      g.nextMilestone = Math.ceil(g.nextMilestone * D.GROWTH_FACTOR);
      g.pendingPicks += 1;
    }
  };

  CB.rollChoices = function (S) {
    const ownedUp = [];
    const poolAll = [];
    for (const w of D.WEAPONS) {
      const lv = S.weaponLv[w.id] || 0;
      if (lv > 0 && lv < CB.MAX_WLV) ownedUp.push(w);
      if (lv < CB.MAX_WLV) poolAll.push(w);
    }
    const picks = [];
    if (ownedUp.length) {
      const w = CB.pick(ownedUp);
      picks.push({ type: 'weapon', weapon: w, from: S.weaponLv[w.id] || 0, to: (S.weaponLv[w.id] || 0) + 1 });
    }
    let pool = poolAll.filter((w) => !picks.some((p) => p.weapon === w));
    while (picks.length < 3 && pool.length) {
      const w = CB.weightedPick(pool, (x) => ((S.weaponLv[x.id] || 0) > 0 ? 1.7 : 1));
      picks.push({ type: 'weapon', weapon: w, from: S.weaponLv[w.id] || 0, to: (S.weaponLv[w.id] || 0) + 1 });
      pool = pool.filter((x) => x !== w);
    }
    if (picks.length < 3) {
      const boons = CB.shuffle(D.BOONS);
      for (const b of boons) {
        if (picks.length >= 3) break;
        picks.push({ type: 'boon', boon: b });
      }
    }
    return CB.shuffle(picks);
  };

  CB.applyChoice = function (S, ch) {
    if (ch.type === 'weapon') {
      const id = ch.weapon.id;
      S.weaponLv[id] = ch.to;
      S.weaponCd[id] = Math.min(S.weaponCd[id] == null ? 0.18 : S.weaponCd[id], 0.18);
      return {
        kind: 'weapon', id, level: ch.to, accent: ch.weapon.accent,
        text: ch.from === 0 ? `${ch.weapon.name} acquired` : `${ch.weapon.name} upgraded to Lv.${ch.to}`
      };
    }
    const b = ch.boon;
    switch (b.id) {
      case 'vitality':
        S.maxHp += 20;
        S.hp = Math.min(S.maxHp, S.hp + 25);
        break;
      case 'whetstone':
        S.dmgMult *= 1.15;
        break;
      case 'gluttony':
        S.killGrowthBonus += 1;
        break;
      case 'harvest':
        S.appleHealBonus += 10;
        S.appleRate = Math.max(0.35, S.appleRate * 0.82);
        break;
      case 'momentum':
        S.speedBonus = Math.min(1.8, S.speedBonus * 1.06);
        S.snake.stepInterval = CB.getStepInterval(S);
        break;
      default:
        break;
    }
    return { kind: 'boon', id: b.id, accent: b.accent, text: `${b.name} boon gained` };
  };

  /* ------------------------------------------------------------- effects */
  CB.addText = function (S, x, y, text, color, opts) {
    opts = opts || {};
    const life = opts.life || 0.9;
    S.texts.push({ x, y, text: String(text), color: color || '#ffffff', life, maxLife: life, vy: opts.vy == null ? -1.05 : opts.vy, size: opts.size || 'normal' });
    if (S.texts.length > 72) S.texts.splice(0, S.texts.length - 72);
  };

  CB.burst = function (S, x, y, colors, count, opts) {
    opts = opts || {};
    if (!Array.isArray(colors)) colors = [colors];
    const spd = opts.speed == null ? 2.8 : opts.speed;
    for (let i = 0; i < count; i++) {
      const a = opts.angle == null ? rand(CB.TAU) : opts.angle + rand(-(opts.cone || 0.5), opts.cone || 0.5);
      const sp = rand(spd * 0.22, spd);
      const life = rand(opts.lifeMin == null ? 0.25 : opts.lifeMin, opts.lifeMax == null ? 0.62 : opts.lifeMax);
      S.particles.push({
        x: x + rand(-0.12, 0.12), y: y + rand(-0.12, 0.12),
        vx: Math.cos(a) * sp + (opts.vx || 0), vy: Math.sin(a) * sp + (opts.vy || 0),
        life, maxLife: life,
        size: rand(opts.sizeMin == null ? 0.07 : opts.sizeMin, opts.sizeMax == null ? 0.17 : opts.sizeMax),
        color: CB.pick(colors), drag: opts.drag == null ? 2.8 : opts.drag,
        glow: !!opts.glow
      });
    }
    if (S.particles.length > 430) S.particles.splice(0, S.particles.length - 430);
  };

  CB.addRing = function (S, x, y, r, maxR, color, life, opts) {
    opts = opts || {};
    S.rings.push({ x, y, r, maxR, color, life: life || 0.28, maxLife: life || 0.28, shape: opts.shape || 'square', width: opts.width || 0.12 });
    if (S.rings.length > 36) S.rings.shift();
  };

  CB.addShake = function (S, amt) {
    S.cam.shake = Math.min(1.25, Math.max(S.cam.shake, amt));
  };
})();
