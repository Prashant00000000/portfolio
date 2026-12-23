// VIEW MY WORKFLOW: a self-driving ride through real space imagery.
// Earth (NASA maps), the Moon, Mars, the asteroid belt, Jupiter, Saturn's rings, a wormhole,
// a galaxy built from the Hubble M101 photo, Webb nebulae, and a ray-traced black hole that bends the real Milky Way.
// The page's own data (journey, skills, projects, contact) is shown on the way.
import * as T from './vendor/three.module.min.js';

const DATA = window.RIDE_DATA || {};
const CONFIG = DATA.CONFIG || { links: {} }, LK = CONFIG.links || {};
const PROJECTS = DATA.PROJECTS || {}, JOURNEY = DATA.JOURNEY || [], SKILLS = DATA.SKILLS || [], CERTS = DATA.CERTS || [];
const SP = new URL('./space/', import.meta.url).href;
const mob = matchMedia('(hover:none) and (pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 560;
const LOW = mob || (navigator.hardwareConcurrency || 8) <= 4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), s5 = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ============================== chapters, timeline ============================== */
const CH = [
  { id: 'liftoff', n: 'Lift-off', t: -4 },
  { id: 'journey', n: 'The Journey', t: 20 },
  { id: 'skills', n: 'The Arsenal', t: 78 },
  { id: 'recognition', n: 'The Giants', t: 124 },
  { id: 'wormhole', n: 'Wormhole', t: 170 },
  { id: 'projects', n: 'The Builds', t: 184 },
  { id: 'contact', n: 'Event Horizon', t: 250 }
];
const END = 284;
const LOC = [
  [-99, 'Low Earth orbit · night side', 'Earth maps: NASA via Solar System Scope'], [11, 'Sunrise over Earth', 'Earth maps: NASA via Solar System Scope'],
  [20, 'Leaving Earth for the Moon', 'Star map: NASA/Goddard SVS, ESA Gaia'], [25, 'Lunar flyby', 'Moon map: NASA LRO via Solar System Scope'],
  [37, 'Cruising to Mars', 'Star map: NASA/Goddard SVS, ESA Gaia'], [56, 'Mars flyby', 'Mars map: NASA via Solar System Scope'],
  [78, 'Main asteroid belt', 'Between Mars and Jupiter'], [124, 'Jupiter flyby', 'Jupiter map: NASA Cassini via Solar System Scope'],
  [146, 'Saturn · crossing the ring plane', 'Saturn maps: NASA Cassini via Solar System Scope'], [169, 'Wormhole ahead', 'Gravitational lensing, ray traced'],
  [177.5, 'Inside the wormhole', ''], [184, 'Spiral galaxy built from the Hubble M101 image', 'Image: NASA, ESA (Hubble)'],
  [206, 'Pillars of Creation', 'Image: NASA, ESA, CSA, STScI (Webb)'], [228, 'Cosmic Cliffs, Carina Nebula', 'Image: NASA, ESA, CSA, STScI (Webb)'],
  [250, 'Black hole · accretion disk', 'Light paths ray traced in real time, sky: NASA/Goddard SVS, ESA Gaia']
];

/* ============================== cards: built from the page's own data ============================== */
const EV = [];
function card(t0, t1, html, cls) { EV.push({ t0, t1, html, cls: cls || '', el: null }); }
function chips(list, d0) { return '<div class="rd-chips">' + list.map((x, i) => '<span class="rd-chip rd-k" data-d="' + (d0 + i * .1).toFixed(2) + '">' + esc(x) + '</span>').join('') + '</div>'; }
function buildCards() {
  EV.length = 0;
  card(1, 10.4, '<small>Identity confirmed</small><h3 class="rd-h rd-big">Prashant<br>Upadhyay</h3><div class="rd-role rd-k" data-d=".5">Full-Stack Developer · Backend &amp; APIs</div><p class="rd-k" data-d=".8">B.Tech CSE at Galgotias University (2024 – 2028) · Noida, India</p><div class="rd-tag rd-k" data-d="1.1">&#9679; Open to SDE roles &amp; internships</div>');
  card(11.2, 19.6, '<small>Mission</small><h3 class="rd-h">Build it correct first,<br>then make it fast.</h3><p class="rd-k" data-d=".5">Full-Stack Developer who builds reliable backends: booking logic that never double-books, payments that reconcile, and real-time features that stay stable.</p>');
  const nJ = JOURNEY.length || 1, jStep = 56 / nJ;
  JOURNEY.forEach((j, i) => {
    const tl = '<div class="rd-tl">' + JOURNEY.map((_, k) => '<i class="' + (k < i ? 'd' : k === i ? 'c' : '') + '"></i>').join('') + '</div>';
    card(21 + i * jStep, 21 + (i + 1) * jStep - .7, '<small>The journey · ' + (i + 1) + '/' + nJ + '</small><div class="rd-yr">' + esc(j.y) + '</div><div class="rd-m rd-k" data-d=".2">' + esc(j.m) + '</div><h3 class="rd-h">' + esc(j.t) + '</h3><div class="rd-s rd-k" data-d=".45">' + esc(j.s) + '</div><p class="rd-k" data-d=".7">' + esc(j.d) + '</p>' + tl);
  });
  const nS = SKILLS.length || 1, sStep = 43 / nS;
  SKILLS.forEach((s, i) => card(79.5 + i * sStep, 79.5 + (i + 1) * sStep - .6, '<small>The arsenal · ' + (i + 1) + '/' + nS + '</small><h3 class="rd-h">' + esc(s.t) + '</h3>' + chips(s.i, .35)));
  const REC = [
    ['Recognition', 'Recommended for NDA', 'Cleared the Service Selection Board (SSB) assessment.'],
    ['Recognition', 'Google Gemini Student Ambassador', 'Selected by Google.'],
    ['Problem solving', '600+ DSA problems', 'On LeetCode and GeeksforGeeks, with a 71% acceptance rate, in C++ and Java.']
  ];
  CERTS.forEach(c => REC.push(['Certificate', c.t, c.m, c.v]));
  REC.push(['Courses', 'Always learning', 'C/C++ and Java programming (GUVI), Mastering MySQL (HCL GUVI), Red Hat System Administration I.']);
  const rStep = 38.5 / (REC.length + 1);
  REC.forEach((r, i) => card(125 + i * rStep, 125 + (i + 1) * rStep - .6, '<small>The giants · ' + esc(r[0]) + '</small><h3 class="rd-h">' + esc(r[1]) + '</h3><p class="rd-k" data-d=".4">' + esc(r[2]) + '</p>' + (r[3] ? '<div class="rd-links rd-k" data-d=".7"><a href="' + esc(r[3]) + '" target="_blank" rel="noopener">Verify on Credly &#8599;</a></div>' : '')));
  const mi = REC.length;
  card(125 + mi * rStep, 169.4, '<small>By the numbers</small><div class="rd-stats rd-k" data-d=".2"><div><b>600+</b><span>DSA problems</span></div><div><b>8.2</b><span>CGPA</span></div><div><b>3</b><span>End-to-end projects</span></div><div><b>71%</b><span>Acceptance rate</span></div></div>');
  card(171, 177.2, '<small>Transit</small><h3 class="rd-h">Leaving the<br>solar system</h3><p class="rd-k" data-d=".4">Next: the projects I built, end to end.</p>');
  const keys = Object.keys(PROJECTS), pStep = 64 / Math.max(1, keys.length);
  keys.forEach((k, i) => {
    const P = PROJECTS[k], period = (P.meta || []).find(m => /20\d\d/.test(m)) || '';
    const stack = [...new Set((P.stack || []).flatMap(s => s[1]))].slice(0, 12);
    const feats = (P.feats || []).slice(0, 4).map((f, j) => '<li class="rd-k" data-d="' + (.5 + j * .15).toFixed(2) + '"><b>' + esc(f[0]) + ':</b> ' + esc(f[1]) + '</li>').join('');
    const stats = (P.stats || []).slice(0, 4).map(s => '<div><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>').join('');
    const links = (P.links || []).map(([label, key, solid]) => LK[key] ? '<a class="' + (solid ? 'pri' : '') + '" href="' + esc(LK[key]) + '" target="_blank" rel="noopener">' + esc(label) + '</a>' : '').join('');
    card(186 + i * pStep, 186 + (i + 1) * pStep - 2.2, '<small>The builds · ' + esc(P.n) + '/0' + keys.length + '</small><h3 class="rd-h rd-big">' + esc(P.name) + '</h3><div class="rd-s rd-k" data-d=".3">' + esc(P.sub) + (period ? ' · ' + esc(period) : '') + '</div><ul class="rd-feats">' + feats + '</ul>' + chips(stack, 1.1) + '<div class="rd-stats rd-k" data-d="1.9">' + stats + '</div><div class="rd-links rd-k" data-d="2.2">' + links + '<button type="button" data-pm="' + esc(k) + '">Full case study</button></div>', 'rd-wide');
  });
  card(252, 259.4, '<small>Final approach</small><h3 class="rd-h">Correct by design.<br>Reliable in production.</h3><p class="rd-k" data-d=".5">That is how I build. Thank you for riding along.</p>');
  const C = [['mailto:uprashant704@gmail.com', 'Email: uprashant704@gmail.com', 'pri'], ['https://wa.me/918923282551', 'WhatsApp'], [LK.resume, 'Resume'], [LK.linkedin, 'LinkedIn'], [LK.github, 'GitHub'], [LK.leetcode, 'LeetCode'], [LK.codolio, 'Codolio'], [LK.stayoraLive, 'Stayora live']];
  card(260, Infinity, '<small>End of the ride · Contact</small><h3 class="rd-h rd-big">Let\'s build<br>something real</h3><p class="rd-k" data-d=".4">Open to SDE roles and internships. Phone and WhatsApp: +91 89232 82551.</p><div class="rd-links rd-k" data-d=".7">' + C.filter(c => c[0]).map(c => '<a class="' + (c[2] || '') + '" href="' + esc(c[0]) + '" target="_blank" rel="noopener">' + esc(c[1]) + '</a>').join('') + '</div><div class="rd-end rd-k" data-d="1.1"><button type="button" data-act="again">Ride again &#8634;</button><button type="button" data-act="exit">Back to home</button></div>', 'rd-wide');
}

/* ============================== styles + overlay ============================== */
const CSS = `
html.ride-on,html.ride-on body{overflow:hidden!important}
#ride{position:fixed;inset:0;z-index:4000;background:#000;color:#ecebe8;font-family:var(--body,system-ui);overflow:hidden;display:none;--bar:max(44px,6.2vh);-webkit-tap-highlight-color:transparent}
#ride.on{display:block}
#ride.intro .rd-top,#ride.intro .rd-bot{opacity:0;pointer-events:none}
#ride canvas.rd-gl{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
:where(#ride) :where(button){font:inherit;cursor:pointer}
.rd-fb{position:absolute;inset:0;display:none;overflow:hidden;background:#000}
.rd-fb img{position:absolute;left:-8%;top:-8%;width:116%;height:116%;object-fit:cover;opacity:0}
.rd-top,.rd-bot{position:absolute;left:0;right:0;height:var(--bar);display:flex;align-items:center;gap:16px;padding:0 22px;z-index:3}
.rd-top{top:0;justify-content:space-between}.rd-bot{bottom:0}
.rd-ch{font-family:var(--mono);font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#bdb6ab;display:flex;gap:12px;align-items:center;white-space:nowrap}
.rd-ch b{color:var(--a,#ff9a5c)}
.rd-loc{font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#a39d94;display:flex;align-items:center;gap:9px;flex:1;justify-content:center;min-width:0;white-space:nowrap;overflow:hidden}
.rd-loc i{width:6px;height:6px;border-radius:50%;background:#7ee2a8;box-shadow:0 0 10px #7ee2a8;flex:none}
.rd-loc span{overflow:hidden;text-overflow:ellipsis}.rd-loc em{font-style:normal;color:#66615b;overflow:hidden;text-overflow:ellipsis;letter-spacing:.06em;text-transform:none}
.rd-ctl{display:flex;gap:8px}
.rd-ctl button{font-family:var(--mono);font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#d8d2c8;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.4);border-radius:9px;padding:8px 11px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.rd-ctl button:hover{border-color:var(--a);color:var(--a2,#ffbf85)}
.rd-ctl button.on{border-color:#7ee2a8;color:#7ee2a8}
.rd-ctl button:disabled{opacity:.5;cursor:progress}
.rd-bar{flex:1;display:flex;gap:6px;height:100%}
.rd-seg{position:relative;height:100%;border:0;background:none;padding:0;min-width:0}
.rd-seg i{position:absolute;left:0;right:0;bottom:calc(50% - 9px);height:3px;background:rgba(255,255,255,.15);border-radius:2px;overflow:hidden}
.rd-seg i b{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--a,#ff9a5c)}
.rd-seg span{position:absolute;left:0;top:calc(50% - 12px);font-family:var(--mono);font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:#77726b;white-space:nowrap;overflow:hidden;max-width:100%;text-overflow:ellipsis}
.rd-seg.cur span{color:#f1e9dc}.rd-seg:hover span{color:var(--a2,#ffbf85)}
.rd-keys{font-family:var(--mono);font-size:9.5px;letter-spacing:.12em;color:#69645e;white-space:nowrap;text-transform:uppercase}
.rd-cards{position:absolute;inset:0;z-index:2;pointer-events:none}
.rd-card{position:absolute;top:50%;left:max(4.2vw,26px);width:min(470px,36vw);padding:26px 28px 24px;border-radius:16px;background:linear-gradient(140deg,rgba(9,9,12,.84),rgba(9,9,12,.58));-webkit-backdrop-filter:blur(10px) saturate(1.2);backdrop-filter:blur(10px) saturate(1.2);border:1px solid rgba(255,255,255,.09);box-shadow:0 30px 80px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);pointer-events:auto;transform:translateY(calc(-50% + var(--y,0px)));opacity:0;will-change:opacity,transform;max-height:calc(100vh - var(--bar) * 2 - 30px);overflow:auto;scrollbar-width:none}
.rd-card.rd-wide{width:min(540px,40vw)}
.rd-card::before{content:'';position:absolute;left:0;top:24px;bottom:24px;width:2px;background:linear-gradient(var(--a,#ff9a5c),transparent);border-radius:2px}
.rd-card small{display:block;font-family:var(--mono);font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--a,#ff9a5c);margin-bottom:12px}
.rd-h{font-family:var(--disp);font-weight:900;text-transform:uppercase;font-size:clamp(28px,2.9vw,46px);line-height:.95;letter-spacing:.01em;color:#fff;margin:0}
.rd-big{font-size:clamp(40px,4.6vw,76px);line-height:.88}
.rd-card p{margin:12px 0 0;font-size:15px;line-height:1.55;color:#d2ccc3}
.rd-role{margin-top:14px;font-family:var(--mono);font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#f3e7d6}
.rd-tag{margin-top:14px;font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7ee2a8}
.rd-yr{font-family:var(--disp);font-weight:900;font-size:clamp(56px,6vw,96px);line-height:.85;color:transparent;-webkit-text-stroke:1.5px var(--a,#ff9a5c)}
.rd-m{font-family:var(--mono);font-size:11px;letter-spacing:.2em;color:#a19b92;margin:10px 0 10px;text-transform:uppercase}
.rd-s{margin-top:9px;font-size:14px;color:#f0cfac}
.rd-chips{display:flex;flex-wrap:wrap;gap:7px;margin-top:16px}
.rd-chip{font-family:var(--mono);font-size:11.5px;letter-spacing:.03em;padding:7px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#efe9df}
.rd-feats{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:7px}
.rd-feats li{font-size:13.5px;line-height:1.45;color:#cdc7be;padding-left:16px;position:relative}
.rd-feats li::before{content:'';position:absolute;left:0;top:.65em;width:8px;height:1px;background:var(--a,#ff9a5c)}
.rd-feats b{color:#fff;font-weight:600}
.rd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.09)}
.rd-stats b{display:block;font-family:var(--disp);font-size:21px;letter-spacing:.01em;color:#fff;line-height:1;font-weight:800}
.rd-stats span{display:block;margin-top:6px;font-size:10.5px;color:#9a948c;line-height:1.3}
.rd-links,.rd-end{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.rd-links a,.rd-links button,.rd-end button{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:10px 13px;border-radius:9px;border:1px solid rgba(255,255,255,.22);color:#fff;background:rgba(0,0,0,.35);text-decoration:none;line-height:1.2}
.rd-links a:hover,.rd-links button:hover,.rd-end button:hover{border-color:var(--a,#ff9a5c);color:var(--a2,#ffbf85)}
.rd-links a.pri,.rd-end button:first-child{background:var(--a,#ff9a5c);border-color:var(--a,#ff9a5c);color:#160a00;font-weight:700}
.rd-tl{display:flex;gap:6px;margin-top:18px}.rd-tl i{height:3px;flex:1;background:rgba(255,255,255,.15);border-radius:2px}.rd-tl i.d{background:var(--a,#ff9a5c)}.rd-tl i.c{background:#fff;box-shadow:0 0 8px #fff}
.rd-hold{position:absolute;left:50%;top:calc(var(--bar) + 12px);transform:translateX(-50%);z-index:3;font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#d9d2c6;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.14);border-radius:99px;padding:6px 13px;opacity:0;pointer-events:none;white-space:nowrap}
.rd-count{position:absolute;inset:0;display:grid;place-items:center;z-index:4;pointer-events:none;font-family:var(--disp);font-weight:900;font-size:clamp(110px,18vw,260px);color:#fff;opacity:0;text-shadow:0 0 60px rgba(255,140,60,.55)}
.rd-intro{position:absolute;inset:0;z-index:6;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 55%,rgba(0,0,0,.35),rgba(0,0,0,.86));padding:20px;overflow:auto}
.rd-in{max-width:640px;text-align:center}
.rd-in small{font-family:var(--mono);font-size:11px;letter-spacing:.3em;color:var(--a,#ff9a5c);text-transform:uppercase}
.rd-in h2{font-family:var(--disp);font-weight:900;text-transform:uppercase;font-size:clamp(48px,7.4vw,112px);line-height:.86;margin:14px 0 0;color:#fff;letter-spacing:.01em}
.rd-in p{color:#cbc5bc;font-size:15.5px;line-height:1.6;margin:18px auto 0;max-width:560px}
.rd-belt{display:block;margin:24px auto 0;width:min(380px,84vw);height:auto;overflow:visible}
.rd-go{margin-top:18px;position:relative;overflow:hidden;font-family:var(--mono)!important;font-size:13px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;padding:17px 30px;border-radius:12px;background:var(--a,#ff9a5c);color:#160a00;border:0;min-width:min(320px,84vw);box-shadow:0 10px 40px rgba(255,154,92,.35)}
.rd-go:disabled{background:#24211e;color:#d5cec3;cursor:progress;box-shadow:none}
.rd-go i{position:absolute;left:0;bottom:0;height:3px;width:0;background:var(--a,#ff9a5c)}
.rd-in .rd-cred{font-size:11px;color:#77716a;margin-top:20px;line-height:1.5}
.rd-x2{position:absolute;top:16px;right:16px;font-family:var(--mono);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#d8d2c8;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.4);border-radius:9px;padding:9px 12px}
.rd-tip{position:absolute;right:22px;top:calc(var(--bar) + 12px);z-index:3;max-width:280px;font-size:12px;line-height:1.45;color:#cfc8bd;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;display:none}
@media(max-width:860px){.rd-keys,.rd-loc{display:none}.rd-seg span{display:none}.rd-ctl .hl{display:none}.rd-top,.rd-bot{padding:0 12px}}
@media(max-width:760px){
 .rd-card,.rd-card.rd-wide{left:10px;right:10px;width:auto;top:auto;bottom:calc(var(--bar) + 8px);transform:translateY(var(--y,0px));padding:18px 18px 16px;max-height:54vh}
 .rd-h{font-size:28px}.rd-big{font-size:42px}.rd-card p{font-size:13.5px}.rd-yr{font-size:58px}
 .rd-stats{grid-template-columns:repeat(2,1fr)}.rd-feats li{font-size:12.5px}
 .rd-ch{font-size:10px;gap:8px;letter-spacing:.14em}
}`;

const BELT = `<svg class="rd-belt" viewBox="0 0 380 90" aria-hidden="true">
  <defs><linearGradient id="rdW" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3632"/><stop offset=".5" stop-color="#25221f"/><stop offset="1" stop-color="#151311"/></linearGradient>
  <linearGradient id="rdM" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f2f0ec"/><stop offset=".45" stop-color="#a9a49c"/><stop offset="1" stop-color="#5e5a54"/></linearGradient></defs>
  <g class="rd-bl"><rect x="0" y="33" width="150" height="24" rx="3" fill="url(#rdW)"/><path d="M0 37h150M0 53h150" stroke="#4a4540" stroke-dasharray="3 4"/>
   <path d="M148 30h34a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6h-34z" fill="url(#rdM)"/><rect x="186" y="38" width="30" height="14" rx="2" fill="url(#rdM)"/><rect x="194" y="42" width="14" height="6" rx="1" fill="#2b2824"/></g>
  <g><path d="M226 24h80a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8h-80z" fill="url(#rdM)"/><rect x="226" y="36" width="12" height="18" fill="#191715"/><rect x="250" y="34" width="50" height="22" rx="4" fill="#c2421f"/><text x="275" y="49" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700" fill="#fff" letter-spacing="1.5">PRESS</text>
   <rect x="314" y="33" width="66" height="24" rx="3" fill="url(#rdW)"/><path d="M314 37h66M314 53h66" stroke="#4a4540" stroke-dasharray="3 4"/></g>
  <text class="rd-ok" x="190" y="86" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10" letter-spacing="3" fill="#7ee2a8" opacity="0">SEATBELT FASTENED</text>
</svg>`;

let ui = null;
function buildUI() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'ride'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'View My Workflow: a guided ride through space');
  el.innerHTML = `<canvas class="rd-gl" aria-hidden="true"></canvas><div class="rd-fb" aria-hidden="true"></div>
  <div class="rd-cards" aria-live="polite"></div>
  <div class="rd-top"><div class="rd-ch"><b>01/07</b><span>Lift-off</span></div><div class="rd-loc"><i></i><span></span><em></em></div>
   <div class="rd-ctl"><button type="button" class="rd-snd on" aria-pressed="true" title="Sound (M)">&#9835;<span class="hl"> Sound</span></button><button type="button" class="rd-4d" title="4D: the view follows your head through the webcam">4D<span class="hl"> head</span></button><button type="button" class="rd-pp" title="Pause (Space)">&#10073;&#10073;<span class="hl"> Pause</span></button><button type="button" class="rd-x" title="Exit (Esc)">&#10005;<span class="hl"> Exit</span></button></div></div>
  <div class="rd-bot"><div class="rd-bar"></div><div class="rd-keys">Space pause · &larr; &rarr; chapters · Esc exit</div></div>
  <div class="rd-hold">Paused while you read · move away to continue</div><div class="rd-tip"></div><div class="rd-count"></div>
  <div class="rd-intro"><div class="rd-in"><small>Now boarding · View my workflow</small><h2>Fasten your<br>seatbelt</h2>
   <p>A self-driving ride from Earth past the Moon and Mars, through the asteroid belt and Saturn's rings, into a wormhole, across galaxies and down to a black hole. My journey, skills and projects come up on the way. About five minutes, sound on.</p>
   ${BELT}<button type="button" class="rd-go" disabled><span>Loading the universe 0%</span><i></i></button>
   <p class="rd-cred">Real imagery: star map NASA/Goddard SVS and ESA Gaia · Hubble: NASA, ESA · Webb: NASA, ESA, CSA, STScI · planet maps: Solar System Scope (CC BY 4.0), from NASA mission data</p></div>
   <button type="button" class="rd-x2" aria-label="Close">&#10005; Close</button></div>`;
  document.body.appendChild(el);
  const q = s => el.querySelector(s);
  ui = { el, cv: q('.rd-gl'), fb: q('.rd-fb'), cards: q('.rd-cards'), ch: q('.rd-ch'), loc: q('.rd-loc span'), cred: q('.rd-loc em'), snd: q('.rd-snd'), d4: q('.rd-4d'), pp: q('.rd-pp'), x: q('.rd-x'),
    bar: q('.rd-bar'), hold: q('.rd-hold'), tip: q('.rd-tip'), count: q('.rd-count'), intro: q('.rd-intro'), go: q('.rd-go'), goT: q('.rd-go span'), goB: q('.rd-go i'), x2: q('.rd-x2'), bl: q('.rd-bl'), ok: q('.rd-ok') };
  // chapter bar
  CH.forEach((c, i) => {
    const t1 = i < CH.length - 1 ? CH[i + 1].t : END, b = document.createElement('button'); b.type = 'button'; b.className = 'rd-seg'; b.style.flex = String(t1 - c.t);
    b.setAttribute('aria-label', 'Go to chapter ' + (i + 1) + ': ' + c.n); b.innerHTML = '<span>' + (i + 1) + ' · ' + esc(c.n) + '</span><i><b></b></i>';
    b.onclick = ev => { const r = b.getBoundingClientRect(), f = clamp((ev.clientX - r.left) / r.width, 0, .96); seek(c.t + (t1 - c.t) * (f < .12 ? 0 : f)); };
    ui.bar.appendChild(b); c.seg = b; c.fill = b.querySelector('b');
  });
  ui.x.onclick = ui.x2.onclick = close;
  ui.pp.onclick = () => setPause(!S.paused);
  ui.snd.onclick = () => setSound(!AU.want);
  ui.d4.onclick = () => head.on ? headStop() : headStart();
  ui.go.onclick = launch;
  ui.cards.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest('.rd-card')) S.hold = true; });
  ui.cards.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.rd-card'))) S.hold = false; });
  ui.cards.addEventListener('click', e => {
    const pm = e.target.closest('[data-pm]'); if (pm && typeof window.openPM === 'function') { e.preventDefault(); e.stopPropagation(); openCase(pm.dataset.pm); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'exit') close(); else { seek(-4); S.counted = false; }
  });
  addEventListener('keydown', onKey);
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; eyeIn.x = (e.clientX / innerWidth - .5) * 2; eyeIn.y = -(e.clientY / innerHeight - .5) * 2; }, { passive: true });
  addEventListener('deviceorientation', e => { if (!S.on || e.gamma == null) return; eyeIn.x = clamp(e.gamma / 30, -1, 1); eyeIn.y = clamp((e.beta - 45) / -30, -1, 1); });
  buildCards();
}
function onKey(e) {
  if (!S.on) return; const pm = document.getElementById('pm');
  if (S.pm || (pm && pm.classList.contains('open'))) return; // Esc there closes the case study first
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (S.state !== 'play') { if ((e.key === 'Enter' || e.key === ' ') && !ui.go.disabled && document.activeElement !== ui.go) { e.preventDefault(); launch(); } return; }
  if (e.key === ' ' || e.key === 'k') { if (e.target && e.target.closest && e.target.closest('a,button')) return; e.preventDefault(); setPause(!S.paused); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); const i = chIndex(S.t); if (i < CH.length - 1) seek(CH[i + 1].t); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); const i = chIndex(S.t); seek(S.t - CH[i].t > 3 || i === 0 ? CH[i].t : CH[i - 1].t); }
  else if (e.key === 'm' || e.key === 'M') setSound(!AU.want);
}
function openCase(k) {
  const pm = document.getElementById('pm'); if (!pm) return;
  pm.style.zIndex = '4600'; S.pm = true; window.openPM(k);
}

/* ============================== state ============================== */
const S = { on: false, state: 'intro', t: -4, rate: 0, paused: false, hold: false, pm: false, startAt: 0, counted: false, gl: false, ready: false, flash: 0, fbOn: false, lastCh: -1, lastLoc: -1 };
const eyeIn = { x: 0, y: 0 }, eye = { x: 0, y: 0 }, head = { on: false, x: 0, y: 0 };
function chIndex(t) { let i = 0; CH.forEach((c, k) => { if (t >= c.t) i = k; }); return i; }
function setPause(p) { S.paused = p; ui.pp.innerHTML = p ? '&#9654;<span class="hl"> Play</span>' : '&#10073;&#10073;<span class="hl"> Pause</span>'; ui.pp.classList.toggle('on', p); }
function seek(t) { S.t = t; S.flash = Math.max(S.flash, .85); E && E.reset && E.reset(); EV.forEach(v => { if (v.el) { v.el.remove(); v.el = null; } }); S.hold = false; if (t < 0) S.counted = false; }

export async function open(chId) {
  if (!ui) buildUI();
  S.on = true; window.RIDE_ON = true; document.documentElement.classList.add('ride-on'); ui.el.classList.add('on', 'intro');
  const ci = Math.max(0, CH.findIndex(c => c.id === chId)); S.startAt = ci;
  S.state = 'intro'; S.t = -4; S.paused = false; setPause(false); S.hold = false; S.counted = false;
  ui.intro.style.display = ''; ui.intro.style.opacity = '1'; ui.bl.setAttribute('transform', ''); ui.ok.setAttribute('opacity', '0');
  EV.forEach(v => { if (v.el) { v.el.remove(); v.el = null; } });
  setTimeout(() => ui.go.focus({ preventScroll: true }), 50);
  if (!E) { E = {}; boot(); } else if (S.ready) { goReady(); E.wake && E.wake(); }
}
function close() {
  S.on = false; window.RIDE_ON = false; ui.el.classList.remove('on'); document.documentElement.classList.remove('ride-on');
  headStop(); auSet(0); S.state = 'intro';
  const b = document.querySelector('[data-ride]'); if (b && b.focus) b.focus({ preventScroll: true });
}
function goReady() { ui.go.disabled = false; ui.goT.textContent = S.startAt ? 'Buckle up & jump to ' + CH[S.startAt].n : 'Buckle up & launch'; ui.goB.style.width = '0'; }
function launch() {
  if (ui.go.disabled || S.state !== 'intro') return;
  S.state = 'buckle'; auInit(); setSound(AU.want); auClick();
  const t0 = performance.now();
  (function f(n) {
    const k = clamp((n - t0) / 520, 0, 1), e = k < .8 ? s5(k / .8) : 1; ui.bl.setAttribute('transform', 'translate(' + (e * 40).toFixed(1) + ' 0)');
    if (k >= .8) ui.ok.setAttribute('opacity', '1');
    if (k < 1) return requestAnimationFrame(f);
    auClunk();
    setTimeout(() => {
      const t1 = performance.now();
      (function g(n2) { const a = clamp((n2 - t1) / 600, 0, 1); ui.intro.style.opacity = String(1 - a); if (a < 1) requestAnimationFrame(g); else ui.intro.style.display = 'none'; })(t1);
      S.state = 'play'; S.rate = 1; ui.el.classList.remove('intro');
      if (S.startAt) { S.t = CH[S.startAt].t; S.counted = true; S.flash = 1; } else { S.t = -4; }
    }, 380);
  })(t0);
}

/* ============================== sound: all synthesised, no files ============================== */
const AU = { ctx: null, want: true, on: false };
const CHORDS = [[55, 110, 164.8, 220, 261.6], [43.65, 87.3, 130.8, 174.6, 220], [65.4, 130.8, 196, 261.6, 329.6], [49, 98, 146.8, 196, 246.9], [36.7, 73.4, 110, 146.8, 174.6], [41.2, 82.4, 123.5, 164.8, 196], [27.5, 55, 110, 164.8, 220]];
function auInit() {
  if (AU.ctx) { AU.ctx.resume && AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ac = AU.ctx = new C(), comp = ac.createDynamicsCompressor(), m = AU.m = ac.createGain(); m.gain.value = 0; m.connect(comp); comp.connect(ac.destination);
  const noise = (sec, brown) => { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  // pad
  const lp = AU.lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = .6; const pg = AU.pg = ac.createGain(); pg.gain.value = .0; lp.connect(pg); pg.connect(m);
  AU.osc = CHORDS[0].map((f, i) => { const o = ac.createOscillator(); o.type = i < 2 ? 'sine' : 'sawtooth'; o.frequency.value = f; o.detune.value = (i % 2 ? 7 : -6); const g = ac.createGain(); g.gain.value = i < 2 ? .5 : .16; o.connect(g); g.connect(lp); o.start(); return o; });
  const lfo = ac.createOscillator(); lfo.frequency.value = .07; const lg = ac.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  // engine rumble, wind, sub
  const rb = noise(4, true), rl = ac.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 160; const rg = AU.rg = ac.createGain(); rg.gain.value = 0; rb.connect(rl); rl.connect(rg); rg.connect(m); rb.start();
  const wb = noise(3, false), wf = AU.wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = .8; const wg = AU.wg = ac.createGain(); wg.gain.value = 0; wb.connect(wf); wf.connect(wg); wg.connect(m); wb.start();
  const sub = ac.createOscillator(); sub.frequency.value = 34; const sub2 = ac.createOscillator(); sub2.frequency.value = 51.3; const sg = AU.sg = ac.createGain(); sg.gain.value = 0; sub.connect(sg); sub2.connect(sg); sg.connect(m); sub.start(); sub2.start();
  AU.chord = -1;
}
function auSet(v) { if (!AU.ctx) return; AU.m.gain.setTargetAtTime(v, AU.ctx.currentTime, .25); }
function setSound(on) { AU.want = on; ui.snd.classList.toggle('on', on); ui.snd.setAttribute('aria-pressed', String(on)); if (on) auInit(); auSet(on && S.on ? .9 : 0); }
function ping(f0, f1, dur, vol, type) { if (!AU.ctx || !AU.want) return; const ac = AU.ctx, o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(AU.m); o.start(t); o.stop(t + dur + .05); }
function auClick() { ping(2400, 900, .05, .25, 'square'); }
function auClunk() { ping(180, 60, .18, .6, 'triangle'); ping(1200, 700, .07, .2, 'square'); }
function auTick(o) {
  if (!AU.ctx) return; const t = AU.ctx.currentTime;
  const ci = chIndex(S.t); if (ci !== AU.chord) { AU.chord = ci; CHORDS[ci].forEach((f, i) => AU.osc[i].frequency.setTargetAtTime(f, t, 1.6)); }
  const live = S.state === 'play' ? 1 : .55;
  AU.pg.gain.setTargetAtTime((.05 + o.bh * .02) * live, t, .8);
  AU.rg.gain.setTargetAtTime(clamp(o.rumble, 0, 1.4) * .5, t, .15);
  AU.wf.frequency.setTargetAtTime(300 + o.whoosh * 1800 + o.tun * 2600, t, .12); AU.wg.gain.setTargetAtTime(clamp(o.whoosh * .35 + o.tun * .3, 0, .5), t, .1);
  AU.sg.gain.setTargetAtTime(o.bh * .55, t, .4);
}

/* ============================== 4D head tracking (camera stays on the device) ============================== */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const FACE = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
let hs = null, hv = null, hdet = null, hlast = -1;
async function headStart() {
  const b = ui.d4; b.disabled = true; b.innerHTML = '4D<span class="hl"> starting…</span>';
  try {
    hs = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' }, audio: false });
    hv = document.createElement('video'); hv.playsInline = true; hv.muted = true; hv.srcObject = hs; await hv.play();
    if (!hdet) {
      const vision = await import(MP + '/vision_bundle.mjs'), fs = await vision.FilesetResolver.forVisionTasks(MP + '/wasm');
      const o = d => ({ baseOptions: { modelAssetPath: FACE, delegate: d }, runningMode: 'VIDEO', minDetectionConfidence: .5 });
      try { hdet = await vision.FaceDetector.createFromOptions(fs, o('GPU')); } catch (e) { hdet = await vision.FaceDetector.createFromOptions(fs, o('CPU')); }
    }
    if (!hs) return;
    head.on = true; b.classList.add('on'); b.innerHTML = '4D<span class="hl"> on</span>'; b.disabled = false;
    tipShow('4D is on. Move your head left, right, up and down: the scene moves like a window. The camera stays on your device.');
    (function loop() {
      if (!head.on) return; requestAnimationFrame(loop);
      if (hv.readyState < 2 || hv.currentTime === hlast) return; hlast = hv.currentTime;
      let r; try { r = hdet.detectForVideo(hv, performance.now()); } catch (e) { return; }
      const d = r && r.detections && r.detections[0]; if (!d) return; const bb = d.boundingBox;
      head.x = clamp((.5 - (bb.originX + bb.width / 2) / hv.videoWidth) * 3.2, -1.4, 1.4);
      head.y = clamp((.5 - (bb.originY + bb.height / 2) / hv.videoHeight) * 3.2, -1.4, 1.4);
    })();
  } catch (e) {
    headStop(); tipShow('4D needs the webcam. Allow camera access to try it, or just enjoy the ride.');
  }
}
function headStop() {
  head.on = false; if (hs) hs.getTracks().forEach(t => t.stop()); hs = null; if (hv) hv.srcObject = null;
  if (ui) { ui.d4.classList.remove('on'); ui.d4.disabled = false; ui.d4.innerHTML = '4D<span class="hl"> head</span>'; }
}
let tipT = 0;
function tipShow(s) { ui.tip.textContent = s; ui.tip.style.display = 'block'; clearTimeout(tipT); tipT = setTimeout(() => ui.tip.style.display = 'none', 6000); }

/* ============================== HUD + cards, every frame ============================== */
function hud(dt) {
  const t = S.t, ci = chIndex(t);
  if (ci !== S.lastCh) { S.lastCh = ci; ui.ch.innerHTML = '<b>' + String(ci + 1).padStart(2, '0') + '/' + String(CH.length).padStart(2, '0') + '</b><span>' + esc(CH[ci].n) + '</span>'; CH.forEach((c, k) => c.seg.classList.toggle('cur', k === ci)); }
  CH.forEach((c, k) => { const t1 = k < CH.length - 1 ? CH[k + 1].t : END; c.fill.style.width = (clamp((t - c.t) / (t1 - c.t), 0, 1) * 100).toFixed(2) + '%'; });
  let li = 0; LOC.forEach((l, k) => { if (t >= l[0]) li = k; });
  if (li !== S.lastLoc) { S.lastLoc = li; ui.loc.textContent = LOC[li][1]; ui.cred.textContent = LOC[li][2] ? '· ' + LOC[li][2] : ''; }
  // countdown
  let cd = '', ca = 0;
  if (S.state === 'play' && t < 0) { const n = Math.ceil(-t - 1); if (n >= 1 && n <= 3) { cd = String(n); const f = (-t - 1) - (n - 1); ca = ss(f * 3) * ss((1 - f) * 2.2); } else if (t > -1 && t < 0) { cd = 'GO'; ca = ss((t + 1) * 4) * ss(-t * 3); } }
  if (ui.count.textContent !== cd) { ui.count.textContent = cd; if (cd) cd === 'GO' ? ping(660, 1320, .5, .3) : ping(880, 860, .18, .25); }
  ui.count.style.opacity = ca.toFixed(3); ui.count.style.transform = 'scale(' + (1.25 - ca * .25).toFixed(3) + ')';
  // cards
  const showCards = S.state === 'play';
  for (const v of EV) {
    const a = showCards ? ss((t - v.t0) / .8) * (v.t1 === Infinity ? 1 : ss((v.t1 - t) / .7)) : 0;
    if (a > 0.001 && !v.el) {
      const c = document.createElement('div'); c.className = 'rd-card ' + v.cls; c.innerHTML = v.html; ui.cards.appendChild(c); v.el = c; v.k = [...c.querySelectorAll('.rd-k')].map(k => [k, +k.dataset.d || 0]); v.h = c.querySelector('.rd-h'); ping(1250, 820, .09, .06);
    } else if (a <= 0.001 && v.el) { if (v.el.matches(':hover')) S.hold = false; v.el.remove(); v.el = null; continue; }
    if (!v.el) continue;
    v.el.style.opacity = a.toFixed(3); v.el.style.setProperty('--y', ((1 - a) * 22).toFixed(1) + 'px');
    const lt = t - v.t0;
    if (v.h) { const hk = ss(lt / .9); v.h.style.clipPath = hk < 1 ? 'inset(0 ' + ((1 - hk) * 100).toFixed(1) + '% 0 0)' : ''; }
    for (const [k, d] of v.k) { const o = ss((lt - d) / .45); k.style.opacity = o.toFixed(3); k.style.transform = o < 1 ? 'translateY(' + ((1 - o) * 10).toFixed(1) + 'px)' : ''; }
  }
  const holding = S.hold && S.state === 'play' && !S.paused;
  ui.hold.style.opacity = holding ? '1' : '0';
}

/* ============================== engine ============================== */
let E = null;
async function boot() {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe || /[?&]ride2d\b/.test(location.search)) return fallback();
  try { await engine(); } catch (e) { console.warn('Ride 3D is off:', e && e.message || e); fallback(); }
}

function fallback() {
  // no WebGL2: the same ride, cards and timeline over the real Hubble and Webb images
  S.gl = false; S.fbOn = true; ui.cv.style.display = 'none'; ui.fb.style.display = 'block'; ui.d4.style.display = 'none'; ui.el.querySelector('.rd-loc').style.visibility = 'hidden';
  const IM = ['weic2205a', 'weic2216a', 'heic0602a', 'heic0506a', 'weic2205a', 'heic0602a', 'heic0506a'];
  const imgs = IM.map(n => { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = SP + n + '.jpg'; ui.fb.appendChild(i); return i; });
  let left = imgs.length; const prog = () => { left--; ui.goT.textContent = 'Loading the universe ' + Math.round((1 - left / imgs.length) * 100) + '%'; ui.goB.style.width = ((1 - left / imgs.length) * 100) + '%'; if (left <= 0) { S.ready = true; if (S.on) goReady(); } };
  imgs.forEach(i => { if (i.complete) prog(); else { i.onload = prog; i.onerror = prog; } });
  let last = 0;
  E = { reset() {}, wake() { if (!E.run) { E.run = true; requestAnimationFrame(f); } } };
  function f(now) {
    if (!S.on) { E.run = false; return; } requestAnimationFrame(f);
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; step(dt);
    const ci = chIndex(S.t), t1 = ci < CH.length - 1 ? CH[ci + 1].t : END, k = clamp((S.t - CH[ci].t) / (t1 - CH[ci].t), 0, 1);
    imgs.forEach((im, i) => { const on = i === ci; im.style.opacity = on ? '1' : '0'; if (on) im.style.transform = 'scale(' + (1.02 + k * .1).toFixed(4) + ') translate(' + ((k - .5) * -2).toFixed(2) + '%,' + ((k - .5) * 1.2).toFixed(2) + '%)'; });
    hud(dt); auTick({ rumble: S.t < 6 && S.t > -4 && S.state === 'play' ? .6 : 0, whoosh: 0, tun: 0, bh: ci === 6 ? .6 : 0 });
  }
  E.wake();
}

function step(dt) {
  if (S.pm) { const pm = document.getElementById('pm'); if (!pm || !pm.classList.contains('open')) { S.pm = false; if (pm) pm.style.zIndex = ''; } }
  const target = S.state === 'play' && !S.paused && !S.hold && !S.pm ? 1 : 0;
  S.rate += (target - S.rate) * (1 - Math.exp(-dt * (target ? 2.2 : 5)));
  if (S.state === 'play') S.t += dt * S.rate;
  if (S.t > END + 600) S.t = END + 600;
  S.flash = Math.max(0, S.flash - dt * 1.6);
}

async function engine() {
  const cv = ui.cv;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  R.autoClear = false; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.SRGBColorSpace; R.setClearColor(0x000000, 0);
  const maxPR = LOW ? 1 : 1.5; let PR = Math.min(devicePixelRatio || 1, maxPR); R.setPixelRatio(PR);
  const cam = new T.PerspectiveCamera(50, 1, .05, 30000);
  const scene = new T.Scene();
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const ANI = Math.min(8, R.capabilities.getMaxAnisotropy());
  const addB = m => { m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = T.OneFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; m.transparent = true; m.depthWrite = false; return m; };
  const alphaB = m => { m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.SrcAlphaFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; m.transparent = true; return m; };

  /* ---------- textures (critical ones first; the rest stream in while you fly) ---------- */
  const grey = new T.DataTexture(new Uint8Array([90, 88, 86, 255]), 1, 1); grey.needsUpdate = true; grey.colorSpace = T.SRGBColorSpace;
  const black = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); black.needsUpdate = true;
  const hi = !LOW;
  const TX = {
    sky: ['sky_4k.jpg', 1.24, 1], eDay: [hi ? 'earth_day_4k.jpg' : 'earth_day_2k.jpg', hi ? .7 : .21, 1], eNight: [hi ? 'earth_night_4k.jpg' : 'earth_night_2k.jpg', hi ? .38 : .1, 1],
    eCloud: ['earth_clouds_2k.jpg', .51, 1], sun: ['sun_2k.jpg', .35, 1],
    moon: ['moon_2k.jpg', .62], mars: [hi ? 'mars_4k.jpg' : 'mars_2k.jpg', hi ? 1.1 : .3], jup: [hi ? 'jupiter_4k.jpg' : 'jupiter_2k.jpg', hi ? .77 : .23], sat: ['saturn_2k.jpg', .1], ring: ['saturn_ring.png', .06],
    m101: ['heic0602a.jpg', .32], pil: ['weic2216a.jpg', .5], cli: ['weic2205a.jpg', .29], m51: ['heic0506a.jpg', .22]
  };
  const tex = {}, waiters = {}; let critW = 0, critDone = 0, allW = 0, allDone = 0;
  const TL = new T.TextureLoader();
  const loaded = k => { const w = TX[k][1]; allDone += w; if (TX[k][2]) critDone += w; (waiters[k] || []).forEach(f => f(tex[k])); progress(); };
  Object.keys(TX).forEach(k => { allW += TX[k][1]; if (TX[k][2]) critW += TX[k][1]; });
  const req = {};
  function load(k) {
    if (req[k]) return; req[k] = 1;
    TL.load(SP + TX[k][0], t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANI; if (k === 'moon') { t.wrapS = t.wrapT = T.RepeatWrapping; } if (k === 'sky') { t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; } tex[k] = t; loaded(k); }, undefined, () => { tex[k] = null; loaded(k); });
  }
  const when = (k, f) => { if (k in tex) f(tex[k]); else (waiters[k] = waiters[k] || []).push(f); };
  let shadersReady = false;
  function progress() {
    const p = Math.round(critW ? clamp(critDone / critW, 0, 1) * 100 : 100);
    if (!S.ready) { ui.goT.textContent = 'Loading the universe ' + p + '%'; ui.goB.style.width = p + '%'; }
    if (critDone >= critW - 1e-6 && shadersReady && !S.ready) { S.ready = true; if (S.on) goReady(); }
  }
  Object.keys(TX).filter(k => TX[k][2]).forEach(load);
  const restTimer = setTimeout(() => Object.keys(TX).filter(k => !TX[k][2]).forEach(load), 300);

  /* ---------- shared GLSL ---------- */
  const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.02+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
  const SKYF = `const float PI=3.14159265;
  vec3 skyS(sampler2D tx,vec3 d){vec2 uv=vec2(atan(d.z,d.x)/(2.*PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5);
   vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);return textureGrad(tx,uv,dx,dy).rgb;}`;
  const FSQ = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,1.,1.); }`;

  /* ---------- sky: the real Milky Way (NASA/Goddard + ESA Gaia), a wormhole lens, the tunnel ---------- */
  const skyU = {
    tSky: { value: grey }, tBH: { value: black }, tGal: { value: black }, uInvP: { value: new T.Matrix4() }, uCamW: { value: new T.Matrix4() },
    uRot: { value: new T.Matrix3() }, uRotB: { value: new T.Matrix3() }, uE: { value: 1 }, uEB: { value: 1 }, uMode: { value: 0 }, uWH: { value: new T.Vector4(0, 0, 0, 0) },
    uTun: { value: 0 }, uTunP: { value: 0 }, uAx: { value: V(0, 0, -1) }, uT: { value: 0 }
  };
  const skyM = new T.ShaderMaterial({
    uniforms: skyU, depthTest: false, depthWrite: false, vertexShader: FSQ,
    fragmentShader: NOISE + SKYF + `uniform sampler2D tSky,tBH,tGal; uniform mat4 uInvP,uCamW; uniform mat3 uRot,uRotB; uniform float uE,uEB,uMode,uTun,uTunP,uT; uniform vec4 uWH; uniform vec3 uAx; varying vec2 vU;
    void main(){
      vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*normalize(pp.xyz/pp.w));
      vec3 dir=uRot*d; float inside=0., ring=0., gal=0.; vec3 galC=vec3(0.);
      if(uWH.w>0.){
        float dist=length(uWH.xyz); vec3 ax=uWH.xyz/dist; float ca=dot(d,ax);
        float angR=asin(min(uWH.w/dist,.999)); float ang=acos(clamp(ca,-1.,1.)); float x=ang/angR;
        vec3 pr=d-ax*ca; float pl=length(pr); pr=pl>1e-5?pr/pl:vec3(0.,1.,0.);
        float defl=angR*angR*1.15/max(ang,angR*.999); float a2=ang-defl;
        vec3 dOut=cos(a2)*ax+sin(a2)*pr;
        float phi=min(x,1.)*PI*.92; vec3 dIn=cos(phi)*ax+sin(phi)*pr;
        inside=1.-smoothstep(.985,1.,x);
        dir=inside>.5?uRotB*dIn:uRot*dOut;
        ring=exp(-pow((x-1.)/.018,2.));
        vec3 e1=normalize(cross(ax,vec3(0.,1.,0.)+vec3(1e-3))); vec3 e2=cross(ax,e1);
        vec2 gq=vec2(dot(dIn,e1),dot(dIn,e2))*1.25+.5;
        gal=inside*(1.-smoothstep(.25,.5,length(gq-.5)))*step(0.,dot(dIn,ax));
        galC=textureLod(tGal,gq,0.).rgb;
      }
      vec3 col=skyS(tSky,dir)*mix(uE,uEB,inside);
      col+=galC*gal*1.3*uEB+ring*vec3(.85,.9,1.)*.22;
      if(uMode>.5) col=texture(tBH,vU).rgb;
      if(uTun>0.){
        float ca=dot(d,uAx); float th=acos(clamp(ca,-1.,1.)); vec3 pr=d-uAx*ca; vec3 e1=normalize(cross(uAx,vec3(0.,1.,0.))); vec3 e2=cross(uAx,e1);
        float psi=atan(dot(pr,e2),dot(pr,e1)); float z=1./max(tan(th),.02);
        vec3 q=vec3(cos(psi)*2.2,sin(psi)*2.2,z*.35+uT*5.);
        float n=fbm3(q), m=fbm3(q*vec3(3.,3.,.6)+5.);
        vec3 sc=textureLod(tSky,vec2(psi/(2.*PI)+.5,fract(z*.012+uT*.22)),3.).rgb*7.;
        float streak=pow(clamp(vn3(vec3(cos(psi)*16.,sin(psi)*16.,z*.05+uT*1.6)),0.,1.),14.)*9.;
        vec3 wall=(sc*.7+mix(vec3(.12,.22,.75),vec3(1.,.5,.22),m)*.3)*pow(n,2.6)*1.5+vec3(.85,.9,1.)*streak;
        wall*=smoothstep(.02,.4,th)*.85;
        float exR=mix(.04,1.3,uTunP*uTunP); float ex=1.-smoothstep(exR*.55,exR,th);
        vec3 ed=uRotB*d; vec3 exitC=textureLod(tSky,vec2(atan(ed.z,ed.x)/(2.*PI)+.5,asin(clamp(ed.y,-1.,1.))/PI+.5),1.).rgb*1.6+vec3(.1,.13,.2)*ex;
        col=mix(col,mix(wall,exitC,ex),uTun);
      }
      gl_FragColor=vec4(col,0.);
    }`
  });
  const skyQ = new T.Mesh(new T.PlaneGeometry(2, 2), skyM); skyQ.frustumCulled = false; skyQ.renderOrder = -1000; scene.add(skyQ);
  when('sky', t => { if (t) skyU.tSky.value = t; });
  when('m101', t => { if (t) skyU.tGal.value = t; });
  const rotM = (x, y, z) => new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z, 'YXZ')));
  const ROT = { A: rotM(.42, -1.15, .2), B: rotM(-.9, 2.3, .6), C: rotM(.18, -1.62, -.35) };
  const SKYE = { A: 1.05, B: .55, C: 1.25 };

  /* ---------- black hole: light paths traced through curved space, the real star map behind ---------- */
  const bhRT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false });
  skyU.tBH.value = bhRT.texture;
  const bhU = { tSky: { value: grey }, uInvP: skyU.uInvP, uCamW: skyU.uCamW, uRot: { value: ROT.C }, uP: { value: V(0, 2, 60) }, uT: { value: 0 }, uE: { value: SKYE.C }, uSteps: { value: LOW ? 140 : 230 } };
  when('sky', t => { if (t) bhU.tSky.value = t; });
  const bhM = new T.ShaderMaterial({
    uniforms: bhU, depthTest: false, depthWrite: false, vertexShader: FSQ,
    fragmentShader: NOISE + SKYF + `uniform sampler2D tSky; uniform mat4 uInvP,uCamW; uniform mat3 uRot; uniform vec3 uP; uniform float uT,uE; uniform int uSteps; varying vec2 vU;
    const float RIN=2.6, ROUT=15.;
    vec3 bb(float t){ t=clamp(t,0.,2.); return mix(mix(vec3(1.,.22,.03),vec3(1.,.5,.16),smoothstep(.0,.6,t)),mix(vec3(1.,.8,.55),vec3(.85,.9,1.),smoothstep(1.3,2.,t)),smoothstep(.55,1.25,t)); }
    vec4 disk(vec3 c,vec3 vd){
      float r=length(c.xz); float ang=atan(c.z,c.x);
      float om=1.6*pow(r,-1.5); float a2=ang-uT*om;
      vec3 q=vec3(cos(a2)*1.6,sin(a2)*1.6,r*1.9);
      float n=fbm3(q)*.65+fbm3(vec3(cos(a2+log(r)*2.)*4.,sin(a2+log(r)*2.)*4.,r*5.))*.55;
      float x=(r-RIN)/(ROUT-RIN);
      float dens=smoothstep(0.,.05,x)*(1.-smoothstep(.35,1.,x));
      dens*=clamp(.25+1.35*n*n,0.,1.6);
      float temp=pow(RIN/r,.8);
      vec3 vel=normalize(vec3(-c.z,0.,c.x)); float beta=sqrt(.5/r)*.85;
      float cs=dot(vel,-vd); float g=sqrt(1.-beta*beta)/(1.-beta*cs)*sqrt(1.-1./r);
      float I=dens*pow(g,3.)*temp*temp*3.6;
      return vec4(bb(temp*g*1.25)*I,clamp(dens*1.15,0.,.96));
    }
    void main(){
      vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*normalize(pp.xyz/pp.w));
      vec3 p=uP, v=d; vec3 hv=cross(p,v); float h2=dot(hv,hv);
      vec3 col=vec3(0.); float tr=1.; float cap=0.;
      for(int i=0;i<240;i++){
        if(i>=uSteps) break;
        float r2=dot(p,p); float r=sqrt(r2);
        float dt=clamp(.07*r,.012,3.5)*(r<4.?.45:1.);
        vec3 a=-1.5*h2*p/(r2*r2*r);
        v+=a*dt; vec3 pn=p+v*dt;
        if(p.y*pn.y<0.){ float f=p.y/(p.y-pn.y); vec3 c=mix(p,pn,f); float rc=length(c.xz);
          if(rc>RIN&&rc<ROUT&&tr>.01){ vec4 dc=disk(c,normalize(v)); col+=tr*dc.rgb; tr*=1.-dc.a; } }
        p=pn;
        if(dot(p,p)<1.){ cap=1.; break; }
        if(r>160.&&dot(p,v)>0.) break;
      }
      vec3 sky=skyS(tSky,uRot*normalize(v))*uE;
      col+=tr*sky*(1.-cap);
      gl_FragColor=vec4(col,1.);
    }`
  });
  const bhScene = new T.Scene(), fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bhQ = new T.Mesh(new T.PlaneGeometry(2, 2), bhM); bhQ.frustumCulled = false; bhScene.add(bhQ);

  /* ---------- region groups ---------- */
  const GA = new T.Group(), GB = new T.Group(); scene.add(GA, GB);
  const SUNP = V(12000, 3000, 9000);

  /* ---------- the Sun ---------- */
  const PV = `varying vec2 vUv; varying vec3 vN,vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const sunU = { tMap: { value: grey }, uT: { value: 0 } };
  const sun = new T.Mesh(new T.SphereGeometry(170, 64, 32), new T.ShaderMaterial({
    uniforms: sunU, vertexShader: PV,
    fragmentShader: `uniform sampler2D tMap; varying vec2 vUv; varying vec3 vN,vW; void main(){ vec3 V=normalize(cameraPosition-vW); float mu=max(dot(normalize(vN),V),0.);
      vec3 c=texture(tMap,vUv).rgb; float limb=.35+.65*pow(mu,.5); gl_FragColor=vec4((c*1.6+vec3(1.,.82,.55))*limb*28.,0.); }`
  }));
  sun.position.copy(SUNP); GA.add(sun);
  when('sun', t => { if (t) sunU.tMap.value = t; });
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(255,235,200,.5)'); r.addColorStop(.35, 'rgba(255,190,120,.1)'); r.addColorStop(1, 'rgba(255,160,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const corona = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(1.6, 1.3, 1.0) }))); corona.scale.setScalar(2600); corona.position.copy(SUNP); GA.add(corona);

  /* ---------- planets ---------- */
  const OCC = [];
  function atmo(R, k, col, center) {
    const u = { uC: { value: new T.Color(col) }, uR: { value: R }, uRa: { value: R * k }, uSun: { value: SUNP }, uCen: { value: center }, uK: { value: 1 } };
    const m = addB(new T.ShaderMaterial({
      uniforms: u, side: T.BackSide, vertexShader: PV,
      fragmentShader: `uniform vec3 uC,uSun,uCen; uniform float uR,uRa,uK; varying vec3 vW;
      void main(){ vec3 ro=cameraPosition-uCen; vec3 rd=normalize(vW-cameraPosition); float tc=-dot(ro,rd); vec3 pc=ro+rd*max(tc,0.); float d=length(pc);
        float outer=sqrt(max(uRa*uRa-d*d,0.)); float inner=d<uR?sqrt(max(uR*uR-d*d,0.)):0.; float len=(outer-inner)/(uRa-uR);
        float h=clamp((d-uR)/(uRa-uR),0.,1.); float dens=len*exp(-h*3.2)*.55;
        vec3 L=normalize(uSun-uCen); float lit=smoothstep(-.28,.4,dot(normalize(pc),L));
        float mu=dot(rd,L); float mie=pow(max(mu,0.),18.)*2.6+pow(max(mu,0.),4.)*.4;
        float term=smoothstep(-.3,0.,dot(normalize(pc),L))*(1.-smoothstep(0.,.35,dot(normalize(pc),L)));
        vec3 c=uC*dens*lit+vec3(1.,.55,.28)*dens*term*.7+vec3(1.,.82,.62)*mie*dens*smoothstep(-.45,.05,dot(normalize(pc),L));
        gl_FragColor=vec4(c*uK,0.); }`
    }));
    const s = new T.Mesh(new T.SphereGeometry(R * k, 96, 64), m); s.position.copy(center); s.renderOrder = 2; return s;
  }
  // Earth: NASA day map, city lights at night, moving clouds, ocean glint, blue limb
  const E0 = V(0, 0, 0), RE = 10;
  const earthU = { tDay: { value: grey }, tNight: { value: black }, tCloud: { value: black }, uSun: { value: SUNP }, uT: { value: 0 } };
  const earth = new T.Mesh(new T.SphereGeometry(RE, 160, 96), new T.ShaderMaterial({
    uniforms: earthU, vertexShader: PV,
    fragmentShader: `uniform sampler2D tDay,tNight,tCloud; uniform vec3 uSun; uniform float uT; varying vec2 vUv; varying vec3 vN,vW;
    void main(){ vec3 N=normalize(vN), L=normalize(uSun-vW), V=normalize(cameraPosition-vW); float NL=dot(N,L), NV=max(dot(N,V),0.);
      vec3 day=texture(tDay,vUv).rgb; vec2 cu=vUv+vec2(uT*.0009,0.); float cl=texture(tCloud,cu).r; float cs=texture(tCloud,cu+vec2(.0016,.0008)).r;
      float dl=smoothstep(-.12,.22,NL); float dif=max(NL,0.);
      float ocean=smoothstep(.0,.08,day.b-day.r*1.05)*(1.-cl);
      vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),70.)*ocean*1.6*smoothstep(0.,.2,NL);
      vec3 surf=day*dif*(1.-cs*.45);
      vec3 col=mix(surf,vec3(1.)*pow(dif,.8)*1.05,cl*.92);
      col+=vec3(1.,.93,.82)*sp;
      vec3 night=texture(tNight,vUv).rgb; col+=night*night*vec3(1.,.78,.5)*3.2*(1.-dl)*(1.-cl*.85);
      float fr=pow(1.-NV,2.6); col=mix(col,vec3(.32,.56,1.)*smoothstep(-.25,.6,NL)*.9,fr*.6);
      float term=smoothstep(-.15,.05,NL)*(1.-smoothstep(.05,.3,NL)); col+=vec3(.5,.2,.06)*term*.08;
      gl_FragColor=vec4(col,0.); }`
  }));
  earth.rotation.z = .41; GA.add(earth, atmo(RE, 1.028, 0x5a8cff, E0)); OCC.push([E0, RE * 1.01]);
  when('eDay', t => { if (t) earthU.tDay.value = t; }); when('eNight', t => { if (t) earthU.tNight.value = t; }); when('eCloud', t => { if (t) { t.colorSpace = T.NoColorSpace; earthU.tCloud.value = t; } });

  // generic planet: real map, limb darkening, haze, optional ring shadow
  function planet(key, R, pos, o) {
    o = o || {};
    const u = { tMap: { value: grey }, uSun: { value: SUNP }, uAtm: { value: new T.Color(o.atm || 0x000000) }, uAtmK: { value: o.atmK || 0 }, uLimb: { value: o.limb || 0 }, uWrap: { value: o.wrap || 0 }, uE: { value: o.e || 1 }, uBump: { value: o.bump || 0 },
      uRing: { value: new T.Vector4(0, 0, 0, 0) }, uRingN: { value: V(0, 1, 0) }, uCen: { value: pos }, tRing: { value: black } };
    const m = new T.Mesh(new T.SphereGeometry(R, 128, 80), alphaB(new T.ShaderMaterial({
      uniforms: u, vertexShader: PV,
      fragmentShader: `uniform sampler2D tMap,tRing; uniform vec3 uSun,uAtm,uCen,uRingN; uniform float uAtmK,uLimb,uWrap,uE,uBump; uniform vec4 uRing; varying vec2 vUv; varying vec3 vN,vW;
      void main(){ vec3 N=normalize(vN), L=normalize(uSun-vW), V=normalize(cameraPosition-vW);
        vec3 alb=texture(tMap,vUv).rgb;
        if(uBump>0.){ float h=dot(alb,vec3(.333)); vec3 dpx=dFdx(vW),dpy=dFdy(vW); float dhx=dFdx(h)*uBump,dhy=dFdy(h)*uBump; vec3 r1=cross(dpy,N),r2=cross(N,dpx); float det=dot(dpx,r1); N=normalize(abs(det)*N-sign(det)*(dhx*r1+dhy*r2)); }
        float NL=dot(N,L), NV=max(dot(normalize(vN),V),0.);
        float dif=max((NL+uWrap)/(1.+uWrap),0.); dif=pow(dif,.9);
        float limb=mix(1.,pow(NV,.3),uLimb);
        vec3 col=alb*dif*limb*1.15;
        if(uRing.z>0.){ float dn=dot(L,uRingN); float tt=-dot(vW-uCen,uRingN)/(abs(dn)>1e-4?dn:1e-4); vec3 q=vW+L*tt; float rr=length(q-uCen); float uu=(rr-uRing.x)/(uRing.y-uRing.x);
          float a=textureLod(tRing,vec2(clamp(uu,0.,1.),.5),1.).a*step(0.,tt)*step(0.,uu)*step(uu,1.); col*=1.-a*.8; }
        float fr=pow(1.-NV,3.); col+=uAtm*fr*uAtmK*smoothstep(-.25,.5,dot(normalize(vN),L));
        gl_FragColor=vec4(col,uE); }`
    })));
    m.material.depthWrite = true; m.renderOrder = 1; m.position.copy(pos); GA.add(m); OCC.push([pos, R]);
    when(key, t => { if (t) u.tMap.value = t; });
    m.userData.u = u; return m;
  }
  const MOONP = V(-60, 10, -80), RM = 2.7;
  const moon = planet('moon', RM, MOONP, { wrap: 0 });
  const MARSP = V(-40, -20, -420), RMA = 5.3;
  const mars = planet('mars', RMA, MARSP, { atm: 0xd08050, atmK: .35 }); const marsAtm = atmo(RMA, 1.018, 0xc87850, MARSP); GA.add(marsAtm); mars.rotation.z = .44;
  const JUPP = V(-150, 0, -1300), RJ = 112;
  const jup = planet('jup', RJ, JUPP, { limb: .55, atm: 0xc8b090, atmK: .2, wrap: .05 }); jup.rotation.z = .05;
  const SATP = V(430, -60, -2750), RS = 94, RIN = RS * 1.239, ROUT = RS * 2.35;
  const RN = V(.18, 1, .32).normalize();
  const sat = planet('sat', RS, SATP, { limb: .5, atm: 0xd9c49a, atmK: .18, wrap: .05 });
  sat.quaternion.setFromUnitVectors(V(0, 1, 0), RN);
  sat.userData.u.uRing.value.set(RIN, ROUT, 1, 0); sat.userData.u.uRingN.value = RN; when('ring', t => { if (t) sat.userData.u.tRing.value = t; });
  // Saturn's rings: real radial profile, lit side vs. back-lit side, Saturn's shadow across them
  const ringU = { uE: { value: 1 }, tRing: { value: black }, uSun: { value: SUNP }, uCen: { value: SATP }, uN: { value: RN }, uIn: { value: RIN }, uOut: { value: ROUT }, uPR: { value: RS } };
  const ringG = new T.RingGeometry(RIN, ROUT, 512, 4);
  const ring = new T.Mesh(ringG, alphaB(new T.ShaderMaterial({
    uniforms: ringU, side: T.DoubleSide, depthWrite: false,
    vertexShader: `varying vec3 vW; varying float vR; void main(){ vR=length(position.xy); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tRing; uniform vec3 uSun,uCen,uN; uniform float uIn,uOut,uPR,uE; varying vec3 vW; varying float vR;
    void main(){ float u=(vR-uIn)/(uOut-uIn); vec4 rc=texture(tRing,vec2(clamp(u,0.,1.),.5)); if(u<0.||u>1.) rc.a=0.;
      vec3 L=normalize(uSun-vW), V=normalize(cameraPosition-vW); float sl=dot(uN,L), sv=dot(uN,V);
      float lit=sl*sv>0.?(.2+abs(sl)*1.3):((1.-rc.a)*1.4*abs(sl)+.02);
      vec3 oc=vW-uCen; float b=dot(oc,L); float sh=1.; if(b<0.){ float dd=sqrt(max(dot(oc,oc)-b*b,0.)); sh=smoothstep(uPR*.985,uPR*1.015,dd); }
      float fw=pow(max(dot(-V,L),0.),10.)*1.2*(1.-rc.a);
      vec3 col=rc.rgb*(lit+fw)*sh*1.1;
      gl_FragColor=vec4(col*uE,rc.a*.96*uE); }`
  })));
  ring.renderOrder = 2; ring.position.copy(SATP); ring.quaternion.setFromUnitVectors(V(0, 0, 1), RN); GA.add(ring);
  when('ring', t => { if (t) ringU.tRing.value = t; });

  /* ---------- asteroids: real-looking rocks (noise-displaced, cratered, triplanar lunar regolith, bump detail) ---------- */
  function hash3(x, y, z, s) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function vnoise(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let fx = x - xi, fy = y - yi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, k) => a + (b - a) * k, h = (i, j, k) => hash3(xi + i, yi + j, zi + k, s);
    return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 1, 0), h(1, 1, 0), fx), fy), l(l(h(0, 0, 1), h(1, 0, 1), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
  }
  function fbmJ(x, y, z, s, o) { let a = .5, t = 0, f = 1; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, z * f, s + i * 17); a *= .5; f *= 2.03; } return t; }
  function rockGeo(detail, seed, opt) {
    opt = opt || {}; const r = rng(seed), src = new T.IcosahedronGeometry(1, detail), P = src.attributes.position.array;
    const map = new Map(), verts = [], idx = new Uint32Array(P.length / 3);
    for (let i = 0; i < P.length; i += 3) { const k = Math.round(P[i] * 1e5) + ',' + Math.round(P[i + 1] * 1e5) + ',' + Math.round(P[i + 2] * 1e5); let j = map.get(k); if (j === undefined) { j = verts.length / 3; map.set(k, j); verts.push(P[i], P[i + 1], P[i + 2]); } idx[i / 3] = j; }
    const cr = []; const nc = opt.craters == null ? 16 : opt.craters;
    for (let i = 0; i < nc; i++) { const u = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u); cr.push([q * Math.cos(a), u, q * Math.sin(a), .08 + Math.pow(r(), 2) * .45, .1 + r() * .16]); }
    const ex = [1 + r() * .6 * (opt.elong || 1), .75 + r() * .3, .7 + r() * .35], oct = opt.oct || 5;
    for (let i = 0; i < verts.length; i += 3) {
      const x = verts[i], y = verts[i + 1], z = verts[i + 2];
      let h = 1 + (fbmJ(x * 1.1 + 3, y * 1.1, z * 1.1, seed, 3) - .5) * 1.0;
      h += (1 - Math.abs(fbmJ(x * 3.2, y * 3.2, z * 3.2, seed + 9, oct) * 2 - 1)) * .07;
      for (const c of cr) { const dt = clamp(x * c[0] + y * c[1] + z * c[2], -1, 1), d = Math.acos(dt) / c[3]; if (d < 1.6) h += c[4] * c[3] * ((d < 1 ? d * d - 1 : 0) * .9 + .32 * Math.exp(-Math.pow((d - 1) / .2, 2))); }
      verts[i] = x * h * ex[0]; verts[i + 1] = y * h * ex[1]; verts[i + 2] = z * h * ex[2];
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); src.dispose(); return g;
  }
  const rockU = (tint, e) => ({ tRock: { value: grey }, uSun: { value: SUNP }, uTint: { value: new T.Color(...tint) }, uE: { value: e || 1 }, uTS: { value: .55 }, uBump: { value: .018 }, uPopD: { value: 14 }, uAmb: { value: .03 } });
  const ROCKV = `varying vec3 vW,vN,vO,vNo; varying float vS; uniform float uTS;
    void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=m*instanceMatrix;
    #endif
      vec4 w=m*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(m)*normal); vO=position*uTS; vNo=normal; vS=length(m[0].xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const ROCKF = `uniform sampler2D tRock; uniform vec3 uSun,uTint; uniform float uE,uBump,uPopD,uAmb; varying vec3 vW,vN,vO,vNo; varying float vS;
    vec3 tri(vec3 p,vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=dot(w,vec3(1.)); return texture(tRock,p.yz).rgb*w.x+texture(tRock,p.xz).rgb*w.y+texture(tRock,p.xy).rgb*w.z; }
    void main(){ vec3 N=normalize(vN); vec3 no=normalize(vNo);
      vec3 a0=tri(vO,no); vec3 a=a0*.6+tri(vO*4.3+1.7,no)*.5;
      float h=dot(a0,vec3(.333));
      vec3 dpx=dFdx(vW),dpy=dFdy(vW); float dhx=dFdx(h)*uBump*vS,dhy=dFdy(h)*uBump*vS; vec3 r1=cross(dpy,N),r2=cross(N,dpx); float det=dot(dpx,r1);
      N=normalize(abs(det)*N-sign(det)*(dhx*r1+dhy*r2));
      vec3 L=normalize(uSun-vW); float NL=max(dot(N,L),0.);
      vec3 alb=a*uTint;
      vec3 col=alb*pow(NL,.95)*1.9+alb*uAmb;
      float vd=length(cameraPosition-vW); float pop=1.-smoothstep(uPopD*.45,uPopD,vd/max(vS,.001)*.6);
      gl_FragColor=vec4(col*uE,pop); }`;
  const rockMats = [];
  function rockMat(tint, e) { const u = rockU(tint, e); const m = new T.ShaderMaterial({ uniforms: u, vertexShader: ROCKV, fragmentShader: ROCKF }); rockMats.push(u); return m; }
  when('moon', t => { if (t) rockMats.forEach(u => u.tRock.value = t); });
  const rockM = rockMat([.34, .31, .28], 1.0), iceM = rockMat([1.15, 1.12, 1.06], 1.0);

  /* ---------- the camera path: hand-placed keyframes, smooth in time (cubic Hermite) ---------- */
  const sN = SUNP.clone().normalize(), uN = V(0, 0, 0).crossVectors(V(0, 0, 0).crossVectors(sN, V(0, 1, 0)), sN).normalize();
  const orbitPos = th => sN.clone().multiplyScalar(-Math.cos(th) * 34).addScaledVector(uN, Math.sin(th) * 34);
  const deg = Math.PI / 180;
  // Saturn ring crossing point (B ring), computed from the arrival direction
  const ARRV = V(190, 20, -2250), arr = ARRV.clone().sub(SATP), side = Math.sign(arr.dot(RN)) || 1;
  const rdir = arr.clone().addScaledVector(RN, -arr.dot(RN)).normalize(), tang = V(0, 0, 0).crossVectors(RN, rdir).normalize();
  const PC = SATP.clone().addScaledVector(rdir, RS * 1.72);
  const WHP = PC.clone().add(V(0, 0, -620)).addScaledVector(RN, -side * 170), WHR = 42;
  const KA = [
    [-8, orbitPos(8 * deg), uN.clone().multiplyScalar(5)],
    [0, orbitPos(10 * deg), uN.clone().multiplyScalar(5.5)],
    [12, orbitPos(19.5 * deg), uN.clone().multiplyScalar(7)],
    [20, V(-40, 8, -38), V(-58, 10, -78)],
    [28, MOONP.clone().add(V(7.6, 2.6, 4.8)), MOONP.clone().add(V(-2, 0, -14))],
    [36, V(-66, 12, -128), V(-52, -6, -300)],
    [48, V(-56, -6, -290), MARSP],
    [60, MARSP.clone().add(V(9, 4.5, 13.5)), MARSP.clone().add(V(-1, 0, -6))],
    [72, V(-26, -18, -470), V(-6, -14, -580)],
    [82, V(-12, -16, -560), V(4, -12, -660)],
    [96, V(12, -4, -700), V(14, 2, -820)],
    [110, V(-6, 6, -830), V(-2, 10, -960)],
    [124, V(0, 12, -960), JUPP],
    [134, V(-6, 46, -1140), JUPP.clone().add(V(40, 0, 0))],
    [143, JUPP.clone().add(V(208, 66, -10)), JUPP.clone().add(V(60, 10, -160))],
    [152, ARRV, SATP],
    [158, PC.clone().addScaledVector(RN, side * 70).addScaledVector(rdir, 130), SATP.clone().addScaledVector(rdir, RS * 1.4)],
    [164.5, PC.clone().addScaledVector(tang, 4), SATP.clone().addScaledVector(RN, -side * 10)],
    [170, PC.clone().addScaledVector(RN, -side * 70).add(V(0, 0, -130)), WHP],
    [177.5, WHP.clone().add(V(0, 0, WHR * 1.1)), WHP.clone().add(V(0, 0, -60))],
    [184, WHP.clone().add(V(0, 0, -WHR * 1.2)), WHP.clone().add(V(0, 0, -200))]
  ];
  // region B: galaxy (from the M101 photo), the Pillars of Creation, the Cosmic Cliffs
  const GALR = 1700, PILP = V(-1300, -520, -3300), CLIP = V(1500, -300, -5200);
  const KB = [
    [184, V(0, 1550, 2500), V(-620, -80, 0), V(0, -80, 0)],
    [195, V(340, 420, 980), V(-160, -40, -160), V(60, -40, -160)],
    [203, V(560, 8, 260), V(200, -60, -500)],
    [211, V(300, -260, -700), PILP],
    [220, V(-700, -440, -1950), PILP.clone().add(V(-420, 0, 0)), PILP],
    [228, PILP.clone().add(V(250, 60, 1500)), PILP.clone().add(V(-480, 0, 0)), PILP],
    [236, V(-150, -380, -3500), CLIP.clone().add(V(-500, 0, 0)), CLIP],
    [250, CLIP.clone().add(V(-450, -20, 1500)), CLIP.clone().add(V(-560, 0, 0)), CLIP]
  ];
  const KBm = KB.map(k => [k[0], k[1], k[3] || k[2]]);
  function herm(K, t, j, out) {
    const n = K.length; if (t <= K[0][0]) return out.copy(K[0][j]); if (t >= K[n - 1][0]) return out.copy(K[n - 1][j]);
    let i = 0; while (i < n - 2 && t >= K[i + 1][0]) i++;
    const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
    const tan = (k, o) => { if (k <= 0 || k >= n - 1) return o.set(0, 0, 0); return o.subVectors(K[k + 1][j], K[k - 1][j]).multiplyScalar(1 / (K[k + 1][0] - K[k - 1][0])); };
    const m0 = tan(i, _m0), m1 = tan(i + 1, _m1);
    return out.copy(K[i][j]).multiplyScalar(2 * s3 - 3 * s2 + 1).addScaledVector(m0, (s3 - 2 * s2 + s) * h).addScaledVector(K[i + 1][j], -2 * s3 + 3 * s2).addScaledVector(m1, (s3 - s2) * h);
  }
  const _m0 = V(0, 0, 0), _m1 = V(0, 0, 0);
  // region C: black hole in units of its Schwarzschild radius
  function bhPath(t, pos, look) {
    const u = clamp((t - 250) / 28, 0, 1), e = s5(u);
    const r = mix(78, 19, e), a = -.35 + .9 * e + Math.max(0, t - 250) * .028, y = mix(9, 1.35, e) + Math.sin(t * .11) * .25;
    pos.set(Math.sin(a) * r, y, Math.cos(a) * r);
    const side = V(Math.cos(a), 0, -Math.sin(a)); look.set(0, 0, 0).addScaledVector(side, -r * (innerWidth / innerHeight < .8 ? 0 : .2));
  }
  function region(t) { return t < 184 ? 'A' : t < 250 ? 'B' : 'C'; }

  /* ---------- belt along the path, plus hero rocks that pass close ---------- */
  const NB = LOW ? 520 : 1500, beltGeo = [rockGeo(LOW ? 5 : 8, 11), rockGeo(LOW ? 5 : 8, 23, { elong: 1.6 }), rockGeo(LOW ? 5 : 8, 37), rockGeo(LOW ? 5 : 8, 51, { craters: 8 })];
  const belts = beltGeo.map(g => { const m = new T.InstancedMesh(g, rockM, Math.ceil(NB / 4)); m.frustumCulled = false; GA.add(m); return m; });
  const bd = [], pp = V(0, 0, 0), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), sc3 = V(1, 1, 1), tmp = V(0, 0, 0), tmp2 = V(0, 0, 0);
  {
    const r = rng(7);
    for (let i = 0; i < NB; i++) {
      const tt = 72 + r() * 56; herm(KA, tt, 1, pp);
      const a = r() * 6.2832, d = 12 + Math.pow(r(), .8) * 190; tmp.set(Math.cos(a) * d, Math.sin(a) * d * .55, (r() - .5) * 40);
      const s = Math.pow(r(), 4) * 4.5 + .2;
      bd.push({ p: pp.clone().add(tmp), r: V(r() * 6, r() * 6, r() * 6), w: V((r() - .5) * .3, (r() - .5) * .3, (r() - .5) * .3), s, k: i % 4 });
    }
  }
  const heroDefs = [[84, 9, 4.2, 101], [91, -12, 6.5, 103], [99, 7.5, 3.4, 105], [106, -9.5, 5.2, 107], [114, 11, 7.5, 109], [119.5, 6, 2.6, 111]];
  const heroes = heroDefs.map(([tt, off, s, seed]) => {
    const g = rockGeo(LOW ? 26 : 56, seed, { elong: 1.3, oct: 6, craters: 22 }); const m = new T.Mesh(g, rockM);
    herm(KA, tt, 1, pp); herm(KA, tt + .5, 1, tmp); const fwd = tmp.sub(pp).normalize(), rt = V(0, 0, 0).crossVectors(fwd, V(0, 1, 0)).normalize();
    m.position.copy(pp).addScaledVector(rt, off).addScaledVector(V(0, 1, 0), off * .25); m.scale.setScalar(s); m.rotation.set(seed, seed * .7, seed * 1.3);
    m.userData.w = V((seed % 3 - 1) * .05, .04, .03); GA.add(m); return m;
  });
  // ice and rock chunks in the ring plane where we cross it
  const NI = LOW ? 900 : 2600, iceG = rockGeo(LOW ? 4 : 6, 77, { craters: 4 });
  const ice = new T.InstancedMesh(iceG, iceM, NI); ice.frustumCulled = false; GA.add(ice);
  {
    const r = rng(9);
    for (let i = 0; i < NI; i++) {
      const a = r() * 6.2832, d = Math.sqrt(r()) * 110; tmp.copy(PC).addScaledVector(rdir, Math.cos(a) * d).addScaledVector(tang, Math.sin(a) * d).addScaledVector(RN, (r() - .5) * 2.4);
      if (tmp.distanceTo(PC) < 2.2) tmp.addScaledVector(RN, 3);
      e3.set(r() * 6, r() * 6, r() * 6); q4.setFromEuler(e3); sc3.setScalar(Math.pow(r(), 2.6) * .9 + .03); m4.compose(tmp, q4, sc3); ice.setMatrixAt(i, m4);
    }
    ice.instanceMatrix.needsUpdate = true;
  }

  /* ---------- region B: a galaxy grown from the Hubble M101 photo, Webb nebulae ---------- */
  const PTV = `attribute float size; uniform float uScale,uGain,uNear; varying vec3 vC;
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float z=-mv.z; float px=size*uScale/max(z,.001);
      float a=1.; if(px<1.6){ a=px*px/2.56; px=1.6; } if(px>64.){ a*=64./px; px=64.; } a*=smoothstep(uNear*.2,uNear,z); vC=color*uGain*a; gl_PointSize=px; }`;
  const PTF = `varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; float r2=dot(d,d)*4.; if(r2>1.) discard; float a=exp(-r2*3.6)-.027; gl_FragColor=vec4(vC*max(a,0.),0.); }`;
  const ptMats = [];
  function ptMat(gain, near) { const u = { uScale: { value: 500 }, uGain: { value: gain }, uNear: { value: near } }; ptMats.push(u); return addB(new T.ShaderMaterial({ uniforms: u, vertexColors: true, vertexShader: PTV, fragmentShader: PTF })); }
  function pixels(img, maxW) { const c = document.createElement('canvas'), s = Math.min(1, maxW / img.width); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; }
  const lin = v => Math.pow(v / 255, 2.2);
  function cloudFrom(img, n, place, maxW, seed) {
    const { w, h, d } = pixels(img, maxW || 640), r = rng(seed || 3), P = new Float32Array(n * 3), C = new Float32Array(n * 3), Z = new Float32Array(n); let k = 0, tries = 0;
    while (k < n && tries < n * 60) {
      tries++; const x = r() * w, y = r() * h, i = ((y | 0) * w + (x | 0)) * 4, cr = lin(d[i]), cg = lin(d[i + 1]), cb = lin(d[i + 2]), L = .2126 * cr + .7152 * cg + .0722 * cb;
      const o = place(x / w, y / h, L, r, w, h); if (!o) continue;
      P[k * 3] = o[0]; P[k * 3 + 1] = o[1]; P[k * 3 + 2] = o[2]; const nm = o[4] ? 1 : 1 / Math.max(L, .02); C[k * 3] = Math.min(cr * nm, 4) * o[5]; C[k * 3 + 1] = Math.min(cg * nm, 4) * o[5]; C[k * 3 + 2] = Math.min(cb * nm, 4) * o[5]; Z[k] = o[3]; k++;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P.subarray(0, k * 3), 3)); g.setAttribute('color', new T.BufferAttribute(C.subarray(0, k * 3), 3)); g.setAttribute('size', new T.BufferAttribute(Z.subarray(0, k), 1)); return g;
  }
  const gauss = r => (r() + r() + r() + r() - 2) * .866;
  const galaxy = new T.Group(); galaxy.rotation.set(.12, 0, -.08); GB.add(galaxy);
  const photoU = [];
  function photoMat(t, gain, round) { const u = { tMap: { value: t }, uG: { value: gain }, uOp: { value: 1 }, uRound: { value: round ? 1 : 0 } }; photoU.push(u);
    return addB(new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D tMap; uniform float uG,uOp,uRound; varying vec2 vUv; void main(){ vec3 c=texture(tMap,vUv).rgb; vec2 q=abs(vUv-.5)*2.;
        float m=mix((1.-smoothstep(.5,1.,q.x))*(1.-smoothstep(.5,1.,q.y))*(1.-smoothstep(.8,1.12,length(vUv-.5)*2.)),1.-smoothstep(.55,.98,length(vUv-.5)*2.),uRound); float L=dot(c,vec3(.3,.59,.11)); m*=smoothstep(.004,.05,L);
        gl_FragColor=vec4(c*m*uG*uOp,0.); }` })); }
  let galPhoto = null, galPts = null;
  when('m101', t => {
    if (!t) return;
    const a = t.image.width / t.image.height;
    galPhoto = new T.Mesh(new T.PlaneGeometry(GALR * 2.3 * a, GALR * 2.3), photoMat(t, .9, true)); galPhoto.rotation.x = -Math.PI / 2; galaxy.add(galPhoto);
    const n = LOW ? 70000 : 200000;
    const g = cloudFrom(t.image, n, (u, v, L, r) => {
      const X = (u - .5) * a * 2, Y = (v - .5) * 2, rr = Math.hypot(X, Y); if (rr > 1.05) return null;
      const p = Math.pow(clamp((L - .006) * 7, 0, 1), .85) * (1 - ss((rr - .85) / .2)); if (r() > p) return null;
      const star = r() < .6, bul = Math.exp(-rr * rr / .018);
      const y = gauss(r) * GALR * (.012 + .09 * bul) * (star ? 1.4 : 1);
      return [X * GALR * 1.15, y, Y * GALR * 1.15, star ? r() * 2.2 + .9 : r() * 30 + 26, 0, star ? 1.1 : .09];
    }, 720, 5);
    galPts = new T.Points(g, ptMat(.16, 30)); galPts.frustumCulled = false; galaxy.add(galPts);
  });
  const nebs = [];
  function nebula(key, pos, H, face, gain) {
    when(key, t => {
      if (!t) return; const a = t.image.width / t.image.height, grp = new T.Group(); grp.position.copy(pos); grp.lookAt(face); GB.add(grp);
      const plane = new T.Mesh(new T.PlaneGeometry(H * a, H), photoMat(t, gain, false)); plane.renderOrder = -1; grp.add(plane);
      const g = cloudFrom(t.image, LOW ? 30000 : 90000, (u, v, L, r) => {
        const q = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2; if (q > .96) return null; const p = clamp((L - .03) * 2.5, 0, 1) * (1 - ss((q - .7) / .26)); if (r() > p * .85) return null;
        const star = L > .45 && r() < .7;
        return [(u - .5) * H * a, (.5 - v) * H, (star ? gauss(r) * H * .2 : gauss(r) * H * .06), star ? 1.4 + r() * 2.6 : 40 + r() * 50, 0, star ? 1.2 : .05];
      }, 640, key.length);
      const pts = new T.Points(g, ptMat(.2, 40)); pts.frustumCulled = false; grp.add(pts); nebs.push(grp); grp.userData.key = key;
    });
  }
  nebula('pil', PILP, 2000, V(-700, -440, -1950).add(V(250, 60, 1500)).multiplyScalar(.5).add(V(0, 0, 900)), .95);
  nebula('cli', CLIP, 2300, CLIP.clone().add(V(-450, -20, 2800)), .9);
  when('m51', t => { if (!t) return; const a = t.image.width / t.image.height, m = new T.Mesh(new T.PlaneGeometry(1500 * a, 1500), photoMat(t, .7, true)); m.position.set(-2600, 1400, -9000); m.lookAt(0, 0, 0); GB.add(m); });

  /* ---------- dust: tiny grains near the ship give a sense of speed ---------- */
  const ND = LOW ? 900 : 2200, dP = new Float32Array(ND * 3); { const r = rng(4); for (let i = 0; i < ND * 3; i++) dP[i] = r(); }
  const dG = new T.BufferGeometry(); dG.setAttribute('position', new T.BufferAttribute(dP, 3));
  const dustU = { uCam: { value: V(0, 0, 0) }, uBox: { value: 40 }, uScale: { value: 500 }, uG: { value: .5 } };
  const dust = new T.Points(dG, addB(new T.ShaderMaterial({
    uniforms: dustU,
    vertexShader: `uniform vec3 uCam; uniform float uBox,uScale; varying float vA; void main(){ vec3 p=mod(position*uBox-uCam+.5*uBox,uBox)-.5*uBox+uCam; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
      float z=-mv.z; float px=uBox*.0016*uScale/max(z,.001); vA=(1.-smoothstep(.3*uBox,.5*uBox,length(p-uCam)))*smoothstep(.0,.03*uBox,z)*min(1.,px*px/2.); gl_PointSize=clamp(px,1.,3.5); }`,
    fragmentShader: `uniform float uG; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float a=1.-smoothstep(.15,.5,length(d)); gl_FragColor=vec4(vec3(.85,.88,1.)*a*vA*uG,0.); }`
  }))); dust.frustumCulled = false; scene.add(dust);

  /* ---------- post: bloom, lens flare, letterbox (near rocks fly over it), film grain ---------- */
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, samples: LOW ? 0 : 4 });
  const NBL = 6, BL = []; for (let i = 0; i < NBL; i++) BL.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }));
  const downU = { tS: { value: null }, uPx: { value: new T.Vector2() }, uThr: { value: 0 } }, upU = { tS: { value: null }, uPx: { value: new T.Vector2() } };
  const downM = new T.ShaderMaterial({ uniforms: downU, depthTest: false, depthWrite: false, vertexShader: FSQ,
    fragmentShader: `uniform sampler2D tS; uniform vec2 uPx; uniform float uThr; varying vec2 vU; void main(){ vec2 h=uPx;
      vec3 c=texture(tS,vU).rgb*4.+texture(tS,vU-h).rgb+texture(tS,vU+h).rgb+texture(tS,vU+vec2(h.x,-h.y)).rgb+texture(tS,vU-vec2(h.x,-h.y)).rgb; c/=8.;
      if(uThr>0.){ float l=max(c.r,max(c.g,c.b)); float k=clamp(l-uThr+.5,0.,1.); k=k*k*.5; c*=max(l-uThr,k)/max(l,1e-4); c=min(c,vec3(60.)); }
      gl_FragColor=vec4(c,1.); }` });
  const upM = new T.ShaderMaterial({ uniforms: upU, depthTest: false, depthWrite: false, vertexShader: FSQ, blending: T.AdditiveBlending, transparent: true,
    fragmentShader: `uniform sampler2D tS; uniform vec2 uPx; varying vec2 vU; void main(){ vec2 h=uPx;
      vec3 c=texture(tS,vU+vec2(-h.x*2.,0.)).rgb+texture(tS,vU+vec2(-h.x,h.y)).rgb*2.+texture(tS,vU+vec2(0.,h.y*2.)).rgb+texture(tS,vU+vec2(h.x,h.y)).rgb*2.
        +texture(tS,vU+vec2(h.x*2.,0.)).rgb+texture(tS,vU+vec2(h.x,-h.y)).rgb*2.+texture(tS,vU+vec2(0.,-h.y*2.)).rgb+texture(tS,vU+vec2(-h.x,-h.y)).rgb*2.;
      gl_FragColor=vec4(c/12.,1.); }` });
  const blScene = new T.Scene(), blQ = new T.Mesh(new T.PlaneGeometry(2, 2), downM); blQ.frustumCulled = false; blScene.add(blQ);
  function bloom() {
    let src = rt;
    for (let i = 0; i < NBL; i++) { blQ.material = downM; downU.tS.value = src.texture; downU.uPx.value.set(1 / src.width, 1 / src.height); downU.uThr.value = i === 0 ? .85 : 0; R.setRenderTarget(BL[i]); R.render(blScene, fsCam); src = BL[i]; }
    blQ.material = upM; for (let i = NBL - 1; i > 0; i--) { upU.tS.value = BL[i].texture; upU.uPx.value.set(.5 / BL[i].width, .5 / BL[i].height); R.setRenderTarget(BL[i - 1]); R.render(blScene, fsCam); }
  }
  const postU = { tB: { value: BL[0].texture }, tS: { value: rt.texture }, uA: { value: 1 }, uWarp: { value: 0 }, uFlash: { value: 0 }, uDark: { value: 0 }, uT: { value: 0 }, uBar: { value: .06 }, uSunP: { value: V(0, 0, 0) }, uX: { value: 1 } };
  const postM = new T.ShaderMaterial({
    uniforms: postU, depthTest: false, depthWrite: false, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `uniform sampler2D tS,tB; uniform float uA,uWarp,uFlash,uDark,uT,uBar,uX; uniform vec3 uSunP; varying vec2 vU;
      vec3 RRT(vec3 v){ vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
        const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); c*=1./.6; c=I*c; c=RRT(c); c=O*c; return clamp(c,0.,1.); }
      vec3 srgb(vec3 c){ return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }
      void main(){ vec2 uv=vU; vec2 o=(uv-.5)*(.0008+uWarp*.011);
        vec4 s0=texture(tS,uv); vec3 c=vec3(texture(tS,uv+o).r,s0.g,texture(tS,uv-o).b);
        c+=texture(tB,uv).rgb*.32;
        if(uSunP.z>0.){ vec2 d=(uv-uSunP.xy)*vec2(uA,1.); float st=exp(-abs(d.y)*110.)*exp(-abs(d.x)*1.6);
          c+=vec3(.5,.68,1.)*st*uSunP.z*.9;
          vec2 ax=vec2(.5)-uSunP.xy;
          for(int i=1;i<6;i++){ float k=float(i)*.42; vec2 gp=uSunP.xy+ax*k*1.6; float gr=.018+.025*float(i%3); float g=1.-smoothstep(gr*.5,gr,length((uv-gp)*vec2(uA,1.)));
            c+=(i%2==0?vec3(1.,.55,.25):vec3(.35,.6,1.))*g*.045*uSunP.z; }
          c+=vec3(1.,.8,.6)*exp(-length(d)*9.)*.35*uSunP.z; }
        c=srgb(aces(c*uX));
        float bar=step(vU.y,uBar)+step(1.-uBar,vU.y); c=mix(c,c*clamp(s0.a,0.,1.),min(bar,1.));
        float v=length((vU-.5)*vec2(uA,1.)); c*=mix(1.,smoothstep(1.2,.2,v),.5);
        c+=(fract(sin(dot(vU*(uT+1.),vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
        c=mix(c,vec3(1.),uFlash); c*=1.-uDark; gl_FragColor=vec4(c,1.); }`
  });
  const postScene = new T.Scene(); const postQ = new T.Mesh(new T.PlaneGeometry(2, 2), postM); postQ.frustumCulled = false; postScene.add(postQ);

  /* ---------- off-axis window camera (mouse, phone tilt or your head moves the eye) ---------- */
  let W = 1, H = 1, hh = 1, hw = 1, fovY = 50;
  function resize() {
    W = innerWidth; H = innerHeight; R.setPixelRatio(PR); R.setSize(W, H, false);
    const dw = Math.round(W * R.getPixelRatio()), dh = Math.round(H * R.getPixelRatio());
    rt.setSize(dw, dh); let bw = dw, bh2 = dh; BL.forEach(b => { bw = Math.max(2, bw >> 1); bh2 = Math.max(2, bh2 >> 1); b.setSize(bw, bh2); }); const bs = LOW ? .42 : .55; bhRT.setSize(Math.max(4, Math.round(dw * bs)), Math.max(4, Math.round(dh * bs)));
    fovY = W / H < .8 ? 64 : 48; postU.uA.value = W / H; postU.uBar.value = W / H < .8 ? .0 : .055;
    const sc = dh / 2 / Math.tan(fovY * Math.PI / 360); ptMats.forEach(u => u.uScale.value = sc); dustU.uScale.value = sc;
  }
  const EYE = V(0, 0, 0), rgt = V(0, 0, 0), upv = V(0, 0, 0);
  function frustum(Dw) {
    hh = Dw * Math.tan(fovY * Math.PI / 360); hw = hh * W / H; const k = cam.near / Dw;
    const sh = W / H < .8 ? -hh * .42 : 0; // on a phone the card sits at the bottom, so the subject moves up
    cam.projectionMatrix.makePerspective((-hw - EYE.x) * k, (hw - EYE.x) * k, (hh + sh - EYE.y) * k, (-hh + sh - EYE.y) * k, cam.near, cam.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  resize(); addEventListener('resize', () => setTimeout(resize, 60));

  /* ---------- per-frame ---------- */
  const cP = V(0, 0, 0), cL = V(0, 0, 0), prev = V(0, 0, 0), vel = V(0, 0, 0), sp = V(0, 0, 0);
  let last = 0, run = false, ft = .016, fn = 0, prevReg = 'A';
  const NEAR = { A: .05, B: .5, C: .01 }, FAR = { A: 30000, B: 40000, C: 1000 }, DW = { A: 6, B: 60, C: 1.6 }, BOX = { A: 40, B: 380, C: 1 }, SPD = { A: 25, B: 140, C: 3 };
  function shake(t) { return (t > -3.2 && t < 7 ? (t < 0 ? (t + 3.2) / 3.2 * .8 : 1 - t / 7) * 1 : 0) + (t > 162 && t < 167 ? ss((t - 162) / 1.5) * ss((167 - t) / 1.5) * .6 : 0) + (t > 175 && t < 184.5 ? ss((t - 175) / 2) * .9 : 0); }
  function frame(now, force) {
    const dt = last ? Math.min(.05, Math.max(0, now - last) / 1000) : .016; last = now;
    if (!force) step(dt);
    const t = S.state === 'play' ? S.t : -4 + Math.sin(now / 4000) * .6 - .6, reg = region(t), tt = now / 1000;
    // adaptive quality
    ft = ft * .96 + dt * .04; if (++fn > 100 && ft > .034 && PR > .7) { PR = Math.max(.7, PR - .2); fn = 0; ft = .022; resize(); }
    // camera
    if (reg === 'C') bhPath(t, cP, cL); else { const K = reg === 'A' ? KA : W / H < .8 ? KBm : KB; herm(K, t, 1, cP); herm(K, t, 2, cL); }
    const shk = shake(t), sd = reg === 'A' ? .02 : .12;
    if (shk > 0) cL.add(tmp.set(Math.sin(tt * 37) + Math.sin(tt * 23.7), Math.sin(tt * 31.3) + Math.cos(tt * 19.1), Math.cos(tt * 27.9)).multiplyScalar(shk * sd * cP.distanceTo(cL) * .02));
    cam.near = NEAR[reg]; cam.far = FAR[reg];
    cam.position.copy(cP); cam.up.set(0, 1, 0);
    if (reg === 'A' && t > 156 && t < 172) cam.up.set(Math.sin(ss((t - 156) / 9) * .5 - ss((t - 165) / 7) * .5) * 1, 1, 0).normalize();
    if (reg === 'B' && t > 186 && t < 214) cam.up.set(Math.sin(ss((t - 186) / 10) * .6 - ss((t - 200) / 14) * .6), 1, 0).normalize();
    cam.lookAt(cL); cam.updateMatrixWorld();
    // eye: mouse / tilt / head
    const tx = head.on ? head.x : eyeIn.x * .35 + Math.sin(tt * .37) * .08, ty = head.on ? head.y : eyeIn.y * .25 + Math.sin(tt * .29) * .05;
    eye.x += (tx - eye.x) * (head.on ? .25 : .05); eye.y += (ty - eye.y) * (head.on ? .25 : .05);
    const Dw = DW[reg] * (reg === 'C' ? clamp(cP.length() / 15, .6, 4) : 1);
    hh = Dw * Math.tan(fovY * Math.PI / 360); hw = hh * W / H;
    EYE.set(eye.x * hw * .42, eye.y * hh * .42, 0);
    rgt.setFromMatrixColumn(cam.matrixWorld, 0); upv.setFromMatrixColumn(cam.matrixWorld, 1);
    cam.position.addScaledVector(rgt, EYE.x).addScaledVector(upv, EYE.y); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    frustum(Dw);
    // speed
    if (reg !== prevReg) { prev.copy(cP); vel.set(0, 0, 0); prevReg = reg; }
    sp.subVectors(cP, prev); prev.copy(cP); if (dt > 0 && sp.length() < 5000) vel.lerp(sp.multiplyScalar(1 / dt), .15);
    const speedN = clamp(vel.length() / SPD[reg], 0, 3);
    // regions
    GA.visible = reg === 'A'; GB.visible = reg === 'B'; dust.visible = reg !== 'C';
    skyU.uRot.value = ROT[reg]; skyU.uE.value = SKYE[reg]; skyU.uMode.value = reg === 'C' ? 1 : 0; skyU.uT.value = tt % 1000;
    skyU.uInvP.value.copy(cam.projectionMatrixInverse); skyU.uCamW.value.copy(cam.matrixWorld);
    dustU.uCam.value.copy(cam.position); dustU.uBox.value = BOX[reg]; dustU.uG.value = .25 + speedN * .45;
    // wormhole: lens from far, then the tunnel
    skyU.uWH.value.w = 0; skyU.uTun.value = 0; let tun = 0;
    if (reg === 'A' && t > 150) {
      tmp.subVectors(WHP, cam.position); const dist = tmp.length();
      if (dist > WHR * 1.02 && t < 177.6) { skyU.uWH.value.set(tmp.x, tmp.y, tmp.z, WHR); skyU.uRotB.value = ROT.B; skyU.uEB.value = 1.6; }
      if (t > 176.8) { tun = ss((t - 176.8) / .9); skyU.uTun.value = tun; skyU.uTunP.value = clamp((t - 177.5) / 6.5, 0, 1); skyU.uAx.value.subVectors(cL, cP).normalize(); }
    }
    // planets turn, clouds drift
    earthU.uT.value = tt; earth.rotation.y = .9 + tt * .004; moon.rotation.y = 2.2 + tt * .002; mars.rotation.y = 4 + tt * .006; jup.rotation.y = 1.3 + tt * .01; sat.rotation.y = tt * .008;
    const beltOn = reg === 'A' && t > 66 && t < 132; belts.forEach(b => b.visible = beltOn); heroes.forEach(h => { h.visible = beltOn; h.rotation.x += h.userData.w.x * dt; h.rotation.y += h.userData.w.y * dt; });
    if (beltOn) { const cnt = [0, 0, 0, 0]; for (const b of bd) { e3.set(b.r.x + b.w.x * tt, b.r.y + b.w.y * tt, b.r.z + b.w.z * tt); q4.setFromEuler(e3); sc3.setScalar(b.s); m4.compose(b.p, q4, sc3); belts[b.k].setMatrixAt(cnt[b.k]++, m4); } belts.forEach((b, i) => { b.count = cnt[i]; b.instanceMatrix.needsUpdate = true; }); }
    ice.visible = reg === 'A' && t > 150 && t < 175 && cP.distanceTo(PC) < 175;
    moon.visible = reg === 'A' && t < 70; mars.visible = reg === 'A' && t > 30 && t < 110; marsAtm.visible = mars.visible; jup.visible = reg === 'A' && t > 98; sat.visible = ring.visible = reg === 'A' && t > 134;
    jup.userData.u.uE.value = ss((t - 98) / 8); sat.userData.u.uE.value = ss((t - 134) / 8); mars.userData.u.uE.value = ss((t - 30) / 6); ringU.uE.value = ss((t - 134) / 8);
    galaxy.rotation.y = tt * .004; galaxy.visible = t < 214; nebs.forEach(n => n.visible = n.userData.key === 'pil' ? t > 200 && t < 240 : t > 214);
    if (galPhoto) photoU[0].uOp.value = ss((Math.abs(cam.position.y) - 60) / 700) * .85 + .15;
    // black hole
    let bh = 0;
    if (reg === 'C') { bhU.uP.value.copy(cam.position); bhU.uT.value = tt; bh = clamp(1 - (cP.length() - 15) / 70, 0, 1); }
    // sun flare
    postU.uSunP.value.z = 0;
    if (reg === 'A') {
      tmp.copy(SUNP).applyMatrix4(cam.matrixWorldInverse);
      if (tmp.z < 0) {
        let vis = 1; const dS = tmp2.subVectors(SUNP, cam.position).normalize(), sunAng = 170 / SUNP.distanceTo(cam.position);
        for (const [c, r] of OCC) { const oc = tmp.subVectors(c, cam.position), dd = oc.length(); if (dd < r) { vis = 0; break; } const ang = Math.acos(clamp(oc.dot(dS) / dd, -1, 1)), pr = Math.asin(clamp(r / dd, 0, 1)); vis = Math.min(vis, clamp((ang - pr) / sunAng * .5 + .5, 0, 1)); }
        tmp.copy(SUNP).project(cam); if (Math.abs(tmp.x) < 1.6 && Math.abs(tmp.y) < 1.6) postU.uSunP.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, vis * (1 - ss((Math.max(Math.abs(tmp.x), Math.abs(tmp.y)) - 1) / .6)));
      }
    }
    // transitions
    const fl = Math.max(0, 1 - Math.abs(t - 184) / .5) * .95 + (t > 176.9 && t < 177.6 ? .25 * ss((t - 176.9) / .35) * ss((177.6 - t) / .35) : 0);
    postU.uFlash.value = Math.min(1, fl + S.flash * .6);
    postU.uDark.value = (t > 246.5 && t < 250 ? ss((t - 246.5) / 3.5) : 0) + (t >= 250 && t < 253 ? 1 - ss((t - 250) / 3) : 0);
    postU.uWarp.value = clamp(speedN * .05 + tun * 1.2, 0, 1.6); postU.uT.value = tt % 100; postU.uX.value = 1;
    // draw
    if (reg === 'C') { R.setRenderTarget(bhRT); R.render(bhScene, fsCam); }
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(scene, cam);
    bloom(); R.setRenderTarget(null); R.clear(); R.render(postScene, fsCam);
    hud(dt);
    // sound
    let near = 1e9; if (reg === 'A') for (const [c, r] of OCC) near = Math.min(near, c.distanceTo(cP) - r);
    if (reg === 'A' && beltOn) for (const h of heroes) near = Math.min(near, h.position.distanceTo(cP) - h.scale.x * 1.3);
    if (reg === 'A' && t > 160 && t < 168) near = Math.min(near, Math.abs(tmp.subVectors(cP, PC).dot(RN)));
    const whoosh = reg === 'A' ? clamp(vel.length() / Math.max(near, .5) / 6, 0, 1) : clamp(speedN * .3, 0, .6);
    auTick({ rumble: S.state === 'play' && t > -3.5 && t < 9 ? (t < 0 ? .3 + (t + 3.5) * .2 : 1.1 - t / 9) : speedN * .08, whoosh, tun, bh });
  }
  function tick(now) { if (!S.on) { run = false; last = 0; return; } requestAnimationFrame(tick); try { frame(now); } catch (e) { console.warn(e); } }
  E.reset = () => { vel.set(0, 0, 0); prevReg = ''; };
  E.wake = () => { if (run) return; run = true; last = 0; requestAnimationFrame(tick); };
  E.frame = t => { S.t = t; frame(performance.now(), true); };
  window.RIDE = { S, E, seek, R, scene, cam };
  // compile everything before the visitor launches
  await new Promise(r => setTimeout(r, 30));
  frustum(6); R.compile(scene, cam); R.compile(bhScene, fsCam); R.compile(postScene, fsCam);
  S.gl = true; shadersReady = true; progress();
  if (S.on) E.wake();
  clearTimeout(restTimer); Object.keys(TX).filter(k => !TX[k][2]).forEach(load);
}
