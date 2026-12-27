// Scene 2, warp. Drifting over the rings of Saturn behind a small ship (calm) > a run low over the rings while the stars bend ahead (tension) > the tunnel
// (release) > all the light of the sky shrinks to one point, then everything stops: total silence in front of another galaxy. Every value can be asked for at any time t.
import * as T from '../vendor/three.module.min.js';
import { makeVoyage, seen } from './voyage.js';
import { makeCockpit } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { makeDebris } from './debris.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';
import { blackbodyTable, BB_T0, BB_T1 } from './gr.js';

const { PI, sin, cos, tan, exp, log, log10, sqrt, min, max, abs, floor, ceil, round, atan, pow, sinh, cosh, tanh } = Math, RAD = PI / 180;
export const DUR = 16.4;
const CH = 3.3, ESC = 4.35, J = 6.7, CL = 10.35, STOP = 11.2, BACK = 13.0, C = 299.792, YEAR = 31557600, FAR = 31e6;      // the Whirlpool Galaxy is 31 million light years away (NASA, Messier 51)

/* speed as rapidity e: v/c = tanh(e). In the picture it follows the drive up to 97 % of light speed and then stays near it; only the last second shows what the true
   speed would do to the sky: one point of light. The read-outs use the true speed, which is what a trip of 31 million light years in four and a half seconds of ship time takes */
const E1 = 1.912, tunnel = t => E1 + .32 * smooth(J, J + 1.1, t) + .10 * sin((t - J) * 1.7) * smooth(J, J + .6, t), E2 = tunnel(CL);
const rap = t => t < CH ? .012 : t < J ? .012 + 1.9 * pow((t - CH) / (J - CH), 3.2) : t < CL ? tunnel(t) : E2 + (8.4 - E2) * pow(min((t - CL) / (STOP - CL), 1), 2.2);
const bend = (t, d) => { if (t < STOP) return exp(-rap(t)); const x = clamp((t - STOP) / d), k = exp(-8.4); return x >= 1 ? 1 : mix(k, 1, 1 - pow(1 - x, 3)); };
const real = (t, e) => t < J ? rap(t) : mix(E1, e, pow(min((t - J) / (STOP - J), 1), 1.12)), trip = e => { let d = 0; const n = 900, h = (STOP - J) / n; for (let i = 0; i < n; i++) d += sinh(real(J + (i + .5) * h, e)) * h; return d; };
const ETOP = (() => { let a = 20, b = 50; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (trip(m) > FAR * YEAR) b = m; else a = m; } return (a + b) / 2; })();
// the way along the rings (1000 km) and the distance from home (light seconds), added up once
const HZ = 240, NR = ceil((J + 1.2) * HZ), RUN = new Float32Array(NR + 2), NF = ceil(STOP * HZ), HOME = new Float64Array(NF + 2); { let a = 0, b = 1.4e9 / 299792.458; for (let i = 0; i <= NR; i++) { RUN[i] = a; a += sinh(rap((i + .5) / HZ)) * C / HZ; } RUN[NR + 1] = a; for (let i = 0; i <= NF; i++) { HOME[i] = b; b += sinh(real((i + .5) / HZ, ETOP)) / HZ; } HOME[NF + 1] = b; }
const table = (A, n, t) => { const x = clamp(t * HZ, 0, n), i = floor(x); return mix(A[i], A[i + 1], x - i); }, run = t => table(RUN, NR, t), home = t => t < STOP ? table(HOME, NF, t) : FAR * YEAR;
// smooth curves through given points
const curve = K => t => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const s = k => { const a = K[max(k - 1, 0)], b = K[min(k + 1, K.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * s(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * s(i + 1); };
const HIGH = curve([[0, 7.4], [2.4, 6.2], [3.6, 4.4], [4.6, 1.9], [5.3, 1.15], [5.9, 1.3], [6.5, 3.4], [7.4, 9]]);                                                // height over the rings
const YAW = curve([[0, 43], [2.2, 39], [3.4, 29], [4.4, 11], [5.2, 1.5], [5.8, 0], [6.7, 0], [7.5, -8], [8.5, 7], [9.5, -5], [10.3, 0], [11.2, 0], [20, 0]]), PITCH = curve([[0, -9], [2.4, -9.5], [3.8, -10], [5.0, -8], [6.0, -5], [6.7, 0], [7.7, 2.5], [8.8, -1.5], [9.8, 1.5], [10.4, 0], [11.2, 0], [12.5, 1.5], [20, 2.5]]);
const SUN = new T.Vector3(sin(21 * RAD) * cos(12 * RAD), sin(12 * RAD), -cos(21 * RAD) * cos(12 * RAD));

/* ice from the rings, thrown up past the ship and over the film bars; after the stop, crumbs of ice keep flying forward inside the cabin */
const ICE_ = [[4.42, -1.9, .85, 9, .42], [4.80, 1.35, .75, 13, .30], [5.08, -.95, 1.25, 17, .36], [5.30, 2.3, 1.05, 16, .85], [5.52, .55, 1.40, 26, .30], [5.70, -2.2, 1.15, 20, .95], [5.86, 1.15, .70, 32, .24], [6.02, -.75, .85, 36, .28], [6.16, 1.75, 1.35, 30, .62], [6.32, -1.5, .70, 38, .34], [6.46, .35, 1.65, 34, .52], [6.60, 2.1, .95, 38, .60]].map(([t, x, y, v, s]) => ({ t, x, y, v, s, k: 1, h: 0 }));
const FLOAT = [{ t0: 11.2, t1: 16.3, a: [-.30, .16, -.20], b: [-.62, .50, -.86], s: .040, k: 1, e: 3 }, { t0: 11.2, t1: 16.3, a: [.36, -.12, -.16], b: [.72, .10, -.80], s: .052, k: 1, e: 3.4 }, { t0: 11.25, t1: 16.3, a: [.10, .22, -.14], b: [.30, .60, -.92], s: .026, k: 1, e: 2.6 }];
// the bigger stars of the tunnel, whose light sweeps through the cabin: when each one goes by, and where
const BIG = [[7.20, 3.6, 38], [7.78, 4.2, 150], [8.32, 3.4, 95], [8.90, 4.6, 28], [9.45, 3.5, 140], [10.0, 4.0, 60]].map(([t, r, a]) => ({ t, x: cos(a * RAD) * r, y: sin(a * RAD) * r }));

export async function makeScene2(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {}), fast = () => opt.gentle ? 170 : 520;
  const w = await makeVoyage(E.R, { big: BIG.map(b => ({ ...b, z: 520 * (b.t - J) })), step }); await step(.4); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: { value: w.mir.texture }, tN: w.tN, step }); await step(.85); const hud = makeHud({ mono: o.mono }); await step(1);
  for (const m of w.meshes) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap, hud.ring); hud.rU.uCol.value.setRGB(.62, .84, 1);
  const spd = t => t < CH ? 1.2 : t < J ? 1.2 + 52 * pow((t - CH) / (J - CH), 1.7) : 1;
  const rockL = { uL: ck.U.uL, uLC: { value: new T.Vector3() } };        // the rocks get the same light, but never so much that they burn out: a white rock going by would be a flash
  const db = makeDebris(E, { light: rockL, bh: { disk: { tN: w.tN }, U: { uInvP: w.U.uInvP, uCamW: w.U.uCamW, uCam: { value: V(0, 0, 0) } } }, ck, hits: [], path: (t, v) => v.set(0, 0, -t), opt, rocks: ICE_, drift: FLOAT, ahead: true, range: 60, from: CH, spd, gritK: t => 1.1 * smooth(CH + .4, 5, t) * (1 - smooth(J - .35, J, t)) });

  const S0 = { focus: 0, fade: 0, hud: 0, power: 1, frost: .16, flash: 0, fov: 49, shake: 0, bloom: .85, say: 0, esc: 0, line: 0, core: 1 }, S = { ...S0 }, flick = p => p >= 1 ? 1 : [.1, .7, .2, .9, .15, .6, 1, .5, .95, .8][floor(p * 10)];
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const g = opt.gentle; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    // calm
    tl.to(S, { fade: 1, duration: 1.4, ease: 'power1.in' }, .15).to(S, { hud: 1, duration: .7, ease: 'none' }, 1.0).to(S, { fov: 52, duration: 3 }, .3)
      // tension: the other ship goes first, then we run over the rings
      .to(S, { esc: 1, duration: .8, ease: 'power2.in' }, ESC - .8).to(S, { line: 1, duration: .05, ease: 'none' }, ESC).to(S, { line: 0, duration: .75, ease: 'power2.out' }, ESC + .09)
      .to(S, { shake: .30, duration: 1.5, ease: 'power1.in' }, CH).to(S, { shake: 1, duration: 1.9, ease: 'power2.in' }, J - 1.9).to(S, { fov: g ? 58 : 84, duration: J - CH - .2, ease: 'power2.in' }, CH + .2)
      // release: the jump, the tunnel
      .to(S, { flash: g ? 0 : .22, duration: .07, ease: 'none' }, J - .05).to(S, { flash: 0, duration: .5, ease: 'power2.out' }, J + .03).to(S, { fov: g ? 60 : 95, duration: .55, ease: 'power3.out' }, J).to(S, { shake: .42, duration: .8 }, J + .15).to(S, { frost: .30, duration: 3.2 }, J).to(S, { bloom: 1.1, duration: .5 }, J)
      // everything shrinks to a point
      .to(S, { shake: 1.1, duration: STOP - CL, ease: 'power2.in' }, CL).to(S, { fov: g ? 58 : 88, duration: STOP - CL, ease: 'power1.in' }, CL).to(S, { core: .2, duration: .5, ease: 'power1.in' }, CL + .25)
      // silence: nothing moves, nothing sounds, the lamps go out
      .to(S, { shake: 0, duration: .10, ease: 'none' }, STOP).to(S, { hud: 0, duration: .05, ease: 'none' }, STOP).to(S, { power: .03, duration: g ? .4 : .45, ease: g ? 'sine.out' : flick }, STOP).to(S, { fov: 57, duration: g ? 1.2 : .5, ease: 'power3.out' }, STOP).to(S, { bloom: .95, duration: 1.2 }, STOP)
      .to(S, { say: 1, duration: 1.0 }, BACK).to(S, { power: .30, duration: 1.8 }, BACK - .2).to(S, { fade: 0, duration: 1.0, ease: 'power1.inOut' }, DUR - 1.15).set(S, {}, DUR); }; build();

  /* heartbeat: calm, then racing; none at all after the stop until the first slow one */
  const HB = 60, N = floor(DUR * HB) + 2, beat = new Float32Array(N); { let b = .39; for (let i = 0; i < N; i++) { const t = i / HB; beat[i] = b; b += (t < STOP ? .92 + 1.05 * smooth(CH, J, t) : t < BACK - .02 ? 0 : .80) / HB; if (t < STOP && t + 1 / HB >= STOP) b = floor(b) + .36; } }
  const at = (A, t) => { const x = clamp(t * HB, 0, N - 1.001), i = floor(x); return mix(A[i], A[i + 1], x - i); };
  // colour and brightness of light with the shift D, the same table as in the shaders
  const BT = blackbodyTable(), dop = (D, pw, out) => { const x = clamp(log(6500 / BB_T0 * D) / log(BB_T1 / BB_T0), .002, .998) * 255, i = floor(x), f = x - i, k = c => mix(BT[i * 4 + c], BT[min(i + 1, 255) * 4 + c], f), b = exp(k(3) * pw); return out.setRGB(k(0) * b, k(1) * b, k(2) * b); };

  const qs = new T.Quaternion(), qi = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), qe = new T.Quaternion(), sh = new T.Quaternion(), look = new T.Quaternion(), m4 = new T.Matrix4(), v = V(0, 0, 0), P2 = V(0, 0, 0), push = V(0, 0, 0), O = V(0, 0, 0), L = V(0, 0, 0), c1 = new T.Color(), c2 = new T.Color(), Q = V(0, 0, 0);
  const sp = { pit: new Spring(0, 5), roll: new Spring(0, 3.4), yaw: new Spring(0, 5), hz: new Spring(0, 7), hy: new Spring(0, 7), hx: new Spring(0, 7), fov: new Spring(49, 10) }; let last = -1, kick = 0, port = 0, base = {};
  const st = { t: 0, r: 0, rate: 1, beat: 0, clock: 0, k: 1 };
  const ICE = [.62, .86, 1], DIM = [.40, .56, .78], RED = [1, .30, .20], BLU = [.45, .70, 1];

  // big numbers in words
  const group = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), short = x => x >= 99.5 ? x.toFixed(0) : x >= 9.95 ? x.toFixed(0) : x.toFixed(1), two = x => { const p = pow(10, max(floor(log10(x)) - 1, 0)); return group(round(x / p) * p); };
  const way = s => { const km = s * 299792.458, ly = s / YEAR; return km < 1e12 ? [short(km / 1e9), 'BILLION KM'] : ly < .1 ? [short(km / 1e12), 'TRILLION KM'] : ly < 1000 ? [short(ly), 'LIGHT YEARS'] : ly < 1e6 ? [two(ly), 'LIGHT YEARS'] : [short(ly / 1e6), 'MILLION LIGHT YEARS']; };
  const long = s => s < 90 ? [s < 9.95 ? s.toFixed(1) : s.toFixed(0), 'SECONDS ON EARTH'] : s < 5400 ? [short(s / 60), 'MINUTES ON EARTH'] : s < 129600 ? [short(s / 3600), 'HOURS ON EARTH'] : s < YEAR ? [short(s / 86400), 'DAYS ON EARTH'] : s < 1000 * YEAR ? [short(s / YEAR), 'YEARS ON EARTH'] : s < 1e6 * YEAR ? [two(s / YEAR), 'YEARS ON EARTH'] : [short(s / 1e6 / YEAR), 'MILLION YEARS ON EARTH'];
  const nines = e => { if (e < 3) { const p = 100 * tanh(e); return p < 9.95 ? p.toFixed(1) : p < 99 ? p.toFixed(p > 90 ? 1 : 0) : p.toFixed(1); } return '99.' + '9'.repeat(max(floor(-log10(200 * exp(-2 * e))), 1)); };      // 1 - tanh(e) = 2 exp(-2e) far up there
  function drawHud(t) {
    const U = hud.U, on = S.hud * min(S.power * 1.2, 1), type = (s, a, b) => s.slice(0, ceil(s.length * smooth(a, b, t))), w8 = .040 * ADV * 8, e = real(t, ETOP), warp = smooth(J, J + .25, t), g = opt.gentle;
    hud.begin(); U.uT.value = t; U.uBlur.value = 0; U.uOn.value = g || t > 1.7 ? 1 : (wob(t * 26, 3) > -.1 ? 1 : .25); U.uGl.value = g ? 0 : clamp((1 - smooth(1.2, 1.9, t)) * .5 + kick * .7) * on;
    const sd = mix(.55, .80, warp) * on; hud.shade(0, w8 / 2, .012, w8 * 1.7, .225, sd); hud.shade(1, w8 / 2, .012, w8 * 1.7, .225, sd);
    const side = (p, a, big, unit, col, al) => { const x = al ? w8 : 0; hud.text(p, a, x, .073, .0148, DIM, .95 * on, al); hud.text(p, big, x, .034, .042, col, 1.25 * on, al); hud.line(p, 0, .002, w8, .002, .0010, DIM, .4 * on); hud.text(p, unit, x, -.020, .0148, col, .95 * on, al); };
    if (warp < .5) { side(0, type('SPEED', 1.1, 1.5), nines(e) + '%', type('OF LIGHT SPEED', 1.3, 1.9), ICE, 0); hud.line(0, 0, .002, w8 * tanh(e), .002, .0024, ICE, 1.3 * on); } else { const q = long(cosh(e)); side(0, '1 SECOND HERE IS', q[0], q[1], ICE, 0); }
    { const q = way(home(t)); side(1, type('DISTANCE FROM HOME', 1.2, 1.9), q[0], q[1], ICE, 1); }
    const say = t < CH ? 'OVER THE RINGS OF SATURN' : t < J - .9 ? 'WARP DRIVE CHARGING' : t < J ? 'HOLD ON' : ''; if (say) hud.text(1, t < CH ? type(say, 1.6, 2.4) : say, w8, -.052, .0132, t < CH ? DIM : t < J - .9 ? ICE : RED, (t > CH && (t * 2.2 % 1) < .4 ? .45 : 1) * on, 1);
    // the true speed, one more nine for every step closer to light
    if (warp > 0 && t < STOP) { const s = nines(e) + '%', z = port ? .0195 : .0230, f = warp * on; const y = (port ? .37 : .262) / base.z; hud.shade(3, 0, y - .012, z * ADV * (s.length + 7), .095, .75 * f); hud.text(3, s, 0, y, z, ICE, 1.3 * f, .5); hud.text(3, 'OF LIGHT SPEED', 0, y - z * 1.25, z * .66, DIM, 1.2 * f, .5); }
    // the circle on which nothing changes colour: tan(a'/2) = sqrt(k)
    const ra = smooth(J + .5, J + 1.1, t) * (1 - smooth(CL - .9, CL - .2, t)); hud.rU.uA.value = ra * on * .55; hud.ring.visible = ra > .01; if (ra > .01 && !port) { const z = .0135 * base.z * base.n; hud.shade(2, z * 4.5, 0, z * 15, z * 5, .6 * ra * on); hud.text(2, 'INSIDE: BLUER', 0, z * .75, z, BLU, ra * on * 1.2); hud.text(2, 'OUTSIDE: REDDER', 0, -z * .75, z, RED, ra * on * 1.2); }
    // after the stop
    if (S.say > .01) { const y = port ? .545 : -.095, z = port ? .0190 : .0230 * base.n, a = S.say * S.fade, f = (s, y, c) => hud.text(3, s, 0, y, z, c, a, .5); hud.shade(3, 0, y - z * .8, z * ADV * 42, z * 7, .55 * a); f('SHIP CLOCK:  ' + round(STOP) + ' SECONDS LATER', y, DIM); f('EARTH CLOCK: ' + round(FAR / 1e6) + ' MILLION YEARS LATER', y - z * 1.65, ICE); }
    const yb = -(1 + E.pic.y) / 2, fs = min(.034, (1 - E.pic.y) * .30), xb = E.pic.x * .985, cA = api.poster || !base.cap ? 0 : .42 * smooth(.6, 1.4, t) * S.fade; hud.text(4, 'SCENE 2 OF 7', -xb, yb, fs, ICE, cA, 0, 1 / E.asp); hud.text(4, 'WARP', xb, yb, fs, ICE, cA, 1, 1 / E.asp); hud.end();
  }

  const api = {
    dur: DUR, S, st, bh: w, w, ck, hud, db, hits: [], name: 'Warp', poster: false, at: { x: .5, y: .1 }, heavy: 5.4, warm: [2, 5.4, 8.2, 12.5], posterT: [2.2, 0], mats: [...w.materials], extra: [[E.scene, E.cam], db.scene],
    beatAt: t => at(beat, t), clockAt: t => t, score: { charge: CH, esc: ESC, jump: J, close: CL, stop: STOP, back: BACK, big: BIG },
    begin(g) { opt.gentle = !!g; api.poster = false; build(); { const a = w.streaks.geometry.attributes.aP; BIG.forEach((b, i) => { a.array[i * 4 + 2] = fast() * (b.t - J); }); a.needsUpdate = true; } api.settle(0); }, pace: () => 1,
    layout() {
      const a = E.asp; port = a < 1; const px = a > 2.2 * .96 / .985 ? 2.2 * .96 / a : port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); E.setBars(px, py); base.cap = !port && min(.034, (1 - py) * .30) * E.cv.clientHeight / 2 >= 6.5;
      base.k = clamp(1.05 / a, 1, 1.95); base.x = clamp(.466 * base.k * a * px / (.466 * 1.778 * .985), .40, 1); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x;
      const ww = .040 * ADV * 8, put = (i, x, y, z, ry, s) => { hud.U.uM.value[i].compose(v.set(x, y, z), qe.setFromEuler(eu.set(0, ry, 0)), P2.set(s, s, s)); };
      const q = .305 * a * px / (.462 * .955), n = base.n = port ? 1 : min(base.x, 1); port ? w.galaxy(V(.15, .20, -1), .72, -.80, .30) : w.galaxy(V(-.02 * n, .165, -1), .81 * n, -.82, .06); base.panels = z => { base.z = z; if (port) { put(0, -q, .47, -.93, 0, .78 * z); put(1, q - ww * .78 * z, .47, -.93, 0, .78 * z); } else { const e = (.535 - .05 * (z - 1)) * n, s = z * n; put(0, -e, .012, -.97, .36, s); put(1, e - ww * .936 * s, .012, -.97 + ww * .352 * s, -.36, s); } put(3, 0, .005, -.98, 0, (port ? .8 : 1) * z); };
    },
    resize(W, H, q) { w.resize(W, H, q); ck.dust.uPxH.value = H; db.resize(W, H, q); api.layout(); },
    settle(t) { last = -1; kick = 0; w.reset(); api.update(t, 0, true); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); if (api.poster) { S.fade = 1; S.hud = 0; S.power = .12; S.fov = 52; S.frost = .22; }
      if (last < 0 || abs(t - last) > .5) { snap = true; w.reset(); } if (!snap) for (const [a, k] of [[ESC, .16], [J, 1], [STOP, .9]]) if (last < a && t >= a) kick = max(kick, opt.gentle ? .08 : k); last = t;
      const g = opt.gentle, k = bend(t, g ? 1.1 : .36), mode = t < J + .5 ? 0 : t < STOP ? 1 : 2, C_ = w.U; st.t = t; st.k = k; st.beat = at(beat, t); st.clock = t; const e = rap(t), vel = t < J + .6 ? sinh(e) * C : 0;
      // heading: along the flight line, turned a little to the side; the ship leans into every turn
      const kv = g ? .45 : 1, tv = tan(S.fov * RAD / 2) * base.k, turn = (YAW(t + .05) - YAW(t - .05)) / .1 * RAD, yw = api.poster ? 47 * RAD + atan(api.at.x * tv * E.asp) : YAW(t) * RAD * (t < J ? 1 : kv), pt = api.poster ? -14 * RAD - atan(api.at.y * tv) : PITCH(t) * RAD, rl = clamp(turn * 1.15, -.5, .5) * (g ? .25 : 1) * (t < STOP ? 1 : 0) + (t > STOP ? .035 * smooth(STOP + .5, DUR, t) : 0);
      const yaw = snap ? sp.yaw.snap(yw) : sp.yaw.step(yw, dt), pit = snap ? sp.pit.snap(pt) : sp.pit.step(pt, dt), roll = snap ? sp.roll.snap(rl) : sp.roll.step(rl, dt); qs.setFromEuler(eu.set(pit, yaw, roll)); qi.copy(qs).invert();
      kick *= exp(-dt * (t > STOP ? 7 : 4)); const amp = g ? 0 : S.shake + kick * 1.9, a = amp * .0058, f = t * 15; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, wob(f * .8, 5) * a * 1.5));
      // the head: pressed back by the acceleration, thrown forward by the stop, then floating
      const acc = (smooth(CH, J, t) * .052 + .012 * smooth(J, J + .3, t)) * (1 - smooth(STOP - .02, STOP, t)) - .075 * smooth(STOP, STOP + .05, t) * (1 - smooth(STOP + .25, STOP + 1.6, t)), H0 = E.eyeOff; H0.z = (snap ? sp.hz.snap(acc) : sp.hz.step(acc, dt)) * (g ? .3 : 1); H0.x = (snap ? sp.hx.snap(turn * .05) : sp.hx.step(turn * .05, dt)) * kv + wob(t * .37, 8) * .004 + wob(f * 1.3, 11) * amp * .0022; H0.y = (snap ? sp.hy.snap(0) : sp.hy.step(kick * .012, dt)) + wob(t * .31, 9) * .004 + wob(f * 1.7, 12) * amp * .0022;
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt), vf = 2 * atan(tan(fv * RAD / 2) * (port ? mix(base.k, 1.25, smooth(50, 95, fv)) : base.k)) / RAD; look.identity(); E.view(dt, vf, look, sh); base.panels(clamp(tan(vf * RAD / 2) / (.52 * (port ? base.k : 1)), 1, port ? 1.25 : 1.8));

      const wc = E.world(O, qs), cam = E.cam, pix = 2 * tan(vf * RAD / 2) / E.H, iris = t < J || mode ? 0 : 1.9 * pow((t - J) / .5, 1.5), go = max(t - J, 0) * fast(); api.poster ? C_.uP.value.set(.708, .242, .663).multiplyScalar(port ? 370 : 285) : C_.uP.value.set(95, HIGH(t), 88 - run(t)); C_.uBl.value = vel / (g ? 400 : 110); C_.uIris.value = iris; C_.uT.value = t; C_.uDark.value = S.fade;
      const Dz = seen(SUN, k, v); C_.uSs.value.copy(v); L.copy(v).applyQuaternion(qi); dop(Dz, .55, c1); C_.uSsC.value.setRGB(c1.r * .9, c1.g * .87, c1.b * .82); C_.uEsc.value.set(-.50 + .02 * t + wob(t * .5, 31) * .004, .120 + wob(t * .4, 33) * .003, t < ESC + .03 ? .027 : 0, S.esc); C_.uEscL.value = S.line;
      w.gas.uGo.value = max(t - J, 0) * (g ? .45 : .95); w.gas.uTw.value = max(t - J, 0) * (g ? .05 : .16); w.gas.uCore.value = S.core * (1 + .10 * wob(t * 7, 17)); w.tun.uSpot.value = smooth(CL + .35, STOP, t); { const x = clamp((t - STOP) / 5); Q.set(0, 0, -.045 * x); }
      const F = w.star; F.uGo.value = go; F.uLen.value = fast() * (g ? .008 : .0155); F.uA.value = (g ? .55 : 1) * smooth(J - .02, J + .16, t) * (1 - smooth(STOP - .30, STOP - .04, t)) * S.fade; F.uIr.value = mode ? 9 : iris; F.uStar.value = S.fade * (mode === 2 ? .30 : mix(1, .10, smooth(J, J + .5, t))); F.uShut.value = g ? 0 : t > STOP && t < STOP + .5 ? 1 : .5; F.uGs.value = S.fade * .85; w.far.uGal.value = 1.75; C_.uGain.value = .80;
      w.update(wc, mode, k, pix, Q);

      /* what lights the cabin: the sun over the rings, then the glare ahead and the bigger stars that go by, then only the galaxy */
      const U = ck.U; let r_ = c1.r * 1.9, g_ = c1.g * 1.82, b_ = c1.b * 1.72; if (t > J - .1) { const x = smooth(J - .1, J + .1, t), shut = 1 - smooth(CL, STOP - .1, t) * .72, h = (1.0 + .14 * wob(t * 8, 13)) * shut * S.core; v.set(wob(t * 1.7, 3) * .25, .16 + wob(t * 2.1, 6) * .12, -1).normalize(); L.lerp(v, x); r_ = mix(r_, .75 * h, x); g_ = mix(g_, .95 * h, x); b_ = mix(b_, 1.6 * h, x);
        if (t < STOP) for (const b of BIG) { const z = 42 * (b.t - t); if (abs(z) > 24) continue; P2.set(b.x, b.y, -z); const s2 = P2.lengthSq(), D = seen(P2.normalize(), k, v), p = 30 / (s2 + 9) * smooth(24, 10, abs(z)) * (g ? .4 : 1); dop(D, .20, c2); P2.y += .25; v.copy(P2).applyQuaternion(qi); L.addScaledVector(v, p * 1.6); r_ += c2.r * p * .4; g_ += c2.g * p * .4; b_ += c2.b * p * .4; } L.normalize(); }
      if (mode === 2) { const x = clamp((t - STOP) / .4); L.set(.12, .10, -1).applyQuaternion(qi).normalize(); r_ = .60 * x; g_ = .66 * x; b_ = .82 * x; }
      U.uL.value.copy(L); U.uLC.value.setRGB(r_ * S.fade, g_ * S.fade, b_ * S.fade);
      U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = 0; U.uT.value = t; U.uPow.value = S.power * S.fade; U.uHud.value = S.hud * S.power; U.uFrost.value = S.frost; U.uCrack.value = 0; { const q = S.fade; const u = 1 + 2.2 * smooth(J, J + .3, t) * (1 - smooth(CL, STOP - .1, t)); U.uAmb.value.setRGB(.013 * q * u, .017 * q * u, .027 * q * u); } U.uIce.value = S.fade * (1 + .8 * smooth(STOP, STOP + 1, t)); U.uAsc.value = 2; U.uVel.value = t < STOP ? tanh(real(t, ETOP)) : 0; U.uOrb.value.set(C_.uP.value.x, C_.uP.value.z, 1); U.uPulse.value.set(st.beat, t < STOP ? max(exp(-real(t, ETOP)), .002) : 1);
      // dust: pressed back while the ship speeds up, thrown forward by the stop
      const dn = t < CH ? 0 : (min(t, STOP) - CH) ** 2 * .05 - (t > STOP ? (1 - exp(-(t - STOP) * 2.2)) * .85 : 0); push.set(-.02 * t, .010 * t + smooth(STOP, DUR, t) * .10, .02 * t + dn); ck.dust.uPush.value.copy(push);
      // the circle of unchanged colour, and its label: it slides up the circle rather than leave the front window
      { const th = 2 * atan(sqrt(k)); v.set(0, 0, -1).applyQuaternion(qi); hud.rU.uAx.value.copy(v); hud.rU.uTh.value = min(th, 1.5); hud.rU.uVPS.value.copy(U.uVPS.value); const s = .97, q = th * .985, xm = (.706 - 15 * ADV * .0135 * base.z - .035) * base.n, on = f => P2.set(sin(q) * cos(f), sin(q) * sin(f), -cos(q)).applyQuaternion(qi).multiplyScalar(s / max(-P2.z, .2)).x + .016 > xm; if (on(.62)) { let a = .62, b = 1.35; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (on(m)) a = m; else b = m; } on(b); } hud.U.uM.value[2].makeTranslation(min(P2.x + .016, xm), min(P2.y + .012, .55), -s); }
      drawHud(t);
      { let y = 1; for (const b of ck.brow) { v.set(b.x * base.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); y = min(y, v.y); } w.pic.set(-E.pic.x, clamp(y - .02, -E.pic.y, .5), E.pic.x, E.pic.y); }
      { const q = U.uLC.value, m = max(q.x ?? q.r, q.y ?? q.g, q.z ?? q.b), s = min(1, .62 / max(m, .01)); rockL.uLC.value.set((q.x ?? q.r) * s, (q.y ?? q.g) * s, (q.z ?? q.b) * s); }
      db.update(t, dt, snap, { P: O, qs, qi, S, st, cam, wc, L: U.uL.value, LC: U.uLC.value });
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = t > 10 ? S.fade : smooth(0, .3, S.fade); E.u(E.grade, 'uTime').value = t; E.u(E.lens, 'uZoom').value = 0; E.u(E.lens, 'uFringe').value = g ? 0 : kick * .02 + .010 * smooth(J, J + .4, t) * (t < STOP ? 1 : 0); E.bloom.intensity = S.bloom;
    },
    render(dt) { E.gpuBegin(); w.render(); db.render(); E.render(dt); E.gpuEnd(); }
  };
  return api;
}
