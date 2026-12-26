/* Coilbound — waves, arena expansion, enemy spawning, pickups, pools and bullets. */
(function () {
  'use strict';

  const CB = window.CB;
  const D = CB.D;
  const { clamp, rand, randInt, pick, shuffle } = CB;

  CB._eid = 0;

  CB.enemyHpScale = function (wave) {
    const w = Math.max(0, wave - 1);
    return 1 + 0.045 * w + 0.0009 * w * w;
  };

  CB.dmgScale = function (wave) {
    return 1 + Math.min(1.15, 0.015 * Math.max(0, wave - 1));
  };

  /* ---------------------------------------------------------------- waves */
  CB.expandArena = function (S) {
    const need = Math.ceil(CB.getLength(S) * 3.2 + 90);
    if (S.cols * S.rows >= need) return false;
    let nc = Math.max(S.cols, Math.ceil(Math.sqrt(need * 1.6)));
    let nr = Math.max(S.rows, Math.ceil(need / nc));
    if (nc / nr > 1.78) nr = Math.ceil(nc / 1.78);
    while (nc * nr < need) nr++;
    if (nc === S.cols && nr === S.rows) return false;
    S.cols = nc;
    S.rows = nr;
    return true;
  };

  CB.buildWaveQueue = function (S, wave) {
    const boss = D.bossForWave(wave);
    const unlocked = D.unlockedVariants(wave);
    const newest = D.newestVariant(wave);
    let count = 4 + Math.floor(wave * 0.55);
    let ids = [];
    let newestCopies = 0;

    if (wave === 1) {
      ids = ['skink', 'viper', 'mite', 'mite'];
      if (count > 4) {
        while (ids.length < count) ids.push(pick(['mite', 'skink', 'viper']));
      }
    } else {
      if (boss) count = Math.ceil(count * 0.42);
      if (newest) {
        newestCopies = wave >= 60 ? 3 : 2;
        for (let i = 0; i < newestCopies; i++) ids.push(newest.id);
      }
      while (ids.length < count) {
        const v = CB.weightedPick(unlocked, (x) => {
          if (x.tier === 0) return Math.max(0.3, 1.05 - wave * 0.007);
          return 1 + x.tier * 0.055;
        });
        ids.push(v.id);
      }
      ids = shuffle(ids);
      if (newest) {
        ids = ids.filter((id) => id !== newest.id);
        for (let i = newestCopies - 1; i >= 0; i--) ids.unshift(newest.id);
      }
    }

    const q = [];
    if (boss) q.push({ boss: true });
    for (const id of ids) q.push({ variantId: id });
    return q;
  };

  CB.startWave = function (S, n) {
    const grew = CB.expandArena(S);
    S.wave = n;
    S.waveBoss = D.bossForWave(n);
    S.waveStartLength = CB.getLength(S);
    S.waveActive = true;
    S.intermission = 0;
    S.boss = null;
    S.queue = CB.buildWaveQueue(S, n);
    S.spawnTimer = 0.3;
    S.spawnInterval = clamp(0.95 - n * 0.012, 0.34, 0.95);
    S.fangs.length = 0;
    S.globs.length = 0;
    S.mines.length = 0;
    S.pools.length = 0;
    S.enemyBullets.length = 0;
    S.zaps.length = 0;
    S.beams.length = 0;
    S.appleTimer = rand(6, 10);
    while (S.apples.length < 2) if (!CB.addApple(S)) break;
    if (CB.onWaveStart) CB.onWaveStart(S, n, grew);
  };

  CB.updateWaveFlow = function (S, dt) {
    if (S.intermission > 0) {
      S.intermission -= dt;
      if (S.intermission <= 0) {
        S.intermission = 0;
        CB.startWave(S, S.wave + 1);
      }
      return;
    }
    if (!S.waveActive) return;
    S.spawnTimer -= dt;
    if (S.spawnTimer > 0 || !S.queue.length) return;

    const maxActive = Math.min(26, 9 + Math.floor(S.wave / 5));
    let active = 0;
    for (const e of S.enemies) if (!e.dead) active++;
    const next = S.queue[0];
    if (next.boss || active < maxActive) {
      S.queue.shift();
      if (next.boss) {
        CB.spawnEntry(S, next);
        S.spawnTimer = 0.85;
      } else {
        CB.spawnEntry(S, next);
        S.spawnTimer = S.spawnInterval * (active < 2 ? 0.6 : 1);
      }
    } else {
      S.spawnTimer = 0.22;
    }
  };

  CB.waveCleared = function (S) {
    if (!S.waveActive || S.intermission > 0) return;
    S.waveActive = false;
    S.intermission = 3.8;
    S.hp = Math.min(S.maxHp, S.hp + 5);
    S.score += 20 + S.wave * 4 + (S.wave % 25 === 0 ? 150 : 0);
    S.boss = null;
    S.enemyBullets.length = 0;
    S.globs.length = 0;
    S.fangs.length = 0;
    S.mines.length = 0;
    S.pools.length = 0;
    S.zaps.length = 0;
    S.beams.length = 0;
    S.queue.length = 0;
    const h = CB.getHeadPos(S);
    CB.addRing(S, h.x, h.y, 0.3, 3.4, '#b8ff5a', 0.55, { shape: 'square', width: 0.14 });
    CB.addRing(S, h.x, h.y, 0.2, 2.2, '#ffd166', 0.45, { shape: 'square', width: 0.1 });
    CB.burst(S, h.x, h.y, ['#b8ff5a', '#ffd166', '#ffffff'], 22, { speed: 3.2, lifeMax: 0.8, glow: true });
    if (CB.onWaveClear) CB.onWaveClear(S);
  };

  /* -------------------------------------------------------------- spawning */
  CB.findSpawnPos = function (S, r, minDist) {
    const head = CB.getHeadPos(S);
    const margin = Math.max(0.65, r * 0.85 + 0.12);
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < 42; i++) {
      const x = rand(margin, Math.max(margin + 0.1, S.cols - margin));
      const y = rand(margin, Math.max(margin + 0.1, S.rows - margin));
      let ok = true;
      for (const e of S.enemies) {
        if (e.dead) continue;
        if (CB.dist(x, y, e.x, e.y) < (e.r + r) * 0.82 + 0.2) { ok = false; break; }
      }
      if (!ok) continue;
      const d = CB.dist(x, y, head.x, head.y);
      if (d > bestScore) { bestScore = d; best = { x, y }; }
      if (d >= minDist) return { x, y };
    }
    return best || { x: S.cols * 0.7, y: S.rows * 0.3 };
  };

  CB.findFreeCell = function (S, opts) {
    opts = opts || {};
    const playerDist = opts.playerDist == null ? 2.2 : opts.playerDist;
    const pad = opts.pad == null ? 0.6 : opts.pad;
    const itemDist = opts.itemDist == null ? 1.4 : opts.itemDist;
    const head = CB.getHeadPos(S);
    for (let i = 0; i < 90; i++) {
      const cx = randInt(1, Math.max(1, S.cols - 2));
      const cy = randInt(1, Math.max(1, S.rows - 2));
      const x = cx + 0.5, y = cy + 0.5;
      if (CB.dist(x, y, head.x, head.y) < playerDist) continue;
      let bad = false;
      for (const seg of S.snake.segments) if (seg.x === cx && seg.y === cy) { bad = true; break; }
      if (bad) continue;
      for (const a of S.apples) if (CB.dist(x, y, a.x, a.y) < itemDist) { bad = true; break; }
      if (bad) continue;
      for (const c of S.corpses) if (CB.dist(x, y, c.x, c.y) < 1.2) { bad = true; break; }
      if (bad) continue;
      for (const e of S.enemies) {
        if (e.dead) continue;
        if (CB.dist(x, y, e.x, e.y) < e.r + pad) { bad = true; break; }
      }
      if (!bad) return { x: cx, y: cy };
    }
    return null;
  };

  CB.addApple = function (S, x, y) {
    if (S.apples.length >= 6) return null;
    if (x == null) {
      const c = CB.findFreeCell(S, { playerDist: 2.4, pad: 0.75, itemDist: 1.8 });
      if (!c) return null;
      x = c.x + 0.5;
      y = c.y + 0.5;
    }
    const a = { x: clamp(x, 0.65, S.cols - 0.65), y: clamp(y, 0.65, S.rows - 0.65), bob: rand(CB.TAU) };
    S.apples.push(a);
    return a;
  };

  CB.addCorpse = function (S, e) {
    const c = {
      x: clamp(e.x, 0.6, S.cols - 0.6), y: clamp(e.y, 0.6, S.rows - 0.6),
      growth: e.growth || 1, size: e.size, kind: e.kind, pal: e.pal, name: e.name || '',
      r: e.r, tier: e.tier || 0, boss: !!e.boss, ttl: 15, maxTtl: 15, bob: rand(CB.TAU)
    };
    S.corpses.push(c);
    if (S.corpses.length > 30) S.corpses.shift();
    return c;
  };

  CB.resetEnemyTrail = function (e) {
    e.trail.length = 0;
    const count = Math.min(150, e.bodySegs * 15 + 10);
    const step = 0.07;
    for (let i = count; i >= 1; i--) {
      e.trail.push({ x: e.x - Math.cos(e.angle) * step * i, y: e.y - Math.sin(e.angle) * step * i });
    }
  };

  CB.createEnemy = function (S, variant, opts) {
    opts = opts || {};
    const wave = opts.wave == null ? Math.max(1, S.wave) : opts.wave;
    const Lref = Math.max(1, opts.sizeRef == null ? (S.waveStartLength || CB.getLength(S)) : opts.sizeRef);
    const isBoss = !!opts.boss;
    const v = variant;
    const hpScale = CB.enemyHpScale(wave);
    const hp = Math.max(1, Math.round(v.hp * (isBoss ? 1 : hpScale) * (opts.hpMult || 1)));
    const head = CB.getHeadPos(S);
    const e = {
      id: ++CB._eid, variant: v, vid: v.id, name: v.displayName || v.name, kind: v.kind,
      boss: isBoss, echo: !!v.echo, tier: v.tier || 0, unlockWave: v.unlockWave || 1,
      x: 0, y: 0, vx: 0, vy: 0, angle: 0, r: 0, size: 0,
      hp, maxHp: hp, dmg: 0, speed: 0, bulk: v.bulk || 0.5, growth: v.growth || 1,
      behavior: v.behavior, pal: v.pal, desc: v.desc || '', spread: v.spread, shotSpeed: v.shotSpeed,
      cycle: v.cycle, windTime: v.windTime, dashTime: v.dashTime, dashMult: v.dashMult,
      zigAmp: v.zigAmp, zigFreq: v.zigFreq, regen: v.regen, summons: v.summons,
      ringCount: v.ringCount, drops: v.drops, summonCycle: v.summonCycle,
      spawnT: opts.spawnDuration == null ? (isBoss ? 1.7 : 0.85) : opts.spawnDuration,
      spawnTotal: 1, summoned: !!opts.summoned, preview: !!opts.preview,
      hitFlash: 0, haloCd: 0, touchCd: 0, stun: 0, blinkT: 0, poisonT: 0,
      mode: 'chase', modeT: 0, aimAngle: 0, windT: 0, attackT: rand(0.7, 1.9), attackCount: 0,
      summonT: rand(1.4, 2.8), trailT: 0, orbT: rand(1.0, 2.0), chargeQueued: false,
      trail: [], dead: false, wobble: rand(CB.TAU),
      bodySegs: Math.max(4, Math.round(4 + (v.bulk || 0.5) * 4 + (isBoss ? 4 : 0) + (v.kind === 'snake' ? 1 : 0)))
    };
    e.spawnTotal = e.spawnT || 1;
    e.r = isBoss ? 1.12 + Math.min(0.42, (v.bulk || 2) * 0.1) : 0.36 + Math.min(0.72, (v.bulk || 0.5) * 0.4);
    e.size = Math.max(isBoss ? 6 : 2, Math.round(Lref * (v.bulk || 0.5)));
    e.dmg = Math.round(v.dmg * CB.dmgScale(wave) * (opts.summoned ? 0.82 : 1));
    e.speed = v.speed * (1 + Math.min(0.28, wave * 0.002)) * (opts.summoned ? 1.04 : 1);
    if (e.cycle == null) e.cycle = 2.2;
    if (e.windTime == null) e.windTime = 0.55;
    if (e.dashTime == null) e.dashTime = 0.45;
    if (e.dashMult == null) e.dashMult = 3.4;
    if (e.zigAmp == null) e.zigAmp = 0.95;
    if (e.zigFreq == null) e.zigFreq = 4.5;
    if (e.spread == null) e.spread = 1;
    if (e.shotSpeed == null) e.shotSpeed = 4.7;

    if (opts.x != null) {
      e.x = opts.x; e.y = opts.y;
    } else {
      const p = CB.findSpawnPos(S, e.r, isBoss ? 5.5 : 6.0);
      e.x = p.x; e.y = p.y;
    }
    e.angle = opts.angle == null ? Math.atan2(head.y - e.y, head.x - e.x) : opts.angle;
    if (opts.preview) { e.spawnT = 0; e.spawnTotal = 1; }
    e.modeT = e.behavior === 'dash' || e.behavior === 'charger' ? rand(0.5, e.cycle) : e.cycle;
    CB.resetEnemyTrail(e);
    return e;
  };

  CB.spawnEntry = function (S, entry) {
    let e;
    if (entry.boss) {
      const b = D.bossForWave(S.wave);
      if (!b) return null;
      e = CB.createEnemy(S, b, { boss: true, wave: S.wave, spawnDuration: 1.6 });
      S.boss = e;
      if (CB.onBossSpawn) CB.onBossSpawn(S, e);
    } else {
      const v = D.variantById(entry.variantId);
      if (!v) return null;
      e = CB.createEnemy(S, v, { wave: S.wave });
    }
    S.enemies.push(e);
    return e;
  };

  CB.summonAdd = function (S, variantId, x, y, opts) {
    opts = opts || {};
    const v = D.variantById(variantId);
    if (!v) return null;
    if (S.enemies.length >= 36) return null;
    const e = CB.createEnemy(S, v, {
      x: clamp(x, 0.8, S.cols - 0.8), y: clamp(y, 0.8, S.rows - 0.8),
      wave: S.wave, sizeRef: S.waveStartLength, spawnDuration: opts.spawnDuration == null ? 0.35 : opts.spawnDuration,
      summoned: true, hpMult: opts.hpMult == null ? 0.7 : opts.hpMult
    });
    S.enemies.push(e);
    CB.burst(S, e.x, e.y, [e.pal.main, e.pal.light], 8, { speed: 2.2, lifeMax: 0.4, glow: true });
    return e;
  };

  CB.spawnSummonsAround = function (S, e, variantIds, count) {
    if (S.enemies.length >= 34) return 0;
    let made = 0;
    const max = Math.min(count, 34 - S.enemies.length);
    for (let i = 0; i < max; i++) {
      const a = e.angle + (i / max) * CB.TAU + rand(-0.3, 0.3);
      const d = e.r + 0.9 + rand(0, 0.5);
      const id = Array.isArray(variantIds) ? variantIds[i % variantIds.length] : variantIds;
      if (CB.summonAdd(S, id, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d)) made++;
    }
    if (made) CB.Sfx.play('summon');
    return made;
  };

  /* --------------------------------------------------------- pools & shots */
  CB.addPool = function (S, pool) {
    S.pools.push(pool);
    const cap = pool.harm === 'enemy' ? 12 : 10;
    const same = S.pools.filter((p) => p.harm === pool.harm);
    if (same.length > cap) {
      const rm = same[0];
      const idx = S.pools.indexOf(rm);
      if (idx >= 0) S.pools.splice(idx, 1);
    }
  };

  CB.addVenom = function (S, x, y, r, dps, ttl) {
    CB.addPool(S, { harm: 'enemy', x, y, r, dps, ttl, maxTtl: ttl, tickT: 0.06, color: '#9dff4f' });
  };

  CB.addAcid = function (S, x, y, r, ttl, tickDmg) {
    CB.addPool(S, { harm: 'player', x: clamp(x, 0.4, S.cols - 0.4), y: clamp(y, 0.4, S.rows - 0.4), r, tickDmg, ttl, maxTtl: ttl, tickT: 0.12, color: '#ff8f3d' });
  };

  CB.fireBullet = function (S, x, y, angle, speed, dmg, color, opts) {
    if (S.enemyBullets.length >= 280) return null;
    opts = opts || {};
    const b = {
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      r: opts.r == null ? 0.23 : opts.r, life: opts.life == null ? 7 : opts.life,
      dmg, color: color || '#ffb347', kind: opts.kind || 'spit', spin: rand(CB.TAU), age: 0
    };
    S.enemyBullets.push(b);
    return b;
  };

  CB.fireSpread = function (S, e, head, count, speed, kind) {
    const base = Math.atan2(head.y - e.y, head.x - e.x);
    const step = count >= 5 ? 0.17 : 0.19;
    const dmg = Math.max(4, Math.round(e.dmg * (kind === 'boss' ? 0.5 : 0.56)));
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * step;
      CB.fireBullet(S, e.x + Math.cos(a) * e.r * 0.75, e.y + Math.sin(a) * e.r * 0.75, a, speed, dmg, e.pal.light, { kind: kind || 'spit', r: 0.24 });
    }
    CB.Sfx.play('spit');
  };

  CB.fireRing = function (S, e, count, speed, offset, opts) {
    opts = opts || {};
    const dmg = Math.max(4, Math.round(e.dmg * (opts.dmgMult == null ? 0.48 : opts.dmgMult)));
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * CB.TAU;
      CB.fireBullet(S, e.x + Math.cos(a) * e.r * 0.55, e.y + Math.sin(a) * e.r * 0.55, a, speed, dmg, opts.color || e.pal.light, { kind: opts.kind || 'ring', r: opts.r == null ? 0.25 : opts.r });
    }
    CB.Sfx.play('spit');
  };
})();
