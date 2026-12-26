// Scene 3, the skills galaxy. Every skill is a star that circles a red supergiant (calm) > the giant swells and falls in on itself (tension) > a second without any
// sound, the light first and then the blow; the skills are thrown out and gravity pulls them into constellations by category while the ship flies past (release) >
// all of them hang side by side in silence. A star under the pointer flares and shows what the page says about that skill. Every value can be asked for at any time t.
import * as T from '../vendor/three.module.min.js';
import { makeNebula } from './nebula.js';
import { makeCockpit } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { makeDebris } from './debris.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';
import { blackbodyTable, BB_T0, BB_T1 } from './gr.js';
import { chart } from './chart.js';

const { PI, sin, cos, tan, exp, log, sqrt, min, max, abs, floor, ceil, atan, atan2, pow } = Math, RAD = PI / 180;
export const DUR = 18.3;
const PULL = 1.9, ESC = 2.75, FALL = 3.84, CORE = 4.16, NOVA = 4.3, HIT = 5.0, FIRST = 5.6, AHEAD = 1.8, HALT = 11.9, READY = 13.4, END = 17.4;
const SIZE = 5, BLAST = 1.15, DRAW = 1.0, GATHER = 1.45, STAR = 14, HZ = 120, NT = ceil(DUR * HZ) + 2;      // half the size of a constellation, how long the blast throws, gravity pulls, and the last flight takes; the giant's radius
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// a running total of f, looked up at any time
const sum = f => { const A = new Float32Array(NT + 2); let a = 0; for (let i = 0; i <= NT + 1; i++) { A[i] = a; a += f((i + .5) / HZ) / HZ; } return t => { const x = clamp(t * HZ, 0, NT), i = floor(x); return mix(A[i], A[i + 1], x - i); }; };
// free fall from rest: the part of the way that is left after the part x of the time
const free = x => x <= 0 ? 1 : x >= 1 ? 0 : pow(1 - x * x, 2 / 3), part = (a, b, t) => clamp((t - a) / (b - a));

/* the giant: distance, swelling, collapse. The stars round it come closer together with it, and by Kepler's third law they run faster the closer they are */
const FARZ = t => 38 - .9 * min(t, NOVA), G0 = -FARZ(NOVA), tense = t => pow(part(PULL, FALL, t), 1.5), swell = sum(t => t < FALL ? .45 + 1.9 * tense(t) : 0), beatOf = t => sin(swell(t) * 2 * PI), fall = t => free(part(FALL, CORE, t));
const shrink = t => (1 - .18 * tense(t)) * max(fall(t), .004), turned = sum(t => pow(max(shrink(t), .3), -1.5));
const way = sum(t => 16.5 * smooth(HIT, HIT + .5, t) * (1 - smooth(HALT, HALT + .7, t)));      // the ship's way through the remnant
const front = t => pow(max(t - NOVA, 1e-4) / (HIT - NOVA), .4);                               // radius of the blast, 1 = the ship: Sedov and Taylor, r ~ t^(2/5)
const curve = K => t => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const s = k => { const a = K[max(k - 1, 0)], b = K[min(k + 1, K.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * s(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * s(i + 1); };
const YAW = curve([[0, 18], [1.7, 15], [2.9, 6], [3.7, 0], [5.1, 0], [6.1, 4.5], [7.5, -4.5], [8.9, 4.5], [10.3, -4], [11.7, 0], [12.4, 0], [20, 0]]), PITCH = curve([[0, -5.5], [2.6, -5], [4.3, -5], [5.4, -3], [7, -2.2], [9, -3.4], [11.4, -2], [12.9, 0], [13.6, 0], [20, 0]]);

/* pieces of the giant's planet, still glowing: past the ship and over the film bars */
const HOT = [[5.04, -1.25, .85, 28, .42, 1], [5.17, 1.75, 1.05, 30, .62, 1], [5.31, -.55, 1.50, 36, .36, .9], [5.46, 2.3, .85, 28, .85, 1], [5.66, -2.2, 1.15, 25, .95, 1], [5.92, .75, 1.45, 34, .34, .7], [6.30, -1.45, .80, 30, .36, .8], [6.85, 2.0, 1.30, 23, .70, .9], [9.20, 1.9, 1.40, 26, .40, .6]].map(([t, x, y, v, s, h]) => ({ t, x, y, v, s, k: 0, h }));
/* a star's size and heat say in how many projects the skill is used: 0, 1, 2, 3 or more. [kelvin, core and rays in pixels of a full HD picture, strength of the rays, brightness] */
const KIND = [[4300, 3.1, 34, .42, 1.5], [6300, 3.8, 50, .55, 1.9], [9000, 4.7, 76, .75, 2.5], [14000, 5.8, 112, 1, 3.2]];
const ROSE = [1, .60, .72], PALE = [1, .93, .95], DIM = [.78, .56, .64], AQUA = [.45, 1, .92];

export async function makeScene3(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {});
  const w = await makeNebula(E.R, { step }); await step(.4); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: { value: w.mir.texture }, tN: w.tN, step }); await step(.85); const hud = makeHud({ mono: o.mono, max: 1100 }); await step(1);
  for (const m of w.meshes) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap);
  const spd = t => t < HIT ? .8 : .8 + 30 * smooth(HIT, HIT + .3, t) * (1 - .45 * smooth(6.2, 8, t)) * (1 - smooth(HALT, HALT + .6, t));
  const db = makeDebris(E, { bh: { disk: { tN: w.tN }, U: { uInvP: w.U.uInvP, uCamW: w.U.uCamW, uCam: { value: V(0, 0, 0) } } }, ck, hits: [], path: (t, v) => v.set(0, 0, -t), opt, rocks: HOT, drift: [], ahead: true, range: 70, from: NOVA, spd, gritK: t => .9 * smooth(HIT, HIT + .3, t) * (1 - smooth(HALT, HALT + .6, t)) });

  /* ---------- the chart: real skills, real categories ---------- */
  const rnd = rng(31), BT = blackbodyTable(), heat = K => { const x = clamp(log(K / BB_T0) / log(BB_T1 / BB_T0), .002, .998) * 255, i = floor(x), f = x - i; return [0, 1, 2].map(c => mix(BT[i * 4 + c], BT[min(i + 1, 255) * 4 + c], f)); }, tint = KIND.map(k => heat(k[0]));
  const map = chart(o.data || {}), N = map.length, last_ = HALT - .1 - AHEAD, ST = [], CON = map.map((c, k) => { const sn = N > 1 ? mix(FIRST, last_, k / (N - 1)) : FIRST; return { name: c.name.toUpperCase(), cap: c.cap, by: c.by, k, sn, tp: sn + AHEAD, tg: max(HALT + .02 * k, sn + AHEAD + .2), side: k % 2 ? 1 : -1, px: 0, py: 0, F: V(0, 0, -40), A: V(0, 0, 9), B: V(0, 0, -9), first: ST.length, n: c.stars.length, all: (c.stars.forEach((s, i) => ST.push({ ...s, c: k, i, named: 1 })), c.aid.forEach(([x, y]) => ST.push({ x, y, c: k, i: 99, named: 0, used: [] })), c.stars.length + c.aid.length), v: 0 }; });
  const NAMED = ST.filter(s => s.named).length; let nth = 0;
  for (const s of ST) {
    const c = CON[s.c], kd = min(s.used.length, 3), a = rnd() * 2 * PI, r = 6 + rnd() * 7, f = rnd(); Object.assign(s, { arr: s.named ? c.sn - .30 * (1 - (s.i + 1) / c.n) : c.sn - .12 + .10 * rnd(), z: (rnd() - .5) * 1.1, wx: cos(a) * r, wy: sin(a) * r * .8, wz: (rnd() - .5) * 14, spin: (rnd() < .5 ? -1 : 1) * (1.1 + rnd()), kd, col: s.named ? tint[kd] : [.80, .84, 1], ph: rnd() * 9, turn: .10 + rnd() * .22, f: 0, v: 0, long: s.named ? max(...s.lines.map(l => l.length)) : 0, sx: 0, sy: 0, sz: 0, x0: 0, y0: 0, was: false, on: 0 });
    if (s.named) { const q = nth++ / NAMED, A = 18 + 8.2 * pow((q * 13.7) % 1, .9), e = .02 + .16 * rnd(), i = (9 + (rnd() - .5) * 13) * RAD, O = rnd() * 2 * PI, u = rnd() * 2 * PI, ro = -15 * RAD, ax = (x, y) => { const x1 = x * cos(u) - y * sin(u), z1 = -(x * sin(u) + y * cos(u)), y2 = z1 * -sin(i) + .10 * sin(O) * x1, z2 = z1 * cos(i); return V(x1 * cos(ro) - y2 * sin(ro), x1 * sin(ro) + y2 * cos(ro), z2); }; s.o = { a: A, e, b: sqrt(1 - e * e), m: f * 2 * PI, n: 2 * PI / 11 * pow(18 / A, 1.5), P: ax(1, 0), Q: ax(0, 1) }; }
  }
  const C1 = V(0, 0, 0);
  // the middle of a constellation, seen from the ship; the answer says how far it is on its way to its last place
  function centre(c, t, out) { if (t < c.tg) { out.set(c.px, c.py, way(t) - way(c.tp)); return 0; } const x = clamp((t - c.tg) / GATHER), u = 1 - pow(1 - x, 2.7), v = 1 - u; out.set(v * v * c.A.x + 2 * u * v * c.B.x + u * u * c.F.x, v * v * c.A.y + 2 * u * v * c.B.y + u * u * c.F.y, v * v * c.A.z + 2 * u * v * c.B.z + u * u * c.F.z); return u; }
  function place(s, t, out) {
    if (t < NOVA) { const q = s.o, M = q.m + q.n * turned(t); let a = M + q.e * sin(M); for (let i = 0; i < 3; i++) a -= (a - q.e * sin(a) - M) / (1 - q.e * cos(a)); const r = q.a * shrink(t), x = r * (cos(a) - q.e), y = r * q.b * sin(a); return out.set(q.P.x * x + q.Q.x * y, q.P.y * x + q.Q.y * y, q.P.z * x + q.Q.z * y - FARZ(t)); }
    const c = CON[s.c], u = centre(c, t, C1), a = atan2(C1.x, max(-C1.z, .8)) * .6 * (1 - u), cs = cos(a), sn = sin(a), p = (t - s.arr + DRAW) / DRAW; let x = s.x * SIZE, y = s.y * SIZE, z = s.z * (1 - u * .6);
    if (p < 1) { const q = free(p), b = (1 - q) * s.spin, cb = cos(b), sb = sin(b); x += (s.wx * cb - s.wy * sb) * q; y += (s.wx * sb + s.wy * cb) * q; z += s.wz * q; }
    out.set(C1.x + x * cs - z * sn, C1.y + y, C1.z + x * sn + z * cs); if (t < NOVA + BLAST) { const e = 1 - pow(1 - (t - NOVA) / BLAST, 3); out.set(out.x * e, out.y * e, G0 + (out.z - G0) * e); } return out;
  }

  /* ---------- the timeline ---------- */
  const S0 = { focus: 0, fade: 0, hud: 0, power: 1, frost: .15, flash: 0, fov: 51, shake: 0, bloom: .9, esc: 0, line: 0, lean: 0, gas: 1, calm: 0 }, S = { ...S0 }, flick = p => p >= 1 ? 1 : [.1, .7, .2, .9, .15, .6, 1, .5, .95, .8][floor(p * 10)];
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const g = opt.gentle; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    tl.to(S, { fade: 1, duration: 1.4, ease: 'power1.in' }, .15).to(S, { hud: 1, duration: .7, ease: 'none' }, .9).to(S, { fov: g ? 52 : 47, duration: FALL - .5 }, .4)
      // tension: the other ship leaves, the giant trembles
      .to(S, { esc: 1, duration: .7, ease: 'power2.in' }, ESC - .7).to(S, { line: 1, duration: .05, ease: 'none' }, ESC).to(S, { line: 0, duration: .7, ease: 'power2.out' }, ESC + .08)
      .to(S, { shake: .28, duration: 1, ease: 'power1.in' }, PULL).to(S, { shake: .85, duration: FALL - PULL - 1, ease: 'power2.in' }, PULL + 1)
      // it falls in on itself: nothing moves, nothing sounds. Then the light
      .to(S, { shake: 0, duration: .2, ease: 'power1.out' }, FALL).to(S, { fov: g ? 52 : 44, duration: CORE - FALL, ease: 'power2.in' }, FALL).to(S, { flash: g ? 0 : .82, duration: .05, ease: 'none' }, NOVA).to(S, { flash: 0, duration: .55, ease: 'power2.out' }, NOVA + .07).to(S, { fov: g ? 54 : 52, duration: .6, ease: 'power2.out' }, NOVA).to(S, { bloom: 1.05, duration: .2 }, NOVA)
      // and then the blow
      .to(S, { shake: g ? 0 : 1.5, duration: .04, ease: 'none' }, HIT).to(S, { shake: .40, duration: 1.1, ease: 'power2.out' }, HIT + .05).to(S, { fov: g ? 57 : 88, duration: .28, ease: 'power3.out' }, HIT).to(S, { fov: g ? 57 : 67, duration: 1.3 }, HIT + .32).to(S, { hud: 0, duration: .25, ease: 'none' }, HIT + .05).to(S, { power: g ? .5 : .10, duration: .30, ease: g ? 'sine.out' : flick }, HIT).to(S, { power: 1, duration: .6, ease: g ? 'sine.out' : flick }, HIT + .34).to(S, { bloom: .95, duration: 1.2 }, HIT + .4).to(S, { gas: .62, duration: 4 }, HIT + 1.5)
      // the stars gather, and silence
      .to(S, { shake: 0, duration: .5 }, HALT).to(S, { lean: 1, duration: READY - HALT, ease: 'power2.inOut' }, HALT).to(S, { gas: .30, duration: 1.6 }, HALT).to(S, { power: .5, duration: 1.4 }, HALT).to(S, { calm: 1, duration: .7 }, READY - .35).to(S, { fade: 0, duration: .85, ease: 'power1.inOut' }, END).set(S, {}, DUR); }; build();

  /* heartbeat: calm, racing, none while the giant falls, then slowly back to calm */
  const HB = 60, NB = floor(DUR * HB) + 2, beat = new Float32Array(NB); { let b = .39; for (let i = 0; i < NB; i++) { const t = i / HB; beat[i] = b; b += (t < FALL ? .90 + 1.0 * tense(t) : t < HIT ? 0 : 1.9 - .95 * smooth(HIT + 1, READY, t)) / HB; } }
  const at = (A, t) => { const x = clamp(t * HB, 0, NB - 1.001), i = floor(x); return mix(A[i], A[i + 1], x - i); };

  const qs = new T.Quaternion(), qi = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), qe = new T.Quaternion(), sh = new T.Quaternion(), look = new T.Quaternion(), m4 = new T.Matrix4(), VP = new T.Matrix4(), v = V(0, 0, 0), p1 = V(0, 0, 0), P2 = V(0, 0, 0), push = V(0, 0, 0), O = V(0, 0, 0), L = V(0, 0, 0), Lit = V(0, 0, 0), glow = [0, 0, 0], a_ = { x: 0, y: 0, z: 0 }, b_ = { x: 0, y: 0, z: 0 };
  const sp = { pit: new Spring(0, 5), roll: new Spring(0, 3.4), yaw: new Spring(0, 5), hz: new Spring(0, 7), hy: new Spring(0, 7), hx: new Spring(0, 7), fov: new Spring(51, 10) }; let last = -1, kick = 0, port = 0, base = { tvF: .466 }, tv = .47, wide = .97;
  const st = { t: 0, r: 0, rate: 1, beat: 0, clock: 0, k: 1 };

  /* ---------- pointing at a star ---------- */
  const P = { x: 0, y: 0, on: false, pin: -1, cand: -1, held: 0, hot: -1, k: 0, show: -1, cx: 0, cy: 0, moved: false, used: false, stay: 0, idle: 0 };      // idle: seconds since the pointer moved; after 20 the ride goes on by itself; cx, cy: where the pointer was when it caught the star; stay: 1 while somebody explores the chart, then slowly 0
  function choose(t, dt) {
    P.idle = P.moved ? 0 : P.idle + dt; if (t < HALT + .6) { P.used = false; P.stay = 0; } else if (P.idle < 20 && (P.hot >= 0 || (P.used && P.moved))) { P.used = true; P.stay = 1; } else P.stay = max(P.stay - dt / 2.4, 0); P.moved = false;
    const css = E.cv.clientHeight / E.H || 1, ok = t > FIRST && t < END + .3; const fly = t < HALT; let best = -1, bd = (P.touch || fly ? 46 : 34) ** 2;
    if (ok && P.on) { const x = P.x * E.W / 2, y = P.y * E.H / 2; ST.forEach((s, i) => { if (!s.named || s.on < .5 || t < s.arr) return; const d = ((s.sx - x) ** 2 + (s.sy - y) ** 2) * css * css * (i === P.hot ? .55 : 1); if (d < bd) { bd = d; best = i; } }); }
    if (fly && ok && P.on && P.hot >= 0 && ST[P.hot].on >= .5 && ((P.x - P.cx) * E.W / 2) ** 2 + ((P.y - P.cy) * E.H / 2) ** 2 < (24 / css) ** 2) best = P.hot;      // a caught star may fly on: it is held until the pointer moves
    if (P.pin >= 0) best = ok && ST[P.pin] && ST[P.pin].on >= .5 ? P.pin : (P.pin = -1);
    if (best !== P.cand) { P.cand = best; P.held = 0; } P.held += dt; if (P.cand !== P.hot && P.held > (P.cand < 0 ? .16 : fly ? .02 : .07)) { P.hot = P.cand; P.cx = P.x; P.cy = P.y; } if (P.hot >= 0) P.show = P.hot;
    P.k += ((P.hot >= 0 ? 1 : 0) - P.k) * (1 - exp(-dt * (P.hot >= 0 && fly ? 16 : 9))); if (P.k < .004) P.k = 0; ST.forEach((s, i) => { s.f += ((i === P.hot ? 1 : 0) - s.f) * (1 - exp(-dt * 11)); if (s.f < .002) s.f = 0; });
  }

  /* ---------- the stars, their trails and the lines between them ---------- */
  const proj = (p, out) => { const e = VP.elements, q = e[3] * p.x + e[7] * p.y + e[11] * p.z; out.z = q; if (q < .3) return false; out.x = (e[0] * p.x + e[4] * p.y + e[8] * p.z) / q * E.W / 2; out.y = (e[1] * p.x + e[5] * p.y + e[9] * p.z) / q * E.H / 2; return true; };
  const hidden = p => { const G = w.U.uG.value, l = p.length(), b = -G.z * -p.z / l, h = sqrt(max(G.z * G.z - b * b, 0)); return b > 0 && l > b ? smooth(G.w - .15, G.w + .35, h) : 1; };      // behind the giant
  function drawStars(t, snap) {
    const k = E.H / 1080 * (port ? .76 : 1), fpx = E.H / 2 / tv, X = E.W * .5 + 90, Y = E.H * .5 + 90, before = t < NOVA, foc = before ? 1 / 30 : mix(1 / 15, 1 / base.zF, S.lean), end = S.lean; w.begin(); Lit.set(0, 0, 0); glow.fill(0);
    for (let i = 0; i < ST.length; i++) {
      const s = ST[i]; s.on = 0; if (before && !s.o) continue; place(s, t, p1); if (!proj(p1, a_)) { s.was = false; s.sz = a_.z; continue; } const z = a_.z, d2 = p1.lengthSq(); s.sx = a_.x; s.sy = a_.y; s.sz = z; const x0 = s.was && !snap ? (s.x0 + a_.x) / 2 : a_.x, y0 = s.was && !snap ? (s.y0 + a_.y) / 2 : a_.y; s.x0 = a_.x; s.y0 = a_.y; s.was = true;
      const K = KIND[s.kd], hid = before ? hidden(p1) : 1, fl = t > s.arr && !before ? exp(-(t - s.arr) * 5.5) : 0, hot = s.f, dim = 1 - P.k * (1 - hot) * (ST[P.show] && ST[P.show].c === s.c ? .25 : .62); let B = (s.named ? K[4] : .55 * (before ? 0 : smooth(NOVA + .3, NOVA + 1, t))) * hid * S.fade * dim * smooth(.4, 2, z) * (1 + 2.2 * fl + 2.6 * hot);
      if (before) B *= 1 + 1.2 * tense(t) + 5 * part(FALL, CORE, t); else if (t < NOVA + BLAST) B *= 1 + 3 * (1 - part(NOVA, NOVA + BLAST, t)); if (s.named && end > .5) B *= .88 + .12 * sin(t * 2.1 + s.ph);
      const gr = clamp(pow(16 / z, .7), .74, 4.2), R = (s.named ? K[1] : 1.7) * k * gr * (1 + .45 * fl + .40 * hot), Z = clamp(abs(1 / z - foc) * .10 * fpx - 1.1 * k, 0, E.H * .11), ray = K[2] * k * gr * (1 + .8 * fl + .6 * hot), kr = s.named ? min(K[3] * (.75 + .6 * fl) + hot * .8, 1.6) : 0;
      if (B > .003 && abs(a_.x) < X + Z + R * 6 && abs(a_.y) < Y + Z + R * 6) { w.dot(a_.x, a_.y, x0, y0, R, ray, Z, [s.col[0] * B, s.col[1] * B, s.col[2] * B], kr, s.turn); s.on = B > .05 && abs(a_.x) < E.W * .5 && abs(a_.y) < E.H * .5 ? hid : 0; }
      if (!before && s.named && d2 < 260) { const q = K[4] * 6 / (d2 + 9) * smooth(260, 120, d2); Lit.addScaledVector(p1, q / sqrt(d2)); glow[0] += s.col[0] * q; glow[1] += s.col[1] * q; glow[2] += s.col[2] * q; }
      // the path of the last moment stays in the eye
      const tau = before ? (t > FALL - .25 ? .42 : mix(.42, .60, tense(t))) : t < NOVA + BLAST ? .15 : t > s.arr - DRAW && t < s.arr + .22 ? .22 : 0; if (tau && s.named) { let bx = a_.x, by = a_.y; const m = before && t > FALL - .25 ? 12 : 6, bk = (before ? .34 + .5 * tense(t) : .55) * S.fade; for (let j = 1; j <= m; j++) { const tt = t - tau * j / m; if (tt < (before ? 0 : NOVA)) break; place(s, tt, p1); if (!proj(p1, b_)) break; const h = before ? hidden(p1) : 1, q = (1 - (j - 1) / m) ** 1.6 * bk * h; if (q > .004 && abs(b_.x) < X * 1.6 && abs(b_.y) < Y * 1.6) w.line(b_.x, b_.y, bx, by, max(R * .30, .55), 0, 1, 0, s.col[0] * q, s.col[1] * q, s.col[2] * q, 1 - ((m - j) / (m - j + 1)) ** 1.6); bx = b_.x; by = b_.y; } }
    }
    if (!before) for (const c of CON) {
      if (t < c.sn - .05) continue; const hot = ST[P.show] && ST[P.show].c === c.k ? P.k : 0, a = S.fade * (1 - P.k * .6 + hot * 1.3); c.by.forEach(([i, j], n) => { const A = ST[c.first + i], B = ST[c.first + j]; if (!A || !B || A.sz < 1.2 || B.sz < 1.2 || !A.was || !B.was) return; const q = part(c.sn + .02 + n * .04, c.sn + .24 + n * .04, t); if (q <= 0) return; const z = min(A.sz, B.sz), f = clamp(sqrt(15 / z), .6, 2.4), l = a * (.30 + .5 * exp(-(t - c.sn) * 2.2)) * smooth(1.2, 5, z) * mix(1, 1.35, end); w.line(A.sx, A.sy, B.sx, B.sy, .85 * k * f, 0, q, q < 1 ? 1.6 : 0, .80 * l, .72 * l, .95 * l, 0); });
    }
    w.end();
  }

  /* ---------- text ---------- */
  // the edge of the front window in the direction with slope ty, seen from the eye
  const pane = ty => { const ez = E.cam.position.z, s = ((1.12 + ez) * ty + .205) / (.8137 + .5813 * ty); return (.75 - .36 * s) * base.x / max(1.12 + ez - .5813 * s, .2); };
  const wrapT = (s, n) => { const out = ['']; for (const x of s.split(' ')) { const l = out[out.length - 1]; if ((l + ' ' + x).trim().length > n && l) out.push(x); else out[out.length - 1] = (l + ' ' + x).trim(); } return out; };
  // places that are taken already, on the plane of the holograms
  const BOX = []; let nB = 0; const room = (x0, y0, x1, y1) => { for (let i = 0; i < nB; i++) { const b = BOX[i]; if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) return 0; } const b = BOX[nB] || (BOX[nB] = [0, 0, 0, 0]); nB++; b[0] = x0; b[1] = y0; b[2] = x1; b[3] = y1; return 1; };
  function drawHud(t, dt, snap) {
    const U = hud.U, g = opt.gentle, on = S.hud * min(S.power * 1.2, 1), type = (s, a, b) => s.slice(0, ceil(s.length * smooth(a, b, t))), w8 = .040 * ADV * 8, e = E.cam.position, css = E.cv.clientHeight / 2, px = tv / css * wide;      // px: one pixel of the page, on the plane of the holograms
    hud.begin(); U.uT.value = t; U.uBlur.value = 0; U.uOn.value = g || t > 1.6 ? 1 : (wob(t * 26, 3) > -.1 ? 1 : .25); U.uGl.value = g ? 0 : clamp((1 - smooth(1.1, 1.8, t)) * .5 * S.hud + kick * .8);
    if (on > .01) {
      hud.shade(0, w8 / 2, .012, w8 * 1.7, .225, .60 * on); hud.shade(1, w8 / 2, .012, w8 * 1.7, .225, .60 * on);
      const side = (p, a, big, unit, col, al) => { const x = al ? w8 : 0; hud.text(p, a, x, .073, .0148, DIM, on, al); hud.text(p, big, x, .034, .042, col, 1.25 * on, al); hud.line(p, 0, .002, w8, .002, .0010, DIM, .4 * on); hud.text(p, unit, x, -.020, .0148, col, on, al); };
      const left = max((t < NOVA ? NOVA : HIT) - t, 0), red = t > PULL + .5 && t < NOVA ? [1, .34, .26] : ROSE; side(0, type(t < NOVA ? 'STAR COLLAPSE IN' : 'SHOCK WAVE IN', .9, 1.4), left.toFixed(1), type('SECONDS', 1.1, 1.6), t < NOVA ? red : AQUA, 0); hud.line(0, 0, .002, w8 * clamp(left / (t < NOVA ? NOVA : HIT - NOVA)), .002, .0024, t < NOVA ? red : AQUA, 1.2 * on);
      side(1, type('STARS IN ORBIT', 1.0, 1.6), String(t < CORE ? NAMED : 0), type('EVERY STAR IS A SKILL', 1.2, 2.0), ROSE, port ? 1 : 0);
    }
    // names beside the stars, the category under its figure
    const flat = smooth(.35, .9, S.lean), ls = base.ls * tv / base.tvF * wide * mix(1.1, 1, flat), ts = mix(base.ts * 1.28, base.ts, flat) * tv / base.tvF * wide, names = mix(1, base.names, flat);
    const roof = min(tv * E.pic.y, .735), top = port ? roof - .115 : roof, ease = snap ? 1 : 1 - exp(-dt * 11);
    // how well a text at p can be read in the front window. It reaches l to the left and r to the right (as slopes)
    const spot = (p, lo, l, r) => { v.copy(p).applyQuaternion(qi); if (v.z > -.4) return 0; const f = wide / -v.z, tx = v.x / -v.z, ty = v.y / -v.z, li = pane(ty); P2.set(e.x + v.x * f, e.y + v.y * f, 0); return flat > .5 ? 1 : smooth(li, li - .05, l - tx) * smooth(li, li - .05, tx + r) * smooth(lo, lo + .03, ty) * smooth(top, top - .05, ty); };
    // the counter keeps its place free
    const cq = smooth(FIRST - .2, FIRST + .3, t) * (1 - smooth(HALT - .2, HALT + .2, t)) * S.fade * min(S.power * 1.2, 1), cz = base.ls * 1.15 * tv / base.tvF * wide, cy = e.y + (port ? roof - .060 : base.low) * wide; nB = 0; if (cq > .01) room(e.x - cz * 8, cy - cz, e.x + cz * 8, cy + cz);
    const dimOf = c => 1 - P.k * (ST[P.show] && ST[P.show].c === c.k ? .15 : .62), near = port ? [9, 13] : [4.5, 7.5], show = (o, ok) => { o.v += ((ok || flat > .5 ? 1 : 0) - o.v) * ease; if (o.v < .01) o.v = 0; return o.v; };
    if (t > FIRST - .4) for (let k = N - 1; k >= 0; k--) {
      const c = CON[k], al = S.fade * dimOf(c); if (t < c.sn || al < .01) { c.v = 0; continue; } const dz = mix(smooth(near[0], near[1], ST[c.first].sz), 1, flat), u = centre(c, t, C1); if (dz < .01) { c.v = 0; continue; }
      const a = atan2(C1.x, max(-C1.z, .8)) * .6 * (1 - u), cx = (c.cap ? c.cap[0] : 0) * SIZE, cy = c.cap ? c.cap[1] * SIZE : -1.20 * SIZE, w = c.name.length * ADV * ts / 2; p1.set(C1.x + cx * cos(a), C1.y + cy, C1.z + cx * sin(a)); const q = spot(p1, -.145, w / wide, w / wide) * dz * al, y = P2.y - (c.cap ? 0 : ts * .85), vis = show(c, q > .1 && room(P2.x - w, y - ts * .62, P2.x + w, y + ts * .62)); if (q * vis > .01) hud.text(2, type(c.name, c.sn, c.sn + .35), P2.x, y, ts, AQUA, q * vis * 1.15, .5);
    }
    if (t > FIRST - .4 && names > .02) for (let k = N - 1; k >= 0; k--) {
      const c = CON[k], dim = dimOf(c), al = S.fade * dim; for (let i = 0; i < c.n; i++) { const s = ST[c.first + i]; if (t < s.arr || s.sz < 1.5) { s.v = 0; continue; } place(s, t, p1); const n = s.lines.length, wd = s.long * ADV * ls, gap = (KIND[s.kd][1] * 1.75 * E.cv.clientHeight / 1080 * (port ? .76 : 1) + 4) * px, sd = s.side, lw = sd === 'L' ? gap + wd : sd === 'R' ? -gap : wd / 2, rw = sd === 'R' ? gap + wd : sd === 'L' ? -gap : wd / 2;
        const q = spot(p1, -.195, lw / wide, rw / wide) * smooth(s.arr, s.arr + .15, t) * mix(smooth(near[0], near[1], s.sz), 1, flat) * (al + s.f * (1 - dim)) * names, X = P2.x, Y = P2.y, hh = n * ls * .59, ym = sd === 'T' ? Y + gap + hh : sd === 'B' ? Y - gap - ls * s.off - hh : Y, vis = show(s, q > .1 && room(X - lw, ym - hh, X + rw, ym + hh)); if (q * vis < .01) continue; const col = s.f > .3 ? AQUA : PALE;
        s.lines.forEach((l, j) => { const txt = type(l, s.arr, s.arr + .3); s.side === 'L' || s.side === 'R' ? hud.text(2, txt, X + (s.side === 'L' ? -gap : gap), Y + ((n - 1) / 2 - j) * ls * 1.18, ls, col, q * vis * .92, s.side === 'L' ? 1 : 0) : hud.text(2, txt, X, s.side === 'T' ? Y + gap + ls * .62 + (n - 1 - j) * ls * 1.18 : Y - gap - ls * (.62 + s.off) - j * ls * 1.18, ls, col, q * vis * .92, .5); }); }
    }
    // how far the chart has come
    if (cq > .01) { hud.shade(3, e.x, cy, cz * 30, cz * 6, .55 * cq); let n = 0; for (const s of ST) if (s.named && t >= s.arr) n++; hud.text(3, 'STARS IN PLACE ' + String(n).padStart(2, ' ') + ' OF ' + NAMED, e.x, cy, cz, ROSE, cq, .5); }
    { const q = S.calm * S.fade * (1 - P.k); if (q > .01) { const z = max(base.ls, base.ts * .72) * wide, y = e.y + base.hint * wide, a = o.touch ? 'TAP A STAR' : 'MOVE OVER A STAR', b = 'BIGGER STARS ARE USED IN MORE PROJECTS', l = (a.length + b.length + 4) * ADV * z; hud.text(3, a, port ? e.x : e.x - l / 2, port ? y + z * .8 : y, z, AQUA, q, port ? .5 : 0); hud.text(3, b, port ? e.x : e.x + l / 2, port ? y - z * .8 : y, z, ROSE, q, port ? .5 : 1); } }
    if (P.k > .02 && P.show >= 0) card(ST[P.show], P.k * S.fade, px, e);
    const yb = -(1 + E.pic.y) / 2, fs = min(.034, (1 - E.pic.y) * .30), xb = E.pic.x * .985, cA = api.poster || !base.cap ? 0 : .42 * smooth(.6, 1.4, t) * S.fade; hud.text(4, 'SCENE 3 OF 7', -xb, yb, fs, ROSE, cA, 0, 1 / E.asp); hud.text(4, 'SKILLS GALAXY', xb, yb, fs, ROSE, cA, 1, 1 / E.asp); hud.end();
  }
  // what the page says about one skill
  function card(s, K, px, e) {
    const c = CON[s.c], W = E.cv.clientWidth, H = E.cv.clientHeight, small = min(W, H) < 520, cs = W / E.W, n = small ? (port ? 31 : 38) : 40, a = small ? 20 : clamp(H * .034, 23, 36), b = small ? 11.5 : clamp(H * .0165, 12, 18), rows = [];
    rows.push([s.name.toUpperCase(), a, PALE, 1.2]); if (s.more) rows.push([s.more.toUpperCase(), b, DIM, 1]); rows.push([s.used.length ? 'USED IN ' + s.used.join(', ').toUpperCase() : 'STAR ' + (s.i + 1) + ' OF ' + c.n + ' IN ' + c.name, b, AQUA, 1.1]);
    if (s.say) for (const l of wrapT((s.from && s.used.length > 1 ? s.from + ': ' : '') + s.say, n)) rows.push([l, b * 1.02, PALE, .92]);
    let h = 0; const fit = s.name.length * ADV * a > n * ADV * b ? n * b / s.name.length : a; rows[0][1] = min(a, max(fit, b * 1.3)); const top = rows.map((r, i) => { h += r[1] * (i === 0 ? 1.15 : i === (s.more ? 2 : 1) ? 1.9 : 1.5); return h - r[1] * .55; }), wd = max(...rows.map(r => r[0].length * ADV * r[1])) + 34; h += 22;
    const lo = port ? -H * .5 * .34 / tv : -H / 2 * E.pic.y + 10, hi = H / 2 * E.pic.y - 10, X = s.sx * cs, Y = s.sy * cs, right = X < 0, hw = W / 2 * E.pic.x - 10; let x = right ? X + 34 : X - 34 - wd, y = clamp(Y + h * .5, lo + h, hi); if (port || W < 620) { x = -wd / 2; y = Y - 34 - h > lo ? Y - 34 : Y + 34 + h; } x = clamp(x, -hw, hw - wd);
    // page pixels from the middle of the window -> the plane of the holograms: the window stays where it is when the head moves
    const Z = E.seat, D = E.D + e.z - Z.z, u = wide / D, m = E.D * tv / (H / 2), ox = e.x - Z.x, oy = e.y - Z.y, qx = q => e.x + (q * m - ox) * u, qy = q => e.y + (q * m - oy) * u, z = m * u, in_ = clamp(K * 1.4), hh = h * in_, y0 = y - (h - hh) / 2;
    hud.panel(3, qx(x + wd / 2), qy(y0 - hh / 2), wd * z, hh * z, [.030, .010, .020], .965 * in_); const e1 = right ? x : x + wd; if (!port && W >= 620) { hud.line(3, qx(e1), qy(y0), qx(e1), qy(y0 - hh), 1.6 * z, AQUA, 1.1 * K); const yy = clamp(Y, y0 - hh, y0); hud.line(3, qx(X + (right ? 13 : -13)), qy(Y), qx(e1), qy(yy), 1.2 * z, AQUA, .8 * K); } else hud.line(3, qx(x), qy(Y > y ? y0 : y0 - hh), qx(x + wd), qy(Y > y ? y0 : y0 - hh), 1.6 * z, AQUA, 1.1 * K);
    const k = smooth(.45, .95, K); if (k > .01) rows.forEach(([l, sz, col, al], i) => hud.text(3, l, qx(x + 17), qy(y - 11 - top[i]), sz * z, col, al * k));
  }

  const api = {
    dur: DUR, S, st, bh: w, w, ck, hud, db, hits: [], name: 'Skills Galaxy', poster: false, at: { x: .5, y: .1 }, heavy: 5.35, warm: [1.5, 4.5, 8.2, 14.4], posterT: [1.2, .30], mats: [...w.materials], extra: [[E.scene, E.cam], db.scene], stars: ST, figures: CON,
    beatAt: t => at(beat, t), clockAt: t => t, score: { pull: PULL, esc: ESC, fall: FALL, core: CORE, nova: NOVA, hit: HIT, halt: HALT, ready: READY, swell: t => beatOf(t), snaps: CON.map(c => ({ t: c.sn, tp: c.tp, x: c.side })), falls: ST.filter(s => s.named).map(s => ({ t: s.arr, x: CON[s.c].side, k: s.kd })) },
    begin(g) { opt.gentle = !!g; api.poster = false; build(); Object.assign(P, { on: false, pin: -1, cand: -1, hot: -1, k: 0, show: -1, used: false, stay: 0, idle: 0 }); for (const s of ST) s.f = 0; api.settle(0); },
    // the flight slows down while a star is looked at
    pace: t => mix(1, t > HALT + .6 ? .045 : .20, max(P.idle < 20 ? smooth(.15, .8, P.k) : 0, smooth(0, .4, P.stay))),
    // the pointer, -1..1 from the middle of the page (up is positive); tap() holds on to a star until something else is touched
    point(x, y) { P.touch = false; if (x == null) { P.on = false; return; } if (abs(x - P.x) + abs(y - P.y) > .002) P.moved = true; P.x = x; P.y = y; P.on = true; }, tap(x, y) { P.touch = P.moved = true; P.x = x; P.y = y; P.on = true; let best = -1, bd = 46 ** 2; const c = E.cv.clientHeight / E.H; ST.forEach((s, i) => { if (!s.named || s.on < .5 || st.t < s.arr) return; const d = ((s.sx - x * E.W / 2) ** 2 + (s.sy - y * E.H / 2) ** 2) * c * c; if (d < bd) { bd = d; best = i; } }); P.on = false; P.pin = best === P.pin ? -1 : best; return P.pin >= 0; }, get hot() { return P.hot; }, get hotStar() { return P.hot < 0 ? null : ST[P.hot]; },
    layout() {
      const a = E.asp; port = a < 1; const px = a > 2.2 * .96 / .985 ? 2.2 * .96 / a : port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); E.setBars(px, py); base.cap = !port && min(.034, (1 - py) * .30) * E.cv.clientHeight / 2 >= 6.5;
      base.k = clamp(1.05 / a, 1, 1.95); base.x = clamp(.466 * base.k * a * px / (.466 * 1.778 * .985), .40, 1); base.fwd = port ? .35 : .35 + .20 * clamp((1 - base.x) / .25); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x;
      const ww = .040 * ADV * 8, put = (i, x, y, z, ry, s) => { hud.U.uM.value[i].compose(v.set(x, y, z), qe.setFromEuler(eu.set(0, ry, 0)), P2.set(s, s, s)); };
      const q = .305 * a * px / (.462 * .955), n = base.n = port ? 1 : min(base.x, 1); base.panels = z => { base.z = z; if (port) { put(0, -q, .47, -.93, 0, .78 * z); put(1, q - ww * .78 * z, .47, -.93, 0, .78 * z); } else { const e = (.535 - .05 * (z - 1)) * n, s = z * n; put(0, -e, .012, -.97, .36, s); put(1, -e, .012 + .185 * s, -.97, .36, s); } put(2, 0, 0, -.97, 0, 1); put(3, 0, 0, -.97, 0, 1); };
      // the last picture: all constellations side by side, the same frame on every wide screen, two columns on upright ones
      const hw = port ? .466 * base.k * a * px : .816, H = E.cv.clientHeight || E.H, cols = min(port ? 2 : 4, max(N, 1)), rows = max(ceil(N / cols), 1); base.tvF = hw / (a * px); const top = base.tvF * py * (port ? .975 : .985), low = port ? -.27 : -.327, cw = 2 * hw * .985 / cols, ch = (top - low) / rows, h = min(ch * .355, cw * .30), zF = base.zF = SIZE / h, unit = H / 2 / base.tvF;
      base.names = .0152 * unit >= 9.2 ? 1 : 0; base.ls = max(.0152, 9.2 / unit); base.ts = base.names ? .0205 : max(.0205, 11.5 / unit); base.hint = port ? -.375 : -.350; base.low = -.150; base.mid = (top + low) / 2;
      const X = port ? 2.2 : 4.9; for (const c of CON) { const r = floor(c.k / cols), m = min(cols, N - r * cols), i = c.k - r * cols, fx = (i - (m - 1) / 2) * cw, fy = top - (r + .5) * ch + h * .16, sd = abs(fx) < .01 ? c.side : Math.sign(fx); c.F.set(fx * zF, fy * zF, -zF); c.A.set(sd * (port ? 4 : 7.5), 3.5 + 1.5 * sin(c.k * 2.3), 13); c.B.set(sd * (port ? 5 : 10), 4 + 4 * cos(c.k * 1.7), -13); c.px = c.side * X * (.88 + .24 * ((c.k * .618) % 1)); c.py = port ? (c.k % 2 ? 3 : 7) : [2.9, 3.7, 2.5, 4.0][c.k % 4]; }
    },
    resize(W, H, q) { w.resize(W, H, q); ck.dust.uPxH.value = H; db.resize(W, H, q); api.layout(); },
    settle(t) { last = -1; kick = 0; w.reset(); api.update(t, 0, true); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); if (api.poster) { S.fade = 1; S.hud = 0; S.power = .12; S.fov = 51; S.frost = .20; }
      if (last < 0 || abs(t - last) > .5) { snap = true; w.reset(); } if (!snap) for (const [a, k] of [[HIT, 1.1], [HALT, .15]]) if (last < a && t >= a) kick = max(kick, opt.gentle ? .06 : k); last = t;
      const g = opt.gentle, before = t < NOVA, C_ = w.U, ten = tense(t); st.t = t; st.beat = at(beat, t); st.clock = t;
      // heading: along the flight line, turned a little to the side; the ship leans into every turn
      const kv = g ? .4 : 1, tk = tan(S.fov * RAD / 2) * base.k, turn = (YAW(t + .05) - YAW(t - .05)) / .1 * RAD, yw = api.poster ? atan(api.at.x * tk * E.asp) : YAW(t) * RAD * (t < HIT ? 1 : kv), pt = api.poster ? -atan(api.at.y * tk) : PITCH(t) * RAD, rl = clamp(turn * (t < HIT ? .25 : 1.3), -.5, .5) * (g ? .2 : 1);
      const yaw = snap ? sp.yaw.snap(yw) : sp.yaw.step(yw, dt), pit = snap ? sp.pit.snap(pt) : sp.pit.step(pt, dt), roll = snap ? sp.roll.snap(rl) : sp.roll.step(rl, dt), idle = S.lean * .006; qs.setFromEuler(eu.set(pit + wob(t * .23, 21) * idle, yaw + wob(t * .19, 22) * idle, roll)); qi.copy(qs).invert();
      kick *= exp(-dt * 3.6); const amp = g ? 0 : S.shake + kick * 1.9, a = amp * .0058, f = t * 15; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, wob(f * .8, 5) * a * 1.5));
      // the head: thrown back by the blow, pressed into the seat, and at the end the pilot leans forward so that the window frame leaves the picture
      const acc = .012 * ten + .085 * smooth(HIT, HIT + .06, t) * (1 - smooth(HIT + .5, HIT + 1.8, t)) + .02 * smooth(HIT, HIT + .4, t) * (1 - smooth(HALT - .1, HALT + .2, t)), H0 = E.eyeOff, back = (snap ? sp.hz.snap(acc) : sp.hz.step(acc, dt)) * (g ? .3 : 1); H0.z = back * (1 - S.lean); E.seat.set(0, .064 * S.lean, -base.fwd * S.lean); H0.x = ((snap ? sp.hx.snap(turn * .05) : sp.hx.step(turn * .05, dt)) * kv + wob(t * .37, 8) * .004 + wob(f * 1.3, 11) * amp * .0022) * (1 - S.lean * .7); H0.y = ((snap ? sp.hy.snap(0) : sp.hy.step(kick * .014, dt)) + wob(t * .31, 9) * .004 + wob(f * 1.7, 12) * amp * .0022) * (1 - S.lean * .7); E.headK = (g ? .5 : 1) * mix(1, .12, S.lean);
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt); tv = mix(tan(fv * RAD / 2) * (port ? mix(base.k, 1.45, smooth(50, 72, fv)) : base.k), base.tvF, S.lean); look.identity(); E.view(dt, 2 * atan(tv) / RAD, look, sh); wide = .97 + E.cam.position.z; base.panels(clamp(tv / (.52 * (port ? base.k : 1)), 1, port ? 1.25 : 1.8));

      const wc = E.world(O, qs), cam = E.cam; VP.multiplyMatrices(wc.projectionMatrix, wc.matrixWorldInverse); C_.uT.value = t; C_.uDark.value = S.fade; C_.uMw.value = before ? .42 : .22; C_.uGain.value = .10;
      { // the giant, its planet, and the ship ahead
        const A = w.giant, r = STAR * (1 + (.005 + .042 * ten) * beatOf(t)) * fall(t), c = part(FALL, CORE, t); C_.uG.value.set(0, 0, -FARZ(t), before ? max(r, .02) : .02); C_.uMoon.value.set(-10.6 + .22 * t, -2.0, -26 + .4 * t, before ? .78 : 0); A.uBoil.value = 1; A.uHot.value = .30 * ten + .10 * ten * beatOf(t); A.uWhite.value = smooth(.25, 1, c); A.uSoft.value = 1 - c; A.uGap.value = ten * (.8 + .4 * beatOf(t)); A.uLit.value = 1 + .16 * ten * beatOf(t) + .15 * ten;
        A.uEsc.value.set(-.105 + .012 * t + wob(t * .5, 31) * .003, .055 + wob(t * .4, 33) * .003, t < ESC + .03 ? .036 : 0, S.esc); A.uEscL.value = S.line; }
      { // the remnant: the ship's place in it, 1 = at the front
        const G = w.gas, c = 1 / front(t) * (1 - .30 * smooth(HIT, HALT, t)), dt0 = max(t - NOVA, 0); const e = smooth(HIT, READY, t), z = min(c, 40); G.uC.value.set(.05 * (1 - e), mix(.03, -base.mid * z, e), z); G.uBall.value.set(mix(.80, .46, smooth(0, .7, dt0)), mix(21000, 3700, smooth(0, .85, dt0)), before ? 0 : 1 - smooth(.42, 1.3, dt0)); G.uFront.value = smooth(0, .05, dt0) * (1 - smooth(.62, 1.1, dt0)) * (g ? .5 : 1); G.uShell.value = S.gas * smooth(.20, .75, dt0) * (g ? .8 : 1); G.uBright.value = (g ? 1.2 : 2.4) * exp(-dt0 * 1.4); G.uRays.value = (g ? .5 : 1.5) * smooth(0, .06, dt0) * (1 - smooth(.35, 1.0, dt0)); G.uGlow.value = smooth(.7, 1.6, dt0) * (.4 + .6 * S.gas);
        w.nova.uO.value.set(-G.uC.value.x, -G.uC.value.y, -G.uC.value.z).normalize(); w.nova.uCore.value = smooth(.9, 1.8, dt0) * (.55 + .30 * exp(-pow(((st.beat + .62) % 1) * 3.2, 2))) * mix(1, .55, S.lean); }
      w.star.uStar.value = S.fade * mix(1, .42, S.lean); choose(t, dt); w.update(wc, before ? 0 : 1, 2 * tv / E.H, E.pic); drawStars(t, snap);

      /* what lights the cabin: the red giant, the flash, then the gas and every star that goes by */
      const U = ck.U; if (before) { const q = (1 + .20 * ten * beatOf(t) + .5 * ten) * mix(1, .15, part(FALL, CORE, t)); L.set(0, 0, -1).applyQuaternion(qi).normalize(); U.uLC.value.setRGB(1.75 * q, .30 * q + .25 * ten, .24 * q + .15 * ten); }
      else { const d = t - NOVA, fl = (g ? 1.6 : 6.5) * smooth(0, .04, d) * exp(-d * 2.9), am = .55 * S.gas * smooth(.5, 1, d); L.set(0, .10, -1).applyQuaternion(qi).normalize().multiplyScalar(fl + am + .05); Lit.applyQuaternion(qi); L.addScaledVector(Lit, 1.3).normalize(); U.uLC.value.setRGB(.86 * fl + .95 * am + glow[0], .95 * fl + .55 * am + glow[1], 1.1 * fl + .78 * am + glow[2]); }
      U.uLC.value.multiplyScalar(S.fade); U.uL.value.copy(L);
      U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = (g ? .35 : 1) * (.75 * smooth(PULL + .5, PULL + .9, t) * (1 - smooth(FALL - .05, FALL + .05, t)) + .6 * smooth(HIT, HIT + .1, t) * (1 - smooth(6.4, 7.0, t))); U.uT.value = t; U.uPow.value = S.power * S.fade; U.uHud.value = max(S.hud, .5) * S.power; U.uFrost.value = S.frost; U.uCrack.value = 0; { const q = S.fade * (before ? 1 : 1 + .8 * S.gas); U.uAmb.value.setRGB(.020 * q, .013 * q, .020 * q); } U.uIce.value = S.fade; U.uAsc.value = 3; U.uVel.value = t < HIT ? .02 : .05 + .22 * smooth(HIT, HIT + .5, t) * (1 - smooth(HALT, HALT + .7, t)); U.uOrb.value.set(before ? .15 * fall(t) * (1 + .05 * ten * beatOf(t)) : 0, turned(t) * .57, before ? 0 : max(t - NOVA, .01)); U.uPulse.value.set(st.beat, 1);
      push.set(-.02 * t, .012 * t, .02 * t + max(min(t, HALT) - HIT, 0) * .22 - (t > HALT ? (1 - exp(-(t - HALT) * 2)) * .30 : 0)); ck.dust.uPush.value.copy(push); ck.dust.uDust.value = mix(1, .35, S.lean);
      drawHud(t, dt, snap);
      { let y = 1; for (const b of ck.brow) { v.set(b.x * base.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); y = min(y, v.y); } w.pic.set(-E.pic.x, clamp(y - .02, -E.pic.y, .5), E.pic.x, E.pic.y); }
      db.update(t, dt, snap, { P: O, qs, qi, S, st, cam, wc, L: U.uL.value, LC: U.uLC.value });
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = t > 10 ? S.fade : smooth(0, .3, S.fade); E.u(E.grade, 'uTime').value = t; E.u(E.lens, 'uZoom').value = 0; E.u(E.lens, 'uFringe').value = g ? 0 : kick * .02 + .006 * smooth(HIT, HIT + .3, t) * (1 - S.lean); E.bloom.intensity = S.bloom;
    },
    render(dt) { E.gpuBegin(); w.render(); db.render(); E.render(dt); E.gpuEnd(); }
  };
  return api;
}
