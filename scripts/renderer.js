/* ===== original isometric artwork, drawn with canvas primitives ===== */
const Art = (() => {
  const SS = 2.25, PAD = 12, TOP = 128;
  const P = (u, v, z = 0) => [(u - v) * 32, (u + v) * 16 - z];
  const TAU = Math.PI * 2;
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    else { r *= 1 + f; g *= 1 + f; b *= 1 + f * 0.82; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function poly(c, pts, fill, stroke, lw = 0.7) {
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  const flat = (c, u, v, du, dv, z, fill, stroke) => poly(c, [P(u, v, z), P(u + du, v, z), P(u + du, v + dv, z), P(u, v + dv, z)], fill, stroke);
  function box(c, u, v, z, du, dv, h, col, top) {
    const edge = shade(col, -0.45);
    poly(c, [P(u, v + dv, z), P(u + du, v + dv, z), P(u + du, v + dv, z + h), P(u, v + dv, z + h)], shade(col, -0.04), edge, 0.5);
    poly(c, [P(u + du, v, z), P(u + du, v + dv, z), P(u + du, v + dv, z + h), P(u + du, v, z + h)], shade(col, -0.25), edge, 0.5);
    flat(c, u, v, du, dv, z + h, top || shade(col, 0.22), edge);
  }
  // quads on the two visible walls. L = wall at v (spans u), R = wall at u (spans v)
  const quadL = (v, u0, u1, z0, z1) => [P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P(u0, v, z1)];
  const quadR = (u, v0, v1, z0, z1) => [P(u, v0, z0), P(u, v1, z0), P(u, v1, z1), P(u, v0, z1)];
  function win(c, lights, q, lit = true) {
    poly(c, q, '#6fb4d6', '#f4efe2', 1);
    poly(c, [q[0], q[1], q[2]], 'rgba(20,50,80,.28)');
    if (lit) lights.push(q);
  }
  function winRowL(c, L, v, u0, u1, n, z0, z1, litEvery = 1) {
    const step = (u1 - u0) / n;
    for (let i = 0; i < n; i++) win(c, L, quadL(v, u0 + i * step + step * 0.22, u0 + i * step + step * 0.78, z0, z1), (i * 3 + (z0 | 0)) % litEvery === 0);
  }
  function winRowR(c, L, u, v0, v1, n, z0, z1, litEvery = 1) {
    const step = (v1 - v0) / n;
    for (let i = 0; i < n; i++) win(c, L, quadR(u, v0 + i * step + step * 0.22, v0 + i * step + step * 0.78, z0, z1), (i * 2 + (z0 | 0)) % litEvery === 0);
  }
  /* gable roof, ridge along u */
  function gableU(c, u, v, z, du, dv, h, col, wall) {
    const m = v + dv / 2, o = 0.09;
    poly(c, [P(u - o, v - o, z - 2), P(u + du + o, v - o, z - 2), P(u + du + o, m, z + h), P(u - o, m, z + h)], shade(col, -0.3), shade(col, -0.5));
    poly(c, [P(u + du, v, z), P(u + du, v + dv, z), P(u + du, m, z + h - 1)], shade(wall, -0.2), shade(wall, -0.45));
    poly(c, [P(u - o, v + dv + o, z - 2), P(u + du + o, v + dv + o, z - 2), P(u + du + o, m, z + h), P(u - o, m, z + h)], col, shade(col, -0.45));
    c.strokeStyle = shade(col, -0.18); c.lineWidth = 0.6;
    for (let k = 1; k < 4; k++) { const t = k / 4; const a = P(u - o, v + dv + o + (m - v - dv - o) * t, z - 2 + (h + 2) * t), b = P(u + du + o, v + dv + o + (m - v - dv - o) * t, z - 2 + (h + 2) * t); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    c.strokeStyle = shade(col, 0.35); c.lineWidth = 1.2; c.beginPath(); c.moveTo(...P(u - o, m, z + h)); c.lineTo(...P(u + du + o, m, z + h)); c.stroke();
  }
  function hip(c, u, v, z, du, dv, h, col, o = 0.1) {
    const a = P(u + du / 2, v + dv / 2, z + h);
    const p0 = P(u - o, v - o, z), p1 = P(u + du + o, v - o, z), p2 = P(u + du + o, v + dv + o, z), p3 = P(u - o, v + dv + o, z);
    const e = shade(col, -0.5);
    poly(c, [p0, p1, a], shade(col, 0.1), e); poly(c, [p0, p3, a], shade(col, 0.2), e);
    poly(c, [p3, p2, a], col, e); poly(c, [p1, p2, a], shade(col, -0.24), e);
  }
  function ellipse(c, x, y, rx, ry, fill, stroke, lw = 0.8) {
    c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  const RX = r => r * 45.25, RY = r => r * 22.63;
  function cyl(c, u, v, z, r, h, col, top) {
    const [x, y] = P(u, v, z), rx = RX(r), ry = RY(r);
    const g = c.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, shade(col, 0.05)); g.addColorStop(0.35, shade(col, 0.18)); g.addColorStop(1, shade(col, -0.38));
    c.beginPath(); c.moveTo(x - rx, y - h); c.lineTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, y - h); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = shade(col, -0.5); c.lineWidth = 0.6; c.stroke();
    ellipse(c, x, y - h, rx, ry, top || shade(col, 0.25), shade(col, -0.4));
  }
  function cone(c, u, v, z, r, h, col) {
    const [x, y] = P(u, v, z), rx = RX(r), ry = RY(r);
    const g = c.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, shade(col, 0.15)); g.addColorStop(1, shade(col, -0.35));
    c.beginPath(); c.moveTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.lineTo(x, y - h); c.closePath(); c.fillStyle = g; c.fill();
    c.strokeStyle = shade(col, -0.5); c.lineWidth = 0.6; c.stroke();
  }
  function dome(c, u, v, z, r, h, col) {
    const [x, y] = P(u, v, z), rx = RX(r), ry = RY(r);
    const g = c.createRadialGradient(x - rx * 0.4, y - h * 0.7, 1, x, y - h * 0.3, rx * 1.2);
    g.addColorStop(0, shade(col, 0.6)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.35));
    c.beginPath(); c.moveTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.bezierCurveTo(x + rx, y - h * 1.3, x - rx, y - h * 1.3, x - rx, y); c.fillStyle = g; c.fill();
    c.strokeStyle = shade(col, -0.5); c.lineWidth = 0.6; c.stroke();
  }
  function seg(c, a, b, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  function pipeRun(c, pts, col, w = 4) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [cl, lw] of [[shade(col, -0.5), w + 1.6], [col, w], [shade(col, 0.45), w * 0.28]]) {
      c.strokeStyle = cl; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke();
    }
  }
  function shadow(c, u, v, du, dv, a = 0.2) { poly(c, [P(u + 0.1, v + 0.15), P(u + du + 0.35, v + 0.15), P(u + du + 0.35, v + dv + 0.25), P(u + 0.1, v + dv + 0.25)], `rgba(20,35,20,${a})`); }
  function lot(c, w, h, fill, edge, inset = 0.05) { flat(c, inset, inset, w - inset * 2, h - inset * 2, 0, fill, edge); }
  function bush(c, u, v, s = 1, col = '#3f8f4a') {
    const [x, y] = P(u, v);
    ellipse(c, x + 1, y + 1, 5 * s, 2.5 * s, 'rgba(0,0,0,.18)');
    [[-2.5, -2.5, 3.2], [2.5, -2.8, 3], [0, -4.6, 3.6]].forEach(([a, b, r]) => ellipse(c, x + a * s, y + b * s, r * s, r * s * 0.9, col));
    ellipse(c, x - 1 * s, y - 5.8 * s, 1.8 * s, 1.5 * s, shade(col, 0.25));
  }
  function fence(c, a, b, col = '#e9dcc0', n = 7) {
    seg(c, P(a[0], a[1], 4), P(b[0], b[1], 4), col, 1.1);
    for (let i = 0; i <= n; i++) { const u = a[0] + (b[0] - a[0]) * i / n, v = a[1] + (b[1] - a[1]) * i / n; seg(c, P(u, v, 0), P(u, v, 6), col, 1.4); }
  }
  function tree(c, kind, x = 0, y = 0) {
    ellipse(c, x + 5, y + 2, 14, 6, 'rgba(10,30,10,.24)');
    if (kind === 2) { // conifer
      seg(c, [x, y], [x, y - 8], '#6b4a2b', 4);
      [[15, 8], [12.5, 17], [9.5, 25], [6.5, 32]].forEach(([r, h], i) => { poly(c, [[x - r, y - h], [x, y - h - 14], [x, y - h + 3]], i % 2 ? '#2f7a4c' : '#33824f'); poly(c, [[x + r, y - h], [x, y - h - 14], [x, y - h + 3]], '#22603d'); });
    } else if (kind === 3) { // blossom / olive
      seg(c, [x, y], [x - 1, y - 13], '#7a5533', 3.6);
      [[-8, -18, 8], [7, -19, 8.5], [0, -25, 10]].forEach(([a, b, r]) => ellipse(c, x + a, y + b, r, r * 0.85, '#6da243'));
      [[-6, -23, 3], [3, -28, 3.5], [8, -20, 2.5], [-2, -17, 2]].forEach(([a, b, r]) => ellipse(c, x + a, y + b, r, r, '#a8cf5c'));
    } else {
      seg(c, [x, y], [x, y - 14], '#6b4a2b', 4.4);
      [[-7, -18, 9, '#2f8046'], [8, -17, 8.5, '#2a7340'], [0, -27, 12, '#43994f'], [-4, -30, 7, '#5cb25c'], [5, -24, 5, '#4ca555']].forEach(([a, b, r, col]) => ellipse(c, x + a, y + b, r, r * 0.9, col));
    }
  }
  function flag(c, x, y, t, col) {
    seg(c, [x, y], [x, y - 22], '#d8d8d8', 1.3);
    const w = Math.sin(t * 4) * 2;
    poly(c, [[x, y - 22], [x + 7, y - 20.5 + w * 0.5], [x + 14, y - 21 + w], [x + 14, y - 14 + w], [x + 7, y - 13 + w * 0.5], [x, y - 15]], col, shade(col, -0.4));
  }
  function waterDrop(c, x, y, s, fill) {
    c.beginPath(); c.moveTo(x, y - s * 1.5); c.bezierCurveTo(x + s * 0.4, y - s * 0.8, x + s, y - s * 0.35, x + s, y + s * 0.15);
    c.arc(x, y + s * 0.15, s, 0, Math.PI); c.bezierCurveTo(x - s, y - s * 0.35, x - s * 0.4, y - s * 0.8, x, y - s * 1.5); c.fillStyle = fill; c.fill();
  }

  /* ---------- building painters: (ctx, level, variant, lights, dry) ---------- */
  const ROOFS = ['#d0533f', '#3d7fc1', '#2f9d8f', '#e08a35'];
  const WALLS = ['#f2dfc0', '#f4e9d8', '#e9d3b5', '#f6e3b4'];
  const PAINT = {
    house(c, lv, vr, L) {
      const roof = ROOFS[vr], wall = WALLS[(vr + 1) % 4];
      lot(c, 2, 2, '#8cc660', '#6fa84b'); flat(c, 0.8, 1.55, 0.35, 0.42, 0, '#cfc3a5');
      fence(c, [0.1, 0.1], [1.9, 0.1]); fence(c, [0.1, 0.1], [0.1, 1.9]);
      const h = lv === 1 ? 22 : 36;
      shadow(c, 0.35, 0.4, 1.25, 1.1);
      box(c, 0.35, 0.4, 0, 1.25, 1.1, h, wall);
      poly(c, quadL(1.5, 0.82, 1.1, 0, 15), '#7a4a2a', '#4f2e18');
      win(c, L, quadL(1.5, 0.45, 0.7, 7, 15)); win(c, L, quadL(1.5, 1.22, 1.48, 7, 15), vr % 2 === 0);
      winRowR(c, L, 1.6, 0.45, 1.45, 2, 7, 15);
      if (lv > 1) { winRowL(c, L, 1.5, 0.4, 1.55, 3, 23, 31, 2); winRowR(c, L, 1.6, 0.45, 1.45, 2, 23, 31, 3); }
      box(c, 0.55, 0.55, h + 3, 0.2, 0.2, 19, '#b5654a');
      gableU(c, 0.35, 0.4, h, 1.25, 1.1, 20, roof, wall);
      if (lv === 3) {
        for (let i = 0; i < 3; i++) poly(c, [P(0.48 + i * 0.36, 1.46, h + 2.5), P(0.78 + i * 0.36, 1.46, h + 2.5), P(0.78 + i * 0.36, 1.1, h + 15), P(0.48 + i * 0.36, 1.1, h + 15)], '#254a7a', '#bcd6f0', 0.8);
        box(c, 1.62, 0.2, 0, 0.3, 0.5, 14, '#c9b8a0'); flat(c, 1.62, 0.2, 0.3, 0.5, 15, roof);
      }
      bush(c, 0.3, 1.75); bush(c, 1.75, 1.7, 0.8, '#4e9e45'); if (vr > 1) bush(c, 1.75, 1.35, 0.7, '#c4577a');
    },
    apartment(c, lv, vr, L) {
      const wall = ['#d98e6a', '#8fb3c9', '#e4c98a', '#b7a3c9'][vr];
      lot(c, 2, 2, '#c9c2b2', '#a59d8c');
      shadow(c, 0.3, 0.3, 1.4, 1.35, 0.26);
      const floors = 3 + lv, fh = 15;
      box(c, 0.3, 0.3, 0, 1.4, 1.35, 12, '#7d6b5f');
      poly(c, quadL(1.65, 0.82, 1.18, 0, 10), '#2f4a63', '#e8e0cf'); L.push(quadL(1.65, 0.84, 1.16, 1, 9));
      for (let f = 0; f < floors; f++) {
        const z = 12 + f * fh;
        box(c, 0.3, 0.3, z, 1.4, 1.35, fh, wall);
        winRowL(c, L, 1.65, 0.35, 1.65, 4, z + 4, z + 12, 2);
        winRowR(c, L, 1.7, 0.35, 1.6, 3, z + 4, z + 12, 3);
        box(c, 0.42, 1.65, z + 1, 0.5, 0.1, 4, '#f1ead9'); box(c, 1.08, 1.65, z + 1, 0.5, 0.1, 4, '#f1ead9');
      }
      const top = 12 + floors * fh;
      box(c, 0.25, 0.25, top, 1.5, 1.45, 4, '#efe6d4', '#9aa0a3');
      cyl(c, 0.75, 0.7, top + 4, 0.24, 13, '#7a8b99'); cone(c, 0.75, 0.7, top + 17, 0.27, 7, '#4f5f6e');
      box(c, 1.2, 1.05, top + 4, 0.3, 0.3, 6, '#c3c9cc');
      bush(c, 0.22, 1.82, 0.8); bush(c, 1.8, 1.82, 0.8);
    },
    villagehouse(c, lv, vr, L) {
      const wall = ['#d9a066', '#c98a58', '#e2b87e', '#cf9b6f'][vr];
      lot(c, 2, 2, '#b99b67', '#9b7f50');
      for (let i = 0; i < 9; i++) ellipse(c, ...P((i * 0.37 + vr * 0.2) % 1.7 + 0.15, (i * 0.61) % 1.7 + 0.15), 2, 1, '#a68655');
      fence(c, [0.1, 0.1], [1.9, 0.1], '#8a6436'); fence(c, [0.1, 0.1], [0.1, 1.9], '#8a6436');
      shadow(c, 0.35, 0.4, 1.15, 1.05);
      const h = 17 + lv * 3;
      box(c, 0.35, 0.4, 0, 1.15, 1.05, h, wall);
      poly(c, quadL(1.45, 0.78, 1.06, 0, 14), '#5b3a22', '#e7cf9f');
      win(c, L, quadL(1.45, 0.43, 0.66, 8, 14)); win(c, L, quadR(1.5, 0.65, 0.95, 8, 14));
      poly(c, quadL(1.45, 0.35, 1.5, 0, 3), '#9c5f3a');
      hip(c, 0.35, 0.4, h, 1.15, 1.05, 24, ['#c9a444', '#b8933c', '#d3b056', '#a98a45'][vr], 0.2);
      c.strokeStyle = 'rgba(100,70,20,.4)'; c.lineWidth = 0.6;
      const apex = P(0.925, 0.925, h + 24);
      for (let i = 1; i < 9; i++) seg(c, apex, P(0.15 + i * 0.17, 1.65, h), 'rgba(110,80,25,.45)', 0.7);
      if (lv > 1) { box(c, 1.55, 0.35, 0, 0.38, 0.55, 12, shade(wall, 0) && '#b9824f'); hip(c, 1.55, 0.35, 12, 0.38, 0.55, 10, '#b8933c', 0.08); }
      if (lv > 2) { cyl(c, 0.28, 1.72, 0, 0.14, 12, '#8a8f95'); }
      cyl(c, 1.7, 1.55, 0, 0.1, 7, '#b0603c'); cyl(c, 1.5, 1.75, 0, 0.08, 5, '#c1704a');
      ellipse(c, ...P(1.78, 1.18, 5), 7, 6, '#d9bd55', '#a8892e');
    },
    farm(c, lv, vr, L, dry) {
      lot(c, 3, 3, '#8a5e38', '#6a4426');
      const crop = dry ? ['#b59a4b', '#a58a3e', '#8f7a3c'] : ['#5fae3c', '#8cc53f', vr % 2 ? '#e1bc34' : '#4f9c46'];
      for (let r = 0; r < 8; r++) {
        const v = 0.28 + r * 0.34;
        flat(c, 0.14, v - 0.08, 2.72, 0.14, 0, dry ? '#9a734a' : '#6f4526');
        for (let i = 0; i < 12; i++) {
          const u = 0.24 + i * 0.23; if (u > 1.7 && v < 1.35) continue;
          const [x, y] = P(u, v);
          if (dry) { seg(c, [x, y], [x - 2, y - 3], crop[r % 3], 1.2); seg(c, [x, y], [x + 2.5, y - 2], crop[r % 3], 1.2); }
          else { ellipse(c, x, y - 2.5, 2.8, 2.8, crop[(r >> 1) % 3]); ellipse(c, x - 0.8, y - 3.8, 1.3, 1.3, shade(crop[(r >> 1) % 3], 0.35)); }
        }
        if (lv > 1) seg(c, P(0.14, v + 0.12, 1), P(v < 1.35 ? 1.7 : 2.86, v + 0.12, 1), '#2b3138', 0.9);
      }
      shadow(c, 1.95, 0.2, 0.8, 0.9);
      box(c, 1.95, 0.2, 0, 0.8, 0.9, 22, '#b83f32');
      poly(c, quadL(1.1, 2.18, 2.52, 0, 15), '#f0e3cd', '#7d2a22'); seg(c, P(2.18, 1.1, 0), P(2.52, 1.1, 15), '#7d2a22', 1); seg(c, P(2.52, 1.1, 0), P(2.18, 1.1, 15), '#7d2a22', 1);
      win(c, L, quadR(2.75, 0.45, 0.8, 8, 15));
      gableU(c, 1.95, 0.2, 22, 0.8, 0.9, 15, '#6d5147', '#b83f32');
      if (lv === 3) { box(c, 0.2, 0.18, 0, 1.2, 0.55, 12, '#bfe6e0', '#d9f4ef'); gableU(c, 0.2, 0.18, 12, 1.2, 0.55, 8, '#a9ded8', '#bfe6e0'); for (let i = 1; i < 6; i++) seg(c, P(0.2 + i * 0.2, 0.73, 0), P(0.2 + i * 0.2, 0.73, 12), '#f2fffd', 0.8); }
      const s = P(1.1, 1.55); seg(c, s, [s[0], s[1] - 16], '#6b4a2b', 1.8); seg(c, [s[0] - 6, s[1] - 11], [s[0] + 6, s[1] - 11], '#6b4a2b', 1.8); ellipse(c, s[0], s[1] - 17, 3, 3, '#e8c98a'); poly(c, [[s[0] - 5, s[1] - 19], [s[0] + 5, s[1] - 19], [s[0], s[1] - 25]], '#8a5a2a');
      fence(c, [0.06, 2.94], [2.94, 2.94], '#caa56d', 12); fence(c, [2.94, 0.06], [2.94, 2.94], '#caa56d', 12);
    },
    school(c, lv, vr, L) {
      lot(c, 3, 3, '#cdbf9b', '#a8987a'); flat(c, 0.2, 2.1, 2.6, 0.75, 0, '#d9825c', '#fff3e0');
      seg(c, P(1.5, 2.15), P(1.5, 2.8), '#fff3e0', 1); ellipse(c, ...P(1.5, 2.47), 8, 4, null, '#fff3e0');
      shadow(c, 0.2, 0.35, 2.55, 1.25);
      const h = 24 + lv * 7;
      box(c, 0.2, 0.35, 0, 2.55, 1.25, h, '#f2c14e');
      for (let f = 0; f < (lv > 1 ? 2 : 1) + (lv > 2 ? 1 : 0); f++) { winRowL(c, L, 1.6, 0.25, 1.1, 3, 6 + f * 12, 14 + f * 12, 2); winRowL(c, L, 1.6, 1.85, 2.7, 3, 6 + f * 12, 14 + f * 12, 3); winRowR(c, L, 2.75, 0.4, 1.55, 3, 6 + f * 12, 14 + f * 12, 2); }
      gableU(c, 0.2, 0.35, h, 2.55, 1.25, 18, '#a8483c', '#f2c14e');
      box(c, 1.15, 1.2, 0, 0.65, 0.55, h + 22, '#f7d778');
      poly(c, quadL(1.75, 1.3, 1.65, 0, 17), '#6d3f2a', '#fff3e0');
      const k = P(1.47, 1.75, h + 10); ellipse(c, k[0], k[1], 6.5, 6.5, '#fffaf0', '#7a5a22', 1.2); seg(c, k, [k[0], k[1] - 4.5], '#222', 1); seg(c, k, [k[0] + 3, k[1] + 1], '#222', 1);
      hip(c, 1.15, 1.2, h + 22, 0.65, 0.55, 17, '#a8483c');
      bush(c, 0.3, 1.85); bush(c, 2.75, 1.85); fence(c, [0.1, 2.95], [2.95, 2.95], '#5d7a94', 12);
    },
    hospital(c, lv, vr, L) {
      lot(c, 3, 3, '#c7ced1', '#9aa5aa'); flat(c, 0.3, 2.05, 2.4, 0.8, 0, '#8d979e');
      shadow(c, 0.25, 0.25, 2.1, 1.6, 0.25);
      const floors = 2 + lv;
      box(c, 0.25, 0.25, 0, 1.55, 1.55, floors * 14 + 4, '#f5f7f6');
      for (let f = 0; f < floors; f++) { winRowL(c, L, 1.8, 0.3, 1.75, 5, 7 + f * 14, 14 + f * 14); winRowR(c, L, 1.8, 0.3, 1.75, 4, 7 + f * 14, 14 + f * 14, 2); }
      const th = floors * 14 + 4;
      box(c, 0.22, 0.22, th, 1.61, 1.61, 3, '#d9e2e4', '#aab6ba');
      flat(c, 0.55, 0.55, 0.95, 0.95, th + 3.5, '#5c6970'); ellipse(c, ...P(1.02, 1.02, th + 4), 17, 8.5, null, '#ffffff', 1.4);
      flat(c, 0.92, 0.7, 0.2, 0.64, th + 4.5, '#e04646'); flat(c, 0.7, 0.92, 0.64, 0.2, th + 4.5, '#e04646');
      box(c, 1.8, 0.6, 0, 0.85, 1.2, 28, '#e6eff0'); winRowL(c, L, 1.8, 1.85, 2.6, 3, 16, 23); winRowR(c, L, 2.65, 0.7, 1.7, 3, 16, 23, 2);
      poly(c, quadL(1.8, 1.95, 2.5, 0, 12), '#3d6f8f', '#fff'); L.push(quadL(1.8, 2, 2.45, 1, 11));
      box(c, 1.85, 1.8, 13, 0.75, 0.25, 3, '#e04646');
      box(c, 0.55, 2.25, 3, 0.65, 0.36, 12, '#ffffff'); box(c, 1.2, 2.25, 3, 0.2, 0.36, 8, '#e9eef0'); flat(c, 0.7, 2.37, 0.35, 0.1, 15.5, '#e04646');
      for (const u of [0.7, 1.25]) ellipse(c, ...P(u, 2.62, 3), 2.8, 3, '#222');
      bush(c, 2.75, 2.5); bush(c, 2.75, 2.1, 0.8);
    },
    office(c, lv, vr, L) {
      lot(c, 2, 2, '#c6d3ce', '#8ca39b');
      shadow(c, 0.25, 0.25, 1.5, 1.45, 0.25);
      const floors = 3 + lv;
      box(c, 0.25, 0.25, 0, 1.5, 1.45, floors * 13, ['#8bb4bb', '#b6c4c6', '#9cb2be'][vr % 3]);
      for (let f = 0; f < floors; f++) {
        const z = f * 13 + 4;
        winRowL(c, L, 1.7, 0.35, 1.55, 4, z, z + 6, 2);
        winRowR(c, L, 1.75, 0.35, 1.5, 3, z, z + 6, 2);
      }
      box(c, 0.2, 0.2, floors * 13, 1.6, 1.55, 4, '#e1e9e7');
      cyl(c, 1.3, 1.0, floors * 13 + 4, 0.22, 9, '#6d8390');
      flat(c, 0.35, 1.72, 1.3, 0.08, 0, '#d7e5df');
    },
    factory(c, lv, vr, L) {
      lot(c, 3, 3, '#aeb8b3', '#7f8e87');
      flat(c, 0.2, 2.35, 2.6, 0.42, 0, '#737d80');
      shadow(c, 0.2, 0.35, 2.5, 1.65, 0.25);
      box(c, 0.2, 0.35, 0, 2.5, 1.65, 25 + lv * 4, '#aab4b4');
      for (let i = 0; i < 3; i++) {
        const u = 0.35 + i * 0.72;
        box(c, u, 0.45, 25 + lv * 4, 0.6, 1.42, 3, '#879698');
        for (let j = 0; j < lv + 1; j++) flat(c, u + 0.08, 0.58 + j * 0.3, 0.18, 0.14, 28 + lv * 4, '#d5a649');
      }
      winRowL(c, L, 2.0, 0.35, 1.15, 3, 7, 17, 2);
      for (const [u, v, h] of [[2.3, 0.55, 38], [2.65, 1.0, 47]]) {
        cyl(c, u, v, 0, 0.18, h, '#747f82');
        seg(c, Art.P(u, v, h), Art.P(u, v, h + 18), '#858f90', 5);
      }
      bush(c, 0.25, 2.8, 0.7);
    },
    hq(c, lv, vr, L) {
      lot(c, 3, 3, '#d6cdb8', '#a99f8a'); flat(c, 0.3, 0.3, 2.4, 2.4, 0, '#c4baa2');
      shadow(c, 0.35, 0.35, 2.15, 1.9, 0.26);
      box(c, 0.3, 0.35, 0, 2.2, 1.85, 8, '#9eaaae');
      box(c, 0.45, 0.45, 8, 1.9, 1.6, 30 + lv * 6, '#eef1e8');
      const h = 38 + lv * 6;
      for (let z = 14; z + 9 < h; z += 15) { winRowL(c, L, 2.05, 0.55, 2.25, 5, z, z + 10, 2); winRowR(c, L, 2.35, 0.55, 1.95, 4, z, z + 10, 3); }
      box(c, 0.38, 0.38, h, 2.04, 1.74, 5, '#1f8a8a', '#27a3a0');
      box(c, 0.75, 0.75, h + 5, 1.2, 0.95, 14, '#eef1e8'); winRowL(c, L, 1.7, 0.8, 1.9, 4, h + 8, h + 15); winRowR(c, L, 1.95, 0.8, 1.65, 3, h + 8, h + 15);
      dome(c, 1.35, 1.22, h + 19, 0.55, 25, '#25a7b5');
      for (let i = 0; i < 5; i++) { const u = 0.62 + i * 0.36; seg(c, P(u, 2.2, 8), P(u, 2.2, 27), '#ffffff', 3); }
      poly(c, [P(0.5, 2.2, 28), P(2.2, 2.2, 28), P(1.35, 2.2, 40)], '#1f8a8a', '#0f5b5e');
      const d = P(1.35, 2.22, 31.5); waterDrop(c, d[0], d[1], 3, '#bff3ff');
      poly(c, quadL(2.2, 1.15, 1.55, 0, 8), '#b8c2c4'); poly(c, quadL(2.35, 1.1, 1.6, 0, 5), '#d5dcdd');
      bush(c, 0.35, 2.65); bush(c, 2.65, 2.65); bush(c, 2.7, 0.4);
    },
    intake(c, lv, vr, L) {
      lot(c, 2, 2, '#aeb4ae', '#858c86');
      shadow(c, 0.2, 0.3, 1.2, 1.2);
      box(c, 0.2, 0.35, 0, 1.15, 1.15, 26, '#8fa3ad'); winRowL(c, L, 1.5, 0.3, 1.25, 2, 12, 20); poly(c, quadR(1.35, 0.75, 1.1, 0, 15), '#35505e', '#dfe8ea');
      gableU(c, 0.2, 0.35, 26, 1.15, 1.15, 13, '#c9773a', '#8fa3ad');
      box(c, 1.55, 0.2, 0, 0.4, 1.6, 6, '#b9bdb4');
      for (let i = 0; i < lv; i++) { const v = 0.4 + i * 0.5; pipeRun(c, [P(1.35, v, 11), P(1.8, v, 11), P(2.25, v, 11), P(2.6, v, -1)], '#c99a52', 4.5); cyl(c, 1.72, v, 6, 0.15, 11, '#d6a443'); }
      for (let i = 0; i < 4; i++) { const v = 0.25 + i * 0.5; seg(c, P(1.95, v, 6), P(1.95, v, 13), '#f2d14b', 1.2); }
      seg(c, P(1.95, 0.25, 12), P(1.95, 1.75, 12), '#f2d14b', 1.2);
    },
    wtp(c, lv, vr, L) {
      lot(c, 4, 3, '#b9c2bd', '#8d9892'); flat(c, 0.15, 2.45, 3.7, 0.4, 0, '#9aa49f');
      shadow(c, 0.2, 0.2, 1.5, 1.1);
      box(c, 0.2, 0.2, 0, 1.5, 1.05, 30 + lv * 4, '#e8e3d3'); const h = 30 + lv * 4;
      winRowL(c, L, 1.25, 0.25, 1.65, 4, 10, 19); winRowL(c, L, 1.25, 0.25, 1.65, 4, 22, 28, 2); winRowR(c, L, 1.7, 0.25, 1.2, 2, 10, 19);
      box(c, 0.16, 0.16, h, 1.58, 1.13, 4, '#2e77b5', '#4b95cf');
      for (let i = 0; i < lv + 1; i++) { cyl(c, 0.45 + i * 0.34, 0.55, h + 4, 0.12, 10, '#9fb4c0'); }
      cyl(c, 3.55, 0.42, 0, 0.27, 38, '#dfe5e4'); cone(c, 3.55, 0.42, 38, 0.3, 10, '#2e77b5'); seg(c, P(3.75, 0.62, 2), P(3.75, 0.62, 36), '#6c7a80', 1);
      if (lv > 1) { cyl(c, 2.95, 0.4, 0, 0.23, 30, '#d3dcdb'); cone(c, 2.95, 0.4, 30, 0.26, 9, '#2e77b5'); }
      pipeRun(c, [P(1.7, 0.7, 14), P(2.3, 0.7, 14), P(2.3, 1.3, 14), P(2.3, 1.45, 8)], '#3d9bd6', 4);
      for (const [u, v] of [[1.05, 1.95], [2.9, 1.95]]) { cyl(c, u, v, 0, 0.72, 9, '#c8cfcb'); const p = P(u, v, 9); ellipse(c, p[0], p[1], RX(0.62), RY(0.62), u < 2 ? '#5f9d9b' : '#42b6dc', '#7e8c88', 1.2); }
      box(c, 3.45, 2.35, 0, 0.42, 0.42, 14, '#d8cfb9'); win(c, L, quadL(2.77, 3.52, 3.78, 5, 11));
    },
    reservoir(c, lv, vr, L) {
      lot(c, 3, 3, '#aeb7a8', '#889280');
      ellipse(c, ...P(1.65, 1.7), 62, 31, 'rgba(20,35,20,.22)');
      const h = 18 + lv * 7;
      cyl(c, 1.5, 1.5, 0, 1.28, h, '#b9c6cc', '#6d7f88');
      const [x, y] = P(1.5, 1.5, 0);
      c.strokeStyle = 'rgba(60,80,95,.35)'; c.lineWidth = 0.8;
      for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12, px = x + Math.cos(a) * RX(1.28), py = y + Math.sin(a) * RY(1.28); seg(c, [px, py], [px, py - h], 'rgba(60,80,95,.35)', 0.8); }
      for (let k = 0; k < lv; k++) { c.beginPath(); c.ellipse(x, y - 8 - k * 9, RX(1.285), RY(1.285), 0, 0, Math.PI); c.strokeStyle = '#2e77b5'; c.lineWidth = 2.4; c.stroke(); }
      box(c, 2.5, 2.45, 0, 0.4, 0.4, 14, '#7f9aa8'); win(c, L, quadL(2.85, 2.58, 2.82, 5, 11));
    },
    well(c, lv, vr, L) {
      lot(c, 2, 2, '#b7a982', '#948664');
      shadow(c, 0.2, 0.2, 0.7, 0.7);
      box(c, 0.2, 0.2, 0, 0.7, 0.7, 20, '#c8b7a0'); winRowL(c, L, 0.9, 0.25, 0.85, 1, 7, 14); poly(c, quadR(0.9, 0.4, 0.68, 0, 13), '#5b3a22');
      hip(c, 0.2, 0.2, 20, 0.7, 0.7, 13, '#4f7d5c');
      cyl(c, 1.35, 1.35, 0, 0.45, 11, '#a7a29a'); const p = P(1.35, 1.35, 11); ellipse(c, p[0], p[1], RX(0.33), RY(0.33), '#123a52', '#6f6a62');
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ellipse(c, p[0] + Math.cos(a) * RX(0.39), p[1] + Math.sin(a) * RY(0.39), 3, 1.6, i % 2 ? '#bdb8ae' : '#8f8a82'); }
      for (let i = 0; i < lv; i++) { cyl(c, 1.75, 0.3 + i * 0.35, 0, 0.13, 13, '#3d8ec2'); }
      pipeRun(c, [P(1.35, 1.35, 12), P(1.75, 1.0, 12), P(1.75, 0.35, 12)], '#c99a52', 3);
      bush(c, 0.25, 1.75, 0.8);
    },
    harvester(c, lv, vr, L) {
      lot(c, 2, 2, '#9fc79a', '#76a873');
      shadow(c, 0.15, 0.2, 1.1, 1.3);
      box(c, 0.15, 0.25, 0, 0.95, 1.2, 20, '#e5d9c2'); winRowL(c, L, 1.45, 0.18, 1.05, 2, 6, 14); poly(c, quadR(1.1, 0.7, 1.0, 0, 13), '#4b6b7a');
      seg(c, P(0.62, 0.85, 20), P(0.62, 0.85, 36), '#6d7b84', 4);
      const r = 0.58 + lv * 0.08, cp = P(0.7, 0.82, 36);
      const bx = P(0.7, 0.82, 48);
      c.beginPath(); c.moveTo(cp[0] - 4, cp[1]); c.lineTo(bx[0] - RX(r), bx[1]); c.ellipse(bx[0], bx[1], RX(r), RY(r), 0, Math.PI, 0, true); c.lineTo(cp[0] + 4, cp[1]); c.closePath(); c.fillStyle = '#2aa7a0'; c.fill(); c.strokeStyle = '#14635f'; c.stroke();
      ellipse(c, bx[0], bx[1], RX(r), RY(r), '#8fe0d6', '#14635f', 1.4); ellipse(c, bx[0], bx[1], RX(r * 0.5), RY(r * 0.5), '#5fc3ba'); ellipse(c, bx[0], bx[1], 3, 1.6, '#14635f');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; seg(c, bx, [bx[0] + Math.cos(a) * RX(r), bx[1] + Math.sin(a) * RY(r)], 'rgba(20,99,95,.5)', 0.8); }
      pipeRun(c, [P(0.75, 0.9, 32), P(1.15, 1.2, 26), P(1.5, 1.35, 28)], '#4aa8d8', 3);
      if (lv > 2) cyl(c, 0.35, 1.72, 0, 0.17, 15, '#3d8ec2');
    },
    recharge(c, lv, vr, L) {
      lot(c, 2, 2, '#86bd62', '#659a48');
      const p = P(1, 1);
      ellipse(c, p[0], p[1], 52, 26, '#b9ad90', '#8b7f63', 1.5); ellipse(c, p[0], p[1] + 1, 43, 21, '#8f8268'); ellipse(c, p[0], p[1] + 2.5, 31, 15, '#6e644f');
      for (let i = 0; i < 46; i++) { const a = i * 2.4, r = (i % 9) / 9; ellipse(c, p[0] + Math.cos(a) * (8 + r * 38), p[1] + Math.sin(a) * (4 + r * 18), 2.4, 1.5, ['#d3cbb8', '#a89d86', '#bdb29a'][i % 3]); }
      for (let i = 0; i < lv; i++) { const u = [1, 0.65, 1.35][i], v = [1, 1.2, 0.75][i]; cyl(c, u, v, -1, 0.13, 8, '#3d8ec2', '#123a52'); }
      for (const [u, v] of [[0.2, 0.25], [1.8, 0.3], [0.25, 1.75], [1.75, 1.75]]) bush(c, u, v, 0.75, '#4a8f3e');
      const s = P(1.75, 1.05); seg(c, s, [s[0], s[1] - 14], '#6b4a2b', 1.5); poly(c, [[s[0] - 6, s[1] - 20], [s[0] + 6, s[1] - 20], [s[0] + 6, s[1] - 11], [s[0] - 6, s[1] - 11]], '#2e77b5', '#fff'); waterDrop(c, s[0], s[1] - 15, 2.4, '#fff');
    },
    stp(c, lv, vr, L) {
      lot(c, 4, 3, '#a8a898', '#7f7f70');
      for (let i = 0; i < 2; i++) {
        const v = 0.2 + i * 0.8;
        box(c, 0.2, v, 0, 2.05, 0.68, 9, '#c5c2b2');
        flat(c, 0.28, v + 0.08, 1.89, 0.52, 9.2, i ? '#6f8a55' : '#86704a', '#6f6c5f');
        seg(c, P(1.2, v, 11), P(1.2, v + 0.68, 11), '#e2b13c', 2.4);
      }
      cyl(c, 3.15, 0.95, 0, 0.72, 11, '#c9c6b6'); const q = P(3.15, 0.95, 11); ellipse(c, q[0], q[1], RX(0.62), RY(0.62), '#5c9c86', '#7b786a', 1.2);
      shadow(c, 0.25, 1.95, 1.3, 0.8);
      box(c, 0.25, 1.95, 0, 1.3, 0.8, 24 + lv * 3, '#b9a68c'); winRowL(c, L, 2.75, 0.3, 1.5, 3, 9, 17); winRowR(c, L, 1.55, 2.0, 2.7, 2, 9, 17, 2);
      box(c, 0.21, 1.91, 24 + lv * 3, 1.38, 0.88, 4, '#7a5a8c', '#94749f');
      for (let i = 0; i < lv; i++) { cyl(c, 2.1 + i * 0.5, 2.35, 0, 0.2, 18, '#8c7fa0'); dome(c, 2.1 + i * 0.5, 2.35, 18, 0.2, 7, '#7a5a8c'); }
      pipeRun(c, [P(2.25, 0.55, 8), P(2.55, 0.75, 8)], '#8c6fb0', 4); pipeRun(c, [P(1.55, 2.35, 8), P(1.9, 2.35, 8)], '#8c6fb0', 3.5);
    },
    recycler(c, lv, vr, L) {
      lot(c, 3, 2, '#b4c7b6', '#88a08c');
      shadow(c, 0.2, 0.2, 1.3, 1.5);
      box(c, 0.2, 0.25, 0, 1.25, 1.45, 27, '#e4eee2'); winRowL(c, L, 1.7, 0.25, 1.4, 3, 9, 19); winRowR(c, L, 1.45, 0.35, 1.6, 3, 9, 19, 2);
      box(c, 0.16, 0.21, 27, 1.33, 1.53, 4, '#3c9c5d', '#58b774');
      for (let i = 0; i < 5; i++) bush(c, 0.4 + (i % 3) * 0.4, 0.5 + (i % 2) * 0.7, 0.01);
      for (let i = 0; i < 5; i++) { const p = P(0.45 + (i % 3) * 0.38, 0.55 + (i % 2) * 0.72, 33); ellipse(c, p[0], p[1], 5, 3, '#6ecb6a'); ellipse(c, p[0] + 2, p[1] - 2, 3, 2.2, '#8fe07f'); }
      for (let i = 0; i < 1 + lv; i++) {
        const u = 1.8 + (i % 2) * 0.62, v = 0.45 + (i >> 1) * 0.85;
        cyl(c, u, v, 0, 0.23, 7, '#6d7d80'); cyl(c, u, v, 7, 0.2, 26, '#57c7c0'); cyl(c, u, v, 33, 0.23, 4, '#6d7d80'); dome(c, u, v, 37, 0.17, 6, '#9fe3d8');
      }
      pipeRun(c, [P(1.45, 1.55, 14), P(1.8, 1.55, 14), P(2.75, 1.55, 14), P(2.75, 0.5, 14)], '#46b56b', 3.4);
    },
    pollution(c, lv, vr, L) {
      lot(c, 2, 2, '#a6cf9c', '#7bab72');
      shadow(c, 0.2, 0.3, 1.2, 1.2);
      box(c, 0.2, 0.35, 0, 1.2, 1.15, 22 + lv * 4, '#f1ede4'); const h = 22 + lv * 4;
      winRowL(c, L, 1.5, 0.25, 1.35, 3, 8, 17); winRowR(c, L, 1.4, 0.4, 1.45, 2, 8, 17);
      box(c, 0.16, 0.31, h, 1.28, 1.23, 3, '#5b4f8f', '#746aa8');
      dome(c, 0.7, 0.85, h + 3, 0.4, 19, '#c9d6e8');
      seg(c, P(1.2, 1.2, h + 3), P(1.2, 1.2, h + 34), '#6c7a80', 1.6); for (const z of [18, 25]) seg(c, P(1.08, 1.2, h + z), P(1.32, 1.2, h + z), '#6c7a80', 1.2);
      ellipse(c, ...P(1.72, 1.45), 11, 5.5, '#3f8f8a', '#2a6a66');
      for (let i = 0; i < 4 + lv * 2; i++) { const p = P(1.58 + (i % 3) * 0.13, 0.3 + (i >> 1) * 0.16); seg(c, p, [p[0] + (i % 2 ? 2 : -2), p[1] - 11 - (i % 3) * 2], '#4f8f35', 1.3); ellipse(c, p[0] + (i % 2 ? 2 : -2), p[1] - 12 - (i % 3) * 2, 1.3, 2.6, '#8a5a2a'); }
    }
  };
  const HEIGHT = { house: 62, apartment: 124, villagehouse: 52, farm: 44, office: 74, factory: 78, school: 92, hospital: 90, hq: 102, intake: 44, wtp: 56, reservoir: 44, well: 36, harvester: 56, recharge: 18, stp: 40, recycler: 46, pollution: 74 };

  const cache = new Map();
  function sprite(type, level, variant, dry) {
    if (!['house', 'apartment', 'villagehouse', 'farm'].includes(type)) variant = 0;
    const key = type + level + ':' + variant + (dry ? 'd' : '');
    let s = cache.get(key); if (s) return s;
    const [w, h] = Sim.DEFS[type].size;
    const W = (w + h) * 32 + PAD * 2 + 16, H = (w + h) * 16 + TOP + PAD;
    const ox = h * 32 + PAD, oy = TOP;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = Math.ceil(W * SS); cv.height = Math.ceil(H * SS); const c = cv.getContext('2d'); c.setTransform(SS, 0, 0, SS, ox * SS, oy * SS); return [cv, c]; };
    const [day, dc] = mk(), lights = [];
    PAINT[type](dc, level, variant, lights, dry);
    const [night, nc] = mk();
    nc.setTransform(1, 0, 0, 1, 0, 0); nc.drawImage(day, 0, 0);
    nc.globalCompositeOperation = 'source-atop'; nc.fillStyle = 'rgba(12,22,66,.60)'; nc.fillRect(0, 0, night.width, night.height);
    nc.globalCompositeOperation = 'source-over'; nc.setTransform(SS, 0, 0, SS, ox * SS, oy * SS);
    nc.shadowColor = '#ffc75a'; nc.shadowBlur = 11;
    for (const q of lights) poly(nc, q, '#ffd978');
    s = { day, night, ox, oy, w: W, h: H }; cache.set(key, s); return s;
  }
  const trees = new Map();
  function treeSprite(kind) {
    let s = trees.get(kind); if (s) return s;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = 48 * SS; cv.height = 62 * SS; const c = cv.getContext('2d'); c.setTransform(SS, 0, 0, SS, 22 * SS, 52 * SS); return [cv, c]; };
    const [day, dc] = mk(); tree(dc, kind);
    const [night, nc] = mk(); nc.setTransform(1, 0, 0, 1, 0, 0); nc.drawImage(day, 0, 0); nc.globalCompositeOperation = 'source-atop'; nc.fillStyle = 'rgba(12,22,66,.58)'; nc.fillRect(0, 0, night.width, night.height);
    s = { day, night, ox: 22, oy: 52, w: 48, h: 62 }; trees.set(kind, s); return s;
  }

  /* ---------- live details drawn on top of a sprite ---------- */
  function smoke(c, x, y, t, seed, col = '235,238,240') {
    for (let i = 0; i < 4; i++) { const k = (t * 0.28 + i / 4 + seed) % 1; ellipse(c, x + k * 11 + Math.sin(k * 7 + i) * 2.5, y - k * 24, 2 + k * 4.5, 2 + k * 4, `rgba(${col},${0.5 * (1 - k)})`); }
  }
  function anim(c, b, t, ctx) {
    const lv = b.level, work = b.cond > 5, id = b.id;
    switch (b.type) {
      case 'house': if (b.sat > 0.5) smoke(c, ...P(0.65, 0.65, (lv === 1 ? 22 : 36) + 25), t, id * 0.37); break;
      case 'villagehouse': if (b.sat > 0.5 && id % 2) smoke(c, ...P(0.92, 0.92, 17 + lv * 3 + 24), t * 0.8, id * 0.21, '200,196,190'); break;
      case 'apartment': { const z = 12 + (3 + lv) * 15 + 22; if (Math.sin(t * 2.4 + id) > 0.4) ellipse(c, ...P(1.35, 1.2, z - 8), 1.6, 1.6, '#ff6b5a'); break; }
      case 'school': flag(c, ...P(2.65, 2.0, 0), t + id, '#2e9bd6'); break;
      case 'hospital': { const z = (2 + lv) * 14 + 10; const on = Math.sin(t * 5) > 0; ellipse(c, ...P(0.3, 1.75, z), 2.4, 2.4, on ? '#ff4d4d' : '#7a2d2d'); ellipse(c, ...P(1.75, 0.3, z), 2.4, 2.4, on ? '#7a2d2d' : '#ff4d4d'); if (b.sat > 0.8) ellipse(c, ...P(0.75, 2.45, 18), 2, 1.5, on ? '#4db8ff' : '#fff'); break; }
      case 'factory': if (work) { smoke(c, ...P(2.3, 0.55, 60), t, id * 0.31, '165,174,174'); smoke(c, ...P(2.65, 1.0, 68), t * 0.8, id * 0.23, '145,153,155'); } break;
      case 'hq': {
        const h = 38 + lv * 6 + 19; const [x, y] = P(1.35, 1.22, h + 20);
        seg(c, [x, y], [x, y - 13], '#d8d8d8', 1.4);
        const a = t * 1.6; ellipse(c, x + Math.cos(a) * 6, y - 14 + Math.sin(a) * 2, 5 * Math.abs(Math.sin(a)) + 1.5, 5, '#f4f7f8', '#587078');
        flag(c, ...P(2.45, 0.5, 44 + lv * 6), t, '#f4b63e'); break;
      }
      case 'farm': if (b.sat > 0.6 && work && ctx.hourF > 5 && ctx.hourF < 19 && !ctx.raining) {
        for (const [u, v] of [[0.8, 2.1], [2.2, 1.9]]) { const [x, y] = P(u, v, 8); seg(c, [x, y + 8], [x, y], '#59656c', 1.4); for (let i = 0; i < 14; i++) { const k = (t * 0.9 + i / 14) % 1, a = t * 1.3 + (i % 2) * Math.PI; ellipse(c, x + Math.cos(a) * k * 24, y + Math.sin(a) * k * 10 - Math.sin(k * Math.PI) * 11, 1.2, 1.2, `rgba(170,225,255,${0.95 - k * 0.7})`); } }
      } break;
      case 'intake': if (work && b.flow > 0) for (let i = 0; i < lv; i++) for (let k = 0; k < 2; k++) { const f = (t * 0.7 + k / 2 + i * 0.2) % 1; ellipse(c, ...P(2.62, 0.4 + i * 0.5, -2), 3 + f * 11, 1.5 + f * 5.5, null, `rgba(230,250,255,${0.8 * (1 - f)})`, 1.1); } break;
      case 'wtp': {
        for (const [i, u] of [[0, 1.05], [1, 2.9]]) {
          const [x, y] = P(u, 1.95, 10); const a = (work && b.flow > 0 ? t * (0.55 + i * 0.2) : 0.6) + i;
          const ex = Math.cos(a) * RX(0.62), ey = Math.sin(a) * RY(0.62);
          if (work) for (let r = 1; r < 3; r++) { const f = (t * 0.35 + r / 2) % 1; ellipse(c, x, y, RX(0.6 * f), RY(0.6 * f), null, `rgba(220,250,255,${0.45 * (1 - f)})`, 0.9); }
          seg(c, [x - ex, y - ey - 2], [x + ex, y + ey - 2], '#e9a93a', 2.2); ellipse(c, x, y - 3, 3.5, 2.5, '#7a8890', '#455');
        }
        if (b.cond < 45) smoke(c, ...P(1.0, 0.6, 48), t, 0.3, '70,66,62');
        break;
      }
      case 'reservoir': {
        const h = 18 + lv * 7, [x, y] = P(1.5, 1.5, h), rx = RX(1.14), ry = RY(1.14);
        const f = Math.max(0, Math.min(1, b.stored / Sim.DEFS.reservoir.cap[lv - 1]));
        c.save(); ellipse(c, x, y, rx, ry, '#4a5a63'); c.clip();
        const drop = (1 - f) * (h - 3) + 1;
        if (f > 0.005) { ellipse(c, x, y + drop, rx, ry, ctx.nightness > 0.5 ? '#1c5c8e' : '#2f9fd9'); for (let i = 0; i < 4; i++) { const k = (t * 0.22 + i / 4) % 1; ellipse(c, x - 8 + i * 5, y + drop, rx * k, ry * k, null, `rgba(210,245,255,${0.4 * (1 - k)})`, 1); } }
        c.restore();
        ellipse(c, x, y, rx, ry, null, '#e6eef0', 2.2);
        const [gx, gy] = P(2.75, 1.0, 0); c.fillStyle = '#17323f'; c.fillRect(gx - 3, gy - h - 2, 6, h + 2); c.fillStyle = f < 0.2 ? '#ff6a55' : '#52d6ff'; c.fillRect(gx - 1.8, gy - 1 - f * (h - 1), 3.6, f * (h - 1));
        break;
      }
      case 'well': {
        const [x, y] = P(1.35, 1.35, 12); const run = work && b.flow > 0.01;
        const a = run ? Math.sin(t * (1.5 + b.setting * 2.5)) * 0.32 : 0.1;
        seg(c, [x - 17, y + 4], [x - 9, y - 22], '#39484f', 2.4); seg(c, [x - 3, y + 8], [x - 9, y - 22], '#39484f', 2.4);
        const dx = Math.cos(a) * 18, dy = Math.sin(a) * 18, px = x - 9, py = y - 22;
        seg(c, [px - dx, py - dy], [px + dx, py + dy], '#e6a02e', 4); ellipse(c, px - dx, py - dy, 4.5, 5, '#c77f1c'); seg(c, [px + dx, py + dy], [px + dx, y - 1], '#cfd6d9', 1); ellipse(c, px, py, 2.5, 2.5, '#222');
        break;
      }
      case 'harvester': {
        const cap = Sim.DEFS.harvester.cap[lv - 1], f = Math.max(0, Math.min(1, b.stored / cap));
        cyl(c, 1.55, 1.4, 0, 0.3, 3, '#6d7d80');
        const [x, y] = P(1.55, 1.4, 3), rx = RX(0.27), ry = RY(0.27), H = 24 + lv * 3;
        c.fillStyle = 'rgba(220,245,255,.4)'; c.beginPath(); c.moveTo(x - rx, y - H); c.lineTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, y - H); c.fill();
        if (f > 0.01) { const wh = f * H; c.fillStyle = 'rgba(35,150,215,.92)'; c.beginPath(); c.moveTo(x - rx, y - wh); c.lineTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, y - wh); c.fill(); ellipse(c, x, y - wh, rx, ry, '#6fd0f2'); }
        seg(c, [x - rx, y - H], [x - rx, y], '#e8f4f8', 1); seg(c, [x + rx, y - H], [x + rx, y], '#5d7580', 1); ellipse(c, x, y - H, rx, ry, 'rgba(255,255,255,.25)', '#45626e', 1.4);
        if (ctx.raining) for (let i = 0; i < 7; i++) { const k = (t * 1.8 + i / 7) % 1; const q = P(0.7, 0.82, 48 + (1 - k) * 26); ellipse(c, q[0] + Math.sin(i * 9) * 24, q[1] + Math.cos(i * 5) * 8, 0.9, 2.6, '#bfe9ff'); }
        break;
      }
      case 'recharge': {
        const [x, y] = P(1, 1);
        if (ctx.pending > 20 || ctx.raining) { const f = Math.min(1, ctx.pending / 500 + (ctx.raining ? 0.4 : 0)); ellipse(c, x, y + 2.5, 10 + f * 24, 5 + f * 11, 'rgba(50,150,205,.75)'); for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; ellipse(c, x, y + 2.5, (10 + f * 24) * (1 - k), (5 + f * 11) * (1 - k), null, `rgba(225,248,255,${0.6 * k})`, 1); } }
        break;
      }
      case 'stp': {
        if (work && b.flow > 0.05) for (let i = 0; i < 26; i++) { const row = i % 2, k = (t * 0.8 + i * 0.137) % 1, u = 0.4 + ((i * 0.43) % 1.65), v = 0.36 + row * 0.8 + ((i * 0.71) % 0.34); ellipse(c, ...P(u, v, 10 + k * 3), 1 + k * 1.6, 0.8 + k * 1.1, `rgba(235,245,225,${0.8 * (1 - k)})`); }
        const [x, y] = P(3.15, 0.95, 12), a = work ? t * 0.45 : 1; seg(c, [x, y], [x + Math.cos(a) * RX(0.62), y + Math.sin(a) * RY(0.62)], '#e9a93a', 2.2); ellipse(c, x, y - 1, 3, 2.2, '#7a8890');
        if (b.cond < 45) smoke(c, ...P(0.9, 2.3, 40), t, 0.6, '80,90,55');
        break;
      }
      case 'recycler': for (let i = 0; i < 1 + lv; i++) { const u = 1.8 + (i % 2) * 0.62, v = 0.45 + (i >> 1) * 0.85; if (work && b.flow > 0) for (let k = 0; k < 3; k++) { const f = (t * 0.6 + k / 3 + i * 0.17) % 1; const [x, y] = P(u, v, 10 + f * 20); ellipse(c, x - 2 + k * 2, y + 4, 1.6, 1.6, `rgba(235,255,250,${0.9 - f * 0.6})`); } } break;
      case 'pollution': {
        const h = 22 + lv * 4, [x, y] = P(1.2, 1.2, h + 35);
        ellipse(c, x, y, 2.6, 2.6, Math.sin(t * 4) > 0 ? '#7dff9a' : '#2c6a42');
        if (work) for (let i = 0; i < 2; i++) { const k = (t * 0.45 + i / 2) % 1; ellipse(c, x, y, 4 + k * 36, 2 + k * 18, null, `rgba(125,255,170,${0.65 * (1 - k)})`, 1.4); }
        break;
      }
    }
  }
  function construction(c, b, t, progress) {
    const [w, h] = Sim.DEFS[b.type].size;
    lot(c, w, h, '#a8895c', '#7d6440', 0.08);
    for (let i = 0; i < 12; i++) ellipse(c, ...P(0.25 + (i * 0.77) % (w - 0.5), 0.25 + (i * 0.53) % (h - 0.5)), 3, 1.5, '#8d7048');
    const H = 8 + progress * 30;
    box(c, 0.45, 0.45, 0, w - 0.9, h - 0.9, H * 0.7, '#bdb3a2');
    for (const [u, v] of [[0.3, h - 0.3], [w - 0.3, h - 0.3], [w - 0.3, 0.3], [w / 2, h - 0.3], [w - 0.3, h / 2]]) seg(c, P(u, v, 0), P(u, v, H), '#e0a93c', 1.8);
    for (const z of [H * 0.5, H]) { seg(c, P(0.3, h - 0.3, z), P(w - 0.3, h - 0.3, z), '#c98f2a', 1.4); seg(c, P(w - 0.3, h - 0.3, z), P(w - 0.3, 0.3, z), '#c98f2a', 1.4); }
    const [mx, my] = P(0.35, 0.35); seg(c, [mx, my], [mx, my - H - 30], '#f2c233', 3);
    const a = Math.sin(t * 0.9 + b.id) * 24; seg(c, [mx - 10, my - H - 28], [mx + 30 + a * 0.3, my - H - 28 + a * 0.2], '#f2c233', 2.6);
    seg(c, [mx + 22 + a * 0.3, my - H - 27], [mx + 22 + a * 0.3, my - H - 12 + Math.sin(t * 2) * 3], '#333', 0.8); ellipse(c, mx + 22 + a * 0.3, my - H - 10 + Math.sin(t * 2) * 3, 3, 2.5, '#8a5a2a');
  }

  /* small preview picture for the build menu */
  function icon(canvas, type) {
    const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    if (Sim.DEFS[type]) {
      const s = sprite(type, 1, 0, false), [w, h] = Sim.DEFS[type].size, tall = HEIGHT[type];
      const bw = (w + h) * 32 + 8, bh = (w + h) * 16 + tall * 0.9 + 6, k = Math.min(W / bw, H / bh);
      c.setTransform(k, 0, 0, k, W / 2 - (w - h) * 16 * k, H - ((w + h) * 16 + 4) * k - (H - bh * k) / 2);
      c.drawImage(s.day, -s.ox, -s.oy, s.w, s.h);
      anim(c, { type, level: 1, cond: 100, sat: 1, id: 1, stored: 100, flow: 1, setting: 1 }, 1.2, { hourF: 12, raining: false, pending: 0, nightness: 0 });
    } else {
      c.setTransform(W / 80, 0, 0, W / 80, W / 2, H / 2 - 16 * W / 80);
      const tile = (col) => poly(c, [P(0, 0), P(1.1, 0), P(1.1, 1.1), P(0, 1.1)], col, 'rgba(0,0,0,.3)');
      c.translate(0, -1);
      if (type === 'road' || type === 'combo') { tile('#79b957'); poly(c, [P(0.25, 0), P(0.85, 0), P(0.85, 1.1), P(0.25, 1.1)], '#565d66'); seg(c, P(0.55, 0.1), P(0.55, 1), '#f3e7a6', 1.2); }
      else tile('#79b957');
      if (type === 'pipe' || type === 'combo') pipeRun(c, [P(type === 'combo' ? 0.4 : 0.55, 0.05, 4), P(type === 'combo' ? 0.4 : 0.55, 1.05, 4)], '#35a8e8', 6);
      if (type === 'sewer' || type === 'combo') pipeRun(c, [P(type === 'combo' ? 0.72 : 0.55, 0.05, 4), P(type === 'combo' ? 0.72 : 0.55, 1.05, 4)], '#9a72b8', 6);
      if (type === 'drain') { pipeRun(c, [P(0.55, 0.05), P(0.55, 1.05)], '#8d979c', 10); seg(c, P(0.55, 0.05), P(0.55, 1.05), '#2c4650', 4); }
      if (type === 'bulldoze') { box(c, 0.2, 0.35, 6, 0.55, 0.45, 12, '#f0b429'); box(c, 0.25, 0.4, 18, 0.25, 0.3, 10, '#ffd666'); box(c, 0.9, 0.3, 2, 0.12, 0.62, 14, '#8d979c'); for (const u of [0.28, 0.65]) ellipse(c, ...P(u, 0.85, 6), 6, 6.5, '#2b2f33'); }
    }
  }

  return { P, shade, poly, flat, box, ellipse, seg, pipeRun, tree, sprite, treeSprite, anim, construction, icon, waterDrop, smoke, HEIGHT, SS };
})();

/* ===== camera, world drawing, effects, picking ===== */
const Render = (() => {
  const N = Sim.N, idx = Sim.idx, TAU = Math.PI * 2;
  let cv, ctx, ground, gctx, mini, dpr = 1, W = 0, H = 0;
  const cam = { x: -64, y: 640, z: 1, tx: null, ty: null, tz: 1, anchor: null };
  const view = { hover: null, tool: null, preview: null, selected: null, mark: null, overlay: false, mode3d: false };
  let projectionYaw = 0, projectionPitch = 1;
  const P = (u, v, z = 0) => {
    if (!view.mode3d) return Art.P(u, v, z);
    return [(u - v) * 32, (u + v) * 16 * projectionPitch - z * 1.18];
  };
  let groundKey = '', sorted = [], sortKey = '', lines = null, linesKey = '', badges = [];
  const cars = [], people = [], birds = [];
  const systemReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let reduced = systemReduced;
  function setReducedMotion(enabled) { reduced = systemReduced || enabled; }

  function init(canvas, minimap) {
    cv = canvas; ctx = cv.getContext('2d'); ground = document.createElement('canvas'); gctx = ground.getContext('2d'); mini = minimap;
    resize();
  }
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth || window.innerWidth; H = cv.clientHeight || window.innerHeight;
    cv.width = ground.width = Math.round(W * dpr); cv.height = ground.height = Math.round(H * dpr);
    groundKey = '';
  }
  const toScreen = (wx, wy) => [(wx - cam.x) * cam.z + W / 2, (wy - cam.y) * cam.z + H / 2];
  const toWorld = (sx, sy) => [(sx - W / 2) / cam.z + cam.x, (sy - H / 2) / cam.z + cam.y];
  function tileAt(sx, sy) {
    const [wx, wy] = toWorld(sx, sy);
    const wyGrid = view.mode3d ? wy / projectionPitch : wy;
    return { x: Math.floor((wx / 32 + wyGrid / 16) / 2), y: Math.floor((wyGrid / 16 - wx / 32) / 2) };
  }
  function clampCam() { cam.y = Math.max(60, Math.min(N * 32 - 80, cam.y)); const half = 32 * Math.min(cam.y / 16, 2 * N - cam.y / 16); cam.x = Math.max(-half - 60, Math.min(half + 60, cam.x)); }
  function pan(dx, dy) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; cam.tx = cam.ty = null; cam.anchor = null; clampCam(); }
  const minZ = () => Math.max(0.34, Math.min(0.55, W / 2400));
  function zoomBy(f, sx = W / 2, sy = H / 2) {
    cam.tz = Math.max(minZ(), Math.min(2.4, cam.tz * f));
    const [wx, wy] = toWorld(sx, sy); cam.anchor = { sx, sy, wx, wy }; cam.tx = cam.ty = null;
  }
  function focus(u, v, zoom) { const [x, y] = P(u, v); cam.tx = x; cam.ty = y - 20; cam.anchor = null; if (zoom) cam.tz = zoom; }
  function home(instant) {
    const z = Math.max(0.5, Math.min(1.15, Math.min(W / 1850, H / 1080)));
    focus(W < 700 ? 19 : 20.5, W < 700 ? 19 : 21.5, W < 700 ? 0.55 : z);
    if (instant) { cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz; cam.tx = cam.ty = null; }
  }
  function update(dt) {
    const k = 1 - Math.pow(0.0006, dt);
    if (view.mode3d) projectionPitch += (0.72 - projectionPitch) * k;
    else projectionPitch += (1 - projectionPitch) * k;
    if (Math.abs(cam.tz - cam.z) > 0.001) cam.z += (cam.tz - cam.z) * k; else cam.z = cam.tz;
    if (cam.anchor) { cam.x = cam.anchor.wx - (cam.anchor.sx - W / 2) / cam.z; cam.y = cam.anchor.wy - (cam.anchor.sy - H / 2) / cam.z; if (cam.z === cam.tz) cam.anchor = null; clampCam(); }
    if (cam.tx !== null) {
      cam.x += (cam.tx - cam.x) * k * 0.8; cam.y += (cam.ty - cam.y) * k * 0.8;
      if (Math.hypot(cam.tx - cam.x, cam.ty - cam.y) < 1) cam.tx = cam.ty = null;
    }
  }

  /* ---------- ground tiles ---------- */
  const tileCache = new Map();
  function groundTile(kind, v, dry) {
    const key = kind + v + '_' + dry; let t = tileCache.get(key); if (t) return t;
    const S = 2.5; t = document.createElement('canvas'); t.width = 68 * S; t.height = 40 * S;
    const c = t.getContext('2d'); c.setTransform(S, 0, 0, S, 34 * S, 4 * S);
    const grass = [['#82c256', '#8ac95c', '#7dbd53', '#86c65a', '#80c055', '#8fcb60'], ['#bdb45c', '#c4ba62', '#b6ad58', '#c0b65f', '#bab15a', '#c7bd66'], ['#98bd58', '#9fc35d', '#93b855', '#9bc05a', '#96bb57', '#a3c560']][dry];
    const forest = ['#5f9e48', '#9a9a4e', '#74994a'][dry];
    const col = kind === 'sand' ? '#d9c58c' : kind === 'forest' ? forest : grass[v];
    c.beginPath(); c.moveTo(0, -0.7); c.lineTo(33.2, 16); c.lineTo(0, 32.7); c.lineTo(-33.2, 16); c.closePath(); c.fillStyle = col; c.fill();
    let r = v * 97 + (kind === 'forest' ? 13 : 3);
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 9; i++) {
      const u = rnd() * 0.8 + 0.1, w = rnd() * 0.8 + 0.1, [x, y] = P(u, w);
      if (kind === 'sand') Art.ellipse(c, x, y, 1.6, 0.9, rnd() > 0.5 ? '#c4ad76' : '#eadbaa');
      else Art.seg(c, [x, y], [x + rnd() * 2 - 1, y - 2.2], Art.shade(col, rnd() > 0.5 ? 0.16 : -0.14), 0.9);
    }
    if (kind === 'grass' && v === 5 && dry !== 1) for (let i = 0; i < 4; i++) { const [x, y] = P(rnd() * 0.7 + 0.15, rnd() * 0.7 + 0.15); Art.ellipse(c, x, y - 2, 1.5, 1.3, i % 2 ? '#fff2a8' : '#ffffff'); }
    if (kind === 'grass' && v === 4) { const [x, y] = P(rnd() * 0.5 + 0.25, rnd() * 0.5 + 0.25); Art.ellipse(c, x, y, 3.4, 1.9, '#a9a79b'); Art.ellipse(c, x - 1, y - 1, 2, 1.2, '#c9c6b8'); }
    tileCache.set(key, t); return t;
  }
  const hash = (x, y) => { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return h - Math.floor(h); };

  function drawRoad(c, s, x, y) {
    const has = (a, b) => Sim.inMap(a, b) && s.road[idx(a, b)];
    const dirt = y >= 24;
    const n = has(x, y - 1), so = has(x, y + 1), w = has(x - 1, y), e = has(x + 1, y);
    for (const [a, col] of [[0.08, dirt ? '#b59563' : '#cfc8b6'], [0.17, dirt ? '#c9a977' : '#59616b']]) {
      const b = 1 - a;
      Art.flat(c, x + a, y + a, b - a, b - a, 0, col);
      if (n) Art.flat(c, x + a, y - 0.02, b - a, a + 0.04, 0, col); if (so) Art.flat(c, x + a, y + b - 0.02, b - a, a + 0.04, 0, col);
      if (w) Art.flat(c, x - 0.02, y + a, a + 0.04, b - a, 0, col); if (e) Art.flat(c, x + b - 0.02, y + a, a + 0.04, b - a, 0, col);
    }
    if (!dirt) {
      if (n && so && !w && !e) Art.seg(c, P(x + 0.5, y + 0.2), P(x + 0.5, y + 0.62), '#f5e7a0', 1.3);
      if (w && e && !n && !so) Art.seg(c, P(x + 0.2, y + 0.5), P(x + 0.62, y + 0.5), '#f5e7a0', 1.3);
    } else for (let i = 0; i < 3; i++) Art.ellipse(c, ...P(x + 0.25 + hash(x + i, y) * 0.5, y + 0.25 + hash(y, x + i) * 0.5), 1.6, 0.9, '#a98c5c');
  }

  function bounds() {
    const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(W, H);
    const py = view.mode3d ? projectionPitch : 1;
    return { x0: x0 - 70, y0: y0 / py - 40, x1: x1 + 70, y1: y1 / py + 90 };
  }
  function eachVisible(b, fn) {
    const smin = Math.floor(b.y0 / 16) - 2, smax = Math.ceil(b.y1 / 16) + 2, dmin = Math.floor(b.x0 / 32) - 1, dmax = Math.ceil(b.x1 / 32) + 1;
    for (let sum = smin; sum <= smax; sum++) for (let d = dmin; d <= dmax; d++) { if ((sum + d) & 1) continue; fn((sum + d) / 2, (sum - d) / 2); }
  }
  function paintGround(s, dry) {
    const c = gctx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = dry === 1 ? '#8d8c48' : '#4f8a40'; c.fillRect(0, 0, ground.width, ground.height);
    const k = cam.z * dpr; c.setTransform(k, 0, 0, k, (W / 2 - cam.x * cam.z) * dpr, (H / 2 - cam.y * cam.z) * dpr);
    const b = bounds(), outer = [], limit = Sim.mapLimit(s);
    eachVisible(b, (x, y) => {
      const inside = Sim.inMap(x, y) && x < limit && y < limit, water = Sim.isWater(x, y);
      const h = hash(x, y);
      const v = h < 0.07 ? 5 : h < 0.1 ? 4 : Math.floor(h * 40) % 4;
      const t = groundTile(water ? 'sand' : inside ? 'grass' : 'forest', water || !inside ? v % 4 : v, dry);
      const [px, py] = P(x, y); c.drawImage(t, px - 34, py - 4, 68, 40);
      if (inside && s.road[idx(x, y)]) drawRoad(c, s, x, y);
      if (!inside && !water && Math.abs(x - Sim.riverCenter(y)) > 2 && h > 0.42) outer.push([x, y, h]);
    });
    // soft city boundary
    c.strokeStyle = 'rgba(255,246,200,.55)'; c.lineWidth = 2; c.setLineDash([10, 8]);
    Art.poly(c, [P(0, 0), P(limit, 0), P(limit, limit), P(0, limit)]); c.stroke(); c.setLineDash([]);
    outer.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    for (const [x, y, h] of outer) { const sp = Art.treeSprite(1 + (Math.floor(h * 31) % 3 === 0 ? 0 : 1)); const [px, py] = P(x + 0.5, y + 0.5); c.drawImage(sp.day, px - sp.ox, py - sp.oy, sp.w, sp.h); }
  }

  function drawRiver(c, s, t, b) {
    const level = s.river, inset = Math.max(0, Math.min(0.72, (0.95 - level) * 1.25));
    const pol = Math.min(1, s.pollution / 80);
    const mix = (a, d) => { const f = pol * 0.85; return `rgb(${a.map((v, i) => Math.round(v + (d[i] - v) * f)).join(',')})`; };
    const deep = mix([36, 135, 196], [96, 100, 52]), shallow = mix([68, 175, 214], [130, 125, 62]);
    const vis = [];
    eachVisible(b, (x, y) => { if (Sim.isWater(x, y)) vis.push([x, y]); });
    for (const [x, y] of vis) {
      const left = !Sim.isWater(x - 1, y), right = !Sim.isWater(x + 1, y);
      const a = x + (left ? inset : -0.02), z = x + 1 - (right ? inset : -0.02);
      const col = left || right ? shallow : deep;
      Art.flat(c, a, y - 0.02, z - a, 1.04, 0, col);
      if (left) Art.seg(c, P(a + 0.02, y), P(a + 0.02, y + 1), 'rgba(225,248,255,.7)', 1.4);
      if (right) Art.seg(c, P(z - 0.02, y), P(z - 0.02, y + 1), 'rgba(225,248,255,.45)', 1.2);
    }
    c.lineCap = 'round';
    for (const [x, y] of vis) {
      const h = hash(x, y); if (h > 0.62) continue;
      const k = (t * (0.18 + level * 0.18) + h * 3) % 1;
      if (Math.abs(x - Sim.riverCenter(y)) === 1) continue;
      const u = x + 0.15 + hash(y, x) * 0.7, v = y + k;
      Art.seg(c, P(u, v), P(u, v + 0.28), `rgba(215,244,255,${Math.sin(k * Math.PI) * 0.6})`, 1.3);
    }
    // bridge stubs where roads end near water look natural: lily pads
    for (const [x, y] of vis) if (hash(x * 3, y * 7) > 0.955 && inset < 0.2) Art.ellipse(c, ...P(x + 0.5, y + 0.5 + Math.sin(t + x) * 0.04), 5, 2.6, '#4f9f55');
  }
  function plume(c, u, v, t, col, n, len) {
    for (let i = 0; i < n; i++) { const k = (t * 0.16 + i / n) % 1; const [x, y] = P(u + Math.sin(i * 7) * 0.35, v + k * len); Art.ellipse(c, x, y, 8 + k * 16, 4 + k * 8, `rgba(${col},${0.6 * (1 - k)})`); }
  }

  /* ---------- pipe geometry & flow direction ---------- */
  const OFF = { pipe: 0.35, sewer: 0.65, drain: 0.88 };
  const NB = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  function neighbours(L, i) { const x = i % N, y = (i / N) | 0, out = []; for (const [a, b] of NB) if (Sim.inMap(x + a, y + b) && L[idx(x + a, y + b)]) out.push(idx(x + a, y + b)); return out; }
  function bfs(L, sources) {
    const dist = new Map(), prev = new Map(), q = [];
    for (const i of sources) if (!dist.has(i)) { dist.set(i, 0); q.push(i); }
    for (let h = 0; h < q.length; h++) for (const j of neighbours(L, q[h])) if (!dist.has(j)) { dist.set(j, dist.get(q[h]) + 1); prev.set(j, q[h]); q.push(j); }
    return { dist, prev };
  }
  const ringTiles = (s, b, layer) => Sim.footprintRing(b).map(p => idx(p[0], p[1])).filter(i => s[layer][i]);
  function buildLines(s) {
    Sim.networks(s);
    const out = { pipe: { clean: [], raw: [], idle: [] }, sewer: { flow: [], idle: [] }, drain: [] };
    const ready = t => s.buildings.filter(b => t.includes(b.type) && Sim.active(b));
    const src = ready(['wtp', 'reservoir', 'harvester', 'recycler']).flatMap(b => ringTiles(s, b, 'pipe'));
    const clean = bfs(s.pipe, src);
    // raw water: shortest path from each source to the nearest treatment plant
    const toPlant = bfs(s.pipe, ready(['wtp']).flatMap(b => ringTiles(s, b, 'pipe')));
    const raw = new Set();
    for (const b of ready(['intake', 'well'])) {
      const starts = ringTiles(s, b, 'pipe').filter(i => toPlant.dist.has(i)).sort((a, c) => toPlant.dist.get(a) - toPlant.dist.get(c));
      let i = starts[0];
      while (i !== undefined && toPlant.prev.has(i)) { const j = toPlant.prev.get(i); raw.add(Math.min(i, j) + '-' + Math.max(i, j)); i = j; }
    }
    const sinks = ready(['stp']).flatMap(b => ringTiles(s, b, 'sewer'));
    const toSink = bfs(s.sewer, sinks);
    const outfalls = [];
    for (let i = 0; i < N * N; i++) if (s.sewer[i] && !toSink.dist.has(i)) { const x = i % N, y = (i / N) | 0; if (NB.some(([a, b]) => Sim.inMap(x + a, y + b) && Sim.isWater(x + a, y + b))) outfalls.push(i); }
    const toOut = bfs(s.sewer, outfalls);
    out.outfalls = outfalls;
    const pt = (layer, i) => P((i % N) + OFF[layer], ((i / N) | 0) + OFF[layer], 1.5);
    for (const layer of ['pipe', 'sewer', 'drain']) {
      for (let i = 0; i < N * N; i++) {
        if (!s[layer][i]) continue;
        const x = i % N, y = (i / N) | 0; let any = false;
        for (const [a, b] of [[1, 0], [0, 1]]) {
          if (!Sim.inMap(x + a, y + b) || !s[layer][idx(x + a, y + b)]) continue;
          const j = idx(x + a, y + b); let p = i, q = j;
          if (layer === 'drain') out.drain.push([pt(layer, p), pt(layer, q)]);
          else if (layer === 'pipe') {
            if (raw.has(i + '-' + j)) { if (toPlant.dist.get(q) > toPlant.dist.get(p)) [p, q] = [q, p]; out.pipe.raw.push([pt(layer, p), pt(layer, q)]); }
            else if (clean.dist.has(p)) { if (clean.dist.get(q) < clean.dist.get(p)) [p, q] = [q, p]; out.pipe.clean.push([pt(layer, p), pt(layer, q)]); }
            else out.pipe.idle.push([pt(layer, p), pt(layer, q)]);
          } else {
            const m = toSink.dist.has(p) ? toSink : toOut.dist.has(p) ? toOut : null;
            if (m) { if (m.dist.get(q) > m.dist.get(p)) [p, q] = [q, p]; out.sewer.flow.push([pt(layer, p), pt(layer, q)]); }
            else out.sewer.idle.push([pt(layer, p), pt(layer, q)]);
          }
        }
        for (const [a, b] of NB) if (Sim.inMap(x + a, y + b) && s[layer][idx(x + a, y + b)]) any = true;
        if (!any) { const p = pt(layer, i); (layer === 'drain' ? out.drain : out[layer].idle).push([[p[0] - 5, p[1]], [p[0] + 5, p[1]]]); }
        if (layer === 'drain' && NB.some(([a, b]) => Sim.isWater(x + a, y + b) && Sim.inMap(x + a, y + b))) { const [a, b] = NB.find(([a, b]) => Sim.isWater(x + a, y + b)); out.drain.push([pt(layer, i), P(x + 0.5 + a * 0.9, y + 0.5 + b * 0.9, 0)]); }
      }
    }
    // connection stubs into buildings
    for (const b of s.buildings) {
      const [w, h] = Sim.DEFS[b.type].size;
      for (const layer of ['pipe', 'sewer']) {
        const t = ringTiles(s, b, layer); if (!t.length) continue;
        if (layer === 'sewer' && !(b.need > 0 || b.type === 'stp' || b.type === 'recycler')) continue;
        const i = t.find(i => (i / N | 0) === b.y + h) ?? t.find(i => i % N === b.x + w) ?? t[0];
        const x = i % N, y = (i / N) | 0, o = OFF[layer];
        const ex = Math.max(b.x + 0.2, Math.min(b.x + w - 0.2, x + o)), ey = Math.max(b.y + 0.2, Math.min(b.y + h - 0.2, y + o));
        const seg = [pt(layer, i), P(ex, ey, 1.5)];
        if (layer === 'pipe') (b.type === 'intake' || b.type === 'well' ? out.pipe.raw : clean.dist.has(i) ? out.pipe.clean : out.pipe.idle).push(b.type === 'intake' || b.type === 'well' ? [seg[1], seg[0]] : seg);
        else out.sewer.flow.push(b.type === 'stp' ? seg : [seg[1], seg[0]]);
      }
    }
    return out;
  }
  function strokeSegs(c, list, col, w) {
    if (!list.length) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath();
    for (const [a, b] of list) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    c.stroke();
  }
  function drawLines(c, s, t, rates) {
    const ov = view.overlay ? 1.45 : 1;
    c.lineCap = 'round';
    strokeSegs(c, lines.drain, '#5f6d72', 8 * ov); strokeSegs(c, lines.drain, '#b9c4c6', 6 * ov); strokeSegs(c, lines.drain, s.rain ? '#2f87b8' : '#34454b', 3 * ov);
    const run = (list, edge, col, glint, speed) => {
      strokeSegs(c, list, edge, 6.2 * ov); strokeSegs(c, list, col, 4.2 * ov);
      if (glint && speed > 0) { c.setLineDash([3.5, 9]); c.lineDashOffset = -t * speed; strokeSegs(c, list, glint, 2 * ov); c.setLineDash([]); }
    };
    run(lines.sewer.idle, '#3d2e49', '#77668a', null, 0);
    run(lines.sewer.flow, '#3d2650', '#8b62a8', '#e4cff3', rates.sewage > 1 ? 12 : 0);
    run(lines.pipe.idle, '#3c5360', '#8da2ac', null, 0);
    run(lines.pipe.clean, '#0f4f80', '#2f9fe0', '#e6fbff', rates.delivered > 1 ? 24 : 0);
    run(lines.pipe.raw, '#6e4c14', '#d49a32', '#fff0bd', rates.treated > 1 ? 20 : 0);
    c.setLineDash([]);
    if (s.rain && lines.drain.length) { c.setLineDash([3, 8]); c.lineDashOffset = -t * 18; strokeSegs(c, lines.drain, '#c9f0ff', 1.6 * ov); c.setLineDash([]); }
  }
  function drawLeaks(c, s, t) {
    for (const key in s.leaks) {
      const l = s.leaks[key]; if (!l.seen) continue;
      const x = l.i % N, y = (l.i / N) | 0, o = OFF[l.kind], [px, py] = P(x + o, y + o, 1);
      if (l.kind === 'pipe') {
        Art.ellipse(c, px, py + 3, 19 + Math.sin(t * 3) * 2, 9, 'rgba(70,180,240,.55)');
        for (let i = 0; i < 18; i++) { const k = (t * 1.5 + i / 18) % 1, a = i * 2.2; Art.ellipse(c, px + Math.cos(a) * k * 17, py + Math.sin(a) * k * 6 - Math.sin(k * Math.PI) * (16 + (i % 4) * 4), 1.7, 2, `rgba(205,240,255,${1 - k * 0.6})`); }
      } else {
        Art.ellipse(c, px, py + 3, 22, 11, 'rgba(104,96,34,.72)'); Art.ellipse(c, px + 5, py + 2, 11, 5, 'rgba(130,150,40,.8)');
        for (let i = 0; i < 6; i++) { const k = (t * 0.5 + i / 6) % 1; Art.ellipse(c, px + Math.sin(i * 5) * 13, py - k * 18, 1.5 + k * 2.4, 1.5 + k * 2.4, `rgba(170,200,60,${0.85 * (1 - k)})`); }
      }
    }
  }

  /* ---------- depth sorting ---------- */
  function sortObjects(s) {
    const visible = bounds(), objs = [];
    for (const b of s.buildings) {
      const [w, h] = Sim.DEFS[b.type].size;
      const [px, py] = P(b.x, b.y);
      if (px + w * 32 + 50 >= visible.x0 && px - h * 32 - 50 <= visible.x1 &&
          py + (w + h) * 16 >= visible.y0 - 20 && py - 130 <= visible.y1) objs.push({ b, x: b.x, y: b.y, w, h });
    }
    eachVisible(visible, (x, y) => { if (Sim.inMap(x, y) && s.trees[idx(x, y)]) objs.push({ tree: s.trees[idx(x, y)], x, y, w: 1, h: 1 }); });
    objs.sort((a, c) => a.x + a.y + (a.w + a.h) / 2 - (c.x + c.y + (c.w + c.h) / 2));
    const n = objs.length, before = objs.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = objs[i], b = objs[j];
      if ((a.x - a.y - a.h) >= (b.x + b.w - b.y) || (b.x - b.y - b.h) >= (a.x + a.w - a.y)) continue;
      if (a.x + a.w <= b.x || a.y + a.h <= b.y) before[j].push(i); else if (b.x + b.w <= a.x || b.y + b.h <= a.y) before[i].push(j);
    }
    const seen = new Uint8Array(n), out = [];
    const visit = i => { if (seen[i]) return; seen[i] = 1; for (const j of before[i]) visit(j); out.push(objs[i]); };
    for (let i = 0; i < n; i++) visit(i);
    return out;
  }

  /* ---------- street life ---------- */
  function spawnOnRoad(s) { const r = []; for (let i = 0; i < N * N; i++) if (s.road[i]) r.push(i); return r.length ? r[Math.floor(Math.random() * r.length)] : -1; }
  function moveAgents(s, list, want, dt, speed) {
    while (list.length < want) { const i = spawnOnRoad(s); if (i < 0) return; list.push({ a: i, b: i, k: 1, col: ['#e45b4a', '#f2b632', '#3f86d9', '#f4f4f4', '#41b28f', '#a56bd0'][list.length % 6], side: list.length % 2 ? 1 : -1 }); }
    list.length = Math.min(list.length, want);
    for (const m of list) {
      if (!s.road[m.a] || !s.road[m.b]) { const i = spawnOnRoad(s); m.a = m.b = i; m.k = 1; }
      m.k += dt * speed;
      if (m.k >= 1) { const nb = neighbours(s.road, m.b), fwd = nb.filter(j => j !== m.a); const nx = (fwd.length ? fwd : nb); m.a = m.b; if (nx.length) m.b = nx[Math.floor(Math.random() * nx.length)]; m.k = 0; }
    }
  }
  function agentPos(m, lane) {
    const ax = m.a % N, ay = (m.a / N) | 0, bx = m.b % N, by = (m.b / N) | 0, dx = bx - ax, dy = by - ay;
    return [ax + 0.5 + dx * m.k - dy * lane, ay + 0.5 + dy * m.k + dx * lane, dx !== 0];
  }
  function drawAgents(c, s, t, night) {
    for (const m of cars) {
      const [u, v, along] = agentPos(m, 0.17), du = along ? 0.38 : 0.2, dv = along ? 0.2 : 0.38;
      Art.ellipse(c, ...P(u, v), 9, 4.5, 'rgba(0,0,0,.22)');
      Art.box(c, u - du / 2, v - dv / 2, 2, du, dv, 5, m.col); Art.box(c, u - du / 4, v - dv / 4, 7, du / 2, dv / 2, 4, '#cfe9f5');
      if (night > 0.5) { const dx = (m.b % N) - (m.a % N), dy = ((m.b / N) | 0) - ((m.a / N) | 0); Art.ellipse(c, ...P(u + dx * 0.35, v + dy * 0.35, 4), 5, 3, 'rgba(255,232,150,.75)'); }
    }
    for (const m of people) {
      const [u, v] = agentPos(m, 0.38 * m.side); const [x, y] = P(u, v); const bob = Math.abs(Math.sin(t * 7 + m.a)) * 1.2;
      Art.ellipse(c, x, y, 2.6, 1.3, 'rgba(0,0,0,.25)'); Art.seg(c, [x, y - 2 - bob], [x, y - 6 - bob], m.col, 2.6); Art.ellipse(c, x, y - 8.6 - bob, 1.8, 1.8, '#e9b98e');
    }
  }

  /* ---------- badges ---------- */
  function badge(c, x, y, kind, t, s) {
    const bob = Math.sin(t * 4 + x) * 2.5;
    c.save(); c.translate(x, y + bob); c.scale(s, s);
    const col = { nopipe: '#e5533d', dry: '#e5533d', repair: '#ef9a1e', flood: '#2f7fd0', nosewer: '#8a5fb0', leak: '#e5533d', sleak: '#7d8a1c' }[kind];
    c.beginPath(); c.arc(0, -17, 12, Math.PI * 0.72, Math.PI * 0.28); c.lineTo(0, 0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineCap = 'round';
    if (kind === 'repair') { c.lineWidth = 3.4; c.beginPath(); c.moveTo(-5, -12); c.lineTo(3, -20); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.arc(4, -21, 3.6, 0.3, Math.PI * 1.7); c.stroke(); }
    else if (kind === 'flood') { c.lineWidth = 2; for (const dy of [-21, -16, -11]) { c.beginPath(); c.moveTo(-7, dy); c.quadraticCurveTo(-3.5, dy - 4, 0, dy); c.quadraticCurveTo(3.5, dy + 4, 7, dy); c.stroke(); } }
    else if (kind === 'nopipe' || kind === 'nosewer') { c.lineWidth = 4; c.beginPath(); c.moveTo(-7, -17); c.lineTo(-2.5, -17); c.moveTo(2.5, -17); c.lineTo(7, -17); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-2, -23); c.lineTo(2, -11); c.stroke(); }
    else { Art.waterDrop(c, 0, -16, 5.2, '#fff'); if (kind === 'dry' || kind === 'sleak') { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-5, -11); c.lineTo(5, -22); c.stroke(); } }
    c.restore();
  }
  function bar(c, x, y, f, col, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(8,25,34,.85)'; c.fillRect(-23, -6, 46, 9); c.fillStyle = col; c.fillRect(-21, -4, 42 * Math.max(0, Math.min(1, f)), 5); c.restore();
  }

  function nightness(h) { if (h >= 7 && h <= 17) return 0; if (h > 17 && h < 20.5) return (h - 17) / 3.5; if (h >= 20.5 || h < 4.5) return 1; return 1 - (h - 4.5) / 2.5; }

  function draw(s, t, dt, hourF, running) {
    if (!s) return;
    const night = nightness(hourF), drought = Sim.effect(s, 'drought');
    const dry = drought ? 1 : s.river < 0.62 ? 2 : 0;
    const key = [cam.x.toFixed(1), cam.y.toFixed(1), cam.z.toFixed(4), projectionPitch.toFixed(4), view.mode3d ? 1 : 0, s.rev, dry, W, H, s.road.reduce((a, v) => a + v, 0)].join('|');
    if (key !== groundKey) { paintGround(s, dry); groundKey = key; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ground, 0, 0);
    const k = cam.z * dpr; const world = () => ctx.setTransform(k, 0, 0, k, (W / 2 - cam.x * cam.z) * dpr, (H / 2 - cam.y * cam.z) * dpr);
    world(); const b = bounds(); const rates = Sim.rates(s);
    drawRiver(ctx, s, t, b);
    const lk = s.rev + '|' + s.buildings.length + '|' + s.buildings.filter(q => q.build > 0).length + '|' + s.nextId;
    if (lk !== linesKey || !lines) { lines = buildLines(s); linesKey = lk; }
    if (rates.untreated > 8) for (const i of lines.outfalls) { const x = i % N, y = (i / N) | 0; const rx = Sim.riverCenter(y) - 0.6; Art.seg(ctx, P(x + 0.65, y + 0.65, 1), P(rx, y + 0.65, 1), '#6d4a2a', 4); plume(ctx, rx + 0.4, y + 0.6, t, '110,84,40', 9, 4.5); }
    if (s.spill) plume(ctx, s.spill.x, s.spill.y - 1, t * 0.6, '60,82,24', 16, 5);
    if (view.overlay) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(5,24,36,.55)'; ctx.fillRect(0, 0, cv.width, cv.height); world(); }

    // drain coverage while planning drainage
    if (view.tool === 'drain') { const r = [3, 4, 5][s.net.drain - 1], seen = new Set(); for (let i = 0; i < N * N; i++) if (s.drain[i]) { const x = i % N, y = (i / N) | 0; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (Sim.inMap(x + a, y + c)) seen.add(idx(x + a, y + c)); } for (const i of seen) Art.flat(ctx, i % N, (i / N) | 0, 1, 1, 0, 'rgba(90,200,255,.16)'); }
    drawLines(ctx, s, t, rates);
    drawLeaks(ctx, s, t);
    if (s.rain) for (let i = 0; i < 55; i++) { const x = Math.floor(hash(i, 1) * N), y = Math.floor(hash(i, 2) * N), kk = (t * 1.4 + hash(i, 3)) % 1; Art.ellipse(ctx, ...P(x + hash(i, 4), y + hash(i, 5)), kk * 9, kk * 4.5, null, `rgba(225,245,255,${0.7 * (1 - kk)})`, 1); }
    const running3 = running && !reduced;
    moveAgents(s, cars, 11, running3 ? dt : 0, 1.5); moveAgents(s, people, night > 0.6 ? 5 : s.rain ? 7 : 22, running3 ? dt : 0, 0.45);
    drawAgents(ctx, s, t, night);
    // dusk & night tint over the ground only; buildings carry their own night art
    if (night > 0.01) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(10,20,70,${0.55 * night})`; ctx.fillRect(0, 0, cv.width, cv.height); world(); }

    if (view.selected) outline(view.selected, 'rgba(255,230,110,1)', 'rgba(255,230,110,.25)', s);
    if (view.hover && !view.tool) { const hb = Sim.buildingAt(s, view.hover.x, view.hover.y); if (hb) outline({ kind: 'b', id: hb.id }, 'rgba(255,255,255,.8)', 'rgba(255,255,255,.12)', s); }

    const sk = [s.rev, s.nextId, s.buildings.length, Math.floor(b.x0 / 32), Math.floor(b.y0 / 32),
      Math.ceil(b.x1 / 32), Math.ceil(b.y1 / 32), W, H, projectionPitch.toFixed(3), view.mode3d ? 1 : 0].join('|');
    if (sk !== sortKey) { sorted = sortObjects(s); sortKey = sk; }
    badges = [];
    const extra = { hourF, raining: !!s.rain, pending: s.gw.pending, nightness: night };
    for (const o of sorted) {
      const [lx, ly] = P(o.x, o.y);
      if (lx + o.w * 32 + 50 < b.x0 || lx - o.h * 32 - 50 > b.x1 || ly + (o.w + o.h) * 16 < b.y0 - 20 || ly - 130 > b.y1) continue;
      if (o.tree) {
        const sp = Art.treeSprite(o.tree), [px, py] = P(o.x + 0.5, o.y + 0.5), sway = reduced ? 0 : Math.sin(t * 1.3 + o.x * 2 + o.y) * (s.rain ? 0.035 : 0.014);
        ctx.save(); ctx.translate(px, py); ctx.transform(1, 0, sway, 1, 0, 0); ctx.globalAlpha = view.overlay ? 0.25 : 1;
        ctx.drawImage(sp.day, -sp.ox, -sp.oy, sp.w, sp.h); if (night > 0.01) { ctx.globalAlpha *= night; ctx.drawImage(sp.night, -sp.ox, -sp.oy, sp.w, sp.h); }
        ctx.restore(); continue;
      }
      const q = o.b, d = Sim.DEFS[q.type];
      ctx.save(); ctx.translate(lx, ly); ctx.globalAlpha = view.overlay ? 0.34 : 1;
      if (q.build > 0) { Art.construction(ctx, q, t, 1 - q.build / d.hours); }
      else {
        const sp = Art.sprite(q.type, q.level, q.variant, q.type === 'farm' && q.sat < 0.65);
        ctx.drawImage(sp.day, -sp.ox, -sp.oy, sp.w, sp.h);
        if (night > 0.01) { ctx.globalAlpha *= night; ctx.drawImage(sp.night, -sp.ox, -sp.oy, sp.w, sp.h); ctx.globalAlpha = view.overlay ? 0.34 : 1; }
        Art.anim(ctx, q, t, extra);
        if (q.upg > 0) { for (const [u, v] of [[0.1, o.h - 0.1], [o.w - 0.1, o.h - 0.1], [o.w - 0.1, 0.1]]) Art.seg(ctx, P(u, v), P(u, v, 34), '#f0b73c', 2); Art.seg(ctx, P(0.1, o.h - 0.1, 30), P(o.w - 0.1, o.h - 0.1, 30), '#f0b73c', 1.6); Art.seg(ctx, P(o.w - 0.1, o.h - 0.1, 30), P(o.w - 0.1, 0.1, 30), '#f0b73c', 1.6); for (let i = 0; i < 5; i++) { const kk = (t * 2 + i / 5) % 1; Art.ellipse(ctx, ...P(o.w / 2 + Math.cos(i * 9) * kk, o.h - 0.1, 30 + kk * 12), 1.5, 1.5, `rgba(255,235,120,${1 - kk})`); } }
        if (q.flooded > 0) { Art.flat(ctx, -0.12, -0.12, o.w + 0.24, o.h + 0.24, 4 + Math.sin(t * 2 + q.id), 'rgba(58,128,160,.55)', 'rgba(215,240,250,.7)'); }
      }
      ctx.restore();
      const top = P(o.x + o.w / 2, o.y + o.h / 2, q.build > 0 ? 62 : Art.HEIGHT[q.type] * 0.9);
      if (q.build > 0) badges.push({ bar: 1 - q.build / d.hours, col: '#ffd24d', x: top[0], y: top[1], b: q });
      else {
        if (q.upg > 0) badges.push({ bar: 1 - q.upg / (8 + q.level * 4), col: '#6fe38a', x: top[0], y: top[1] - 8, b: q });
        let kind = null;
        const needsPipe = !['recharge', 'pollution'].includes(q.type);
        if (needsPipe && !q.pwater) kind = 'nopipe';
        else if (q.flooded > 0) kind = 'flood';
        else if (q.need > 0 && q.sat < 0.7) kind = 'dry';
        else if (q.cond < 45) kind = 'repair';
        else if (!q.psewer && (d.kind === 'home' || d.kind === 'civic' || q.type === 'stp' || q.type === 'recycler')) kind = 'nosewer';
        if (kind) badges.push({ kind, x: top[0], y: top[1], b: q });
      }
    }
    for (const key in s.leaks) { const l = s.leaks[key]; if (!l.seen) continue; const o = OFF[l.kind], [x, y] = P((l.i % N) + o, ((l.i / N) | 0) + o, 26); badges.push({ kind: l.kind === 'pipe' ? 'leak' : 'sleak', x, y, leak: key }); }

    if (view.preview) drawPreview(s, t);
    const bs = Math.max(0.85, Math.min(2, 0.95 / cam.z));
    for (const m of badges) { if (m.kind) badge(ctx, m.x, m.y, m.kind, t, bs); else bar(ctx, m.x, m.y, m.bar, m.col, bs); }
    if (view.mark && t < view.mark.until) {
      const m = view.mark;
      for (let i = 0; i < 3; i++) { const kk = (t * 0.9 + i / 3) % 1; Art.ellipse(ctx, ...P(m.u, m.v), 20 + kk * 90, 10 + kk * 45, null, `rgba(255,224,70,${1 - kk})`, 3.5); }
      const [x, y] = P(m.u, m.v, m.h + 12 + Math.abs(Math.sin(t * 5)) * 14);
      Art.poly(ctx, [[x - 8, y - 30], [x + 8, y - 30], [x + 8, y - 15], [x + 17, y - 15], [x, y + 3], [x - 17, y - 15], [x - 8, y - 15]], '#ffd83d', '#6b4a00', 2.2);
    }
    drawWeather(s, t, night, drought);
    drawMini(s, t);
  }

  function outline(sel, stroke, fill, s) {
    let x, y, w = 1, h = 1;
    if (sel.kind === 'b') { const q = s.buildings.find(b => b.id === sel.id); if (!q) return; [w, h] = Sim.DEFS[q.type].size; x = q.x; y = q.y; }
    else { x = sel.x; y = sel.y; }
    Art.flat(ctx, x - 0.06, y - 0.06, w + 0.12, h + 0.12, 0, fill);
    ctx.setLineDash([9, 5]); ctx.lineDashOffset = -performance.now() / 55; Art.poly(ctx, [P(x - 0.1, y - 0.1), P(x + w + 0.1, y - 0.1), P(x + w + 0.1, y + h + 0.1), P(x - 0.1, y + h + 0.1)], null, stroke, 2.6); ctx.setLineDash([]);
  }
  function drawPreview(s, t) {
    const p = view.preview;
    if (p.type) {
      const [w, h] = Sim.DEFS[p.type].size;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) Art.flat(ctx, p.x + i + 0.04, p.y + j + 0.04, 0.92, 0.92, 0, p.ok ? 'rgba(80,240,120,.5)' : 'rgba(250,70,60,.5)', '#fff');
      const sp = Art.sprite(p.type, 1, 0, false), [x, y] = P(p.x, p.y);
      ctx.globalAlpha = 0.72; ctx.drawImage(sp.day, x - sp.ox, y - sp.oy, sp.w, sp.h); ctx.globalAlpha = 1;
    } else if (p.tiles) {
      for (const [x, y, ok] of p.tiles) Art.flat(ctx, x + 0.08, y + 0.08, 0.84, 0.84, 1, ok ? (p.bad ? 'rgba(250,90,60,.6)' : 'rgba(110,255,170,.55)') : 'rgba(255,255,255,.22)', '#fff');
    }
  }

  function drawWeather(s, t, night, drought) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // drifting cloud shadows
    const n = s.rain ? 9 : drought ? 0 : 4;
    for (let i = 0; i < n; i++) {
      const span = 4200, wx = ((t * (14 + i * 3) + i * 977) % span) - span / 2, wy = 150 + ((i * 613) % 1100);
      const [x, y] = toScreen(wx, wy), rx = 300 * cam.z, ry = 120 * cam.z;
      if (x + rx < 0 || x - rx > W || y + ry < 0 || y - ry > H) continue;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx); g.addColorStop(0, s.rain ? 'rgba(18,36,58,.2)' : 'rgba(20,50,40,.13)'); g.addColorStop(1, 'rgba(20,40,50,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (drought) {
      ctx.fillStyle = `rgba(255,150,40,${0.11 * (1 - night)})`; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { const x = (hash(i, 8) * W + t * (30 + i)) % W, y = hash(i, 9) * H + Math.sin(t + i) * 12; ctx.fillStyle = 'rgba(240,205,130,.45)'; ctx.fillRect(x, y, 2.5, 1.5); }
    }
    const dawn = night > 0.05 && night < 0.9 ? Math.sin(night * Math.PI) : 0;
    if (dawn) { ctx.fillStyle = `rgba(255,128,70,${dawn * 0.13})`; ctx.fillRect(0, 0, W, H); }
    if (s.rain) {
      const amt = { light: 0.35, moderate: 0.65, heavy: 1 }[s.rain.type];
      ctx.fillStyle = `rgba(30,52,82,${0.1 + amt * 0.17})`; ctx.fillRect(0, 0, W, H);
      const count = Math.round(W * H / 5200 * amt * (reduced ? 0.25 : 1));
      ctx.strokeStyle = 'rgba(200,230,255,.55)'; ctx.lineWidth = 1.1; ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const sp = 650 + hash(i, 11) * 350, y = (hash(i, 12) * (H + 60) + t * sp) % (H + 60) - 30, x = ((hash(i, 13) * (W + 200) - t * 130) % (W + 200) + W + 200) % (W + 200) - 100;
        ctx.moveTo(x, y); ctx.lineTo(x - 3.5, y + 11 + amt * 7);
      }
      ctx.stroke();
      if (s.rain.type === 'heavy' && !reduced) { const f = (t % 6.5); if (f < 0.07 || (f > 0.16 && f < 0.2)) { ctx.fillStyle = 'rgba(235,245,255,.28)'; ctx.fillRect(0, 0, W, H); } }
    } else if (night < 0.4 && !reduced) {
      if (birds.length < 1 && Math.random() < 0.004) birds.push({ x: -40, y: 100 + Math.random() * H * 0.5, v: 55 + Math.random() * 30 });
      for (const bd of birds) { bd.x += bd.v / 60; ctx.strokeStyle = 'rgba(30,40,50,.75)'; ctx.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const x = bd.x - i * 15 - (i % 2) * 4, y = bd.y + (i % 2 ? 9 : -3) * Math.ceil(i / 2), f = Math.sin(t * 9 + i) * 3; ctx.beginPath(); ctx.moveTo(x - 5, y - f); ctx.quadraticCurveTo(x - 2, y - 2, x, y); ctx.quadraticCurveTo(x + 2, y - 2, x + 5, y - f); ctx.stroke(); } }
      if (birds.length && birds[0].x > W + 90) birds.shift();
    }
  }

  /* ---------- minimap ---------- */
  let miniAt = 0;
  function drawMini(s, t) {
    if (!mini || t - miniAt < 0.2 || mini.offsetParent === null) return; miniAt = t;
    const c = mini.getContext('2d'), mw = mini.width, mh = mini.height, k = mw / (N * 64);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#24503a'; c.fillRect(0, 0, mw, mh);
    c.setTransform(k, 0, 0, mh / (N * 32), mw / 2, 0);
    Art.poly(c, [P(0, 0), P(N, 0), P(N, N), P(0, N)], '#74b34f');
    for (let y = 0; y < N; y++) { const m = Sim.riverCenter(y); Art.flat(c, m - 1, y, 3, 1.1, 0, s.pollution > 50 ? '#7d7a3c' : '#2f9fd9'); }
    for (let i = 0; i < N * N; i++) if (s.road[i]) Art.flat(c, i % N, (i / N) | 0, 1.15, 1.15, 0, '#e6dcc0');
    for (const q of s.buildings) { const [w, h] = Sim.DEFS[q.type].size, kd = Sim.DEFS[q.type].kind; Art.flat(c, q.x, q.y, w, h, 0, q.need > 0 && q.sat < 0.7 ? '#ff3b30' : kd === 'home' ? '#d0533f' : kd === 'farm' ? '#8a5e38' : kd === 'civic' ? '#ffffff' : '#134e8a'); }
    for (const key in s.leaks) if (s.leaks[key].seen && Math.sin(t * 8) > -0.3) { const i = s.leaks[key].i; Art.ellipse(c, ...P(i % N, (i / N) | 0), 46, 30, '#ff2d2d', '#fff', 10); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(W, H);
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(x0 * k + mw / 2, y0 * mh / (N * 32), (x1 - x0) * k, (y1 - y0) * mh / (N * 32));
  }
  function miniJump(fx, fy) { cam.tx = (fx - 0.5) * N * 64; cam.ty = fy * N * 32; cam.anchor = null; }

  /* ---------- picking ---------- */
  function pick(s, sx, sy) {
    const [wx, wy] = toWorld(sx, sy), bs = Math.max(0.85, Math.min(2, 0.95 / cam.z));
    for (let i = badges.length - 1; i >= 0; i--) { const m = badges[i]; if (m.kind && Math.hypot(wx - m.x, wy - (m.y - 17 * bs)) < 15 * bs) return m.leak ? { kind: 'leak', key: m.leak } : { kind: 'b', id: m.b.id }; }
    for (const key in s.leaks) { const l = s.leaks[key]; if (!l.seen) continue; const o = OFF[l.kind], [x, y] = P((l.i % N) + o, ((l.i / N) | 0) + o); if (Math.hypot((wx - x) / 1.8, wy - y) < 12) return { kind: 'leak', key }; }
    for (let i = sorted.length - 1; i >= 0; i--) {
      const o = sorted[i]; if (!o.b || !s.buildings.includes(o.b)) continue;
      const q = o.b; const [lx, ly] = P(q.x, q.y);
      if (q.build > 0) continue;
      const sp = Art.sprite(q.type, q.level, q.variant, q.type === 'farm' && q.sat < 0.65);
      const px = (wx - lx + sp.ox) * Art.SS, py = (wy - ly + sp.oy) * Art.SS;
      if (px < 0 || py < 0 || px >= sp.day.width || py >= sp.day.height) continue;
      if (sp.day.getContext('2d').getImageData(px | 0, py | 0, 1, 1).data[3] > 120) {
        // a tap on a visible line beside a plot selects the line, not the plot
        const t = tileAt(sx, sy); if (Sim.inMap(t.x, t.y) && (s.pipe[idx(t.x, t.y)] || s.sewer[idx(t.x, t.y)]) && Sim.DEFS[q.type].kind === 'farm') break;
        return { kind: 'b', id: q.id };
      }
    }
    const t = tileAt(sx, sy);
    if (!Sim.inMap(t.x, t.y)) return null;
    const q = Sim.buildingAt(s, t.x, t.y); if (q) return { kind: 'b', id: q.id };
    const k = idx(t.x, t.y);
    if (s.pipe[k] || s.sewer[k] || s.drain[k] || s.road[k]) return { kind: 'tile', x: t.x, y: t.y };
    if (Sim.isWater(t.x, t.y)) return { kind: 'river', x: t.x, y: t.y };
    return null;
  }

  return { init, resize, cam, view, pan, zoomBy, focus, home, update, draw, tileAt, pick, miniJump, toScreen, nightness, setReducedMotion, invalidate: () => { groundKey = ''; sortKey = ''; linesKey = ''; lines = null; cars.length = 0; people.length = 0; }, size: () => [W, H] };
})();
