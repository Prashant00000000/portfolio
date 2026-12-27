// All sound is made here with Web Audio: no recordings, no music. The soundtrack of a scene is worked out once, in the background, while the start
// screen shows. During the ride a single buffer plays, so the sound never costs a frame, and slow motion lowers its pitch as on real film.
// The heartbeat and the clock ticks follow the ship's own clock, so they really slow down near the hole.
const { min, max, abs, sin, PI, random, exp, pow, floor } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, RATE = 32000;
/* ---------- the studio: every instrument, played into an offline context at the time "vt" ---------- */
function studio(seconds, rate) {
  const c = new OAC(2, Math.ceil(seconds * rate), rate), bus = c.createGain(); let vt = 0; bus.connect(c.destination);
  const G = (v, to = bus) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  const F = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const now = () => vt, was = new Map(), set = (p, v, k = .08) => { const o = was.get(p); if (o !== undefined && abs(v - o) <= max(abs(o) * .006, 5e-5)) return; was.set(p, v); p.setTargetAtTime(v, now(), k); };

  /* noise, and a room made of decaying noise */
  const len = floor(rate * 4), nb = c.createBuffer(1, len, rate), nd = nb.getChannelData(0); for (let i = 0; i < len; i++) nd[i] = random() * 2 - 1;
  const bb = c.createBuffer(1, len, rate), bd = bb.getChannelData(0); { let a = 0; for (let i = 0; i < len; i++) { a = (a + nd[i] * .02) / 1.02; bd[i] = a * 3.4; } const f = 4000; for (let i = 0; i < f; i++) { const k = i / f; bd[i] = bd[i] * k + bd[len - f + i] * (1 - k); } }
  let wet = null; const room = () => { if (wet) return wet; const ir = c.createBuffer(2, floor(rate * 1.6), rate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] = (random() * 2 - 1) * exp(-t * 3) * (t < .012 ? t / .012 : 1); } }
  const rev = c.createConvolver(); rev.buffer = ir; rev.connect(G(.5)); return wet = G(.22, rev); };
  const loop = (buf, to, r = 1) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = r; s.connect(to); s.start(0, random() * 3); return s; };
  const osc = (type, f, to, det = 0) => { const s = c.createOscillator(); s.type = type; s.frequency.value = f; s.detune.value = det; s.connect(to); s.start(0); return s; };
  const L = c.listener; if (L.forwardZ) { L.forwardZ.value = -1; L.upY.value = 1; }
  const at = (p, x, y, z, t) => { if (p.positionX) { p.positionX.setValueAtTime(x, t); p.positionY.setValueAtTime(y, t); p.positionZ.setValueAtTime(z, t); } else p.setPosition(x, y, z); };
  const pan = (x, y, z, to = bus) => { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.2; p.rolloffFactor = 1; at(p, x, y, z, now()); p.connect(to); return p; };
  const env = (g, pts) => { const t = now(); g.gain.setValueAtTime(max(pts[0][1], .0001), t); for (const [d, v] of pts.slice(1)) g.gain.exponentialRampToValueAtTime(max(v, .0001), t + d); };
  const shot = (buf, to, dur, r = 1, d = 0) => { const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = r; s.connect(to); s.start(now() + d, random() * 2, dur); return s; };
  const tone = (type, to, a, b) => { const o = c.createOscillator(); o.type = type; o.connect(to); o.start(a); o.stop(b); return o; };

  const play = {
    beat(v = 1) { for (const [d, f, a] of [[0, 62, 1], [.17, 52, .7]]) { const t = now() + d, g = G(0), s = tone('sine', g, t, t + .34); s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(34, t + .16); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.85 * a * v, t + .018); g.gain.exponentialRampToValueAtTime(.0001, t + .30); } },
    tick(v = 1, hi = false) { const g = G(0), f = F('bandpass', hi ? 3400 : 2700, 7, g); shot(nb, f, .04); env(g, [[0, .20 * v], [.035, .0001]]); g.connect(room()); },
    // something large goes by: the pitch falls as it passes, and it moves from ahead to behind
    whoosh(x, y, size, v) { const d = clamp(16 / v, .32, 1.1), t = now(), p = pan(x * .2, y * .2, -14), g = G(0, p), f = F('bandpass', 300, .8, g), g2 = G(0, p); shot(bb, f, d * 2.2, 1.7); shot(nb, F('bandpass', 1500, .7, G(.10, g)), d * 2.2, .8); f.frequency.setValueAtTime(260 + 260 / size, t); f.frequency.exponentialRampToValueAtTime(900 + 500 / size, t + d); f.frequency.exponentialRampToValueAtTime(130, t + d * 2); env(g, [[0, .0001], [d, 1.5 * clamp(size + .35, .4, 1.3)], [d * 1.35, .5], [d * 2.1, .0001]]);
      const o1 = tone('sine', g2, t, t + d * 2.2); o1.frequency.setValueAtTime(74, t); o1.frequency.exponentialRampToValueAtTime(34, t + d * 1.8); env(g2, [[0, .0001], [d, .55 * clamp(size, .2, 1.1)], [d * 1.9, .0001]]); if (p.positionX) { p.positionX.linearRampToValueAtTime(x, t + d); p.positionY.linearRampToValueAtTime(y, t + d); p.positionZ.linearRampToValueAtTime(-.5, t + d); p.positionX.linearRampToValueAtTime(x * 1.8, t + d * 2); p.positionZ.linearRampToValueAtTime(11, t + d * 2); } },
    // ice against the windshield: a blow, then glass giving way in small, uneven steps
    crack(x, y, v = 1) { const p = pan(x * 2, y * 2, -1.2), t = now(); p.connect(room()); const g = G(0), o1 = tone('sine', g, t, t + .5); o1.frequency.setValueAtTime(120, t); o1.frequency.exponentialRampToValueAtTime(30, t + .25); env(g, [[0, 1.2 * v], [.45, .0001]]); const gb = G(0, p); shot(nb, F('lowpass', 1400, .7, gb), .2); env(gb, [[0, 1.3 * v], [.16, .0001]]);
      let d = 0; for (let i = 0; i < 26; i++) { const tt = t + d, gg = G(0, p), q = F('bandpass', 1700 + random() * 5200, 18 + random() * 20, gg); shot(nb, q, .16, 1, d); gg.gain.setValueAtTime(.0001, tt); gg.gain.exponentialRampToValueAtTime((i < 7 ? 5 : 2.6) * v * (.4 + random() * .6), tt + .002); gg.gain.exponentialRampToValueAtTime(.0001, tt + .03 + random() * .10); d += i < 7 ? .008 + random() * .02 : .03 + random() * .12; } },
    creak(v = 1) { const p = pan(random() * 4 - 2, 1, -.5), g = G(0, p), f = 90 + random() * 90, t = now(), q = F('bandpass', f * 5, 6, g), o1 = tone('sawtooth', q, t, t + .85); p.connect(room()); o1.frequency.setValueAtTime(f, t); o1.frequency.linearRampToValueAtTime(f * (.72 + random() * .2), t + .7); env(g, [[0, .0001], [.08, .7 * v], [.35, .22 * v], [.8, .0001]]); },
    alarm(v = 1) { const t = now(), g = G(0), f = F('bandpass', 760, 2.2, g); g.connect(room()); for (const [d, q] of [[0, 740], [.15, 590]]) tone('square', f, t + d, t + d + .13).frequency.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.085 * v, t + .01); g.gain.setValueAtTime(.085 * v, t + .26); g.gain.linearRampToValueAtTime(.0001, t + .30); },
    // the engines die: everything drops in pitch and stops
    down() { const t = now(), g = G(0), f = F('lowpass', 900, 3, g), o1 = tone('sawtooth', f, t, t + .8); o1.frequency.setValueAtTime(110, t); o1.frequency.exponentialRampToValueAtTime(18, t + .75); f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(60, t + .7); env(g, [[0, .5], [.75, .0001]]); },
    power() { const t = now(); for (const [d, f] of [[0, 220], [.09, 330], [.2, 440]]) { const g = G(0), a = t + d; g.connect(room()); tone('triangle', g, a, a + .55).frequency.value = f; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(.09, a + .02); g.gain.exponentialRampToValueAtTime(.0001, a + .5); } },
    // falling into white: a reversed breath that ends in nothing
    white(d) { const t = now(), g = G(0), f = F('bandpass', 500, .6, g); g.connect(room()); shot(nb, f, d + .1); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + d * .97); g.gain.linearRampToValueAtTime(0, t + d); }
  };
  return { c, bb, nb, G, F, loop, osc, set, play, pan, env, shot, tone, room, now, to(t) { vt = t; }, done: () => c.startRendering() };
}

/* ---------- soundtrack of scene 6. s: dur, beat(t) and clock(t) in ship time, passes = rocks flying by, hits = ice on the glass ---------- */
const breathe = () => new Promise(r => setTimeout(r, 0));
function beds(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A;
  const sub = G(0), s1 = osc('sine', 31, sub), s2 = osc('sine', 46.5, G(.45, sub)), s3 = osc('triangle', 62, G(.10, sub), 7);                               // sub-bass of the hole
  const wind = G(0), wf = F('lowpass', 160, .6, wind); loop(bb, wf, .8);                                                                                  // the hull
  const eng = G(0), ef = F('bandpass', 220, .9, eng); loop(bb, ef, 1.6); const e1 = osc('sawtooth', 55, F('lowpass', 210, 2, eng)), e2 = osc('sawtooth', 55.4, F('lowpass', 180, 2, eng));   // engines
  const strain = G(0), sf = F('bandpass', 380, 9, strain), sf2 = F('bandpass', 610, 12, strain); loop(bb, sf, .5); loop(bb, sf2, .33);                      // metal under load
  const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);                                                                                            // air in the cabin
  // a tone that seems to climb for ever (Shepard): seven octaves that fade in at the bottom and out at the top
  const shep = G(0), sl = F('lowpass', 1500, .5, shep), sh = Array.from({ length: 7 }, () => { const g = G(0, sl); return { g, o: osc('sawtooth', 40, g, (random() - .5) * 12) }; });

  // the beds: turned up and down twenty times a second
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const fall = smooth(15.4, 15.5, t), hush = 1 - smooth(19.3, 19.4, t), k = smooth(8, 15.3, t), pw = smooth(.5, 1.4, t);
    set(sub.gain, (.10 + .16 * smooth(0, 6, t) + .55 * k * k) * (1 - fall * .93) * hush, fall ? .03 : .15); set(s1.frequency, 31 + 9 * k, .2); set(s2.frequency, 46.5 + 15 * k, .2); set(s3.frequency, 62 + 22 * k, .2);
    set(wind.gain, (.05 + .10 * smooth(2, 8, t) + .8 * k) * (1 - fall) * hush, fall ? .025 : .12); set(wf.frequency, 130 + 520 * k, .15);
    set(eng.gain, pw * (.05 + .06 * smooth(1, 4, t) + .30 * k) * (1 - fall), fall ? .03 : .15); set(e1.frequency, 55 + 34 * k, .2); set(e2.frequency, 55.4 + 35 * k, .2); set(ef.frequency, 220 + 500 * k, .2);
    set(strain.gain, (1.6 * smooth(10.5, 15.3, t)) * (1 - fall), .06); set(sf.frequency, 380 + 90 * sin(t * 3.1), .1); set(sf2.frequency, 610 + 140 * sin(t * 2.3 + 1), .1);
    set(air.gain, .006 * pw * (1 - fall) * smooth(.4, 1.4, t), .1); set(shep.gain, .050 * smooth(8.4, 14.5, t) * (1 - fall), fall ? .02 : .2);
    if (t > 8 && t < 16) for (let i = 0; i < 7; i++) { const p = (i + t * .17) % 7, w = exp(-pow((p - 2.7) / 1.35, 2)); set(sh[i].o.frequency, 27.5 * pow(2, p), p < .05 ? .001 : .05); set(sh[i].g.gain, w < .004 ? 0 : w, .05); }
  }
}
const cue = (A, s) => (t, f) => { if (t >= 0 && t < s.dur) { A.to(t); f(); } };
function body(A, s0) {          // what is heard inside the ship, on the ship's own clock
  const s = s0, { play } = A, on = cue(A, s);
  for (let n = 1, b = s.beat(0), c = s.clock(0); n < s.dur * 200; n++) { const t = n / 200, b1 = s.beat(t), c1 = s.clock(t), k = smooth(8, 15.3, t); if (floor(b1 + .62) > floor(b + .62) && t < 19.2) on(t, () => play.beat(t < 8 ? .50 - .2 * smooth(2, 3.7, t) : t > 15.4 ? 1.05 : .30 + .45 * k)); if (floor(c1) > floor(c) && t > 1.4 && t < 18.2) on(t, () => play.tick(t > 15.4 ? 1.5 : .55, floor(c1) % 2 === 0)); b = b1; c = c1; }
  on(.52, () => play.power()); for (let t = 10.7; t < 15.3; t += .588) on(t, () => play.alarm(.8 + .4 * smooth(8, 15.3, t))); on(15.4, () => play.down()); on(18.3, () => play.white(1.08));
}
function space(A, s) {         // what comes from outside, placed around the head
  const { play } = A, on = cue(A, s); for (let t = 11.2; t < 15.2; t += .5 + random() * .9) on(t, () => play.creak(.35 + .75 * smooth(8, 15.3, t))); for (const p of s.passes) if (p.t < 15.3) on(p.t - clamp(16 / p.v, .32, 1.1), () => play.whoosh(p.x, p.y, p.s, p.v)); on(7.55, () => play.whoosh(2.6, .6, 1.3, 14));
  for (const h of s.hits) on(h.t, () => play.crack(h.x, .2, 1));
}
// play the parts side by side, then mix them. o: air(q) = how the cabin colours the sound over time, end = when silence begins
async function mixdown(s, fs, o) {
  const t0 = performance.now(), took = [], parts = await Promise.all(fs.map(async f => { const A = studio(s.dur, RATE); f(A, s); await breathe(); const b = await A.done(); took.push(f.name + ' ' + Math.round(performance.now() - t0)); return b; }));
  const c = new OAC(2, Math.ceil(s.dur * RATE), RATE), cabin = c.createBiquadFilter(), lim = c.createDynamicsCompressor(), out = c.createGain(); cabin.type = 'lowpass'; cabin.Q.value = .3; cabin.frequency.setValueAtTime(15500, 0); o.air(cabin.frequency);
  lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 9; lim.attack.value = .003; lim.release.value = .22; out.gain.setValueAtTime(.8, 0); if (o.mute) { const [a, b] = o.mute; out.gain.setValueAtTime(.8, a); out.gain.linearRampToValueAtTime(0, a + .008); out.gain.setValueAtTime(0, b); out.gain.linearRampToValueAtTime(.8, b + .04); } out.gain.setValueAtTime(.8, o.end); out.gain.linearRampToValueAtTime(0, o.end + .1);              // and then nothing at all
  for (const b of parts) { const q = c.createBufferSource(); q.buffer = b; q.connect(cabin); q.start(0); } cabin.connect(lim); lim.connect(out); out.connect(c.destination); const b = await c.startRendering();
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let n = 0; n < d.length; n += 60000) { const e = Math.min(n + 60000, d.length); for (let i = n; i < e; i++) { const a = Math.abs(d[i]); if (a > .74) d[i] = Math.sign(d[i]) * (.74 + .2 * Math.tanh((a - .74) / .2)); } await breathe(); } }      // the last peaks are rounded off below full scale; in small pieces, so that the picture does not stop
  mixdown.took = [...took, 'mix ' + Math.round(performance.now() - t0)].join(', '); return b;
}
export const score6 = s => mixdown(s, [beds, body, space], { end: 19.4, air: f => f.setTargetAtTime(900, 15.4, .03) });      // weightless: only what comes through the bones

/* ---------- soundtrack of scene 1: one heartbeat, the ship wakes, countdown, launch, and the engines stop above the air ---------- */
function beds1(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A;
  const hum = G(0); osc('sine', 50, hum); osc('triangle', 100, G(.18, hum), 4); const fan = G(0); loop(nb, F('bandpass', 900, .5, fan), .6);                     // the ship asleep, then awake
  const sub = G(0), s1 = osc('sine', 28, sub), s2 = osc('sine', 41, G(.6, sub)); const roar = G(0), rf = F('lowpass', 200, .5, roar); loop(bb, rf, 1); const roar2 = G(0), r2 = F('bandpass', 700, .5, roar2); loop(bb, r2, 2.1); loop(nb, F('bandpass', 420, .8, G(.25, roar2)), .4);
  const crk = G(0), cf = F('bandpass', 1500, 1.2, crk); loop(nb, cf, .35); const wind = G(0), wf = F('bandpass', 600, .7, wind); loop(nb, wf, .8); const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);
  const rise = G(0), rl = F('lowpass', 900, 1, rise), o1 = osc('sawtooth', 50, rl), o2 = osc('sawtooth', 50.5, rl);                                                 // pumps spinning up
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const off = smooth(s.cut, s.cut + .06, t), fire = smooth(s.ign, s.go, t), up = smooth(s.go, s.go + 2.2, t), thin = smooth(11.2, 13.4, t), wake = smooth(2.3, 3.4, t), on = 1 - off;
    set(hum.gain, .11 * wake * on * (1 - fire * .7), .1); set(fan.gain, .012 * wake * on, .15); set(air.gain, .007 * wake * on, .15);
    set(sub.gain, (.30 * fire + .55 * up) * (1 - thin * .35) * on, off ? .02 : .08); set(s1.frequency, 28 + 12 * up, .2); set(s2.frequency, 41 + 14 * up, .2);
    set(roar.gain, (.9 * fire + 1.5 * up) * (1 - thin * .55) * on, off ? .02 : .06); set(rf.frequency, 160 + 900 * fire * (1 - thin * .8), .1); set(roar2.gain, (.5 * fire + .8 * up) * (1 - thin * .9) * on, off ? .02 : .06); set(r2.frequency, 500 + 700 * up, .1);
    set(crk.gain, (.5 * fire + .5 * up) * (1 - thin) * on * (random() < .35 ? 1.5 : .25), .012);
    const w = smooth(s.out, s.out + .4, t) * (1 - smooth(11.0, 13.0, t)), cl = exp(-pow((t - 10.45) / .32, 2)); set(wind.gain, (.10 * w + .34 * cl) * on, .05); set(wf.frequency, 500 + 1500 * cl + 500 * w, .06);
    set(rise.gain, .055 * smooth(4.6, s.go, t) * (1 - smooth(s.go, s.go + .8, t)), .1); const p = 46 * pow(2, 2.6 * pow(clamp((t - 4.6) / (s.go - 4.6)), 1.6)); set(o1.frequency, p, .05); set(o2.frequency, p * 1.012, .05); set(rl.frequency, 300 + p * 3, .05);
  }
}
function body1(A, s) {
  const { play, G, F, tone, env, shot, nb, bb, room, now } = A, on = cue(A, s);
  for (let n = 1, b = s.beat(0); n < s.dur * 200; n++) { const t = n / 200, b1 = s.beat(t); if (floor(b1 + .62) > floor(b + .62)) on(t, () => play.beat(t < 1.6 ? 1.15 : t > s.cut ? .8 * (1 - smooth(16.6, 17.8, t) * .5) : t > s.ign ? .45 : .42)); b = b1; }
  const beep = (f, v, d) => { const g = G(0), t = now(); g.connect(room()); tone('sine', g, t, t + d + .05).frequency.value = f; tone('sine', G(.25, g), t, t + d + .05).frequency.value = f * 2; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .04); };
  // relays: a dry click for every system that wakes
  const relay = v => { const g = G(0), g2 = G(0); shot(nb, F('bandpass', 2300, 3, g), .05); env(g, [[0, .9 * v], [.03, .0001]]); shot(bb, F('lowpass', 260, 1, g2), .12); env(g2, [[0, 1.6 * v], [.09, .0001]]); g.connect(room()); };
  on(1.95, () => relay(.5)); on(2.35, () => { relay(.9); play.power(); }); s.systems.forEach(t => on(t, () => { relay(.45); beep(880, .035, .04); }));
  s.count.forEach((t, i) => on(t, () => beep(i === 3 ? 1320 : 660, .16, i === 3 ? .42 : .13))); on(s.cut, () => { relay(1.6); play.down(); });
  // orbit: a chord so soft that it is felt more than heard
  on(15.2, () => { for (const [f, v] of [[110, .05], [164.8, .035], [220, .028], [277.2, .020]]) { const t = now(), g = G(0); g.connect(room()); tone('sine', g, t, t + 3.3).frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + 1.4); g.gain.linearRampToValueAtTime(.0001, t + 3.1); } });
}
function space1(A, s) {
  const { play, G, F, shot, env, nb, bb, pan, tone, room, now } = A, on = cue(A, s);
  // big lamps, three rings for every number
  s.count.slice(0, 3).forEach((t, i) => { for (let k = 0; k < 3; k++) on(t + k * .11, () => { const p = pan(0, .4, -2 - (i * 3 + k) * 1.1), g = G(0, p), g2 = G(0, p), a = now(); p.connect(room()); shot(bb, F('lowpass', 420, 1.4, g), .4); env(g, [[0, 9], [.22, .0001]]); const o = tone('sawtooth', F('bandpass', 1200, 5, g2), a, a + .5); o.frequency.value = 100; env(g2, [[0, .9], [.4, .0001]]); }); });
  // the doors: heavy metal, far above
  on(s.door, () => { const p = pan(0, 1, -5), g = G(0, p), a = now(); p.connect(room()); const o = tone('sawtooth', F('bandpass', 240, 3, g), a, a + 1.9); o.frequency.setValueAtTime(38, a); o.frequency.linearRampToValueAtTime(47, a + 1.5); shot(bb, F('bandpass', 170, 1.5, g), 1.9, .7); env(g, [[0, .0001], [.12, 4], [1.5, 3], [1.75, .0001]]); });
  on(s.ign, () => { const g = G(0), t = now(); shot(bb, F('lowpass', 900, .6, g), 1.2, 1.4); env(g, [[0, .0001], [.05, 4.5], [1.1, .0001]]); const g2 = G(0), o = tone('sine', g2, t, t + 1); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(24, t + .6); env(g2, [[0, 1.3], [.9, .0001]]); });
  for (const r of s.rings) on(r.t - .10, () => { const p = pan(0, .8, -3), g = G(0, p), f = F('bandpass', 700, 1.1, g), a = now(); shot(nb, f, .3); f.frequency.setValueAtTime(1500, a); f.frequency.exponentialRampToValueAtTime(260, a + .26); env(g, [[0, .0001], [.10, .9], [.26, .0001]]); if (p.positionZ) p.positionZ.linearRampToValueAtTime(5, a + .28); });
  for (let t = s.go; t < 12.6; t += .35 + random() * .7) on(t, () => play.creak(.5)); for (const p of s.passes) on(p.t - clamp(16 / p.v, .32, 1.1), () => play.whoosh(p.x, p.y, p.s, p.v));
}
export const score1 = s => mixdown(s, [beds1, body1, space1], { end: s.dur - .5, air: f => { f.setTargetAtTime(700, s.cut, .02); f.setTargetAtTime(9000, s.cut + .9, .5); } });

/* ---------- soundtrack of scene 2: the rings, the drive that winds up, the tunnel, and then nothing at all ---------- */
function beds2(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A;
  const hum = G(0); osc('sine', 50, hum); osc('triangle', 100, G(.18, hum), 4); const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);
  const deep = G(0), dl = F('lowpass', 420, .5, deep); for (const [f, v, d] of [[41.2, .8, 0], [61.7, .5, 5], [82.4, .35, -6], [123.5, .16, 4], [164.8, .10, -5]]) osc(f < 60 ? 'sine' : 'triangle', f, G(v, dl), d);      // the giant planet: a chord that is felt more than heard
  const sub = G(0), s1 = osc('sine', 30, sub), s2 = osc('sine', 45, G(.55, sub)); const roar = G(0), rf = F('lowpass', 200, .6, roar); loop(bb, rf, 1.1); const roar2 = G(0), r2 = F('bandpass', 600, .6, roar2); loop(bb, r2, 2);
  const ice = G(0), ic = F('bandpass', 1900, 1.4, ice); loop(nb, ic, .6);                                                                                      // grains of the rings on the hull
  const rise = G(0), rl = F('lowpass', 900, 1.2, rise), ro = [0, 7, 12].map((n, i) => ({ k: pow(2, n / 12), o: osc('sawtooth', 40, G([1, .6, .4][i], rl), i * 5 - 5) }));      // the warp drive winds up
  const tun = G(0), tf = F('bandpass', 500, .7, tun), to = [110, 164.8, 220, 277.2, 329.6, 440].map((f, i) => { const g = G(0, tf); osc('sawtooth', f, g, i * 4 - 9); osc('sawtooth', f, g, 8 - i * 3); return g; });      // the tunnel sings
  const shim = G(0), sf = F('bandpass', 4200, 1.1, shim); loop(nb, sf, 1.2); const suck = G(0), uf = F('bandpass', 400, 1.6, suck); loop(nb, uf, .9);
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const on = t < s.stop - .02 ? 1 : 0, wake = smooth(.3, 1.6, t), ch = smooth(s.charge, s.jump, t), run = ch * ch, w = smooth(s.jump - .03, s.jump + .12, t) * on, c = smooth(s.close, s.stop, t), late = smooth(s.back, s.back + 1.4, t) * (1 - smooth(s.dur - 1.3, s.dur - .6, t));
    set(hum.gain, .085 * wake * on * (1 - ch * .7), .1); set(air.gain, .006 * wake * on, .15); set(deep.gain, (.30 * wake * (1 - .6 * ch) * (1 - w)) * on + .13 * late, on ? .15 : late > 0 ? .3 : .01);
    set(sub.gain, (.55 * run + .50 * w + .25 * c * w) * on, .05); set(s1.frequency, 30 + 16 * run - 8 * w + 18 * c, .1); set(s2.frequency, 45 + 26 * run - 12 * w + 30 * c, .1);
    set(roar.gain, (1.1 * run + .85 * w) * on, .05); set(rf.frequency, 150 + 700 * run - 330 * w, .1); set(roar2.gain, (.65 * run * (1 - w) + .30 * w) * on, .05); set(r2.frequency, 420 + 900 * run + 260 * sin(t * 2.1) * w, .1);
    const g0 = smooth(s.charge + .5, 5.2, t) * (1 - smooth(s.jump - .7, s.jump - .2, t)); set(ice.gain, .34 * g0 * (random() < .5 ? 1.5 : .3), .012); set(ic.frequency, 1500 + 1700 * ch, .08);
    const p = 38 * pow(2, 3.1 * pow(clamp((t - s.charge) / (s.jump - s.charge)), 1.5)); set(rise.gain, .075 * smooth(s.charge, s.jump, t) * (1 - w), .05); for (const q of ro) set(q.o.frequency, p * q.k, .04); set(rl.frequency, 260 + p * 4, .05);
    set(tun.gain, .20 * w * (1 - .5 * c), .10); set(tf.frequency, 420 + 260 * sin(t * 1.3) + 1500 * c, .1); to.forEach((g, i) => set(g.gain, .5 + .5 * sin(t * (.7 + i * .23) + i * 2.1), .1)); set(shim.gain, (.045 * w + .10 * c * w) * (.6 + .4 * sin(t * 11)), .04); set(sf.frequency, 3600 + 1500 * sin(t * .9) + 2500 * c, .1);
    set(suck.gain, .55 * c * c * on, .04); set(uf.frequency, 300 * pow(2, 4.6 * c), .04);
  }
}
function body2(A, s) {
  const { play, G, F, tone, env, shot, nb, bb, room, now } = A, on = cue(A, s);
  for (let n = 1, b = s.beat(0); n < s.dur * 200; n++) { const t = n / 200, b1 = s.beat(t); if (floor(b1 + .62) > floor(b + .62) && !(t > s.stop && t < s.back - .1)) on(t, () => play.beat(t > s.stop ? .95 : t < s.charge ? .55 : t < s.jump ? .55 : .35)); b = b1; }
  const relay = v => { const g = G(0), g2 = G(0); shot(nb, F('bandpass', 2300, 3, g), .05); env(g, [[0, .9 * v], [.03, .0001]]); shot(bb, F('lowpass', 260, 1, g2), .12); env(g2, [[0, 1.6 * v], [.09, .0001]]); g.connect(room()); };
  on(1.0, () => relay(.5)); on(s.charge, () => { relay(1); play.power(); });
  for (let t = s.charge + .5, k = 0; t < s.jump - .08; k++) { const x = (t - s.charge) / (s.jump - s.charge); on(t, () => play.tick(.5 + 1.1 * x, k % 2 === 0)); t += .42 * (1 - x) + .055; }      // the drive counts, faster and faster
  // the jump: a blow that falls into the deep
  on(s.jump - .01, () => { const t = now(), g = G(0), o = tone('sine', g, t, t + 1.8); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(23, t + .9); env(g, [[0, 1.7], [.35, 1.0], [1.7, .0001]]); const g2 = G(0); shot(bb, F('lowpass', 1500, .6, g2), 1.2, 1.6); env(g2, [[0, 5], [.12, 2.2], [1.1, .0001]]); const g3 = G(0); shot(nb, F('highpass', 1800, .5, g3), .4); env(g3, [[0, .5], [.3, .0001]]); g3.connect(room()); });
}
function space2(A, s) {
  const { play, G, F, shot, env, nb, bb, pan, tone, now } = A, on = cue(A, s);
  // the other ship leaves: a thin rip, far away, and then its thunder
  on(s.esc - .10, () => { const p = pan(-1.6, .5, -5), g = G(0, p), f = F('bandpass', 700, 1.5, g), t = now(); shot(nb, f, .5); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5200, t + .14); f.frequency.exponentialRampToValueAtTime(900, t + .45); env(g, [[0, .0001], [.12, 3.2], [.42, .0001]]); if (p.positionX) p.positionX.linearRampToValueAtTime(0, t + .2); });
  on(s.esc + .10, () => { const p = pan(-.3, .2, -4), g = G(0, p), t = now(), o = tone('sine', g, t, t + 1); o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(30, t + .5); env(g, [[0, 2.6], [.9, .0001]]); });
  for (const p of s.passes) if (p.t < s.jump) on(p.t - clamp(16 / p.v, .32, 1.1), () => play.whoosh(p.x, p.y, p.s, p.v)); for (const b of s.big) on(b.t - .32, () => play.whoosh(b.x * .7, b.y * .5, .75, 60)); for (let t = s.charge + 1; t < s.stop - .5; t += .4 + random() * .8) on(t, () => play.creak(.45));
}
export const score2 = s => mixdown(s, [beds2, body2, space2], { end: s.dur - .4, mute: [s.stop - .004, s.back - .05], air: f => f.setValueAtTime(900, s.stop + .2) });      // the stop: not quiet, but no sound at all

/* ---------- soundtrack of scene 3: the giant breathes, falls in, and there is no sound at all. The light comes first; the blow follows when the shock wave
   reaches the ship. Then every constellation that falls into place adds a note, until the whole chord hangs in the air and fades ---------- */
const SCALE = [0, 7, 12, 16, 19, 21, 24, 28, 31, 33, 36, 40], note = k => 110 * pow(2, SCALE[k % SCALE.length] / 12);
function beds3(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A;
  const hum = G(0); osc('sine', 50, hum); osc('triangle', 100, G(.18, hum), 4); const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);
  const deep = G(0), dl = F('lowpass', 260, .7, deep); for (const [f, v, d] of [[36.7, .9, 0], [55, .6, 6], [73.4, .4, -5], [77.8, .22, 4], [110, .16, -7]]) osc(f < 60 ? 'sine' : 'sawtooth', f, G(v, dl), d);      // the giant: dark, with a half-tone that rubs
  const boil = G(0), bf = F('lowpass', 150, .8, boil); loop(bb, bf, .7); const rise = G(0), rl = F('lowpass', 700, 1.4, rise), ro = [0, 6, 12].map((n, i) => ({ k: pow(2, n / 12), o: osc('sawtooth', 60, G([1, .55, .4][i], rl), i * 6 - 6) }));
  const suck = G(0), uf = F('bandpass', 300, 1.5, suck); loop(nb, uf, .9);
  const sub = G(0), s1 = osc('sine', 33, sub), s2 = osc('sine', 49.5, G(.5, sub)); const roar = G(0), rf = F('lowpass', 900, .6, roar); loop(bb, rf, 1.2); const gas = G(0), gf = F('bandpass', 700, .8, gas); loop(nb, gf, .5); loop(bb, gf, 2.2);
  const pad = G(0), pl = F('lowpass', 1500, .5, pad), pv = s.snaps.map((q, i) => { const g = G(0, pl), f = note(i); osc('triangle', f, g, i * 3 - 9); osc('sine', f * 2, G(.25, g), 5 - i * 2); return g; }), N = s.snaps.length;
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const wake = smooth(.3, 1.6, t), ten = pow(clamp((t - s.pull) / (s.fall - s.pull)), 1.4), dead = t > s.core - .10 ? 0 : 1, c = clamp((t - s.fall) / (s.core - s.fall)), hit = t >= s.hit ? 1 : 0, d = t - s.hit, fly = hit * (1 - smooth(s.halt - .1, s.halt + .8, t));
    set(hum.gain, .080 * wake * (hit ? .5 + .5 * smooth(1, 2, d) : dead) * (t > s.halt ? .5 : 1), .06); set(air.gain, .006 * wake * (hit || dead), .1);
    const pulse = .5 + .5 * s.swell(t); set(deep.gain, .30 * wake * dead * (.55 + .30 * pulse + .5 * ten) * (1 - c), .04); set(dl.frequency, 180 + 160 * pulse + 700 * ten, .06); set(boil.gain, dead * wake * (.16 + .20 * pulse + .85 * ten) * (1 - c), .04); set(bf.frequency, 120 + 60 * pulse + 420 * ten, .06);
    const p = 58 * pow(2, 2.3 * ten + 1.6 * c); set(rise.gain, .060 * smooth(s.pull, s.fall, t) * dead, .04); for (const q of ro) set(q.o.frequency, p * q.k, .03); set(rl.frequency, 260 + p * 4, .05); set(suck.gain, .75 * c * dead, .02); set(uf.frequency, 300 * pow(2, 4.4 * c), .02);
    set(sub.gain, hit * (.85 * exp(-d * .9) + .20 * fly), hit && d < .1 ? .008 : .08); set(s1.frequency, 33 + 9 * exp(-d * 1.4) * hit, .1); set(s2.frequency, 49.5 + 12 * exp(-d * 1.4) * hit, .1); set(roar.gain, hit * (2.6 * exp(-d * 1.5) + .34 * fly), hit && d < .1 ? .008 : .06); set(rf.frequency, 170 + 2600 * exp(-d * 2.2) * hit + 90 * sin(t * 1.7), .06);
    set(gas.gain, fly * (.16 + .13 * sin(t * 2.7) + .10 * sin(t * 4.9 + 1)), .08); set(gf.frequency, 620 + 330 * sin(t * 1.9) + 200 * sin(t * 3.7), .08);
    const late = 1 - smooth(s.ready - .2, s.ready + 2.4, t); set(pad.gain, .062 * (1 - .35 * smooth(s.halt, s.ready, t)) * late, .12); set(pl.frequency, 900 + 1300 * smooth(s.halt - 1, s.ready - .3, t) * late, .15); pv.forEach((g, i) => { const q = s.snaps[i].t; set(g.gain, t < q ? 0 : (.35 + .65 * exp(-(t - q) * 1.3) + .4 * smooth(s.halt, s.ready - .2, t)) / Math.sqrt(1 + N * .22), .03); });
  }
}
const bell = (A, to, f, v, d) => { const { G, tone, env, now } = A, t = now(); for (const [k, a, q] of [[1, 1, 1], [2.76, .34, .55], [5.4, .13, .28], [.5, .35, 1.1]]) { const g = G(0, to); tone('sine', g, t, t + d * q + .05).frequency.value = f * k; env(g, [[0, .0001], [.005, v * a], [d * q, .0001]]); } };
function body3(A, s) {
  const { play, G, F, tone, env, shot, nb, bb, room, now } = A, on = cue(A, s);
  for (let n = 1, b = s.beat(0); n < s.dur * 200; n++) { const t = n / 200, b1 = s.beat(t); if (floor(b1 + .62) > floor(b + .62)) on(t, () => play.beat(t < s.pull ? .55 : t < s.hit ? .75 : t < s.halt ? .40 : .36)); b = b1; }
  const relay = v => { const g = G(0), g2 = G(0); shot(nb, F('bandpass', 2300, 3, g), .05); env(g, [[0, .9 * v], [.03, .0001]]); shot(bb, F('lowpass', 260, 1, g2), .12); env(g2, [[0, 1.6 * v], [.09, .0001]]); g.connect(room()); };
  on(.9, () => relay(.5)); for (let t = s.pull + .5; t < s.fall - .1; t += .46) on(t, () => play.alarm(.7)); for (let t = s.nova % 1; t < s.fall; t += 1) if (t > .9) on(t, () => play.tick(.8, true));
  // the blow
  on(s.hit, () => { const t = now(), g = G(0), o = tone('sine', g, t, t + 2.6); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(21, t + 1.1); env(g, [[0, 1.9], [.5, 1.2], [2.5, .0001]]); const g2 = G(0); shot(bb, F('lowpass', 2600, .6, g2), 2.2, 1.7); env(g2, [[0, 7], [.10, 3.4], [2.1, .0001]]); const g3 = G(0); shot(nb, F('highpass', 1400, .5, g3), .7); env(g3, [[0, .8], [.6, .0001]]); g3.connect(room()); play.down(); }); on(s.hit + .36, () => { relay(1.1); play.power(); });
}
function space3(A, s) {
  const { play, G, F, shot, env, nb, bb, pan, tone, now } = A, on = cue(A, s);
  // the other ship leaves
  on(s.esc - .10, () => { const p = pan(-1.2, .4, -5), g = G(0, p), f = F('bandpass', 700, 1.5, g), t = now(); shot(nb, f, .5); f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5200, t + .14); f.frequency.exponentialRampToValueAtTime(900, t + .45); env(g, [[0, .0001], [.12, 2.6], [.42, .0001]]); if (p.positionX) p.positionX.linearRampToValueAtTime(-3, t + .2); });
  // each star clicks into its place, each constellation strikes its note and then goes by
  for (const f of s.falls) on(f.t, () => { const p = pan(f.x * 1.6, .6, -2.2), g = G(0, p), q = F('bandpass', 3600 + 700 * f.k + random() * 900, 14, g); shot(nb, q, .10); env(g, [[0, 2.2 + .8 * f.k], [.07, .0001]]); });
  s.snaps.forEach((q, i) => { on(q.t, () => { const p = pan(q.x * 1.8, .7, -2.4); p.connect(A.room()); bell(A, p, note(i) * 4, .26, 1.7); const g = G(0, p), t = now(), o = tone('sine', g, t, t + .4); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); env(g, [[0, .9], [.35, .0001]]); }); on(q.tp - .40, () => play.whoosh(q.x * 1.6, .7, .7, 40)); });
  for (const p of s.passes) if (p.t > s.hit) on(p.t - clamp(16 / p.v, .32, 1.1), () => play.whoosh(p.x, p.y, p.s, p.v)); for (let t = s.hit + .3; t < s.halt - .4; t += .5 + random() * .9) on(t, () => play.creak(t < s.hit + 1.5 ? .7 : .35));
  // all of them come together: a breath that swells and stops
  on(s.halt + .1, () => { for (const x of [-2.2, 2.2]) { const p = pan(x, .3, 1.5), g = G(0, p), f = F('bandpass', 900, .7, g), t = now(); shot(nb, f, 1.5, .6); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3800, t + 1.25); env(g, [[0, .0001], [1.15, .55], [1.4, .0001]]); if (p.positionZ) p.positionZ.linearRampToValueAtTime(-3, t + 1.2); } });
}
export async function score3(s) {
  const [b, p] = await Promise.all([mixdown(s, [beds3, body3, space3], { end: s.dur - .5, mute: [s.core - .02, s.hit - .012], air: () => {} }), (async () => { const A = studio(1.5, RATE); A.to(.002); bell(A, A.room(), 880, .22, 1.2); bell(A, A.G(.5), 880, .22, 1.2); return A.done(); })()]); b.ping = p; return b;      // ping: the note of a star under the pointer
}

/* ---------- soundtrack of scene 4: three planets in the dark, wind and warm strings over the sea, a jump, rain, thunder and an alarm in the canyon,
   then the light above the clouds; at the top the engines stop, and for a second there is no sound at all ---------- */
function beds4(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A, chord = (to, L) => { for (const [f, v, d] of L) osc(f < 90 ? 'sine' : 'sawtooth', f, G(v, to), d); };
  const hum = G(0); osc('sine', 50, hum); osc('triangle', 100, G(.18, hum), 4); const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);
  const deep = G(0); chord(F('lowpass', 300, .6, deep), [[55, .8, 0], [82.4, .5, 5], [110, .22, -6], [164.8, .10, 4]]);
  const sub = G(0), s1 = osc('sine', 34, sub), s2 = osc('sine', 51, G(.5, sub)); const roar = G(0), rf = F('lowpass', 240, .6, roar); loop(bb, rf, 1.2);
  const wind = G(0), wf = F('bandpass', 700, .7, wind); loop(nb, wf, .5); loop(bb, wf, 2.1); const sea = G(0), sf = F('lowpass', 900, .4, sea); loop(nb, sf, .35); const rain = G(0); loop(nb, F('highpass', 3100, .5, rain), 1.15); loop(nb, F('bandpass', 1500, 1.1, G(.5, rain)), .8);
  // three chords, one for each world: warm, dark, wide open
  const w1 = G(0), l1 = F('lowpass', 700, .6, w1); chord(l1, [[110, .5, -7], [110, .5, 7], [164.8, .36, 5], [220, .30, -5], [277.2, .26, 6], [329.6, .20, -8], [440, .10, 9]]);
  const w2 = G(0), l2 = F('lowpass', 300, 1.1, w2); chord(l2, [[36.7, .9, 0], [73.4, .5, 6], [73.4, .5, -6], [110, .30, 5], [116.5, .20, -4], [174.6, .16, 7]]);
  const w3 = G(0), l3 = F('lowpass', 900, .5, w3); chord(l3, [[73.4, .7, 0], [146.8, .42, 7], [146.8, .42, -7], [220, .32, 6], [293.7, .30, -6], [370, .26, 7], [440, .20, -9], [587.3, .12, 8]]);
  const rise = G(0), rl = F('lowpass', 900, 1.2, rise), ro = [0, 7, 12].map((n, i) => ({ k: pow(2, n / 12), o: osc('sawtooth', 50, G([1, .6, .4][i], rl), i * 5 - 5) })); const tun = G(0), tf = F('bandpass', 700, .7, tun); for (const [i, f] of [110, 164.8, 220, 329.6, 440].entries()) { osc('sawtooth', f, tf, i * 4 - 9); osc('sawtooth', f * 1.004, tf, 8 - i * 3); }
  const on = (a, b, f, g, t) => smooth(a, b, t) * (1 - smooth(f, g, t));
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const wake = smooth(.2, 1.4, t), v = clamp(s.speed(t) / 260), dive = smooth(s.dive, s.in1 - .1, t) * (1 - smooth(s.in1, s.in1 + 1.6, t)), a = on(s.in1 - .1, s.in1 + .5, s.jump, s.in2, t), b = on(s.in2 - .05, s.in2 + .4, s.in3 - .15, s.in3 + .4, t), c = on(s.in3 - .1, s.in3 + .4, s.climb + .7, s.top - .1, t), jump = on(s.jump - .1, s.in2 - .1, s.in2 + .05, s.in2 + .8, t), up = on(s.climb - .1, s.climb + .6, s.top - .45, s.top - .1, t), quiet = t > s.top ? 1 : 0, late = smooth(s.top + 1, s.ready + .2, t) * (1 - smooth(s.dur - 1.3, s.dur - .6, t));
    set(hum.gain, .080 * wake * (quiet ? .45 : 1), .1); set(air.gain, .006 * wake, .15); set(deep.gain, .26 * wake * (1 - smooth(s.dive, s.in1, t)) + .13 * late, .2);
    set(sub.gain, .52 * dive + .10 * a + .36 * b * (.5 + .5 * smooth(s.in2 + 1, s.pull, t)) + .55 * jump + .62 * up, .06); set(s1.frequency, 34 + 14 * dive + 10 * up - 5 * b, .1); set(s2.frequency, 51 + 21 * dive + 15 * up - 7 * b, .1);
    set(roar.gain, .95 * dive + (a + b + c) * (.10 + .26 * v) + .95 * jump + .95 * up * (1 - smooth(s.climb + .8, s.top - .2, t) * .7), .06); set(rf.frequency, 170 + 620 * dive + 260 * v + 800 * jump + 700 * up, .08);
    const gust = .75 + .25 * sin(t * 1.7) + .18 * sin(t * 4.3 + 1); set(wind.gain, gust * (.10 * dive + a * (.05 + .10 * v) + b * (.09 + .15 * v) + c * (.05 + .07 * v)), .08); set(wf.frequency, 480 + 900 * v + 220 * sin(t * 1.1) - 180 * b, .1); set(sea.gain, a * (.07 + .05 * sin(t * 2.3)) * smooth(s.in1 + .5, s.in1 + 1.5, t), .12); set(sf.frequency, 700 + 380 * sin(t * 2.3 + .6), .12); set(rain.gain, b * (.030 + .022 * random()) * smooth(s.in2 + .1, s.in2 + .8, t), .03);
    set(w1.gain, .115 * a * smooth(s.in1 + .2, s.in1 + 1.6, t), .2); set(l1.frequency, 420 + 900 * smooth(s.in1 + .4, s.in1 + 3.4, t) + 90 * sin(t * .9), .2); const ten = smooth(s.in2 + 1.5, s.pull, t); set(w2.gain, .20 * b * (.65 + .35 * sin(t * PI * 2 * 2.2)) * (1 + .5 * ten), .04); set(l2.frequency, 210 + 640 * ten * ten + 90 * sin(t * PI * 2 * 2.2), .05); set(w3.gain, .13 * c, .18); set(l3.frequency, 500 + 2300 * smooth(s.in3, s.in3 + 1.5, t), .2);
    const x = t < s.in2 ? smooth(s.jump - .7, s.in2, t) : t < s.in3 ? smooth(s.warn, s.in3, t) : smooth(s.climb, s.top - .4, t), p = 46 * pow(2, 3 * pow(x, 1.5)), ro_ = t < s.in2 + .05 ? smooth(s.jump - .7, s.jump, t) : t < s.in3 ? smooth(s.warn, s.pull, t) * .8 : smooth(s.climb, s.climb + .5, t) * (1 - smooth(s.top - .5, s.top - .2, t)); set(rise.gain, .062 * ro_ * (t > s.in3 && t < s.climb ? 0 : 1), .05); for (const q of ro) set(q.o.frequency, p * q.k, .04); set(rl.frequency, 260 + p * 4, .05); set(tun.gain, .030 * jump, .05); set(tf.frequency, 500 + 500 * sin(t * 5), .06);
  }
}
function body4(A, s) {
  const { play, G, F, tone, env, shot, nb, bb, room, now } = A, on = cue(A, s);
  for (let n = 1, b = s.beat(0); n < s.dur * 200; n++) { const t = n / 200, b1 = s.beat(t); if (floor(b1 + .62) > floor(b + .62)) on(t, () => play.beat(t < s.dive ? .55 : t < s.in2 ? .34 : t < s.in3 ? .55 : t < s.top ? .30 : .42)); b = b1; }
  const relay = v => { const g = G(0), g2 = G(0); shot(nb, F('bandpass', 2300, 3, g), .05); env(g, [[0, .9 * v], [.03, .0001]]); shot(bb, F('lowpass', 260, 1, g2), .12); env(g2, [[0, 1.6 * v], [.09, .0001]]); g.connect(room()); };
  const thump = (f, v, d) => { const t = now(), g = G(0), o = tone('sine', g, t, t + d + .1); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(24, t + d * .6); env(g, [[0, v], [d * .3, v * .6], [d, .0001]]); const g2 = G(0); shot(bb, F('lowpass', 1500, .6, g2), d, 1.6); env(g2, [[0, v * 2.8], [.12, v * 1.3], [d * .9, .0001]]); };
  on(.8, () => relay(.5)); on(s.dive - .05, () => { relay(1); play.power(); }); on(s.in1 - .02, () => thump(90, .8, 1.2)); on(s.jump, () => relay(1)); on(s.in2 - .02, () => thump(120, 1.5, 1.4)); on(s.in3 + .02, () => thump(70, .7, 1.6));
  // every feature that is written on the glass: a small tick
  for (const m of s.marks) on(m, () => { play.tick(.9, true); const g = G(0, room()), t = now(); tone('triangle', g, t, t + .3).frequency.value = m < s.in2 ? 880 : m < s.in3 ? 587.3 : 1174.7; env(g, [[0, .0001], [.006, .16], [.26, .0001]]); });
  for (let t = s.warn; t < s.in3 - .15; t += t < s.pull ? .46 : .32) on(t, () => play.alarm(t < s.pull ? .9 : 1.25)); on(s.climb - .05, () => { relay(1.1); play.power(); }); on(s.top - .42, () => play.down());
}
function space4(A, s) {
  const { play, G, F, shot, env, nb, bb, pan, tone, now, room } = A, on = cue(A, s);
  // the map pins pop up one after the other
  for (let i = 0; i < 9; i++) on(s.pins + i * .55, () => { const p = pan([1.2, -1.4, 1.8, -.8, .6, -2, 2, -1, .2][i], .5, -2.6); p.connect(room()); bell(A, p, note(i % 7) * 4, .16, .9); });
  // lightning: a crack, then thunder that rolls away between the walls
  s.bolts.forEach((b, i) => { on(b + .05, () => { const p = pan([-1.6, 1.6, .3][i], 1.6, -3), g = G(0, p), g2 = G(0, p); shot(nb, F('highpass', 1300, .5, g), .30); env(g, [[0, 3.4], [.05, 1.0], [.26, .0001]]); shot(nb, F('bandpass', 700, .8, g2), .5); env(g2, [[0, 3], [.42, .0001]]); p.connect(room()); }); on(b + .16, () => { const p = pan([-2, 2, 0][i], 1.2, -2), g = G(0, p), f = F('lowpass', 420, .7, g), t = now(); shot(bb, f, 2.4, 1.1); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(90, t + 2.2); env(g, [[0, .6], [.10, 6.5], [.32, 2.6], [.50, 4.6], [.95, 1.6], [1.2, 2.1], [2.3, .0001]]); if (p.positionZ) p.positionZ.linearRampToValueAtTime(4, t + 2); const g3 = G(0), o = tone('sine', g3, t, t + 1.4); o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.1); env(g3, [[0, .0001], [.08, 1.1], [1.3, .0001]]); }); });
  for (const p of s.passes) on(p.t - clamp(16 / p.v, .32, 1.1), () => play.whoosh(p.x, p.y, p.s, p.v)); for (const q of s.gates) on(q.t - .34, () => play.whoosh(q.x * 1.5, q.y, q.s, 50)); for (let t = s.in2 + .4; t < s.in3 - .3; t += .5 + random() * .9) on(t, () => play.creak(.45)); for (let t = s.climb + .1; t < s.top - .5; t += .3 + random() * .4) on(t, () => play.creak(.5));
  // the jump rips past
  on(s.jump + .05, () => { for (const x of [-2, 2]) { const p = pan(x, .2, -4), g = G(0, p), f = F('bandpass', 600, 1.1, g), t = now(); shot(nb, f, 1.0); f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(5600, t + .40); f.frequency.exponentialRampToValueAtTime(420, t + .92); env(g, [[0, .0001], [.40, 2.4], [.92, .0001]]); if (p.positionZ) p.positionZ.linearRampToValueAtTime(5, t + .8); } });
  // silence; then one note for every world that comes into view
  for (let i = 0; i < 3; i++) on(s.top + 1.05 + i * .28, () => { const p = pan((i - 1) * 2.2, .3, -2.4); p.connect(room()); bell(A, p, [440, 587.3, 880][i], .24, 2.0); });
}
export async function score4(s) {
  const [b, p] = await Promise.all([mixdown(s, [beds4, body4, space4], { end: s.dur - .5, mute: [s.top - .03, s.top + .92], air: f => { f.setTargetAtTime(1500, s.in3 - .5, .12); f.setTargetAtTime(15500, s.in3 + .05, .25); f.setTargetAtTime(2400, s.climb + .6, .3); f.setTargetAtTime(9000, s.top + .5, .1); } }), (async () => { const A = studio(1.5, RATE); A.to(.002); bell(A, A.room(), 660, .22, 1.2); bell(A, A.G(.5), 660, .22, 1.2); return A.done(); })()]); b.ping = p; return b;
}

/* ---------- soundtrack of scene 5: a test run that ticks along, a chord that gets stuck, the break. Then all is heard backwards: the heart, the notes, the breath of a cymbal,
   while six small feet run over the glass. A click, a zip, nothing at all; and a wave that puts everything in tune again ---------- */
function beds5(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A, chord = (to, L) => { for (const [f, v, d] of L) osc(f < 90 ? 'sine' : 'sawtooth', f, G(v, to), d); };
  const hum = G(0); osc('sine', 50, hum); osc('triangle', 100, G(.18, hum), 4); const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);
  const sub = G(0), s1 = osc('sine', 34, sub), s2 = osc('sine', 51, G(.5, sub)); const roar = G(0), rf = F('lowpass', 240, .6, roar); loop(bb, rf, 1.2); const wind = G(0), wf = F('bandpass', 700, .7, wind); loop(nb, wf, .5);
  // three chords: everything is fine, something is wrong, everything is fine and wide open
  const w1 = G(0), l1 = F('lowpass', 600, .6, w1); chord(l1, [[73.4, .7, 0], [110, .46, -6], [146.8, .36, 6], [220, .30, -5], [277.2, .20, 6], [329.6, .15, -8]]);
  const w2 = G(0), l2 = F('lowpass', 300, 1.1, w2); chord(l2, [[36.7, .9, 0], [55, .5, 4], [58.3, .42, -5], [110, .24, 6], [116.5, .22, -6], [155.6, .15, 5]]);
  const w3 = G(0), l3 = F('lowpass', 900, .5, w3); chord(l3, [[73.4, .7, 0], [146.8, .42, 7], [146.8, .42, -7], [220, .32, 6], [293.7, .30, -6], [370, .26, 7], [440, .20, -9], [587.3, .12, 8]]);
  const on = (a, b, f, g, t) => smooth(a, b, t) * (1 - smooth(f, g, t));
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const wake = smooth(.2, 1.3, t), hang = t >= s.stop - .02 && t < s.brk - .02 ? 0 : 1, wild = on(s.brk - .02, s.brk + .03, s.leap, s.land + 1.2, t), hunt = on(s.brk + .8, s.land + .6, s.fix - .02, s.fix + .10, t), ten = smooth(9.2, s.fix, t), wave = on(s.wave - .05, s.wave + .03, s.wave + .5, s.wave + 2.4, t), late = on(s.wave, s.wave + .5, s.end - .3, s.end + .5, t), pulse = .5 + .5 * sin(t * 2 * PI * .9);
    set(hum.gain, .080 * wake * hang * (1 - .5 * hunt), hang ? .1 : .008); set(air.gain, .006 * wake * hang, .05); set(w1.gain, .125 * on(.3, 1.5, s.stop - .03, s.stop - .02, t), hang ? .15 : .006); set(l1.frequency, 420 + 420 * smooth(.6, s.stop, t), .2);
    set(sub.gain, .50 * wild * exp(-max(t - s.brk, 0) * .55) + hunt * (.13 + .15 * pulse + .16 * ten) + .75 * wave, .05); set(s1.frequency, 34 - 5 * hunt + 10 * wave, .1); set(s2.frequency, 51 - 7 * hunt + 15 * wave, .1);
    set(roar.gain, 1.5 * wild * exp(-max(t - s.brk, 0) * 1.1) + .10 * hunt + 1.0 * wave, .05); set(rf.frequency, 200 + 1100 * wild * exp(-max(t - s.brk, 0) * 1.6) + 900 * wave, .06); set(wind.gain, .10 * wild + .030 * hunt * (1 + .4 * sin(t * 1.9)) + .10 * wave, .08); set(wf.frequency, 600 + 700 * wild * sin(t * 2.7) * sin(t * 1.1) + 900 * wave, .08);
    set(w2.gain, .20 * hunt * (.45 + .55 * pulse) * (1 + .5 * ten), .05); set(l2.frequency, 220 + 160 * pulse + 520 * ten * ten, .06); set(w3.gain, .155 * late * (1 - .40 * smooth(s.pass + 1.4, s.end, t)), .12); set(l3.frequency, 500 + 2700 * on(s.wave, s.wave + .8, s.pass + .6, s.end, t), .15);
  }
}
function body5(A, s) {
  const { c, play, G, F, tone, env, shot, nb, bb, room, now } = A, on = cue(A, s), relay = v => { const g = G(0), g2 = G(0); shot(nb, F('bandpass', 2300, 3, g), .05); env(g, [[0, .9 * v], [.03, .0001]]); shot(bb, F('lowpass', 260, 1, g2), .12); env(g2, [[0, 1.6 * v], [.09, .0001]]); g.connect(room()); };
  const thump = (f, v, d) => { const t = now(), g = G(0), o = tone('sine', g, t, t + d + .1); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(24, t + d * .6); env(g, [[0, v], [d * .3, v * .6], [d, .0001]]); const g2 = G(0); shot(bb, F('lowpass', 1500, .6, g2), d, 1.6); env(g2, [[0, v * 2.8], [.12, v * 1.3], [d * .9, .0001]]); };
  // noise made of steps, as if there were too few numbers left to describe a sound
  const len = RATE * 4, sb = c.createBuffer(1, len, RATE), d = sb.getChannelData(0); for (let i = 0; i < len;) { const v = random() * 2 - 1, n = 5 + floor(random() * random() * 180); for (let k = 0; k < n && i < len; k++) d[i++] = v; }
  // backwards: it swells and stops short
  const swell = (to, f0, f1, len_, v) => { const t = now(), g = G(0, to), o = tone('triangle', g, t, t + len_ + .03); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len_); env(g, [[0, .0001], [len_, v], [len_ + .012, .0001]]); };
  const back = t => t > s.brk + .3 && t < s.fix; for (let n = 1, b = s.beat(0); n < s.dur * 200; n++) { const t = n / 200, b1 = s.beat(t); if (floor(b1 + .62) > floor(b + .62) && !(t > s.stop && t < s.brk) && !(t > s.fix && t < s.wave)) on(t, () => { if (back(t)) for (const [q, f, a] of [[0, 54, .45], [.17, 66, .75]]) { A.to(t + q); swell(undefined, 30, f, .16, a * .8); } else play.beat(t < s.stop ? .5 : .36); }); b = b1; }
  // the test run: a click for the squares, a note for every feature that passes
  for (let i = 0; i < 60; i += 2) { const t = .8 + i / 60 * 2.6; if (t < s.stop - .03) on(t, () => { const g = G(0); shot(nb, F('highpass', 4300, .7, g), .02); env(g, [[0, .13], [.012, .0001]]); }); } on(.8, () => relay(.5));
  s.ticks.forEach((m, i) => on(m, () => { play.tick(.9, true); const g = G(0, room()), t = now(); tone('triangle', g, t, t + .4).frequency.value = [587.3, 740, 880, 1108.7][i % 4]; env(g, [[0, .0001], [.006, .17], [.34, .0001]]); }));
  // it hangs: the same thirteenth of a second again and again
  for (let k = 0; k < 4; k++) on(s.stop + k / 13, () => { const g = G(0), f = F('lowpass', 1500, .7, g), t = now(); for (const [q, v] of [[146.8, .5], [220, .4], [277.2, .35], [329.6, .3]]) tone('sawtooth', G(v, f), t, t + .062).frequency.value = q; shot(sb, G(.10, f), .06, .8); g.gain.setValueAtTime(.17, t); g.gain.setValueAtTime(.17, t + .050); g.gain.linearRampToValueAtTime(0, t + .056); });
  for (const [t, a, len_] of s.jerks) on(t, () => { const g = G(0), f = F('bandpass', 700 + random() * 1700, .5, g); shot(sb, f, len_ + .12, .45 + random() * .6); env(g, [[0, .75 * a], [len_ * .5, .4 * a], [len_ + .1, .0001]]); });
  // it breaks: a blow, then the sound of a wrong answer
  on(s.brk, () => { thump(150, 1.9, 1.7); play.down(); }); on(s.torn[1], () => thump(96, .7, 1.0)); on(s.torn[2], () => thump(74, .55, 1.1));
  for (const [q, l] of [[.12, .20], [.40, .55]]) on(s.brk + q, () => { const g = G(0), f = F('lowpass', 1300, 1, g), t = now(); for (const x of [110, 116.5, 155.6]) tone('square', G(.34, f), t, t + l + .02).frequency.value = x; g.connect(room()); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.30, t + .008); g.gain.setValueAtTime(.30, t + l); g.gain.linearRampToValueAtTime(0, t + l + .015); });
  for (let t = s.brk + 1.1; t < s.leap - .25; t += .46) on(t, () => play.alarm(.85)); for (let t = s.land + 1.3; t < s.fix - .25; t += 1 / .9) on(t, () => play.alarm(.34));
  [1108.7, 880, 740, 587.3].forEach((f, i) => on(s.brk + .95 + i * .36, () => swell(room(), f * .995, f, .32, .20)));
  for (const [t, l, v] of [[s.brk + 1.62, .6, .22], [s.leap, .8, .26], [9.15, .9, .13], [10.6, 1.0, .15], [s.fix - .06, 1.2, .18]]) on(t - l, () => { const g = G(0), f = F('highpass', 2600, .5, g), t = now(); shot(nb, f, l + .03); f.frequency.setValueAtTime(5200, t); f.frequency.exponentialRampToValueAtTime(1900, t + l); env(g, [[0, .0001], [l, v], [l + .012, .0001]]); });
  on(s.land, () => thump(112, 1.6, .9));
  // caught: two clear clicks, then it is pulled together to one point
  on(s.fix, () => { relay(1.2); for (const [q, f] of [[0, 1174.7], [.07, 1760]]) { const t = now() + q, g = G(0, room()); tone('square', F('lowpass', 3200, .7, g), t, t + .06).frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .004); g.gain.setValueAtTime(.12, t + .040); g.gain.linearRampToValueAtTime(0, t + .055); } });
  on(s.fix + .06, () => { const l = s.pop - s.fix - .06, t = now(), g = G(0), f = F('bandpass', 400, 1.4, g), o = tone('sawtooth', f, t, t + l + .02), g2 = G(0), f2 = F('bandpass', 600, .8, g2); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(3200, t + l); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5200, t + l); env(g, [[0, .02], [l * .97, .55], [l + .005, .0001]]); shot(nb, f2, l + .02); f2.frequency.setValueAtTime(500, t); f2.frequency.exponentialRampToValueAtTime(8000, t + l); env(g2, [[0, .01], [l * .97, .7], [l + .005, .0001]]); });
  on(s.pop, () => { const t = now(), g = G(0); tone('sine', g, t, t + .05).frequency.value = 2637; env(g, [[0, .5], [.035, .0001]]); });
  // the wave
  on(s.wave, () => { const t = now(), g = G(0), o = tone('sine', g, t, t + 3.2); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(29, t + 1.5); env(g, [[0, 1.7], [.5, 1.1], [3.0, .0001]]); thump(130, 1.2, 1.5); });
  [293.7, 440, 587.3, 740, 880, 1174.7, 1480].forEach((f, i) => on(s.wave + .10 + i * .082, () => bell(A, room(), f, .13 + .016 * i, 1.5)));
  on(s.pass, () => { relay(.7); bell(A, room(), 880, .40, 1.8); bell(A, G(.45), 880, .40, 1.8); }); on(s.pass + .13, () => { bell(A, room(), 1174.7, .46, 2.6); bell(A, G(.5), 1174.7, .46, 2.6); });
}
function space5(A, s) {
  const { c, play, G, F, shot, env, nb, bb, pan, tone, now, room } = A, on = cue(A, s);
  // six feet: on the planet far away, then on the glass right in front of the face
  let p = null, due = 0; for (let n = 1; n < s.fix * 200; n++) { const t = n / 200, q = s.bug(t); if (!q.go || (t > s.leap - .05 && t < s.land)) { p = null; continue; } if (t < due) continue; due = t + (q.far ? .046 : .034) * (.7 + random() * .6); on(t, () => { if (!p) { p = pan(q.x * 1.6, .35, q.far ? -3.2 : -1.1); p.connect(room()); } const g = G(0, p); shot(nb, F('bandpass', (q.far ? 3200 : 2500) + random() * 2600, 9, g), .03); env(g, [[0, (q.far ? 1.5 : 3.4) * (.5 + random() * .5)], [.016, .0001]]); }); }
  // it chirps while it sits and looks
  for (const t of [6.72, 8.42, 8.60, 9.36, 10.16, 11.05]) on(t, () => { const P = pan(s.bug(t).x * 1.6, .35, -1.1); P.connect(room()); for (let i = 0; i < 4; i++) { const a = now() + i * .034, g = G(0, P), o = tone('triangle', g, a, a + .03); o.frequency.setValueAtTime(2500 + i * 170, a); o.frequency.exponentialRampToValueAtTime(3500 + i * 120, a + .022); g.gain.setValueAtTime(.0001, a); g.gain.linearRampToValueAtTime(.16, a + .006); g.gain.linearRampToValueAtTime(.0001, a + .026); } });
  // the leap: wings that buzz louder and higher as they come, and fold away on the glass
  on(s.leap - .08, () => { const P = pan(-.5, .3, -7), t = now(), l = s.land - s.leap + .08, v = G(0, P), am = c.createGain(), g = G(.5, v), f = F('bandpass', 700, .8, g); am.gain.value = .5; am.connect(g.gain); tone('square', am, t, t + l + .6).frequency.value = 43; for (const x of [1, 1.043]) { const o = tone('sawtooth', f, t, t + l + .6); o.frequency.setValueAtTime(150 * x, t); o.frequency.exponentialRampToValueAtTime(236 * x, t + l); o.frequency.exponentialRampToValueAtTime(128 * x, t + l + .45); } f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(1500, t + l); env(v, [[0, .02], [l * .6, .5], [l, 3.0], [l + .16, 1.3], [l + .5, .0001]]); if (P.positionX) { P.positionX.linearRampToValueAtTime(.4, t + l); P.positionY.linearRampToValueAtTime(.4, t + l); P.positionZ.linearRampToValueAtTime(-1.1, t + l); } });
  for (const h of s.hits) on(h.t, () => play.crack(h.x, .3, 1.35)); on(s.land + .12, () => play.creak(.9)); for (const x of [-.4, .4]) on(s.brk + .02, () => play.crack(x, .2, .8)); for (let t = s.brk + .4; t < s.leap; t += .4 + random() * .6) on(t, () => play.creak(.7)); for (let t = s.land + 1.4; t < s.fix - .4; t += 1.3 + random()) on(t, () => play.creak(.35));
  for (const q of s.passes) { const v = abs(q.v), d = clamp(16 / v, .32, 1.1), t = q.t - d; if (!(q.t > s.fix - .2 && t < s.wave)) on(t, () => play.whoosh(q.x, q.y, q.s, v)); }
  // the wave goes past on both sides, the pieces fall into their places, and every planet that is whole gives its note
  on(s.wave + .02, () => { for (const x of [-1, 1]) { const P = pan(x * .3, .2, -2), g = G(0, P), f = F('bandpass', 400, .8, g), t = now(); shot(nb, f, 2.2); f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(5200, t + .55); f.frequency.exponentialRampToValueAtTime(500, t + 2.1); env(g, [[0, .0001], [.05, 1.6], [.55, 2.6], [2.1, .0001]]); if (P.positionX) { P.positionX.linearRampToValueAtTime(x * 4, t + .8); P.positionZ.linearRampToValueAtTime(5, t + 1.6); } } });
  const five = []; for (let i = 0; i < 46; i++) { const u = random(), t = s.wave + .75 + u * u * 1.9; on(t, () => { const k = i % 5, P = five[k] || (five[k] = (() => { const q = pan([-1.8, -.7, .2, 1.1, 2][k], .4, -1.8); q.connect(room()); return q; })()), g = G(0, P); shot(nb, F('bandpass', 2300 + random() * 4200, 26, g), .09); env(g, [[0, 3.2 * (.4 + .6 * random()) * (1 - .6 * u)], [.03 + random() * .05, .0001]]); }); }
  s.homes.forEach((t, i) => on(t, () => { const P = pan([-.4, 1, 2][i], .4, -2.2); P.connect(room()); bell(A, P, [440, 587.3, 740][i], .26, 1.8); }));
}
export async function score5(s) {
  const [b, p] = await Promise.all([mixdown(s, [beds5, body5, space5], { end: s.dur - .4, mute: [s.pop + .05, s.wave - .042], air: f => { f.setTargetAtTime(1300, s.stop, .012); f.setValueAtTime(15500, s.brk - .004); f.setTargetAtTime(8500, s.land + .8, .4); f.setValueAtTime(15500, s.fix - .01); } }), (async () => { const A = studio(1.2, RATE); A.to(.002); bell(A, A.room(), 1174.7, .16, .5); bell(A, A.G(.6), 1174.7, .16, .4); return A.done(); })()]); b.ping = p; return b;
}

/* ---------- soundtrack of scene 7: a quiet hum by the hole, the seat slides out of the ship, a climb that never seems to end, a hard stop, one heartbeat, and a warm chord ---------- */
function beds7(A, s) {
  const { G, F, loop, osc, set, bb, nb } = A, chord = (to, L) => { for (const [f, v, d] of L) osc(f < 90 ? 'sine' : 'sawtooth', f, G(v, to), d); };
  const hum = G(0); osc('sine', 50, hum); osc('triangle', 100, G(.18, hum), 4); const air = G(0); loop(nb, F('highpass', 2600, .4, air), .7);
  const sub = G(0), s1 = osc('sine', 31, sub), s2 = osc('sine', 46.5, G(.5, sub)); const roar = G(0), rf = F('lowpass', 240, .6, roar); loop(bb, rf, 1.2); const wind = G(0), wf = F('bandpass', 700, .7, wind); loop(nb, wf, .5);
  const w1 = G(0), l1 = F('lowpass', 420, .6, w1); chord(l1, [[55, .8, 0], [110, .42, 5], [164.8, .32, -6], [220, .24, 6], [246.9, .18, -5]]);                                          // floating by the hole
  const w2 = G(0), l2 = F('lowpass', 500, .8, w2), up = [73.4, 110, 146.8, 185, 220, 293.7].map((f, i) => ({ f, o: osc(f < 90 ? 'sine' : 'sawtooth', f, G(.5 - i * .06, l2), i % 2 ? 6 : -6) }));            // it climbs by steps
  const w3 = G(0), l3 = F('lowpass', 900, .5, w3); chord(l3, [[73.4, .8, 0], [110, .40, 5], [146.8, .42, 7], [146.8, .42, -7], [220, .32, 6], [293.7, .30, -6], [370, .28, 7], [440, .20, -9], [554.4, .12, 5], [587.3, .12, 8]]);
  const shep = G(0), sl = F('lowpass', 1700, .5, shep), sh = Array.from({ length: 7 }, () => { const g = G(0, sl); return { g, o: osc('sawtooth', 40, g, (random() - .5) * 12) }; });
  for (let n = 0, t = 0; t < s.dur; t = ++n / 20) {
    A.to(t); const z = s.out(t), gone = smooth(2.2, 5, z), run = smooth(4.9, s.stop - .1, t) * (t < s.stop ? 1 : 0), cut = t < s.stop - .02 ? 1 : 0, v = (s.zoom(t + .05) - s.zoom(t - .05)) * 10 * cut, k = run * run, late = smooth(s.name - .15, s.name + .9, t), tail = 1 - .72 * smooth(s.name + 1.6, s.dur - .3, t);
    set(hum.gain, .070 * smooth(1.3, 2.2, t) * (1 - gone) * cut, .1); set(air.gain, .006 * smooth(1.3, 2.2, t) * (1 - gone) * cut, .06); set(w1.gain, .115 * smooth(.3, 1.6, t) * (1 - smooth(5.0, 6.2, t)) * cut, .15); set(l1.frequency, 340 + 420 * gone * (1 - smooth(4.4, 5.4, t)), .2);
    set(sub.gain, (.20 * smooth(.2, 1.4, t) * (1 - .4 * gone) + .10 * min(v, 2.2) * smooth(4.9, 5.6, t) + .34 * k) * cut + .22 * late * tail, cut || late ? .08 : .006); set(s1.frequency, 31 + 12 * k + 5.7 * late, .1); set(s2.frequency, 46.5 + 17 * k + 8.5 * late, .1);
    set(roar.gain, (.35 * smooth(2.42, 2.6, t) * (1 - gone) + .28 * min(v, 2.4) * smooth(5, 5.6, t) + .55 * k) * cut, cut ? .07 : .006); set(rf.frequency, 200 + 260 * min(v, 2.4) + 1500 * k, .08); set(wind.gain, (.035 * min(v, 2.4) + .09 * k) * smooth(5, 5.6, t) * cut, cut ? .07 : .006); set(wf.frequency, 500 + 420 * v + 2200 * k, .1);
    const rise = floor(clamp((t - 5.2) / .88, 0, 6)); up.forEach((q, i) => set(q.o.frequency, q.f * pow(2, [0, 2, 3, 5, 7, 8, 10][rise] / 12), .03)); set(w2.gain, .125 * smooth(5.0, 6.0, t) * (.6 + .6 * run) * cut, cut ? .1 : .006); set(l2.frequency, 420 + 2900 * k, .1); set(shep.gain, .052 * run * cut, cut ? .15 : .006);
    if (t > 4.5 && cut) for (let i = 0; i < 7; i++) { const p = (i + (t - 4.5) * (.14 + .02 * t)) % 7, w = exp(-pow((p - 3.2) / 1.35, 2)); set(sh[i].o.frequency, 27.5 * pow(2, p), p < .08 ? .001 : .05); set(sh[i].g.gain, w < .004 ? 0 : w, .05); }
    set(w3.gain, .165 * late * tail, .12); set(l3.frequency, 420 + 2300 * smooth(s.name - .1, s.name + 1.0, t) * (1 - .6 * smooth(s.name + 1.2, s.dur - .4, t)), .15);
  }
}
function body7(A, s) {
  const { play, G, F, tone, env, shot, nb, bb, room, now } = A, on = cue(A, s), relay = v => { const g = G(0), g2 = G(0); shot(nb, F('bandpass', 2300, 3, g), .05); env(g, [[0, .9 * v], [.03, .0001]]); shot(bb, F('lowpass', 260, 1, g2), .12); env(g2, [[0, 1.6 * v], [.09, .0001]]); g.connect(room()); };
  const thump = (f, v, d) => { const t = now(), g = G(0), o = tone('sine', g, t, t + d + .1); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(24, t + d * .6); env(g, [[0, v], [d * .3, v * .6], [d, .0001]]); const g2 = G(0); shot(bb, F('lowpass', 1100, .6, g2), d, 1.4); env(g2, [[0, v * 2.4], [.12, v], [d * .9, .0001]]); };
  on(.75, () => play.beat(.55)); on(1.75, () => play.beat(.42)); on(1.15, () => relay(.45)); on(1.42, () => play.power()); on(1.7, () => relay(.3));
  // the lock of the seat opens, a motor pulls it back, and every ring of lamps goes by with a soft gust
  on(s.thud, () => { thump(96, 1.0, .9); relay(1.1); }); on(s.thud + .03, () => { const t = now(), g = G(0), f = F('bandpass', 420, 2.2, g), o = tone('sawtooth', f, t, t + 1.3); o.frequency.setValueAtTime(48, t); o.frequency.exponentialRampToValueAtTime(190, t + .85); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1500, t + .85); env(g, [[0, .02], [.15, .20], [.85, .30], [1.15, .0001]]); g.connect(room()); });
  s.lamps.forEach((t, i) => on(t - .05, () => { const g = G(0), f = F('bandpass', 900 + 260 * i, 1.1, g), a = now(); shot(nb, f, .24); env(g, [[0, .0001], [.05, .30 + .05 * i], [.20, .0001]]); const g2 = G(0, room()); tone('sine', g2, a, a + .3).frequency.value = 220 * pow(2, i / 6); env(g2, [[0, .0001], [.04, .10], [.26, .0001]]); }));
  on(s.lamps[s.lamps.length - 1] + .06, () => { const g = G(0); shot(bb, F('lowpass', 900, .6, g), 1.4, 1.3); env(g, [[0, 1.6], [.12, 1.0], [1.3, .0001]]); });
  // the scale jumps: a tick for every step, faster and faster
  let old = null; for (let t = 5.5; t < s.stop; t += .005) { const e = floor(s.zoom(t) * 5); if (old !== null && e > old) on(t, () => { const g = G(0), k = smooth(5.5, s.stop, t); shot(nb, F('bandpass', 2400 + 1700 * k, 7, g), .03); env(g, [[0, .42 + .35 * k], [.022, .0001]]); }); old = e; }
  // the worlds, the constellations, the galaxy
  [293.7, 440, 370].forEach((f, i) => on(5.95 + i * .17, () => bell(A, room(), f, .34, 1.6))); [587.3, 659.3, 740, 880, 987.8, 1174.7, 1318.5, 1480].forEach((f, i) => on(7.35 + i * .075, () => bell(A, room(), f, .15, .9)));
  for (const [t, l, v] of [[7.05, .5, .15], [8.35, .55, .20], [9.35, .6, .22], [s.stop, 1.6, .55]]) on(t - l, () => { const g = G(0), f = F('highpass', 2400, .5, g), a = now(); shot(nb, f, l + .02); f.frequency.setValueAtTime(5200, a); f.frequency.exponentialRampToValueAtTime(1700, a + l); env(g, [[0, .0001], [l, v], [l + .012, .0001]]); });
  on(8.42, () => { for (const [f, v] of [[293.7, .10], [440, .08], [587.3, .07], [880, .04]]) { const g = G(0, room()), a = now(); tone('triangle', g, a, a + 1.6).frequency.value = f; env(g, [[0, .0001], [.35, v], [1.5, .0001]]); } });
  // everything there was, in one beat
  on(s.beat1, () => play.beat(1.15));
  // the report: a note for every row, a click for every few dots
  for (let i = 0; i < 9; i++) on(s.pull + (s.lit - s.pull) * pow((i + 1) / 9 * .9, 1 / 1.7), () => { play.tick(.6, true); bell(A, room(), [293.7, 370, 440, 587.3, 740, 880, 1174.7, 1480, 1760][i], .20 + .012 * i, 1.3); });
  for (let i = 4; i < 270; i += 4) { const t = s.pull + (s.lit - s.pull) * pow(i / 300, 1 / 1.7); on(t, () => { const g = G(0); shot(nb, F('highpass', 4300, .7, g), .02); env(g, [[0, .10], [.012, .0001]]); }); }
  on(s.name - .02, () => { thump(82, .75, 1.5); for (const [f, v] of [[587.3, .30], [880, .24], [1174.7, .20]]) { bell(A, room(), f, v, 2.8); bell(A, G(.4), f, v, 2.4); } }); on(s.name + .55, () => bell(A, room(), 1480, .20, 2.6)); on(s.name + 1.0, () => bell(A, room(), 1760, .14, 2.2));
}
function space7(A, s) { const { play } = A, on = cue(A, s); for (const q of s.passes) { const d = clamp(16 / q.v, .32, 1.1); on(q.t - d * .55, () => play.whoosh(q.x, q.y, q.s, q.v)); } }
export const score7 = s => mixdown(s, [beds7, body7, space7], { end: s.dur - .15, mute: [s.stop, s.beat1 - .03], air: f => { f.setValueAtTime(15500, s.lamps[4]); f.setTargetAtTime(3800, s.lamps[4], .10); f.setTargetAtTime(12000, 5.0, .5); f.setValueAtTime(15500, s.stop + .1); } });

/* ---------- the player: one buffer, kept in step with the picture ---------- */
export function makePlayer(o) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; const c = new AC({ latencyHint: 'balanced' }), out = c.createGain(); out.gain.value = 0; out.connect(c.destination); if (c.suspend) c.suspend().catch(() => {});
  let buf = null, src = null, pos = 0, from = 0, rate = 1, live = false, fresh = false, muted = !!o.muted; const here = () => src ? pos + (c.currentTime - from) * rate : pos;
  const vol = () => { out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(live && !muted ? 1 : 0, c.currentTime, .025); }, kill = () => { if (src) { try { src.stop(c.currentTime + .08); } catch {} src = null; } };
  const play = t => { kill(); pos = max(t, 0); if (!buf || pos >= buf.duration - .05) return; const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(out); s.start(0, pos); from = c.currentTime; src = s; s.onended = () => { if (src === s) { pos = here(); src = null; } }; };
  return {
    ctx: c, get muted() { return muted; }, get ready() { return !!buf; }, here, load(b) { buf = b; }, wake() { if (c.resume) c.resume().catch(() => {}); }, mute(m) { muted = m; vol(); },
    start(t) { live = fresh = true; this.wake(); if (buf) play(t); vol(); }, pause() { live = false; pos = here(); kill(); vol(); },
    // every frame: t = time in the scene, k = how fast it runs now. Small drifts are pulled in by a hair of speed, jumps start the sound afresh
    sync(t, k) { if (!live || !buf || c.state !== 'running') return; const d = t - here(), far = abs(d) > (fresh ? .03 : .16); fresh = false; if (!src || far) { if (t < buf.duration - .1) play(t); return; } const r = k * (1 + clamp(d * 2.2, -.09, .09)); if (abs(r - rate) > .006) { pos = here(); from = c.currentTime; rate = r; src.playbackRate.setTargetAtTime(r, c.currentTime, .012); } },
    ping(k) { if (muted || !buf || !buf.ping || c.state !== 'running') return; const q = c.createBufferSource(), g = c.createGain(); q.buffer = buf.ping; q.playbackRate.value = pow(2, [0, 2, 4, 7, 9, 12][k % 6] / 12); g.gain.value = .5; q.connect(g); g.connect(c.destination); q.start(); },
    stop() { live = false; vol(); setTimeout(() => { kill(); c.close && c.close().catch(() => {}); }, 200); }
  };
}
