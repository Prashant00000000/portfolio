// What the shadows show. Every drawing uses a 100 x 100 box (w: wider ones) and is cut into rows of bricks.
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const poly = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
const cut = (c, f) => { c.globalCompositeOperation = 'destination-out'; f(); c.globalCompositeOperation = 'source-over'; };
const line = (c, w, ...p) => { c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
const text = (c, t, x, y, size, w) => { c.font = `900 ${size}px "Big Shoulders Display", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(x, y); if (w) c.scale(w / c.measureText(t).width, 1); c.fillText(t, 0, 0); c.restore(); };

// rows: how many rows of bricks; size: height on the wall
export const SHAPES = {
  name: { w: 250, h: 62, rows: 18, size: 2.7, draw: c => text(c, 'PRASHANT', 125, 35, 84, 246) },
  code: { w: 150, rows: 27, size: 3.8, draw: c => { line(c, 13, [42, 18], [10, 50], [42, 82]); line(c, 13, [108, 18], [140, 50], [108, 82]); line(c, 13, [88, 8], [62, 92]); } },
  house: { w: 118, draw: c => { poly(c, [59, 2], [116, 48], [2, 48]); c.fillRect(86, 6, 12, 30); c.fillRect(14, 46, 90, 52); cut(c, () => { c.fillRect(50, 62, 20, 36); c.fillRect(24, 58, 17, 17); c.fillRect(79, 58, 17, 17); dot(c, 59, 31, 7); }); c.fillRect(31, 58, 3, 17); c.fillRect(24, 65, 17, 3.5); c.fillRect(86, 58, 3, 17); c.fillRect(79, 65, 17, 3.5); } },
  calendar: { w: 104, draw: c => { rr(c, 4, 12, 96, 86, 9); rr(c, 22, 1, 10, 22, 4); rr(c, 72, 1, 10, 22, 4); cut(c, () => { c.fillRect(12, 34, 80, 56); }); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) if (y !== 1 || x < 1 || x > 3) c.fillRect(17 + x * 15, 39 + y * 17, 9, 11); c.fillRect(31, 54, 41, 15); } },
  rupee: { w: 100, draw: c => { dot(c, 50, 50, 49); cut(c, () => { line(c, 9, [30, 24], [71, 24]); line(c, 9, [30, 41], [71, 41]); c.lineWidth = 9; c.beginPath(); c.moveTo(34, 24); c.lineTo(42, 24); c.arc(42, 40.500, 16.500, -Math.PI / 2, Math.PI / 2); c.lineTo(31, 57); c.stroke(); line(c, 9, [33, 57], [60, 82]); }); } },
  shield: { w: 92, draw: c => { c.beginPath(); c.moveTo(46, 1); c.quadraticCurveTo(66, 15, 90, 16); c.quadraticCurveTo(92, 72, 46, 99); c.quadraticCurveTo(0, 72, 2, 16); c.quadraticCurveTo(26, 15, 46, 1); c.fill(); cut(c, () => { dot(c, 46, 41, 13); poly(c, [41, 46], [51, 46], [56, 73], [36, 73]); }); } },
  pin: { w: 100, draw: c => { dot(c, 50, 34, 32); poly(c, [22, 50], [78, 50], [50, 88]); cut(c, () => dot(c, 50, 34, 14)); c.lineWidth = 6; c.beginPath(); c.ellipse(50, 86, 42, 10, 0, -.7, Math.PI + .7); c.stroke(); } },
  bubble: { w: 122, draw: c => { rr(c, 3, 8, 116, 66, 20); poly(c, [24, 66], [56, 70], [22, 97]); cut(c, () => { [33, 61, 89].forEach(x => dot(c, x, 41, 8.500)); }); } },
  stream: { w: 124, draw: c => { [[0, 84], [0, 112], [0, 62]].forEach(([x, w], i) => rr(c, x + 4, 12 + i * 29, w, 15, 7)); c.fillRect(76, 66, 9, 24); poly(c, [108, 54], [112, 69], [123, 74], [112, 79], [108, 94], [104, 79], [93, 74], [104, 69]); } },
  lens: { w: 100, draw: c => { dot(c, 40, 40, 38); cut(c, () => dot(c, 40, 40, 25)); line(c, 15, [70, 70], [91, 91]); c.fillRect(27, 33, 26, 5); c.fillRect(27, 43, 17, 5); } },
  funnel: { w: 110, draw: c => { [[2, 106], [12, 86], [24, 62]].forEach(([x, w], i) => rr(c, x, 3 + i * 16, w, 10, 5)); poly(c, [36, 52], [74, 52], [62, 68], [48, 68]); rr(c, 34, 76, 42, 21, 6); cut(c, () => c.fillRect(42, 84, 26, 5)); } },
  people: { w: 130, draw: c => { line(c, 5, [65, 24], [22, 62]); line(c, 5, [65, 24], [108, 62]); line(c, 5, [22, 66], [108, 66]); const man = (x, y, s) => { cut(c, () => dot(c, x, y + 6 * s, 21 * s)); dot(c, x, y - 3 * s, 9 * s); c.beginPath(); c.arc(x, y + 25 * s, 16.500 * s, Math.PI, 0); c.fill(); }; man(65, 14, 1.15); man(22, 65, 1.15); man(108, 65, 1.15); } },
  ticks: { w: 132, draw: c => { line(c, 14, [8, 54], [36, 82], [90, 18]); line(c, 14, [64, 76], [71, 82], [124, 18]); } },
  rank: { w: 120, draw: c => { rr(c, 42, 30, 34, 68, 4); rr(c, 4, 52, 34, 46, 4); rr(c, 80, 66, 34, 32, 4); poly(c, [59, 1], [64, 10], [74, 11], [67, 18], [69, 27], [59, 22], [49, 27], [51, 18], [44, 11], [54, 10]); } },
  bell: { w: 96, draw: c => { dot(c, 48, 8, 7); c.beginPath(); c.moveTo(12, 78); c.quadraticCurveTo(22, 64, 20, 44); c.arc(48, 38, 28, Math.PI, 0); c.quadraticCurveTo(74, 64, 84, 78); c.closePath(); c.fill(); rr(c, 5, 74, 86, 9, 4); c.beginPath(); c.arc(48, 86, 11, 0, Math.PI); c.fill(); } },
  cap: { w: 136, draw: c => { poly(c, [68, 8], [134, 38], [68, 68], [2, 38]); c.beginPath(); c.moveTo(34, 58); c.lineTo(68, 74); c.lineTo(102, 58); c.lineTo(102, 80); c.quadraticCurveTo(68, 98, 34, 80); c.closePath(); c.fill(); line(c, 4, [122, 42], [122, 76]); dot(c, 122, 80, 5); poly(c, [118, 82], [126, 82], [129, 97], [115, 97]); } },
  hire: { w: 128, rows: 26, size: 4.2, draw: c => { text(c, 'HIRE', 64, 25, 62, 122); text(c, 'ME', 64, 77, 62, 74); } },
};

// A drawing as bricks: [x, y, w, h] on the wall, middle = 0,0. Big plates fill the inside (they carry the names), thin ones follow the outline
export function bricks(s, rand, small) {
  const W = s.w || 100, H = s.h || 100, rows = Math.round((s.rows || 29) * (small ? .88 : 1)), size = s.size || 4.1, K = 5, c = Object.assign(document.createElement('canvas'), { width: W * K, height: H * K }), g = c.getContext('2d', { willReadFrequently: true });
  g.scale(K, K); g.fillStyle = g.strokeStyle = '#000'; s.draw(g);
  const d = g.getImageData(0, 0, c.width, c.height).data, n = c.width, rh = H / rows, u = size / H, out = [];
  const on = Array.from({ length: rows }, (_, r) => { const y = Math.min(c.height - 1, Math.round((r + .5) * rh * K)); return Uint8Array.from({ length: n + 1 }, (_, x) => x < n && d[(y * n + x) * 4 + 3] > 127 ? 1 : 0); });
  for (const h of [5, 4, 3, 2, 1]) for (const r of Array.from({ length: rows - h + 1 }, (_, i) => i).sort(() => rand() - .5)) {
    const least = h > 1 ? rh * h * 2.35 * K : .8 * K; let a = -1;
    for (let x = 0; x <= n; x++) {
      let ok = x < n; for (let j = 0; ok && j < h; j++) ok = on[r + j][x];
      if (ok && a < 0) a = x;
      if (!ok && a >= 0) {
        let l = a; a = -1; if (x - l < least) continue;
        while (l < x) { let w = Math.round(rh * h * K * (h > 1 ? 2.4 + rand() * 2.6 : 2.6 + rand() * 5)); if (x - l - w < least) w = x - l; for (let j = 0; j < h; j++) on[r + j].fill(0, l, l + w); out.push([((l + w / 2) / K - W / 2) * u, (H / 2 - (r + h / 2) * rh) * u, w / K * u, rh * h * u]); l += w; }
      }
    }
  }
  return out;
}
