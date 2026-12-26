// Scene 6, the black hole. Calm (slow approach, the name bends round the hole) > tension (a dive over the disk, the ship breaks) > release (the engines
// fail, free fall) > silence (white, nothing). GSAP runs the timeline; every value here can be asked for at any time t, so the scene can be scrubbed.
import * as T from '../vendor/three.module.min.js';
import { makeBlackHole } from './blackhole.js';
import { makeCockpit, GLASS_GL } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { makeDebris } from './debris.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';
import { timeRate, shipSpeed } from './gr.js';

const { PI, sin, cos, tan, exp, log, sqrt, min, max, abs, floor, atan } = Math, RAD = PI / 180;
export const DUR = 21.9;

/* the flight path: a spline through these points.  t, distance (r_s), height angle, angle round the hole, nose left/right, nose up/down */
const PATH = [
  [0, 47, 6.6, -13, 0, -3.3], [3.4, 40.5, 7.0, -9, 0, -3.5], [6.2, 29, 7.4, -4, 0, -2.6], [8.2, 18.6, 7.2, 5, -2, 0], [9.7, 13.0, 6.8, 18, -7, 0], [11, 9.6, 7.0, 40, -12, -1], [12.2, 7.4, 7.8, 70, -13, -1.5],
  [13.3, 5.7, 9.8, 104, -11, -.5], [14.3, 4.2, 13.2, 138, -6, 1], [15.4, 2.95, 17.5, 164, -2, 1], [16.2, 2.36, 19.6, 172, 0, 0], [17.0, 1.62, 21.2, 176.5, 0, 0], [17.7, 1.0, 22, 178.5, 0, 0], [18.3, .60, 22.3, 179.3, 0, 0], [19, .30, 22.5, 180, 0, 0], [22, .22, 22.5, 180, 0, 0]];
const K = PATH.map(k => [k[0], log(k[1]), k[2], k[3], k[4], k[5]]), TAN = K.map((k, i) => { const a = K[max(i - 1, 0)], b = K[min(i + 1, K.length - 1)]; return k.map((_, c) => c ? (b[c] - a[c]) / (b[0] - a[0] || 1) : 0); });
function path(t, o) { t = clamp(t, 0, K[K.length - 1][0] - 1e-4); let i = 0; while (K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], s = (t - a[0]) / h, s2 = s * s, s3 = s2 * s; for (let c = 1; c < 6; c++) o[c - 1] = (2 * s3 - 3 * s2 + 1) * a[c] + (s3 - 2 * s2 + s) * h * TAN[i][c] + (3 * s2 - 2 * s3) * b[c] + (s3 - s2) * h * TAN[i + 1][c]; o[0] = exp(o[0]); return o; }
const pos = (o, v) => { const e = o[1] * RAD, a = o[2] * RAD; return v.set(sin(a) * cos(e), sin(e), cos(a) * cos(e)).multiplyScalar(o[0]); };

export const HITS = [{ t: 11.9, x: .29, s: .50 }, { t: 13.95, x: -.39, s: .62 }];           // where and when ice hits the windshield

export async function makeScene6(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {});
  const bh = await makeBlackHole(E.R, { name: o.name, font: o.disp, glass: GLASS_GL }); await step(.45); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: bh.tDisk, tN: bh.tN, step }); await step(.85); const hud = makeHud({ mono: o.mono }); await step(1);
  bh.quad.renderOrder = 0; bh.starP.renderOrder = 1; for (const m of bh.meshes) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap, hud.ring); bh.comp.tGlass.value = ck.crackTex;
  const tmpP = [0, 0, 0, 0, 0], db = makeDebris(E, { bh, ck, hits: HITS, path: (t, v) => pos(path(t, tmpP), v), opt });

  /* ---------- the timeline ---------- */
  const S0 = { focus: 1, fade: 0, hud: 0, power: 0, alarm: 0, frost: 0, crack: 0, flash: 0, gain: 2.6, fov: 48, hov: 1, shake: 0, name: 1, zoom: 0, sky: 1, cam: 1, rumble: 0, dust: 1, bloom: .85 }, S = { ...S0 };
  const flick = p => p >= 1 ? 1 : [.1, .7, .2, .9, .15, .6, 1, .5, .95, .8][floor(p * 10)];        // a lamp that comes on, or dies, unevenly
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const gentle = opt.gentle; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  tl.to(S, { fade: 1, duration: 2.2, ease: 'power2.in' }, .15).to(S, { power: 1, duration: .9, ease: flick }, .5).to(S, { hud: 1, duration: .8, ease: 'none' }, .8)
    .to(S, { focus: 0, duration: 1.7, ease: 'power2.inOut' }, 2.0).to(S, { fov: 51, duration: 5.4 }, 2.4)
    .to(S, { gain: 1.45, duration: 6 }, 5).to(S, { gain: 1.05, duration: 3 }, 11)
    // tension
    .to(S, { fov: 63, duration: 4, ease: 'power1.in' }, 7.8).to(S, { fov: gentle ? 66 : 80, duration: 3.4, ease: 'power2.in' }, 11.8)
    .to(S, { alarm: 1, duration: .5, ease: 'none' }, 10.6).to(S, { frost: .24, duration: 3.6, ease: 'power1.in' }, 8.6).to(S, { frost: .50, duration: 3.2, ease: 'power1.inOut' }, 12.2)
    .to(S, { crack: .30, duration: .10, ease: 'power3.out' }, HITS[0].t).to(S, { crack: .47, duration: 1.9, ease: 'power1.inOut' }, HITS[0].t + .10).to(S, { crack: .88, duration: .12, ease: 'power3.out' }, HITS[1].t).to(S, { crack: 1.1, duration: 1.3, ease: 'power1.in' }, HITS[1].t + .12)
    .to(S, { shake: 1, duration: 6.6, ease: 'power2.in' }, 8.8).to(S, { name: 0, duration: 1.6 }, 11.2)
    // release: the engines stop, everything goes quiet, weight disappears
    .to(S, { shake: 0, duration: .5, ease: 'power3.out' }, 15.4).to(S, { alarm: 0, duration: .12, ease: 'none' }, 15.4).to(S, { power: .06, duration: .5, ease: flick }, 15.4).to(S, { hov: 0, duration: 1.15, ease: 'power3.out' }, 15.46)
    .to(S, { fov: gentle ? 70 : 95, duration: 1.5, ease: 'power2.out' }, 15.46).to(S, { gain: .95, duration: 1.2 }, 15.5).to(S, { gain: 4.2, duration: 1.6, ease: 'power2.in' }, 17.6).to(S, { bloom: 1.5, duration: 1.8, ease: 'power2.in' }, 16.9)
    // silence
    .to(S, { zoom: gentle ? 0 : .12, duration: 1.2, ease: 'power3.in' }, 18.1).to(S, { flash: 1, duration: 1.0, ease: gentle ? 'sine.in' : 'power3.in' }, 18.4).to(S, { bloom: gentle ? 2.4 : 7, duration: 1.2, ease: 'power2.in' }, 18.25).to(S, { fade: 0, duration: 1.5, ease: 'power1.inOut' }, 20.2).set(S, {}, DUR); }; build();

  /* ---------- clocks and heartbeat, worked out once for the whole scene ---------- */
  const HZ = 60, N = floor(DUR * HZ) + 2, clock = new Float32Array(N), beat = new Float32Array(N), rate = new Float32Array(N), q5 = [0, 0, 0, 0, 0]; { let a = 0, b = 0; for (let i = 0; i < N; i++) { tl.time(i / HZ, true); const r = path(i / HZ, q5)[0], be = sqrt(1 / r), k = timeRate(r, S.hov * be * .9999); rate[i] = k; clock[i] = a; beat[i] = b; a += k / HZ; b += k * 1.05 / HZ; } tl.time(0, true); }
  const at = (A, t) => { const x = clamp(t * HZ, 0, N - 1.001), i = floor(x); return mix(A[i], A[i + 1], x - i); };

  /* ---------- ship, head ---------- */
  const P = V(0, 0, 0), P2 = V(0, 0, 0), up = V(0, 1, 0), O = V(0, 0, 0), m4 = new T.Matrix4(), qs = new T.Quaternion(), qi = new T.Quaternion(), qe = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), sh = new T.Quaternion(), look = new T.Quaternion(), v = V(0, 0, 0), ax = V(0, 0, 0);
  const sp = { yaw: new Spring(0, 4), pit: new Spring(0, 4), roll: new Spring(0, 3.2), hx: new Spring(0, 7), hy: new Spring(0, 7), hz: new Spring(0, 5), ly: new Spring(0, 6), lp: new Spring(0, 6), fov: new Spring(48, 9) };
  let last = -1, kick = 0, frameSX = 1, port = 0, base = {};
  const o1 = [0, 0, 0, 0, 0], o2 = [0, 0, 0, 0, 0], o3 = [0, 0, 0, 0, 0], push = V(0, 0, 0), st = { t: 0, r: 40, rate: 1, accel: 0, speed: 0, theta: .1 };
  function motion(t) { const h = .04; path(t, o1); path(t - h, o2); path(t + h, o3); const sp1 = log(o1[0] / max(o2[0], .01)) / h, sp2 = log(o3[0] / max(o1[0], .01)) / h, w1 = (o1[2] - o2[2]) * RAD / h, w2 = (o3[2] - o1[2]) * RAD / h; st.rush = -(sp1 + sp2) / 2; st.accel = -(sp2 - sp1) / h; st.turn = (w1 + w2) / 2; st.side = (w2 - w1) / h; }

  const AM = [1, .60, .26], ICE = [.62, .86, 1], RED = [1, .16, .08], DIM = [.85, .55, .32], GRN = [.4, 1, .62];
  const two = n => (n < 10 ? '0' : '') + n, fmt = s => { const c = floor(s * 100 + 1e-4); return two(floor(c / 6000)) + ':' + two(floor(c / 100) % 60) + '.' + two(c % 100); };
  // the side read-outs fade when the engines fail
  let sideA = 1; const hs = { text: (p, a, x, y, z, c, k = 1, al, as) => hud.text(p, a, x, y, z, c, k * sideA, al, as), line: (p, a, b, c, d, w, col, k = 1) => hud.line(p, a, b, c, d, w, col, k * sideA) };
  function drawHud(t) {
    const U = hud.U, al = S.alarm, fall = smooth(15.4, 15.9, t), on = S.hud * mix(S.power, 1, fall), main = mix3(AM, RED, al * .85), rt = st.rate, blink = al > .5 && (t * 1.7 % 1) < .5 ? .35 : 1, L = base.L;
    hud.begin(); U.uT.value = t; U.uBlur.value = smooth(3.0, 4.4, t) * .10 * (1 - fall); sideA = 1 - smooth(15.4, 15.9, t); U.uOn.value = mix(on, 1, fall) * (opt.gentle ? 1 : (t < 1.7 ? (wob(t * 26, 3) > -.1 ? 1 : .25) : 1)); U.uGl.value = opt.gentle ? 0 : clamp(kick * .9 + smooth(14.4, 15.4, t) * .5 * (1 - fall) + (1 - smooth(1.0, 1.9, t)) * .6);
    const z = base.hs, type = (s, a, b) => s.slice(0, Math.ceil(s.length * smooth(a, b, t))), w8 = .040 * ADV * 8;
    const sd = .50 * on * smooth(6.5, 9, t) * sideA; hud.shade(0, w8 / 2, .0, w8 * 1.62, .245, sd); hud.shade(1, w8 / 2, .0, w8 * 1.62, .245, sd);
    // ship clock and Earth clock: the same second, seen from two places
    hs.text(0, type('SHIP CLOCK', .9, 1.5), 0, .073, .0148, DIM, .95); hs.text(0, fmt(at(clock, min(t, 17.7))), 0, .036, .040, fall > .5 ? ICE : main, 1.25);
    hs.line(0, 0, .005, w8 * clamp(rt), .005, .0022, main, 1.3); hs.line(0, 0, .005, w8, .005, .0010, DIM, .35);
    hs.text(0, type('EARTH CLOCK', 1.1, 1.8), 0, -.016, .0148, DIM, .95); hs.text(0, fmt(t), 0, -.043, .026, ICE, .95);
    const f = rt > 1e-4 ? 1 / rt : Infinity; hs.text(0, f > 9999 ? 'EARTH TIME: ∞' : '1 s HERE = ' + (f < 100 ? f.toFixed(2) : f.toFixed(0)) + ' s ON EARTH', 0, -.074, .0128, f > 1.2 ? main : DIM, .95);
    // distance, speed of time, warning
    hs.text(1, type('DISTANCE', 1.0, 1.6), L ? 0 : w8, .073, .0148, DIM, .95, L ? 0 : 1); { const s = st.r.toFixed(st.r < 10 ? 2 : 1), x = L ? hs.text(1, s, 0, .036, .040, main, 1.25) : (hs.text(1, s, w8 - .040, .036, .040, main, 1.25, 1), w8 - .034); hs.text(1, 'r', x + (L ? .008 : 0), .034, .028, main, 1); hs.text(1, 's', x + (L ? .008 : 0) + .0165, .026, .018, main, 1); }
    hs.line(1, 0, .005, w8, .005, .0010, DIM, .35); { const u = clamp(log(st.r) / log(47)); hs.line(1, w8 * (1 - u), .005, w8, .005, .0022, main, 1.3); }
    hs.text(1, type('SHIP TIME RUNS AT', 1.2, 2.0), L ? 0 : w8, -.016, .0148, DIM, .95, L ? 0 : 1); hs.text(1, (rt * 100).toFixed(1) + '%', L ? 0 : w8, -.043, .026, ICE, .95, L ? 0 : 1);
    const warn = t < 8.6 ? '' : t < 10.6 ? 'GRAVITY RISING' : t < 15.4 ? 'HULL STRESS HIGH' : t < 17.7 ? 'ENGINES LOST' : 'EVENT HORIZON'; if (warn) hs.text(1, warn, L ? 0 : w8, -.074, .0140, t < 15.4 ? main : ICE, blink * 1.1, L ? 0 : 1);
    if (fall > .01) { const a = smooth(15.75, 16.3, t) * (1 - S.flash) * (opt.gentle ? 1 : (t < 16.15 ? (wob(t * 30, 5) > -.2 ? 1 : .3) : 1)), stop = t >= 17.7, h = .135, w = h * ADV * 8, d = t - 17.7, glow = stop ? 1.35 * exp(-d * .5) : 1; hud.text(3, 'SHIP CLOCK', 0, h * .90, h * .25, ICE, a * .9, .5); hud.text(3, fmt(at(clock, min(t, 17.7))), 0, 0, h, ICE, a * 1.15 * glow, .5); hud.line(3, -w / 2, -h * .72, -w / 2 + w * clamp(rt), -h * .72, .005, ICE, a * 1.2); hud.line(3, -w / 2, -h * .72, w / 2, -h * .72, .0022, ICE, a * .3);
      hud.text(3, stop ? 'TIME HAS STOPPED, SEEN FROM EARTH' : '1 s HERE = ' + (f < 100 ? f.toFixed(1) : f.toFixed(0)) + ' s ON EARTH', 0, -h * 1.08, h * .23, ICE, a * .9, .5); }
    // the computed shadow edge: light aimed closer than 2.598 r_s never comes back
    const ra = smooth(3.6, 5.0, t) * (1 - smooth(9.6, 11.0, t)); hud.rU.uA.value = ra * on * .8; hud.ring.visible = ra > .01; if (ra > .01 && !port) { const s = 'SHADOW EDGE  b = 2.598 r'; const n = base.n, e = hud.text(2, s, 0, 0, .0150 * n, AM, ra * .95); hud.text(2, 's', e + .001, -.004 * n, .0105 * n, AM, ra * .95); hud.line(2, -.034 * n, -.022 * n, -.006 * n, -.002, .0011, AM, ra * .8); }
    // words on the film frame, there to be flown over
    const a = E.asp, yb = -(1 + E.pic.y) / 2, fs = min(.034, (1 - E.pic.y) * .30) * (port ? .62 : 1), xb = E.pic.x * (port ? .94 : .985), cA = api.poster || !base.cap ? 0 : .42 * S.fade * (1 - smooth(17.6, 18.2, t)); hud.text(4, 'SCENE 6 OF 7', -xb, yb, fs, AM, cA, 0, 1 / a); hud.text(4, 'BLACK HOLE', xb, yb, fs, AM, cA, 1, 1 / a);
    hud.end();
  }
  const mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

  const api = {
    dur: DUR, S, st, bh, beatAt: t => at(beat, t), clockAt: t => at(clock, t), ck, hud, db, hits: HITS, name: 'Black hole', poster: false, at: { x: .5, y: .12 }, mats: [...bh.materials.slice(0, 3)], extra: [[E.scene, E.cam], db.scene],
    // start from the beginning, with or without strong movement
    begin(g) { opt.gentle = !!g; api.poster = false; build(); api.settle(0); },
    // time runs slower for a moment when something hits the glass
    pace(t) { if (opt.gentle) return 1; let k = 1; for (const h of HITS) { const x = t - h.t; k *= 1 - .70 * smooth(-.015, .02, x) * (1 - smooth(.10, .46, x)); } return k; },
    layout() {
      const a = E.asp; port = a < 1; const px = a > 2.2 * .96 / .985 ? 2.2 * .96 / a : port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); E.setBars(px, py); base.cap = !port && min(.034, (1 - py) * .30) * E.cv.clientHeight / 2 >= 6.5;
      base.k = clamp(1.05 / a, 1, 1.95); base.x = clamp(.466 * base.k * a * px / (.466 * 1.778 * .985), .40, 1); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x; bh.comp.uKx.value = base.x; base.L = 0; base.hs = port ? .86 : 1; const n = base.n = min(base.x, 1);
      const w = .040 * ADV * 8, put = (i, x, y, z, ry, s) => { hud.U.uM.value[i].compose(v.set(x, y, z), qe.setFromEuler(eu.set(0, ry, 0)), P2.set(s, s, s)); };
      if (port) { const q = .305 * a * px / (.462 * .955); put(0, -q, .47, -.93, 0, .78); put(1, q - w * .78, .47, -.93, 0, .78); } else { put(0, -.535 * n, .012, -.97, .36, n); put(1, (.535 - w * .936) * n, .012, -.97 + w * .352 * n, -.36, n); }
    },
    resize(W, H, q) { bh.resize(W, H, q); bh.setStars(q.stars); ck.dust.uPxH.value = H; db.resize(W, H, q); api.layout(); base.H = H; base.march = q.march; },
    // jump: put all springs at rest for time t (scrubbing, tests)
    settle(t) { last = -1; kick = 0; api.update(t, 0, true); },
    hit(k) { kick = max(kick, k); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); if (api.poster) { S.focus = .10; S.fade = .9; S.hud = 0; S.power = 0; S.name = 0; S.gain = 3; } st.t = t; if (last < 0 || abs(t - last) > .5) snap = true; if (!snap) for (const h of HITS) if (last < h.t && t >= h.t) kick = max(kick, opt.gentle ? .12 : 1); last = t; st.beat = at(beat, t); st.clock = at(clock, t);
      path(t, o1); st.r = o1[0]; motion(t); st.rate = at(rate, t); const r = st.r, w01 = S.hov; pos(o1, P);
      // heading: towards the hole, plus the planned turn; the bank follows the turn; all through damped springs
      m4.lookAt(P, O, up); qs.setFromRotationMatrix(m4); const bank = clamp(st.turn * .62, -.5, .5) * (opt.gentle ? .25 : 1) * w01, tv = tan(S.fov * RAD / 2) * base.k, pt = api.poster ? -atan(api.at.y * tv) : o1[4] * RAD, yw = api.poster ? atan(api.at.x * tv * E.asp * cos(pt)) : o1[3] * RAD * (opt.gentle ? .7 : 1);      // start screen: turn the nose so that the hole stands at api.at
      const yaw = snap ? sp.yaw.snap(yw) : sp.yaw.step(yw, dt), pit = snap ? sp.pit.snap(pt) : sp.pit.step(pt, dt), roll = snap ? sp.roll.snap(bank) : sp.roll.step(bank + (1 - w01) * .10 * sin(t * .9), dt); qs.multiply(qe.setFromEuler(eu.set(pit, yaw, roll))); qi.copy(qs).invert();
      // shake grows with real acceleration and with the tidal pull; hits add a jolt
      kick *= exp(-dt * 5.5); const amp = opt.gentle ? 0 : (S.shake * .85 + clamp(abs(st.accel) * .16 + abs(st.side) * .10, 0, .35) * w01 * (1 - S.focus)) + kick * 2.2, a = amp * .0062, f = t * 13; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, (wob(f * .8, 5)) * a * 1.5));
      const g = clamp(st.accel * .010, -.05, .05) * w01 * (opt.gentle ? .3 : 1), sg = clamp(st.side * .012 + st.turn * .012, -.045, .045) * w01 * (opt.gentle ? .3 : 1), H = E.eyeOff, bo = opt.gentle ? 0 : (1 - w01) * .02; H.z = snap ? sp.hz.snap(g) : sp.hz.step(g, dt); H.x = (snap ? sp.hx.snap(-sg) : sp.hx.step(-sg, dt)) + wob(t * .37, 8) * .004 + wob(f * 1.3, 11) * amp * .0022; H.y = (snap ? sp.hy.snap(0) : sp.hy.step(kick * .012, dt)) + wob(t * .31, 9) * .004 + bo * sin(t * .8) + wob(f * 1.7, 12) * amp * .0022;
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt), vf = 2 * atan(tan(fv * RAD / 2) * (port ? mix(base.k, 1.25, smooth(50, 95, fv)) : base.k)) / RAD; look.identity(); E.view(dt, vf, look, sh);

      const wc = E.world(P, qs), cam = E.cam, C = bh.comp; bh.disk.uGain.value = S.gain; bh.setPix(2 * tan(vf * RAD / 2) / (base.H * base.march)); bh.update(wc, w01 * .9999, t);
      C.uRow.value[0].set(0, 6.9, 5.1); C.uRow.value[1].set(0, -6.8, 5.0); C.uNameA.value = S.name; C.uDef.value = S.focus; C.uCrack.value = S.crack; C.uEye.value.copy(cam.position); C.uHead.value.extractRotation(cam.matrixWorld); C.uGlow.value = 1.0; bh.star.uShut.value = opt.gentle ? 0 : .5;
      // light from the bright, approaching side of the disk
      { const az = (o1[2] - 82) * RAD, k = 4.3; v.set(sin(az) * k, 0, cos(az) * k).sub(P); const d = v.length(); ck.U.uL.value.copy(v).normalize().applyQuaternion(qi); const e = (2.0 / (1 + (d / 15) ** 1.7)) * S.gain * (1 + .05 * wob(t * 5, 21)) * (1 + (1 - w01) * .4) * S.fade, hot = smooth(14, 3, d); ck.U.uLC.value.setRGB(1 * e, mix(.60, .80, hot) * e, mix(.30, .62, hot) * e); }
      const U = ck.U; U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = S.alarm; U.uT.value = t; U.uPow.value = S.power; U.uHud.value = S.hud * S.power; U.uFrost.value = S.frost; U.uCrack.value = S.crack; { const k = S.fade * (1 + 9 * (1 - w01)); U.uAmb.value.setRGB(.014 * k, .017 * k, .024 * k); } U.uIce.value = S.fade * (1 + 1.2 * (1 - w01)); U.uOrb.value.set(r, o1[2] * RAD, st.rate); U.uPulse.value.set(at(beat, t), max(st.rate, .002));
      const tr = U.uTrail.value; for (let i = 0; i < 24; i++) { path(max(t - i * .34, 0), o2); const c = cos(o2[1] * RAD) * o2[0]; tr[i].set(sin(o2[2] * RAD) * c, -cos(o2[2] * RAD) * c); }
      // dust: drifts, is pushed by acceleration, floats up when weight is gone
      push.set(-.035 * t - st.turn * .06, .012 * t + smooth(15.4, 18.5, t) * .22, .03 * t + clamp(st.rush, 0, 2) * .05); ck.dust.uPush.value.copy(push);
      // ring on the edge of the shadow
      st.theta = PI - bh.psiC; ax.copy(P).normalize().negate().applyQuaternion(qi); hud.rU.uAx.value.copy(ax); hud.rU.uTh.value = st.theta; hud.rU.uVPS.value.copy(U.uVPS.value);
      { const u = v.crossVectors(up, ax).normalize(), th = st.theta, f = -.62, w = P2.crossVectors(ax, u), d = V3.copy(ax).multiplyScalar(cos(th)).addScaledVector(u, -sin(th) * cos(f) * 1.0).addScaledVector(w, sin(th) * sin(f)); d.multiplyScalar(.97 / max(-d.z, .2)); hud.U.uM.value[2].makeTranslation(d.x + .036 * base.n, d.y + .020 * base.n, d.z); }
      v.copy(ax).multiplyScalar(1.0); v.y += .015; hud.U.uM.value[3].makeTranslation(v.x, v.y, v.z);
      drawHud(t);
      // picture area still to be drawn: above the dashboard, inside the film frame
      { let y = 1; for (const b of ck.brow) { v.set(b.x * base.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); y = min(y, v.y); } bh.pic.set(-E.pic.x, clamp(y - .02, -E.pic.y, .5), E.pic.x, E.pic.y); }
      db.update(t, dt, snap, { P, qs, qi, S, st, cam, wc, L: U.uL.value, LC: U.uLC.value });
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = S.fade < 1 && t > 10 ? S.fade : smooth(0, 1, S.fade); E.u(E.grade, 'uTime').value = t; E.u(E.lens, 'uZoom').value = S.zoom; E.u(E.lens, 'uFringe').value = opt.gentle ? 0 : kick * .03; E.bloom.intensity = S.bloom;
    },
    render(dt) { E.gpuBegin(); bh.render(); db.render(); E.render(dt); E.gpuEnd(); }
  };
  const V3 = V(0, 0, 0);
  return api;
}
