/* Coilbound — player snake movement, wall slams, tail bites, damage, pickups. */
(function () {
  'use strict';

  const CB = window.CB;
  const { clamp, dist2 } = CB;

  CB.queueDir = function (S, dirName) {
    if (!S || S.state !== 'playing') return false;
    const nd = CB.DIRS[dirName];
    if (!nd) return false;
    const sg = S.snake, q = sg.dirQueue;
    const last = q.length ? q[q.length - 1] : sg.dir;
    if (nd.x === -last.x && nd.y === -last.y) return false;
    if (nd.x === last.x && nd.y === last.y) return false;
    if (q.length >= 2) return false;
    q.push(nd);
    return true;
  };

  CB.updatePlayer = function (S, dt) {
    const sg = S.snake;
    if (sg.bumpT > 0) sg.bumpT = Math.max(0, sg.bumpT - dt);
    if (S.wallIFrames > 0) S.wallIFrames = Math.max(0, S.wallIFrames - dt);
    sg.stepTimer += dt;
    let guard = 0;
    while (S.state === 'playing' && sg.stepTimer >= sg.stepInterval && guard++ < 4) {
      sg.stepTimer -= sg.stepInterval;
      CB.snakeStep(S);
      sg.stepInterval = CB.getStepInterval(S);
      if (S.hp <= 0) break;
    }
    if (sg.stepTimer > sg.stepInterval) sg.stepTimer = sg.stepInterval;
  };

  CB.snakeStep = function (S) {
    const sg = S.snake;
    while (sg.dirQueue.length) {
      const nd = sg.dirQueue.shift();
      if (nd.x === -sg.dir.x && nd.y === -sg.dir.y) continue;
      if (nd.x === sg.dir.x && nd.y === sg.dir.y) continue;
      sg.dir = nd;
      break;
    }
    const head = sg.segments[0];
    const nx = head.x + sg.dir.x, ny = head.y + sg.dir.y;

    // Walls: lose exactly 25 HP and deflect along a safe heading.
    if (nx < 0 || nx >= S.cols || ny < 0 || ny >= S.rows) {
      CB.slamWall(S, head, sg.dir);
      sg.dir = CB.deflectDir(S, sg.dir);
      sg.dirQueue.length = 0;
      sg.stepTimer = sg.stepInterval * 0.3;
      return;
    }

    // Own body: bite through the tail instead of getting stuck.
    const willGrow = S.growth.pending > 0;
    const limit = sg.segments.length - (willGrow ? 0 : 1);
    let hitIdx = -1;
    for (let i = 0; i < limit; i++) {
      const s = sg.segments[i];
      if (s.x === nx && s.y === ny) { hitIdx = i; break; }
    }
    if (hitIdx >= 0) {
      CB.selfBite(S, hitIdx, nx, ny);
      return;
    }

    const old = sg.segments.map((s) => ({ x: s.x, y: s.y }));
    const next = [{ x: nx, y: ny }, ...old];
    if (S.growth.pending > 0) S.growth.pending -= 1;
    else next.pop();
    sg.prevSegments = old;
    sg.segments = next;
  };

  CB.slamWall = function (S, head, dir) {
    const hx = head.x + 0.5 + dir.x * 0.52;
    const hy = head.y + 0.5 + dir.y * 0.52;
    S.wallSlams++;
    S.hp = Math.max(0, S.hp - 25);
    S.iframes = Math.max(S.iframes, 0.55);
    S.wallIFrames = 0.45;
    S.hitFlash = 0.25;
    S.vignette = 1;
    CB.addShake(S, 0.8);
    CB.addText(S, hx, hy - 0.1, '-25 WALL!', '#ff8585', { size: 'big', life: 1.05, vy: -1.25 });
    CB.addRing(S, hx, hy, 0.16, 1.15, '#ff9b6b', 0.28, { shape: 'square', width: 0.12 });
    CB.burst(S, hx, hy, ['#9a8f7f', '#d4c8b2', '#5d5446', '#ffb38a'], 16, {
      speed: 3.3, lifeMax: 0.65, angle: Math.atan2(-dir.y, -dir.x), cone: 1.35
    });
    CB.Sfx.play('wall');
  };

  CB.selfBite = function (S, hitIdx, nx, ny) {
    const sg = S.snake;
    const old = sg.segments.slice();
    const next = [{ x: nx, y: ny }, ...old.slice(0, hitIdx)];
    const cut = Math.max(0, old.length - next.length);
    if (S.iframes <= 0) {
      S.hp = Math.max(0, S.hp - 12);
      S.iframes = 0.8;
      S.hitFlash = 0.2;
      S.vignette = 0.85;
      CB.addShake(S, 0.55);
      CB.addText(S, nx + 0.5, ny + 0.5, cut > 1 ? `-12 TAIL SHED x${cut}` : '-12 TAIL BITE', '#ffb86b', { size: 'big', life: 1.0, vy: -1.15 });
      CB.Sfx.play('self');
    } else {
      CB.addText(S, nx + 0.5, ny + 0.5, cut > 1 ? `SHED x${cut}` : 'SHED!', '#ffd166', { life: 0.65 });
    }
    S.selfBites++;
    const tail = old[old.length - 1];
    CB.burst(S, tail.x + 0.5, tail.y + 0.5, ['#8fe35c', '#3fd9c0', '#ffd166'], Math.min(26, 8 + cut), { speed: 3.0, lifeMax: 0.7 });
    sg.prevSegments = old;
    sg.segments = next;
  };

  CB.hurtPlayer = function (S, amount, source, opts) {
    opts = opts || {};
    if (S.state !== 'playing') return false;
    if (S.iframes > 0 && !opts.force) return false;
    const dmg = Math.max(1, Math.round(amount));
    S.hp = Math.max(0, S.hp - dmg);
    S.iframes = opts.iframe == null ? 0.9 : opts.iframe;
    S.hitFlash = 0.25;
    S.vignette = 1;
    CB.addShake(S, opts.shake == null ? 0.5 : opts.shake);
    const h = CB.getHeadPos(S);
    CB.addText(S, h.x, h.y - 0.35, `-${dmg}`, '#ff6b6b', { size: 'big', life: 0.95, vy: -1.2 });
    CB.burst(S, h.x, h.y, ['#ff5d6c', '#ffb3bd', '#ffffff'], 12, { speed: 3.0, lifeMax: 0.5 });
    CB.Sfx.play('hurt');
    return true;
  };

  CB.updatePickups = function (S, dt, head) {
    for (const a of S.apples) {
      if (a.dead) continue;
      if (dist2(head.x, head.y, a.x, a.y) < 0.68 * 0.68) {
        a.dead = true;
        S.applesEaten++;
        S.score += 25;
        const heal = 20 + S.appleHealBonus;
        const before = S.hp;
        S.hp = Math.min(S.maxHp, S.hp + heal);
        const got = S.hp - before;
        CB.addText(S, a.x, a.y - 0.45, got > 0 ? `+${got} HP` : 'FEAST +25', got > 0 ? '#ff9aa5' : '#ffd166', { size: 'big', life: 0.95 });
        CB.addRing(S, a.x, a.y, 0.2, 0.95, '#ff8f9a', 0.26, { shape: 'square', width: 0.1 });
        CB.burst(S, a.x, a.y, ['#ff5d6c', '#ffb3bd', '#8fe35c', '#ffffff'], 14, { speed: 2.8, lifeMax: 0.6, glow: true });
        CB.Sfx.play('apple');
      }
    }
    if (S.apples.some((a) => a.dead)) S.apples = S.apples.filter((a) => !a.dead);

    for (const c of S.corpses) {
      if (c.dead) continue;
      c.ttl -= dt;
      c.bob += dt * 2.1;
      if (c.ttl <= 0) { c.dead = true; continue; }
      const rr = 0.72 + Math.min(0.22, c.r * 0.08);
      if (dist2(head.x, head.y, c.x, c.y) < rr * rr) {
        c.dead = true;
        const g = (c.growth || 1) + S.killGrowthBonus;
        CB.addGrowth(S, g);
        S.score += 12 + (c.tier || 0) * 2;
        CB.addText(S, c.x, c.y - 0.45, `+${g} LENGTH`, '#b8ff5a', { size: 'big', life: 1.05, vy: -1.15 });
        CB.addRing(S, c.x, c.y, 0.25, 1.05, '#b8ff5a', 0.28, { shape: 'square', width: 0.1 });
        CB.burst(S, c.x, c.y, [c.pal.main, c.pal.light, '#ffb347', '#ffffff'], 16, { speed: 3.1, lifeMax: 0.65, glow: true });
        CB.Sfx.play('eat');
      }
    }
    if (S.corpses.some((c) => c.dead)) S.corpses = S.corpses.filter((c) => !c.dead);
  };

  CB.handleEnemyContact = function (S, head) {
    for (const e of S.enemies) {
      if (e.dead || e.spawnT > 0 || e.preview || e.blinkT > 0) continue;
      const reach = e.r * 0.72 + 0.42;
      if (dist2(head.x, head.y, e.x, e.y) > reach * reach) continue;

      if (e.size < CB.getLength(S)) {
        CB.devourEnemy(S, e);
        continue;
      }
      if (e.touchCd > 0 || S.iframes > 0) continue;
      const ok = CB.hurtPlayer(S, e.dmg, 'contact', { iframe: 0.95, shake: 0.6 });
      if (!ok) continue;
      e.touchCd = 0.65;
      e.stun = 0.45;
      e.windT = 0;
      if (e.mode === 'dash') { e.mode = 'rest'; e.modeT = 0.45; }
      let dx = e.x - head.x, dy = e.y - head.y;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl; dy /= dl;
      const rad = Math.max(0.6, e.r * 0.85);
      e.x = clamp(head.x + dx * (e.r + 0.95), rad, S.cols - rad);
      e.y = clamp(head.y + dy * (e.r + 0.95), rad, S.rows - rad);
      e.vx = dx * 2.2; e.vy = dy * 2.2;
      e.hitFlash = 0.12;
      CB.burst(S, e.x, e.y, [e.pal.main, '#ffffff'], 8, { speed: 2.6, lifeMax: 0.4 });
    }
  };

  CB.handlePlayerHazards = function (S, head) {
    if (S.enemyBullets.length) {
      const keep = [];
      for (const b of S.enemyBullets) {
        const hr = b.r + 0.33;
        if (!b.dead && S.iframes <= 0 && dist2(head.x, head.y, b.x, b.y) < hr * hr) {
          const ok = CB.hurtPlayer(S, b.dmg, 'bullet', { iframe: 0.85, shake: 0.42 });
          if (ok) {
            b.dead = true;
            CB.burst(S, b.x, b.y, [b.color, '#ffffff'], 7, { speed: 2.4, lifeMax: 0.35, glow: true });
          }
        }
        if (!b.dead) keep.push(b);
      }
      S.enemyBullets = keep;
    }
    for (const p of S.pools) {
      if (p.harm !== 'player' || p.ttl <= 0) continue;
      const rr = p.r * 0.9 + 0.16;
      if (S.iframes <= 0 && dist2(head.x, head.y, p.x, p.y) < rr * rr) {
        CB.hurtPlayer(S, p.tickDmg, 'acid', { iframe: 0.7, shake: 0.35 });
      }
    }
  };
})();
