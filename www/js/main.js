/* Bootstrap: canvas sizing, input and the requestAnimationFrame loop. */
(function () {
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const G = CR.Game, UI = CR.UI;
  let scale = 1, dpr = 1;

  function resize() {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    const q = CR.Store.data.settings.quality;
    dpr = Math.min(window.devicePixelRatio || 1, { low: 1, medium: 1.5, high: 2 }[q]);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    scale = Math.min(w / 360, h / 700);       // 360 units always fits the road; 700 units of look-ahead
    G.resize({ w: w / scale, h: h / scale });
    render();
  }
  function render() {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    G.render(ctx);
  }

  CR.Store.load();
  CR.Sound.apply(CR.Store.data.settings);
  UI.init();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();
  G.attract();
  UI.show('menu');

  const unlock = () => CR.Sound.unlock();
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, unlock, { capture: true }));

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'F5' && (G.state === 'playing' || G.state === 'countdown')) { e.preventDefault(); G.jump(); return; }
    const modal = document.getElementById('modal-root');
    const k = e.key.toLowerCase(), live = G.state === 'playing' || G.state === 'countdown';
    if (modal.firstChild) { if (k === 'escape') modal.textContent = ''; return; }
    if (live && (k === 'arrowleft' || k === 'a')) { e.preventDefault(); if (!e.repeat) G.steer(-1); }
    else if (live && (k === 'arrowright' || k === 'd')) { e.preventDefault(); if (!e.repeat) G.steer(1); }
    else if (k === 'escape' || k === 'p') {
      if (live) UI.pause();
      else if (G.state === 'paused') { UI.show(''); G.resume(); }
      else if (k === 'escape' && UI.screen && UI.screen !== 'menu' && UI.screen !== 'gameover') UI.go('menu');
    } else if (k === 'r' && UI.screen === 'gameover') UI.startRun();
    else if (k === 'm') UI.toggleMute();
  });

  /* swipe and tap steering */
  let touch = null;
  const playing = () => G.state === 'playing' || G.state === 'countdown';
  window.addEventListener('pointerdown', e => {
    if (!playing() || e.target.closest('button')) return;
    touch = { x: e.clientX, id: e.pointerId, swiped: false, dir: 0 };
  });
  window.addEventListener('pointermove', e => {
    if (!touch || e.pointerId !== touch.id) return;
    const dx = e.clientX - touch.x;
    /* one lane per swipe; reversing direction without lifting also counts */
    if (Math.abs(dx) > 28 && Math.sign(dx) !== touch.dir) { touch.dir = Math.sign(dx); G.steer(touch.dir); touch.x = e.clientX; touch.swiped = true; }
    else if (Math.sign(dx) === touch.dir) touch.x = e.clientX;
  });
  window.addEventListener('pointerup', e => {
    if (!touch || e.pointerId !== touch.id) return;
    if (!touch.swiped && CR.Store.data.settings.controls === 'tap') G.steer(e.clientX < window.innerWidth / 2 ? -1 : 1);
    touch = null;
  });
  window.addEventListener('pointercancel', () => (touch = null));
  document.addEventListener('visibilitychange', () => { if (document.hidden) UI.pause(); });
  window.addEventListener('blur', () => UI.pause());

  let prev = null, t = 0;
  function frame(now) {
    const dt = prev === null ? 0 : Math.min(0.05, (now - prev) / 1000);
    prev = now; t += dt;
    G.update(dt);
    render();
    UI.animate(t, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
