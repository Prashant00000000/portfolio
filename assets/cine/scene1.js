// Scene 1, ignition. Black, one heartbeat, the cockpit wakes (calm) > countdown, the doors open, engines (tension) > launch through the clouds (release)
// > the engines stop above the air, the nose tips over, and the sun comes up over the Earth (silence). Every value can be asked for at any time t.
import * as T from '../vendor/three.module.min.js';
import { makeAscent, sunAt, SHAFT } from './ascent.js';
import { makeCockpit } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { makeDebris } from './debris.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';

const { PI, sin, tan, exp, log, sqrt, min, max, abs, floor, ceil, atan, pow } = Math, RAD = PI / 180;
export const DUR = 19.2;
const COUNT = [5.0, 6.0, 7.0, 8.0], DOOR = 6.15, IGN = 7.35, GO = 8.0, CUT = 14.0, SYS = [2.9, 3.35, 3.8, 4.25];

/* height above the pad (km). In the shaft: constant thrust. After that: a smooth curve through these points; the hours and minutes of a real climb are pressed into seconds */
const ACC = 112, OUT = GO + sqrt(2 * (SHAFT + 6) / ACC), H = [[OUT, .098], [9.9, .42], [10.3, 1.15], [10.7, 2.5], [11.2, 5.4], [11.9, 13], [12.7, 31], [13.4, 60], [14, 96], [15, 142], [16.5, 178], [18, 195], [20, 205]].map(k => [k[0], log(k[1])]);
const TANG = H.map((k, i) => { const a = H[max(i - 1, 0)], b = H[min(i + 1, H.length - 1)]; return i ? (b[1] - a[1]) / (b[0] - a[0]) : 2 * ACC * (OUT - GO) / 1000 / .098 * .5; });
const height = t => { if (t <= GO) return 0; if (t < OUT) return .5 * ACC * (t - GO) ** 2 / 1000; t = min(t, 19.99); let i = 0; while (H[i + 1][0] <= t) i++; const a = H[i], b = H[i + 1], h = b[0] - a[0], s = (t - a[0]) / h, s2 = s * s, s3 = s2 * s; return exp((2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * h * TANG[i] + (3 * s2 - 2 * s3) * b[1] + (s3 - s2) * h * TANG[i + 1]); };
// how far a real climb would be after the launch at this height (s), for the mission clock
const REAL = [[0, 0], [.098, 4], [1.15, 22], [2.5, 33], [5.4, 49], [13, 74], [31, 112], [60, 152], [96, 196], [142, 262], [178, 352], [195, 440], [205, 505]], mission = h => { let i = 0; while (i < REAL.length - 2 && REAL[i + 1][0] <= h) i++; const a = REAL[i], b = REAL[i + 1]; return mix(a[1], b[1], clamp((h - a[0]) / (b[0] - a[0]))); };
// nose above the horizon (degrees), turn to the side
const PIT = [[0, 90], [9.5, 90], [10.4, 72], [11.1, 34], [11.8, 11], [12.7, 3], [14, -2.5], [15.4, -7], [17, -10], [18.5, -11], [20, -11.5]], pitchAt = t => { let i = 0; while (i < PIT.length - 2 && PIT[i + 1][0] <= t) i++; const s = (k) => { const a = PIT[max(k - 1, 0)], b = PIT[min(k + 1, PIT.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, a = PIT[i], b = PIT[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * s(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * s(i + 1); };

/* ice that shakes loose from the hull at launch and tumbles past, over the film bars too */
const ICE_ = [[8.62, -1.15, .75, 9, .34], [8.95, 1.3, .55, 13, .26], [9.32, .75, 1.2, 17, .42], [9.7, -1.7, .85, 20, .55], [9.95, 1.0, .75, 26, .24], [10.15, -.8, 1.35, 24, .36], [10.95, 1.6, 1.05, 22, .60], [11.3, -1.05, .7, 30, .28], [11.75, .5, 1.45, 26, .44], [12.3, -2.0, 1.1, 24, .62], [12.8, 1.25, .8, 30, .30], [13.4, 1.9, 1.2, 22, .55]].map(([t, x, y, v, s]) => ({ t, x, y, v, s, k: 1, h: 0 }));
const FLOAT = [{ t0: 14.3, t1: 18.6, a: [-.95, -.30, -.78], b: [.55, .52, -.64], s: .060, k: 1 }, { t0: 14.6, t1: 19.0, a: [.92, .52, -.70], b: [.10, -.16, -.62], s: .030, k: 1 }, { t0: 14.1, t1: 17.6, a: [.70, -.36, -.52], b: [.98, .46, -.60], s: .042, k: 1 }];

export async function makeScene1(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {});
  const w = await makeAscent(E.R, {}); await step(.4); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: { value: w.mir.texture }, tN: w.tN, step }); await step(.85); const hud = makeHud({ mono: o.mono }); await step(1);
  for (const m of w.meshes) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap);
  const spd = t => t < GO ? .5 : t < 9.6 ? 14 + 26 * smooth(GO, 9.6, t) : t < CUT ? 40 + 24 * smooth(10, 11, t) - 34 * smooth(11.6, CUT, t) : 1.2;
  const db = makeDebris(E, { bh: { disk: { tN: w.tN }, U: { uInvP: w.U.uInvP, uCamW: w.U.uCamW, uCam: { value: V(0, 0, 0) } } }, ck, hits: [], path: (t, v) => v.set(0, 0, -t), opt, rocks: ICE_, drift: FLOAT, ahead: true, range: 46, from: GO, spd, gritK: t => .55 * smooth(OUT, OUT + .3, t) * (1 - smooth(CUT - 1.5, CUT, t)) });

  const S0 = { focus: 0, fade: 0, hud: 0, power: 0, frost: .34, flash: 0, fov: 47, shake: 0, lit: 0, door: 0, fire: 0, steam: 0, red: 0, zoom: 0, bloom: .8, weight: 1, gain: 1 }, S = { ...S0 };
  const flick = p => p >= 1 ? 1 : [.1, .7, .2, .9, .15, .6, 1, .5, .95, .8][floor(p * 10)];
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const g = opt.gentle; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    // calm: the ship wakes in the dark
    tl.to(S, { fade: 1, duration: .5, ease: 'none' }, 1.7).to(S, { red: 1, duration: .5, ease: g ? 'sine.inOut' : flick }, 1.95).to(S, { power: 1, duration: .8, ease: g ? 'sine.inOut' : flick }, 2.35).to(S, { hud: 1, duration: .7, ease: 'none' }, 2.7)
      // tension: three rings of lamps for every number, then the doors
      .to(S, { lit: 3, duration: .33, ease: 'steps(3)' }, COUNT[0]).to(S, { lit: 6, duration: .33, ease: 'steps(3)' }, COUNT[1]).to(S, { lit: 9, duration: .33, ease: 'steps(3)' }, COUNT[2]).to(S, { door: 1, duration: 1.6, ease: 'power2.inOut' }, DOOR)
      .to(S, { fire: .55, duration: .35, ease: 'power3.out' }, IGN).to(S, { fire: 1, duration: .5 }, GO - .15).to(S, { steam: 1, duration: .6, ease: 'power2.out' }, IGN + .05).to(S, { steam: 0, duration: .5 }, GO + .35)
      .to(S, { shake: .55, duration: .5, ease: 'power2.in' }, IGN).to(S, { shake: 1, duration: .5 }, GO).to(S, { fov: 51, duration: 1.2 }, 6.8).to(S, { fov: g ? 56 : 74, duration: 1.4, ease: 'power2.in' }, GO)
      // release
      .to(S, { frost: 0, duration: 2.4, ease: 'power1.in' }, GO + .2).to(S, { shake: .55, duration: 1.5 }, 10.9).to(S, { shake: .30, duration: 1.4 }, 12.4).to(S, { fov: g ? 55 : 62, duration: 2.4 }, 9.7)
      // silence
      .to(S, { shake: 0, duration: .18, ease: 'power3.out' }, CUT).to(S, { fire: 0, duration: .10, ease: 'none' }, CUT).to(S, { weight: 0, duration: .5 }, CUT).to(S, { fov: 56, duration: 2.6, ease: 'power2.out' }, CUT).to(S, { bloom: 1.05, duration: 1.4 }, 15.0).to(S, { fade: 0, duration: 1.0, ease: 'power1.inOut' }, 18.0).set(S, {}, DUR); }; build();

  /* heartbeat: one alone in the dark, then faster and faster until the launch, slow again in orbit */
  const HZ = 60, N = floor(DUR * HZ) + 2, beat = new Float32Array(N); { let b = 0; for (let i = 0; i < N; i++) { const t = i / HZ; beat[i] = b; b += (t < 1 ? .381 : t < 2.6 ? .62 : 1 + .85 * smooth(4.5, 8.6, t) - .80 * smooth(CUT, CUT + 1.6, t)) / HZ; } }
  const at = (A, t) => { const x = clamp(t * HZ, 0, N - 1.001), i = floor(x); return mix(A[i], A[i + 1], x - i); };

  const qs = new T.Quaternion(), qi = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), qe = new T.Quaternion(), sh = new T.Quaternion(), look = new T.Quaternion(), m4 = new T.Matrix4(), v = V(0, 0, 0), P2 = V(0, 0, 0), push = V(0, 0, 0), O = V(0, 0, 0), sun = [0, 0, 0], X = V(1, 0, 0);
  const sp = { pit: new Spring(90, 5), roll: new Spring(0, 3.2), yaw: new Spring(0, 4), hz: new Spring(0, 7), hy: new Spring(0, 7), fov: new Spring(47, 9) }; let last = -1, kick = 0, port = 0, base = {}, press = 0;
  const st = { t: 0, r: 0, rate: 1, beat: 0, clock: 0 };
  const AM = [1, .60, .26], ICE = [.62, .86, 1], DIM = [.85, .55, .32], GRN = [.4, 1, .62], two = n => (n < 10 ? '0' : '') + n;
  function drawHud(t) {
    const U = hud.U, on = S.hud * S.power, type = (s, a, b) => s.slice(0, ceil(s.length * smooth(a, b, t))), w8 = .040 * ADV * 8, h = st.h, T_ = t < GO ? -ceil(max(GO - t, 0)) : floor(mission(h)), clk = (T_ < 0 ? '-' : '+') + two(floor(abs(T_) / 60)) + ':' + two(abs(T_) % 60);
    hud.begin(); U.uT.value = t; U.uBlur.value = 0; U.uOn.value = on * (opt.gentle || t > 3.4 ? 1 : (wob(t * 26, 3) > -.1 ? 1 : .25)); U.uGl.value = opt.gentle ? 0 : clamp((1 - smooth(2.9, 3.6, t)) * .6 + kick * .5);
    const sd = .5 * on * smooth(4.9, 5.3, t); hud.shade(0, w8 / 2, 0, w8 * 1.62, .245, sd); hud.shade(1, w8 / 2, 0, w8 * 1.62, .245, sd);
    hud.text(0, type('MISSION CLOCK', 2.9, 3.5), 0, .073, .0148, DIM, .95); hud.text(0, 'T' + clk, 0, .036, .036, AM, 1.25); hud.line(0, 0, .005, w8, .005, .0010, DIM, .35);
    // before the launch: the four systems report. After it: how much air is left outside
    const pre = 1 - smooth(OUT - .3, OUT, t), post = smooth(OUT, OUT + .4, t);
    if (pre > .01) ['POWER', 'AIR', 'ENGINES', 'GUIDANCE'].forEach((s, i) => { const a = SYS[i], y = -.016 - i * .0205; if (t < a - .3) return; hud.text(0, type(s, a - .3, a - .05), 0, y, .0140, DIM, pre); if (t > a) hud.text(0, 'READY', w8, y, .0140, GRN, pre * (1 + 2 * exp(-(t - a) * 6)), 1); });
    if (post > .01) { const p = exp(-h / 8.4) * 100; hud.text(0, 'AIR LEFT OUTSIDE', 0, -.016, .0140, DIM, post); hud.text(0, p > 9.95 ? p.toFixed(0) + '%' : p > .0095 ? p.toFixed(2) + '%' : '0%', 0, -.043, .026, ICE, post); hud.line(0, 0, -.066, w8 * p / 100, -.066, .0022, ICE, post); hud.line(0, 0, -.066, w8, -.066, .0010, DIM, .35 * post); }
    hud.text(1, type('ALTITUDE', 3.1, 3.7), w8, .073, .0148, DIM, .95, 1); { const m = h * 1000, u = m < 1000 ? 'm' : 'km', s = m < 1000 ? m.toFixed(0) : h.toFixed(h < 100 ? 1 : 0), us = u.length * .022 * ADV + .008; hud.text(1, s, w8 - us, .036, .040, AM, 1.25, 1); hud.text(1, u, w8, .030, .022, AM, 1, 1); }
    hud.line(1, 0, .005, w8, .005, .0010, DIM, .35); hud.line(1, w8 * (1 - st.asc), .005, w8, .005, .0022, AM, 1.3);
    const say = t < DOOR ? '' : t < IGN ? 'DOORS OPENING' : t < GO ? 'ENGINES ON' : t < OUT ? 'LIFT-OFF' : t < CUT ? 'CLIMBING' : 'ENGINES OFF'; if (say) hud.text(1, say, w8, -.016, .0140, t < CUT ? AM : ICE, 1.05, 1); if (t > CUT + .7) hud.text(1, type('WEIGHTLESS', CUT + .7, CUT + 1.3), w8, -.0365, .0140, ICE, 1, 1);
    // the countdown, in the middle of the windshield
    for (let i = 0; i < 3; i++) { const a = t - COUNT[i]; if (a < 0 || a > 1) continue; const f = smooth(0, .06, a) * (1 - smooth(.72, 1, a)), s = .19 * (1 + .10 * exp(-a * 9)); hud.text(3, String(3 - i), 0, 0, s, AM, 1.5 * f + 1.5 * exp(-a * 8), .5); const ww = .13 * (1 - a); hud.line(3, -ww, -.125, ww, -.125, .0028, AM, f); }
    const yb = -(1 + E.pic.y) / 2, fs = min(.034, (1 - E.pic.y) * .30), xb = E.pic.x * .985, cA = api.poster || !base.cap ? 0 : .42 * smooth(2.4, 3.2, t) * S.fade; hud.text(4, 'SCENE 1 OF 7', -xb, yb, fs, AM, cA, 0, 1 / E.asp); hud.text(4, 'IGNITION', xb, yb, fs, AM, cA, 1, 1 / E.asp); hud.end();
  }

  const api = {
    dur: DUR, S, st, bh: w, w, ck, hud, db, hits: [], name: 'Ignition', poster: false, at: { x: .5, y: .1 }, heavy: 9.15, warm: [2.6, 7.2, 10.5, 17], posterT: [6.55, 0], mats: [...w.materials], extra: [[E.scene, E.cam], db.scene],
    beatAt: t => at(beat, t), clockAt: t => t, score: { ign: IGN, go: GO, cut: CUT, out: OUT, door: DOOR, count: COUNT, systems: SYS, rings: Array.from({ length: 9 }, (_, i) => ({ t: GO + sqrt(2 * max(i * 10 - 2, .5) / ACC) })) },
    begin(g) { opt.gentle = !!g; api.poster = false; build(); api.settle(0); }, pace: () => 1,
    layout() {
      const a = E.asp; port = a < 1; const px = a > 2.2 * .96 / .985 ? 2.2 * .96 / a : port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); E.setBars(px, py); base.cap = !port && min(.034, (1 - py) * .30) * E.cv.clientHeight / 2 >= 6.5;
      base.k = clamp(1.05 / a, 1, 1.95); base.x = clamp(.466 * base.k * a * px / (.466 * 1.778 * .985), .40, 1); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x;
      const ww = .040 * ADV * 8, put = (i, x, y, z, ry, s) => { hud.U.uM.value[i].compose(v.set(x, y, z), qe.setFromEuler(eu.set(0, ry, 0)), P2.set(s, s, s)); };
      if (port) { const q = .305 * a * px / (.462 * .955); put(0, -q, .47, -.93, 0, .78); put(1, q - ww * .78, .47, -.93, 0, .78); } else { const n = min(base.x, 1); put(0, -.535 * n, .012, -.97, .36, n); put(1, (.535 - ww * .936) * n, .012, -.97 + ww * .352 * n, -.36, n); } put(3, 0, .005, -.98, 0, port ? .8 : 1);
    },
    resize(W, H_, q) { w.resize(W, H_); ck.dust.uPxH.value = H_; db.resize(W, H_, q); api.layout(); },
    settle(t) { last = -1; kick = 0; w.reset(); api.update(t, 0, true); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); if (api.poster) { S.fade = 1; S.hud = 0; S.power = .10; S.lit = 9; S.door = .8; S.red = 0; S.fire = S.shake = 0; }
      if (last < 0 || abs(t - last) > .5) { snap = true; w.reset(); } if (!snap) for (const [a, k] of [[IGN, .7], [GO, .5], [CUT, .8]]) if (last < a && t >= a) kick = max(kick, opt.gentle ? .08 : k); last = t;
      const h = height(t), g = opt.gentle; st.t = t; st.h = h; st.beat = at(beat, t); st.clock = t; st.asc = clamp(pow(h / 205, .42));
      // heading: straight up, then over to the east; a slow roll once the weight is gone
      const tv = tan(S.fov * RAD / 2) * base.k, pt = api.poster ? (90 * RAD - atan(api.at.y * tv)) : pitchAt(t) * RAD, rl = (smooth(9.8, 11.6, t) * -.20 + smooth(11.6, 13.6, t) * .34 - smooth(14.4, 17.4, t) * .10) * (g ? .3 : 1), yw = api.poster ? atan(api.at.x * tv * E.asp) : 0;
      const pit = snap ? sp.pit.snap(pt) : sp.pit.step(pt, dt), roll = snap ? sp.roll.snap(rl) : sp.roll.step(rl, dt), yaw = snap ? sp.yaw.snap(yw) : sp.yaw.step(yw, dt); qs.setFromAxisAngle(X, pit).multiply(qe.setFromEuler(eu.set(0, yaw, roll))); qi.copy(qs).invert();
      kick *= exp(-dt * 4.5); const cl = exp(-(((t - 10.45) / .28) ** 2)), amp = g ? 0 : S.shake * (1 + cl * .7) + kick * 1.8, a = amp * .0060, f = t * 14; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, wob(f * .8, 5) * a * 1.5));
      // the thrust presses the head back into the seat; when it stops, the body floats forward
      const thrust = (smooth(GO, GO + .5, t) * .040 + smooth(9.6, 11, t) * .012) * (1 - smooth(CUT, CUT + .12, t)) - .018 * smooth(CUT, CUT + .4, t); const H0 = E.eyeOff; H0.z = (snap ? sp.hz.snap(thrust) : sp.hz.step(thrust, dt)) * (g ? .3 : 1); H0.x = wob(t * .37, 8) * .004 + wob(f * 1.3, 11) * amp * .0022; H0.y = (snap ? sp.hy.snap(0) : sp.hy.step(kick * .012, dt)) + wob(t * .31, 9) * .004 + wob(f * 1.7, 12) * amp * .0022 + (g ? 0 : (1 - S.weight) * .012 * sin((t - CUT) * .9));
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt), vf = 2 * atan(tan(fv * RAD / 2) * (port ? mix(base.k, 1.25, smooth(50, 95, fv)) : base.k)) / RAD; look.identity(); E.view(dt, vf, look, sh);

      const wc = E.world(O, qs), cam = E.cam, C = w.U; const s_ = h * 1000; w.update(wc, h, s_ < SHAFT, 2 * tan(vf * RAD / 2) / E.H); C.uT.value = t; const vel = t > GO && t < OUT ? ACC * (t - GO) : 0; C.uS.value = s_ < SHAFT + 5 ? min(s_, SHAFT + 5) : SHAFT + 5; C.uOff.value.copy(cam.position).applyQuaternion(qs); C.uOff.value.x += .5; C.uOff.value.y = 0; C.uOff.value.z += .3; C.uBl.value = vel * (g ? .006 : .013); const even = C.uEven.value = t < OUT + .2 ? smooth(GO + .05, GO + .42, t) : 0;
      C.uLit.value = S.lit; C.uDoor.value = S.door; C.uFire.value = S.fire * (1 + .12 * wob(t * 19, 7)); C.uSteam.value = S.steam; C.uRed.value = S.red * (1 - smooth(COUNT[2], COUNT[3], t)) * (.75 + .25 * sin(t * 4)); C.uDark.value = S.fade * (h < .09 ? smooth(1.9, 2.8, t) || 0 : 1); if (api.poster) C.uDark.value = 1;
      // the eye gets used to the light: wide open in the dark, narrower when the sun is up
      const lite = smooth(14.1, 15.6, t), gain = mix(60, 11, smooth(3, 40, h)) * mix(1, .30, lite); C.uGain.value = gain; C.uIn.value = cl; C.uTown.value = 9 * mix(1, .75, lite); sunAt(h, sun); const sk = smooth(11, 60, h); C.uSunC.value.setRGB(sun[0] * sk, sun[1] * sk, sun[2] * sk); w.star.uStar.value = smooth(2.6, 14, h) * mix(1, .5, lite) * S.fade; w.star.uShut.value = g ? 0 : .5; C.uSt.value.set(mix(.50, .10, smooth(14.5, 19, t)), mix(-.27, -.13, smooth(14.5, 19, t)), t > 14.4 ? .030 : 0);
      const U = ck.U;
      // what lights the cabin: the ring that goes by, the sky above, and at the end the sun
      let lr = 0, lg = 0, lb = 0; if (s_ < SHAFT + 5) { let wt = 0; v.set(0, 0, 0); for (let i = 0; i < 9; i++) { const d = i * 10 - s_, on = clamp(S.lit - i); if (d < -4 || !on) continue; const k = on * 1.5 / (1 + (d / 7) ** 2) * smooth(-4, 1, d); P2.set(4.5, 3.8, -max(d + 1.5, 1.2)).normalize(); v.addScaledVector(P2, k); wt += k; } wt = mix(wt, 1.5 * min(S.lit, 1) * smooth(95, 60, s_) , even); const dr = S.door * .5; v.add(P2.set(.1, .2, -1).multiplyScalar(dr + .001)); lr = .50 * wt + .3 * dr; lg = .74 * wt + .5 * dr; lb = 1.05 * wt + .9 * dr; const rd = S.red * .10 * (1 - min(S.lit, 1)); lr += rd; lg += rd * .1; lb += rd * .05; v.normalize(); }
      else { const e = smooth(.08, .5, h), tw = (1 - smooth(9, 40, h)); v.set(.25, .40, -1).normalize(); lr = .30 * tw; lg = .42 * tw; lb = .72 * tw; const k = 1 + 1.6 * cl; lr *= k; lg *= k; lb *= k; const sl = (sun[0] + sun[1]) * .5; if (sl > .001) { P2.copy(C.uSun.value).applyQuaternion(qi); v.lerp(P2, smooth(.0, .06, sl)).normalize(); lr += sun[0] * 3.0; lg += sun[1] * 3.0; lb += sun[2] * 3.0; } }
      U.uL.value.copy(v); U.uLC.value.setRGB(lr * S.fade, lg * S.fade, lb * S.fade);
      U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = 0; U.uT.value = t; U.uPow.value = S.power; U.uHud.value = S.hud * S.power; U.uFrost.value = S.frost; U.uCrack.value = 0; const am = S.fade * (.9 + 1.2 * S.fire * (h < 1 ? 1 : .3)); U.uAmb.value.setRGB((.010 + .030 * S.fire * (h < .2 ? 1 : .2)) * am, .015 * am, .024 * am); U.uIce.value = S.fade; U.uAsc.value = st.asc; U.uOrb.value.set(24.6, 0, 1); U.uPulse.value.set(st.beat, 1);
      // dust: pressed down by the thrust, floating when it stops
      const dn = t < GO ? 0 : t < CUT ? (t - GO) ** 2 * .35 : (CUT - GO) ** 2 * .35 + (1 - exp(-(t - CUT) * 1.6)) * .9; push.set(-.02 * t, .010 * t + smooth(CUT, 18, t) * .16, .02 * t + dn); ck.dust.uPush.value.copy(push);
      drawHud(t);
      { let y = 1; for (const b of ck.brow) { v.set(b.x * base.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); y = min(y, v.y); } w.pic.set(-E.pic.x, clamp(y - .02, -E.pic.y, .5), E.pic.x, E.pic.y); }
      db.update(t, dt, snap, { P: O, qs, qi, S, st, cam, wc, L: U.uL.value, LC: U.uLC.value });
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = t > 10 ? S.fade : smooth(0, .2, S.fade); E.u(E.grade, 'uTime').value = t; E.u(E.lens, 'uZoom').value = g ? 0 : .010 * smooth(GO + .35, OUT, t) * (1 - smooth(OUT, OUT + .35, t)); E.u(E.lens, 'uFringe').value = g ? 0 : kick * .02; E.bloom.intensity = S.bloom;
    },
    render(dt) { E.gpuBegin(); w.render(); db.render(); E.render(dt); E.gpuEnd(); }
  };
  return api;
}
