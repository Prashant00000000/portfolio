// The cockpit: a model built in code, in metres. The pilot's eye is at (0,0,0) and looks along -z.
// Everything it shows comes from outside: the disk throws moving light and window-frame shadows over the panels,
// the panels mirror the disk, and the glass mirrors the panels.
import * as T from '../vendor/three.module.min.js';
import { fsMat, pass } from './blackhole.js';

const { PI, sin, cos, sqrt, max, min, abs } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
/* the windshield is a plane: A = middle of its lower edge, S = up along the glass, N = towards the pilot */
const gA = V(0, -.205, -1.12), gS = V(0, .7, .5).normalize(), gN = V(0, -.5, .7).normalize(), GW = 1.62, GL = .90, xw = s => .80 - .36 * s;
const f3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
export const GLASS_GL = `const vec3 gA=${f3(gA)}, gS=${f3(gS)}, gN=${f3(gN)}; uniform float uKx;
vec2 glassUV(vec3 eye, vec3 d){ float k=dot(d,gN), t=k<-.02?dot(gA-eye,gN)/k:9.; vec3 q=eye+d*t-gA; return vec2(q.x/(${GW.toFixed(2)}*uKx)+.5,dot(q,gS)/${GL.toFixed(2)}); }
// when each of the two cracks reaches this spot
vec2 crackT(vec2 g){ vec2 p=g*vec2(${GW.toFixed(2)},${GL.toFixed(2)}); return vec2(.03+length(p-vec2(1.10,.50))*.62,.50+length(p-vec2(.42,.62))*.55); }`;

/* ---------- one painted sheet for every surface: 2048 px = 1.84 m. Rows: instrument panel, glare shield, window struts, side panels ---------- */
const AW = 2048, AH = 1024, AM = 1.84, PX = AW / AM, ROW = { face: 0, glare: 384, strut: 704, side: 768 };
const MFD = [[-.545, .040, .33, .128], [-.19, .040, .38, .128], [.215, .040, .33, .128]];   // x, down, width, height on the panel (m)
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function paint(mono) {
  const mk = bg => { const c = document.createElement('canvas'); c.width = AW; c.height = AH; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = bg; x.fillRect(0, 0, AW, AH); x.textBaseline = 'middle'; return x; };
  const g = v => `rgb(${v | 0},${v | 0},${v | 0})`, H = mk(g(120)), C = mk(g(52)), E = mk('#000'), L = mk('#000'), rnd = rng(7);
  const rr = (x, a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };
  const plate = (a, b, w, h, r = 5, up = 16, tint = 0) => {
    rr(H, a - 2.5, b - 2.5, w + 5, h + 5, r + 2); H.fillStyle = g(84); H.fill();
    for (let i = 0; i < 4; i++) { rr(H, a + i * .9, b + i * .9, w - i * 1.8, h - i * 1.8, r); H.fillStyle = g(112 + up * (i + 1) / 4); H.fill(); }
    rr(C, a - 2, b - 2, w + 4, h + 4, r + 2); C.fillStyle = g(12); C.fill(); rr(C, a, b, w, h, r); C.fillStyle = g(44 + tint + rnd() * 9); C.fill();
  };
  const dot = (x, a, b, r, c) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = c; x.fill(); };
  const screw = (a, b, r = 4) => { dot(H, a, b, r + 1.4, g(90)); dot(H, a, b, r, g(134)); dot(C, a, b, r + 1.2, g(20)); dot(C, a, b, r, g(92)); const t = rnd() * 3; for (const [x, c, w] of [[H, g(98), 1.6], [C, g(26), 1.4]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a - cos(t) * r * .8, b - sin(t) * r * .8); x.lineTo(a + cos(t) * r * .8, b + sin(t) * r * .8); x.stroke(); } };
  const text = (s, a, b, px, col = '#8d97a3', al = 'center', x = C, w = 700) => { x.font = `${w} ${px}px ${mono}`; x.textAlign = al; x.fillStyle = col; x.fillText(s, a, b); };
  const vent = (a, b, w, h, n) => { plate(a, b, w, h, 4, 8); for (let i = 0; i < n; i++) { const y = b + 6 + (h - 12) * (i + .5) / n, q = (h - 12) / n * .34; for (const [x, c] of [[H, g(60)], [C, g(8)]]) { rr(x, a + 8, y - q, w - 16, q * 2, q); x.fillStyle = c; x.fill(); } } };
  const X = m => (m + AM / 2) * PX, D = m => m * PX;

  /* instrument panel */
  { const y0 = ROW.face; for (const [a, w] of [[-.915, .335], [-.572, 1.144], [.58, .335]]) plate(X(a), y0 + 3, D(w), 375, 9, 10); }
  const caps = [['PWR', '#7dffb0', 0], ['O2', '#7dffb0', 0], ['HULL', '#7dffb0', 1], ['GRAV', '#ffb066', 1], ['TIDE', '#ffb066', 1], ['HEAT', '#ffb066', 1], ['ICE', '#9fd8ff', 1], ['DRIVE', '#7dffb0', 1], ['COMMS', '#7dffb0', 0], ['CLOCK', '#ffb066', 1], ['NAV', '#7dffb0', 0], ['ABORT', '#3b1512', 1]];
  caps.forEach(([s, c, al], i) => {
    const w = D(.0505), h = D(.0195), a = X(-.352 + i * .0592), b = D(.0105); plate(a, b, w, h, 3, 22, -26);
    E.fillStyle = c; E.globalAlpha = .13; rr(E, a + 2, b + 2, w - 4, h - 4, 2); E.fill(); E.globalAlpha = 1; text(s, a + w / 2, b + h / 2 + 1, 13, c, 'center', E, 700);
    if (al) { rr(L, a + 2, b + 2, w - 4, h - 4, 2); L.fillStyle = g(150); L.fill(); text(s, a + w / 2, b + h / 2 + 1, 13, '#fff', 'center', L, 700); }
  });
  ['ORBIT', 'TIME RATE', 'PILOT PULSE, SEEN FROM EARTH'].forEach((s, i) => {
    const [x, y, w, h] = MFD[i], a = X(x), b = D(y); plate(a - 9, b - 9, D(w) + 18, D(h) + 40, 8, 20, -14);
    rr(H, a, b, D(w), D(h), 5); H.fillStyle = g(96); H.fill(); rr(C, a, b, D(w), D(h), 5); C.fillStyle = g(3); C.fill();
    text(s, a + 9, b + 14, 13, '#ffc48e', 'left', E, 700);
    for (let k = 0; k < 9; k++) { const q = a + 14 + k * (D(w) - 28) / 8; plate(q - 9, b + D(h) + 9, 18, 13, 3, 20, 4); dot(E, q, b + D(h) + 26, 1.5, '#ffb066'); }
  });
  for (const s of [-1, 1]) {
    ['CABIN', 'LIGHTS', 'RCS', 'FUEL', 'VENT', 'BUS A', 'BUS B', 'AUX'].forEach((t, i) => { const a = X(s * (.602 + (i % 4) * .078)), b = D(.030 + (i >> 2) * .072); dot(H, a, b, 10, g(98)); dot(H, a, b, 7.5, g(130)); dot(C, a, b, 9, g(70)); text(t, a, b + D(.031), 12, '#a3adb8'); dot(E, a, b - 21, 2.3, i % 3 ? '#7dffb0' : '#ffb066'); });
    for (let i = 0; i < 3; i++) { const a = X(s * (.64 + i * .1)), b = D(.205); dot(H, a, b, 27, g(96)); dot(C, a, b, 25, g(22)); for (let k = 0; k < 11; k++) { const t = (k / 10 * 1.5 + .75) * PI; C.strokeStyle = '#9aa3ad'; C.lineWidth = 1.6; C.beginPath(); C.moveTo(a + cos(t) * 30, b + sin(t) * 30); C.lineTo(a + cos(t) * 36, b + sin(t) * 36); C.stroke(); } text(['GAIN', 'TRIM', 'DIM'][i], a, b + 45, 12, '#a3adb8'); }
    vent(X(s * .745) - 150, D(.262), 300, 62, 5); for (const u of [.592, .902]) for (const v of [.012, .33]) screw(X(s * u), D(v), 4.6);
  }
  for (let i = 0; i < 24; i++) { const a = X(-.52 + i * .0452), b = D(.235); plate(a - 17, b, 34, 40, 4, 22, i % 5 === 0 ? 24 : 2); text(String(i + 1).padStart(2, '0'), a, b + 21, 11, '#b8c1cb'); dot(E, a, b + 48, 1.7, i % 4 ? '#ffb066' : '#7dffb0'); }
  text('CAUTION: DO NOT EXCEED TIDAL LIMIT', X(0), D(.305), 13, '#c98a4b');

  /* glare shield: soft matte cover, stitched seams, defrost vents along the glass, the lens that throws the hologram */
  { const y0 = ROW.glare; C.fillStyle = g(30); C.fillRect(0, y0, AW, 320);
    for (let i = 0; i < 26000; i++) { const a = rnd() * AW, b = y0 + rnd() * 262, q = rnd(); H.fillStyle = `rgba(${q > .5 ? 255 : 0},${q > .5 ? 255 : 0},${q > .5 ? 255 : 0},.05)`; H.beginPath(); H.arc(a, b, 1 + rnd() * 1.6, 0, 7); H.fill(); }
    for (let i = 0; i < 9; i++) { const a = 120 + i * 226; if (i !== 4) vent(a - 78, y0 + 62, 156, 34, 3); }
    for (const a of [410, 818, 1230, 1638]) { for (const [x, c, w] of [[H, g(86), 4], [C, g(12), 3]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a, y0); x.lineTo(a, y0 + 262); x.stroke(); } for (let b = y0 + 6; b < y0 + 260; b += 9) for (const d of [-7, 7]) { H.fillStyle = g(142); H.fillRect(a + d - 1.2, b, 2.4, 5.5); C.fillStyle = g(74); C.fillRect(a + d - 1, b, 2, 5.5); } }
    for (const [x, c, w] of [[H, g(90), 3], [C, g(14), 2.4]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(0, y0 + 212); x.lineTo(AW, y0 + 212); x.stroke(); } for (let a = 4; a < AW; a += 11) { H.fillStyle = g(142); H.fillRect(a, y0 + 219, 6.5, 2.4); C.fillStyle = g(74); C.fillRect(a, y0 + 219, 6.5, 2); }
    const cx = AW / 2, cy = y0 + 138; plate(cx - 74, cy - 46, 148, 92, 16, 22, -8); dot(H, cx, cy, 34, g(92)); dot(H, cx, cy, 27, g(126)); dot(C, cx, cy, 34, g(8)); dot(C, cx, cy, 27, g(18)); E.strokeStyle = '#ffb878'; E.lineWidth = 3; E.beginPath(); E.arc(cx, cy, 30, 0, 7); E.stroke(); E.globalAlpha = .55; dot(E, cx, cy, 9, '#ffd9b0'); E.globalAlpha = 1; for (const a of [-62, 62]) for (const b of [-35, 35]) screw(cx + a, cy + b, 3.4); }

  /* struts: long cover plates, bolts, stencils */
  { const y0 = ROW.strut; C.fillStyle = g(40); C.fillRect(0, y0, AW, 64); for (let i = 0; i < 6; i++) { const a = i * 342 + 4; plate(a, y0 + 17, 332, 30, 4, 14, rnd() * 8); for (const u of [14, 118, 222, 318]) screw(a + u, y0 + 32, 3.4); for (let k = 0; k < 12; k++) { screw(a + 8 + k * 29, y0 + 6, 2); screw(a + 8 + k * 29, y0 + 58, 2); } }
    text('NO HANDHOLD', 530, y0 + 32, 11, '#c98a4b'); text('SEAL 04', 1238, y0 + 32, 11, '#8d97a3'); text('INSPECT GLASS', 1560, y0 + 32, 11, '#8d97a3'); }

  /* side walls and roof: equipment covers */
  { const y0 = ROW.side; let a = 6; while (a < AW - 60) { const w = min(120 + rnd() * 240, AW - a - 6); if (rnd() < .3) vent(a, y0 + 6, w, 118, 7); else { plate(a, y0 + 6, w, 118, 7, 18); for (const u of [12, w - 12]) for (const v of [18, 112]) screw(a + u, y0 + v, 4); if (rnd() < .6) { plate(a + 26, y0 + 36, w * .4, 46, 4, 18, 8); text(['O2 SUPPLY', 'BUS 2', 'COOLANT', 'PWR CELL', 'FILTER', 'MED KIT'][rnd() * 6 | 0], a + 26 + w * .2, y0 + 60, 12, '#a3adb8'); } } a += w + 6; }
    a = 6; while (a < AW - 60) { const w = min(90 + rnd() * 160, AW - a - 6); plate(a, y0 + 132, w, 118, 7, 14); if (rnd() < .5) for (let k = 0; k < 4; k++) { dot(E, a + 20 + k * 15, y0 + 236, 2, rnd() < .7 ? '#7dffb0' : '#ffb066'); } for (let k = 0; k < w / 34 - 1; k++) { dot(H, a + 24 + k * 34, y0 + 178, 9, g(96)); dot(H, a + 24 + k * 34, y0 + 178, 6, g(136)); dot(C, a + 24 + k * 34, y0 + 178, 8, g(70)); } a += w + 6; } }

  /* scratches and dirt */
  for (let i = 0; i < 520; i++) { const a = rnd() * AW, b = rnd() * AH, l = 8 + rnd() * 46, t = rnd() * PI; C.strokeStyle = `rgba(190,195,205,${.05 + rnd() * .14})`; C.lineWidth = .7; C.beginPath(); C.moveTo(a, b); C.lineTo(a + cos(t) * l, b + sin(t) * l); C.stroke(); }

  /* height -> normals; worn edges get lighter and smoother */
  const h = H.getImageData(0, 0, AW, AH).data, c = C.getImageData(0, 0, AW, AH).data, e = E.getImageData(0, 0, AW, AH).data, l = L.getImageData(0, 0, AW, AH).data, n = new Uint8Array(AW * AH * 4), m = new Uint8Array(AW * AH * 4);
  for (let y = 0; y < AH; y++) {
    const yu = max(y - 1, 0) * AW, yd = min(y + 1, AH - 1) * AW, y3 = max(y - 3, 0) * AW, y4 = min(y + 3, AH - 1) * AW, y0 = y * AW;
    for (let x = 0; x < AW; x++) {
      const i = y0 + x, o = i * 4, xl = x ? x - 1 : 0, xr = x < AW - 1 ? x + 1 : x, nx = (h[(y0 + xl) * 4] - h[(y0 + xr) * 4]) * .045, ny = (h[(yu + x) * 4] - h[(yd + x) * 4]) * .045, k = 127 / sqrt(nx * nx + ny * ny + 1);
      const edge = max(0, 4 * h[o] - h[(y3 + x) * 4] - h[(y4 + x) * 4] - h[(y0 + max(x - 3, 0)) * 4] - h[(y0 + min(x + 3, AW - 1)) * 4]) * .004, al = min(255, c[o] + min(edge, .5) * 90);
      n[o] = 128 + nx * k; n[o + 1] = 128 + ny * k; n[o + 2] = max(30, min(255, (al < 6 ? 34 : y > ROW.glare && y < ROW.strut ? 196 : 138) - min(edge, .6) * 90 + (c[o + 1] - 60) * .1)); n[o + 3] = l[o];
      m[o] = e[o]; m[o + 1] = e[o + 1]; m[o + 2] = e[o + 2]; m[o + 3] = al;
    }
  }
  const tex = (d, an) => { const t = new T.DataTexture(d, AW, AH, T.RGBAFormat, T.UnsignedByteType); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = an; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t; };
  return { n: tex(n, 4), e: tex(m, 4) };
}

/* ---------- geometry ---------- */
class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.i = []; }
  // a grid of points; normals are smooth across soft angles and split at hard edges
  loft(rows, uv, mat, crease = .75) {
    const R = rows.length, C = rows[0].length, F = [], a = V(0, 0, 0), b = V(0, 0, 0);
    for (let r = 0; r < R - 1; r++) { F[r] = []; for (let c = 0; c < C - 1; c++) { a.subVectors(rows[r + 1][c + 1], rows[r][c]); b.subVectors(rows[r + 1][c], rows[r][c + 1]); F[r][c] = V(0, 0, 0).crossVectors(a, b).normalize(); } }
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) {
      const k = this.p.length / 3, f = F[r][c];
      for (const [dr, dc] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        const pr = r + dr, pc = c + dc, n = V(0, 0, 0), P = rows[pr][pc]; for (const [i, j] of [[pr - 1, pc - 1], [pr - 1, pc], [pr, pc - 1], [pr, pc]]) { const q = F[i] && F[i][j]; if (q && q.dot(f) > crease) n.add(q); }
        n.normalize(); this.p.push(P.x, P.y, P.z); this.n.push(n.x, n.y, n.z); this.u.push(...uv(pr, pc, P)); this.m.push(mat);
      }
      this.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  // a tapered round bar with a closed end
  bar(a, b, r0, r1, seg, uv, mat) {
    const d = V(0, 0, 0).subVectors(b, a).normalize(), s = V(0, 0, 0).crossVectors(d, abs(d.y) < .9 ? V(0, 1, 0) : V(1, 0, 0)).normalize(), t = V(0, 0, 0).crossVectors(d, s), ring = (o, r) => Array.from({ length: seg + 1 }, (_, i) => o.clone().addScaledVector(s, cos(i / seg * 2 * PI) * r).addScaledVector(t, sin(i / seg * 2 * PI) * r));
    this.loft([ring(a, r0), ring(b, r1), ring(b.clone().addScaledVector(d, r1 * .35), r1 * .55), ring(b.clone().addScaledVector(d, r1 * .42), 0)], () => uv, mat, .5);
  }
  sweep(path, bdir, prof, uv, mat) {
    let L = 0; const len = path.map((p, i) => i ? L += p.distanceTo(path[i - 1]) : 0), rows = path.map((p, i) => { const t = V(0, 0, 0).subVectors(path[min(i + 1, path.length - 1)], path[max(i - 1, 0)]).normalize(), b = (bdir.isVector3 ? bdir : bdir(i)).clone().addScaledVector(t, -bdir_dot(bdir, i, t)).normalize(), a = V(0, 0, 0).crossVectors(t, b); return prof.map(q => p.clone().addScaledVector(a, q[0]).addScaledVector(b, q[1])); });
    let W = 0; const wid = prof.map((q, i) => i ? W += Math.hypot(q[0] - prof[i - 1][0], q[1] - prof[i - 1][1]) : 0); this.loft(rows, (r, c) => uv(len[r], wid[c] / W), mat, .8);
  }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('aM', new T.Float32BufferAttribute(this.m, 1)); g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); return g; }
}
const bdir_dot = (b, i, t) => (b.isVector3 ? b : b(i)).dot(t);
const wrap = x => .20 * x * x;                                                        // the dash curves round the pilot
const FACE = { y: -.203, z: -.915, dy: -.797, dz: .604 }, facePt = (x, v, h = 0) => V(x, FACE.y + FACE.dy * v + h * .604, FACE.z + FACE.dz * v + h * .797 + wrap(x));

function model() {
  const b = new Build(), N = 40, xs = Array.from({ length: N + 1 }, (_, i) => (i / N * 2 - 1) * .92), U = x => (x + AM / 2) / AM;
  // glare shield and the lip above the instruments
  const gl = [[-.214, -1.17], [-.206, -1.10], [-.193, -1.01], [-.183, -.93], [-.1785, -.885], [-.1775, -.872], [-.1795, -.862], [-.184, -.8555], [-.1895, -.856], [-.193, -.862], [-.197, -.885], [-.203, -.915]];
  let W = 0; const w = gl.map((q, i) => i ? W += Math.hypot(q[0] - gl[i - 1][0], q[1] - gl[i - 1][1]) : 0);
  b.loft(xs.map(x => gl.map(q => V(x, q[0], q[1] + wrap(x)))), (r, c) => [U(xs[r]), (ROW.glare + 2 + w[c] / W * 316) / AH], 1, .6);
  // the panel itself, then the dark space under it
  const fv = [0, .06, .12, .18, .24, .30, .3726]; b.loft(xs.map(x => fv.map(v => facePt(x, v))), (r, c) => [U(xs[r]), fv[c] / .3726 * 383 / AH], 2);
  const lo = [[-.5, -.690], [-.52, -.62], [-.62, -.60], [-1.1, -.55]]; b.loft(xs.map(x => lo.map(q => V(x, q[0], q[1] + wrap(x)))), () => [.01, .77], 0);
  // window frame
  const pr = [[-.034, -.004], [-.034, .012], [-.026, .040], [-.017, .048], [.017, .048], [.026, .040], [.034, .012], [.034, -.004]], sv = (o, k = 1) => (l, v) => [(l * k + o) / AM, (ROW.strut + 1 + v * 62) / AH];
  for (const s of [-1, 1]) {
    const P = Array.from({ length: 12 }, (_, i) => { const t = -.03 + i / 11 * .93; return gA.clone().addScaledVector(gS, t).add(V(s * xw(t), 0, 0)); }); b.sweep(P, gN, pr, sv(s > 0 ? .02 : .95), 0);
    b.sweep(P, gN, [[-s * .0338, .0172], [-s * .0352, .0180], [-s * .0352, .0205], [-s * .0338, .0213]], (l) => [.5, .5], 3);                                    // light strip on the inner side
    const sill = [V(s * .80, -.216, -1.13), V(s * .93, -.224, -.86), V(s * 1.01, -.232, -.5), V(s * 1.04, -.24, -.1), V(s * 1.05, -.24, .4)]; b.sweep(sill, V(0, 1, 0), pr, sv(.4), 0);
    const rail = [V(s * .485, .505, -.61), V(s * .60, .535, -.30), V(s * .65, .55, .05), V(s * .66, .55, .4)]; b.sweep(rail, V(0, -1, 0), pr.map(q => [q[0] * 1.2, q[1]]), sv(.1), 0);
    const wl = [0, .35, .7, 1]; b.loft(sill.map(p => wl.map(t => V(p.x - s * (.02 + .10 * t), p.y - .01 - t * .75, p.z))), (r, c) => [(r * .3 + (s > 0 ? .1 : .6)) % 4, (ROW.side + 4 + wl[c] * 248) / AH], 0);
  }
  const top = gA.clone().addScaledVector(gS, .872); b.sweep([-1, -.5, 0, .5, 1].map(t => V(t * xw(.872), top.y, top.z)), gN, pr.map(q => [q[0] * 1.35, q[1] * 1.15]), sv(.6), 0);
  const rz = [-.60, -.42, -.2, .05, .4]; b.loft(rz.map((z, i) => Array.from({ length: 9 }, (_, k) => { const t = k / 4 - 1; return V(t * (.50 + .16 * i / 4), .575 + .03 * i / 4 - .05 * t * t, z); })), (r, c) => [c / 8 * .7 + .1, (ROW.side + 4 + r / 4 * 248) / AH], 0);
  // switches, knobs and guards standing on the panel
  const at = (x, v) => [U(x), v / .3726 * 383 / AH], met = [.31, .7], r = rng(3), fn = V(0, .604, .797);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const x = s * (.602 + (i % 4) * .078), v = .030 + (i >> 2) * .072, up = r() < .6 ? 1 : -1, a = facePt(x, v, .001), e = facePt(x, v - up * .0085, .020); b.bar(a, facePt(x, v, .005), .0062, .0056, 6, met, 5); b.bar(facePt(x, v, .004), e, .0017, .0029, 7, met, 5); }
    for (let i = 0; i < 3; i++) { const x = s * (.64 + i * .1), a = facePt(x, .205, 0), e = facePt(x, .205, .016); b.bar(a, e, .0165, .0145, 18, [.05, .75], 0); b.bar(facePt(x + .006 * (r() - .5), .198, .015), facePt(x, .1935, .0175), .0012, .0012, 5, met, 5); }
  }
  for (let i = 0; i < 6; i++) { const x = -.565 + (i > 2 ? 1.13 : 0), v = .06 + (i % 3) * .05; b.bar(facePt(x, v - .014, .0085), facePt(x, v + .014, .0085), .0019, .0019, 6, met, 5); for (const q of [-.014, .014]) b.bar(facePt(x, v + q, 0), facePt(x, v + q, .0085), .0019, .0019, 6, met, 5); }
  return b.geo();
}

/* ---------- the glass itself: how it cracks, frosts over and gets scratched ---------- */
function glassTextures(R) {
  // cracks: rg = how each piece of broken glass is tilted, b = lines of the first crack, a = lines of the second
  const rt = new T.WebGLRenderTarget(2048, 1152, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 });
  const m = fsMat({}, `precision highp float; varying vec2 vU;
    float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y)-.5; }
    // angle (in sectors) of crack number id at radius r: straight pieces with sudden small turns
    float ray(float id, float r, float seed){ float k=r/.055+h1(id+seed*2.)*.7, i=floor(k), f=k-i; return id+.5+(h1(id+seed)-.5)*.62+mix(h2(vec2(id,i)+seed)-.5,h2(vec2(id,i+1.)+seed)-.5,f)*.42*smoothstep(.0,.05,r)/(1.+r*5.); }
    float len(float id, float seed, float R0){ float q=h1(id*3.7+seed); return R0*(.16+.95*q*q); }
    float rad(float id, float j, float seed){ return .0085*pow(1.78,j)*(1.+.62*(h2(vec2(id*1.7,j)+seed)-.5)); }
    vec4 star(vec2 p, vec2 c, float seed, float N, float R0){
      vec2 d=p-c; float r=length(d), u=(atan(d.y,d.x)/6.2831853+.5)*N, best=9., amp=0., lo=-9., hi=9., il=0., ir=0.;
      for(float i=-2.;i<=2.;i+=1.){ float raw=floor(u)+i, id=mod(raw,N), k=ray(id,r,seed)+raw-id-u, q=abs(k)*6.2831853/N*r, L=len(id,seed,R0); if(k<=0.&&k>lo){ lo=k; il=id; } if(k>0.&&k<hi){ hi=k; ir=id; }
        if(r<L){ float w=mix(.0011,.00042,r/L), v=smoothstep(w+.0005,w*.35,q)*(1.-.55*r/L); if(v>amp) amp=v; best=min(best,q); }
        // forks: a second crack leaves the first one
        float s0=L*(.25+.4*h1(id*5.3+seed)), sl=(h1(id*9.1+seed)-.5)*1.9, e=s0+L*(.18+.35*h1(id*2.9+seed)); if(r>s0&&r<e){ float q2=abs(k*6.2831853/N*r+(r-s0)*sl)/sqrt(1.+sl*sl); amp=max(amp,smoothstep(.0011,.0002,q2)*.75*(1.-(r-s0)/(e-s0)*.8)); } }
      float f=clamp(-lo/max(hi-lo,1e-4),0.,1.), rk=0., web=0.;
      for(float j=0.;j<7.;j+=1.){ float a=rad(il,j,seed), b=rad(ir,j,seed), k=1./mix(1./a,1./b,f), on=step(.18+.095*j,h2(vec2(il+7.,j)+seed)); web=max(web,on*smoothstep(.0011,.0002,abs(r-k))*(.95-.09*j)*step(k,R0*.7)); if(r>k) rk=j+1.; }
      float line=max(amp,web); line*=.30+1.15*smoothstep(-.26,.30,vn(d*19.+seed*3.)); float core=smoothstep(.0135,.0045,r); line=max(line,core*(.25+.75*h2(floor(d*1500.)+seed)));
      vec2 tilt=(vec2(h2(vec2(il,rk)+seed),h2(vec2(rk+3.,il)+seed))-.5)*smoothstep(R0*.85,R0*.12,r); return vec4(tilt,r,line);
    }
    void main(){ vec2 p=vec2(vU.x*1.62,vU.y*.90); vec4 a=star(p,vec2(1.10,.50),3.,19.,.62), b=star(p,vec2(.42,.62),11.,18.,.86); gl_FragColor=vec4((.03+a.z*.62<.50+b.z*.55?a.xy:b.xy)+.5,a.w*step(a.z,.66),b.w); }`);
  pass(R, m, rt); R.setRenderTarget(null); m.dispose();

  // scratches from years of dust: each one only lights up when the light sits at a right angle to it. r = scratch, g = its direction
  const W = 1024, H = 576, c = document.createElement('canvas'), rnd = rng(21); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.lineCap = 'round'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 4600; i++) { const a = rnd() * W, b = rnd() * H, t = rnd() * PI, l = 5 + rnd() * rnd() * 70, bend = (rnd() - .5) * .3; x.strokeStyle = `rgb(${40 + rnd() * 215 | 0},${t / PI * 255 | 0},0)`; x.lineWidth = .6 + rnd() * .7; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + cos(t + bend) * l * .5, b + sin(t + bend) * l * .5, a + cos(t) * l, b + sin(t) * l); x.stroke(); }
  const sc = new T.CanvasTexture(c); sc.colorSpace = T.NoColorSpace; sc.minFilter = sc.magFilter = T.LinearFilter; sc.generateMipmaps = false; sc.needsUpdate = true;
  // frost: a picture made beforehand. Top half = the ice crystals, bottom half = when the ice reaches each spot
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1), fr = { value: blank }; blank.needsUpdate = true; new T.TextureLoader().load(new URL('./frost.jpg', import.meta.url).href, t => { t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; fr.value = t; });
  return { crack: rt.texture, scratch: sc, frost: fr };
}

const shared = new WeakMap();      // the textures of the cabin are the same in every scene
export async function makeCockpit(R, o) {
  const step = o.step || (async () => {}), kept = shared.get(R) || {}, at = kept.at || (kept.at = paint(o.mono)); shared.set(R, kept); await step(.65); const gt = kept.gt || (kept.gt = glassTextures(R)), group = new T.Group(); await step(.75);
  const U = {
    tNm: { value: at.n }, tEm: { value: at.e }, tDisk: o.tDisk, tN: o.tN, tCr: { value: gt.crack }, tFr: gt.frost, tSc: { value: gt.scratch }, uKx: { value: 1 },
    uVPS: { value: new T.Matrix4() }, uEye: { value: V(0, 0, 0) }, uL: { value: V(0, 0, -1) }, uLC: { value: new T.Color(1, .7, .4) }, uAmb: { value: new T.Color(.012, .014, .02) },
    uAl: { value: 0 }, uT: { value: 0 }, uPow: { value: 1 }, uFrost: { value: 0 }, uCrack: { value: 0 }, uOrb: { value: V(40, 0, 1) }, uTrail: { value: Array.from({ length: 24 }, () => new T.Vector2(99, 99)) }, uPulse: { value: new T.Vector2(0, 1) }, uIce: { value: 1 }, uHud: { value: 1 }, uAsc: { value: -1 }, uVel: { value: -1 }, uRain: { value: 0 }
  };
  const common = `precision highp float; precision highp sampler3D; ${GLASS_GL}
    uniform sampler2D tNm,tEm,tDisk; uniform mat4 uVPS; uniform vec3 uEye,uL,uLC,uAmb; uniform float uAl,uT,uPow,uHud;
    // does light coming from direction l get through the window opening to p? (soft edge: the disk is a wide light)
    float open(vec3 p, vec3 l, float soft){ float k=dot(l,gN); if(k>-.03) return 0.; float t=dot(gA-p,gN)/k; vec3 q=p+l*t-gA; float x=abs(q.x/uKx), s=dot(q,gS), w=soft*(.35+t), e=abs(x-(.80-.36*s)); return smoothstep(-w,w,s+.01)*smoothstep(-w,w,.86-s)*smoothstep(.026-w*.4,.026+w,e)*step(.0,t); }
    float beacon(vec3 p){ vec3 d=p-vec3(0.,.47,-.42); float a=uT*5.2; vec2 q=normalize(d.xz); return uAl*(.20+2.6*pow(max(dot(q,vec2(sin(a),cos(a))),0.),7.))/(1.+dot(d,d)*2.4); }`;
  const solid = new T.Mesh(model(), new T.ShaderMaterial({
    uniforms: U, side: T.DoubleSide, vertexShader: `attribute float aM; varying vec3 vP,vN; varying vec2 vUv; varying float vM; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normalize(mat3(modelMatrix)*(normal/vec3(modelMatrix[0].x*modelMatrix[0].x,1.,1.))); vUv=uv; vM=aM; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: common + `
      uniform vec3 uOrb; uniform float uAsc,uVel; uniform vec2 uTrail[24],uPulse; varying vec3 vP,vN; varying vec2 vUv; varying float vM;
      const vec2 ATL=vec2(${AW}.,${AH}.);
      float ln(float d, float w){ return smoothstep(w+fwidth(d),w,abs(d)); }
      // artificial horizon: pitch, bank, and the ground running by
      vec3 level(vec2 q, float asp){ vec2 p=(q-.5)*vec2(asp,1.); vec3 c=vec3(.010,.008,.006), am=vec3(1.,.55,.20), ice=vec3(.55,.82,1.);
        float cr=cos(uOrb.y), sr=sin(uOrb.y); vec2 e=vec2(p.x*cr+p.y*sr,-p.x*sr+p.y*cr); float y=e.y+uOrb.x*.95; c+=mix(am*.10,ice*.13,smoothstep(-.004,.004,y))+ice*.9*ln(y,.005); float v=y/.15, id=floor(v+.5); if(abs(id)>.5&&abs(id)<5.5) c+=am*.55*ln((v-id)*.15,.0035)*step(abs(e.x),.09+.06*mod(abs(id)+1.,2.));
          if(y<-.02){ float z=.075/-y; c+=am*.22*(ln(fract(z*1.6+uOrb.z)-.5,.045)+ln(fract(e.x*z*4.+.5)-.5,.045))*smoothstep(-.02,-.14,y); } c+=ice*(ln(p.y,.007)*step(.09,abs(p.x))*step(abs(p.x),.23)+smoothstep(.020,.011,length(p)))*1.7; return c; }
      // what lies ahead, seen from the side: the ground, and the height at which the ship will fly over it
      vec3 ahead(vec2 q, float asp){ vec3 c=vec3(.010,.008,.006), am=vec3(1.,.55,.20), ice=vec3(.55,.82,1.); float u=clamp(q.x,0.,1.)*21.98+clamp(uVel,0.,1.), f=fract(u), w=fwidth(q.y)+1e-4; int i=int(u); vec2 a=uTrail[i], b=uTrail[i+1], h=mix(a,b,f); float sl=(b.x-a.x)*22./asp, d=(q.y-h.x)/sqrt(1.+sl*sl);
        c+=am*(.09+.34*exp(d*8.))*step(d,0.)+am*1.25*smoothstep(.012+w,.010,abs(d))+am*.07*(ln(fract(q.x*8.)-.5,.02)+ln(fract(q.y*4.)-.5,.02));
        c+=ice*.75*smoothstep(.008+w,.006,abs(q.y-h.y))*step(.45,fract(q.x*16.-uT*1.5)); float s=length((q-vec2(.035,uTrail[0].y))*vec2(asp,1.)); return c+ice*(smoothstep(.060,.042,s)*2.+.4*exp(-s*s*150.)); }
      // the report of a test run: one square for every test. uOrb: part that is done, the test that fails, how far the damage has spread
      vec3 report(vec2 q, float asp){ vec3 c=vec3(.010,.008,.006); vec2 g=(q-vec2(.035,.075))/vec2(.93,.85)*vec2(18.,7.), id=floor(g), f=abs(fract(g)-.5); if(min(id.x,id.y)<0.||id.x>17.||id.y>6.) return c; float n=(6.-id.y)*18.+id.x, sq=smoothstep(.37,.29,max(f.x,f.y)), on=step(n+.5,uOrb.x*126.), bad=uOrb.z>0.?step(length((id-vec2(mod(uOrb.y,18.),6.-floor(uOrb.y/18.)))*vec2(1.,1.3)),uOrb.z):0.;
        vec3 k=mix(vec3(1.,.55,.20)*.09,vec3(.09,.90,.33)*(.50+1.3*smoothstep(9.,0.,uOrb.x*126.-n)*step(uOrb.x,.995)),on); return c+mix(k,vec3(1.,.07,.04)*(1.05+.35*sin(uT*5.+n*2.4)),bad)*sq; }
      vec3 screen(vec2 q, int k, float asp){    // live pictures on the three displays; q: 0..1, y up
        vec2 p=(q-.5)*vec2(asp,1.); vec3 c=vec3(.010,.008,.006); vec3 am=vec3(1.,.55,.20), ice=vec3(.55,.82,1.);
        if(k==0&&uAsc>2.5){ // the giant star and the skills that circle it; later the shock ring and what it leaves behind
          float r=length(p), fr=fwidth(r); vec3 ro=vec3(1.,.26,.30); if(uOrb.z<=0.){ c+=ro*(smoothstep(uOrb.x+.006,uOrb.x-.006,r)*(.50+.9*smoothstep(uOrb.x*.6,uOrb.x,r))+.20*exp(-max(r-uOrb.x,0.)*22.)); for(int i=0;i<5;i++){ float f=float(i), a=.205+.055*f, w=uOrb.y*pow(.205/a,1.5)+f*2.4; c+=am*.16*smoothstep(.0026+fr,.0026,abs(r-a)); for(int j=0;j<3;j++){ float v=w+float(j)*2.0944; c+=ice*smoothstep(.016,.007,length(p-a*vec2(cos(v),sin(v))))*1.5; } } }
          else { float R=.16*pow(uOrb.z,.4)*1.35; c+=ro*(.9*ln(r-R*1.5,.007)+.35*ln(r-R*1.1,.004)+.18*exp(-abs(r-R*1.5)*14.)*step(r,R*1.5)); c+=ice*smoothstep(.016,.006,r)*1.8; for(int i=0;i<8;i++){ float v=float(i)*.785398+.4+.05*uOrb.z; c+=ice*smoothstep(.014,.006,length(p-R*vec2(cos(v)*1.9,sin(v)*.92)))*smoothstep(1.3,2.2,uOrb.z)*1.3; } }
          float d=length(p-vec2(-.62,0.)); c+=ice*(smoothstep(.024,.014,d)*1.6+ln(d-.028-.06*fract(uT*.8),.004)*(1.-fract(uT*.8))); return c; }
        if(k==0&&uAsc>1.5){ // Saturn and its rings from above, and the straight line across them
          vec2 e=p*380.+vec2(62.,0.); float r=length(e), s=380.; c+=am*(.30*smoothstep(92.,93.,r)*smoothstep(118.,117.,r)+.14*smoothstep(74.5,76.,r)*step(r,92.)+.20*smoothstep(121.5,122.5,r)*smoothstep(137.4,136.5,r)); c+=am*(.10*step(r,60.)+.7*ln((r-60.)/s,.004)); vec2 q=vec2(e.x-uOrb.x,-e.y-uOrb.y); c+=ice*(.8*step(0.,q.y)+.22*step(.5,fract(e.y/16.)))*ln(q.x/s,.0035); float d=length(q)/s; c+=ice*(smoothstep(.030,.018,d)*1.8+ln(d-.03-.07*fract(uT*.8),.004)*(1.-fract(uT*.8))); return c; }
        if(k==0&&uAsc>=0.){ // near the Earth: the ground, the air, and the way up into orbit
          vec2 e=p-vec2(-.35,-2.62); float R=2.35, r=length(e), a=atan(e.x,e.y); c+=ice*(.55*ln(r-R,.006)+.10*exp(-max(r-R,0.)*16.)*step(R,r))+am*.03*step(r,R)*step(.5,fract(a*40.));
          float s=clamp((a+.32)/.80,0.,1.), hp=R+.64*(1.-pow(1.-s,2.6)), on=step(a,-.32+.80*uAsc); c+=(am*.9*on+am*.16*step(.5,fract(a*26.)))*ln(r-hp,.007)*step(-.32,a); float as=-.32+.80*uAsc, rs=R+.64*(1.-pow(1.-uAsc,2.6)), d=length(e-rs*vec2(sin(as),cos(as))); c+=ice*(smoothstep(.030,.018,d)*1.8+ln(d-.03-.07*fract(uT*.8),.004)*(1.-fract(uT*.8))); return c; }
        if(k==0){ // seen from above: horizon, last stable orbit, the disk, and the way we came
          float s=max(uOrb.x*1.18,3.4)*2.05, r=length(p)*s; c+=am*(.05*smoothstep(3.,3.3,r)*smoothstep(13.5,12.,r)+.5*ln((r-3.)/s,.0035)+.25*ln((r-13.5)/s,.003)); c*=smoothstep(.97,1.05,r); c+=vec3(1.,.3,.15)*ln((r-1.)/s,.006);
          float dm=9.; for(int i=0;i<23;i++){ vec2 a=uTrail[i]/s, b=uTrail[i+1]/s; if(b.x>30./s*9.) break; vec2 e=b-a; dm=min(dm,length(p-a-e*clamp(dot(p-a,e)/max(dot(e,e),1e-6),0.,1.))+float(i)*.00015); } c+=ice*.7*smoothstep(.008,.003,dm);
          vec2 sh=uOrb.x*vec2(sin(uOrb.y),cos(uOrb.y))/s*vec2(1.,-1.); float d=length(p-sh); c+=ice*(smoothstep(.028,.018,d)*1.8+ln(d-.028-.05*fract(uT*.8),.003)*(1.-fract(uT*.8))); }
        if(k==1&&uVel>=0.){ // time rate against speed: sqrt(1-v*v), a quarter of a circle
          vec2 g=q*vec2(1.12,1.32)-vec2(.07,.12); float R=length(g); if(g.x>0.&&g.y>0.) c+=am*(ln(R-1.,.010)+.10*step(R,1.)); c+=am*.16*(ln(g.y,.004)+ln(g.x,.002)); c+=am*.05*(ln(fract(g.x*8.)-.5,.02)+ln(fract(g.y*4.)-.5,.02)); vec2 m=vec2(uVel,sqrt(max(1.-uVel*uVel,0.))); float d=length((g-m)*vec2(asp,1.)); c+=ice*(smoothstep(.055,.04,d)*2.2+.5*exp(-d*d*160.)); return c; }
        if(k==1){ // time rate against distance: sqrt(1-1/r), and where we are on it
          vec2 g=q*vec2(1.12,1.32)-vec2(.07,.12); float r=1.+g.x*g.x*24., y=sqrt(max(1.-1./r,0.)), sl=fwidth(y)+1e-4; if(g.x>0.&&g.x<1.) c+=am*(smoothstep(1.6,.6,abs(g.y-y)/max(sl,.012))+.10*step(g.y,y)*step(0.,g.y)); c+=am*.16*(ln(g.y,.004)+ln(g.x,.002)); c+=am*.05*(ln(fract(g.x*8.)-.5,.02)+ln(fract(g.y*4.)-.5,.02));
          vec2 m=vec2(sqrt(max(uOrb.x-1.,0.)/24.),uOrb.z); float d=length((g-m)*vec2(asp,1.)); c+=ice*(smoothstep(.055,.04,d)*2.2+.5*exp(-d*d*160.)); }
        if(k==2){ // heartbeat as Earth would receive it: slower and weaker as time slows, flat at the horizon
          float x=(1.-q.x)*4.2, ph=uPulse.x-x*uPulse.y, b=fract(ph), a=.9*pow(uPulse.y,.6), iv=asp/(4.2*max(uPulse.y,.002)), y=q.y-.36, w=.10*exp(-pow((b-.20)/.035,2.))+.16*exp(-pow((b-.62)/.055,2.)), d=(b>.355&&b<.455)?9.:abs(y-w*a);
          vec2 pa=vec2((.355-b)*iv,-y), pb; pb=vec2((0.378-b)*iv,-0.11*a-y); { vec2 e=pb-pa; d=min(d,length(pa+e*clamp(-dot(pa,e)/max(dot(e,e),1e-6),0.,1.))); } pa=pb; pb=vec2((0.400-b)*iv,0.62*a-y); { vec2 e=pb-pa; d=min(d,length(pa+e*clamp(-dot(pa,e)/max(dot(e,e),1e-6),0.,1.))); } pa=pb; pb=vec2((0.424-b)*iv,-0.20*a-y); { vec2 e=pb-pa; d=min(d,length(pa+e*clamp(-dot(pa,e)/max(dot(e,e),1e-6),0.,1.))); } pa=pb; pb=vec2((0.455-b)*iv,0.00*a-y); { vec2 e=pb-pa; d=min(d,length(pa+e*clamp(-dot(pa,e)/max(dot(e,e),1e-6),0.,1.))); } pa=pb;
          vec3 g=mix(vec3(1.,.25,.15),vec3(.35,1.,.6),smoothstep(.25,.7,uPulse.y)); c+=g*(smoothstep(.020,.006,d)*1.5+.22*exp(-d*24.))*(.25+.75*smoothstep(4.2,0.,x)); c+=am*.05*(ln(fract(q.x*10.)-.5,.03)+ln(fract(q.y*5.)-.5,.03)); }
        return c;
      }
      void main(){
        vec3 V=normalize(uEye-vP), Ng=normalize(vN); if(dot(Ng,V)<0.) Ng=-Ng; float mark=2.+.5*dot(Ng,vec3(.55,.45,.70))+.8/(1.+abs(vP.z));
        if(vM>2.5&&vM<3.5){ float b=.5+.5*sin(uT*7.); vec3 c=mix(vec3(1.,.60,.28)*.55,vec3(1.,.06,.025)*(.25+2.6*b),uAl); gl_FragColor=vec4(c*uPow,3.5); return; }
        vec4 nm=texture2D(tNm,vUv), em=texture2D(tEm,vUv); vec3 dp1=dFdx(vP), dp2=dFdy(vP); vec2 du1=dFdx(vUv), du2=dFdy(vUv); vec3 a=cross(dp2,Ng), b=cross(Ng,dp1), tg=a*du1.x+b*du2.x, bt=a*du1.y+b*du2.y; float iv=inversesqrt(max(max(dot(tg,tg),dot(bt,bt)),1e-12));
        vec2 t=nm.xy*2.-1.; vec3 N=vM>4.5?Ng:normalize(Ng*sqrt(max(1.-dot(t,t),.05))+(tg*t.x+bt*t.y)*iv);
        vec3 c0=vec3(0.), warm0=vec3(1.,.58,.28); float rough=vM>4.5?.28:nm.z, al=vM>4.5?.42:em.a*em.a*1.5, metal=vM>4.5?.85:0., nv=max(dot(N,V),.02); vec3 alb=vec3(.92,.96,1.04)*al;
        // the disk's light, and what the panels mirror of it
        if(vM>.5&&vM<1.5){ float v=smoothstep(.10,.0,abs(vUv.y*ATL.y-664.)/320.); c0=warm0*uPow*.05*v; }
        float vis=open(vP,uL,.055), nl=max(dot(N,uL),0.), wr=max(dot(N,uL)*.75+.25,0.); vec3 H=normalize(uL+V); float nh=max(dot(N,H),0.), lh=max(dot(uL,H),.05), a2=rough*rough+.05; a2*=a2; float dd=nh*nh*(a2-1.)+1.00001; vec3 F0=mix(vec3(.04),alb,metal);
        vec3 c=c0+uLC*vis*(alb*(1.-metal)*wr*.62*wr+(F0+(1.-F0)*pow(1.-lh,5.))*a2/(dd*dd*max(.1,lh*lh)*(rough*4.+2.))*nl);
        vec3 r=reflect(-V,N); vec4 q=uVPS*vec4(r,0.); if(q.w>.02){ vec2 s=q.xy/q.w*.5+.5; vec2 k=smoothstep(vec2(-.12),vec2(.06),s)*smoothstep(vec2(1.12),vec2(.94),s); float fr=.04+.96*pow(1.-nv,5.); c+=textureLod(tDisk,s,1.+rough*6.).rgb*k.x*k.y*open(vP,r,.03)*mix(fr*(1.15-rough),1.,metal)*.8; }
        // light inside the cabin
        vec3 warm=vec3(1.,.58,.28); vec3 hp=vec3(0.,-.03,-.86)-vP; float hd=dot(hp,hp); hp/=sqrt(hd);
        c+=alb*(uAmb*(.35+.65*N.y+.5*max(N.z,0.))+warm*uHud*.055*max(dot(N,hp)*.6+.4,0.)/(.05+hd*2.2)); c+=(alb*.8+.05*pow(nv,2.))*vec3(1.,.045,.018)*beacon(vP)*max(dot(N,normalize(vec3(0.,.47,-.42)-vP))*.7+.3,0.)*2.2;
        if(vM>1.5&&vM<2.5){ float v=vUv.y*ATL.y/383.*.3726; c+=alb*warm*uPow*(1.9*exp(-v*15.)+.30*exp(-v*4.))*(.35+.65*max(N.y+.25,0.)); }
        // backlit labels, lamps and displays
        float blink=step(.5,fract(uT*1.2)); vec3 e=em.rgb*em.rgb*uPow; float lamp=smoothstep(.05,.5,nm.a)*(1.-.94*smoothstep(.64,.92,nm.a)); e=mix(e,vec3(1.,.07,.03)*(lamp*(.10+1.9*blink)+nm.a*.06),uAl*step(.02,nm.a)); c+=e*1.25;
        if(vM>1.5&&vM<2.5){ vec2 m=vec2(vUv.x*${AM}-${AM / 2},vUv.y*ATL.y/${PX.toFixed(3)}); ${MFD.map((k, i) => `{ vec2 s=(m-vec2(${k[0].toFixed(3)},${k[1].toFixed(3)}))/vec2(${k[2].toFixed(3)},${k[3].toFixed(3)}); if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.) ${i > 1 ? '' : `if(uAsc>3.5) c+=${['(uAsc>4.5?report(A_):level(A_))', 'ahead(A_)'][i].replace(/A_/g, `vec2(s.x,1.-s.y),${(k[2] / k[3]).toFixed(3)}`)}*uPow-e*1.25; else `}c+=screen(vec2(s.x,1.-s.y),${i},${(k[2] / k[3]).toFixed(3)})*uPow; }`).join(' ')} }
        if(vM<.5) c*=smoothstep(.02,.13,dot(Ng,V));
        gl_FragColor=vec4(c,mark);
      }`
  }));
  solid.renderOrder = -10; solid.frustumCulled = false; group.add(solid);

  /* the windshield: scratches flare round the light, frost scatters it, cracks catch it, and the panel is mirrored in it */
  const c = [[-.03, -1], [-.03, 1], [.9, -1], [.9, 1]].map(([s, k]) => gA.clone().addScaledVector(gS, s).add(V(k * (xw(s) - .02), 0, 0))), gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(c.flatMap(p => [p.x, p.y, p.z]), 3)); gg.setIndex([0, 1, 2, 2, 1, 3]);
  const glass = new T.Mesh(gg, new T.ShaderMaterial({
    uniforms: U, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: common + `uniform sampler2D tCr,tFr,tSc; uniform float uFrost,uCrack,uIce,uRain; varying vec3 vP;
      void main(){
        vec3 d=normalize(vP-uEye); vec2 g=glassUV(uEye,d), pm=g*vec2(${GW.toFixed(2)},${GL.toFixed(2)}); vec2 f=texture2D(tSc,g).rg; vec4 k=texture2D(tCr,g); vec3 c=vec3(0.); float al=0.;
        // where the light comes through the glass
        vec2 lp=glassUV(uEye,uL)*vec2(${GW.toFixed(2)},${GL.toFixed(2)}), w=pm-lp; float r2=dot(w,w), glow=1./(1.+r2*26.)+.10/(1.+r2*3.); float on=step(.02,-dot(uL,gN));
        // scratches: bright only where they lie across the line to the light, so they form rings round it
        float ph=f.y*3.14159265, across=abs(dot(vec2(cos(ph),sin(ph)),normalize(w+1e-4))); c+=uLC*f.x*pow(1.-across,7.)*glow*on*.30;
        c+=uLC*(.0035+.006*texture2D(tSc,g*.37+.21).r)*glow*on;                                       // haze of old finger marks
        // frost: crystals that glint where they face the light, and thin milky ice between them
        vec3 ice=vec3(.66,.84,1.);
        if(uFrost>0.){ vec2 gc=clamp(g,vec2(.002,.012),vec2(.998,.988)), q=vec2(gc.x,gc.y*.5+.5); float dep=clamp((uFrost-texture2D(tFr,vec2(gc.x,gc.y*.5)).r)/.13,0.,1.);
          if(dep>0.){ float C=texture2D(tFr,q).r, M=textureLod(tFr,q,2.6).r, cry=C*smoothstep(0.,.22,dep), milk=M*smoothstep(.1,1.,dep); vec2 gr=vec2(texture2D(tFr,q+vec2(0.001172,0.)).r-C,texture2D(tFr,q+vec2(0.,0.001042)).r-C); float fac=max(dot(gr,w)/max(length(w),.02),0.);
            float body=cry*.62+milk*.30; c+=ice*body*uIce*.10+mix(ice,vec3(1.),.4)*uLC*(body*(.42*glow+.030)+fac*dep*(1.1*glow+.05))*on+vec3(1.,.09,.05)*(body+fac)*beacon(vP)*.30; al=clamp(cry*.42+milk*.55,0.,.8); } }
        // rain: drops that sit on the glass, and some that the wind drives up it. Each one is a tiny lens that shows the view upside down
        if(uRain>.003){ vec3 o=vec3(0.); for(int i=0;i<3;i++){ float f=i==0?19.:i==1?37.:68., run=i==0?1.:0.; vec2 z=pm*vec2(f,f*mix(1.,.30,run)); z.x+=float(i)*3.7; float col=fract(sin(floor(z.x)*12.9898+4.1)*43758.5453); z.y-=run*uT*(1.1+1.9*col); vec2 id=floor(z), q=z-id-.5, r=fract(sin(vec2(dot(id,vec2(127.1,311.7)),dot(id,vec2(269.5,183.3)))+float(i)*7.)*43758.5453);
            float age=fract(r.x*9.+uT*(.30+.45*r.y)), on=step(r.y,uRain*(run>.5?.34:i==1?.40:.30)), s=mix((.15+.24*r.x)*smoothstep(0.,.10,age)*smoothstep(1.,.55,age),.17+.10*r.x,run); q-=(r.yx-.5)*(1.-2.*s)*.85; q.y/=mix(1.,.30,run); q.x+=run*.10*sin(z.y*9.+r.x*6.); float l=length(q)/max(s,.001), m=smoothstep(1.,.80,l)*on; if(m>o.z) o=vec3(q/max(s,.001),m);
            if(run>.5&&q.y<0.){ float tr=smoothstep(s*.42,s*.20,abs(q.x))*smoothstep(-1.5,-.1,q.y)*on*.45; if(tr>o.z) o=vec3(q.x/s*1.6,0.,tr); } }
          if(o.z>.01){ vec4 pr=uVPS*vec4(d,0.); vec2 u=.5+pr.xy/max(pr.w,.01)*.28-o.xy*vec2(.28,.40); vec3 see=textureLod(tDisk,clamp(u,.02,.98),1.).rgb; float e=dot(o.xy,o.xy); vec2 to=normalize(lp-pm+1e-4); see=see*(1.35-.95*e*e)+uLC*(.20*pow(max(dot(o.xy,to),0.),5.)+.35*smoothstep(.45,.0,length(o.xy-to*.45)))*(.25+glow); c=c*(1.-o.z*.9)+see*o.z*.9; al=max(al,o.z*(.55+.35*e)); } }
        // cracks
        vec2 ct=crackT(g), cr=k.ba*smoothstep(ct,ct+.03,vec2(uCrack)), fr2=smoothstep(vec2(.10),vec2(0.),uCrack-ct)*step(ct,vec2(uCrack)); float l=max(cr.x,cr.y), fresh=cr.x>cr.y?fr2.x:fr2.y; c+=(uLC*(glow*2.4+.20)*on+ice*.16+vec3(1.,.08,.04)*beacon(vP)*.5)*l*(1.+fresh*2.5); al=max(al,l*.35);
        // lamps and displays mirrored in the glass: upside down, soft, fading upwards
        float gs=g.y*${GL.toFixed(2)}, gv=(gs-.012)*1.15; if(gv>0.&&gv<.30){ vec2 u=vec2(((g.x-.5)*${GW.toFixed(2)}*.93+.92)/1.84,gv/.3726*383./1024.); vec3 e=textureLod(tEm,u,2.2+gv*8.).rgb; float bl=step(.5,fract(uT*1.2)), a=textureLod(tNm,u,2.2+gv*8.).a, fd=exp(-gv*11.)*(1.-exp(-gv*90.)); c+=(e*e*(1.-uAl*step(.02,a))+vec3(1.,.07,.03)*a*bl*uAl*1.6)*uPow*fd*1.7; }
        gl_FragColor=vec4(c,al);
      }`
  }));
  glass.renderOrder = 10; glass.frustumCulled = false; group.add(glass);

  /* dust in the cabin: seen only where the light falls on it */
  const n = 220, dp = new Float32Array(n * 3), dr = new Float32Array(n * 4), rnd = rng(5); for (let i = 0; i < n; i++) { dp.set([rnd(), rnd(), rnd()], i * 3); dr.set([rnd(), rnd(), rnd(), rnd()], i * 4); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('aR', new T.BufferAttribute(dr, 4));
  const dU = { ...U, uPush: { value: V(0, 0, 0) }, uPxH: { value: 900 }, uDust: { value: 1 } };
  const dust = new T.Points(dg, new T.ShaderMaterial({
    uniforms: dU, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: common + `uniform vec3 uPush; uniform float uPxH,uDust; attribute vec4 aR; varying vec3 vC; varying float vS;
      void main(){ vec3 b=vec3(1.5*uKx,.80,.80), p=fract(position+uPush*(.6+.8*aR.x)+vec3(sin(uT*.21+aR.y*40.),sin(uT*.17+aR.z*40.),cos(uT*.19+aR.w*40.))*.018)*b+vec3(-.75*uKx,-.30,-1.02);
        vec4 q=projectionMatrix*viewMatrix*vec4(p,1.); gl_Position=q; float z=max(-(viewMatrix*vec4(p,1.)).z,.05), coc=abs(1./z-1.05)*.0030*projectionMatrix[1][1]*uPxH*.5, s=(.0005+.0009*aR.x*aR.x)*projectionMatrix[1][1]*uPxH*.5/z, d=sqrt(s*s+coc*coc)+1.9; gl_PointSize=min(d*2.,90.); vS=clamp(coc/d,0.,1.);
        vec3 l=normalize(uEye-p); float ph=.18+1.5*pow(max(dot(-l,uL),0.),6.), tw=.55+.45*sin(uT*(1.+aR.y*2.)+aR.z*30.); vec2 e=fract(position.xy+uPush.xy*(.6+.8*aR.x)); float ed=smoothstep(0.,.08,e.x)*smoothstep(1.,.92,e.x)*smoothstep(0.,.08,e.y)*smoothstep(1.,.92,e.y);
        vC=(uLC*open(p,uL,.05)*ph+vec3(1.,.06,.03)*beacon(p)*.5+vec3(1.,.6,.3)*.012*uHud)*tw*ed*min(s*s*2.6/(d*d),1.)*1.5*uDust; }`,
    fragmentShader: `precision highp float; varying vec3 vC; varying float vS; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=mix(exp(-r*r*4.5)-.011,smoothstep(1.,.72,r)*(.7+.4*r*r),smoothstep(.35,.8,vS)); gl_FragColor=vec4(vC*a,0.); }`
  }));
  dust.renderOrder = 30; dust.frustumCulled = false; group.add(dust);
  return { group, U, dust: dU, crackTex: gt.crack, solid, glass, dustMesh: dust, brow: [V(0, -.1775, -.872), V(.5, -.1775, -.872 + wrap(.5)), V(-.5, -.1775, -.872 + wrap(.5)), V(.9, -.1775, -.872 + wrap(.9)), V(-.9, -.1775, -.872 + wrap(.9))] };
}
