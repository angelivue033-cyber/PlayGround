/* Coilbound — damage, kills, carcasses, explosions and weapon effect updates. */
(function () {
  'use strict';

  const CB = window.CB;
  const { clamp, rand, dist2 } = CB;

  CB.nearestEnemy = function (S, x, y, maxDist, excluded) {
    let best = null;
    let bd = maxDist == null ? Infinity : maxDist * maxDist;
    for (const e of S.enemies) {
      if (e.dead || e.spawnT > 0 || e.blinkT > 0) continue;
      if (excluded && excluded.has(e.id)) continue;
      const d2 = dist2(x, y, e.x, e.y);
      if (d2 <= bd) { bd = d2; best = e; }
    }
    return best;
  };

  CB.damageEnemy = function (S, e, amount, opts) {
    opts = opts || {};
    if (!e || e.dead || e.spawnT > 0 || e.blinkT > 0) return false;
    const dmg = Math.max(1, amount);
    e.hp -= dmg;
    e.hitFlash = Math.max(e.hitFlash, 0.085);
    if (opts.text !== false) {
      CB.addText(S, e.x + rand(-0.2, 0.2), e.y - e.r * 0.55, String(Math.round(dmg)), opts.color || '#fff3c4', {
        life: 0.5, vy: -1.65, size: 'small'
      });
    }
    if (e.hp <= 0) CB.killEnemy(S, e);
    return true;
  };

  CB.killEnemy = function (S, e) {
    if (e.dead) return;
    e.dead = true;
    S.kills++;
    const tier = e.tier || 0;
    S.score += 10 + tier * 3 + (e.boss ? 150 : 0);

    const g = 1 + S.killGrowthBonus;
    CB.addGrowth(S, g);
    CB.addText(S, e.x, e.y - e.r - 0.12, `+${g} LENGTH`, '#b8ff5a', { life: 0.85, vy: -1.15, size: e.boss ? 'big' : 'normal' });
    CB.addCorpse(S, e);
    CB.addRing(S, e.x, e.y, e.r * 0.55, e.r + 0.95, e.pal.main, 0.26, { shape: 'circle', width: 0.1 });
    CB.burst(S, e.x, e.y, [e.pal.main, e.pal.dark, e.pal.light, '#ffffff'], e.boss ? 46 : 15, {
      speed: e.boss ? 4.6 : 3.1, lifeMax: e.boss ? 1.0 : 0.62, glow: true
    });
    CB.Sfx.play(e.boss ? 'explode' : 'kill');

    if (e.behavior === 'bomber') {
      const drops = e.boss ? 6 : (e.drops || 1) + 1;
      const ring = e.boss ? CB.TAU : 2.2;
      for (let i = 0; i < drops; i++) {
        const a = (i / drops) * ring + rand(-0.2, 0.2);
        const d = e.boss ? 1.15 : 0.5;
        CB.addAcid(S, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, e.boss ? 1.35 : 1.15, e.boss ? 2.4 : 1.8, Math.max(5, Math.round(e.dmg * 0.4)));
      }
    }
    if (e.boss) CB.bossDefeated(S, e);

    if (!e.boss && Math.random() < 0.065) CB.addApple(S, e.x, e.y);
  };

  CB.devourEnemy = function (S, e) {
    if (e.dead) return;
    e.dead = true;
    S.kills++;
    const tier = e.tier || 0;
    S.score += 12 + tier * 3 + (e.boss ? 150 : 0);
    const g = 1 + (e.growth || 1) + S.killGrowthBonus;
    CB.addGrowth(S, g);
    CB.addText(S, e.x, e.y - e.r * 0.45, `DEVOURED  +${g} LEN`, '#b8ff5a', { size: 'big', life: 1.0, vy: -1.15 });
    CB.addRing(S, e.x, e.y, e.r * 0.5, e.r + 1.0, '#b8ff5a', 0.26, { shape: 'square', width: 0.11 });
    CB.burst(S, e.x, e.y, [e.pal.main, e.pal.light, '#b8ff5a', '#ffffff'], 18, { speed: 3.2, lifeMax: 0.65, glow: true });
    CB.Sfx.play('eat');
    if (e.boss) CB.bossDefeated(S, e);
  };

  CB.bossDefeated = function (S, e) {
    if (S.boss === e) S.boss = null;
    S.bossKills++;
    S.hp = Math.min(S.maxHp, S.hp + 25);
    S.score += 150 + S.wave * 10;
    S.enemyBullets.length = 0;
    CB.addShake(S, 1.05);
    CB.addRing(S, e.x, e.y, e.r, e.r * 5, e.pal.light, 0.75, { shape: 'circle', width: 0.18 });
    CB.addRing(S, e.x, e.y, e.r * 0.5, e.r * 3.2, '#ffd166', 0.6, { shape: 'square', width: 0.14 });
    CB.burst(S, e.x, e.y, ['#ffd166', '#ffffff', e.pal.main, e.pal.light], 58, { speed: 5.5, lifeMax: 1.1, glow: true });
    CB.addText(S, e.x, e.y - e.r - 0.75, 'BOSS SLAIN!  +25 HP', '#ffd166', { size: 'big', life: 1.7, vy: -0.6 });
    for (let i = 0; i < 2; i++) {
      const a = rand(CB.TAU);
      CB.addApple(S, e.x + Math.cos(a) * 1.15, e.y + Math.sin(a) * 1.15);
    }
    CB.Sfx.play('win');
    if (CB.onBossSlain) CB.onBossSlain(S, e);
  };

  CB.explodeAt = function (S, x, y, radius, damage, color, source) {
    const list = S.enemies.slice();
    for (const e of list) {
      if (e.dead || e.spawnT > 0 || e.blinkT > 0) continue;
      const rr = radius + e.r * 0.45;
      if (dist2(x, y, e.x, e.y) <= rr * rr) CB.damageEnemy(S, e, damage, { color: color || '#ffe066' });
    }
    CB.addRing(S, x, y, 0.2, radius + 0.25, color || '#ffe066', 0.3, { shape: 'square', width: 0.13 });
    CB.addRing(S, x, y, 0.1, radius * 0.65, '#ffffff', 0.22, { shape: 'circle', width: 0.08 });
    CB.burst(S, x, y, [color || '#ffe066', '#ffffff', '#ffb347'], 16, { speed: 3.8, lifeMax: 0.55, glow: true });
    CB.addShake(S, 0.3);
    CB.Sfx.play('explode');
  };

  /* ------------------------------------------------------- weapon updates */
  CB.updateFangs = function (S, dt) {
    const keep = [];
    for (const f of S.fangs) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      let alive = f.life > 0 && f.x > -0.35 && f.x < S.cols + 0.35 && f.y > -0.35 && f.y < S.rows + 0.35;
      if (alive) {
        for (const e of S.enemies) {
          if (e.dead || e.spawnT > 0 || e.blinkT > 0 || f.hit.has(e.id)) continue;
          const rr = f.r + e.r * 0.72 + 0.18;
          if (dist2(f.x, f.y, e.x, e.y) <= rr * rr) {
            f.hit.add(e.id);
            CB.damageEnemy(S, e, f.dmg, { color: '#ffe066' });
            CB.burst(S, f.x, f.y, ['#ffe066', '#ffffff'], 5, { speed: 2.2, lifeMax: 0.3, glow: true });
            f.pierce -= 1;
            if (f.pierce <= 0) { alive = false; break; }
          }
        }
      }
      if (alive) keep.push(f);
    }
    S.fangs = keep;
  };

  CB.updateGlobs = function (S, dt) {
    const keep = [];
    for (const g of S.globs) {
      g.t += dt / g.dur;
      if (g.t >= 1) {
        CB.explodeAt(S, g.tx, g.ty, g.radius, g.dmg, '#9dff4f', 'glob');
        CB.addVenom(S, g.tx, g.ty, g.radius * 0.9, g.poolDps, g.poolDur);
      } else {
        keep.push(g);
      }
    }
    S.globs = keep;
  };

  CB.updateMines = function (S, dt) {
    const keep = [];
    for (const m of S.mines) {
      m.arm -= dt;
      m.ttl -= dt;
      let alive = true;
      if (m.ttl <= 0) {
        alive = false;
        CB.burst(S, m.x, m.y, ['#7d8f83', '#3b4b42'], 4, { speed: 1.2, lifeMax: 0.3 });
      } else if (m.arm <= 0) {
        for (const e of S.enemies) {
          if (e.dead || e.spawnT > 0 || e.preview) continue;
          const rr = m.r + e.r * 0.55 + 0.12;
          if (dist2(m.x, m.y, e.x, e.y) <= rr * rr) {
            alive = false;
            CB.explodeAt(S, m.x, m.y, m.radius, m.dmg, m.color, 'mine');
            break;
          }
        }
      }
      if (alive) keep.push(m);
    }
    S.mines = keep;
  };

  CB.updatePools = function (S, dt) {
    const keep = [];
    for (const p of S.pools) {
      p.ttl -= dt;
      if (p.ttl <= 0) continue;
      if (p.harm === 'enemy') {
        p.tickT -= dt;
        while (p.tickT <= 0) {
          p.tickT += 0.25;
          const list = S.enemies.slice();
          for (const e of list) {
            if (e.dead || e.spawnT > 0 || e.blinkT > 0) continue;
            const rr = p.r + e.r * 0.22;
            if (dist2(p.x, p.y, e.x, e.y) <= rr * rr) {
              CB.damageEnemy(S, e, p.dps * 0.25 * S.dmgMult, { text: false, color: '#9dff4f' });
            }
          }
        }
      }
      keep.push(p);
    }
    S.pools = keep;
  };

  CB.cleanupDeadEnemies = function (S) {
    let any = false;
    for (const e of S.enemies) if (e.dead) { any = true; break; }
    if (any) S.enemies = S.enemies.filter((e) => !e.dead);
    if (S.boss && S.boss.dead) S.boss = null;
  };

  CB.updateEffects = function (S, dt) {
    for (const z of S.zaps) z.life -= dt;
    if (S.zaps.length) S.zaps = S.zaps.filter((z) => z.life > 0);
    for (const b of S.beams) b.life -= dt;
    if (S.beams.length) S.beams = S.beams.filter((b) => b.life > 0);
    for (const r of S.rings) r.life -= dt;
    if (S.rings.length) S.rings = S.rings.filter((r) => r.life > 0);
    for (const p of S.particles) {
      p.life -= dt;
      const f = Math.max(0, 1 - p.drag * dt);
      p.vx *= f; p.vy *= f;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (S.particles.length) S.particles = S.particles.filter((p) => p.life > 0);
    for (const t of S.texts) {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.max(0, 1 - 1.4 * dt);
    }
    if (S.texts.length) S.texts = S.texts.filter((t) => t.life > 0);
  };
})();
