/* Gameplay: spawning, movement, collision, scoring. Rendering of the run lives here too. */
(function () {
  const TAU = Math.PI * 2;
  const CAR_W = 40, CAR_L = 80, OB_W = 60;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];

  /* Fixed-size pool: get() reuses dead objects, so nothing is allocated mid-run. */
  class Pool {
    constructor(n) { this.items = Array.from({ length: n }, () => ({ on: false })); }
    get() {
      let o = this.items.find(i => !i.on);
      if (!o) { o = { on: false }; this.items.push(o); }
      o.on = true; return o;
    }
    clear() { this.items.forEach(i => (i.on = false)); }
    each(fn) { for (const i of this.items) if (i.on) fn(i); }
  }

  const Game = {
    state: 'attract', view: { w: 420, h: 760 }, rows: [], rowPool: new Pool(24), coins: new Pool(90), pickups: new Pool(14), fx: new Pool(320),
    hooks: {}, speed: 140, lane: 1, carX: 210, tilt: 0, shake: 0, popups: new Pool(20), run: null,

    get carY() { return this.view.h - 140; },
    laneX(i) { return this.view.w / 2 + (i - 1) * CR.LANE_W; },

    resize(view) {
      const oldY = this.carY, oldW = this.view.w;
      this.view = view;
      const dy = this.carY - oldY, dx = (view.w - oldW) / 2;
      this.rows.forEach(r => (r.y += dy));
      this.coins.each(c => { c.y += dy; c.x += dx; });
      this.carX += dx;
      const s = CR.Store.data;
      CR.World.reset(view, this.run ? this.run.stage : s.stage, s.settings.quality);
    },
    clear() {
      this.rows.length = 0; this.rowPool.clear(); this.coins.clear(); this.pickups.clear(); this.fx.clear(); this.popups.clear();
      this.shake = 0; this.tilt = 0; this.lane = 1; this.carX = this.laneX(1);
    },
    attract() {
      this.run = null; this.state = 'attract'; this.speed = 130; this.clear();
      const s = CR.Store.data;
      CR.World.reset(this.view, s.stage, s.settings.quality);
      CR.Sound.engineSet(0); CR.Sound.play('menu');
    },
    start() {
      const s = CR.Store.data, mode = CR.MODES[s.mode], lv = id => CR.Store.level(id);
      this.clear();
      const ctl = lv('control');
      this.run = {
        mode: s.mode, stage: s.stage, car: s.car, look: CR.Store.look(s.car), cfg: mode,
        time: 0, score: 0, passed: 0, coins: 0, reward: 0, saved: false,
        shields: lv('shield') ? 1 : 0, recharged: false, grace: 0,
        boost: lv('boost') ? lv('boost') + 1 : 0,
        jumps: 5, jump: 0, jumpTotal: 0.82, jumpCooldown: 0,
        powers: { magnet: 0, shield: 0, nitro: 0, double: 0 }, nextPowerAt: 5 + Math.random() * 3, powerPickups: 0,
        ramp: mode.ramp * (1 - ctl * 0.06), top: mode.max * (1 - ctl * 0.02), base: mode.start,
        safe: 1, prevBest: s.best[s.mode], newBest: false, spawned: 0
      };
      if (!s.stats.driven.includes(s.stage)) s.stats.driven.push(s.stage);
      CR.Store.save();
      this.speed = mode.start;
      CR.World.reset(this.view, s.stage, s.settings.quality);
      this.state = 'countdown'; this.count = 3; this.countT = 0;
      CR.Sound.play(s.stage); CR.Sound.fx('count');
      this.emit('hud');
    },
    emit(name, arg) { if (this.hooks[name]) this.hooks[name](arg); },

    steer(dir) {
      if (this.state !== 'playing' && this.state !== 'countdown') return;
      const n = Math.max(0, Math.min(2, this.lane + dir));
      if (n === this.lane) return;
      this.lane = n; CR.Sound.fx('move');
      this.spray(this.carX, this.carY + 38, 5, ['#ffffff88'], 60, 0.3);
    },
    jump() {
      const r = this.run;
      if (!r || this.state !== 'playing' || r.jumps <= 0 || r.jumpCooldown > 0) return false;
      r.jumps--; r.jump = r.jumpTotal; r.jumpCooldown = 0.18;
      this.shake = Math.max(this.shake, 0.12);
      this.spray(this.carX, this.carY + 38, 18, ['#6fe8ff', '#ffffff', '#a78bfa'], 220, 0.55);
      CR.Sound.fx('jump'); this.popup('AIR JUMP! ' + r.jumps + ' LEFT', this.carX, this.carY - 82, '#8be9ff');
      this.emit('hud'); return true;
    },
    pause() {
      if (this.state !== 'playing' && this.state !== 'countdown') return false;
      this.state = 'paused'; CR.Sound.engineSet(0); return true;
    },
    resume() {
      if (this.state !== 'paused') return;
      this.state = 'countdown'; this.count = 3; this.countT = 0; CR.Sound.fx('count');
    },

    /* ---- spawning -------------------------------------------------------
       Fairness rule: each row leaves a "safe lane" open that is at most one
       lane from the previous safe lane, and the clear road between rows
       always allows at least `react` seconds at the current speed. */
    spawnAhead() {
      const r = this.run, cfg = r.cfg;
      for (let guard = 0; guard < 12; guard++) {
        const last = this.rows[this.rows.length - 1];
        const prevTop = last ? last.y - last.len / 2 : null;
        const hardness = Math.min(1, r.time / 90);
        const gap = Math.max(cfg.minGap, this.speed * cfg.react) + CAR_L + rnd(0, 90 * (1 - hardness));
        const nextBottom = last ? prevTop - gap : -40;
        if (nextBottom < -160) return;
        const two = r.spawned > 2 && Math.random() < cfg.twoChance * (0.6 + 0.4 * hardness);
        const prevSafe = r.safe;
        let options = [prevSafe - 1, prevSafe, prevSafe + 1].filter(l => l >= 0 && l <= 2);
        if (r.mode === 'hard' && two && Math.random() < 0.75) options = options.filter(l => l !== prevSafe);   // zig-zag combos
        const safe = pick(options);
        r.safe = safe;
        const others = [0, 1, 2].filter(l => l !== safe);
        const blocked = two ? others : [pick(others)];
        const types = CR.STAGES.find(s => s.id === r.stage).obstacles;
        const row = this.rowPool.get();
        row.cells = blocked.map(lane => ({ lane, type: pick(types), seed: Math.random() }));
        row.len = Math.max(...row.cells.map(c => CR.OBSTACLE_LEN[c.type]));
        row.y = nextBottom - row.len / 2;
        row.passed = false; row.safe = safe;
        this.rows.push(row);
        r.spawned++;
        if (Math.random() < cfg.coinChance) {
          const lane = Math.random() < 0.85 ? safe : pick(others);
          const room = last ? gap - CAR_L : 260;
          const n = Math.min(5, 2 + ((Math.random() * 4) | 0), Math.max(1, Math.floor(room / 40)));
          for (let i = 0; i < n; i++) {
            const c = this.coins.get();
            c.x = this.laneX(lane); c.y = nextBottom + 34 + i * 36; c.phase = i * 0.5;
          }
        }
      }
    },

    spawnPowerup() {
      const r = this.run;
      if (!r || r.time < r.nextPowerAt || this.pickups.items.some(p => p.on)) return;
      const types = ['magnet','shield','nitro','double'];
      const type = types[(Math.random() * types.length) | 0];
      const lane = Math.random() < 0.72 ? r.safe : (Math.random() * 3 | 0);
      const p = this.pickups.get();
      Object.assign(p, { type, x:this.laneX(lane), y:-36, phase:Math.random()*6, on:true });
      r.nextPowerAt = r.time + 8 + Math.random() * 5;
    },
    activatePower(type) {
      const r = this.run, level = CR.Store.level;
      const duration = type === 'magnet' ? 5 + level('magnet') * 2 : type === 'shield' ? 4 + level('shield') * 2 : type === 'nitro' ? 3 + level('boost') * 1.5 : 5 + level('bonus') * 1.5;
      r.powers[type] = Math.max(r.powers[type] || 0, duration);
      /* Shield pickup is time-limited; the upgrade increases its duration. */
      const names = { magnet:'COIN MAGNET', shield:'POWER SHIELD', nitro:'NITRO RUSH', double:'DOUBLE SCORE' };
      const colors = { magnet:'#ffd23f', shield:'#6fe8ff', nitro:'#ff7a30', double:'#c78bff' };
      this.popup(names[type] + ' ' + duration.toFixed(0) + 's', this.carX, this.carY - 92, colors[type]);
      this.spray(this.carX, this.carY - 25, 24, [colors[type], '#ffffff'], 190, .65);
      CR.Sound.fx(type === 'nitro' ? 'boost' : type === 'shield' ? 'shield' : 'powerup');
      this.vibrate(35); r.powerPickups++;
      this.emit('hud');
    },
    update(dt) {
      this.shake = Math.max(0, this.shake - dt * 2.4);
      this.updateFx(dt);
      const W = CR.World;
      if (this.state === 'attract') { W.update(dt, this.speed); return; }
      if (this.state === 'paused' || this.state === 'over') return;
      const r = this.run;
      this.moveCar(dt);
      if (this.state === 'countdown') {
        W.update(dt, 60);
        this.countT += dt;
        if (this.countT >= 0.6) {
          this.countT = 0; this.count--;
          if (this.count <= 0) { this.state = 'playing'; CR.Sound.fx('go'); if (r.boost > 0 && r.time === 0) CR.Sound.fx('boost'); }
          else CR.Sound.fx('count');
        }
        return;
      }
      if (this.state === 'crashing') {
        this.crashT += dt;
        if (this.crashT > 1.1) this.finish();
        return;
      }

      r.time += dt;
      r.base = Math.min(r.top, r.base + r.ramp * dt);
      const boosting = r.boost > 0;
      if (boosting) {
        r.boost -= dt;
        if (r.boost <= 0) { r.boost = 0; r.grace = 1.4; }
      }
      r.grace = Math.max(0, r.grace - dt);
      r.jump = Math.max(0, r.jump - dt);
      r.jumpCooldown = Math.max(0, r.jumpCooldown - dt);
      Object.keys(r.powers).forEach(k => { r.powers[k] = Math.max(0, r.powers[k] - dt); });
      this.speed = (boosting || r.powers.nitro > 0) ? r.base * 1.48 : r.base;
      W.update(dt, this.speed);
      CR.Sound.engineSet(this.speed);
      if (!boosting) {
        const s = CR.Store.data.stats, kmh = Math.floor(this.speed * 0.3);
        if (kmh > s.topKmh) { s.topKmh = kmh; CR.Store.check(); }
      }

      const move = this.speed * dt, carY = this.carY;
      for (const row of this.rows) row.y += move;
      for (let i = 0; i < this.rows.length; i++) {
        const row = this.rows[i];
        if (!row.passed && row.y - row.len / 2 > carY + CAR_L / 2) { row.passed = true; this.pass(); }
      }
      while (this.rows.length && this.rows[0].y - this.rows[0].len / 2 > this.view.h + 40) this.rows.shift().on = false;
      /* boost ramps down before normal speed, so plan spacing with the normal speed */
      const s0 = this.speed; this.speed = r.base; this.spawnAhead(); this.speed = s0;

      const magnet = CR.Store.level('magnet'), radius = r.powers.magnet > 0 ? 105 + magnet * 22 : 0;
      this.coins.each(c => {
        c.y += move;
        const dx = this.carX - c.x, dy = carY - c.y, d = Math.hypot(dx, dy);
        if (radius && d < radius + 30 && c.y < carY + 40) { const k = Math.min(1, dt * 11); c.x += dx * k; c.y += dy * k; }
        if (Math.abs(this.carX - c.x) < CAR_W / 2 + 8 + r.cfg.coinReach && Math.abs(carY - c.y) < CAR_L / 2 + 10 + r.cfg.coinReach) this.collect(c);
        else if (c.y > this.view.h + 30) c.on = false;
      });

      this.spawnPowerup();
      this.pickups.each(p => {
        p.y += move; p.phase += dt * 4;
        if (Math.abs(this.carX - p.x) < 34 && Math.abs(carY - p.y) < 48) { p.on = false; this.activatePower(p.type); }
        else if (p.y > this.view.h + 40) p.on = false;
      });
      this.collide();
      if (this.speed > 420 && CR.Store.data.settings.quality !== 'low' && Math.random() < dt * 14) {
        const p = this.fx.get();
        Object.assign(p, { x: rnd(0, this.view.w), y: -20, vx: 0, vy: this.speed * 2.2, life: 0.6, max: 0.6, size: rnd(20, 50), color: '#ffffff', kind: 'streak' });
      }
      this.exhaust(dt);
      this.emit('hud');
    },
    moveCar(dt) {
      const target = this.laneX(this.lane), full = CR.LANE_W / CR.laneTime(CR.Store.level('handling'));
      const step = full * dt, d = target - this.carX;
      this.carX += Math.abs(d) <= step ? d : Math.sign(d) * step;
      this.tilt += ((Math.abs(d) > 2 ? Math.sign(d) * 0.16 : 0) - this.tilt) * Math.min(1, dt * 18);
    },
    collide() {
      const r = this.run, carY = this.carY;
      for (const row of this.rows) {
        for (let i = row.cells.length - 1; i >= 0; i--) {
          const cell = row.cells[i], len = CR.OBSTACLE_LEN[cell.type];
          if (Math.abs(row.y - carY) >= (len + CAR_L) / 2 - 6 || Math.abs(this.laneX(cell.lane) - this.carX) >= (OB_W + CAR_W) / 2 - 2) continue;
          if (r.boost > 0 || r.grace > 0 || r.jump > 0 || r.powers.nitro > 0) {
            if (r.boost > 0 || r.jump > 0 || r.powers.nitro > 0) { row.cells.splice(i, 1); this.spray(this.laneX(cell.lane), row.y, 14, r.jump > 0 ? ['#6fe8ff', '#ffffff', '#a78bfa'] : ['#ffd23f', '#fff', '#ff7a00'], 280, 0.6); }
            continue;
          }
          if (r.shields > 0 || r.powers.shield > 0) {
            if (r.shields > 0) r.shields--;
            r.grace = CR.Store.level('shield') >= 2 ? 1.8 : 1.0;
            r.shieldAt = r.passed;
            row.cells.splice(i, 1);
            this.shake = 0.6; CR.Sound.fx('shield'); this.vibrate(60);
            this.spray(this.carX, carY - 30, 30, ['#6fe8ff', '#fff'], 320, 0.7);
            this.popup('SHIELD!', this.carX, carY - 70, '#6fe8ff');
            continue;
          }
          this.crash(); return;
        }
      }
    },
    multiplier() { const r=this.run, base=r.cfg.mult + Math.min(3, Math.floor(r.passed / 15)); return r.powers.double > 0 ? base * 2 : base; },
    pass() {
      const r = this.run;
      r.passed++;
      const pts = this.multiplier();
      r.score += pts;
      this.popup('+' + pts, this.carX + 36, this.carY - 20, '#ffffff');
      const stats = CR.Store.data.stats;
      if (r.passed > stats.bestPassed) { stats.bestPassed = r.passed; CR.Store.check(); }
      if (CR.Store.level('shield') >= 3 && !r.recharged && r.shields === 0 && r.passed - r.shieldAt >= 40) {
        r.shields = 1; r.recharged = true; this.popup('SHIELD READY', this.carX, this.carY - 80, '#6fe8ff');
      }
      if (r.passed % 15 === 0 && r.passed <= 45) this.popup('MULTIPLIER x' + this.multiplier(), this.view.w / 2, this.view.h * 0.3, '#ffd23f');
      if (!r.newBest && r.prevBest > 0 && r.score > r.prevBest) {
        r.newBest = true; CR.Sound.fx('achievement'); this.popup('NEW BEST!', this.view.w / 2, this.view.h * 0.36, '#3ddc84');
      }
    },
    collect(c) {
      const r = this.run;
      c.on = false;
      r.coins++; r.score += r.cfg.mult * (r.powers.double > 0 ? 2 : 1);
      CR.Store.data.stats.collected++;
      CR.Store.addCoins(1);              // banked immediately: survives refresh or closing the tab
      CR.Store.check();
      CR.Sound.fx('coin');
      this.spray(c.x, c.y, 8, ['#ffd23f', '#fff3a0'], 150, 0.45);
      const fly = this.fx.get();
      Object.assign(fly, { x: c.x, y: c.y, vx: (34 - c.x) / 0.45, vy: (30 - c.y) / 0.45, life: 0.45, max: 0.45, size: 0.8, kind: 'coin', color: '' });
    },
    crash() {
      this.state = 'crashing'; this.crashT = 0; this.shake = 1.2;
      CR.Sound.engineSet(0); CR.Sound.fx('crash'); this.vibrate([120, 60, 180]);
      this.spray(this.carX, this.carY - 30, 60, ['#ff3b30', '#ff9f0a', '#ffd23f', '#555b6b', '#fff'], 420, 1.1);
    },
    /* Ends the run and pays the reward exactly once. */
    finish() {
      const r = this.run;
      if (!r || r.done) return;
      r.done = true;
      this.state = 'over'; CR.Sound.engineSet(0);
      const s = CR.Store.data, lvl = CR.Store.level('bonus');
      r.reward = Math.floor(r.passed * r.cfg.reward) + Math.round((r.coins + Math.floor(r.passed * r.cfg.reward)) * lvl * 0.1);
      s.stats.runs++;
      r.newBest = r.score > s.best[r.mode];
      if (r.newBest) s.best[r.mode] = r.score;
      CR.Store.addCoins(r.reward);
      CR.Store.check();
      CR.Sound.fx('gameover');
      if (r.newBest) setTimeout(() => CR.Sound.fx('achievement'), 800);
      this.emit('over', r);
    },
    vibrate(p) { if (CR.Store.data.settings.vibration && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* unsupported */ } } },

    /* ---- particles ---- */
    spray(x, y, n, colors, speed, life) {
      if (CR.Store.data.settings.quality === 'low') n = Math.ceil(n / 3);
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU), v = rnd(speed * 0.3, speed), p = this.fx.get();
        Object.assign(p, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: rnd(2, 5), color: pick(colors), kind: 'dot' });
      }
    },
    popup(text, x, y, color) { Object.assign(this.popups.get(), { text, x, y, color, life: 0.9 }); },
    exhaust(dt) {
      const r = this.run, e = r.boost > 0 ? 'flame' : r.look.effect;
      if (e === 'none' || (CR.Store.data.settings.quality === 'low' && Math.random() < 0.6) || Math.random() > dt * 55) return;
      const p = this.fx.get();
      const color = e === 'smoke' ? 'rgba(220,225,235,.55)' : e === 'flame' ? pick(['#ff3d00', '#ffb300', '#fff176']) : e === 'sparkle' ? pick(['#fff', '#ffe45e', '#9be8ff']) : `hsl(${(r.time * 240) % 360},100%,60%)`;
      Object.assign(p, { x: this.carX + rnd(-12, 12), y: this.carY + 46, vx: rnd(-15, 15), vy: this.speed * 0.45, life: 0.45, max: 0.45, size: e === 'smoke' ? rnd(6, 10) : rnd(3, 6), color, kind: e === 'sparkle' ? 'star' : 'dot' });
    },
    updateFx(dt) {
      if (this.state === 'paused') return;
      this.fx.each(p => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life <= 0) p.on = false; });
      this.popups.each(p => { p.life -= dt; p.y -= 45 * dt; if (p.life <= 0) p.on = false; });
    },

    /* ---- drawing ---- */
    render(c) {
      const W = CR.World;
      c.save();
      if (this.shake > 0) c.translate(rnd(-9, 9) * this.shake, rnd(-9, 9) * this.shake);
      W.drawGround(c); W.drawDecor(c);
      if (this.run) {
        for (const row of this.rows) for (const cell of row.cells) W.drawObstacle(c, cell.type, this.laneX(cell.lane), row.y, cell.seed);
        this.coins.each(k => W.drawCoin(c, k.x, k.y, k.phase));
        this.pickups.each(p => W.drawPowerup(c, p.type, p.x, p.y, p.phase));
        this.drawPlayer(c);
      }
      W.drawAtmosphere(c);
      this.fx.each(p => {
        c.globalAlpha = Math.max(0, p.life / p.max);
        if (p.kind === 'coin') W.drawCoin(c, p.x, p.y, 0, p.size);
        else if (p.kind === 'streak') { c.globalAlpha *= 0.4; c.fillStyle = p.color; c.fillRect(p.x, p.y, 2, p.size); }
        else {
          c.fillStyle = p.color; c.beginPath();
          if (p.kind === 'star') for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rad = i % 2 ? p.size * 0.35 : p.size * 1.4; c.lineTo(p.x + Math.cos(a) * rad, p.y + Math.sin(a) * rad); }
          else c.arc(p.x, p.y, p.size, 0, TAU);
          c.fill();
        }
      });
      c.globalAlpha = 1;
      c.textAlign = 'center'; c.font = '900 italic 20px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif';
      this.popups.each(p => {
        c.globalAlpha = Math.min(1, p.life * 2); c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.65)';
        c.strokeText(p.text, p.x, p.y); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
      });
      c.globalAlpha = 1;
      if (this.state === 'countdown') {
        c.font = '900 italic 96px "Avenir Next Condensed", "Arial Narrow", system-ui, sans-serif';
        c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(this.count, this.view.w / 2, this.view.h * 0.42);
        c.fillStyle = '#ffd23f'; c.fillText(this.count, this.view.w / 2, this.view.h * 0.42);
      }
      c.restore();
    },
    drawPlayer(c) {
      const r = this.run, t = CR.World.t, x = this.carX, y = this.carY;
      const jumpProgress = r && r.jump > 0 ? 1 - r.jump / r.jumpTotal : 1;
      const jumpLift = r && r.jump > 0 ? Math.sin(jumpProgress * Math.PI) * 92 : 0;
      c.save();
      if (jumpLift > 0) { c.globalAlpha = 0.22; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y + 36, Math.max(12, 27 - jumpLift * 0.12), Math.max(5, 12 - jumpLift * 0.035), 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
      c.translate(x, y - jumpLift + (this.state === 'playing' ? Math.sin(t * 22) * 0.7 : 0));
      if (jumpLift > 0) c.scale(1 + jumpLift * 0.0015, 1 + jumpLift * 0.0015);
      let rot = this.tilt;
      if (this.state === 'crashing' || this.state === 'over') rot += Math.min(1, (this.crashT || 0) * 1.6) * 0.9;
      c.rotate(rot);
      if (r.grace > 0 && Math.floor(t * 12) % 2) c.globalAlpha = 0.45;
      CR.Art.drawCar(c, r.car, r.look, t);
      c.globalAlpha = 1;
      if (r.shields > 0 || r.boost > 0 || r.jump > 0 || r.powers.shield > 0 || r.powers.nitro > 0) {
        c.strokeStyle = r.jump > 0 ? '#a78bfa' : r.boost > 0 ? '#ffd23f' : '#6fe8ff'; c.lineWidth = 2.5; c.globalAlpha = 0.6 + Math.sin(t * 8) * 0.25;
        c.beginPath(); c.ellipse(0, 0, 36, 58, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
      }
      c.restore();
    }
  };
  CR.Game = Game;
})();
