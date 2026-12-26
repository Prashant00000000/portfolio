// Scene 5, the bug. Three planets, and a test run that goes well (calm) > something small and red walks over the first one, the run hangs, and everything breaks: the
// planets tear into wireframe, time runs backwards, the bug jumps on the windshield (tension) > somebody clicks it, and a green wave puts everything back (release) >
// the planets are whole and all tests have passed (silence). Nobody has to click: after a while the autopilot does it. Every value can be asked for at any time t.
import * as T from '../vendor/three.module.min.js';
import { makeGlitch, toWorld, toMap, WAVE } from './glitch.js';
import { makeBug } from './bug.js';
import { makeCockpit } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { makeDebris } from './debris.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';

const { PI, sin, cos, tan, exp, sqrt, min, max, abs, floor, ceil, atan, atan2, asin, acos, hypot, pow } = Math, RAD = PI / 180;
export const DUR = 18.0;
const STOP = 2.95, BREAK = 3.25, OPEN = 3.85, LEAP = 5.5, LAND = 6.05, FIX = 12.0, POP = 12.5, WAVE0 = 12.9, PASS = 13.8, END = 17.1, HZ = 120, NT = ceil(DUR * HZ) + 2;
const sum = f => { const A = new Float32Array(NT + 2); let a = 0; for (let i = 0; i <= NT + 1; i++) { A[i] = a; a += f((i + .5) / HZ) / HZ; } return t => { const x = clamp(t * HZ, 0, NT), i = floor(x); return mix(A[i], A[i + 1], x - i); }; };
/* the time of the world: it runs, stands still, runs backwards, and forwards again behind the wave */
const RATE = v => 1 - smooth(STOP - .02, STOP, v) - 1.45 * smooth(BREAK + .12, BREAK + .9, v) + 1.05 * smooth(LAND + .4, LAND + 2, v), AGAIN = t => 1.4 * smooth(WAVE0 + .3, WAVE0 + 1.5, t), WT = sum(RATE), WF = sum(AGAIN);
/* a walk: runs from place to place and stands still in between, as insects do. Stations: arrives, leaves, x, y. Gives place, heading and the way walked */
function walk(L) {
  const A = L.map((q, i) => { const n = L[i + 1]; return n ? { h: atan2(n[3] - q[3], n[2] - q[2]), l: hypot(n[3] - q[3], n[2] - q[2]) } : null; }); let s = 0; const at = L.map((q, i) => { const r = s; if (A[i]) s += A[i].l; return r; }), near = (a, b) => a + atan2(sin(b - a), cos(b - a));
  const hs = []; A.forEach((a, i) => { hs[i] = a ? (i ? near(hs[i - 1], a.h) : a.h) : hs[i - 1]; });
  return (v, o) => { let i = 0; while (i < L.length - 1 && v >= L[i + 1][0]) i++; const q = L[i], n = L[i + 1], h0 = i ? hs[i - 1] : hs[0], u = n ? clamp((v - q[1]) / (n[0] - q[1])) : 0, e = u * u * (3 - 2 * u), k = smooth(q[1] - .30, q[1] - .02, v); o.x = n ? mix(q[2], n[2], e) : q[2]; o.y = n ? mix(q[3], n[3], e) : q[3]; o.h = mix(h0, hs[i], k); o.d = at[i] + (n ? A[i].l * e : 0); o.turn = k; o.go = u > 0 && u < 1 ? 1 : 0; return o; };
}
// over the disc of the first planet (-1..1), then over the windshield (metres across, metres up along the glass)
const ONP = walk([[.55, .62, -1.02, -.30], [1.55, 1.72, -.56, -.02], [2.35, 2.62, -.10, .30], [3.12, 3.40, .24, .02], [3.95, 4.20, -.16, -.26], [4.95, 9, .12, .12]]), GLW = [[LAND, LAND + 1.15, .25, .515], [7.75, 8.25, -.02, .335], [8.8, 9.2, -.23, .39], [9.65, 10.0, -.09, .27], [10.5, 10.9, .17, .325], [11.35, 99, .02, .355]], GLP = GLW.map(([a, b, x, s], i) => [a, b, x, i ? .33 + (s - .27) * .60 : s]);

/* where the planets stand: slopes on the window, size, distance */
const WIDE = [[-.085, .128, .176, 10], [.205, .235, .075, 17], [.435, .262, .050, 25]], TALL = [[-.02, .165, .205, 10], [.235, -.030, .085, 17], [-.265, -.070, .050, 25]], TORN = [BREAK, BREAK + .42, BREAK + .75];
/* what flies by: small stones; pieces of the planets that come over the edge of the film; the stones again, backwards; and the pieces on their way home */
const ROCKS = [[1.75, 1.7, 1.0, 13, .26, 0], [2.55, -1.6, 1.25, 12, .34, 0], [BREAK + .55, -1.25, .95, 30, .50, .9], [BREAK + .82, 1.45, 1.05, 34, .42, .7], [BREAK + 1.16, -.45, 1.55, 34, .62, 1], [BREAK + 1.55, 1.95, .75, 30, .80, .8], [BREAK + 1.35, -1.6, 1.25, -12, .34, 0], [LEAP - .35, 1.7, 1.0, -13, .26, 0], [7.9, 1.8, 1.25, -15, .5, .5], [9.7, -1.9, 1.15, -14, .62, .5],
  [WAVE0 + .42, 1.25, 1.0, -34, .5, .2, 1], [WAVE0 + .58, -1.5, .95, -38, .62, .2, 1], [WAVE0 + .80, .45, 1.55, -40, .46, .2, 1], [WAVE0 + 1.02, -.85, 1.2, -36, .5, .2, 1]].map(([t, x, y, v, s, h, a]) => ({ t, x, y, v, s, h, k: 0, abs: a ? 1 : 0 }));
const DRIFT = [{ t0: 6.9, t1: 11.6, a: [.95, .46, -.66], b: [-.30, .60, -.80], s: .062, k: 2 }];
const JERKS = [[2.32, .30, .10], [STOP, .55, .16], [BREAK, 1, .60, .05], [BREAK + .92, .70, .30], [BREAK + 1.62, .55, .24], [LAND, .85, .34], [7.7, .34, .16], [9.15, .34, .16], [10.6, .34, .16], [FIX, .30, .12]], HITS = [{ t: LAND, x: .25, s: .515 }], HUNT = v => smooth(LAND + .1, LAND + 1, v);
const PALE = [1, .95, .88], DIM = [.70, .66, .62], RED = [1, .13, .08], GRN = [.24, 1, .48], CYAN = [.10, .72, .80], TONE = [1, .62, .50];

export async function makeScene5(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {}), D = o.data || {}, ST = (D.PROJECTS || {}).stayora || {}, up = s => String(s || '').toUpperCase();
  /* what the page says about the tests and the features: nothing here is made up, and what is missing on the page is left out */
  const feat = k => (ST.feats || []).find(x => x[0] === k), LIST = ['Search with map view', 'Razorpay payments', 'Secure sign-in', 'Host dashboard & chat', 'No double bookings'].filter(feat).map(up), LAST = LIST.length - 1, proof = (feat('No double bookings') || ['', ''])[1].split(',')[0], stat = (ST.stats || []).find(x => /test/i.test(x[1])), TOTAL = stat ? up(stat[0] + ' ' + stat[1]) : '';
  const wrap = (s, n) => { const out = ['']; for (const x of String(s).split(' ')) { const l = out[out.length - 1]; if ((l + ' ' + x).trim().length > n && l) out.push(x); else out[out.length - 1] = (l + ' ' + x).trim(); } return out; };

  /* the planets as seen from the ship: middle and radius. The ship drifts forward, is thrown back when everything breaks, and comes near again */
  const PL = [0, 1, 2].map(() => ({ x: 0, y: 0, z: -10, r: 1 })); let F = WIDE, squeeze = 1, low = 1;
  const adv = (v, t) => (v < 5 ? .16 * v : .8 + .03 * (v - 5)) - 1.9 * (1 - exp(-max(v - BREAK, 0) * 1.1)) + 1.9 * smooth(WAVE0 + .1, WAVE0 + 2.6, t), planets = (v, t) => { const a = adv(v, t); F.forEach(([x, y, r, z], i) => { const p = PL[i]; p.x = x * squeeze * z; p.y = y * low * z; p.z = -z + a; p.r = r * (.3 + .7 * low) * z; }); };
  // a place on the first planet, given on its disc as it is seen from the ship
  const onDisc = (x, y, out) => out.set(x, y, sqrt(max(1 - x * x - y * y, 0))).normalize(), spin = v => .16 * WT(v);
  // when every piece of a planet comes loose: under the feet of the bug at once, the rest when everything breaks, spreading out from there
  const trail = []; { const q = {}, a = V(0, 0, 0); for (let v = .7; v < BREAK; v += .04) { ONP(v, q); trail.push([v, toMap(0, onDisc(q.x, q.y, a), spin(v), V(0, 0, 0))]); } }
  const bite = trail[trail.length - 1][1], when = (i, m, s, r) => { if (i) return TORN[i] + acos(clamp(m.dot(toMap(i, V(-.8, .1, .6).normalize(), spin(BREAK), V(0, 0, 0))), -1, 1)) * .26 + r[3] * .30; let t = BREAK + .02 + acos(clamp(m.dot(bite), -1, 1)) * .30 + r[3] * .28; for (const [v, p] of trail) if (m.dot(p) > cos(.15 + s * .35)) { t = min(t, v + .05 + .18 * r[2]); break; } return t; };

  const w = await makeGlitch(E.R, { step: p => step(p * .5), small: !!o.touch, when }), G = w.U; await step(.5); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: { value: w.mir.texture }, tN: w.tN, step: p => step(.5 + p * .4) }); await step(.9); const hud = makeHud({ mono: o.mono, max: 1100 }), bug = makeBug(E.R, { tN: w.tN, ck, small: !!o.touch }); await step(1);
  for (const m of [...w.meshes, ...bug.meshes]) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap);
  const sun = { uL: { value: V(0, 0, 1) }, uLC: { value: new T.Color(0, 0, 0) } }, db = makeDebris(E, { light: sun, bh: { disk: { tN: w.tN }, U: { uInvP: G.uInvP, uCamW: G.uCamW, uCam: { value: V(0, 0, 0) } } }, ck, hits: HITS, bare: true, path: (t, v) => v.set(0, 0, -t), opt, rocks: ROCKS, drift: DRIFT, ahead: true, range: 70, spd: v => 7 * RATE(v) + (v > WAVE0 ? 2 : 0), signed: true, depth: .9525, heal: [WAVE0 + .12, WAVE0 + .95], gritK: () => .55 });

  /* ---------- the timeline ---------- */
  const S0 = { focus: 0, fade: 0, hud: 0, power: 1, alarm: 0, frost: .10, flash: 0, fov: 50, shake: 0, bloom: .85, sat: 1.1, gl: 0, hgl: 0, title: 0, pass: 0, gone: 0, spike: 0, red: 0, wire: 0, pop: 0, calm: 0 }, S = { ...S0 }, flick = p => p >= 1 ? 1 : [.1, .7, .2, .9, .15, .6, 1, .5, .95, .8][floor(p * 10)];
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const g = opt.gentle, F_ = (x, y) => g ? y : x; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } }); const jerk = (t, a, d, r = 0) => tl.set(S, { gl: a }, t).to(S, { gl: r, duration: d, ease: 'power2.out' }, t + .03);
    tl.to(S, { fade: 1, duration: 1.0, ease: 'power1.in' }, .08).to(S, { hud: 1, duration: .5, ease: 'none' }, .55).to(S, { fov: F_(46, 50), duration: 2.8 }, .15).to(S, { gone: .03, duration: .5 }, 2.0); JERKS.forEach(j => jerk(...j));
    // the program hangs: the picture stands still and turns pale, only the bug goes on walking
    tl.to(S, { sat: .22, duration: .10, ease: 'none' }, STOP + .02).to(S, { hgl: .5, duration: .06, ease: 'none' }, STOP);
    // everything breaks
    tl.to(S, { sat: 1.22, duration: .10, ease: 'none' }, BREAK - .02).to(S, { fov: F_(80, 55), duration: .55, ease: 'power3.out' }, BREAK).to(S, { shake: 1.25, duration: .10, ease: 'none' }, BREAK).to(S, { shake: .50, duration: 1.5, ease: 'power2.out' }, BREAK + .12).to(S, { gone: .36, duration: .9, ease: 'power2.out' }, BREAK).to(S, { spike: 1, duration: .12, ease: 'none' }, BREAK).to(S, { spike: .5, duration: 1.4 }, BREAK + .5).to(S, { alarm: 1, duration: .15, ease: 'none' }, BREAK + .06).to(S, { red: 1, duration: .15, ease: 'none' }, BREAK).to(S, { title: 1, duration: .12, ease: 'none' }, BREAK + .10).to(S, { hgl: .16, duration: .7 }, BREAK + .2)
      .to(S, { fov: F_(62, 53), duration: 1.6, ease: 'power2.inOut' }, BREAK + .65).to(S, { title: 0, duration: .25, ease: 'power1.in' }, LEAP - .20).to(S, { power: .5, duration: .3, ease: g ? 'sine.out' : flick }, BREAK).to(S, { power: 1, duration: .5, ease: g ? 'sine.out' : flick }, BREAK + .5);
    // the bug comes to the glass
    tl.to(S, { fov: F_(72, 54), duration: .5, ease: 'power2.in' }, LEAP).to(S, { fov: F_(55, 51), duration: 1.1, ease: 'power3.out' }, LAND + .02).to(S, { shake: 1.3, duration: .04, ease: 'none' }, LAND).to(S, { shake: .10, duration: .7, ease: 'power2.out' }, LAND + .05).to(S, { alarm: .42, duration: 1 }, LAND + .4).to(S, { red: .55, duration: 1.2 }, LAND + .3).to(S, { gone: .46, duration: 5 }, LAND).to(S, { spike: .28, duration: 1.5 }, LAND).to(S, { hgl: .05, duration: .8 }, LAND + .2).to(S, { fov: F_(51, 50), duration: 4.2 }, LAND + 1.3);
    // caught: it turns into a wireframe itself, falls in on one point, and for a moment there is nothing
    tl.to(S, { wire: 1, duration: .20, ease: 'none' }, FIX + .04).to(S, { fov: F_(46, 49), duration: .5, ease: 'power2.inOut' }, FIX).to(S, { alarm: 0, duration: .06, ease: 'none' }, FIX + .02).to(S, { shake: 0, duration: .2 }, FIX).to(S, { red: 0, duration: .30 }, FIX + .15).to(S, { pop: 1, duration: .14, ease: 'power2.in' }, POP - .12).to(S, { pop: 0, duration: .16, ease: 'power2.out' }, POP + .03).to(S, { hgl: 0, duration: .1 }, FIX).to(S, { spike: 0, duration: .3 }, POP)
      // the wave
      .to(S, { pop: F_(1.5, .6), duration: .05, ease: 'none' }, WAVE0 - .04).to(S, { pop: 0, duration: .45, ease: 'power2.out' }, WAVE0 + .02).to(S, { fov: F_(78, 54), duration: .42, ease: 'power3.out' }, WAVE0).to(S, { shake: .8, duration: .05, ease: 'none' }, WAVE0 + .02).to(S, { shake: 0, duration: 1.3, ease: 'power2.out' }, WAVE0 + .1).to(S, { fov: F_(50, 50), duration: 2.3, ease: 'power2.inOut' }, WAVE0 + .55).to(S, { sat: 1.1, duration: .8 }, WAVE0 + .4).to(S, { pass: 1, duration: .30, ease: 'power2.out' }, PASS).to(S, { pass: 0, duration: .5 }, 16.1).to(S, { calm: 1, duration: 1.2 }, WAVE0 + 1.4).to(S, { fade: 0, duration: .85, ease: 'power1.inOut' }, END).set(S, {}, DUR); }; build();

  /* the heart: calm, fast while the bug is there, calm again; while time runs backwards the display runs backwards too */
  const HB = 60, NB = floor(DUR * HB) + 2, beat = new Float32Array(NB); { let b = .39; for (let i = 0; i < NB; i++) { const t = i / HB; beat[i] = b; b += (.95 + .95 * smooth(BREAK, BREAK + .8, t) - .25 * smooth(LAND + 1, LAND + 2.5, t) - .70 * smooth(FIX, WAVE0 + 1, t)) / HB; } }
  const at = (A, t) => { const x = clamp(t * HB, 0, NB - 1.001), i = floor(x); return mix(A[i], A[i + 1], x - i); };

  const qs = new T.Quaternion(), qi = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), qe = new T.Quaternion(), sh = new T.Quaternion(), look = new T.Quaternion(), m4 = new T.Matrix4(), VP = new T.Matrix4(), v3 = V(0, 0, 0), P2 = V(0, 0, 0), push = V(0, 0, 0), O = V(0, 0, 0), L = V(0, 0, 0), X_ = V(0, 0, 0), Y_ = V(0, 0, 0), Z_ = V(0, 0, 0);
  const sp = { pit: new Spring(0, 5), roll: new Spring(0, 3.4), yaw: new Spring(0, 5), hz: new Spring(0, 7), hy: new Spring(0, 7), fov: new Spring(51, 11) }; let last = -1, kick = 0, port = 0, base = { tvF: .466 }, tv = .47, wide = .97, caught = null;
  const hold = t => smooth(POP, POP + .12, t) * (1 - smooth(WAVE0 - .02, WAVE0 + .02, t)), st = { t: 0, v: 0, r: 0, rate: 1, beat: 0, clock: 0, w: 0, bug: { x: 0, y: 0, r: 0 } };

  /* ---------- the bug: where it is, and which way round. In the space of the ship ---------- */
  const gA = V(0, -.205, -1.12), gS = V(0, .7, .5).normalize(), gN = V(0, -.5, .7).normalize(), q1 = {}, B = { p: V(0, 0, 0), q: new T.Quaternion(), s: 1, d: 0, fly: 0, wing: 0, far: 1 }, B2 = { p: V(0, 0, 0), q: new T.Quaternion(), s: 1 }, HALF = .108, frame = (x, z, q) => { Y_.copy(x); Z_.copy(z); X_.crossVectors(Y_, Z_).normalize(); Y_.crossVectors(Z_, X_); return q.setFromRotationMatrix(m4.makeBasis(X_, Y_, Z_)); };      // x = forwards, z = away from what it stands on
  const n0 = V(0, 0, 0), n1 = V(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion(), pa = V(0, 0, 0), pb = V(0, 0, 0), glass = walk(GLW), glassP = walk(GLP);
  function onPlanet(v, p, q) { const P = PL[0]; ONP(v, q1); onDisc(q1.x, q1.y, n0); onDisc(q1.x + cos(q1.h) * .05, q1.y + sin(q1.h) * .05, n1); n1.sub(n0); p.copy(n0).multiplyScalar(P.r * 1.002).add(v3.set(P.x, P.y, P.z)).applyQuaternion(qi); n0.applyQuaternion(qi); n1.applyQuaternion(qi); frame(n1.normalize(), n0, q); }
  function onGlass(v, p, q) { (port ? glassP : glass)(v, q1); const kx = ck.U.uKx.value; p.copy(gA).addScaledVector(gS, q1.y).addScaledVector(gN, .004); p.x += q1.x * kx; n1.set(cos(q1.h), 0, 0).addScaledVector(gS, sin(q1.h)).normalize(); frame(n1, gN, q); }
  function place(v, b) {
    const pr = PL[0].r * .205; b.fly = b.wing = 0; b.far = 0;
    if (v < LEAP) { onPlanet(v, b.p, b.q); b.s = pr * (1 - .12 * smooth(LEAP - .30, LEAP - .04, v)); b.d = q1.d * 1 / .205 + q1.turn * .35; b.far = 1; }
    else if (v < LAND) { const e = (v - LEAP) / (LAND - LEAP); onPlanet(LEAP, pa, qa); onGlass(LAND, pb, qb); const d0 = pa.length(), d1 = pb.length(), k = pow(e, 1.25), d = d0 * pow(d1 / d0, k), a0 = pr / d0, a1 = HALF * 1.32 / d1; pa.normalize(); pb.normalize(); b.p.copy(pa).lerp(pb, e * e * (3 - 2 * e)); b.p.y += .16 * sin(PI * e); b.p.normalize().multiplyScalar(d); b.s = d * a0 * pow(a1 / a0, pow(e, 1.5)); b.q.copy(qa).slerp(qb, smooth(0, .75, e)); b.fly = smooth(0, .15, e) * (1 - smooth(.8, 1, e)); b.wing = smooth(0, .2, e); b.d = 0; b.far = e < .85 ? 1 : 0; }
    else { onGlass(v, b.p, b.q); const a = v - LAND; b.s = HALF * (1 + .32 * exp(-a * 9) * cos(a * 26)); b.d = q1.d / HALF + q1.turn * .35; b.wing = 1 - smooth(.10, .50, a); }
    return b;
  }
  const near = (x, y, touch, bx, by, r) => r > 0 && hypot(x * E.W / 2 - bx, y * E.H / 2 - by) < max(r * .95, (touch ? 44 : 26) * E.W / (E.cv.clientWidth || 1)), over = (x, y, touch) => near(x, y, touch, st.bug.x, st.bug.y, st.bug.r);
  const went = [], caughtAt = (x, y, touch) => over(x, y, touch) || went.some(q => near(x, y, touch, q[1], q[2], q[3]));      // a hand is slower than a beetle: where it was a moment ago counts too

  /* ---------- text ---------- */
  const type = (s, a, b, t) => s.slice(0, ceil(s.length * smooth(a, b, t))), sign = (p, ok, x, y, s, c, a) => { if (ok) { hud.line(p, x - s * .42, y + .02 * s, x - s * .10, y - s * .34, s * .20, c, a); hud.line(p, x - s * .14, y - s * .34, x + s * .46, y + s * .42, s * .20, c, a); } else { hud.line(p, x - s * .36, y - s * .36, x + s * .36, y + s * .36, s * .20, c, a); hud.line(p, x - s * .36, y + s * .36, x + s * .36, y - s * .36, s * .20, c, a); } };
  const two = n => (n < 10 ? '0' : '') + n, clock = s => { const c = floor(abs(s) * 100 + .5); return (s < -.005 ? '-' : '') + two(floor(c / 6000)) + ':' + two(floor(c / 100) % 60) + '.' + two(c % 100); };
  const P = { x: 0, y: 0, on: false, hot: -1, k: 0 };
  function drawHud(t, v) {
    const U = hud.U, g = opt.gentle, on = S.hud * min(S.power * 1.2, 1) * S.fade, w8 = .040 * ADV * 8, e = E.cam.position, bad = v > STOP && t < FIX, done = t > PASS - .1, bx = B.p;
    hud.begin(); U.uT.value = t; U.uBlur.value = 0; U.uOn.value = g || t > 1.2 ? 1 : (wob(t * 26, 3) > -.1 ? 1 : .25); U.uGl.value = g ? 0 : clamp(S.hgl + S.gl * .8 + (1 - smooth(.7, 1.3, t)) * .5 * S.hud);
    const fit = (s, sz) => min(sz, w8 * 1.06 / (max(s.length, 1) * ADV)), pane = (p, k) => { if (k > .01) hud.panel(p, w8 / 2, .004, w8 * 1.17, .196, [.006, .008, .012], .80 * k); };
    if (on > .01) {
      const k = on, blink = g ? 1 : .62 + .38 * (sin(t * 2 * PI * 1.6) > 0 ? 1 : 0); pane(0, k); pane(1, k);
      // the test run: a square for every test
      hud.text(0, type('TEST RUN', .6, .9, t), 0, .073, .0148, DIM, k); const word = t > PASS ? 'PASSED' : t >= FIX ? 'FIXING' : v > BREAK ? 'FAILED' : v > STOP ? 'STOPPED' : 'RUNNING', wc = t > PASS ? GRN : t >= FIX ? PALE : v > BREAK ? RED : PALE; hud.text(0, type(word, .7, 1.0, t), 0, .036, .036, wc, (v > BREAK && t < FIX ? 1.25 * blink : 1.15) * k);
      const n = 60, heal = clamp((t - WAVE0 - .15) / .85), run = clamp((min(v, STOP) - .8) / 2.6) * n, dmg = t < FIX || heal < 1 ? 2 + 9 * smooth(BREAK, LAND, v) : 0; for (let i = 0; i < n; i++) { const x = (i % 12 + .5) * w8 / 12, y = -.006 - floor(i / 12) * .0165, d = hypot(i % 12 - 7, floor(i / 12) - 3), q = heal > 0 && i / n < heal * 1.05, red = v > BREAK - .02 && d < dmg * .75 && !q && t < WAVE0 + 1.1, lit = q || i < run; hud.line(0, x - .0050, y, x + .0050, y, .0092, red ? RED : lit ? GRN : DIM, (red ? .95 : lit ? .55 + .9 * (q ? smooth(.18, 0, heal * 1.05 - i / n) : smooth(5, 0, run - i)) : .16) * k); }
      // the features that are tested
      hud.text(1, type(up(ST.name || 'Stayora'), .8, 1.1, t), w8, .073, .0148, TONE, k, 1); hud.line(1, 0, .056, w8, .056, .0010, DIM, .5 * k);
      LIST.forEach((s, i) => { const y = .036 - i * .0232, b = i === LAST ? STOP : 1.0 + i * .46, bug_ = i === LAST, f = exp(-max(t - (bug_ && done ? PASS : b), 0) * 2.2), size = min(.0136, w8 * .90 / (s.length * ADV)); if (t < .85 + i * .05) return; const ok = bug_ ? done : t > b, no = bug_ && v > BREAK && t < WAVE0; hud.text(1, s, w8 - .021, y, size, no ? RED : ok ? PALE : DIM, k * (no ? 1.15 * blink : .85 + .6 * (ok ? f : 0)), 1); if (ok || no) sign(1, ok, w8 - .006, y, .012, ok ? GRN : RED, k * (ok ? 1 + 1.4 * f : 1.2)); });
      if (done && proof && !port) wrap(up(proof), 28).slice(0, 3).forEach((l, i) => hud.text(1, l, w8, -.0755 - i * .0135 + (LIST.length < 5 ? .023 : 0), .0092, GRN, k * smooth(PASS + .2, PASS + .6, t), 1));
      // the clock of the ship runs with the time of the world
      { const back = RATE(v) < -.05 && t < WAVE0 + .6, s = base.ls, l = 'SHIP CLOCK ' + clock(st.show) + (back ? '    TIME RUNS BACKWARDS' : ''), ly = base.low; hud.shade(2, 0, ly, s * l.length * .8, s * 7, .8 * k); hud.text(2, l, 0, ly, s, back ? RED : v > STOP && t < WAVE0 ? PALE : [1, .80, .56], 1.05 * k, .5); }
    }
    // the words over the window
    const big = (str, sub, k, c, y, grow) => { if (k < .01) return; const lines = port ? wrap(str, 9) : [str], s = min(base.big, base.bigW / (max(...lines.map(x => x.length)) * ADV)) * grow, h = lines.length; hud.shade(2, 0, y - s * .3 * h, s * ADV * str.length * (port ? 1.8 : 2.0), s * (3.6 + 2 * h), .72 * k); lines.forEach((l, i) => { const Y = y - i * s * 1.08, d = g ? 0 : s * (.03 + .20 * S.gl); hud.text(2, l, 0, Y, s, null, .85 * k, .5); if (d > 0 && c === RED) { hud.text(2, l, -d, Y, s, CYAN, .42 * k, .5); hud.text(2, l, d, Y, s, null, k, .5); } hud.text(2, l, d, Y, s, c, (c === RED ? 1.05 : 1.25) * k, .5); });
      const q = max(s * (port ? .27 : .21), base.ls * 1.05); const L = sub.filter(Boolean).flatMap((l, i) => wrap(l, port ? 26 : 60).map(m => [m, i])), y0 = y - s * (.30 + 1.08 * (h - 1)) - q * 1.55; if (L.length) hud.panel(2, 0, y0 - q * .75 * (L.length - 1), max(...L.map(x => x[0].length)) * q * ADV + q * 1.6, q * (1.5 * L.length + .5), [.006, .008, .012], .66 * k); L.forEach(([m, i], j) => { hud.text(2, m, 0, y0 - q * 1.5 * j, q, null, .7 * k, .5); hud.text(2, m, 0, y0 - q * 1.5 * j, q, i ? DIM : PALE, 1.05 * k, .5); }); };
    if (LIST.length) big('TEST FAILED', [LIST[LAST], 'TWO GUESTS, SAME DATES'], S.title * S.fade * (t < FIX ? 1 : 0), RED, base.title, 1 + .05 * (t - BREAK));
    big('ALL TESTS PASSED', [TOTAL, port ? up(proof) : ''], S.pass * S.fade, GRN, base.title, mix(1.25, 1, smooth(PASS, PASS + .45, t)));
    // four corners round the bug, and what to do with it
    if (t > LAND + .15 && t < POP - .05 && !api.poster) { const k = smooth(LAND + .2, LAND + .42, t) * S.fade, lock = smooth(FIX - .02, FIX + .14, t), m = P.k * (1 - lock), r = B.s * mix(mix(mix(1.10, 1.40, smooth(LAND + 1.1, LAND + 1.7, st.vb)), 1.24, m), 1.12, lock) * (1 + .03 * sin(t * 6) * (1 - lock)), a = r * .30, c = lock > .5 ? GRN : m > .5 ? PALE : RED, wd = max(B.s * .034, .0022); for (const i of [-1, 1]) for (const j of [-1, 1]) { hud.line(3, i * r, j * r, i * (r - a), j * r, wd, c, 1.5 * k); hud.line(3, i * r, j * r, i * r, j * (r - a), wd, c, 1.5 * k); }
      const s = max(.0205, base.ls * 1.25), word = lock > .5 ? 'GOT IT' : o.touch ? 'TAP THE BUG' : 'CLICK THE BUG', left = ceil(FIX - t), vb = st.vb, side = vb < LAND + 1.4, x = side ? -r - s * (.9 + word.length * ADV / 2) : 0, y = min(side ? s * .5 : r + s * 2.1, e.y + tv * E.pic.y * (e.z - B.p.z) - B.p.y - s * 1.9), kl = k * max(lock, side ? 1 - smooth(LAND + 1.03, LAND + 1.18, vb) : smooth(LAND + 1.6, LAND + 1.85, vb)); hud.shade(3, x, y - s * .5, s * 12, s * 5.5, .78 * kl); hud.text(3, word, x, y, s, c, 1.35 * kl * (lock > .5 || g ? 1 : .75 + .25 * sin(t * 7)), .5); if (lock < .5 && left <= 5) hud.text(3, 'AUTOPILOT IN ' + left, x, y - s * 1.15, s * .60, PALE, .8 * kl, .5); }
    const yb = -(1 + E.pic.y) / 2, fs = min(.034, (1 - E.pic.y) * .30), xb = E.pic.x * .985, cA = api.poster || !base.cap ? 0 : .42 * smooth(.5, 1.2, t) * S.fade, cc = t > WAVE0 + .4 ? GRN : bad ? RED : [1, .80, .56]; hud.text(4, 'SCENE 5 OF 7', -xb, yb, fs, cc, cA, 0, 1 / E.asp); hud.text(4, 'THE BUG', xb, yb, fs, cc, cA, 1, 1 / E.asp); hud.end();
  }

  const api = {
    dur: DUR, S, st, bh: w, w, ck, hud, db, bug, hits: [], name: 'The Bug', poster: false, at: { x: .5, y: .1 }, heavy: BREAK + 1.3, warm: [1.4, BREAK + 1.3, 7.6, WAVE0 + .5], posterT: [8.1, .22], mats: [...w.materials, bug.mat], extra: [[E.scene, E.cam], db.scene],
    beatAt: t => at(beat, t), clockAt: t => t, score: { stop: STOP, brk: BREAK, leap: LEAP, land: LAND, fix: FIX, pop: POP, wave: WAVE0, pass: PASS, end: END, torn: TORN, ticks: LIST.map((_, i) => 1.0 + i * .46).slice(0, -1), bug: v => { if (v < LEAP) { ONP(v, q1); return { x: -.4 + q1.x * .5, go: q1.go, far: 1 }; } glass(v, q1); return { x: q1.x * 3, go: q1.go, far: 0 }; }, homes: [.25, .32, .45].map(a => WAVE0 + WAVE.when(a) + .8), jerks: JERKS },
    begin(g) { opt.gentle = !!g; api.poster = false; caught = null; build(); Object.assign(P, { on: false, hot: -1, k: 0 }); api.settle(0); },
    // a moment of slow motion when the bug hits the glass, and while the pointer is on it
    pace: t => opt.gentle ? 1 - .5 * P.k * (t < FIX ? 1 : 0) : (1 - .62 * smooth(LAND - .02, LAND + .03, t) * (1 - smooth(LAND + .12, LAND + .5, t))) * (1 - .6 * P.k * (t < FIX ? 1 : 0)),
    // a mouse, a finger or a key: where the ride goes on when the bug was hit, otherwise nothing
    press(x, y, touch) { if (st.t < OPEN || st.t > FIX - .03 || (x !== undefined && !caughtAt(x, y, touch))) return null; caught = { v: st.v }; last = FIX; P.hot = -1; return FIX; }, acts: [{ text: 'Fix the bug' }], linksOn: t => t > OPEN && t < FIX - .03, tell: t => t > PASS ? 'All tests passed.' : t > OPEN && t < FIX ? 'A test has failed. Press Enter, or the button Fix the bug, to repair it.' : '',
    point(x, y) { if (x == null) { P.on = false; return; } P.x = x; P.y = y; P.on = true; }, get hot() { return P.hot; }, get hotStar() { return P.hot < 0 ? null : { c: 0 }; },
    layout() {
      const a = E.asp; port = a < 1; F = port ? TALL : WIDE; const px = a > 2.2 * .96 / .985 ? 2.2 * .96 / a : port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); E.setBars(px, py); base.cap = !port && min(.034, (1 - py) * .30) * E.cv.clientHeight / 2 >= 6.5;
      base.k = clamp(1.05 / a, 1, 1.95); base.x = clamp(.466 * base.k * a * px / (.466 * 1.778 * .985), .40, 1); squeeze = port ? 1 : min(base.x, 1); low = port ? 1 : min(E.pic.y * base.k / .795, 1); base.fwd = port ? .35 : .35 + .20 * clamp((1 - base.x) / .25); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x;
      const ww = .040 * ADV * 8, put = (i, x, y, z, ry, s) => { hud.U.uM.value[i].compose(v3.set(x, y, z), qe.setFromEuler(eu.set(0, ry, 0)), P2.set(s, s, s)); }, n = base.n = port ? 1 : min(base.x, 1);
      base.panels = (z, e_) => { const at_ = (i, x, y, d, ry, s) => put(i, x, y, e_.z - d, ry, s); if (port) { const d = .93, hs = d * tv * a, m = 24 / (E.cv.clientWidth || 390) * hs, s1 = min((hs - m * 1.4) / (ww * 1.17), .38 * d * tv / .196), yt = d * tv * E.pic.y - m * 1.2 - .102 * s1; at_(0, -hs + m + ww * .085 * s1, yt, d, 0, s1); at_(1, hs - m - ww * 1.085 * s1, yt, d, 0, s1); } else { const lt = (E.cv.clientHeight || 900) < 460 ? 1 : 0, q = (.555 - .05 * (z - 1)) * n * (1 + .07 * lt), s = z * n * (1.14 + .18 * lt); at_(0, -q, .012, .97, .36, s); at_(1, q - ww * .936 * s, .012, .97 - ww * .352 * s, -.36, s); } at_(2, 0, 0, .97, 0, z * n); };
      base.ls = max(port ? .0225 : .0148, 9.5 / ((E.cv.clientHeight || E.H) / 2 / .60)); base.low = port ? -.118 : -.150; base.title = port ? .30 : .205; base.big = port ? .086 : .094; base.bigW = port ? .43 : .78;
    },
    resize(W, H, q) { w.resize(W, H); bug.resize(W, H); ck.dust.uPxH.value = H; db.resize(W, H, q); api.layout(); },
    settle(t) { last = -1; kick = 0; went.length = 0; w.reset(); api.update(t, 0, true); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); const g = opt.gentle, PO = api.poster; if (PO) { Object.assign(S, { fade: 1, hud: 0, power: .12, alarm: 0, fov: 50, frost: .2, gl: 0, shake: 0, title: 0, red: .5, sat: 1.1 }); }
      if (caught && t < FIX - .05) caught = null; const v = t < FIX ? t : t - (caught ? FIX - caught.v : 0) * (1 - smooth(FIX, FIX + 3, t)), tc = caught ? caught.v : FIX, cracked = tc >= LAND;      // v = the same time without the jump that a click makes
      if (last < 0 || abs(t - last) > .5) { snap = true; w.reset(); } if (!snap) for (const [a, k] of [[STOP, .15], [BREAK, 1], [LAND, .9], [WAVE0 + .02, .7]]) if (last < a && t >= a) kick = max(kick, g ? k * .08 : k); last = t;
      const hang = v > STOP && v < BREAK ? (floor((v - STOP) * 13) % 2) * -.05 : 0, W = st.w = WT(v) + WF(t) + hang; st.t = t; st.v = v; st.show = mix(W, t, smooth(WAVE0 + .2, PASS + .4, t)); st.beat = at(beat, t); st.clock = t; st.rate = RATE(v) + AGAIN(t); planets(v, t);

      /* the ship: calm, thrown about when everything breaks, then a slow roll like a ship without a rudder */
      const loose = smooth(BREAK, BREAK + .5, v) * (1 - smooth(WAVE0, WAVE0 + 1.6, t)), kv = g ? .25 : 1, rl = loose * kv * (.30 * exp(-pow((v - BREAK - 1.1) / .8, 2)) - .13 * exp(-pow((v - LAND - .7) / 1.1, 2)) + .045 * sin(v * .8)), yw = loose * kv * (.05 * sin((v - BREAK) * 1.7) * exp(-max(v - BREAK, 0) * .35) + .012 * sin(v * .53)), pt = loose * kv * (.05 * sin((v - BREAK) * 2.3 + .4) * exp(-max(v - BREAK, 0) * .5) + .010 * sin(v * .71));
      const yaw = snap ? sp.yaw.snap(yw) : sp.yaw.step(yw, dt), pit = snap ? sp.pit.snap(pt) : sp.pit.step(pt, dt), roll = snap ? sp.roll.snap(rl) : sp.roll.step(rl, dt); if (PO) qs.identity(); else qs.setFromEuler(eu.set(pit + wob(t * .23, 21) * .004, yaw + wob(t * .19, 22) * .004, roll)); qi.copy(qs).invert();
      const thrown = smooth(BREAK, BREAK + .10, v) * exp(-max(v - BREAK, 0) * 2.2) + .8 * smooth(WAVE0, WAVE0 + .06, t) * exp(-max(t - WAVE0, 0) * 2.6); kick *= exp(-dt * 4); const amp = g ? 0 : S.shake * (.55 + .8 * thrown) + kick * 1.7, a = amp * .0062, f = t * 15; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, wob(f * .8, 5) * a * 1.5));
      const H0 = E.eyeOff, near = .40; H0.z = (snap ? sp.hz.snap(0) : sp.hz.step(-.045 * smooth(BREAK, BREAK + .1, v) * exp(-max(v - BREAK, 0) * 1.6) + .035 * smooth(WAVE0, WAVE0 + .1, t) * exp(-max(t - WAVE0, 0) * 2), dt)) * kv; E.seat.set(0, .064 * near, -base.fwd * near); H0.x = wob(t * .37, 8) * .004 + wob(f * 1.3, 11) * amp * .0022; H0.y = (snap ? sp.hy.snap(0) : sp.hy.step(kick * .012, dt)) + wob(t * .31, 9) * .004 + wob(f * 1.7, 12) * amp * .0022; E.headK = (g ? .5 : 1) * .85;
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt); tv = tan(fv * RAD / 2) * (port ? mix(base.k, 1.40, smooth(52, 78, fv)) : base.k); look.identity(); E.view(dt, 2 * atan(tv) / RAD, look, sh); wide = .97 + E.cam.position.z; base.panels(clamp(tv / (.50 * (port ? base.k : 1)), 1, port ? 1.25 : 1.6), E.cam.position);

      const wc = E.world(O, qs), cam = E.cam, dark = S.fade;
      if (PO && api.at.r) { const u = api.at, tk = tan(S.fov * RAD / 2) * base.k; [[.02, .10, .62, 10], [.80, .62, .20, 18], [-.66, .74, .12, 26]].forEach(([x, y, r, z], i) => { const p = PL[i]; p.x = (u.cx * E.asp + x * u.r) * tk * z; p.y = (u.y + y * u.r) * tk * z; p.z = -z; p.r = r * u.r * tk * z; }); }
      for (let i = 0; i < 3; i++) G.uGb.value[i].set(PL[i].x, PL[i].y, PL[i].z, PL[i].r);

      /* the bug */
      const vb = PO ? 8.6 + .001 * sin(t) : t < FIX ? v : tc, dead = t >= POP; st.vb = vb; place(vb, B); if (PO) { const u = api.at, r = u.r || .30, tk = tan(S.fov * RAD / 2) * base.k; B.p.set((u.r ? u.cx * E.asp + (E.asp > 1 ? .34 : .12) * r : 0) * tk, (u.y - (u.r ? .16 * r : .02)) * tk, -1).multiplyScalar(.9).add(E.cam.position); B.s = (u.r ? .40 : .46) * r * tk; const h = 2.35 + .06 * sin(t * .9); frame(n1.set(cos(h), 0, 0).addScaledVector(gS, sin(h)).normalize(), gN, B.q); B.d = .15 * sin(t * 2); }
      { const back = max(vb - 1 / (g ? 400 : 100), 0); if (!PO) place(back, B2); else { B2.p.copy(B.p); B2.s = B.s; } const cp = cam.position, pj = cam.projectionMatrix.elements, scr = (p, s) => { v3.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = -v3.z; return [(pj[0] * v3.x + pj[8] * v3.z) / z * E.W / 2, (pj[5] * v3.y + pj[9] * v3.z) / z * E.H / 2, s * pj[5] * E.H / 2 / v3.length(), z]; }, one = scr(B.p, B.s), old = scr(B2.p, B2.s), hidden = t < .6, gone = t < FIX ? 1 : 1 - smooth(POP - .16, POP - .01, t), s = bug.S, u = bug.U;
        bug.on = !hidden && !dead && dark > .01 && one[3] > .05; const r = one[2] * bug.EXT * gone; s.uA.value.set(one[0], one[1], old[0], old[1]); s.uR.value.set(max(r, .5), max(old[2] * bug.EXT * gone, .5)); s.uBl.value = PO ? 0 : min(r * .30, abs(1 / B.p.distanceTo(cp) - 1 / 1.0) * (B.far ? .0006 : t < FIX ? .0002 : .001) * pj[5] * E.H / 2); s.uZ.value = B.far ? .9535 : clamp((pj[10] * -one[3] + pj[14]) / one[3] - .004, 0, .9535); s.uGl.value = g ? 0 : clamp(S.gl * 1.1 + (B.far && v > BREAK ? .10 : 0) + .30 * smooth(FIX, FIX + .05, t) * gone); s.uSd.value = floor(t * 12); s.uAl.value = dark; s.uPop.value = S.pop * (g ? .5 : 1); s.uHalo.value = (dead ? 0 : 1) * (B.far ? 1.6 : 1) * (1 - S.wire); s.uGlowC.value.setRGB(mix(1, .16, S.wire), mix(.085, 1, S.wire), mix(.045, .42, S.wire));
        u.uB.value.setFromMatrix4(m4.makeRotationFromQuaternion(B.q)); if (t > FIX) u.uB.value.multiply(M3.makeRotation((t - FIX) * 5 * smooth(FIX + .2, POP, t))); u.uF.value.copy(B.p).sub(cp).normalize(); u.uT.value = t; u.uWing.value = B.wing; u.uWire.value = S.wire; u.uGlow.value = B.far ? 1.5 : 1; u.uBad.value = g ? 0 : B.far ? 0 : clamp(.05 + S.gl * .8 + .5 * smooth(FIX, FIX + .1, t)); u.uSeed.value = floor(t * 7); u.uLook.value.set(P.on ? clamp((P.x * E.W / 2 - one[0]) / max(r, 9), -1, 1) * .6 : 0, P.on ? .3 : 0); bug.legs(B.d + .10 * sin(t * 1.3) * (1 - q1.go), B.fly, t); bug.place(bug.on || S.pop > .002); st.bug.x = one[0]; st.bug.y = one[1]; st.bug.r = dead ? 0 : r / bug.EXT * 1.1;
        went.push([t, one[0], one[1], st.bug.r]); while (went.length && (went[0][0] < t - .40 || went[0][0] > t)) went.shift();
        hud.U.uM.value[3].makeTranslation(B.p.x, B.p.y, B.p.z + .03); L.copy(B.p).sub(cp).normalize(); }
      const hover = !PO && t > OPEN && t < FIX - .03 && P.on && over(P.x, P.y); P.hot = hover ? 0 : -1; P.k += ((hover ? 1 : 0) - P.k) * (1 - exp(-dt * 12)); if (P.k < .004) P.k = 0;

      /* the broken universe */
      const tw = t - WAVE0, hunt = PO ? 0 : HUNT(v) * (1 - smooth(WAVE0 - .02, WAVE0 + .12, t)); G.uT.value = W; G.uV.value = PO ? BREAK + 2.6 + .3 * sin(t * .6) : v; G.uSpin.value = .16 * W; G.uDark.value = dark * (PO ? .72 : 1 - .36 * hunt) * (1 - .35 * hold(t)); G.uStar.value = dark * .9 * (1 - .3 * hunt); G.uMw.value = .40; G.uGone.value = S.gone; G.uBurst.value = smooth(BREAK, BREAK + .8, PO ? 9 : v); G.uSpike.value = g ? 0 : S.spike; G.uStep.value = floor(v * 2.5); G.uTw.value = tw; G.uWr.value = WAVE.at(tw); G.uWA.value = (g ? .45 : 1) * smooth(1.55, .75, tw); G.uWc.value.copy(L).applyQuaternion(qs).normalize();
      for (let i = 0; i < 3; i++) { const p = PL[i], ang = acos(clamp((p.x * G.uWc.value.x + p.y * G.uWc.value.y + p.z * G.uWc.value.z) / hypot(p.x, p.y, p.z), -1, 1)), pa_ = tw - WAVE.when(ang); G.uAir.value[i] = max(1 - smooth(TORN[i], TORN[i] + .5, PO ? 9 : v), smooth(.45, 1.1, pa_)); }
      // a small ship on its way past the first planet, under it, where the sky is dark: forwards, frozen, backwards
      { const p = PL[0], k = p.r / -p.z; G.uEsc.value.set(p.x / -p.z + k * (-1.55 + 1.02 * W), p.y / -p.z + k * ((port ? -1.13 : -1.36) + .06 * W), PO || W > 4 ? 0 : k * .068, .35 * smooth(0, 1, st.rate)); }
      w.update(wc, 2 * tv / E.H);

      /* light in the cabin: the planets, a slow red pulse, the bug on the glass, and the wave that runs through */
      const pulse = .5 + .5 * sin(t * 2 * PI * (g ? .4 : .9)), rd = S.red * (g ? .5 : 1), wv = (g ? .4 : 1) * smooth(-.02, .05, tw) * exp(-max(tw, 0) * 2.3), by = (g ? .4 : 1) * smooth(.34, .62, tw) * exp(-max(tw - .62, 0) * 2.1), sit = B.far || dead ? 0 : 1;      // by: the ring is passing the ship
      let lr = .26 + rd * (.30 + .42 * pulse) + sit * .30, lg = .31 - .14 * rd + .62 * wv + 1.9 * by, lb = .42 - .22 * rd + .28 * wv + .88 * by; lr = lr * (1 - .5 * S.wire) + .08 * wv + .24 * by; lg += .26 * S.pop + .30 * S.wire * (1 - smooth(POP, WAVE0, t)); const hush = 1 - .72 * hold(t);
      if (tw > 0) L.lerp(v3.set(L.x * -.6, .62, -.55), smooth(0, .8, tw)); else if (!sit) L.lerp(v3.set(PL[0].x, PL[0].y + 1, PL[0].z).normalize().applyQuaternion(qi), B.far ? .9 : .2); L.normalize();
      sun.uL.value.copy(G.uSunW.value).applyQuaternion(qi); { const k = dark * hush * (1 - .36 * hunt) * 1.5; sun.uLC.value.setRGB((1.05 + .35 * wv) * k, (.97 - .22 * rd + 2.4 * wv) * k, (.88 - .26 * rd + 1.1 * wv) * k); }
      const U = ck.U; U.uLC.value.setRGB(lr * dark * hush, lg * dark * hush, lb * dark * hush); U.uL.value.copy(L); U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = S.alarm * (g ? .4 : 1); U.uT.value = t; U.uPow.value = S.power * S.fade; U.uHud.value = max(S.hud, .5) * S.power; U.uFrost.value = S.frost; { const c = v - LAND; S.crack = !cracked || c < 0 ? 0 : (.33 * smooth(0, .09, c) + .20 * smooth(.09, 1.6, c)) * (1 - smooth(WAVE0 + .15, WAVE0 + 1.15, t)); U.uCrack.value = S.crack; } { const k = dark * hush; U.uAmb.value.setRGB((.016 + .016 * rd * pulse) * k, (.016 + .05 * wv) * k, (.020 + .02 * wv) * k); } U.uIce.value = S.fade; U.uAsc.value = 5;
      U.uOrb.value.set(t > PASS ? 1 : clamp((min(v, STOP) - .8) / 2.6) * .8 + .2 * smooth(WAVE0 + .2, PASS, t), 65, v > BREAK && t < PASS ? (1 + 9 * smooth(BREAK, LAND + 1, v)) * (1 - smooth(WAVE0 + .15, WAVE0 + .95, t)) : 0);
      // middle display: the clock of the world (filled) against the time that has really passed (dashed)
      { const T1 = max(v, .1), sc = .84 / max(T1, 5); for (let i = 0; i < 24; i++) { const q = T1 * i / 23; U.uTrail.value[i].set(.08 + max(mix(WT(T1 - q) + (t > FIX ? WF(t - q) : 0), T1 - q, smooth(WAVE0 + .2, PASS + .4, t - q)) * sc, 0), .08 + (T1 - q) * sc); } U.uVel.value = 0; }
      U.uPulse.value.set(loose > .5 ? 40 - st.beat : st.beat, 1); push.set(-.02 * W, .012 * W + .10 * smooth(BREAK, BREAK + 3, v), .035 * W); ck.dust.uPush.value.copy(push); ck.dust.uDust.value = .9;
      drawHud(t, v);
      { let y = 1; for (const b of ck.brow) { v3.set(b.x * base.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); y = min(y, v3.y); } w.pic.set(-E.pic.x, clamp(y - .02, -E.pic.y, .5), E.pic.x, E.pic.y); bug.S.uPic.value.set(-E.pic.x, -E.pic.y, E.pic.x, E.pic.y); }
      db.update(v, dt, snap, { P: O, qs, qi, S, st, cam, wc, L: U.uL.value, LC: U.uLC.value, at: t, over: t > FIX || PO, clean: !cracked || PO });
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = t > 10 ? S.fade : smooth(0, .3, S.fade); E.u(E.grade, 'uTime').value = t; E.u(E.grade, 'uSat').value = g ? mix(1.1, S.sat, .5) : S.sat; E.u(E.lens, 'uZoom').value = 0; E.u(E.lens, 'uFringe').value = g ? 0 : kick * .03 + .007 * loose + .03 * wv; E.u(E.lens, 'uGlt').value = g ? 0 : S.gl; E.u(E.lens, 'uGSd').value = floor(t * 11) % 89; E.bloom.intensity = S.bloom + (g ? 0 : .5 * wv);
    },
    render(dt) { E.gpuBegin(); w.render(); bug.render(); db.render(); E.render(dt); E.gpuEnd(); }
  };
  const M3 = { m: new T.Matrix3(), makeRotation(a) { const c = cos(a), s = sin(a); return this.m.set(c, -s, 0, s, c, 0, 0, 0, 1); } };
  return api;
}
