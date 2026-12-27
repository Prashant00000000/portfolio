// Scene 4, the project worlds. Three planets, one for every project (calm) > down into the first: islands at sunset, where lamps and map pins go on (thrill) > a jump >
// a canyon in a storm with two rivers of words, a wall ahead, pull up (tension) > out of the cloud into the light, among pillars that are joined to a network (release) >
// up until the sky is black, engines off, all three worlds side by side (silence). A world under the pointer opens its card. Every value can be asked for at any time t.
import * as T from '../vendor/three.module.min.js';
import { makeWorlds, SKY, sunDir, sunAt } from './worlds.js';
import { pathSea } from './isles.js';
import { pathStorm, column, half } from './storm.js';
import { pathPeak, heightPeak } from './towers.js';
import { makeCockpit } from './cockpit.js';
import { makeHud, ADV } from './hud.js';
import { makeDebris } from './debris.js';
import { Spring, clamp, mix, smooth, wob } from './engine.js';

const { PI, sin, cos, tan, exp, log, sqrt, min, max, abs, floor, ceil, atan, atan2, asin, hypot, pow } = Math, RAD = PI / 180;
export const DUR = 24.9;
const DIVE = 2.3, IN1 = 3.55, JUMP = 8.75, IN2 = 9.3, PULL = 13.9, IN3 = 15.05, CLIMB = 18.75, TOP = 20.3, READY = 21.8, END = 24.0, HZ = 120, NT = ceil(DUR * HZ) + 2;
const zone = t => t < IN1 ? 0 : t < IN2 ? 1 : t < IN3 ? 2 : t < TOP ? 3 : 4;      // 0 in front of the planets, 1..3 in a world, 4 behind them all
const sum = f => { const A = new Float32Array(NT + 2); let a = 0; for (let i = 0; i <= NT + 1; i++) { A[i] = a; a += f((i + .5) / HZ) / HZ; } return t => { const x = clamp(t * HZ, 0, NT), i = floor(x); return mix(A[i], A[i + 1], x - i); }; };
const curve = K => t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[K.length - 1][0]) return K[K.length - 1][1]; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const s = k => { const a = K[max(k - 1, 0)], b = K[min(k + 1, K.length - 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * s(i) + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * h * s(i + 1); };

/* the flight. Speed in m/s, never constant; height in m: over the sea by place, in the canyon and above the clouds by time */
const V1 = curve([[3.4, 330], [4, 250], [4.7, 165], [5.5, 128], [6.5, 122], [7.5, 135], [8.3, 165], [8.75, 300], [9.1, 700], [9.5, 1200]]), V2 = curve([[9.2, 800], [9.6, 300], [10.1, 130], [10.9, 108], [12, 120], [13, 158], [13.9, 185], [14.4, 150], [15.2, 130]]), V3 = curve([[15, 210], [15.6, 170], [16.4, 138], [17.6, 132], [18.5, 145], [19.1, 170], [19.6, 160], [20.4, 80]]);
const D1 = sum(t => t < IN1 - .2 || t > IN2 + .2 ? 0 : V1(t)), D2 = sum(t => t < IN2 - .2 || t > IN3 + .2 ? 0 : V2(t)), D3 = sum(t => t < IN3 - .2 || t > TOP + .2 ? 0 : V3(t));
const Y1 = curve([[20, 270], [110, 168], [200, 88], [290, 42], [380, 27], [520, 24], [640, 27], [720, 46], [780, 45], [860, 40], [960, 56], [1200, 130], [1600, 300]]), Y2 = curve([[9.3, 64], [9.9, 40], [10.6, 29], [12, 26], [13.2, 25], [13.9, 29], [14.2, 46], [14.6, 106], [15, 196], [15.4, 300]]);
const WAY = [null, t => 20 + D1(t) - D1(IN1), t => -120 + D2(t) - D2(IN2), t => 20 + D3(t) - D3(IN3)], up = t => t > CLIMB ? 40 * (exp(4.98 * (t - CLIMB)) - 1) : 0;
const HIGH = [null, t => Y1(WAY[1](t)), Y2, t => { const h = heightPeak(WAY[3](t)); return h - (h - 6) * (1 - smooth(IN3 - .05, 16.1, t)) + up(t); }], SIDE = [null, pathSea, pathStorm, pathPeak], SPEED = [() => 0, V1, V2, t => V3(t) + up(t) * 1.6, () => 0];
const NOSE = curve([[0, 0], [2.3, 0], [2.9, -9], [3.4, -30], [3.55, -36]]), RISE = curve([[18.4, 0], [19.0, 22], [19.5, 43], [20.05, 52], [20.4, 49], [21.0, 24], [21.6, 2], [22, 0]]);
// the planets before the dive: slopes and size on the window, and the way the first one comes closer (its radius is 1)
const FIRST = [[-.21, -.075, .215], [.245, .20, .072], [-.02, .325, .043]].map(([x, y, r]) => [x / r, y / r, -1 / r]), A0 = FIRST[0], B0 = [-.12, -1.16, -2.1], C0 = [0, -1.014, -.10], nearer = t => .07 * smooth(-.6, DIVE + .8, t) + .93 * pow(clamp((t - DIVE) / (IN1 - DIVE)), 1.8);

/* a small moon, basalt that the lightning has broken off, and ice from the hull on the way up */
const NEAR = t => .52 * smooth(IN1 - .4, IN1 + .7, t) * (1 - smooth(TOP - .6, TOP - .1, t));      // in a world the pilot leans forward to see more of it
const ROCKS = [[2.95, 1.7, 1.25, 26, .55, 0], [10.98, 2.1, 1.15, 58, .72, .3], [11.42, -1.35, 1.3, 64, .42, .5], [11.78, 1.0, 1.55, 70, .34, 0], [13.36, -2.2, 1.15, 56, .95, .4], [13.72, 1.5, .95, 66, .46, .6], [14.12, -.75, 1.5, 70, .36, 0], [14.40, 1.9, 1.2, 60, .60, .5], [18.98, -1.3, 1.15, 30, .30, 0, 1], [19.32, 1.55, .95, 32, .44, 0, 1], [19.62, -.75, 1.5, 34, .28, 0, 1], [19.86, 1.1, 1.45, 34, .36, 0, 1]].map(([t, x, y, v, s, h, k]) => ({ t, x, y, v, s, k: k || 0, h }));
// the ground beside the way, for the display in the middle of the dashboard: hills of the first world, one number every 20 m
const HILL = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,11,19,19,12,7,6,5,5,2,0,0,0,0,2,19,26,26,16,22,25,23,13,6,3,3,1,2,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1,7,8,14,30,65,88,123,152,166,189,212];
const ground = [() => 0, i => HILL[clamp(i, 0, HILL.length - 1)], i => { const s = i * 20, c = pathStorm(s), h = half(s) * 1.35; let m = 0; for (const k of [-1, -.6, 0, .6, 1]) m = max(m, column(c + h * k, s)); return m; }];
const BOLTS = [[10.28, 0], [12.46, 1], [14.02, 2]];      // lightning: when, and which one
const GOLD = [1, .80, .56], PALE = [1, .95, .88], DIM = [.70, .66, .62], AQUA = [.45, 1, .92], RED = [1, .30, .22], TONE = [[1, .62, .50], [.50, .88, 1], [1, .84, .60]];

export async function makeScene4(E, o) {
  const V = (x, y, z) => new T.Vector3(x, y, z), gsap = o.gsap, opt = { gentle: !!o.gentle }, step = o.step || (async () => {}), D = o.data || {}, PR = D.PROJECTS || {};
  const wrap = (s, n) => { const out = ['']; for (const x of String(s).split(' ')) { const l = out[out.length - 1]; if ((l + ' ' + x).trim().length > n && l) out.push(x); else out[out.length - 1] = (l + ' ' + x).trim(); } return out; };
  /* what the page says about the projects: nothing here is made up, a line that is missing on the page is left out */
  const feat = (p, k) => (p.feats || []).find(x => x[0] === k), P3 = ['stayora', 'nexaai', 'prolink'].map((k, i) => { const p = PR[k] || { name: ['Stayora', 'NexaAI', 'ProLink'][i] }; return { ...p, k, up: p.name.toUpperCase(), sub: (p.sub || '').toUpperCase(), feats: p.feats || [], stats: p.stats || [], meta: p.meta || [] }; });
  const LIST = [['Search with map view', 'No double bookings', 'Razorpay payments', '#0'], ['Streaming replies', 'Two model providers', 'Context summaries', 'Redis caching'], ['Skill-based discovery', 'Real-time messaging', 'Presence & read receipts', 'Feed ranking']].map((L, i) => L.map(k => k[0] === '#' ? (P3[i].stats[+k[1]] || []).join(' ') : (feat(P3[i], k) || [''])[0]).filter(Boolean).map(s => s.toUpperCase())), WHEN = [[5.0, 5.9, 6.8, 7.7], [10.4, 11.3, 12.2, 13.0], [16.2, 16.9, 17.6, 18.3]], NAMED = [0, 3.35, 9.0, 14.92];
  const NX = P3[1], nexa = { mono: o.mono, two: ((NX.meta[1] || '').includes(' · ') ? NX.meta[1] : 'Gemini · OpenAI').split(' · '), say: (feat(NX, 'Two model providers') || ['', 'Talk to Gemini or OpenAI models from one workspace.'])[1].split(' '), talk: ['Streaming replies', 'Context summaries'].map(k => feat(NX, k)).filter(Boolean) };

  const w = await makeWorlds(E.R, { step: p => step(p * .55), small: !!o.touch, nexa }), G = w.globes; await step(.55); const ck = await makeCockpit(E.R, { mono: o.mono, tDisk: { value: w.mir.texture }, tN: w.tN, step: p => step(.55 + p * .35) }); await step(.9); const hud = makeHud({ mono: o.mono, max: 1500 }); w.storm.U.tF.value = hud.U.tF.value; await step(1);
  for (const m of w.meshes) E.scene.add(m); E.scene.add(ck.group, hud.holo, hud.cap);
  const spd = t => { const z = zone(t); return z && z < 4 ? min(SPEED[z](t), 260) * .42 : t < IN1 ? 1 + 40 * smooth(DIVE + .4, IN1, t) : .8; };
  const db = makeDebris(E, { bh: { disk: { tN: w.tN }, U: { uInvP: w.U.uInvP, uCamW: w.U.uCamW, uCam: { value: V(0, 0, 0) } } }, ck, hits: [], path: (t, v) => v.set(0, 0, -t), opt, rocks: ROCKS, drift: [], ahead: true, range: 70, spd, depth: .9525, gritK: t => { const z = zone(t); return z === 1 ? .16 : z === 2 ? .85 : z === 3 ? .20 * (1 - smooth(CLIMB + .3, CLIMB + 1, t)) : 0; } });

  /* ---------- the timeline ---------- */
  const S0 = { focus: 0, fade: 0, hud: 0, power: 1, frost: .13, flash: 0, fov: 52, shake: 0, bloom: .85, lean: 0, calm: 0, fog: 0, warp: 0, card: 0 }, S = { ...S0 }, flick = p => p >= 1 ? 1 : [.1, .7, .2, .9, .15, .6, 1, .5, .95, .8][floor(p * 10)];
  let tl; const build = () => { if (tl) tl.kill(); Object.assign(S, S0); const g = opt.gentle, F = (x, y) => g ? y : x; tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
    tl.to(S, { fade: 1, duration: 1.1, ease: 'power1.in' }, .10).to(S, { hud: 1, duration: .6, ease: 'none' }, .7).to(S, { fov: F(48, 53), duration: 2 }, .2)
      // the dive: through the clouds down to the sea
      .to(S, { fov: F(80, 58), duration: IN1 - DIVE - .3, ease: 'power2.in' }, DIVE + .2).to(S, { shake: .9, duration: 1, ease: 'power2.in' }, DIVE + .25).to(S, { fog: 1, duration: .62, ease: 'power1.in' }, IN1 - .66).to(S, { fog: 0, duration: .75, ease: 'power1.out' }, IN1 + .06).to(S, { fov: F(68, 57), duration: 1.3 }, IN1 + .15).to(S, { shake: .30, duration: 1.4, ease: 'power2.out' }, IN1 + .1).to(S, { fov: F(74, 58), duration: 2.4 }, 5.2)
      // the jump
      .to(S, { shake: 1, duration: .5, ease: 'power2.in' }, JUMP - .15).to(S, { fov: F(94, 62), duration: .6, ease: 'power3.in' }, JUMP - .15).to(S, { warp: 1, duration: .40, ease: 'power2.in' }, JUMP + .10).to(S, { warp: 0, duration: .50, ease: 'power2.out' }, IN2 + .10).to(S, { fov: F(66, 57), duration: .65, ease: 'power3.out' }, IN2 + .10).to(S, { shake: .42, duration: .5, ease: 'power2.out' }, IN2 + .2)
      // the canyon: faster and narrower, then the wall
      .to(S, { fov: F(77, 58), duration: 3 }, 10.6).to(S, { shake: .85, duration: 1.2, ease: 'power1.in' }, 12.8).to(S, { fov: F(88, 60), duration: .8, ease: 'power2.in' }, PULL).to(S, { shake: 1.25, duration: .5 }, PULL + .1).to(S, { fog: 1, duration: .48, ease: 'power1.in' }, IN3 - .52)
      // light
      .to(S, { shake: .10, duration: .7, ease: 'power2.out' }, IN3 + .05).to(S, { fog: 0, duration: .80, ease: 'power1.out' }, IN3 + .06).to(S, { fov: F(62, 56), duration: 1.0, ease: 'power2.out' }, IN3 + .1).to(S, { fov: F(68, 57), duration: 2.2 }, 16.4)
      // up, until there is no more air
      .to(S, { fov: F(90, 60), duration: 1.0, ease: 'power2.in' }, CLIMB - .2).to(S, { shake: .95, duration: .8, ease: 'power2.in' }, CLIMB - .1).to(S, { hud: 0, duration: .3, ease: 'none' }, TOP - .75).to(S, { shake: 0, duration: .35, ease: 'power2.out' }, TOP - .45).to(S, { fov: F(58, 56), duration: 1.3, ease: 'power2.out' }, TOP - .4).to(S, { power: .45, duration: .4, ease: g ? 'sine.out' : flick }, TOP - .4)
      .to(S, { lean: 1, duration: READY - TOP, ease: 'power2.inOut' }, TOP - .1).to(S, { card: 1, duration: .7 }, READY - .6).to(S, { calm: 1, duration: .6 }, READY - .1).to(S, { fade: 0, duration: .8, ease: 'power1.inOut' }, END).set(S, {}, DUR); }; build();

  /* heartbeat: calm, racing in the canyon, calm again */
  const HB = 60, NB = floor(DUR * HB) + 2, beat = new Float32Array(NB); { let b = .39; for (let i = 0; i < NB; i++) { const t = i / HB; beat[i] = b; b += (.95 + .55 * smooth(DIVE, IN1, t) + .55 * smooth(IN2, PULL, t) - 1.05 * smooth(IN3, IN3 + 2.4, t) + .35 * smooth(CLIMB, CLIMB + .8, t) - .40 * smooth(TOP, READY, t)) / HB; } }
  const at = (A, t) => { const x = clamp(t * HB, 0, NB - 1.001), i = floor(x); return mix(A[i], A[i + 1], x - i); };
  const bolt = (i, t) => { const a = t - BOLTS[i][0]; return a < 0 || a > 1.4 ? 0 : (opt.gentle ? .22 : 1) * (exp(-a * 5.2) * smooth(0, .03, a) + .30 * exp(-pow((a - .26) / .05, 2))); };

  const qs = new T.Quaternion(), qi = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), qe = new T.Quaternion(), sh = new T.Quaternion(), look = new T.Quaternion(), m4 = new T.Matrix4(), VP = new T.Matrix4(), v = V(0, 0, 0), P2 = V(0, 0, 0), push = V(0, 0, 0), O = V(0, 0, 0), L = V(0, 0, 0), sunC = [0, 0, 0];
  const sp = { pit: new Spring(0, 6), roll: new Spring(0, 3.6), yaw: new Spring(0, 6), hz: new Spring(0, 7), hy: new Spring(0, 7), hx: new Spring(0, 7), fov: new Spring(51, 10), sun: new Spring(1, 14) }; let last = -1, kick = 0, port = 0, base = { tvF: .466, F: [] }, tv = .47, wide = .97;
  const st = { t: 0, r: 0, rate: 1, beat: 0, clock: 0, k: 1, z: 0, s: 0, y: 0, v: 0 }, BALL = [0, 1, 2].map(() => ({ x: 0, y: 0, r: 0, on: 0 }));

  /* ---------- pointing at a world ---------- */
  const P = { x: 0, y: 0, on: false, pin: -1, cand: -1, held: 0, hot: -1, k: 0, show: -1, moved: false, used: false, stay: 0, link: 0, idle: 0 }, F = [0, 0, 0];      // idle: seconds since the pointer moved; after 20 the ride goes on by itself
  const over = (x, y, big) => { let best = -1, bd = 1; BALL.forEach((b, i) => { if (b.on < .5) return; const d = hypot(x * E.W / 2 - b.x, y * E.H / 2 - b.y) / (b.r * big + (P.touch ? 14 : 4)); if (d < bd) { bd = d; best = i; } }); return best; };
  function choose(t, dt) {
    const ok = t > READY - .5 && t < END + .3; P.idle = P.moved ? 0 : P.idle + dt; if (!ok) { P.used = false; P.stay = 0; } else if (P.link > 1 || (P.idle < 20 && (P.link || P.hot >= 0 || (P.used && P.moved)))) { P.used = true; P.stay = 1; } else P.stay = max(P.stay - dt / 2.4, 0); P.moved = false;
    let best = ok && P.on ? over(P.x, P.y, 1.12) : -1; if (P.pin >= 0) best = ok ? P.pin : (P.pin = -1); if (best !== P.cand) { P.cand = best; P.held = 0; } P.held += dt; if (P.cand !== P.hot && P.held > (P.cand < 0 ? .22 : .07)) P.hot = P.cand; if (P.hot >= 0) P.show = P.hot;
    P.k += ((P.hot >= 0 ? 1 : 0) - P.k) * (1 - exp(-dt * 9)); if (P.k < .004) P.k = 0; for (let i = 0; i < 3; i++) { F[i] += ((i === P.hot ? 1 : 0) - F[i]) * (1 - exp(-dt * 10)); if (F[i] < .002) F[i] = 0; }
  }

  /* ---------- text ---------- */
  const type = (s, a, b, t) => s.slice(0, ceil(s.length * smooth(a, b, t)));
  function drawHud(t, dt) {
    const U = hud.U, g = opt.gentle, on = S.hud * min(S.power * 1.2, 1), w8 = .040 * ADV * 8, e = E.cam.position, css = E.cv.clientHeight / 2, px = tv / css * wide, z = st.z, i = z - 1;      // px: one pixel of the page, on the plane of the holograms
    hud.begin(); U.uT.value = t; U.uBlur.value = 0; U.uOn.value = g || t > 1.4 ? 1 : (wob(t * 26, 3) > -.1 ? 1 : .25); U.uGl.value = g ? 0 : clamp((1 - smooth(.9, 1.6, t)) * .5 * S.hud + kick * .5 + .30 * max(bolt(0, t), bolt(1, t), bolt(2, t)));
    const fit = (s, sz) => min(sz, w8 * 1.06 / (max(s.length, 1) * ADV));
    if (on > .01) {
      const pane = (p, k) => { if (k > .01) hud.panel(p, w8 / 2, .004, w8 * 1.17, .196, [.006, .008, .012], .80 * k); }; if (z === 0) {
        pane(0, on * smooth(.7, 1, t) * .8); pane(1, on * smooth(1.1, 1.4, t) * .8);
        hud.text(0, type('AHEAD', .8, 1.1, t), 0, .073, .0148, DIM, on); hud.text(0, type('3 WORLDS', .9, 1.3, t), 0, .034, .038, GOLD, 1.25 * on); hud.line(0, 0, .002, w8, .002, .0010, DIM, .4 * on); hud.text(0, type('ONE FOR EACH PROJECT', 1.1, 1.7, t), 0, -.020, .0148, GOLD, on);
        hud.text(1, type('COURSE SET FOR', 1.2, 1.6, t), w8, .073, .0148, DIM, on, 1); hud.text(1, type(P3[0].up, 1.3, 1.7, t), w8, .034, fit(P3[0].up, .038), TONE[0], 1.25 * on, 1); hud.line(1, 0, .002, w8, .002, .0010, DIM, .4 * on); hud.text(1, type(t < DIVE ? 'HOLD ON' : 'DIVING', 1.6, 1.9, t), w8, -.020, .0148, t < DIVE ? GOLD : AQUA, on, 1);
      } else if (z < 4) {
        const p = P3[i], a = [0, IN1, IN2, IN3][z], c = TONE[i], k = on * smooth(a + 1.15, a + 1.4, t) * (z < 3 ? 1 - smooth(NAMED[z + 1] - .15, NAMED[z + 1], t) : 1); pane(0, k); pane(1, k); hud.text(0, 'WORLD ' + z + ' OF 3', 0, .073, .0148, DIM, k); hud.text(0, type(p.up, a + 1.2, a + 1.5, t), 0, .034, fit(p.up, .042), c, 1.25 * k); hud.line(0, 0, .002, w8 * smooth(a + 1.2, a + 1.7, t), .002, .0014, c, .8 * k);
        wrap(p.sub, 21).forEach((l, j) => hud.text(0, type(l, a + 1.35 + j * .12, a + 1.7 + j * .12, t), 0, -.020 - j * .0195, .0140, PALE, k)); const n = LIST[i].length; hud.text(1, 'FEATURES', w8, .073, .0148, DIM, k, 1); hud.line(1, w8 * (1 - smooth(a + 1.2, a + 1.7, t)), .052, w8, .052, .0010, DIM, .5 * k);
        for (let j = 0; j < n; j++) { const b = WHEN[i][j], f = exp(-max(t - b, 0) * 1.6); if (t < b) continue; const s = LIST[i][j]; hud.text(1, type(s, b, b + .35, t), w8, .031 - j * .0245, fit(s, .0142), [mix(PALE[0], AQUA[0], f), mix(PALE[1], AQUA[1], f), mix(PALE[2], AQUA[2], f)], k * (.80 + .7 * f), 1); }
      }
      // the instruments: true values of this flight
      if (z > 0 && z < 4) { const y = st.y, h = y < 1000 ? max(y, 0).toFixed(0) + ' M' : (y / 1000).toFixed(y < 1e4 ? 1 : 0) + ' KM', s = base.ls, l = 'ALTITUDE ' + h + '    ' + (floor(st.v * 3.6 / 10) * 10) + ' KM/H', ly = base.low; if (st.v < 900) { hud.shade(3, 0, ly, s * 34, s * 7, .8 * on); hud.text(3, l, 0, ly, s, GOLD, 1.05 * on, .5); } }
      // the wall
      if (t > 13.05 && t < IN3 - .1) { const a = t < PULL - .15 ? 'WALL AHEAD' : 'PULL UP', f = g ? 1 : .55 + .45 * (sin(t * 2 * PI * 2.2) > 0 ? 1 : 0), s = port ? .046 : .044, k = on * f * smooth(13.05, 13.15, t); hud.shade(3, 0, base.warn, s * 13, s * 4.4, .8 * k); hud.text(3, a, 0, base.warn, s, RED, 1.5 * k, .5); }
    }
    // the name of each world, large, as the ship comes in
    for (const i of [0, 1, 2]) { const a = NAMED[i + 1], b = a + (i === 1 ? .62 : 1.5); if (t < a || t > b + .4) continue; const p = P3[i], k = smooth(a, a + .22, t) * (1 - smooth(b, b + .4, t)) * S.fade, s = min(base.big, base.bigW / (p.up.length * ADV)); if (k > .01) { const y = base.title; hud.shade(2, 0, y - s * .4, s * ADV * p.up.length * 2.6, s * 5, .42 * k); hud.text(2, p.up, 0, y, s * (1 + .06 * (t - a)), null, .80 * k, .5); hud.text(2, p.up, 0, y, s * (1 + .06 * (t - a)), TONE[i], 1.35 * k, .5); const ln = wrap(p.sub, port ? 24 : 48), q = min(base.bigW / (max(...ln.map(x => x.length)) * ADV), s * (port ? .29 : .235)); for (const c of [null, PALE]) ln.forEach((l, j) => hud.text(2, l, 0, y - s * .82 - j * q * 1.3, q, c, c ? k : .85 * k, .5)); } }
    // behind them all: a name under every planet
    if (S.card > .01) { const q0 = S.card * S.fade, un = wide; P3.forEach((p, k) => { const b = base.F[k], al = q0 * (1 - P.k * (port || E.asp < 1.55 || k === (P.show === 2 ? 1 : P.show + 1) ? 1 : P.show === k ? .15 : .75)), sz = base.nm, ls = base.ls2, X = e.x + b.tx * un, al0 = port ? 0 : .5; let Y = e.y + b.ty * un; if (al < .01) return; hud.text(3, p.up, X, Y, sz, TONE[k], 1.2 * al, al0); Y -= sz * .95; wrap(p.sub, port ? 22 : E.asp < 1.55 ? 18 : 30).forEach(l => { hud.text(3, l, X, Y, ls, PALE, .9 * al, al0); Y -= ls * 1.35; }); if (p.meta[0]) hud.text(3, p.meta[0].toUpperCase(), X, Y - ls * .15, ls, AQUA, al * (port ? 1 - P.k : 1), al0); }); }
    { const q = S.calm * S.fade * (1 - P.k); if (q > .01) hud.text(3, o.touch ? 'TAP A WORLD' : 'MOVE OVER A WORLD', e.x, e.y + base.hint * wide, max(base.ls2, .0165), AQUA, q, .5); }
    if (P.k > .02 && P.show >= 0) card(P.show, P.k * S.fade, e);
    const yb = -(1 + E.pic.y) / 2, fs = min(.034, (1 - E.pic.y) * .30), xb = E.pic.x * .985, cA = api.poster || !base.cap ? 0 : .42 * smooth(.6, 1.4, t) * S.fade; hud.text(4, 'SCENE 4 OF 7', -xb, yb, fs, GOLD, cA, 0, 1 / E.asp); hud.text(4, 'PROJECT WORLDS', xb, yb, fs, GOLD, cA, 1, 1 / E.asp); hud.end();
  }
  // what the page says about one project
  function card(k, K, e) {
    const p = P3[k], b_ = BALL[k], W = E.cv.clientWidth, H = E.cv.clientHeight, small = min(W, H) < 520, cs = W / E.W, n = small ? (port ? 36 : 56) : 46, a = small ? 20 : clamp(H * .039, 26, 42), b = small ? (port ? clamp(H * .0148, 10.8, 12.4) : 11) : clamp(H * .0182, 13, 21), low = small && !port ? 10 : clamp(H * .104, 56, 92) + 60, fact = ([x, y]) => { const l = /^[A-Z][a-z]/.test(y) ? y[0].toLowerCase() + y.slice(1) : y; return x.includes('→') ? y + ' ' + x : /\d/.test(x) ? x + ' ' + l : x + ': ' + l; }, rows = [], add = (s, z, c, al, gap) => rows.push([s, z, c, al, gap]);
    add(p.up, a, TONE[k], 1.2, 1.15); add(p.meta.slice(0, 2).join(' · ').toUpperCase(), b, AQUA, 1.05, 1.7); wrap(p.built || '', n).forEach((l, i) => add(l, b * 1.02, PALE, .92, i ? 1.42 : 1.9)); if (!(small && !port)) p.stats.forEach((x, i) => add(fact(x), b, GOLD, 1, i ? 1.45 : 2)); const stack = (p.stack || []).flatMap(x => x[1]).join(', '); wrap(stack, n).forEach((l, i) => add(l, b, DIM, 1, i ? 1.42 : 2));
    let h = 0; const top = rows.map(r => { h += r[1] * r[4]; return h - r[1] * .55; }), wd = max(...rows.map(r => r[0].length * ADV * r[1])) + 34; h += 22;
    const hi = H / 2 * E.pic.y - 10, lo = max(-H / 2 * E.pic.y + 10, -H / 2 + low), X = b_.x * cs, Y = b_.y * cs, R = b_.r * cs, hw = W / 2 * E.pic.x - 10; let x = k === 2 ? X - R - 26 - wd : X + R + 26, y = clamp(Y + h * .5, lo + h, hi); if (port || W < 620) { x = -wd / 2; y = k === 2 ? Y + R + 14 + h : Y - R * .6 - 14; y = clamp(y, lo + h, hi); } x = clamp(x, -hw, max(hw - wd, -hw));
    const Z = E.seat, D_ = E.D + e.z - Z.z, u = wide / D_, m = E.D * tv / (H / 2), ox = e.x - Z.x, oy = e.y - Z.y, qx = q => e.x + (q * m - ox) * u, qy = q => e.y + (q * m - oy) * u, z = m * u, in_ = clamp(K * 1.4), hh = h * in_, y0 = y - (h - hh) / 2;
    hud.panel(3, qx(x + wd / 2), qy(y0 - hh / 2), wd * z, hh * z, [.012, .014, .020], .955 * in_); const e1 = k === 2 ? x + wd : x; if (!port && W >= 620) { hud.line(3, qx(e1), qy(y0), qx(e1), qy(y0 - hh), 1.6 * z, TONE[k], 1.1 * K); const yy = clamp(Y, y0 - hh, y0); hud.line(3, qx(X + (k === 2 ? -R - 4 : R + 4)), qy(Y), qx(e1), qy(yy), 1.2 * z, TONE[k], .8 * K); } else hud.line(3, qx(x), qy(y0), qx(x + wd), qy(y0), 1.6 * z, TONE[k], 1.1 * K);
    const q = smooth(.45, .95, K); if (q > .01) rows.forEach(([l, sz, col, al], i) => hud.text(3, l, qx(x + 17), qy(y - 11 - top[i]), sz * z, col, al * q));
  }

  /* ---------- the shadow of the pillars runs through the cabin ---------- */
  const tops = i => { const s = i * 20, x = pathPeak(s); let m = 0; for (const q of PILLARS) if (abs(q.s - s) < q.r * .9 && abs(q.x - x) < 130) m = max(m, q.top); return m; };
  const PILLARS = w.towers.pillars, S3 = sunDir(SKY.peak.sun), shade = (x, y, s) => { const l = hypot(S3.x, S3.z), ux = S3.x / l, us = -S3.z / l, rise = S3.y / l; let k = 1; for (const q of PILLARS) { const dx = q.x - x, ds = q.s - s, a = dx * ux + ds * us; if (a < 0 || a > 900) continue; const c = abs(dx * us - ds * ux) - q.r * .85; if (c > 9) continue; if (y + a * rise > q.top + 4) continue; k = min(k, smooth(-4, 9, c)); } return k; };
  const setBall = (i, C, R) => G.U.uGb.value[i].set(C[0], C[1], C[2], R);

  // when the ship reaches a place on its way: for the sound of what goes by
  const when = (z, s) => { let a = [0, IN1, IN2, IN3][z], b = [0, IN2, IN3, TOP][z]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; WAY[z](m) < s ? a = m : b = m; } return a; };
  const gates = [...PILLARS.filter(q => abs(q.x - pathPeak(q.s)) < 80 && q.s > 60 && q.s < WAY[3](CLIMB)).map(q => ({ t: when(3, q.s), x: q.x > pathPeak(q.s) ? 1 : -1, y: .2, s: .9 })), ...[455, 668].map(s => ({ t: when(2, s), x: .1, y: 1.6, s: 1.3 }))];
  const api = {
    dur: DUR, S, st, bh: w, w, ck, hud, db, hits: [], name: 'Project Worlds', poster: false, at: { x: .5, y: .1 }, heavy: 5.6, warm: [1.2, 5.8, 12, 17], posterT: [1.0, .30], mats: [...w.materials], extra: [[E.scene, E.cam], db.scene], balls: BALL,
    beatAt: t => at(beat, t), clockAt: t => t, score: { dive: DIVE, in1: IN1, jump: JUMP, in2: IN2, pull: PULL, in3: IN3, climb: CLIMB, top: TOP, ready: READY, bolts: BOLTS.map(b => b[0]), pins: 4.35, marks: WHEN.flat(), gates, warn: 13.05, speed: t => { const z = zone(t); return z > 0 && z < 4 ? min(SPEED[z](t), 600) : 0; } },
    links: D.CONFIG && D.CONFIG.links && D.CONFIG.links.stayoraLive ? [{ text: 'Open Stayora', href: D.CONFIG.links.stayoraLive }, D.CONFIG.links.stayoraRepo && { text: 'Code on GitHub', href: D.CONFIG.links.stayoraRepo }].filter(Boolean) : [], linksOn: t => t > READY - .1 && t < END + .25, hold(v) { P.link = v; },
    begin(g) { opt.gentle = !!g; api.poster = false; build(); Object.assign(P, { on: false, pin: -1, cand: -1, hot: -1, k: 0, show: -1, used: false, stay: 0, link: 0, idle: 0 }); F.fill(0); api.settle(0); },
    // the last picture stays as long as somebody looks at a world
    pace: t => mix(1, .045, max(P.idle < 20 ? smooth(.15, .8, P.k) : 0, smooth(0, .4, P.stay))),
    point(x, y) { P.touch = false; if (x == null) { P.on = false; return; } if (abs(x - P.x) + abs(y - P.y) > .002) P.moved = true; P.x = x; P.y = y; P.on = true; }, tap(x, y) { P.touch = P.moved = true; P.x = x; P.y = y; P.on = false; const k = st.t > READY - .5 ? over(x, y, 1.2) : -1; P.pin = k === P.pin ? -1 : k; return P.pin >= 0; }, get hot() { return P.hot; }, get hotStar() { return P.hot < 0 ? null : { c: P.hot }; },
    layout() {
      const a = E.asp; port = a < 1; const px = a > 2.2 * .96 / .985 ? 2.2 * .96 / a : port ? .955 : .985, py = port ? .87 : min(.96, a * px / 2.2); E.setBars(px, py); base.cap = !port && min(.034, (1 - py) * .30) * E.cv.clientHeight / 2 >= 6.5;
      base.k = clamp(1.05 / a, 1, 1.95); base.x = clamp(.466 * base.k * a * px / (.466 * 1.778 * .985), .40, 1); base.fwd = port ? .35 : .35 + .20 * clamp((1 - base.x) / .25); ck.group.scale.set(base.x, 1, 1); ck.U.uKx.value = base.x;
      const ww = .040 * ADV * 8, put = (i, x, y, z, ry, s) => { hud.U.uM.value[i].compose(v.set(x, y, z), qe.setFromEuler(eu.set(0, ry, 0)), P2.set(s, s, s)); }, q = .305 * a * px / (.462 * .955), n = base.n = port ? 1 : min(base.x, 1);
      base.panels = (z, k, e_) => { const at_ = (i, x, y, d, ry, s) => put(i, e_.x + (x - e_.x) * k, e_.y + (y - e_.y) * k, e_.z - d * k, ry, s * k); if (port) { const d = .93, hs = d * tv * a, m = 24 / (E.cv.clientWidth || 390) * hs, s1 = min((hs - m * 1.4) / (ww * 1.17), .62 * d * tv / .196), yt = d * tv * E.pic.y - m * 1.2 - .102 * s1; at_(0, -hs + m + ww * .085 * s1, yt, d, 0, s1); at_(1, hs - m - ww * 1.085 * s1, yt, d, 0, s1); } else { const lt = (E.cv.clientHeight || 900) < 460 ? 1 : 0, e = (.555 - .05 * (z - 1)) * n * (1 + .07 * lt), s = z * n * (1.14 + .18 * lt); /* larger letters on a phone held sideways */ at_(0, -e, .012, .97, .36, s); at_(1, e - ww * .936 * s, .012, .97 - ww * .352 * s, -.36, s); } at_(2, 0, 0, .97, 0, z * n); if (st.z === 4) put(3, 0, 0, -.97, 0, 1); else at_(3, 0, 0, .97, 0, z * n); };
      // the last picture: three planets side by side, or one above the other on upright screens; F = slopes, radius, place of the text
      const hw = port ? .466 * base.k * a * px : .816, H = E.cv.clientHeight || E.H, unit = H / 2 / (base.tvF = hw / (a * px)), top = base.tvF * py; base.F = port ? [0, 1, 2].map(i => { const r = min(hw * .30, .125), y = top * .74 - i * r * 2.55; return { x: -hw + r * 1.35, y, r, tx: -hw + r * 2.75, ty: y + r * .35 }; }) : [0, 1, 2].map(i => { const r = .168; return { x: (i - 1) * .515, y: .085, r, tx: (i - 1) * .515, ty: .085 - r - .058 }; });
      base.nm = max(port ? .040 : .036, 17 / unit); base.ls2 = max(.0152, 9.6 / unit); base.hint = port ? base.F[2].y - base.F[2].r * 2.15 : -.335; base.ls = max(port ? .0225 : .0148, 9.5 / (H / 2 / .60)); base.low = port ? -.118 : -.150; base.warn = port ? .16 : .085; base.title = port ? .25 : .175; base.big = port ? .084 : .098; base.bigW = port ? .43 : .80;
    },
    resize(W, H, q) { w.resize(W, H, q); ck.dust.uPxH.value = H; db.resize(W, H, q); api.layout(); w.film(E.pic.x, E.pic.y); },
    settle(t) { last = -1; kick = 0; w.reset(); api.update(t, 0, true); },
    update(t, dt, snap) {
      tl.time(clamp(t, 0, DUR), true); if (api.poster) { S.fade = 1; S.hud = 0; S.power = .12; S.fov = 52; S.frost = .20; S.fog = S.warp = 0; }
      if (last < 0 || abs(t - last) > .5) { snap = true; w.reset(); } if (!snap) for (const [a, k] of [[IN1 + .02, .5], [IN2 + .02, .8], [10.28, .5], [12.46, .6], [14.02, .7], [IN3 + .3, .25]]) if (last < a && t >= a) kick = max(kick, opt.gentle ? k * .08 : k); last = t;
      const g = opt.gentle, z = zone(t), C_ = w.U, X = z > 0 && z < 4; st.t = t; st.beat = at(beat, t); st.clock = t; st.z = z;

      /* where the ship is, and where its nose points: along the flight line, banked into every turn */
      let yw = 0, pt = 0, turn = 0, fall = 0; const h = .05; if (X) { const s = WAY[z], y = HIGH[z], x = q => SIDE[z](s(q)), s0 = st.s = s(t); st.y = y(t); st.v = SPEED[z](t); const e = z === 2 && !g ? 1 : 0; O.set(x(t) + e * wob(t * 1.4, 41) * 1.6, st.y + e * wob(t * 1.7, 42) * 1.1, -s0);
        const dir = q => atan2(x(q + h) - x(q - h), max(s(q + h) - s(q - h), 1)); yw = -atan2(SIDE[z](s0 + 85) - SIDE[z](s0), 85) * .75 - dir(t) * .25; turn = -(dir(t + .08) - dir(t - .08)) / .16; if (z < 3 || t < CLIMB) pt = atan2(y(t + h) - y(t - h), max(s(t + h) - s(t - h), 1)) * .88 - (z === 3 ? 4 : z === 2 ? 8 : 5) * RAD * (1 - smooth(PULL, PULL + .5, t) * (z === 2 ? 1 : 0)); if (z === 3) pt += RISE(t) * RAD; }
      else { st.s = st.y = st.v = 0; O.set(0, 0, 0); pt = (z ? RISE(t) : NOSE(t)) * RAD; }
      const kv = g ? .4 : 1, tk = tan(S.fov * RAD / 2) * base.k; if (api.poster && api.at.r) { yw = 0; pt = 0; } else if (api.poster) { yw = atan(api.at.x * tk * E.asp) - atan(FIRST[0][0] / -FIRST[0][2]); pt = -atan(api.at.y * tk) + atan(FIRST[0][1] / -FIRST[0][2]); }
      const rl = clamp(turn * 1.15, -.40, .40) * (g ? .25 : 1), yaw = snap ? sp.yaw.snap(yw) : sp.yaw.step(yw, dt), pit = snap ? sp.pit.snap(pt) : sp.pit.step(pt, dt), roll = snap ? sp.roll.snap(rl) : sp.roll.step(rl, dt), idle = S.lean * .006; qs.setFromEuler(eu.set(pit + wob(t * .23, 21) * idle, yaw + wob(t * .19, 22) * idle, roll)); qi.copy(qs).invert();
      // shake comes from the engines, from what hits the ship, and from the change of speed
      const acc0 = X ? clamp((SPEED[z](t + .1) - SPEED[z](t - .1)) / .2 / 900, -1, 1) : z === 0 ? .6 * smooth(DIVE + .3, IN1, t) : 0; kick *= exp(-dt * 3.8); const amp = g ? 0 : S.shake * (.75 + .5 * abs(acc0)) + kick * 1.5, a = amp * .0056, f = t * 15; sh.setFromEuler(eu.set((wob(f, 1) + wob(f * 2.7, 2) * .5) * a, (wob(f * 1.1, 3) + wob(f * 2.3, 4) * .5) * a, wob(f * .8, 5) * a * 1.5));
      const acc = .06 * acc0 + (X ? .008 : 0), H0 = E.eyeOff, back = (snap ? sp.hz.snap(acc) : sp.hz.step(acc, dt)) * (g ? .3 : 1); H0.z = back * (1 - S.lean); { const q = max(S.lean, NEAR(t)); E.seat.set(0, .064 * q, -base.fwd * q); } H0.x = ((snap ? sp.hx.snap(turn * .05) : sp.hx.step(turn * .05, dt)) * kv + wob(t * .37, 8) * .004 + wob(f * 1.3, 11) * amp * .0022) * (1 - S.lean * .7); H0.y = ((snap ? sp.hy.snap(0) : sp.hy.step(kick * .012, dt)) + wob(t * .31, 9) * .004 + wob(f * 1.7, 12) * amp * .0022) * (1 - S.lean * .7); E.headK = (g ? .5 : 1) * mix(1 - .3 * NEAR(t), .12, S.lean);
      const fv = snap ? sp.fov.snap(S.fov) : sp.fov.step(S.fov, dt); tv = mix(tan(fv * RAD / 2) * (port ? mix(base.k, 1.40, smooth(50, 74, fv)) : base.k), base.tvF, S.lean); look.identity(); E.view(dt, 2 * atan(tv) / RAD, look, sh); wide = .97 + E.cam.position.z; base.panels(clamp(tv / (.52 * (port ? base.k : 1)), 1, port ? 1.25 : 1.8), mix(wide / .97, 1, S.lean), E.cam.position);

      const wc = E.world(O, qs), cam = E.cam, dark = S.fade; VP.multiplyMatrices(wc.projectionMatrix, wc.matrixWorldInverse); C_.uT.value = t; C_.uDark.value = dark; w.set(z === 4 ? 0 : z); let lc = [0, 0, 0], am = [.018, .018, .022]; L.set(0, .05, -1);
      if (z === 1) { // the islands
        const k = SKY.sea, y = max(st.y, 2) / 1000; w.air(k, y); sunAt(k, y, k.sun[1] * RAD, sunC); C_.uSunC.value.setRGB(sunC[0] * 3, sunC[1] * 3, sunC[2] * 3); C_.uAmb.value.setRGB(.09, .12, .20); C_.uGain.value = 1; C_.uHaze.value = 1.6e-4; w.isles.U.uLamp.value = .32 + .68 * smooth(4.2, 8.0, t); w.isles.pin.value = t - 4.35; w.skyU.uCl.value = 1; L.copy(C_.uSun.value).applyQuaternion(qi); const q = 2.3 * (1 - S.fog * .6) * (1 - S.warp); lc = [sunC[0] * q + .10, sunC[1] * q + .11, sunC[2] * q + .14]; am = [.030, .032, .042]; }
      else if (z === 2) { // the canyon
        const W = w.storm.U, F3 = [0, 1, 2].map(i => bolt(i, t)); W.uFl.value = F3; W.uFlow.value = t; w.storm.ship.value = st.s; w.storm.near(st.s); C_.uAmb.value.setRGB(.10, .16, .24); C_.uGain.value = 1; let fl = 0, m = 0; F3.forEach((q, i) => { if (q > fl) { fl = q; m = i; } }); const mid = .5 + .5 * sin(st.s * .021); lc = [mix(.10, .34, mid) + 3.4 * fl, mix(.34, .24, mid) + 4.1 * fl, mix(.42, .10, mid) + 5.6 * fl]; L.set(mix(-.30, .30, mid), .10, -1).normalize(); if (fl > .05) { v.copy(W.uFlP.value[m]).sub(O).applyQuaternion(qi).normalize(); if (v.z < -.1) L.lerp(v, smooth(.05, .4, fl)).normalize(); } am = [.014 + .05 * fl, .020 + .06 * fl, .028 + .08 * fl]; }
      else if (z === 3) { // above the clouds
        const k = SKY.peak, y = (st.y + 1500) / 1000; w.air(k, min(y, 89)); sunAt(k, min(y, 89), k.sun[1] * RAD, sunC); C_.uSunC.value.setRGB(sunC[0] * 3.4, sunC[1] * 3.4, sunC[2] * 3.4); C_.uAmb.value.setRGB(.10, .15, .30); C_.uGain.value = .72; C_.uHaze.value = 2.6e-4; w.towers.U.uGrow.value = st.s + 40; w.towers.U.uRun.value = t; w.skyU.uCl.value = .5 * (1 - smooth(CLIMB + .5, CLIMB + 1.2, t)); if (st.y > 5000) for (const m of w.towers.meshes) m.visible = false; else for (const m of w.towers.meshes) m.visible = true;
        const s0 = shade(O.x, O.y, st.s), q = (snap ? sp.sun.snap(s0) : sp.sun.step(s0, dt)) * 2.1 * (1 - S.fog * .7); L.copy(C_.uSun.value).applyQuaternion(qi); lc = [sunC[0] * q + .10, sunC[1] * q + .12, sunC[2] * q + .17]; const hi = smooth(2e3, 5e4, st.y); am = [mix(.050, .015, hi), mix(.056, .015, hi), mix(.075, .02, hi)]; }
      { // space: the planets, and the stars that come out as the air gets thin
        const B = G.U, n = z === 3 ? smooth(1.8e4, 8.5e4, st.y) : 1, u = nearer(t), q = 1 - u; B.uStar.value = dark * n * (z === 4 ? .8 : 1); B.uMw.value = z === 4 ? .34 * smooth(TOP, TOP + .8, t) : .42; if (z === 3 && n > .004) G.stars.visible = true; B.uHot.value = F; B.uSpin.value = t * .035;
        if (z === 0) { const c = [0, 1, 2].map(k => q * q * A0[k] + 2 * u * q * B0[k] + u * u * C0[k]); setBall(0, c, 1); for (const i of [1, 2]) setBall(i, FIRST[i].map((x, k) => x + c[k] - A0[k]), 1);
          let e0 = FIRST[0], es = 1; if (api.poster && api.at.r) { const tk = tan(S.fov * RAD / 2) * base.k, a = api.at, q3 = [[-.10, -.12, .60], [.74, .46, .21], [-.60, .70, .15]].map(([x, y, r]) => { const z = 1 / (r * a.r * tk); return [(a.cx * E.asp + x * a.r) * tk * z, (a.y + y * a.r) * tk * z, -z]; }); q3.forEach((p, i) => setBall(i, p, 1)); e0 = q3[0]; es = -FIRST[0][2] / -e0[2]; for (let k = 0; k < 3; k++) c[k] = e0[k]; } C_.uGain.value = 1; const d = hypot(...c), big = min(pow(asin(min(1 / d, .98)) / .9, 2), 1.4); L.set(c[0], c[1] * .4 + .1 * d, c[2] - .3).normalize().applyQuaternion(qi); lc = [.50 * big + .05, .62 * big + .06, .95 * big + .08]; B.uEsc.value.set(e0[0] / -e0[2] + (.165 + .010 * t) * es, e0[1] / -e0[2] + (.125 + .006 * t) * es, t < DIVE + .8 ? .0105 * es : 0, smooth(1.2, DIVE + .4, t)); }
        else if (z === 4) { const far = 12, dx = .010 * (t - READY); base.F.forEach((b, i) => setBall(i, [(b.x - dx) * far, b.y * far, -far], b.r * far)); C_.uGain.value = 1; L.set(0, .10, -1).applyQuaternion(qi).normalize(); const k = .30 * smooth(TOP, READY, t); lc = [k * .8, k * .85, k]; const m = base.F[1]; B.uEsc.value.set(mix(-.9, .9, (t - TOP) / (DUR - TOP)) * (port ? .4 : 1), m.y + m.r * 1.32 + .02 * sin(t), .0085, .5); }
        else for (let i = 0; i < 3; i++) B.uGb.value[i].w = 0; if (X) B.uEsc.value.z = 0; }
      { // between the worlds
        const M = G.V, on = S.fog > .002 || S.warp > .002, k = smooth(IN3 - .15, IN3 + .25, t); G.veil.visible = on; if (on) { M.uFog.value = S.fog; M.uWarp.value = S.warp * (g ? .6 : .85); M.uTr.value = t < 8 ? t * .95 : t < 12 ? t * (g ? .8 : 1.3) : t * 1.35; M.uShip.value.setFromMatrix4(m4.makeRotationFromQuaternion(qi)); M.uTo.value.copy(z === 1 || z === 0 ? sunDir(SKY.sea.sun) : z === 3 ? S3 : v.set(.2, .9, -.3).normalize()); if (t < 8) { const q = smooth(IN1 - .5, IN1, t); M.uFogA.value.setRGB(mix(.40, 1.02, q), mix(.48, .62, q), mix(.64, .34, q)); M.uFogB.value.setRGB(mix(.09, .26, q), mix(.13, .23, q), mix(.22, .26, q)); } else { const fl = bolt(2, t); M.uFogA.value.setRGB(mix(.10 + fl * .5, 1.05, k), mix(.17 + fl * .6, .76, k), mix(.24 + fl * .8, .52, k)); M.uFogB.value.setRGB(mix(.018, .30, k), mix(.034, .33, k), mix(.052, .43, k)); } M.uWA.value.setRGB(1, .60, .28); M.uWB.value.setRGB(.25, .78, 1); } }
      choose(t, dt); w.update(wc, null, 2 * tv / E.H); if (z === 1 || z === 2) { const see = S.warp < .97 && S.fog < .995; for (const m of z === 1 ? w.isles.meshes : w.storm.flat) m.visible = see; if (!see && z === 2) w.storm.near(-9e4); }      // behind a closed veil nothing has to be drawn

      /* where the planets stand on the screen, for the pointer */
      for (let i = 0; i < 3; i++) { const b = G.U.uGb.value[i], q = VP.elements, x = b.x, y = b.y, zz = b.z, ww = q[3] * x + q[7] * y + q[11] * zz, o_ = BALL[i]; o_.on = z === 4 && b.w > 0 && ww > 0 ? 1 : 0; if (!o_.on) continue; o_.x = (q[0] * x + q[4] * y + q[8] * zz) / ww * E.W / 2; o_.y = (q[1] * x + q[5] * y + q[9] * zz) / ww * E.H / 2; o_.r = b.w / ww / tv * E.H / 2; }

      const U = ck.U; U.uLC.value.setRGB(lc[0] * dark, lc[1] * dark, lc[2] * dark); U.uL.value.copy(L).normalize();
      U.uVPS.value.multiplyMatrices(cam.projectionMatrix, m4.extractRotation(cam.matrixWorldInverse)); U.uEye.value.copy(cam.position); U.uAl.value = (g ? .35 : 1) * .8 * smooth(13.0, 13.2, t) * (1 - smooth(IN3 - .1, IN3 + .15, t)); U.uT.value = t; U.uPow.value = S.power * S.fade; U.uHud.value = max(S.hud, .5) * S.power; U.uFrost.value = S.frost * (1 - .6 * smooth(IN1, IN1 + 2, t)); U.uCrack.value = 0; U.uRain.value = smooth(IN2 + .05, IN2 + .7, t) * (1 - smooth(IN3 + .15, IN3 + 1.3, t)); U.uAmb.value.setRGB(am[0] * dark, am[1] * dark, am[2] * dark); U.uIce.value = S.fade; U.uAsc.value = 4; { const s = X ? max(st.s, 0) : 0, i0 = floor(s / 20), high = q => z === 1 ? Y1(q) : z === 2 ? Y2(t + (q - s) / max(st.v, 60)) : z === 3 ? heightPeak(q) + (st.y - heightPeak(s)) : 60; U.uVel.value = s / 20 - i0; for (let i = 0; i < 24; i++) U.uTrail.value[i].set(z > 0 && z < 4 ? .20 + min((z === 3 ? tops(i0 + i) : ground[z](i0 + i)) / 200, .9) : -.1, .20 + min(high(max((i0 + i) * 20, s)) / 200, .76)); } U.uOrb.value.set(pit, roll, X ? st.s * .02 : 0); U.uPulse.value.set(st.beat, 1);
      push.set(-.02 * t, .012 * t, .02 * t + D1(t) * .0011 + D2(t) * .0011 + D3(t) * .0011); ck.dust.uPush.value.copy(push); ck.dust.uDust.value = mix(1, .35, S.lean);
      drawHud(t, dt);
      { let y = 1; for (const b of ck.brow) { v.set(b.x * base.x, b.y, b.z).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); y = min(y, v.y); } w.pic.set(-E.pic.x, clamp(y - .02, -E.pic.y, .5), E.pic.x, E.pic.y); }
      db.update(t, dt, snap, { P: O, qs, qi, S, st, cam, wc, L: U.uL.value, LC: U.uLC.value });
      E.u(E.grade, 'uFlash').value = S.flash; E.u(E.grade, 'uFade').value = t > 10 ? S.fade : smooth(0, .3, S.fade); E.u(E.grade, 'uTime').value = t; E.u(E.lens, 'uZoom').value = 0; E.u(E.lens, 'uFringe').value = g ? 0 : kick * .02 + .006 * smooth(IN1 - .3, IN1, t) * (1 - S.lean) + .03 * S.warp; E.bloom.intensity = S.bloom;
    },
    render(dt) { E.gpuBegin(); w.render(); db.render(); E.render(dt); E.gpuEnd(); }
  };
  return api;
}
