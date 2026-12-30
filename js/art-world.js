/* Stage environments, obstacles, coins and weather. Everything is drawn procedurally. */
(function () {
  const TAU = Math.PI * 2;
  const { rr, poly } = CR.Art;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const circle = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const box = (c, x, y, w, h, col, r = 3) => { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); };
  const tri = (c, pts, col) => { c.fillStyle = col; poly(c, pts); c.fill(); };
  const line = (c, x1, y1, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };

  const THEMES = {
    city:      { ground: ['#566172', '#4b5566'], walk: '#9aa3b1', road: '#343843', line: '#f4f6fa', edge: ['#ffffff', '#d8343f'], sky: '#8ec9ff', scenery: ['building', 'building', 'tree', 'lamp'] },
    halloween: { ground: ['#1b1530', '#150f28'], walk: '#352a4a', road: '#1f1d29', line: '#ff8c1a', edge: ['#ff7a00', '#2a1240'], sky: '#241446', scenery: ['deadtree', 'house', 'jack', 'grave', 'lamp'] },
    summer:    { ground: ['#f0c46e', '#e8b75c'], walk: '#d99a4e', road: '#5a4b45', line: '#fff2c4', edge: ['#fff2c4', '#e8632a'], sky: '#ffd36b', scenery: ['palm', 'dune', 'cactusdeco', 'umbrella', 'dune'] },
    winter:    { ground: ['#eef6ff', '#e2eefb'], walk: '#c9dcf0', road: '#5d6b80', line: '#ffffff', edge: ['#ffffff', '#3f7fd6'], sky: '#bcd8f5', scenery: ['pine', 'pine', 'cabin', 'snowdeco', 'lights'] },
    tropical:  { ground: ['#2fa75a', '#27994f'], walk: '#e6cf8f', road: '#4a4f52', line: '#fdf6c8', edge: ['#ffe45e', '#178a7a'], sky: '#63d8d0', scenery: ['palm', 'bush', 'bush', 'hut', 'pond'] },
    neon:      { ground: ['#0a0820', '#08061a'], walk: '#151033', road: '#110e24', line: '#00f0ff', edge: ['#ff2bd6', '#00f0ff'], sky: '#120a35', scenery: ['tower', 'tower', 'sign', 'beacon'] }
  };

  /* ---------- scenery (origin = centre of the item) ---------- */
  const palm = (c, t, s) => {
    line(c, 0, 24, 4, -6, '#8a5a2b', 6);
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + Math.sin(t * 1.5 + s * 9) * 0.08;
      c.save(); c.translate(4, -8); c.rotate(a);
      c.fillStyle = i % 2 ? '#1f8f45' : '#2bb35a'; c.beginPath(); c.ellipse(15, 0, 17, 5.5, 0.25, 0, TAU); c.fill(); c.restore();
    }
    circle(c, 4, -8, 4.5, '#6b3f1d');
  };
  const pumpkin = (c, r, face) => {
    [-0.55, 0.55, 0].forEach(k => { c.fillStyle = k ? '#e8660c' : '#ff8419'; c.beginPath(); c.ellipse(k * r, 0, r * 0.68, r * 0.9, 0, 0, TAU); c.fill(); });
    box(c, -2, -r - 4, 4, 7, '#3d6b25', 1);
    if (face) {
      tri(c, [-r*.5,-3, -r*.15,-3, -r*.32,-r*.45], '#ffe66b'); tri(c, [r*.5,-3, r*.15,-3, r*.32,-r*.45], '#ffe66b');
      tri(c, [-r*.55,r*.2, -r*.2,r*.35, 0,r*.18, r*.2,r*.35, r*.55,r*.2, 0,r*.65], '#ffe66b');
    }
  };
  const snowman = c => {
    circle(c, 0, 12, 18, '#ffffff'); circle(c, 0, -9, 13, '#f4f9ff');
    circle(c, -4, -12, 1.8, '#1b2233'); circle(c, 4, -12, 1.8, '#1b2233'); tri(c, [0,-9, 13,-6, 0,-5], '#ff8419');
    box(c, -13, 0, 26, 5, '#d8343f'); box(c, -8, -30, 16, 12, '#20232b', 1); box(c, -12, -20, 24, 3, '#20232b', 1);
    [7, 15].forEach(y => circle(c, 0, y, 2, '#20232b'));
  };
  const cactus = c => {
    box(c, -7, -28, 14, 54, '#2e8b57', 7); box(c, -21, -12, 10, 22, '#2e8b57', 5); box(c, -18, 2, 14, 8, '#2e8b57', 4);
    box(c, 11, -20, 10, 22, '#2e8b57', 5); box(c, 4, -6, 14, 8, '#2e8b57', 4);
    line(c, 0, -24, 0, 22, '#6fce8e', 1.5); circle(c, 0, -28, 4, '#ff5d8f');
  };

  const DECOR = {
    building(c, t, s) {
      const cols = ['#c65f4a', '#3f6fa8', '#d9a441', '#6f7f99', '#8d5bb0'], col = cols[(s * 5) | 0];
      box(c, -22, -34, 50, 76, 'rgba(0,0,0,.28)'); box(c, -27, -40, 50, 76, col);
      box(c, -23, -36, 42, 68, 'rgba(0,0,0,.14)');
      for (let y = -32; y < 28; y += 12) for (let x = -19; x < 14; x += 12) box(c, x, y, 7, 7, ((x * 7 + y * 3 + (s * 97 | 0)) % 5) ? '#cfe9ff' : '#ffe58a', 1);
    },
    tree(c, t, s) { circle(c, 4, 6, 20, 'rgba(0,0,0,.22)'); const w = Math.sin(t * 1.4 + s * 8) * 1.5; circle(c, -8 + w, 4, 14, '#2d8a4b'); circle(c, 9 + w, 2, 13, '#35a057'); circle(c, w, -9, 15, '#41b866'); },
    lamp(c, t) {
      const g = c.createRadialGradient(0, -20, 2, 0, -20, 30); g.addColorStop(0, 'rgba(255,230,140,.6)'); g.addColorStop(1, 'rgba(255,230,140,0)');
      c.fillStyle = g; c.fillRect(-30, -50, 60, 60); line(c, 0, 26, 0, -20, '#3a4050', 4); circle(c, 0, -21, 5, '#ffeaa0');
    },
    deadtree(c, t, s) {
      const w = Math.sin(t + s * 7) * 2;
      line(c, 0, 30, 0, -12, '#0b0712', 7); line(c, 0, 4, -18 + w, -14, '#0b0712', 4); line(c, 0, -6, 17 + w, -24, '#0b0712', 4);
      line(c, -10, -7, -16 + w, -28, '#0b0712', 2.5); line(c, 0, -12, -4 + w, -34, '#0b0712', 3);
      if (s > 0.5) { circle(c, 14 + w, -24, 2, '#ffd23f'); circle(c, 20 + w, -24, 2, '#ffd23f'); }
    },
    house(c, t, s) {
      box(c, -24, -8, 48, 38, '#3a2b55'); tri(c, [-30,-8, 0,-36, 30,-8], '#170f26');
      const f = 0.65 + Math.sin(t * 6 + s * 20) * 0.25; c.globalAlpha = f;
      box(c, -16, 0, 10, 10, '#ffb020', 1); box(c, 7, 0, 10, 10, '#ffb020', 1); c.globalAlpha = 1; box(c, -5, 14, 10, 16, '#120b1f', 4);
    },
    jack(c, t, s) { const g = c.createRadialGradient(0, 0, 3, 0, 0, 30); g.addColorStop(0, `rgba(255,140,20,${0.4 + Math.sin(t * 5 + s * 9) * 0.12})`); g.addColorStop(1, 'rgba(255,140,20,0)'); c.fillStyle = g; c.fillRect(-30, -30, 60, 60); pumpkin(c, 13, true); },
    grave(c) { box(c, -12, -18, 24, 34, '#6c6684', 11); line(c, 0, -10, 0, 4, '#3b3654', 3); line(c, -6, -5, 6, -5, '#3b3654', 3); box(c, -17, 14, 34, 7, '#2a2140'); },
    palm,
    dune(c, t, s) { c.fillStyle = '#d9a250'; c.beginPath(); c.ellipse(0, 4, 30, 14, s - 0.5, 0, TAU); c.fill(); c.fillStyle = '#f7d58a'; c.beginPath(); c.ellipse(-3, 0, 24, 9, s - 0.5, 0, TAU); c.fill(); },
    cactusdeco(c) { c.scale(0.8, 0.8); cactus(c); },
    umbrella(c, t, s) { circle(c, 5, 7, 20, 'rgba(0,0,0,.18)'); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff' : (s > 0.5 ? '#ff4d5e' : '#1f9cf0'); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 20, i * TAU / 8, (i + 1) * TAU / 8); c.fill(); } circle(c, 0, 0, 3, '#333'); },
    pine(c, t, s) { box(c, -3, 20, 6, 12, '#6b4327'); [[0, 24, 26], [-12, 19, 24], [-24, 13, 22]].forEach(([y, w, h]) => { tri(c, [-w, y + h - 4, 0, y - 8, w, y + h - 4], '#1f6b4a'); tri(c, [-w * .45, y + 6, 0, y - 8, w * .45, y + 6], '#f2f8ff'); }); },
    cabin(c, t) {
      box(c, -22, -6, 44, 34, '#8b5a37'); tri(c, [-28,-6, 0,-32, 28,-6], '#ffffff'); box(c, -14, 4, 11, 11, '#ffd66b', 1); box(c, 6, 10, 10, 18, '#4f2f1b', 2);
      for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; circle(c, 14 + p * 8, -30 - p * 22, 3 + p * 5, `rgba(255,255,255,${0.8 * (1 - p)})`); }
    },
    snowdeco(c) { c.scale(0.75, 0.75); snowman(c); },
    lights(c, t) { line(c, 0, 24, 0, -20, '#7b8aa0', 3); ['#ff4d5e', '#3ddc84', '#ffd23f', '#4aa8ff'].forEach((col, i) => circle(c, (i % 2 ? 7 : -7), -18 + i * 10, 3.5, ((t * 3 | 0) + i) % 4 ? col : '#fff')); },
    bush(c, t, s) { circle(c, -10, 4, 13, '#157a3c'); circle(c, 10, 6, 12, '#1d8c47'); circle(c, 0, -5, 14, '#23a352'); ['#ff5d8f', '#ffd23f', '#ff8419'].forEach((col, i) => circle(c, Math.cos(i * 2.2 + s * 6) * 12, Math.sin(i * 2.2 + s * 6) * 9, 3.2, col)); },
    hut(c) { box(c, -18, -2, 36, 28, '#b98550'); tri(c, [-28,0, 0,-28, 28,0], '#d9b25a'); line(c, -10, -9, -18, 0, '#9d7a2e', 1.5); line(c, 0, -22, 0, 0, '#9d7a2e', 1.5); line(c, 10, -9, 18, 0, '#9d7a2e', 1.5); box(c, -6, 8, 12, 18, '#5d3a1e', 5); },
    pond(c, t, s) { c.fillStyle = '#e6cf8f'; c.beginPath(); c.ellipse(0, 0, 31, 23, s, 0, TAU); c.fill(); c.fillStyle = '#2fc4d4'; c.beginPath(); c.ellipse(0, 0, 26, 18, s, 0, TAU); c.fill(); const w = Math.sin(t * 2 + s * 9) * 5; line(c, -12 + w, -3, 2 + w, -3, '#c5fbff', 2); line(c, -2 - w, 7, 12 - w, 7, '#c5fbff', 2); },
    tower(c, t, s) {
      const col = s > 0.66 ? '#ff2bd6' : s > 0.33 ? '#00f0ff' : '#9b5cff';
      box(c, -25, -42, 50, 84, '#171136'); c.strokeStyle = col; c.lineWidth = 2; rr(c, -25, -42, 50, 84, 3); c.stroke();
      for (let y = -34; y < 34; y += 10) for (let x = -18; x < 16; x += 11) if (((x * 5 + y + (s * 131 | 0)) % 4) === 0) box(c, x, y, 6, 4, col, 1); else box(c, x, y, 6, 4, '#2a2158', 1);
    },
    sign(c, t, s) {
      const col = s > 0.5 ? '#ff2bd6' : '#3dffb0'; line(c, 0, 30, 0, 0, '#2a2158', 4);
      c.globalAlpha = 0.25; box(c, -27, -28, 54, 34, col, 9); c.globalAlpha = (t * 2 + s * 10) % 5 < 0.15 ? 0.3 : 1;
      box(c, -22, -23, 44, 24, '#0a0820'); c.strokeStyle = col; c.lineWidth = 2.5; rr(c, -22, -23, 44, 24, 4); c.stroke();
      c.fillStyle = col; c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(s > 0.5 ? 'RUSH' : 'TURBO', 0, -7); c.globalAlpha = 1;
    },
    beacon(c, t, s) { line(c, 0, 28, 0, -16, '#3a2f78', 5); const p = (t + s * 3) % 1; c.strokeStyle = `rgba(0,240,255,${1 - p})`; c.lineWidth = 2; c.beginPath(); c.arc(0, -18, 4 + p * 18, 0, TAU); c.stroke(); circle(c, 0, -18, 5, '#00f0ff'); }
  };

  /* ---------- obstacles: ~64 wide, length = LEN[type] ---------- */
  const LEN = { barrier: 34, pole: 46, traffic: 90, truck: 112, cones: 44, pumpkin: 52, tombstone: 46, cauldron: 50, ghost: 58, coffin: 84,
    cactus: 56, rock: 50, tumbleweed: 50, snowman: 60, ice: 54, snowpile: 46, gift: 52, log: 40, coconuts: 50, totem: 66, crate: 52,
    laser: 30, pylon: 52, drone: 50, hovercar: 88, cube: 52 };

  const OB = {
    barrier(c, t) {
      box(c, -28, 6, 8, 12, '#444a58', 1); box(c, 20, 6, 8, 12, '#444a58', 1); box(c, -32, -12, 64, 22, '#fff', 4);
      c.save(); rr(c, -32, -12, 64, 22, 4); c.clip();
      for (let x = -40; x < 40; x += 18) tri(c, [x,10, x+10,-12, x+19,-12, x+9,10], '#ff3b30'); c.restore();
      [-24, 24].forEach(x => circle(c, x, -14, 5, (t * 4 | 0) % 2 ? '#ffd23f' : '#8a6b10'));
    },
    pole(c) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(5, 17, 24, 9, 0, 0, TAU); c.fill(); box(c, -20, 9, 40, 14, '#5b6272', 5); box(c, -10, -23, 20, 36, '#c9d0dc', 6); [-18, -4].forEach(y => box(c, -10, y, 20, 8, '#ff3b30', 1)); circle(c, 0, -23, 10, '#e8edf5'); circle(c, 0, -23, 5, '#ff3b30'); },
    cones(c) { [[-18, 4], [16, 8], [0, -8]].forEach(([x, y]) => { box(c, x - 13, y + 8, 26, 7, '#c9540a', 2); tri(c, [x - 9, y + 9, x - 2, y - 16, x + 2, y - 16, x + 9, y + 9], '#ff7a14'); box(c, x - 5, y - 5, 10, 6, '#fff', 1); }); },
    traffic(c, t, s) { CR.Art.drawCar(c, s > 0.5 ? 'starter' : 'classic', { paint: ['white', 'green', 'purple', 'yellow'][(s * 4) | 0], stripes: 'none', skin: 'none', wheels: 'standard', spoiler: 'none', glow: 'none' }, 0); },
    truck(c, t, s) {
      box(c, -26, -52, 58, 112, 'rgba(0,0,0,.28)', 6); box(c, -24, -56, 48, 26, s > 0.5 ? '#1f6fff' : '#d8343f', 8); box(c, -19, -50, 38, 9, '#bfe4ff', 3);
      box(c, -29, -28, 58, 84, '#dfe4ee', 5); for (let y = -16; y < 50; y += 14) line(c, -26, y, 26, y, '#b6bfce', 2);
      box(c, -25, 52, 10, 4, '#ff2b3d', 1); box(c, 15, 52, 10, 4, '#ff2b3d', 1);
    },
    pumpkin(c, t, s) { pumpkin(c, 25, true); },
    tombstone(c) { box(c, -30, 12, 60, 11, '#2a2140'); box(c, -22, -23, 44, 40, '#8b86a6', 18); c.fillStyle = '#322c4d'; c.font = 'bold 14px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('R.I.P', 0, 2); line(c, 10, -20, 4, -8, '#4b4570', 2); },
    cauldron(c, t) { circle(c, 0, 3, 24, '#17141f'); box(c, -26, -16, 52, 9, '#37314b'); c.fillStyle = '#62ff6e'; c.beginPath(); c.ellipse(0, -13, 20, 7, 0, 0, TAU); c.fill(); for (let i = 0; i < 4; i++) { const p = (t + i / 4) % 1; circle(c, -12 + i * 8, -14 - p * 14, 2 + (1 - p) * 3, `rgba(120,255,130,${1 - p})`); } },
    ghost(c, t, s) { const b = Math.sin(t * 4 + s * 9) * 3; c.fillStyle = 'rgba(232,240,255,.93)'; c.beginPath(); c.moveTo(-24, 24 + b); c.lineTo(-24, -5 + b); c.arc(0, -5 + b, 24, Math.PI, 0); c.lineTo(24, 24 + b); [16, 8, 0, -8, -16, -24].forEach((x, i) => c.lineTo(x, (i % 2 ? 24 : 16) + b)); c.fill(); circle(c, -8, -7 + b, 4, '#1b1430'); circle(c, 8, -7 + b, 4, '#1b1430'); circle(c, 0, 5 + b, 5, '#1b1430'); },
    coffin(c) { tri(c, [-14,-42, 14,-42, 26,-20, 17,42, -17,42, -26,-20], '#5b3320'); tri(c, [-10,-36, 10,-36, 20,-19, 12,36, -12,36, -20,-19], '#7a472b'); line(c, 0, -22, 0, 8, '#e0b64a', 4); line(c, -9, -13, 9, -13, '#e0b64a', 4); },
    cactus,
    rock(c) { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(5, 15, 30, 12, 0, 0, TAU); c.fill(); tri(c, [-30,14, -23,-12, -4,-24, 19,-17, 30,8, 17,23, -13,24], '#a5683f'); tri(c, [-23,-12, -4,-24, 4,-4, -14,4], '#c98a58'); tri(c, [4,-4, 19,-17, 30,8], '#8a5230'); },
    tumbleweed(c, t) { c.save(); c.rotate(t * 2); c.strokeStyle = '#8b5e25'; c.lineWidth = 2.5; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(0, 0, 25, 10 + i * 2, i * 0.9, 0, TAU); c.stroke(); } c.restore(); },
    snowman,
    ice(c, t) { tri(c, [-30,-8, -16,-27, 22,-24, 30,-2, 22,24, -22,26], '#8fd4ff'); tri(c, [-16,-27, 22,-24, 12,-4, -20,-2], '#d5f3ff'); line(c, -10, 4, 6, 18, '#fff', 3); if ((t * 2 | 0) % 2) circle(c, 12, -15, 3, '#fff'); },
    snowpile(c) { circle(c, -16, 5, 17, '#dcebfb'); circle(c, 16, 6, 16, '#d0e3f8'); circle(c, 0, -3, 22, '#f8fbff'); line(c, -10, -12, 4, -16, '#c2d8f0', 3); },
    gift(c) { box(c, -28, -20, 56, 46, '#d8343f', 5); box(c, -6, -20, 12, 46, '#ffd23f', 0); box(c, -28, -3, 56, 11, '#ffd23f', 0); circle(c, -9, -23, 8, '#ffd23f'); circle(c, 9, -23, 8, '#ffd23f'); circle(c, 0, -20, 5, '#e0a800'); },
    log(c) { box(c, -32, -16, 64, 32, '#8a5a2b', 14); c.fillStyle = '#d8a86a'; c.beginPath(); c.ellipse(24, 0, 10, 15, 0, 0, TAU); c.fill(); c.strokeStyle = '#8a5a2b'; c.lineWidth = 1.5; [3, 7].forEach(r => { c.beginPath(); c.ellipse(24, 0, r * .7, r, 0, 0, TAU); c.stroke(); }); line(c, -22, -6, 6, -6, '#6b421d', 2); line(c, -16, 6, 10, 6, '#6b421d', 2); },
    coconuts(c) { [[-17, 8], [1, 10], [18, 7], [-8, -7], [10, -8], [1, -20]].forEach(([x, y]) => { circle(c, x, y, 12, '#6b421d'); circle(c, x - 3, y - 3, 4, '#9b6b3a'); }); },
    totem(c) { [[-32, '#d8343f'], [-10, '#1f9c8a'], [12, '#e8a020']].forEach(([y, col]) => { box(c, -23, y, 46, 21, col, 5); circle(c, -9, y + 8, 4, '#fff'); circle(c, 9, y + 8, 4, '#fff'); circle(c, -9, y + 8, 2, '#111'); circle(c, 9, y + 8, 2, '#111'); box(c, -10, y + 14, 20, 4, '#3b2410', 1); }); },
    crate(c) { box(c, -28, -26, 56, 52, '#b9803f', 3); c.strokeStyle = '#6b421d'; c.lineWidth = 5; rr(c, -25, -23, 50, 46, 2); c.stroke(); line(c, -23, -21, 23, 21, '#6b421d', 5); line(c, 23, -21, -23, 21, '#6b421d', 5); },
    laser(c, t) { [-30, 30].forEach(x => { box(c, x - 6, -15, 12, 30, '#2a2158', 4); circle(c, x, -8, 4, '#ff2b5e'); }); const w = 5 + Math.sin(t * 30) * 2; line(c, -24, 0, 24, 0, 'rgba(255,43,94,.4)', w * 2.6); line(c, -24, 0, 24, 0, '#ff2b5e', w); line(c, -24, 0, 24, 0, '#fff', 1.5); },
    pylon(c, t) { tri(c, [-26,24, -10,-24, 10,-24, 26,24], '#211a4a'); [-10, 2, 14].forEach((y, i) => line(c, -14 - i * 3.5, y, 14 + i * 3.5, y, (t * 6 | 0) % 3 === i ? '#fff' : '#ff2bd6', 3)); circle(c, 0, -24, 7, '#00f0ff'); },
    drone(c, t, s) { const b = Math.sin(t * 6 + s * 9) * 3; line(c, -22, -16 + b, 22, 16 + b, '#8b93ad', 5); line(c, 22, -16 + b, -22, 16 + b, '#8b93ad', 5); [[-22,-16],[22,-16],[-22,16],[22,16]].forEach(([x, y]) => { c.fillStyle = 'rgba(0,240,255,.45)'; c.beginPath(); c.ellipse(x, y + b, 11, 11 * Math.abs(Math.sin(t * 25)) + 2, 0, 0, TAU); c.fill(); }); circle(c, 0, b, 13, '#2a2158'); circle(c, 0, b, 5, '#ff2b5e'); },
    hovercar(c, t) { c.globalAlpha = 0.35; circle(c, 0, 0, 34, '#00f0ff'); c.globalAlpha = 1; CR.Art.drawCar(c, 'electric', { paint: 'galaxy', stripes: 'none', skin: 'none', wheels: 'neon', spoiler: 'none', glow: 'magenta' }, t); },
    cube(c, t) { c.save(); c.rotate(Math.sin(t * 3) * 0.12); box(c, -26, -26, 52, 52, '#1a1245', 6); c.strokeStyle = '#00f0ff'; c.lineWidth = 3; rr(c, -26, -26, 52, 52, 6); c.stroke(); c.strokeStyle = '#ff2bd6'; rr(c, -13, -13, 26, 26, 4); c.stroke(); circle(c, 0, 0, 5, '#fff'); c.restore(); }
  };

  /* ---------- world state ---------- */
  const World = {
    stage: 'city', view: { w: 420, h: 760 }, dist: 0, t: 0, quality: 'high', decor: [], weather: [],
    reset(view, stage, quality) {
      this.view = view; this.stage = stage; this.quality = quality; this.dist = 0;
      this.decor = []; this.weather = [];
      const side = view.w / 2 - CR.ROAD_W / 2 - 14;
      if (side > 12) {
        const cols = Math.max(1, Math.round(side / 78)), colW = side / cols, step = quality === 'low' ? 150 : 108;
        const count = Math.ceil((view.h + 200) / step), span = count * step;
        for (const dir of [0, 1]) for (let col = 0; col < cols; col++) for (let i = 0; i < count; i++) {
          const d = { x0: colW * col + colW / 2, dir, y: i * step - 100 + (col % 2) * step / 2, span, scale: Math.min(1, Math.max(0.6, colW / 62)) };
          this.dress(d); this.decor.push(d);
        }
        this.decor.sort((a, b) => a.y - b.y);
      }
      const kind = CR.STAGES.find(s => s.id === stage).weather;
      if (kind) {
        const n = { low: 20, medium: 55, high: 100 }[quality];
        for (let i = 0; i < n; i++) this.weather.push({ x: rnd(0, view.w), y: rnd(0, view.h), s: Math.random(), kind });
      }
    },
    dress(d) {
      const list = THEMES[this.stage].scenery;
      d.type = list[(Math.random() * list.length) | 0]; d.seed = Math.random(); d.jx = rnd(-5, 5);
    },
    update(dt, speed) {
      this.t += dt; this.dist += speed * dt;
      for (const d of this.decor) {
        d.y += speed * dt;
        if (d.y > this.view.h + 90) { d.y -= d.span; this.dress(d); }
      }
      for (const p of this.weather) {
        const k = p.kind;
        const vy = k === 'snow' ? 40 + p.s * 70 : k === 'rain' ? 700 : k === 'dust' ? 25 : 55 + p.s * 40;
        const vx = k === 'dust' ? 80 + p.s * 90 : k === 'rain' ? -90 : Math.sin(this.t * 1.6 + p.s * 12) * 35;
        p.x += vx * dt; p.y += (vy + speed * 0.25) * dt;
        if (p.y > this.view.h + 10) { p.y = -10; p.x = rnd(0, this.view.w); }
        if (p.x > this.view.w + 10) p.x = -10; if (p.x < -10) p.x = this.view.w + 10;
      }
    },
    drawGround(c) {
      const th = THEMES[this.stage], { w, h } = this.view, cx = w / 2, hw = CR.ROAD_W / 2, off = this.dist;
      c.fillStyle = th.ground[0]; c.fillRect(0, 0, w, h);
      c.fillStyle = th.ground[1];
      for (let y = (off % 160) - 160; y < h; y += 160) c.fillRect(0, y, w, 80);
      if (this.stage === 'neon') {
        for (let y = (off % 40) - 40; y < h; y += 40) line(c, 0, y, w, y, 'rgba(155,92,255,.22)', 1);
        for (let x = cx % 40; x < w; x += 40) line(c, x, 0, x, h, 'rgba(155,92,255,.22)', 1);
      }
      c.fillStyle = th.walk; c.fillRect(cx - hw - 14, 0, CR.ROAD_W + 28, h);
      c.fillStyle = th.road; c.fillRect(cx - hw, 0, CR.ROAD_W, h);
      const g = c.createLinearGradient(cx - hw, 0, cx + hw, 0);
      g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
      c.fillStyle = g; c.fillRect(cx - hw, 0, CR.ROAD_W, h);
      /* surface texture unique to the stage */
      const speck = { city: 'rgba(255,255,255,.07)', halloween: 'rgba(255,140,20,.10)', summer: 'rgba(255,215,140,.16)', winter: 'rgba(255,255,255,.30)', tropical: 'rgba(120,255,160,.10)', neon: 'rgba(0,240,255,.14)' }[this.stage];
      c.fillStyle = speck;
      if (this.quality !== 'low') for (let i = 0; i < 70; i++) {
        const y = ((i * 137 + off) % (h + 40)) - 20, x = cx - hw + 6 + ((i * 89) % (CR.ROAD_W - 14));
        c.fillRect(x, y, this.stage === 'winter' ? 5 : 2, this.stage === 'neon' ? 14 : 3);
      }
      for (let y = (off % 36) - 36; y < h; y += 36) {
        [-1, 1].forEach(s => {
          const x = s < 0 ? cx - hw - 7 : cx + hw + 1;
          c.fillStyle = th.edge[0]; c.fillRect(x, y, 6, 18); c.fillStyle = th.edge[1]; c.fillRect(x, y + 18, 6, 18);
        });
      }
      for (const lx of [cx - CR.LANE_W / 2, cx + CR.LANE_W / 2]) {
        for (let y = (off % 64) - 64; y < h; y += 64) {
          if (this.stage === 'neon') box(c, lx - 5, y - 2, 10, 38, 'rgba(0,240,255,.22)', 5);
          box(c, lx - 2, y, 4, 34, th.line, 2);
        }
      }
      if (this.stage === 'neon') [-1, 1].forEach(s => { line(c, cx + s * (hw - 3), 0, cx + s * (hw - 3), h, 'rgba(255,43,214,.3)', 8); line(c, cx + s * (hw - 3), 0, cx + s * (hw - 3), h, '#ff2bd6', 2); });
    },
    drawDecor(c) {
      const { w } = this.view, inner = CR.ROAD_W / 2 + 16;
      for (const d of this.decor) {
        const x = d.dir ? w / 2 + inner + d.x0 + d.jx : w / 2 - inner - d.x0 + d.jx;
        c.save(); c.translate(x, d.y); c.scale(d.scale, d.scale); DECOR[d.type](c, this.t, d.seed); c.restore();
      }
    },
    drawAtmosphere(c) {
      const { w, h } = this.view, t = this.t;
      for (const p of this.weather) {
        if (p.kind === 'snow') circle(c, p.x, p.y, 1.2 + p.s * 2.4, 'rgba(255,255,255,.9)');
        else if (p.kind === 'rain') line(c, p.x, p.y, p.x - 3, p.y + 16, 'rgba(120,200,255,.35)', 1.2);
        else if (p.kind === 'dust') circle(c, p.x, p.y, 1 + p.s * 1.6, 'rgba(255,230,180,.55)');
        else { c.save(); c.translate(p.x, p.y); c.rotate(t * 2 + p.s * 9); c.fillStyle = p.kind === 'leaves' ? (p.s > 0.5 ? '#ff7a00' : '#8a3ffc') : (p.s > 0.5 ? '#ff7aa8' : '#ffe45e'); c.beginPath(); c.ellipse(0, 0, 4.5, 2.2, 0, 0, TAU); c.fill(); c.restore(); }
      }
      const glow = (x, y, r, a, b) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
      if (this.stage === 'halloween') {
        c.fillStyle = 'rgba(28,8,56,.18)'; c.fillRect(0, 0, w, h);
        glow(w - 60, 120, 90, 'rgba(255,244,200,.35)', 'rgba(255,244,200,0)');
        circle(c, w - 60, 120, 27, '#fdf3c4'); circle(c, w - 70, 112, 6, '#e6d99e'); circle(c, w - 52, 130, 4, '#e6d99e');
        for (let i = 0; i < 5; i++) glow(((i * 171 + t * 18) % (w + 300)) - 150, ((i * 233 + t * 30) % (h + 300)) - 150, 130, 'rgba(190,180,220,.16)', 'rgba(190,180,220,0)');
      } else if (this.stage === 'summer') {
        glow(w - 40, 90, 240, 'rgba(255,245,180,.45)', 'rgba(255,180,60,0)'); circle(c, w - 40, 90, 22, '#fff4a8');
        c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.07)';
        for (let i = 0; i < 7; i++) { const y = h - ((t * 45 + i * h / 7) % h); c.beginPath(); for (let x = 0; x <= w; x += 20) c.lineTo(x, y + Math.sin(x / 26 + t * 5 + i) * 4); c.stroke(); }
      } else if (this.stage === 'winter') {
        glow(0, 0, 220, 'rgba(210,235,255,.5)', 'rgba(210,235,255,0)'); glow(w, h, 220, 'rgba(210,235,255,.5)', 'rgba(210,235,255,0)');
      } else if (this.stage === 'tropical') {
        glow(30, 60, 260, 'rgba(255,250,190,.28)', 'rgba(255,250,190,0)');
      } else if (this.stage === 'neon') {
        const g = c.createLinearGradient(0, 0, 0, h * 0.35); g.addColorStop(0, 'rgba(120,40,220,.35)'); g.addColorStop(1, 'rgba(120,40,220,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h * 0.35);
      }
    },
    drawObstacle(c, type, x, y, seed) { c.save(); c.translate(x, y); OB[type](c, this.t, seed); c.restore(); },
    drawCoin(c, x, y, phase, scale = 1) {
      const squash = Math.abs(Math.cos(this.t * 5 + phase)) * 0.85 + 0.15;
      c.save(); c.translate(x, y); c.scale(scale, scale);
      circle(c, 0, 0, 16, 'rgba(255,215,60,.22)'); c.scale(squash, 1);
      circle(c, 0, 0, 12, '#c98a00'); circle(c, 0, 0, 10, '#ffd23f'); circle(c, 0, 0, 6.5, '#ffe680'); box(c, -1.8, -5.5, 3.6, 11, '#c98a00', 1.5);
      c.restore();
    }
  };

  CR.World = World; CR.OBSTACLE_LEN = LEN; CR.THEMES = THEMES;
})();
