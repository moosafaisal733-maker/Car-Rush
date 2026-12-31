/* Original top-down vector cars. Drawn centred at (0,0), nose pointing up, about 46 x 90. */
(function () {
  const TAU = Math.PI * 2;
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function poly(c, pts) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
  }
  /* symmetric smooth outline from right-side points [x,y] ordered nose -> tail */
  function sym(c, pts) {
    const all = pts.concat(pts.slice().reverse().map(p => [-p[0], p[1]]));
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let m = mid(all[all.length - 1], all[0]);
    c.beginPath(); c.moveTo(m[0], m[1]);
    all.forEach((p, i) => { m = mid(p, all[(i + 1) % all.length]); c.quadraticCurveTo(p[0], p[1], m[0], m[1]); });
    c.closePath();
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  const BODY = {
    starter:  [[8,-45],[18,-42],[22,-30],[21,-8],[20,12],[23,28],[21,43],[10,45]],
    muscle:   [[16,-46],[23,-43],[23,-24],[21,-4],[22,14],[25,26],[24,44],[18,47]],
    classic:  [[7,-46],[14,-42],[23,-31],[19,-10],[18,10],[24,28],[19,42],[8,47]],
    racing:   [[3,-47],[7,-40],[7,-18],[15,-2],[16,20],[11,34],[10,42],[5,44]],
    police:   [[13,-45],[21,-42],[23,-28],[22,0],[22,18],[23,32],[21,44],[13,46]],
    super:    [[5,-48],[16,-42],[23,-26],[18,-4],[19,10],[26,24],[25,43],[14,46]],
    electric: [[11,-46],[20,-38],[22,-20],[22,0],[22,20],[21,36],[18,44],[8,47]],
    hyper:    [[3,-49],[10,-42],[24,-30],[16,-6],[17,12],[26,26],[22,46],[9,42]]
  };
  /* [wheel x, front y, rear y, width, height] */
  const WHEELS = {
    starter: [20,-27,27,8,17], muscle: [22,-28,28,10,19], classic: [21,-28,28,7,18], racing: [21,-26,28,11,19],
    police: [21,-28,28,8,18], super: [22,-28,28,9,19], electric: [21,-28,28,7,18], hyper: [23,-28,29,10,20]
  };

  function paintStyle(c, look, car) {
    const item = CR.COSMETICS.paint.items.find(i => i.id === look.paint) || {};
    const mixed = look.paint === 'custom' && /^#[0-9a-f]{6}$/i.test(look.custom) ? look.custom : null;
    const base = mixed || item.c || car.color;
    if (item.grad) {
      const g = c.createLinearGradient(-24, -45, 24, 45);
      item.grad.forEach((col, i) => g.addColorStop(i / (item.grad.length - 1), col));
      return { fill: g, base };
    }
    const g = c.createLinearGradient(-24, 0, 24, 0);
    g.addColorStop(0, shade(base, -0.35)); g.addColorStop(0.35, shade(base, 0.18));
    g.addColorStop(0.6, base); g.addColorStop(1, shade(base, -0.4));
    return { fill: g, base };
  }

  function wheels(c, id, look, t) {
    const [x, fy, ry, w, h] = WHEELS[id];
    [[-x, fy], [x, fy], [-x, ry], [x, ry]].forEach(([wx, wy]) => {
      c.fillStyle = '#101218'; rr(c, wx - w / 2, wy - h / 2, w, h, 3); c.fill();
      c.strokeStyle = '#333846'; c.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        const yy = wy - h / 2 + ((k * h / 4 + t * 60) % h);
        c.beginPath(); c.moveTo(wx - w / 2, yy); c.lineTo(wx + w / 2, yy); c.stroke();
      }
      const out = wx < 0 ? wx - w / 2 : wx + w / 2 - 3;
      if (look.wheels === 'chrome' || look.wheels === 'gold') {
        c.fillStyle = look.wheels === 'gold' ? '#ffcf3d' : '#e8eef7';
        rr(c, out - 0.5, wy - h / 4, 4, h / 2, 2); c.fill();
      } else if (look.wheels === 'neon') {
        c.strokeStyle = `hsl(${(t * 90) % 360},100%,62%)`; c.lineWidth = 2;
        rr(c, wx - w / 2 - 1, wy - h / 2 - 1, w + 2, h + 2, 4); c.stroke();
      }
    });
  }

  function glass(c, pts) {
    const g = c.createLinearGradient(-15, -15, 15, 20);
    g.addColorStop(0, '#cdefff'); g.addColorStop(0.45, '#31536f'); g.addColorStop(1, '#101c2c');
    c.fillStyle = g; poly(c, pts); c.fill();
  }

  function skins(c, look, accent) {
    if (look.skin === 'checker') {
      for (let y = 18; y < 50; y += 7) for (let x = -28; x < 28; x += 7) {
        c.fillStyle = ((x + y) / 7) % 2 ? 'rgba(255,255,255,.85)' : 'rgba(10,10,14,.85)'; c.fillRect(x, y, 7, 7);
      }
    } else if (look.skin === 'flames') {
      [['#ff3d00', 1], ['#ffb300', 0.68], ['#fff176', 0.38]].forEach(([col, k]) => {
        c.fillStyle = col;
        poly(c, [-24,-48, 24,-48, 20,-48+42*k, 13,-40+8*k, 9,-48+52*k, 3,-38+10*k, 0,-48+62*k, -5,-38+10*k, -10,-48+48*k, -15,-40+8*k, -20,-48+40*k]); c.fill();
      });
    } else if (look.skin === 'carbon') {
      c.fillStyle = '#191b21'; poly(c, [-14,-46, 14,-46, 11,-14, -11,-14]); c.fill();
      c.fillStyle = '#343844';
      for (let y = -44; y < -15; y += 4) for (let x = -12 + (y & 4 ? 2 : 0); x < 11; x += 4) c.fillRect(x, y, 2, 2);
    } else if (look.skin === 'bolt') {
      c.fillStyle = '#ffee32'; c.strokeStyle = '#111'; c.lineWidth = 1;
      [-1, 1].forEach(s => { poly(c, [s*22,-34, s*9,-6, s*16,-6, s*8,30, s*24,-12, s*17,-12, s*25,-34]); c.fill(); c.stroke(); });
    } else if (look.skin === 'camo') {
      ['#3b4d2a', '#7a8a4a', '#2a2f1c'].forEach((col, k) => {
        c.fillStyle = col;
        for (let i = 0; i < 9; i++) {
          c.beginPath(); c.ellipse(((i * 17 + k * 11) % 50) - 25, ((i * 29 + k * 37) % 96) - 48, 6 + (i % 3) * 2, 4 + (k % 2) * 3, i, 0, TAU); c.fill();
        }
      });
    }
  }

  function draw(c, carId, look, t = 0, quality = 'high') {
    const car = CR.CARS.find(x => x.id === carId) || CR.CARS[0];
    c.save();
    if (look.glow !== 'none') {
      const item = CR.COSMETICS.glow.items.find(i => i.id === look.glow);
      const col = look.glow === 'rainbow' ? `hsl(${(t * 120) % 360},100%,60%)` : item.c;
      c.save(); c.scale(0.68, 1);
      const g = c.createRadialGradient(0, 0, 18, 0, 0, 64);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.65 + Math.sin(t * 5) * 0.15; c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, 64, 0, TAU); c.fill(); c.restore();
    }
    c.fillStyle = 'rgba(0,0,0,.33)'; c.save(); c.translate(5, 6); sym(c, BODY[car.id]); c.fill(); c.restore();
    if (car.id === 'racing') {   // suspension arms and front wing sit under the body
      c.strokeStyle = '#444a58'; c.lineWidth = 2.5;
      [-26, 28].forEach(y => { c.beginPath(); c.moveTo(-20, y); c.lineTo(20, y); c.stroke(); });
    }
    wheels(c, car.id, look, t);

    const p = paintStyle(c, look, car);
    c.fillStyle = p.fill; sym(c, BODY[car.id]); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.3; c.stroke();
    /* Premium clear-coat highlights and sculpted reflections add depth to the original vector body. */
    c.save(); sym(c, BODY[car.id]); c.clip();
    const gloss = c.createLinearGradient(-22,-42,18,38);
    gloss.addColorStop(0,'rgba(255,255,255,.34)'); gloss.addColorStop(.22,'rgba(255,255,255,.12)'); gloss.addColorStop(.5,'rgba(255,255,255,0)'); gloss.addColorStop(1,'rgba(0,0,0,.16)');
    c.fillStyle=gloss; c.fillRect(-26,-50,52,100);
    c.strokeStyle='rgba(255,255,255,.28)'; c.lineWidth=1.4; c.beginPath(); c.moveTo(-14,-31); c.quadraticCurveTo(-9,-39,-3,-42); c.stroke();
    c.restore();

    c.save(); sym(c, BODY[car.id]); c.clip();
    if (car.id === 'police') { c.fillStyle = '#f2f5fa'; c.fillRect(-26, -9, 52, 29); }
    skins(c, look, p.base);
    const stripeCol = /white|chrome|factory/.test(look.paint) && /electric|super/.test(car.id) ? '#1b2233' : look.paint === 'white' ? '#d9232f' : '#ffffff';
    c.fillStyle = stripeCol;
    if (look.stripes === 'single') c.fillRect(-5, -50, 10, 100);
    if (look.stripes === 'twin') { c.fillRect(-8, -50, 5, 100); c.fillRect(3, -50, 5, 100); }
    if (look.stripes === 'side') { c.fillRect(-18, -50, 3, 100); c.fillRect(15, -50, 3, 100); }
    c.restore();

    c.lineWidth = 1.2; c.strokeStyle = 'rgba(0,0,0,.4)';
    switch (car.id) {
      case 'muscle':
        c.fillStyle = '#15171d'; rr(c, -7, -36, 14, 17, 3); c.fill();
        c.fillStyle = '#c8cfda'; [-32, -28, -24].forEach(y => c.fillRect(-4.5, y, 9, 1.8));
        glass(c, [-16,-11, 16,-11, 14,0, -14,0]); glass(c, [-13,19, 13,19, 15,27, -15,27]);
        c.fillStyle = p.fill; rr(c, -15, 0, 30, 19, 4); c.fill(); break;
      case 'classic':
        c.fillStyle = '#eef2f7'; rr(c, -11, -48, 22, 4, 2); c.fill(); rr(c, -11, 45, 22, 4, 2); c.fill();
        c.beginPath(); c.moveTo(0, -43); c.lineTo(0, -16); c.strokeStyle = '#eef2f7'; c.stroke();
        glass(c, [-13,-12, 13,-12, 12,-3, -12,-3]); glass(c, [-11,19, 11,19, 9,27, -9,27]);
        c.fillStyle = '#f5ead2'; rr(c, -13, -3, 26, 22, 9); c.fill(); break;
      case 'racing':
        c.fillStyle = p.fill; rr(c, -24, -46, 48, 8, 2); c.fill(); c.stroke(); rr(c, -22, 39, 44, 10, 2); c.fill(); c.stroke();
        c.fillStyle = '#10131a'; c.beginPath(); c.ellipse(0, 3, 7, 14, 0, 0, TAU); c.fill();
        c.fillStyle = '#ffdf2b'; c.beginPath(); c.arc(0, 6, 5.5, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -25, 5, 0, TAU); c.fill();
        c.fillStyle = '#10131a'; c.fillRect(-1, -28, 2, 6); break;
      case 'police': {
        glass(c, [-17,-9, 17,-9, 13,2, -13,2]); glass(c, [-13,18, 13,18, 16,27, -16,27]);
        c.fillStyle = '#f2f5fa'; rr(c, -14, 2, 28, 16, 4); c.fill();
        const on = Math.floor(t * 5) % 2;
        c.fillStyle = on ? '#ff2d3d' : '#7a1820'; rr(c, -13, 6, 12, 7, 2); c.fill();
        c.fillStyle = on ? '#173a8c' : '#2f7bff'; rr(c, 1, 6, 12, 7, 2); c.fill();
        c.fillStyle = '#c8cfda'; rr(c, -9, -49, 18, 4, 1); c.fill(); break;
      }
      case 'super':
        glass(c, [-9,-18, 9,-18, 14,1, -14,1]);
        c.fillStyle = '#12141a'; [-1, 1].forEach(s => { poly(c, [s*19,2, s*13,16, s*22,17]); c.fill(); });
        c.fillStyle = p.fill; rr(c, -11, 1, 22, 16, 6); c.fill(); c.stroke();
        c.fillStyle = '#181b22'; [21, 26, 31, 36].forEach(y => c.fillRect(-10, y, 20, 2.4)); break;
      case 'electric': {
        glass(c, [-10,-27, 10,-27, 16,-8, 15,22, 9,33, -9,33, -15,22, -16,-8]);
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-14, 4); c.lineTo(14, 4); c.stroke();
        c.fillStyle = '#2bf0ff'; rr(c, -15, -43, 30, 2.6, 1); c.fill(); rr(c, -17, 41, 34, 2.6, 1); c.fill();
        c.fillRect(-20, -10, 1.6, 26); c.fillRect(18.5, -10, 1.6, 26); break;
      }
      case 'hyper':
        glass(c, [0,-27, 10,-12, 11,8, 0,18, -11,8, -10,-12]);
        c.fillStyle = '#0d0f15'; [-1, 1].forEach(s => { poly(c, [s*5,-40, s*19,-31, s*8,-25]); c.fill(); poly(c, [s*13,6, s*22,25, s*12,32]); c.fill(); });
        c.fillStyle = '#ffd86b'; c.fillRect(-1, 18, 2, 24);
        c.fillStyle = p.fill; poly(c, [-24,30, -18,27, -16,45, -22,48]); c.fill(); c.stroke(); poly(c, [24,30, 18,27, 16,45, 22,48]); c.fill(); c.stroke(); break;
      default:
        glass(c, [-13,-15, 13,-15, 16,-2, -16,-2]); glass(c, [-14,18, 14,18, 11,27, -11,27]);
        c.fillStyle = p.fill; rr(c, -14, -2, 28, 20, 5); c.fill(); c.stroke();
    }

    if (car.id !== 'racing') {
      c.fillStyle = '#fffbd0'; const hw = car.id === 'electric' ? 0 : 7;
      if (hw) { rr(c, -18, -42, hw, 4, 2); c.fill(); rr(c, 11, -42, hw, 4, 2); c.fill(); }
      c.fillStyle = '#ff2b3d'; rr(c, -18, 41, 8, 3, 1); c.fill(); rr(c, 10, 41, 8, 3, 1); c.fill();
      c.fillStyle = shade(p.base, -0.2); [-1, 1].forEach(s => { rr(c, s * 21 - 3, -13, 6, 4, 2); c.fill(); });
    }
    if (look.spoiler === 'lip') { c.fillStyle = '#12141a'; rr(c, -17, 44, 34, 4, 2); c.fill(); }
    if (look.spoiler === 'wing' || look.spoiler === 'gt') {
      const gt = look.spoiler === 'gt', w = gt ? 58 : 48;
      c.fillStyle = '#12141a'; c.fillRect(-13, 36, 3, 11); c.fillRect(10, 36, 3, 11);
      c.fillStyle = gt ? '#22252e' : p.fill; rr(c, -w / 2, 43, w, gt ? 10 : 8, 3); c.fill(); c.stroke();
      if (gt) { c.fillStyle = p.base; c.fillRect(-w / 2, 41, 4, 14); c.fillRect(w / 2 - 4, 41, 4, 14); }
    }
    c.restore();
  }

  CR.Art = { rr, poly, shade, drawCar: draw };
})();
