/* Coilbound — enemy steering, attack patterns, bosses and enemy bullets. */
(function () {
  'use strict';

  const CB = window.CB;
  const { clamp, rand, lerpAngle } = CB;

  function steer(e, dx, dy, speed, dt, accel) {
    const len = Math.hypot(dx, dy) || 1;
    const k = 1 - Math.exp(-dt * (accel || 6));
    e.vx += ((dx / len) * speed - e.vx) * k;
    e.vy += ((dy / len) * speed - e.vy) * k;
  }

  function strafeSign(e) {
    return Math.sin(e.wobble) >= 0 ? 1 : -1;
  }

  function behaviorChase(S, e, dt, speed, nx, ny) {
    steer(e, nx, ny, speed, dt, 5.5);
  }

  function behaviorDash(S, e, dt, head, tx, ty, d, nx, ny) {
    e.modeT -= dt;
    if (e.mode === 'chase') {
      const w = Math.sin(S.time * 4 + e.wobble) * 0.25;
      steer(e, nx - ny * w, ny + nx * w, e.speed * 0.82, dt, 5);
      if (e.modeT <= 0) {
        e.mode = 'wind';
        e.modeT = e.windTime;
        e.aimAngle = Math.atan2(ty, tx);
        e.vx *= 0.2; e.vy *= 0.2;
      }
    } else if (e.mode === 'wind') {
      const f = Math.exp(-dt * 12);
      e.vx *= f; e.vy *= f;
      if (e.modeT <= 0) {
        e.mode = 'dash';
        e.modeT = e.dashTime;
        e.vx = Math.cos(e.aimAngle) * e.speed * e.dashMult;
        e.vy = Math.sin(e.aimAngle) * e.speed * e.dashMult;
      }
    } else if (e.mode === 'dash') {
      if (e.modeT <= 0) {
        e.mode = 'rest';
        e.modeT = 0.24;
        e.vx *= 0.3; e.vy *= 0.3;
      }
    } else {
      const f = Math.exp(-dt * 9);
      e.vx *= f; e.vy *= f;
      if (e.modeT <= 0) { e.mode = 'chase'; e.modeT = e.cycle; }
    }
  }

  function behaviorSpitter(S, e, dt, head, tx, ty, d, nx, ny) {
    const px = -ny, py = nx, s = strafeSign(e);
    let mx, my;
    if (d < 4.2) { mx = -nx * 1.1 + px * s * 0.3; my = -ny * 1.1 + py * s * 0.3; }
    else if (d > 6.8) { mx = nx + px * s * 0.45; my = ny + py * s * 0.45; }
    else { mx = px * s + nx * 0.1; my = py * s + ny * 0.1; }
    steer(e, mx, my, e.speed * (e.windT > 0 ? 0.35 : 1), dt, 5);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        CB.fireSpread(S, e, head, e.spread || 1, e.shotSpeed || 4.7, 'spit');
        e.attackT = e.cycle;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.42;
    }
  }

  function behaviorBurst(S, e, dt, head, nx, ny) {
    const px = -ny, py = nx, s = strafeSign(e);
    steer(e, nx * 0.72 + px * s * 0.35, ny * 0.72 + py * s * 0.35, e.speed * (e.windT > 0 ? 0.35 : 0.9), dt, 5);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        CB.fireRing(S, e, e.ringCount || 8, e.shotSpeed || 4.2, e.attackCount * 0.31 + rand(0.2), { dmgMult: 0.5, color: e.pal.main });
        e.attackCount++;
        e.attackT = e.cycle;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.55;
    }
  }

  function behaviorHydra(S, e, dt, head, nx, ny) {
    const px = -ny, py = nx, w = Math.sin(S.time * 2.4 + e.wobble) * 0.3;
    steer(e, nx - py * w, ny + px * w, e.speed * (e.windT > 0 ? 0.4 : 1), dt, 5);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        CB.fireSpread(S, e, head, e.spread || 3, e.shotSpeed || 4.8, 'spit');
        e.attackT = e.cycle;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.42;
    }
  }

  function behaviorBomber(S, e, dt, nx, ny) {
    const px = -ny, py = nx, w = Math.sin(S.time * 5 + e.wobble) * 0.55;
    steer(e, nx - ny * w, ny + nx * w, e.speed * (e.windT > 0 ? 0.5 : 1), dt, 5);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        const drops = e.drops || 1;
        for (let i = 0; i < drops; i++) {
          const a = e.angle + i * 2.3;
          CB.addAcid(S, e.x + Math.cos(a) * (drops > 1 ? 0.45 : 0), e.y + Math.sin(a) * (drops > 1 ? 0.45 : 0), 1.0, 3.3, Math.max(5, Math.round(e.dmg * 0.42)));
        }
        CB.Sfx.play('spit');
        e.attackT = e.cycle;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.25;
    }
  }

  function behaviorSpawner(S, e, dt, nx, ny) {
    steer(e, nx, ny, e.speed * (e.windT > 0 ? 0.35 : 0.85), dt, 5);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        CB.spawnSummonsAround(S, e, ['mite', 'mite', 'skink'], e.summons || 2);
        e.attackT = e.cycle;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.45;
    }
  }

  function behaviorQueen(S, e, dt, nx, ny) {
    const px = -ny, py = nx, s = strafeSign(e);
    steer(e, nx * 0.75 + px * s * 0.45, ny * 0.75 + py * s * 0.45, e.speed * (e.windT > 0 ? 0.35 : 0.85), dt, 5);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        CB.fireRing(S, e, 9, 4.35, e.attackCount * 0.4, { dmgMult: 0.48 });
        e.attackCount++;
        e.attackT = e.cycle;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.45;
    }
    e.summonT -= dt;
    if (e.summonT <= 0) {
      e.summonT = e.summonCycle || 6.5;
      CB.spawnSummonsAround(S, e, ['mite', 'mite', 'spore_beetle'], e.summons || 2);
    }
  }

  function bossGrub(S, e, dt, head, tx, ty, d, nx, ny) {
    const enraged = e.hp < e.maxHp * 0.5;
    const w = Math.sin(S.time * 2.2 + e.wobble) * 0.35;
    steer(e, nx - ny * w, ny + nx * w, e.speed * (enraged ? 1.35 : 1) * (e.windT > 0 ? 0.35 : 1), dt, 4);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        e.attackT = enraged ? 2.0 : 2.6;
        if (e.attackCount % 2 === 0) {
          CB.fireRing(S, e, enraged ? 12 : 10, 4.4, e.attackCount * 0.23, { dmgMult: 0.5 });
        } else {
          CB.spawnSummonsAround(S, e, ['mite', 'mite', 'skink'], 3);
        }
        e.attackCount++;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.65;
    }
  }

  function bossBasilisk(S, e, dt, head, tx, ty, d, nx, ny) {
    const enraged = e.hp < e.maxHp * 0.5;
    e.chargeMult = 4.2;
    e.chargeTime = 0.62;
    if (e.mode === 'chase') {
      const w = Math.sin(S.time * 3 + e.wobble) * 0.3;
      steer(e, nx - ny * w, ny + nx * w, e.speed * (enraged ? 1.2 : 1) * (e.windT > 0 ? 0.3 : 1), dt, 4.5);
      if (e.windT > 0) {
        e.windT -= dt;
        if (e.windT <= 0) {
          CB.fireSpread(S, e, head, enraged ? 7 : 5, 5.0, 'boss');
          e.attackCount++;
          e.attackT = enraged ? 1.6 : 2.2;
          if (e.attackCount % 3 === 0) {
            e.mode = 'wind';
            e.modeT = 0.68;
            e.aimAngle = Math.atan2(ty, tx);
          }
        }
      } else {
        e.attackT -= dt;
        if (e.attackT <= 0) e.windT = 0.55;
      }
    } else {
      e.modeT -= dt;
      if (e.mode === 'wind') {
        const f = Math.exp(-dt * 10);
        e.vx *= f; e.vy *= f;
        e.aimAngle = lerpAngle(e.aimAngle, Math.atan2(ty, tx), Math.min(1, dt * 2.2));
        if (e.modeT <= 0) {
          e.mode = 'dash';
          e.modeT = e.chargeTime;
          e.vx = Math.cos(e.aimAngle) * e.speed * e.chargeMult;
          e.vy = Math.sin(e.aimAngle) * e.speed * e.chargeMult;
        }
      } else if (e.mode === 'dash') {
        if (e.modeT <= 0) {
          e.mode = 'rest';
          e.modeT = 0.55;
          e.vx *= 0.2; e.vy *= 0.2;
        }
      } else if (e.modeT <= 0) {
        e.mode = 'chase';
        e.attackT = 0.6;
      } else {
        const f = Math.exp(-dt * 8);
        e.vx *= f; e.vy *= f;
      }
    }
  }

  function bossNaga(S, e, dt, head, tx, ty, d, nx, ny) {
    const enraged = e.hp < e.maxHp * 0.5;
    const px = -ny, py = nx, s = strafeSign(e);
    let mx = px * s * 0.95, my = py * s * 0.95;
    if (d < 4.6) { mx -= nx; my -= ny; }
    else if (d > 6.8) { mx += nx * 0.9; my += ny * 0.9; }
    else { mx += nx * 0.1; my += ny * 0.1; }
    steer(e, mx, my, e.speed * (enraged ? 1.15 : 1) * (e.windT > 0 ? 0.45 : 1), dt, 4);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        e.attackCount++;
        if (e.attackCount % 2 === 1) {
          CB.fireRing(S, e, enraged ? 14 : 12, 4.15, e.attackCount * 0.27, { dmgMult: 0.48 });
          if (e.attackCount % 4 === 3) CB.spawnSummonsAround(S, e, ['viper', 'sickle_adder'], 2);
        } else {
          CB.fireSpread(S, e, head, enraged ? 5 : 3, 5.3, 'boss');
        }
        e.attackT = enraged ? 1.6 : 2.0;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.5;
      e.trailT = (e.trailT == null ? 0 : e.trailT) - dt;
      if (e.trailT <= 0) {
        e.trailT = 1.3;
        CB.addAcid(S, e.x, e.y, 0.92, 3.0, Math.max(5, Math.round(e.dmg * 0.36)));
      }
    }
  }

  function bossEmpress(S, e, dt, head, tx, ty, d, nx, ny) {
    const enraged = e.hp < e.maxHp * 0.5;
    if (e.teleT == null) e.teleT = 6.2;
    e.teleT -= dt;
    if (e.teleT <= 0) {
      e.teleT = enraged ? 4.8 : 6.2;
      let bx = e.x, by = e.y;
      for (let i = 0; i < 14; i++) {
        const a = rand(CB.TAU), rr = rand(5, 8.5);
        const cx = clamp(head.x + Math.cos(a) * rr, 1.8, S.cols - 1.8);
        const cy = clamp(head.y + Math.sin(a) * rr, 1.8, S.rows - 1.8);
        if (CB.dist(cx, cy, head.x, head.y) > 3.5) { bx = cx; by = cy; break; }
      }
      CB.burst(S, e.x, e.y, [e.pal.main, e.pal.light], 16, { speed: 3, lifeMax: 0.5, glow: true });
      e.x = bx; e.y = by; e.vx = 0; e.vy = 0;
      e.trail.length = 0;
      CB.resetEnemyTrail(e);
      e.blinkT = 0.45;
      e.windT = 0;
      e.attackT = Math.min(e.attackT, 0.8);
      CB.burst(S, e.x, e.y, [e.pal.main, '#ffffff'], 18, { speed: 3.2, lifeMax: 0.55, glow: true });
      CB.Sfx.play('teleport');
    }
    const px = -ny, py = nx, s = strafeSign(e);
    steer(e, nx + px * s * 0.45, ny + py * s * 0.45, e.speed * (enraged ? 1.2 : 1) * (e.windT > 0 ? 0.35 : 1), dt, 4);
    if (e.windT > 0) {
      e.windT -= dt;
      if (e.windT <= 0) {
        CB.fireRing(S, e, enraged ? 12 : 10, 4.5, e.attackCount * (enraged ? 0.44 : 0.35), { dmgMult: 0.48 });
        if (e.attackCount % 2 === 1) CB.fireSpread(S, e, head, enraged ? 5 : 3, 5.4, 'boss');
        e.attackCount++;
        e.attackT = enraged ? 1.55 : 2.1;
      }
    } else {
      e.attackT -= dt;
      if (e.attackT <= 0) e.windT = 0.48;
    }
    e.summonT = (e.summonT == null ? 4 : e.summonT) - dt;
    if (e.summonT <= 0) {
      e.summonT = enraged ? 4.6 : 6.2;
      CB.spawnSummonsAround(S, e, ['mite', 'spore_beetle', 'razor_wasp'], enraged ? 3 : 2);
    }
  }

  CB.runBehavior = function (S, e, dt, head, tx, ty, d, nx, ny) {
    const time = S.time;
    switch (e.behavior) {
      case 'skitter': {
        const w = Math.sin(time * 7 + e.wobble);
        steer(e, nx - ny * w * 0.65, ny + nx * w * 0.65, e.speed, dt, 5.5);
        break;
      }
      case 'tank':
        behaviorChase(S, e, dt, e.speed, nx, ny);
        break;
      case 'zigzag': {
        const w = Math.sin(time * e.zigFreq + e.wobble) * e.zigAmp;
        steer(e, nx - ny * w, ny + nx * w, e.speed, dt, 5.5);
        break;
      }
      case 'dash':
      case 'charger':
        behaviorDash(S, e, dt, head, tx, ty, d, nx, ny);
        break;
      case 'spitter':
        behaviorSpitter(S, e, dt, head, tx, ty, d, nx, ny);
        break;
      case 'burst':
        behaviorBurst(S, e, dt, head, nx, ny);
        break;
      case 'hydra':
        behaviorHydra(S, e, dt, head, nx, ny);
        break;
      case 'bomber':
        behaviorBomber(S, e, dt, nx, ny);
        break;
      case 'spawner':
        behaviorSpawner(S, e, dt, nx, ny);
        break;
      case 'queen':
        behaviorQueen(S, e, dt, nx, ny);
        break;
      case 'boss_grub':
        bossGrub(S, e, dt, head, tx, ty, d, nx, ny);
        break;
      case 'boss_basilisk':
        bossBasilisk(S, e, dt, head, tx, ty, d, nx, ny);
        break;
      case 'boss_naga':
        bossNaga(S, e, dt, head, tx, ty, d, nx, ny);
        break;
      case 'boss_empress':
        bossEmpress(S, e, dt, head, tx, ty, d, nx, ny);
        break;
      case 'chase':
      default:
        behaviorChase(S, e, dt, e.speed, nx, ny);
        break;
    }
  };

  CB.updateEnemies = function (S, dt, head) {
    for (const e of S.enemies) {
      if (e.dead || e.preview) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.haloCd > 0) e.haloCd = Math.max(0, e.haloCd - dt);
      if (e.touchCd > 0) e.touchCd = Math.max(0, e.touchCd - dt);
      if (e.spawnT > 0) {
        e.spawnT -= dt;
        if (e.spawnT <= 0) {
          e.spawnT = 0;
          CB.burst(S, e.x, e.y, [e.pal.main, e.pal.light, '#ffffff'], e.boss ? 28 : 7, { speed: e.boss ? 3.8 : 2.2, lifeMax: 0.55, glow: true });
          if (e.boss) CB.addShake(S, 0.4);
        }
        continue;
      }
      if (e.blinkT > 0) e.blinkT = Math.max(0, e.blinkT - dt);

      const tx = head.x - e.x, ty = head.y - e.y;
      const d = Math.hypot(tx, ty) || 0.0001;
      const nx = tx / d, ny = ty / d;

      if (e.stun > 0) {
        e.stun -= dt;
        const f = Math.exp(-dt * 8);
        e.vx *= f; e.vy *= f;
      } else {
        CB.runBehavior(S, e, dt, head, tx, ty, d, nx, ny);
      }

      const ox = e.x, oy = e.y;
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      const m = Math.max(0.35, e.r * 0.8);
      let hitWall = false;
      if (e.x < m) { e.x = m; if (e.vx < 0) e.vx = 0; hitWall = true; }
      if (e.x > S.cols - m) { e.x = S.cols - m; if (e.vx > 0) e.vx = 0; hitWall = true; }
      if (e.y < m) { e.y = m; if (e.vy < 0) e.vy = 0; hitWall = true; }
      if (e.y > S.rows - m) { e.y = S.rows - m; if (e.vy > 0) e.vy = 0; hitWall = true; }
      if (hitWall && e.mode === 'dash') {
        e.mode = 'rest';
        e.modeT = 0.3;
        e.vx = 0; e.vy = 0;
        CB.burst(S, e.x, e.y, [e.pal.main, '#ffffff'], 6, { speed: 2, lifeMax: 0.35 });
      }

      if (e.regen && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.regen * dt);

      const moved = Math.hypot(e.x - ox, e.y - oy);
      if (moved > 0.025) {
        e.trail.push({ x: ox, y: oy });
        if (e.trail.length > 420) e.trail.splice(0, e.trail.length - 420);
      }

      const sp = Math.hypot(e.vx, e.vy);
      if (e.mode === 'wind' && e.aimAngle != null) {
        e.angle = lerpAngle(e.angle, e.aimAngle, Math.min(1, dt * 12));
      } else if (sp > 0.15) {
        e.angle = lerpAngle(e.angle, Math.atan2(e.vy, e.vx), Math.min(1, dt * 9));
      }
    }
    CB.separateEnemies(S);
  };

  CB.separateEnemies = function (S) {
    const list = S.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || a.spawnT > 0 || a.preview) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead || b.spawnT > 0 || b.preview) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = (a.r + b.r) * 0.82;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.001;
        const push = (min - d) * 0.5;
        const ux = dx / d, uy = dy / d;
        if (a.boss && !b.boss) { b.x += ux * push * 2; b.y += uy * push * 2; }
        else if (b.boss && !a.boss) { a.x -= ux * push * 2; a.y -= uy * push * 2; }
        else { a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; }
      }
      a.x = clamp(a.x, 0.35, S.cols - 0.35);
      a.y = clamp(a.y, 0.35, S.rows - 0.35);
    }
  };

  CB.updateEnemyBullets = function (S, dt) {
    const out = [];
    for (const b of S.enemyBullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      b.age += dt;
      if (b.life > 0 && b.x > -0.45 && b.x < S.cols + 0.45 && b.y > -0.45 && b.y < S.rows + 0.45) out.push(b);
    }
    S.enemyBullets = out;
  };
})();
