// The whole ride: all seven scenes one after the other, on one renderer. To the outside it looks like one long scene, so the theatre (main.js) plays it like any other.
// Every scene keeps its own clock t; the ride has the clock T. Quiet stretches run a little faster (ZONES), everything that matters keeps its own pace.
import * as T from '../vendor/three.module.min.js';
import { TIERS, clamp, mix, smooth } from './engine.js';

const { min, max, abs, round, floor, ceil, sqrt, cos, PI } = Math;
/* for every scene: where it comes in, where it goes out, and the stretches [from, to, how much faster] */
const CUT = {
  1: [.30, 19.05, [[2.9, 5.2, 1.45], [11.6, 13.2, 1.2], [15.0, 18.0, 1.55]]],
  2: [.25, 16.25, [[1.3, 3.2, 1.45], [7.6, 9.8, 1.6], [13.6, 15.2, 1.5]]],
  3: [.25, 18.15, [[.9, 1.8, 1.25], [6.4, 11.5, 1.5], [14.2, 17.2, 1.6]]],
  4: [.18, 24.80, [[.9, 2.1, 1.25], [5.2, 8.3, 1.4], [10.0, 12.8, 1.4], [16.2, 18.5, 1.4], [18.9, 21.3, 1.8], [22.2, 23.9, 1.3]]],
  5: [.10, 17.70, [[.9, 2.2, 1.3], [6.9, 11.5, 1.6], [14.6, 16.9, 1.55]]],
  6: [.55, 19.41, [[1.2, 9.6, 1.75], [16.4, 17.8, 1.2]]],
  7: [.02, 18.0, [[.6, 2.2, 1.25]]]
};
const HZ = 100;
// T <-> t for one scene
function clock(no) {
  const [a, b, Z] = CUT[no], v = t => { let s = 1; for (const [p, q, k] of Z) s += (k - 1) * smooth(p - .25, p + .25, t) * (1 - smooth(q - .25, q + .25, t)); return s; }, A = [a]; while (A[A.length - 1] < b) { const t = A[A.length - 1], h = 1 / HZ; A.push(t + v(t + v(t) * h / 2) * h); }
  const n = A.length - 1, len = n / HZ; return { a, b, len, t: x => { const p = clamp(x * HZ, 0, n), i = min(floor(p), n - 1); return min(mix(A[i], A[i + 1], p - i), b); }, T: t => { let lo = 0, hi = n; if (t <= a) return 0; if (t >= b) return len; while (hi - lo > 1) { const m = (lo + hi) >> 1; A[m] <= t ? lo = m : hi = m; } return (lo + (t - A[lo]) / max(A[hi] - A[lo], 1e-9)) / HZ; } };
}

/* ---------- sound: the soundtracks of the scenes in one piece. Where the picture runs faster, the sound does too, but its pitch stays: short pieces are laid over each other where they fit best ---------- */
const nap = () => new Promise(r => setTimeout(r, 0));
async function lay(b, C, L, R, at, rate) {
  const N = 2048, H = N / 2, l = b.getChannelData(0), r = b.numberOfChannels > 1 ? b.getChannelData(1) : l, n = l.length, W = new Float32Array(N); for (let i = 0; i < N; i++) W[i] = .5 - .5 * cos((i + .5) / N * 2 * PI);
  const total = ceil(C.len * rate), fade = floor(rate * .03); let pos = round(C.a * rate);
  for (let k = 0, o = -H; o < total; k++, o += H) {
    const want = round(C.t((o + H) / rate) * rate) - H, on = pos + (k ? H : 0); let best = on;
    if (abs(want - on) > 420) { let top = -1e9; for (let d = -512; d <= 512; d += 4) { const p = want + d; if (p < 0 || p + N >= n) continue; let s = 0, e = 1e-6; for (let i = 0; i < H; i += 8) { const x = l[p + i] + r[p + i], y = (l[on + i] || 0) + (r[on + i] || 0); s += x * y; e += x * x; } s = s * abs(s) / e; if (s > top) { top = s; best = p; } } if (top === -1e9) best = want; }
    pos = best; for (let i = 0; i < N; i++) { const q = o + i, p = pos + i; if (q < 0 || q >= total || p < 0 || p >= n || at + q >= L.length) continue; const g = W[i] * min(1, q / fade, (total - q) / fade); L[at + q] += l[p] * g; R[at + q] += r[p] * g; } if (k % 60 === 59) await nap();
  }
}

export async function makeRide(E, o) {
  const list = o.list, clocks = list.map((_, i) => clock(i + 1)), from = []; let dur = 0; for (const c of clocks) { from.push(dur); dur += c.len; }
  const parts = [], tracks = [], step = o.step || (async () => {}), bars = E.barMesh, U0 = [E.lens, E.grade].flatMap(e => [...e.uniforms].filter(([k]) => !/uPic|uPicY|uAA/.test(k)).map(([k, u]) => [u, u.value && u.value.clone ? u.value.clone() : u.value])), bloom0 = E.bloom.intensity, bg = new T.Color(); E.R.getClearColor(bg); const bga = E.R.getClearAlpha();
  // every scene gets the engine with a stage of its own
  const build = async (k, step_) => { const e = list[k], mod = await import(e.file), F = Object.create(E); if (k) F.scene = new T.Scene(); const s = await mod[e.make](F, { ...o, step: step_ }); E.R.setClearColor(bg, bga); return { s, F, scene: F.scene, dirty: true, cost: 1, ratio: 1.4, W: 0 }; };
  let cur = 0, here = 0; parts.push(await build(0, step));
  const size = p => { p.s.resize(E.W, E.H, TIERS[E.tier]); p.W = E.W; p.H = E.H; p.dirty = false; };
  // the next scene comes on stage. tune: choose its quality from what the last one cost
  const go = (k, tune) => {
    const old = parts[cur], p = parts[k]; if (old !== p && old.s.point) old.s.point(null); cur = k; E.scene = p.scene; E.rp.mainScene = p.scene; p.scene.add(bars); E.seat.set(0, 0, 0); E.eyeOff.set(0, 0, 0); E.shakeQ.identity(); for (const [u, v] of U0) v && v.copy ? u.value.copy(v) : u.value = v; E.bloom.intensity = bloom0;
    if (tune && E.pace) { E.pace *= p.cost / old.cost; E.q.ms = 0; E.setTier(E.best(E.aim)); E.meter.cap = E.tier; E.meter.wait = 1.1; } if (p.dirty || p.W !== E.W || p.H !== E.H) size(p); else p.s.layout();
  };
  const loc = X => { let k = parts.length - 1; X = clamp(X, 0, dur); while (k && X < from[k]) k--; return k; }, now = () => parts[cur].s, t = X => clocks[cur].t(X - from[cur]), G = (k, x) => from[k] + clocks[k].T(x);
  const sound = k => { const s = parts[k].s, C = list[k]; return o.snd ? o.snd.then(m => m[C.score]({ dur: s.dur, beat: s.beatAt, clock: s.clockAt, passes: s.db.passes, hits: s.hits, ...s.score })).catch(e => { console.warn('Ride sound:', e); return null; }) : null; };
  const s0 = parts[0].s, api = {
    dur, parts, clocks, from, last: true, mats: s0.mats, extra: s0.extra, warm: s0.warm.map(x => G(0, x)), posterT: [G(0, s0.posterT[0]), 0], heavy: G(0, s0.heavy), global: G,
    get part() { return cur; }, get name() { return list[cur].name; }, get at() { return s0.at; }, get poster() { return s0.poster; }, set poster(v) { if (v && cur) go(0); s0.poster = v; }, get db() { return now().db; }, get local() { return here; }, get hard() { return now().heavy || 12.6; }, get ratio() { return parts[cur].ratio; },
    get links() { return now().links || []; }, get acts() { return now().acts || []; }, linksOn: X => { const s = now(); return !!s.linksOn && s.linksOn(t(X)); }, tell: X => { const s = now(); return s.tell ? s.tell(t(X)) : ''; }, final: X => cur === parts.length - 1 && now().final ? now().final(t(X)) : 0,
    pace: X => now().pace(t(X)), hold(v) { if (now().hold) now().hold(v); }, point(x, y) { if (now().point) now().point(x, y); }, tap(x, y) { return !!now().tap && now().tap(x, y); }, get hot() { return now().point ? now().hot : -1; }, get hotStar() { return now().hotStar || { c: 0 }; },
    press(x, y, f) { const r = now().press ? now().press(x, y, f) : null; return r == null ? null : G(cur, r); },
    set room(r) { const q = parts[list.length - 1]; if (q) q.s.room = r; }, layout() { const q = parts[list.length - 1]; if (q && q !== parts[cur]) { q.s.resize(E.W, E.H, TIERS[E.tier]); q.W = E.W; q.H = E.H; } now().layout(); },
    begin(g) { for (const p of parts) { p.s.begin(g); p.s.poster = false; } go(0, true); now().settle(here = t(0)); },
    resize() { for (const p of parts) p.dirty = true; size(parts[cur]); },
    settle(X) { const k = loc(X); if (k !== cur) go(k); here = t(X); now().settle(here); },
    update(X, dt, snap) { const k = loc(X); if (k !== cur) { go(k, true); here = t(X); now().settle(here); } here = t(X); now().update(here, dt, snap); },
    render(dt) { now().render(dt); },
    /* the other six scenes, while the start screen stands still. Drawing them once, and measuring what they cost, happens in one go: nobody sees it */
    async more(prog, gone) {
      const n = list.length, cost = p => { let x = p.s.heavy || 12.6; p.s.settle(x); return E.measure(() => { x += 1 / 60; p.s.update(x, 1 / 60); p.s.render(1 / 60); }, 4); }, home = () => { go(0); s0.poster = true; const x = s0.posterT[0]; s0.settle(x); s0.update(x, 1 / 60); s0.render(1 / 60); }; tracks[0] = sound(0); const t0 = performance.now(), log = api.log = [], note = k => log.push(k + ' ' + round(performance.now() - t0)), done = Array(n).fill(0), built = Array(n).fill(0), tell = () => prog(.94 * (.5 * built.reduce((a, b) => a + b, 0) + .3 * done.reduce((a, b) => a + b, 0) + .2 * warm) / (n - 1)); let warm = 0; const ready = [];
      // the shaders of one scene are built off this thread while the next scene is worked out
      for (let k = 1; k < n; k++) {
        const p = await build(k, async x => { if (k === 3 || k === 6) note('  ' + (k + 1) + ':' + x.toFixed(2)); built[k] = x; tell(); await nap(); if (gone()) throw new Error('closed'); }); parts.push(p); built[k] = 1; tracks[k] = sound(k); note('built ' + (k + 1)); ready[k] = E.prepare(p.s.mats, p.s.extra, x => { done[k] = x; tell(); }).then(() => note('shaders ' + (k + 1))); await nap(); if (gone()) return;
      }
      for (let k = 1; k < n; k++) {
        const p = parts[k]; await ready[k]; if (gone()) return;
        go(k); for (const x of p.s.warm || [0, 12.2, 14.6, 17.2]) { p.s.settle(x); p.s.update(x, 1 / 60); p.s.render(1 / 60); } p.cost = cost(p); { const x = (p.s.posterT || [1.3])[0]; p.s.settle(x); const m = E.measure(() => { p.s.update(x, 1 / 60); p.s.render(1 / 60); }, 2); p.ratio = clamp(p.cost / m, 1, 4); } go(0); s0.poster = false; { const m = cost(parts[0]); parts[0].cost = k > 1 ? min(parts[0].cost, m) : m; } home(); warm++; tell(); note('warm ' + (k + 1)); await nap();
      }
      api.costs = parts.map(p => +p.cost.toFixed(1)); prog(.95);
    },
    // upto: only the first scenes, so that the ride can start while the rest of its sound is still being worked out
    async sound(upto = list.length) {
      const all = await Promise.all(tracks.slice(0, upto)), t1 = performance.now(), one = all.find(Boolean); if (!one) return null; const dur = upto < list.length ? from[upto] : api.dur; const rate = one.sampleRate, b = new AudioBuffer({ length: ceil(dur * rate), numberOfChannels: 2, sampleRate: rate }), L = b.getChannelData(0), R = b.getChannelData(1); for (let k = 0; k < all.length; k++) if (all[k]) { await lay(all[k], clocks[k], L, R, round(from[k] * rate), rate); }
      api.log.push('laid in ' + round(performance.now() - t1)); const pings = all.map(x => x && x.ping), any = pings.find(Boolean); Object.defineProperty(b, 'ping', { get: () => pings[cur] || any }); return b;
    },
    dispose() { for (const p of parts) { if (p.s.dispose) p.s.dispose(); p.scene.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) (Array.isArray(q.material) ? q.material : [q.material]).forEach(m => m.dispose()); }); } }
  };
  return api;
}
