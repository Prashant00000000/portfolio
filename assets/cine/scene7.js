// Scene 7, the reveal. Out of the white flash the black hole hangs quietly in the window (calm) > the seat slides back through the ship, out of its hatch, and the
// pull-back never ends: the ship, the hole, the project worlds, the constellations of skills, a galaxy, all galaxies, the whole universe (tension) > a sudden stop:
// everything there is has become one green dot, and it beats once (silence) > it is one dot of a test report; name, role and contact stay on the screen (release).
import * as T from '../vendor/three.module.min.js';
import { makeReveal, HOLE } from './reveal.js';
import { makeCockpit } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { chart } from './chart.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';

const { PI, sin, cos, tan, exp, log10, log, sqrt, min, max, abs, floor, round, ceil, atan, atan2, hypot, pow } = Math, RAD = PI / 180;
export const DUR = 18.0;
const THUD = 2.45, STOP = 11.35, BEAT = 12.0, PULL = 12.75, LIT = 14.35, NAME = 14.45;
// a smooth curve through points [time, value, slope]: never runs past a point. Without a slope it takes one that fits its neighbours
function curve(K) {
  const n = K.length, d = K.map((k, i) => i < n - 1 ? (K[i + 1][1] - k[1]) / (K[i + 1][0] - k[0]) : 0), m = K.map((k, i) => k[2] !== undefined ? k[2] : i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; };
}
/* how far the seat has come out of the ship (metres), and the zoom: every whole number is ten times more of the world */
const LZ = curve([[THUD, 0], [3.12, log(2.35)], [3.62, log(6.6)], [4.55, log(12.5)], [5.25, log(60)], [6.1, log(900)]]), OUT = t => t < THUD ? 0 : exp(LZ(t)) - 1;
const ZOOM = curve([[4.4, 0], [5.45, .16], [5.95, .88], [6.75, 1.20], [7.15, 1.86], [8.05, 2.22], [8.45, 2.92], [9.0, 3.16], [9.45, 3.95], [9.85, 4.52], [10.55, 5.02], [STOP, 6.0, 1.25]]);
const AT = { worlds: 1.12, skills: 2.14, galaxy: 3.10, all: 5.10 }, BALL = .40;
// real widths of what the window shows: metres at whole steps of the zoom
const WIDTH = curve([[0, 9.3], [1.1, 12.3], [2.1, 17.0], [3.1, 21.0], [4.2, 24.2], [5.1, log10(8.8e26)], [6, log10(8.8e26)]]), LY = 9.4607e15;
const PALE = [1, .95, .88], DIM = [.74, .69, .63], GRN = [.24, 1, .48], AMB = [1, .74, .42], TONE = [[1, .60, .30], [.35, .80, 1], [1, .80, .62]], up = s => String(s || '').toUpperCase();
/* what comes in over the edge of the film once the ship is out: rocks and pieces, [time at the edge, direction, size, how far out, kind] */
const ROCKS = [[3.86, 2.65, .30, 1.5, 3], [4.22, .42, .42, 1.6, 4], [4.70, -2.45, .36, 1.5, 4], [5.05, -.55, .60, 1.7, 3], [5.40, 1.95, .46, 1.5, 3], [5.62, 3.05, .74, 1.8, 4], [5.86, -.95, .52, 1.6, 3]];

export async function makeScene7(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {}), D = o.data || {}, PR = Object.values(D.PROJECTS || {}).slice(0, 3), ST = (D.PROJECTS || {}).stayora || {}, cats = chart(D), stat = (ST.stats || []).find(x => /test/i.test(x[1])), TESTS = stat ? parseInt(stat[0], 10) || 270 : 270, PROOF = stat ? up(stat[0] + ' ' + stat[1]) : 'AUTOMATED TESTS';
  const w = await makeReveal(E.R, { step: p => step(p * .5), small: !!o.touch }); await step(.5); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: { value: w.mir.texture }, tN: w.tN, step: p => step(.5 + p * .45) }), hud = makeHud({ mono: o.mono, max: 900 }); await step(1);
  for (const m of w.meshes) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap);

  /* ---------- the timeline ---------- */
  const S0 = { flash: 1, fade: 1, power: 0, fov: 50, shake: 0, frost: .06, bars: 0, bloom: .9, lamp: 0, hot: 0, crack: 0 }, S = { ...S0 };
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const g = opt.gentle; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    tl.to(S, { flash: 0, duration: g ? 2.0 : 1.5, ease: 'power2.out' }, .02).to(S, { power: .35, duration: .06, ease: 'none' }, 1.15).to(S, { power: .1, duration: .10, ease: 'none' }, 1.24).to(S, { power: 1, duration: .5, ease: 'power1.in' }, 1.42)
      .to(S, { fov: g ? 52 : 66, duration: .9, ease: 'power2.in' }, THUD).to(S, { fov: 50, duration: 1.3, ease: 'power2.out' }, THUD + .95).to(S, { lamp: 1, duration: .5 }, 1.7).to(S, { hot: 1, duration: .9, ease: 'power1.in' }, 3.3)
      .to(S, { shake: 1, duration: .12, ease: 'power2.out' }, THUD).to(S, { shake: .25, duration: .8 }, THUD + .12).to(S, { shake: .04, duration: .8 }, 3.5).to(S, { shake: .8, duration: 5.4, ease: 'power2.in' }, 5.2).set(S, { shake: 0 }, STOP)
      .to(S, { bars: 1, duration: 1.1, ease: 'power2.inOut' }, STOP + .15).to(S, { bloom: 1.15, duration: .8 }, 9.6).to(S, { bloom: .75, duration: .8 }, 13.2); };

  /* ---------- places ---------- */
  let port = false, m = 1, fin = {}, last = -1, idle = 0; const base = { k: 1, x: 1 }, c = { x: 0, y: 0 }, st = { t: 0, L: 0, z: 0, shot: 0 }, sp = { fov: new Spring(50, 9), hy: new Spring(0, 8) };
  const L = t => t < PULL ? ZOOM(t) : mix(6, fin.L || 6.3, smooth(PULL, NAME + .3, t)), rad = l => BALL * m * pow(10, AT.all - l);
  // rows and columns: as many dots as there are tests
  const shape = (n, a) => { let best = [n, 1], e = 1e9; for (let r = 3; r < 40; r++) { const q = ceil(n / r), miss = q * r - n, v = abs(log(q / r / a)) + miss * .35; if (v < e) { e = v; best = [q, r]; } } return best; };
  const WP = () => port ? [[-.17, .54, .24], [.20, .02, .19], [-.16, -.46, .16]] : [[-1.02, -.08, .33], [1.02, .36, .25], [.66, -.42, .16]];
  const CP = i => port ? [(i % 2 ? .235 : -.235), .70 - floor(i / 2) * .46, .155] : [[-1.28, -.46, .46, 1.28][i % 4], (i < 4 ? .53 : -.47) + (i % 4 === 1 || i % 4 === 2 ? .06 : 0), .215];
  const rnd = (() => { let s = 9; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(), GX = Array.from({ length: o.touch ? 90 : 150 }, () => { const a = rnd() * 2 * PI, l = 3.35 + 1.55 * pow(rnd(), .75), q = .30 + 1.5 * sqrt(rnd()); return { x: cos(a) * q, y: sin(a) * q, l, r: .040 + .115 * pow(rnd(), 2.4), turn: rnd() * 6.3, tilt: .25 + .75 * rnd(), s: rnd(), k: rnd() < .15 ? 2 : 4, c: rnd() < .4 ? [1, .72, .46] : rnd() < .6 ? [.55, .72, 1] : [.9, .8, .95] }; });

  const v3 = V(0, 0, 0), qs = new T.Quaternion(), qi = new T.Quaternion(), sh = new T.Quaternion(), look = new T.Quaternion(), eu = new T.Euler(), m4 = new T.Matrix4(), tail = [V(-5.3, .34, 2.8), V(5.3, .34, 2.8), V(0, 1.68, 2.3)];
  const fmtW = l => { const e = floor(l + 1e-6), q = pow(10, l - e), p = pow(10, e) * (q < 1.6 ? 1 : q < 3.6 ? 2 : q < 7.5 ? 5 : 10), n = x => String(round(x)).replace(/\B(?=(\d{3})+$)/g, ','); if (l > 26.9) return '93 BILLION LIGHT YEARS'; if (p < 1e3) return n(p) + ' M'; const y = pow(10, l) / LY; if (y < .7) return p >= 1e12 ? n(p / 1e12) + ' BILLION KM' : p >= 1e9 ? n(p / 1e9) + ' MILLION KM' : n(p / 1e3) + ' KM'; const ey = floor(log10(y) + 1e-6), qy = y / pow(10, ey), py = pow(10, ey) * (qy < 1.6 ? 1 : qy < 3.6 ? 2 : qy < 7.5 ? 5 : 10); return py >= 1e9 ? n(py / 1e9) + ' BILLION LIGHT YEARS' : py >= 1e6 ? n(py / 1e6) + ' MILLION LIGHT YEARS' : n(py) + ' LIGHT YEAR' + (py < 1.5 ? '' : 'S'); };

  /* ---------- words: names of the worlds and of the constellations, the scale, the report ---------- */
  function words(t, l) {
    const U = hud.U, ia = 1 / E.asp, fs = base.fs, T_ = (s, x, y, z, col, a, al = 0) => hud.text(4, s, x * ia, y, z, col, a, al, ia), LN = (x0, y0, x1, y1, w_, col, a) => { const dx = x1 - x0, dy = y1 - y0; if (abs(dy) < 1e-4) hud.line(4, x0 * ia, y0, x1 * ia, y1, w_, col, a); else if (abs(dx) < 1e-4) hud.line(4, x0 * ia, y0, x1 * ia, y1, w_ * ia, col, a); };
    hud.begin(); U.uT.value = t; U.uBlur.value = 0; U.uOn.value = 1; U.uGl.value = 0; if (api.poster) { hud.end(); return; }
    // the edge of the film, like in the other scenes
    if (base.cap) { const yb = -(1 + E.pic.y) / 2, f = min(.034, (1 - E.pic.y) * .30), xb = E.pic.x * .985, a = .42 * smooth(1.2, 2.0, t) * (1 - smooth(STOP, STOP + .3, t)); hud.text(4, 'SCENE 7 OF 7', -xb, yb, f, [1, .80, .56], a, 0, ia); hud.text(4, 'REVEAL', xb, yb, f, [1, .80, .56], a, 1, ia); }
    { const a = smooth(5.82, 6.08, t) * (1 - smooth(7.02, 7.2, t)), k = pow(10, AT.worlds - l) * m; if (a > .01) WP().forEach(([x, y, r], i) => { if (!PR[i]) return; const s = fs * 1.25, px = c.x + x * k, py = c.y + (y - r * 1.10) * k - s * 1.3; hud.shade(4, px * ia, py - s * .5, s * 9 * ia, s * 4.6, .5 * a); T_(up(PR[i].name), px, py, s, PALE, 1.15 * a, .5); if (base.sub && PR[i].sub) T_(up(PR[i].sub), px, py - s * 1.15, fs * .74, TONE[i], .85 * a, .5); }); }
    { const a = smooth(7.3, 7.6, t) * (1 - smooth(8.22, 8.42, t)), k = pow(10, AT.skills - l) * m; if (a > .01) cats.slice(0, 8).forEach((q, i) => { const [x, y, r] = CP(i); q.by.forEach(([u, v]) => { const pt = j => { const e = j < q.stars.length ? [q.stars[j].x, q.stars[j].y] : q.aid[j - q.stars.length]; return [(c.x + (x + e[0] * r) * k) * ia, c.y + (y + e[1] * r) * k]; }, A = pt(u), B = pt(v); if (max(abs(A[0]), abs(A[1])) < 1.4) hud.line(4, A[0], A[1], B[0], B[1], .0042, TONE[i % 3], .55 * a); }); T_(up(q.name), c.x + x * k, c.y + (y - r * 1.38) * k, fs * (port ? .86 : .98), PALE, 1.0 * a, .5); }); }
    // the scale of the map: it jumps by steps, faster and faster
    { const a = smooth(3.7, 4.1, t) * (1 - smooth(STOP - .03, STOP, t)); if (a > .01) { const W = t < 5.2 ? log10(max(3, st.z * 1.7)) : mix(log10(st.z * 1.7), WIDTH(l), smooth(5.2, 5.75, t)), f = W - floor(W + 1e-6), x = -E.pic.x * E.asp + base.pad, y = port ? -E.pic.y - .070 : -E.pic.y + base.pad * 1.15, w_ = base.bar * (.55 + .45 * f), s = fs * .95; hud.shade(4, (x + base.bar * .8) * ia, y + s, base.bar * 3.2 * ia, s * 7, .45 * a); LN(x, y, x + w_, y, .0040, AMB, 1.2 * a); for (const q of [0, .5, 1]) LN(x + w_ * q, y - .001, x + w_ * q, y + (q === .5 ? .010 : .018), .0036, AMB, 1.2 * a); T_(fmtW(W), x, y + s * 1.35, s, PALE, 1.1 * a); } }
    /* the report */
    const rb = rad(l), pt = fin.pitch * rb / fin.rf, x0 = c.x - fin.col * pt, y0 = c.y + fin.row * pt, x1 = x0 + (fin.cols - 1) * pt, y1 = y0 - (fin.rows - 1) * pt, h = smooth(LIT - .3, LIT + .15, t); st.lit = lit(t);
    if (t > PULL) { if (h > .01) { const s = fs * 1.12, y = y0 + pt * .5 + s * (port ? 2.6 : 1.7); T_(up(ST.name || '') + ' TEST REPORT', x0 - fin.rf, y, s, PALE, 1.0 * h); if (port) T_(PROOF, x0 - fin.rf, y - s * 1.35, s * .90, GRN, 1.05 * h); else T_(PROOF, x1 + fin.rf, y, s, GRN, 1.05 * h, 1); }
      if (!port && fin.side) for (let r = 0; r < fin.rows; r++) { const k = smooth(0, 6, st.lit - (r + 1) * fin.cols + 2), p = round((r + 1) / fin.rows * 100); if (k > .01) T_('[' + String(p).padStart(3) + '%]', x1 + pt * .9, y0 - r * pt, min(fs * .80, pt * .56), GRN, .62 * k); }
      { const k = smooth(LIT + .15, LIT + .5, t), s = fs * .95, yl = y1 - pt * .62 - s * 1.0, xl = c.x; if (k > .01) { LN(xl, c.y - rb * 1.7, xl, mix(c.y - rb * 1.7, yl + s * .8, k), .0036, PALE, .95 * k); hud.shade(4, xl * ia, yl, s * 12 * ia, s * 3, .4 * k); T_('YOU WERE HERE', xl, yl, s, PALE, 1.1 * smooth(.5, 1, k), .5); } } }
    hud.end();
  }
  const lit = t => t < PULL ? 0 : (fin.cols * fin.rows + 30) * pow(clamp((t - PULL) / (LIT - PULL)), 1.7);

  const P = [], links = []; { const K = (D.CONFIG || {}).links || {}, q = s => { const a = typeof document !== 'undefined' && document.querySelector(s); return a ? a.href : ''; }, add = (text, href) => { if (href) links.push({ text, href }); }; add('Email', q('#contact a[href*="mail.google"]')); add('WhatsApp', q('#contact a[href*="wa.me"]')); add('Resume', K.resume); add('LinkedIn', K.linkedin); add('GitHub', K.github); }
  const EMPTY = { passes: ROCKS.map(([t, a, s, d]) => ({ t: t + .1, x: cos(a) * 2, y: sin(a) * 1.4, v: 22, s })) };
  const api = {
    dur: DUR, S, st, bh: w, w, ck, hud, db: { passes: EMPTY.passes, scene: [E.scene, E.cam], render() {} }, hits: [], name: 'Reveal', poster: false, at: { x: .5, y: .1 }, heavy: 10.3, warm: [.8, 3.7, 6.6, 14], posterT: [2.0, 0], mats: [...w.materials], extra: [[E.scene, E.cam]],
    beatAt: () => 0, clockAt: t => t, score: { thud: THUD, stop: STOP, beat1: BEAT, pull: PULL, lit: LIT, name: NAME, out: OUT, zoom: ZOOM, lamps: [.94, 1.34, 1.74, 2.14, 2.42].map(z => { let t = THUD; while (OUT(t) < z && t < 5) t += .004; return t; }) },
    links, linksOn: t => t > NAME + .75, final: t => smooth(NAME, NAME + .8, t), last: true, pace: () => 1,
    tell: t => t > NAME ? 'The whole universe was one green dot in a test report: ' + PROOF.toLowerCase().replace(' ci', ' CI') + '. My name, my role and the contact links are on the screen.' : '',
    begin(g) { opt.gentle = !!g; api.poster = false; idle = 0; build(); api.layout(); api.settle(0); },
    layout() {
      const a = E.asp; port = a < 1; base.k = clamp(1.05 / a, 1, 1.95); api.bars(); const px = E.cv.clientHeight || E.H, s = 2 / px;      // s = one page pixel
      m = port ? 1 : min(1, a / 1.62); base.x = clamp(.466 * base.k * a * .985 / (.466 * 1.778 * .985), .40, 1); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x; base.fs = clamp(.030, 10.5 * s, .060); if (port) base.fs = clamp(.026, 11 * s, .05); base.sub = !port && a > 1.5 && px > 560; base.pad = port ? .05 : .075; base.bar = port ? .20 : .34; base.cap = !port && min(.034, (1 - base.py) * .30) * px / 2 >= 6.5;
      const H_ = E.cv.clientHeight || E.H, R_ = api.room || { top: 60, bottom: H_ * (port ? .52 : .56) }, f = fin, y1 = 1 - 2 * R_.top / H_ - base.fs * (port ? 3.8 : 2.5), y0 = 1 - 2 * R_.bottom / H_ + base.fs * 2.4, hgt = max(y1 - y0, .2), side = a > 1.5, xr = min(port ? a * .84 : a * .80, 1.18), [cols, rows] = shape(TESTS, clamp(2 * xr / hgt, .7, 3.5)); f.cols = cols; f.rows = rows; f.side = side; f.pitch = min(2 * xr / (cols - 1), hgt / (rows - 1)); f.rf = f.pitch * .285; f.col = floor(cols * .42); f.row = floor(rows * .5);
      const cy = (y0 + y1) / 2; f.x = (f.col - (cols - 1) / 2) * f.pitch; f.y = cy + ((rows - 1) / 2 - f.row) * f.pitch; f.L = AT.all + log10(BALL * m / f.rf);
    },
    bars() { const a = E.asp, b = S.bars, px = port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); base.py = py; E.setBars(mix(px, 1, b), mix(py, 1, b)); },
    resize(W, H) { ck.dust.uPxH.value = H; api.layout(); },
    settle(t) { last = -1; api.update(t, 0, true); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); const PO = api.poster, g = opt.gentle; if (PO) Object.assign(S, { flash: 0, power: 1, fov: 50, shake: 0, lamp: 1, bars: 0 }); if (t >= DUR - .03) idle += dt; const now = t + idle;
      if (last < 0 || abs(t - last) > .5) snap = true; last = t; st.t = t; const l = st.L = L(t), l0 = L(max(t - (g ? .004 : .012), 0)), z = st.z = OUT(t), inside = z < 2.6; api.bars();

      /* the seat in the ship: it shudders, slides back and leaves through the hatch */
      const amp = (g ? .08 : 1) * S.shake * (1 - smooth(4.6, 5.4, t)), a = amp * .0062, f = t * 15; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, wob(f * .8, 5) * a * 1.5));
      const near = .40 * (1 - smooth(0, 1.2, z)), H0 = E.eyeOff; H0.set(wob(t * .37, 8) * .004, wob(t * .31, 9) * .004 + wob(f * 1.7, 12) * amp * .0022, 0); const fwd = port ? .35 : .35 + .20 * clamp((1 - base.x) / .25); E.seat.set(0, .064 * near + .03 * smooth(.3, 2.2, z) + 1.25 * smooth(3, 11, z), -fwd * near + z); E.headK = (g ? .5 : 1) * .85 * (1 + 2.5 * smooth(3, 14, z));
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt), tv = tan(fv * RAD / 2) * mix(base.k, port ? 1.35 : base.k, smooth(1, 6, z)), cam = E.cam, sea = z < 420; look.identity(); if (z > 2) look.setFromEuler(eu.set(-.050 * smooth(3, 10, z) * (1 - smooth(20, 90, z)), 0, .10 * (g ? .3 : 1) * smooth(2.6, 7, z) * (1 - smooth(9, 60, z)))); E.view(dt, 2 * atan(tv) / RAD, look, sh);

      /* the middle of the world on the window. While the ship is near, it follows the head like a real thing far away */
      const M = cam.projectionMatrix.elements, rise = port ? .30 : .128 * min(base.k, 1.4); qi.copy(cam.quaternion).invert(); v3.set(0, rise, -1).normalize().applyQuaternion(qi); const hx = (M[0] * v3.x + M[8] * v3.z) / -v3.z, hy = (M[5] * v3.y + M[9] * v3.z) / -v3.z, home = 1 - smooth(4.9, 6.1, t), sk = g ? 0 : S.shake * smooth(5.4, 6.2, t) * (t < STOP ? 1 : 0) * .011;
      c.x = hx * E.asp * home + wob(t * 17, 31) * sk; c.y = hy * home + wob(t * 19, 32) * sk; if (t > PULL) { const s = rad(l), s0 = rad(6), k = (s0 - s) / max(s0 - fin.rf, 1e-6); c.x = fin.x * k; c.y = fin.y * k; }
      if (PO) { c.x = api.at.cx * E.asp; c.y = api.at.y; }
      const zoom = .4663 / (tv / (port ? 1 : base.k)), hs = (port ? .60 : .86 * m) * mix(1, zoom, home * .8) * (1 + .035 * smooth(0, 5, t)) * (PO ? api.at.r ? min(1, api.at.r * 1.1 / .86) : .42 : 1), px = 2 / E.H, turn = -.20 + (g ? .3 : 1) * .10 * smooth(4.5, 7, t);
      for (const q of [w.S]) { q.uAsp.value = E.asp; q.uPx.value = px; q.uT.value = now; }
      const s = (lv, q) => pow(10, lv - q);

      /* what is behind the ship */
      w.back.begin(); w.over.begin(); const B = l < .8 || z < 400 ? w.back : w.over;
      { const q = hs * s(0, l), q0 = hs * s(0, l0), a = 1 - smooth(2.5, 3.0, l); w.back.put(c.x, c.y, q, turn, c.x, c.y, q0, a, [1, 1, 1], 0, 2); const gl = smooth(.7, 1.4, l) * (1 - smooth(2.6, 3.2, l)); if (gl > 0) w.back.put(c.x, c.y, .13, 0, c.x, c.y, .13, gl, [1.6, 1.0, .55], 3); }
      { const a = smooth(2.25, 2.85, l) * (1 - smooth(4.4, 4.9, l)), q = 1.02 * m * s(AT.galaxy, l), q0 = 1.02 * m * s(AT.galaxy, l0); if (a > 0 && q < 40) w.back.put(c.x, c.y, q, .32 + .05 * now, c.x, c.y, q0, a, [1.25, 1.15, 1.1], 2, 1.6, 0, .74); }
      if (l > 2.9) for (const q of GX) { const k = s(q.l, l) * m, k0 = s(q.l, l0) * m, r = q.r * k, a = smooth(2.9, 3.5, l) * (1 - smooth(4.25, 4.65, l)) * smooth(1.1, .30, r) * smooth(.0011, .004, r); if (a > .01 && abs(q.x * k) - r * 2 < E.asp && abs(q.y * k) - r * 2 < 1) w.back.put(c.x + q.x * k, c.y + q.y * k, r * (q.k === 2 ? 1 : 1), q.turn, c.x + q.x * mix(k, k0, .5), c.y + q.y * mix(k, k0, .5), q.r * mix(k, k0, .5), a, q.k === 2 ? [1.2, 1.1, 1.05] : q.c, q.k, q.k === 2 ? 1.6 : 1, q.s, q.tilt); }
      // the constellations: stars, and thin lines between them
      { const a = smooth(1.25, 1.6, l) * (1 - smooth(2.75, 3.05, l)); if (a > .01) { const k = s(AT.skills, l) * m, k0 = s(AT.skills, l0) * m; cats.slice(0, 8).forEach((q, i) => { const [x, y, r] = CP(i), ps = [...q.stars.map(e => [e.x, e.y]), ...q.aid], col = TONE[i % 3]; ps.forEach(([u, v], j) => { const X = x + u * r, Y = y + v * r, big = j < q.stars.length, z_ = (big ? .052 : .026) * (.55 + .45 * min(k, 3)); w.over.put(c.x + X * k, c.y + Y * k, z_, 0, c.x + X * k0, c.y + Y * k0, z_, a, big ? [1.7 * (.5 + .5 * col[0]), 1.7 * (.5 + .5 * col[1]), 1.7 * (.5 + .5 * col[2])] : [.6, .6, .7], 3); }); }); } }
      // the three worlds, over the edge of the film: huge at first, then small. The side that is lit looks at the hole
      { const k = s(AT.worlds, l) * m, k0 = s(AT.worlds, l0) * m, a = (1 - smooth(2.3, 2.7, l)) * smooth(5.2, 5.35, t) * smooth(30, 12, k); if (a > .01) WP().forEach(([x, y, r], i) => { if (PR[i]) w.over.put(c.x + x * k, c.y + y * k, r * k * 1.15, atan2(y, x), c.x + x * k0, c.y + y * k0, r * k0 * 1.15, a, [1, 1, 1], 1, 1, i); }); }
      // rocks that the seat overtakes on its way back: from the edge inwards
      for (const [t0, an, r, far, kind] of ROCKS) { const u = t - t0; if (u < -.25 || u > 2.4) continue; const at = q => far / (1 + max(q + .25, 0) * 3.4 + pow(max(q, 0), 2) * 5), d = at(u), d0 = at(u - (g ? .004 : .014)), cx = c.x * smooth(1.2, .1, d), cy = c.y * smooth(1.2, .1, d), k = port ? .72 : 1, X = cos(an) * mix(E.asp, 1, .35), Y = sin(an) * 1.05, a = smooth(-.25, -.12, u) * (1 - smooth(1.5, 2.3, u)) * (1 - smooth(6.2, 6.6, t)); w.over.put(cx + X * d, cy + Y * d, r * d * k, atan2(Y, X) + u * .22 * (kind - 3.5), cx + X * d0, cy + Y * d0, r * d0 * k, a, [1, 1, 1], 1, 1, kind); }

      /* the ship */
      const vis = sea; ck.group.visible = vis && z < 60; w.ship.visible = vis && z > .3; const sm = 1 - smooth(120, 400, z);
      if (z > 3 && vis) { const blink = .55 + .45 * smooth(.2, .9, sin(t * 5.2)), T1 = [[1.8, .12, .08], [.10, 1.6, .40], [1.5, 1.5, 1.6]]; tail.forEach((p, i) => { v3.copy(p).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); const r = clamp(1.6 / z, .012, .22) * (i === 2 ? .45 : 1); w.over.put(v3.x * E.asp, v3.y, r, 0, v3.x * E.asp, v3.y, r, smooth(3, 5, z) * sm * (i === 2 ? blink : 1), T1[i], 3); }); v3.set(0, .03, 2.5).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); const r = clamp(3.4 / z, .010, .5); w.over.put(v3.x * E.asp, v3.y, r, 0, v3.x * E.asp, v3.y, r, smooth(4, 9, z) * (1 - smooth(5.5, 6.0, t)), [1.0, .62, .32], 3); }
      { const H = w.H; H.uLamp.value = S.lamp * .72; H.uHot.value = S.hot; H.uEye.value.copy(cam.position); H.uLit.value.setRGB(1.15, .72, .38); H.uSeen.value = 1; }

      /* light in the cabin: warm, from the disk */
      { const U = ck.U, k = 1.15, br = .92 + .08 * sin(t * 1.3); U.uLC.value.setRGB(1.05 * k * br, .66 * k * br, .36 * k * br); U.uL.value.set(0, rise * 1.2, -1).normalize(); U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = 0; U.uT.value = t; U.uPow.value = S.power; U.uHud.value = .35 + .65 * S.power; U.uFrost.value = S.frost * (1 - smooth(.2, 1.4, z)); U.uCrack.value = 0; U.uAmb.value.setRGB(.030, .021, .014); U.uIce.value = 1; U.uAsc.value = 5; U.uOrb.value.set(.5, 65, 0); for (let i = 0; i < 24; i++) U.uTrail.value[i].set(.08 + .84 * i / 23, .5); U.uVel.value = 0; U.uPulse.value.set(t, 1); ck.dust.uPush.value.set(0, .01 * t, z * 1.0); ck.dust.uDust.value = .9 * (1 - smooth(.6, 1.6, z)); }

      w.back.end(); w.over.end(); { const q = w.D, on = (1 - .75 * home) * (1 - smooth(4.1, 4.75, l)); q.uL.value = l + .02 * now * home; q.uV.value = max((l - l0) * (g ? 1 : 2.4), 0); q.uC.value.set(c.x, c.y); q.uA.value = mix(.55, 1, 1 - home) * max(on, .55 * home); q.uHide.value = home > .5 ? hs * .30 * s(0, l) : 0; w.dust.visible = q.uA.value > .004; }
      { const q = w.B, rb = rad(l), p = t - BEAT, beat = t > BEAT - .1 ? smooth(-.05, .02, p) * exp(-max(p, 0) * 7) + .7 * smooth(.14, .20, p) * exp(-max(p - .20, 0) * 5) : 0; q.uB.value.set(c.x, c.y, rb * (1 + (g ? .10 : .22) * beat), fin.pitch * rb / fin.rf); q.uG.value.set(fin.cols, fin.rows, fin.col, fin.row); q.uK.value.set(smooth(5.05, 5.75, l), smooth(5.5, 5.98, l), lit(t), beat + .35 * smooth(NAME, NAME + 1, t) * (.5 + .5 * sin(now * 1.7))); q.uSky.value = 1 - smooth(3.2, 4.0, l); q.uBall.value = smooth(4.05, 4.75, l); q.uAll.value = 1; q.uTurn.value = .35 + .09 * t; const u = smooth(1, 3, l); q.uSkyC.value.setRGB(mix(1.2, .55, u), mix(.62, .45, u), mix(.30, 1, u)); w.field.renderOrder = l > 4.02 ? 40.5 : 1; w.field.visible = true; }
      { const q = w.mirM.uniforms; q.uAsp.value = E.asp; q.uB.value.set(c.x, c.y, hs, turn); } st.mir = z < 3;
      words(t, l);
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = S.fade; E.u(E.grade, 'uTime').value = now; E.u(E.grade, 'uSat').value = 1.1; E.u(E.lens, 'uZoom').value = 0; E.u(E.lens, 'uFringe').value = g ? 0 : .005 * smooth(5.4, 11, t) * (t < STOP ? 1 : 0); E.u(E.lens, 'uGlt').value = 0; E.bloom.intensity = S.bloom;
    },
    render(dt) { E.gpuBegin(); if (st.mir) w.mirror(); E.render(dt); E.gpuEnd(); }, dispose() { w.dispose(); }
  };
  build(); return api;
}
