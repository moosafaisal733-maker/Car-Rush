/* Menus, HUD and dialogs. The DOM is built here; user-entered text is only ever set as textContent. */
(function () {
  const $ = id => document.getElementById(id);
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(k => { if (k !== null && k !== undefined && k !== false) el.append(k.nodeType ? k : String(k)); });
    return el;
  }
  const fmt = n => Number(n).toLocaleString('en-US');
  const S = () => CR.Store.data;
  const coin = n => h('span', { class: 'price' }, h('i', { class: 'coin' }), fmt(n));
  const btn = (label, fn, cls = '', attrs = {}) => h('button', Object.assign({ type: 'button', class: 'btn ' + cls, onclick: () => { CR.Sound.fx('click'); fn(); } }, attrs), label);

  const UI = {
    screen: '', previews: [], shopCat: 'paint', shopPreview: null, garageSel: null, boardMode: 'all', hud: null, last: null,

    init() {
      this.buildHud();
      CR.Store.onAchievement = a => { this.toast('🏆 ' + a.name, `Achievement unlocked · +${a.reward} coins`); CR.Sound.fx('achievement'); };
      CR.Game.hooks.hud = () => this.updateHud();
      CR.Game.hooks.over = run => this.show('gameover', run);
    },
    show(name, arg) {
      this.screen = name; this.previews = [];
      const ui = $('ui'), keep = ui.querySelector('.scroll'), top = keep && ui.dataset.screen === name ? keep.scrollTop : 0;
      ui.textContent = ''; ui.dataset.screen = name; ui.className = name ? 'on' : '';
      const playing = name === '' || name === 'pause';
      $('hud').classList.toggle('hidden', !playing);
      $('toasts').classList.toggle('compact', name === '');
      if (name) ui.append(this['s_' + name](arg));
      const sc = ui.querySelector('.scroll'); if (sc) sc.scrollTop = top;
      this.updateHud();
    },
    go(name) {
      if (name === 'menu' && CR.Game.state !== 'attract') CR.Game.attract();
      if (name !== 'shop') this.shopPreview = null;
      this.show(name);
    },
    frame(title, ...body) {
      return h('section', { class: 'screen' },
        h('header', { class: 'bar' }, btn('‹ Back', () => this.go('menu'), 'small ghost', { 'data-id': 'back' }), h('h2', null, title), h('div', { class: 'wallet' }, coin(S().coins))),
        h('div', { class: 'scroll' }, h('div', { class: 'content' }, ...body)));
    },

    /* ---------- canvas previews ---------- */
    carCanvas(w, hgt, getCar, getLook, opts = {}) {
      const cv = h('canvas', { class: 'preview' + (opts.turn ? ' turn' : ''), style: `width:${w}px;height:${hgt}px` });
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * dpr; cv.height = hgt * dpr;
      let angle = opts.angle ?? 0.6, drag = null;
      if (opts.turn) {
        cv.addEventListener('pointerdown', e => { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
        cv.addEventListener('pointermove', e => { if (drag !== null) { angle += (e.clientX - drag) * 0.02; drag = e.clientX; } });
        cv.addEventListener('pointerup', () => (drag = null));
        cv.addEventListener('pointercancel', () => (drag = null));
      }
      const draw = (t, dt) => {
        if (dt && cv.isConnected) {
          const b = cv.getBoundingClientRect();
          if (!b.width || b.bottom < 0 || b.top > innerHeight) return;
        }
        const c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hgt);
        c.translate(w / 2, hgt / 2);
        if (opts.turn) {
          if (drag === null) angle += dt * 0.7;
          c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 8, w * 0.42, hgt * 0.38, 0, 0, 7); c.fill();
          c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 4, w * 0.42, hgt * 0.38, 0, 0, 7); c.stroke();
          const k = Math.min(w / 120, hgt / 90);
          c.scale(k, k * 0.62);
          /* stacked passes give the flat art visible depth as it turns */
          c.fillStyle = '#10131f';
          for (let i = 6; i >= 1; i--) { c.save(); c.translate(0, i * 1.7); c.rotate(angle); CR.Art.rr(c, -20, -43, 40, 87, 15); c.fill(); c.restore(); }
          c.rotate(angle);
        } else { const k = Math.min(w / 70, hgt / 108); c.scale(k, k); }
        CR.Art.drawCar(c, getCar(), getLook(), t);
      };
      this.previews.push(draw);
      draw(0, 0);
      return cv;
    },
    stageCanvas(id) {
      const w = 150, hgt = 110, cv = h('canvas', { class: 'thumb', width: w * 2, height: hgt * 2 });
      const world = Object.create(CR.World), view = { w: 420, h: 308 };
      world.t = 1; world.reset(view, id, 'medium');
      const c = cv.getContext('2d'); c.scale(w * 2 / view.w, hgt * 2 / view.h);
      world.drawGround(c); world.drawDecor(c);
      world.drawObstacle(c, CR.STAGES.find(s => s.id === id).obstacles[0], 120, 120, 0.3);
      world.drawObstacle(c, CR.STAGES.find(s => s.id === id).obstacles[1], 300, 225, 0.7);
      world.drawAtmosphere(c);
      return cv;
    },
    animate(t, dt) { for (const d of this.previews) d(t, dt); },

    /* ---------- main menu ---------- */
    s_menu() {
      const d = CR.Store.dailyStatus();
      const tile = (icon, label, id, badge) => btn([h('span', { class: 'ico' }, icon), h('span', null, label), badge ? h('b', { class: 'badge' }, badge) : null], () => this.go(id), 'tile', { 'data-id': id });
      return h('section', { class: 'screen menu' }, h('div', { class: 'scroll' }, h('div', { class: 'content narrow' },
        h('div', { class: 'stats' },
          h('div', { class: 'chip' }, h('small', null, 'COINS'), coin(S().coins)),
          h('div', { class: 'chip' }, h('small', null, 'BEST SCORE'), h('span', { class: 'price' }, '★ ' + fmt(CR.Store.bestOverall())))),
        h('h1', { class: 'logo' }, h('span', null, 'CAR'), h('span', null, 'RUSH')),
        this.carCanvas(240, 150, () => S().car, () => CR.Store.look(), { turn: true }),
        h('p', { class: 'sub' }, CR.CARS.find(c => c.id === S().car).name + ' · ' + CR.STAGES.find(s => s.id === S().stage).name),
        btn('▶  PLAY', () => this.go('play'), 'play', { 'data-id': 'play' }),
        h('div', { class: 'tiles' },
          tile('🚗', 'Garage', 'garage'), tile('🛒', 'Shop', 'shop', d.available ? '!' : null), tile('🗺️', 'Stages', 'stages'), tile('⚡', 'Upgrades', 'upgrades'),
          tile('🏆', 'Leaderboard', 'leaderboard'), tile('⚙️', 'Settings', 'settings'), tile('🎖️', 'Awards', 'achievements')),
        CR.Store.persistent ? null : h('p', { class: 'warn' }, 'This browser is blocking storage, so progress will not be kept after closing.')
      )));
    },
    s_play() {
      const cards = Object.entries(CR.MODES).map(([id, m]) => btn(
        [h('strong', null, m.name), h('span', null, m.desc), h('em', null, 'Best ' + fmt(S().best[id]))],
        () => { S().mode = id; CR.Store.save(); this.show('play'); }, 'mode' + (S().mode === id ? ' sel' : ''), { style: `--c:${m.color}`, 'data-id': id, 'aria-pressed': S().mode === id }));
      const st = CR.STAGES.find(s => s.id === S().stage);
      return this.frame('Choose difficulty',
        h('div', { class: 'modes' }, cards),
        h('div', { class: 'card row' }, this.stageCanvas(st.id), h('div', { class: 'grow' }, h('h3', null, st.name), h('p', null, st.tag)), btn('Change stage', () => this.go('stages'), 'small')),
        btn('START DRIVING', () => this.startRun(), 'play', { 'data-id': 'start' }),
        h('p', { class: 'hint' }, 'Steer with ← → or A / D, swipe, or the on-screen arrows. Pause with P or Esc.'));
    },
    startRun() { this.show(''); CR.Game.start(); this.updateHud(); },

    /* ---------- garage ---------- */
    s_garage() {
      const sel = CR.CARS.find(c => c.id === (this.garageSel || S().car));
      const owned = S().cars.includes(sel.id), equipped = S().car === sel.id;
      const action = equipped ? btn('✓ Equipped', () => {}, 'wide', { disabled: true })
        : owned ? btn('Equip', () => { CR.Store.equipCar(sel.id); this.show('garage'); }, 'wide go', { 'data-id': 'equip' })
        : btn(['Buy  ', coin(sel.price)], () => this.purchase(sel.name, sel.price, () => CR.Store.buyCar(sel.id), 'buy', 'garage'), 'wide gold', { 'data-id': 'buycar' });
      return this.frame('Garage',
        h('div', { class: 'card center' },
          this.carCanvas(300, 190, () => sel.id, () => CR.Store.look(sel.id), { turn: true }),
          h('p', { class: 'hint' }, 'Drag to spin'), h('h3', null, sel.name), h('p', null, sel.desc), action,
          owned ? btn('🎨 Customize', () => { CR.Store.equipCar(sel.id); this.go('shop'); }, 'wide ghost') : null),
        h('div', { class: 'grid cars' }, CR.CARS.map(c => {
          const has = S().cars.includes(c.id);
          return btn([this.carCanvas(70, 108, () => c.id, () => CR.Store.look(c.id)), h('strong', null, c.name),
            S().car === c.id ? h('span', { class: 'tag eq' }, 'Equipped') : has ? h('span', { class: 'tag ok' }, 'Owned') : h('span', { class: 'tag' }, '🔒 ', coin(c.price))],
          () => { this.garageSel = c.id; this.show('garage'); $('ui').querySelector('.scroll').scrollTop = 0; }, 'item' + (c.id === sel.id ? ' sel' : ''), { 'data-id': 'car-' + c.id });
        })));
    },

    /* ---------- shop / customization ---------- */
    s_shop() {
      const cat = this.shopCat, items = CR.COSMETICS[cat].items, carId = S().car;
      const look = CR.Store.look(carId);
      const selId = this.shopPreview || look[cat], sel = items.find(i => i.id === selId) || items[0];
      const owned = CR.Store.owns(cat, sel.id), on = look[cat] === sel.id;
      const preview = () => Object.assign(CR.Store.look(carId), { [cat]: sel.id });
      const d = CR.Store.dailyStatus();
      const action = on ? btn('✓ Equipped', () => {}, 'wide', { disabled: true })
        : owned ? btn('Equip', () => { CR.Store.equipItem(carId, cat, sel.id); this.show('shop'); }, 'wide go', { 'data-id': 'equip' })
        : btn(['Buy  ', coin(sel.price)], () => this.purchase(sel.name, sel.price, () => {
            const r = CR.Store.buyItem(cat, sel.id); if (r === 'ok') CR.Store.equipItem(carId, cat, sel.id); return r;
          }, 'buy', 'shop'), 'wide gold', { 'data-id': 'buyitem' });
      return this.frame('Shop',
        h('div', { class: 'card row daily' },
          h('div', { class: 'grow' }, h('h3', null, '🎁 Daily reward'), h('p', null, d.available ? `Day ${d.day} of 7 is ready.` : 'Claimed. Come back tomorrow to keep your streak.')),
          btn(d.available ? ['Claim ', coin(d.amount)] : 'Claimed', () => { const n = CR.Store.claimDaily(); if (n) { CR.Sound.fx('unlock'); this.toast('Daily reward', `+${n} coins`); this.show('shop'); } }, 'small gold', { disabled: !d.available, 'data-id': 'daily' })),
        h('div', { class: 'card center' },
          this.carCanvas(300, 180, () => carId, preview, { turn: true, angle: 0.5 }),
          h('h3', null, CR.CARS.find(c => c.id === carId).name), h('p', null, `${CR.COSMETICS[cat].label}: ${sel.name}${owned ? '' : ' (preview)'}`),
          sel.id === 'custom' && owned ? h('label', { class: 'row mixer' }, h('span', { class: 'grow' }, 'Mix your colour'),
            h('input', { type: 'color', value: look.custom || sel.c, 'data-id': 'mixer', oninput: e => CR.Store.setCustomColor(carId, e.target.value) })) : null,
          action),
        h('div', { class: 'tabs' }, Object.entries(CR.COSMETICS).map(([id, v]) => btn(v.label, () => { this.shopCat = id; this.shopPreview = null; this.show('shop'); }, 'tab' + (id === cat ? ' sel' : ''), { 'data-id': 'tab-' + id }))),
        h('div', { class: 'grid' }, items.map(i => {
          const has = CR.Store.owns(cat, i.id);
          const sw = cat === 'paint' ? h('span', { class: 'swatch', style: `background:${i.grad ? `linear-gradient(135deg,${i.grad.join(',')})` : i.c || CR.CARS.find(c => c.id === carId).color}` })
            : this.carCanvas(56, 86, () => carId, () => Object.assign(CR.Store.look(carId), { [cat]: i.id }));
          return btn([sw, h('strong', null, i.name), look[cat] === i.id ? h('span', { class: 'tag eq' }, 'Equipped') : has ? h('span', { class: 'tag ok' }, 'Owned') : h('span', { class: 'tag' }, coin(i.price))],
            () => { this.shopPreview = i.id; this.show('shop'); }, 'item' + (i.id === sel.id ? ' sel' : ''), { 'data-id': 'item-' + i.id });
        })),
        h('p', { class: 'hint' }, 'Items you buy can be used on every car you own. Each car remembers its own look.'));
    },

    /* ---------- stages ---------- */
    s_stages() {
      return this.frame('Stages', h('div', { class: 'grid stages' }, CR.STAGES.map(st => {
        const owned = S().stages.includes(st.id), sel = S().stage === st.id;
        return h('div', { class: 'card stage' + (sel ? ' sel' : '') }, this.stageCanvas(st.id), h('h3', null, st.name), h('p', null, st.tag),
          sel ? btn('✓ Selected', () => {}, 'wide', { disabled: true })
            : owned ? btn('Select', () => { CR.Store.selectStage(st.id); CR.Game.attract(); CR.Sound.play('menu'); this.show('stages'); }, 'wide go', { 'data-id': 'sel-' + st.id })
            : btn(['🔒 Unlock  ', coin(st.price)], () => this.purchase(st.name, st.price, () => { const r = CR.Store.buyStage(st.id); if (r === 'ok') CR.Game.attract(); return r; }, 'unlock', 'stages'), 'wide gold', { 'data-id': 'unlock-' + st.id }));
      })));
    },

    /* ---------- upgrades ---------- */
    s_upgrades() {
      return this.frame('Upgrades', CR.UPGRADES.map(u => {
        const l = CR.Store.level(u.id), max = u.costs.length, full = l >= max;
        return h('div', { class: 'card upgrade' },
          h('div', { class: 'big' }, u.icon),
          h('div', { class: 'grow' }, h('h3', null, u.name, h('small', null, ` Level ${l}/${max}`)), h('p', null, u.desc),
            h('div', { class: 'pips' }, u.costs.map((_, i) => h('i', { class: i < l ? 'on' : '' }))),
            h('p', { class: 'now' }, 'Now: ' + u.benefit(l)), full ? null : h('p', { class: 'next' }, 'Next: ' + u.benefit(l + 1))),
          full ? btn('MAX', () => {}, 'small', { disabled: true })
            : btn(coin(u.costs[l]), () => this.purchase(`${u.name} level ${l + 1}`, u.costs[l], () => CR.Store.buyUpgrade(u.id), 'upgrade', 'upgrades'), 'small gold', { 'data-id': 'up-' + u.id }));
      }));
    },

    /* ---------- leaderboard / awards ---------- */
    s_leaderboard() {
      const rows = S().board.filter(e => this.boardMode === 'all' || e.mode === this.boardMode).slice(0, 50);
      return this.frame('Leaderboard',
        h('div', { class: 'tabs' }, ['all', ...Object.keys(CR.MODES)].map(m => btn(m.toUpperCase(), () => { this.boardMode = m; this.show('leaderboard'); }, 'tab' + (m === this.boardMode ? ' sel' : ''), { 'data-id': 'lb-' + m }))),
        rows.length ? h('ol', { class: 'board' }, rows.map((e, i) => h('li', null,
          h('b', null, ['🥇', '🥈', '🥉'][i] || i + 1),
          h('span', { class: 'grow' }, h('strong', null, e.name), h('small', null, `${CR.MODES[e.mode].name} · ${(CR.STAGES.find(s => s.id === e.stage) || {}).name || ''} · ${new Date(e.date).toLocaleDateString()}`)),
          h('em', null, fmt(e.score)))))
          : h('div', { class: 'card center' }, h('p', null, 'No saved scores yet. Finish a run and save your name to appear here.')),
        h('p', { class: 'hint' }, 'Scores are stored on this device.'));
    },
    s_achievements() {
      return this.frame('Achievements', CR.ACHIEVEMENTS.map(a => {
        const done = S().achievements.includes(a.id), v = done ? a.goal : Math.min(a.goal, a.stat(S()));
        return h('div', { class: 'card upgrade' + (done ? ' sel' : '') }, h('div', { class: 'big' }, done ? '🏆' : '🔒'),
          h('div', { class: 'grow' }, h('h3', null, a.name), h('p', null, a.desc), h('progress', { max: a.goal, value: v }), h('p', { class: 'now' }, `${fmt(v)} / ${fmt(a.goal)}`)), coin(a.reward));
      }));
    },

    /* ---------- settings ---------- */
    s_settings() {
      const s = S().settings;
      const set = (k, v) => { s[k] = v; CR.Store.save(); CR.Sound.apply(s); };
      const slider = (label, k) => h('label', { class: 'opt' }, h('span', null, label),
        h('input', { type: 'range', min: 0, max: 100, value: Math.round(s[k] * 100), 'data-id': k, oninput: e => set(k, e.target.value / 100), onchange: () => CR.Sound.fx('coin') }));
      const choice = (label, k, opts, after) => h('div', { class: 'opt' }, h('span', null, label), h('div', { class: 'seg' }, opts.map(([v, t]) =>
        btn(t, () => { set(k, v); if (after) after(); this.show('settings'); }, 'tab' + (s[k] === v ? ' sel' : ''), { 'data-id': k + '-' + v }))));
      const fsOk = !!document.documentElement.requestFullscreen;
      return this.frame('Settings',
        h('div', { class: 'card' },
          slider('Music volume', 'music'), slider('Sound effects', 'sfx'),
          choice('Audio', 'muted', [[false, 'On'], [true, 'Muted']]),
          choice('Graphics quality', 'quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], () => dispatchEvent(new Event('resize'))),
          h('div', { class: 'opt' }, h('span', null, 'Fullscreen'), fsOk
            ? btn(document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen', () => {
                (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => this.show('settings')).catch(() => this.toast('Fullscreen', 'The browser refused the request.'));
              }, 'small', { 'data-id': 'fullscreen' })
            : h('small', null, 'Not supported by this browser')),
          choice('Vibration', 'vibration', [[true, 'On'], [false, 'Off']], () => CR.Game.vibrate(40)),
          navigator.vibrate ? null : h('p', { class: 'hint' }, 'This device does not support vibration.'),
          choice('Touch controls', 'controls', [['both', 'Arrows + swipe'], ['tap', 'Tap sides + swipe'], ['swipe', 'Swipe only']])),
        h('div', { class: 'card center' }, h('h3', null, 'Reset progress'), h('p', null, 'Erases coins, cars, stages, upgrades, scores and achievements.'),
          btn('Reset game progress', () => this.confirm('Reset everything?', 'This cannot be undone.', 'Yes, erase', () => { CR.Store.reset(); CR.Game.attract(); this.toast('Progress reset', 'Fresh start.'); this.go('menu'); }), 'small danger', { 'data-id': 'reset' })));
    },

    /* ---------- pause / game over ---------- */
    pause() { if (CR.Game.pause()) this.show('pause'); },
    s_pause() {
      return h('section', { class: 'screen dim' }, h('div', { class: 'scroll' }, h('div', { class: 'panel' },
        h('h2', null, 'Paused'),
        btn('▶ Resume', () => { this.show(''); CR.Game.resume(); }, 'wide go', { 'data-id': 'resume' }),
        btn('↻ Restart', () => this.startRun(), 'wide', { 'data-id': 'restart' }),
        btn(S().settings.muted ? '🔇 Unmute' : '🔊 Mute', () => { this.toggleMute(); this.show('pause'); }, 'wide ghost', { 'data-id': 'mute' }),
        btn('Main menu', () => this.go('menu'), 'wide ghost', { 'data-id': 'quit' }),
        h('p', { class: 'hint' }, 'Coins you picked up are already saved. Leaving now skips the end-of-run bonus.'))));
    },
    toggleMute() { const s = S().settings; s.muted = !s.muted; CR.Store.save(); CR.Sound.apply(s); },
    s_gameover(r) {
      const name = h('input', { type: 'text', maxlength: 14, placeholder: 'Your name', value: S().name, 'aria-label': 'Player name', 'data-id': 'name', enterkeyhint: 'done' });
      const save = btn(r.saved ? '✓ Saved' : 'Save Score', () => doSave(), 'go', { 'data-id': 'save', disabled: r.saved || r.score === 0 });
      const doSave = () => {
        if (r.saved || r.score === 0) return;
        r.saved = true; CR.Store.addScore(name.value, r.score, r.mode, r.stage);
        save.textContent = '✓ Saved'; save.disabled = true; name.disabled = true; this.toast('Score saved', 'See it on the leaderboard.');
      };
      name.addEventListener('keydown', e => { if (e.key === 'Enter') doSave(); });
      const stat = (k, v) => h('div', { class: 'chip' }, h('small', null, k), h('span', { class: 'price' }, v));
      return h('section', { class: 'screen dim' }, r.newBest ? this.confetti() : null, h('div', { class: 'scroll' }, h('div', { class: 'panel' },
        h('h2', { class: 'over' }, 'CRASH!'),
        r.newBest ? h('div', { class: 'newbest' }, '★ NEW PERSONAL BEST ★') : null,
        h('div', { class: 'final' }, fmt(r.score)), h('small', null, `${r.cfg.name} · ${r.passed} obstacles passed`),
        h('div', { class: 'stats' }, stat('BEST', fmt(S().best[r.mode])), stat('COLLECTED', coin(r.coins)), stat('REWARD', coin(r.reward))),
        h('p', { class: 'hint' }, `+${fmt(r.coins + r.reward)} coins this run · wallet ${fmt(S().coins)}`),
        h('div', { class: 'row' }, name, save),
        btn('↻ Restart', () => this.startRun(), 'wide gold', { 'data-id': 'restart' }),
        h('div', { class: 'row' }, btn('Main menu', () => this.go('menu'), 'wide ghost', { 'data-id': 'quit' }), btn('Leaderboard', () => this.go('leaderboard'), 'wide ghost', { 'data-id': 'board' })))));
    },
    confetti() {
      return h('div', { class: 'confetti' }, Array.from({ length: 40 }, (_, i) =>
        h('i', { style: `left:${(i * 37) % 100}%;background:hsl(${(i * 47) % 360},95%,60%);animation-delay:${(i % 10) * 0.12}s` })));
    },

    /* ---------- dialogs ---------- */
    confirm(title, text, yes, onYes) {
      const root = $('modal-root');
      const close = () => (root.textContent = '');
      root.textContent = '';
      root.append(h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'panel' }, h('h3', null, title), h('p', null, text),
        h('div', { class: 'row' }, btn('Cancel', close, 'wide ghost', { 'data-id': 'cancel' }), btn(yes, () => { close(); onYes(); }, 'wide gold', { 'data-id': 'confirm' })))));
    },
    purchase(label, price, action, sound, back) {
      if (S().coins < price) { CR.Sound.fx('error'); this.toast('Not enough coins', `You need ${fmt(price - S().coins)} more.`); return; }
      this.confirm(`Get ${label}?`, `This costs ${fmt(price)} coins. You have ${fmt(S().coins)}.`, 'Confirm', () => {
        const res = action();
        if (res === 'ok') { CR.Sound.fx(sound); this.toast('Unlocked', label); CR.Store.check(); }
        else CR.Sound.fx('error');
        this.show(back);
      });
    },
    toast(title, text) {
      const t = h('div', { class: 'toast' }, h('strong', null, title), h('span', null, text));
      $('toasts').append(t);
      while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
      setTimeout(() => t.remove(), 2800);
    },

    /* ---------- HUD ---------- */
    buildHud() {
      const hud = $('hud'), f = {};
      const steer = (dir, label) => h('button', { type: 'button', class: 'steer ' + (dir < 0 ? 'l' : 'r'), 'aria-label': label, 'data-id': dir < 0 ? 'left' : 'right', onpointerdown: e => { e.preventDefault(); CR.Game.steer(dir); } }, dir < 0 ? '‹' : '›');
      hud.append(
        h('div', { class: 'hudtop' },
          h('div', { class: 'chip' }, h('small', null, 'COINS'), h('span', { class: 'price' }, h('i', { class: 'coin' }), (f.coins = h('span', { 'data-id': 'hud-coins' }, '0')))),
          h('div', { class: 'score' }, (f.score = h('b', { 'data-id': 'hud-score' }, '0')), (f.mult = h('small', null, 'x1'))),
          h('button', { type: 'button', class: 'pausebtn', 'aria-label': 'Pause', 'data-id': 'pause', onclick: () => this.pause() }, '❚❚')),
        h('div', { class: 'hudinfo' }, (f.stage = h('span')), (f.mode = h('span')), (f.car = h('span')), (f.power = h('span', { class: 'power' }))),
        steer(-1, 'Steer left'), h('button', { type: 'button', class: 'jumpbtn', 'aria-label': 'Air jump', 'data-id': 'jump', onclick: () => CR.Game.jump() }, '⬆'), steer(1, 'Steer right'));
      this.hud = f;
    },
    updateHud() {
      const r = CR.Game.run, f = this.hud;
      if (!r || !f) return;
      const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
      set(f.coins, String(r.coins)); set(f.score, String(r.score)); set(f.mult, 'x' + CR.Game.multiplier());
      set(f.stage, CR.STAGES.find(s => s.id === r.stage).name);
      set(f.mode, r.cfg.name); f.mode.style.color = r.cfg.color;
      set(f.car, CR.CARS.find(c => c.id === r.car).name);
      const active = [];
      if (r.boost > 0) active.push(`🚀 BOOST ${Math.ceil(r.boost)}s`);
      if (r.powers.shield > 0) active.push(`🛡️ SHIELD ${Math.ceil(r.powers.shield)}s`); else if (r.shields > 0) active.push('🛡️ SHIELD READY');
      if (r.powers.nitro > 0) active.push(`⚡ NITRO ${Math.ceil(r.powers.nitro)}s`);
      if (r.powers.double > 0) active.push(`2× SCORE ${Math.ceil(r.powers.double)}s`);
      if (r.powers.magnet > 0) active.push(`🧲 MAGNET ${Math.ceil(r.powers.magnet)}s`);
      if (r.jump > 0) active.push('⬆️ AIR JUMP');
      active.push(`F5 JUMP ${r.jumps}/5`);
      set(f.power, active.join(' · '));
      $('hud').dataset.controls = CR.Store.data.settings.controls;
    }
  };
  CR.UI = UI;
})();
