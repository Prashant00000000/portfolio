// VIEW MY WORKFLOW: a self-driving ride through real space imagery, narrated by a captain.
// Earth orbit (ISS, Hubble, satellites), the Moon, Mars, the asteroid belt, a dive into Jupiter's clouds, Saturn's rings,
// Uranus, Neptune, a visitor, a wormhole, Webb nebulae, our galaxy (built from Hubble's M101), a ray-traced black hole,
// the Hubble Ultra Deep Field in 3D, the cosmic web, and an imagined multiverse.
// The page's own data (journey, skills, projects, contact) is shown on the way.
import * as T from './vendor/three.module.min.js';
import { makeOrbit } from './ride-orbit.js?v=3';
import { makeBang, makeNova } from './ride-fx.js?v=1';

// where the visitor is: guessed only from the browser's own time zone (or language), never sent anywhere
const HOME = (() => {
  const C = { IN: ['India', 21, 79], PK: ['Pakistan', 30, 70], BD: ['Bangladesh', 23.7, 90.4], NP: ['Nepal', 28, 84], LK: ['Sri Lanka', 7.8, 80.7], AE: ['the UAE', 24, 54.4], SA: ['Saudi Arabia', 24, 45], QA: ['Qatar', 25.3, 51.2],
    KW: ['Kuwait', 29.3, 47.7], OM: ['Oman', 21, 57], BH: ['Bahrain', 26, 50.5], IR: ['Iran', 32, 53], IQ: ['Iraq', 33, 44], TR: ['Turkey', 39, 35], IL: ['Israel', 31.5, 34.9], EG: ['Egypt', 27, 30.5], NG: ['Nigeria', 9, 8],
    KE: ['Kenya', .5, 37.9], ZA: ['South Africa', -29, 25], GH: ['Ghana', 7.9, -1], ET: ['Ethiopia', 9, 39], MA: ['Morocco', 32, -6], GB: ['the United Kingdom', 53, -1.5], IE: ['Ireland', 53.3, -8], FR: ['France', 46.5, 2.5],
    DE: ['Germany', 51, 10], NL: ['the Netherlands', 52.2, 5.5], BE: ['Belgium', 50.6, 4.6], ES: ['Spain', 40, -3.7], PT: ['Portugal', 39.5, -8], IT: ['Italy', 42.8, 12.5], CH: ['Switzerland', 46.8, 8.2], AT: ['Austria', 47.5, 14.5],
    SE: ['Sweden', 62, 15], NO: ['Norway', 61, 9], DK: ['Denmark', 56, 10], FI: ['Finland', 63, 26], PL: ['Poland', 52, 19.4], CZ: ['Czechia', 49.8, 15.5], RO: ['Romania', 45.9, 25], GR: ['Greece', 39, 22], UA: ['Ukraine', 49, 32],
    RU: ['Russia', 56, 40], US: ['the United States', 39, -98], CA: ['Canada', 50, -95], MX: ['Mexico', 23, -102], BR: ['Brazil', -12, -50], AR: ['Argentina', -34, -64], CL: ['Chile', -33, -71], CO: ['Colombia', 4, -73],
    PE: ['Peru', -10, -76], AU: ['Australia', -26, 134], NZ: ['New Zealand', -41, 174], JP: ['Japan', 36, 138], KR: ['South Korea', 36.5, 127.9], CN: ['China', 34, 108], HK: ['Hong Kong', 22.3, 114.2], TW: ['Taiwan', 23.7, 121],
    SG: ['Singapore', 1.35, 103.8], MY: ['Malaysia', 3.5, 102], ID: ['Indonesia', -7, 110], TH: ['Thailand', 15, 101], VN: ['Vietnam', 16, 107], PH: ['the Philippines', 12.5, 122] };
  const Z = { Kolkata: 'IN', Calcutta: 'IN', Karachi: 'PK', Dhaka: 'BD', Kathmandu: 'NP', Katmandu: 'NP', Colombo: 'LK', Dubai: 'AE', Riyadh: 'SA', Qatar: 'QA', Kuwait: 'KW', Muscat: 'OM', Bahrain: 'BH', Tehran: 'IR', Baghdad: 'IQ',
    Istanbul: 'TR', Jerusalem: 'IL', Tel_Aviv: 'IL', Cairo: 'EG', Lagos: 'NG', Nairobi: 'KE', Johannesburg: 'ZA', Accra: 'GH', Addis_Ababa: 'ET', Casablanca: 'MA', London: 'GB', Dublin: 'IE', Paris: 'FR', Berlin: 'DE',
    Amsterdam: 'NL', Brussels: 'BE', Madrid: 'ES', Lisbon: 'PT', Rome: 'IT', Zurich: 'CH', Vienna: 'AT', Stockholm: 'SE', Oslo: 'NO', Copenhagen: 'DK', Helsinki: 'FI', Warsaw: 'PL', Prague: 'CZ', Bucharest: 'RO', Athens: 'GR',
    Kiev: 'UA', Kyiv: 'UA', Moscow: 'RU', New_York: 'US', Chicago: 'US', Denver: 'US', Los_Angeles: 'US', Phoenix: 'US', Anchorage: 'US', Detroit: 'US', Honolulu: 'US', Indianapolis: 'US', Boise: 'US',
    Toronto: 'CA', Vancouver: 'CA', Edmonton: 'CA', Winnipeg: 'CA', Halifax: 'CA', Montreal: 'CA', Regina: 'CA', St_Johns: 'CA', Mexico_City: 'MX', Monterrey: 'MX', Tijuana: 'MX', Cancun: 'MX',
    Sao_Paulo: 'BR', Fortaleza: 'BR', Recife: 'BR', Manaus: 'BR', Bahia: 'BR', Buenos_Aires: 'AR', Santiago: 'CL', Bogota: 'CO', Lima: 'PE', Sydney: 'AU', Melbourne: 'AU', Brisbane: 'AU', Perth: 'AU', Adelaide: 'AU',
    Darwin: 'AU', Hobart: 'AU', Auckland: 'NZ', Tokyo: 'JP', Seoul: 'KR', Shanghai: 'CN', Chongqing: 'CN', Urumqi: 'CN', Hong_Kong: 'HK', Taipei: 'TW', Singapore: 'SG', Kuala_Lumpur: 'MY', Jakarta: 'ID',
    Bangkok: 'TH', Ho_Chi_Minh: 'VN', Saigon: 'VN', Manila: 'PH' };
  let k = '';
  try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; k = Z[tz.split('/').pop()] || ''; } catch (e) {}
  if (!k) { const m = /-([A-Z]{2})\b/.exec(navigator.language || ''); if (m && C[m[1]]) k = m[1]; }
  const c = C[k] || C.IN; return { known: !!C[k], name: c[0], lat: c[1], lon: c[2], short: c[0].replace(/^the /, '') };
})();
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
  { id: 'liftoff', n: 'Lift-off', t: -16 },
  { id: 'journey', n: 'The Journey', t: 20 },
  { id: 'skills', n: 'The Arsenal', t: 78 },
  { id: 'recognition', n: 'The Giants', t: 124 },
  { id: 'outer', n: 'Edge of the System', t: 180.5 },
  { id: 'projects', n: 'The Builds', t: 218 },
  { id: 'blackhole', n: 'Event Horizon', t: 286 },
  { id: 'cosmos', n: 'Billions of Galaxies', t: 316 },
  { id: 'contact', n: 'The Multiverse', t: 352 }
];
const END = 396;
const PACE = [[-99, 1], [12, 1], [14, 2], [19, 2], [21, 2], [76, 2], [79, 1.4], [122, 1.4], [125, 1.55], [179, 1.55], [181, 1.7], [188, 1.7], [190, 1.4], [196, 1.4], [197.5, 1.1], [203.5, 1.1], [205, 1.3], [216, 1.3], [219, 1.35], [284, 1.35], [287, 1.3], [314, 1.3], [317, 1.6], [350, 1.6], [353, 1.3], [366, 1.3], [368, 1], [1e7, 1]];
function paceAt(t) { for (let i = 1; i < PACE.length; i++) if (t < PACE[i][0]) { const a = PACE[i - 1], b = PACE[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return 1; }
function realDur(a, b) { let s = 0; for (let t = a; t < b; t += .1) s += Math.min(.1, b - t) / paceAt(t); return s; }
const SPEEDS = [.5, 1, 1.5, 2, 3, 4, 8];
// the ride's clock -> which scene is on screen and that scene's own clock
// A solar system · J inside Jupiter · O outer planets · B Milky Way · C black hole · D galaxies and the cosmic web · M multiverse
const SEG = [[-99, 137.5, 'A', -99, 137.5], [137.5, 152.5, 'J', 0, 15], [152.5, 180.5, 'A', 141, 169], [180.5, 218, 'O', 0, 37.5], [218, 286, 'B', 0, 68], [286, 316, 'C', 0, 30], [316, 352, 'D', 0, 36], [352, 1e7, 'M', 0, 1e7 - 352]];
function segAt(g) { for (const s of SEG) if (g < s[1]) return [s[2], s[3] + (g - s[0]) * (s[4] - s[3]) / (s[1] - s[0])]; const s = SEG[SEG.length - 1]; return [s[2], g - s[0]]; }
const LOC = [
  [-99, 'Low Earth orbit · night over ' + HOME.name, 'Earth maps: NASA via Solar System Scope'], [-7, 'Orbital sunrise · 408 km up', 'Earth maps: NASA via Solar System Scope'], [0, 'International Space Station', 'Station modelled to real size and layout'], [12, 'Leaving Earth orbit', 'Earth maps: NASA via Solar System Scope'],
  [20, 'Leaving Earth for the Moon', 'Star map: NASA/Goddard SVS, ESA Gaia'], [25, 'Lunar flyby', 'Moon: NASA LRO camera and laser altimeter'],
  [34, 'Halley\'s Comet · cruising to Mars', 'Comet simulated: dust tail and blue ion tail'], [49, 'Cruising to Mars', 'Star map: NASA/Goddard SVS, ESA Gaia'], [56, 'Mars flyby', 'Mars map: NASA via Solar System Scope'],
  [74, 'Main asteroid belt', 'Between Mars and Jupiter · rocks simulated'], [121, 'Jupiter', 'Jupiter map: NASA Cassini via Solar System Scope'],
  [137.5, 'Inside Jupiter\'s clouds', 'Simulation'], [152.5, 'Climbing out of Jupiter', 'Jupiter map: NASA Cassini via Solar System Scope'],
  [155, 'Saturn · crossing the ring plane', 'Saturn maps: NASA Cassini via Solar System Scope'], [177.5, 'Warp drive', ''],
  [180.5, 'Uranus · the tilted ice giant', 'Uranus map: Solar System Scope, from NASA data'], [190.5, 'Neptune', 'Neptune map: Solar System Scope, from NASA data'],
  [197, 'Unidentified object', 'Fiction. Probably.'], [203.5, 'Edge of the solar system', 'The Sun is now just a bright star'],
  [206, 'Wormhole ahead', 'Gravitational lensing, ray traced'], [211.5, 'Inside the wormhole', ''],
  [218, 'Pillars of Creation · Eagle Nebula', 'Image: NASA, ESA, CSA, STScI (Webb)'], [235, 'Cosmic Cliffs · Carina Nebula', 'Image: NASA, ESA, CSA, STScI (Webb)'],
  [255, 'Rising above the galaxy', 'Galaxy built from the Hubble M101 image, a spiral like ours'],
  [286, 'Supermassive black hole', 'Light paths ray traced in real time · artist\'s simulation'],
  [316, 'Intergalactic space', 'Every dot is a galaxy · Hubble Ultra Deep Field: NASA, ESA, in 3D'], [330, 'The cosmic web', 'Simulated large-scale structure'],
  [366.9, 'A new beginning', 'Big Bang · simulation'], [345, 'The observable universe', 'Its edge glows with the oldest light (pattern simulated)'], [352, 'The multiverse', 'An idea, not an observation']
];
// the captain speaks (and the words are always shown as subtitles)
const NAR = [
  [-15.6, 'Ladies and gentlemen, may I have your attention, please.', 1],
  [-11, 'Welcome aboard, traveller from ' + HOME.name + '. This is your captain speaking. Please fasten your seatbelts. We are about to take a ride across the universe.'],
  [.6, 'This is the International Space Station, four hundred kilometres above the Earth.'],
  [5.8, 'Two astronauts are outside on a spacewalk. They are waving at us. Wave back!'],
  [11.6, 'That is the Hubble telescope. Thousands of satellites circle our planet. Next stop, the Moon.'],
  [24, 'The Moon. Three hundred and eighty-four thousand kilometres from home.'],
  [38.5, 'To our right, Halley\'s Comet. It comes back every seventy-six years.'],
  [50, 'Mars, the red planet. It has the tallest volcano in the solar system, Olympus Mons.'],
  [74, 'Hold on. We are entering the asteroid belt, between Mars and Jupiter.'],
  [121.5, 'Jupiter, the largest planet. More than one thousand three hundred Earths could fit inside it.'],
  [131, 'We are going in. There is no ground on Jupiter, only gas and clouds.'],
  [141, 'Jupiter has lightning too, deep inside these clouds.'],
  [149, 'Climbing out. Next, Saturn.'],
  [157, 'Saturn\'s rings are made mostly of ice. In many places they are only about ten metres thick.'],
  [176.3, 'Next, the outer planets. Engaging warp drive.'],
  [182, 'Uranus. An ice giant that rolls around the Sun on its side.'],
  [191, 'Neptune, the windiest planet. Winds of two thousand kilometres an hour.'],
  [197.3, 'Wait. What is that? Captain to crew: we are being watched.'],
  [202.6, 'And it is gone.'],
  [204.6, 'Behind us, the Sun is just a bright star now.'],
  [208.4, 'Ahead, a wormhole. Hold tight.'],
  [219, 'Welcome to the Milky Way, our galaxy. These are the Pillars of Creation, about six thousand five hundred light-years from Earth.'],
  [236, 'The Cosmic Cliffs of the Carina Nebula, where new stars are being born.'],
  [242.4, 'Warning. A giant star ahead is collapsing.'],
  [245.9, 'Supernova! Brace for the shockwave!'],
  [249.6, 'One exploding star can outshine its entire galaxy.'],
  [259, 'Now we rise above our galaxy. A hundred billion stars or more, and one of them is our Sun.'],
  [287, 'At the centre of our galaxy lives a supermassive black hole, about four million times the mass of the Sun.'],
  [298, 'Nothing escapes it, not even light. Near its edge, time itself slows down.'],
  [303.4, 'Tidal forces critical. Hold on!'],
  [309.5, 'We are crossing the event horizon.'],
  [317, 'We are outside our galaxy now. Every light you see is a whole galaxy.'],
  [329, 'Pulling back. Galaxies gather along giant threads called the cosmic web. Hundreds of billions of them.'],
  [341, 'This is the edge of what we can see: the observable universe, ninety-three billion light-years across.'],
  [353, 'Some scientists think our universe may be just one of many. A multiverse. Nobody has seen it, so this part is imagination.'],
  [364.5, 'Billions of universes. And all of them, held inside one circle.'],
  [366.1, 'And maybe, one day, it all begins again.'],
  [372, 'Thank you for flying with us. This is where my work begins. Let us build something real.']
].map(n => ({ t: n[0], s: n[1], chime: !!n[2], d: clamp(n[1].split(' ').length * .4 + 1.3, 3.4, 9) * paceAt(n[0]) }));
// sound effects on the ride's clock: thunder inside Jupiter, the visitor's hum and exit, the event horizon
const thunder = () => { ping(70, 28, 2.2, .8, 'triangle'); ping(140, 40, .5, .35, 'sawtooth'); };
const CUE = [6.1, 8.7, 9.6, 11.2].map(f => [137.5 + f + .25, thunder]).concat([
  [197.2, () => { ping(110, 440, 3.2, .16); ping(113, 452, 3.2, .1, 'triangle'); }], [199.5, () => ping(520, 500, 2.4, .12)],
  [202.7, () => { ping(1500, 60, .9, .3, 'sawtooth'); ping(800, 3000, .5, .12); }],
  [309.6, () => { ping(55, 18, 5, .7, 'sine'); ping(30, 20, 5, .5, 'triangle'); }], [316, () => ping(300, 1800, 2.4, .14)],
  [352, () => ping(220, 880, 3, .12)],
  [244.9, () => sfxRiser(.8, .9)], [245.7, () => sfxBoom(1)], [247.4, () => sfxBoom(1.25)],
  [366.2, () => sfxRiser(.7, 1)], [367.15, () => sfxBoom(1.3)]
]);
// the end: the multiverse collapses and a new universe is born behind the contact card
const FIN0 = 366.9;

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
  const rStep = 53 / (REC.length + 1);
  REC.forEach((r, i) => card(125 + i * rStep, 125 + (i + 1) * rStep - .6, '<small>The giants · ' + esc(r[0]) + '</small><h3 class="rd-h">' + esc(r[1]) + '</h3><p class="rd-k" data-d=".4">' + esc(r[2]) + '</p>' + (r[3] ? '<div class="rd-links rd-k" data-d=".7"><a href="' + esc(r[3]) + '" target="_blank" rel="noopener">Verify on Credly &#8599;</a></div>' : '')));
  const mi = REC.length;
  card(125 + mi * rStep, 177.6, '<small>By the numbers</small><div class="rd-stats rd-k" data-d=".2"><div><b>600+</b><span>DSA problems</span></div><div><b>8.2</b><span>CGPA</span></div><div><b>3</b><span>End-to-end projects</span></div><div><b>71%</b><span>Acceptance rate</span></div></div>');
  card(204, 211, '<small>Transit</small><h3 class="rd-h">Leaving the<br>solar system</h3><p class="rd-k" data-d=".4">Next: the projects I built, end to end.</p>');
  const keys = Object.keys(PROJECTS), pStep = 64 / Math.max(1, keys.length);
  keys.forEach((k, i) => {
    const P = PROJECTS[k], period = (P.meta || []).find(m => /20\d\d/.test(m)) || '';
    const stack = [...new Set((P.stack || []).flatMap(s => s[1]))].slice(0, 12);
    const feats = (P.feats || []).slice(0, 4).map((f, j) => '<li class="rd-k" data-d="' + (.5 + j * .15).toFixed(2) + '"><b>' + esc(f[0]) + ':</b> ' + esc(f[1]) + '</li>').join('');
    const stats = (P.stats || []).slice(0, 4).map(s => '<div><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>').join('');
    const links = (P.links || []).map(([label, key, solid]) => LK[key] ? '<a class="' + (solid ? 'pri' : '') + '" href="' + esc(LK[key]) + '" target="_blank" rel="noopener">' + esc(label) + '</a>' : '').join('');
    card(220 + i * pStep, 220 + (i + 1) * pStep - 2.2, '<small>The builds · ' + esc(P.n) + '/0' + keys.length + '</small><h3 class="rd-h rd-big">' + esc(P.name) + '</h3><div class="rd-s rd-k" data-d=".3">' + esc(P.sub) + (period ? ' · ' + esc(period) : '') + '</div><ul class="rd-feats">' + feats + '</ul>' + chips(stack, 1.1) + '<div class="rd-stats rd-k" data-d="1.9">' + stats + '</div><div class="rd-links rd-k" data-d="2.2">' + links + '<button type="button" data-pm="' + esc(k) + '">Full case study</button></div>', 'rd-wide');
  });
  card(289, 297.4, '<small>Final approach</small><h3 class="rd-h">Correct by design.<br>Reliable in production.</h3><p class="rd-k" data-d=".5">That is how I build. Thank you for riding along.</p>');
  const C = [['mailto:uprashant704@gmail.com', 'Email: uprashant704@gmail.com', 'pri'], ['https://wa.me/918923282551', 'WhatsApp'], [LK.resume, 'Resume'], [LK.linkedin, 'LinkedIn'], [LK.github, 'GitHub'], [LK.leetcode, 'LeetCode'], [LK.codolio, 'Codolio'], [LK.stayoraLive, 'Stayora live']];
  card(368, Infinity, '<small>End of the ride · Contact</small><h3 class="rd-h rd-big">Let\'s build<br>something real</h3><p class="rd-k" data-d=".4">Open to SDE roles and internships. Phone and WhatsApp: +91 89232 82551.</p><div class="rd-links rd-k" data-d=".7">' + C.filter(c => c[0]).map(c => '<a class="' + (c[2] || '') + '" href="' + esc(c[0]) + '" target="_blank" rel="noopener">' + esc(c[1]) + '</a>').join('') + '</div><div class="rd-pass rd-k" data-d=".9"><input type="text" maxlength="26" placeholder="Your name (optional)" aria-label="Your name for the boarding pass" autocomplete="off" spellcheck="false"><button type="button" data-act="pass">Get my boarding pass</button></div><div class="rd-end rd-k" data-d="1.1"><button type="button" data-act="again">Ride again &#8634;</button><button type="button" data-act="exit">Back to home</button></div>', 'rd-wide');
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
.rd-ctl{display:flex;gap:8px}.rd-vo .vs{display:none}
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
.rd-spd{display:flex;gap:2px;margin:0 6px;flex:none}.rd-spd button{font-family:var(--mono);font-size:10px;letter-spacing:.04em;color:#8c867e;background:none;border:1px solid transparent;border-radius:6px;padding:5px 6px;cursor:pointer;line-height:1}.rd-spd button:hover{color:#f1e9dc}.rd-spd button.on{color:#160a00;background:var(--a,#ff9a5c);font-weight:700}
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
.rd-rec .rd-dot{width:8px;height:8px;border-radius:50%;background:#ff4a3d;display:inline-block;box-shadow:0 0 6px #ff4a3d}.rd-rec .rt{font-variant-numeric:tabular-nums}.rd-rec.rec{border-color:#ff5a4d;color:#ffb0a8}.rd-rec.rec .rd-dot{animation:rdBl 1s steps(2,start) infinite}@keyframes rdBl{50%{opacity:.15}}
.rd-game{position:absolute;left:50%;top:calc(var(--bar) + 14px);transform:translateX(-50%);z-index:3;display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;padding:13px 20px;border-radius:14px;background:rgba(6,6,9,.62);border:1px solid rgba(255,154,92,.38);opacity:0;pointer-events:none;transition:opacity .35s;width:min(400px,88vw)}
.rd-game b{font-family:var(--disp);font-weight:900;text-transform:uppercase;font-size:clamp(20px,2.2vw,30px);letter-spacing:.02em;color:#fff;line-height:1}
.rd-game .gs{font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#d9d2c6}
.rd-game .gc{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--a,#ff9a5c)}.rd-game .gc i{font-style:normal;color:#fff}
.rd-game .gbar{display:block;width:100%;height:3px;background:rgba(255,255,255,.14);border-radius:2px;overflow:hidden}.rd-game .gbar u{display:block;height:100%;width:0;background:var(--a,#ff9a5c)}
.rd-game .gskip{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#d8d2c8;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.4);border-radius:8px;padding:6px 10px;cursor:pointer}
#ride.game .rd-game,#ride.gres .rd-game{opacity:1}#ride.game .rd-game{pointer-events:auto}#ride.gres .gskip,#ride.gres .gbar{display:none}#ride.game .rd-cards,#ride.game .rd-labs{opacity:0;pointer-events:none}#ride.game{touch-action:none;cursor:crosshair}
.rd-ret{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border:1.5px solid rgba(255,190,140,.7);border-radius:50%;z-index:2;pointer-events:none;opacity:0;transition:opacity .35s}.rd-ret::before{content:'';position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:#ffbe8c}#ride.game .rd-ret{opacity:1}
@media(max-width:760px){.rd-in{padding-top:52px}.rd-game{top:auto;bottom:calc(var(--bar) + 16px);padding:10px 14px;gap:5px}.rd-game .gs{font-size:9.5px;letter-spacing:.1em}}
.rd-go2{display:block;margin:12px auto 0;font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#f1e9dc;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.24);border-radius:10px;padding:11px 16px;cursor:pointer}.rd-go2:hover{border-color:var(--a,#ff9a5c);color:var(--a2,#ffbf85)}.rd-go2:disabled{opacity:.4;cursor:progress}
.rd-fast{position:absolute;left:50%;top:calc(var(--bar) + 12px);transform:translateX(-50%);z-index:3;display:none;align-items:center;gap:10px;font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#e9e2d6;background:rgba(0,0,0,.55);border:1px solid rgba(255,154,92,.45);border-radius:99px;padding:5px 5px 5px 14px;white-space:nowrap}.rd-fast button{font:inherit;letter-spacing:inherit;color:#160a00;background:var(--a,#ff9a5c);border:0;border-radius:99px;padding:6px 10px;cursor:pointer;font-weight:700}#ride.fast .rd-fast{display:flex}
.rd-pass{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.rd-pass input{flex:1 1 170px;min-width:0;font-family:var(--body,system-ui);font-size:13px;color:#fff;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.22);border-radius:9px;padding:10px 12px;outline:none}.rd-pass input:focus{border-color:var(--a,#ff9a5c)}
.rd-pass button{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;padding:10px 13px;border-radius:9px;border:1px solid var(--a,#ff9a5c);color:var(--a2,#ffbf85);background:rgba(255,154,92,.1);cursor:pointer;line-height:1.2}.rd-pass button:hover{background:var(--a,#ff9a5c);color:#160a00}
.rd-alert{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;box-shadow:inset 0 0 0 3px rgba(255,50,40,.9),inset 0 0 160px rgba(255,30,20,.5)}
.rd-alert div{position:absolute;left:50%;top:calc(var(--bar) + 16px);transform:translateX(-50%);text-align:center;font-family:var(--mono);color:#ff5a4d;background:rgba(24,0,0,.62);border:1px solid rgba(255,70,60,.75);border-radius:10px;padding:10px 18px;white-space:nowrap}
.rd-alert b{display:block;font-size:13px;letter-spacing:.2em;font-weight:700}.rd-alert span{display:block;margin-top:5px;font-size:11px;letter-spacing:.14em;color:#ffb0a8;text-transform:uppercase}
.rd-title{position:absolute;inset:0;display:grid;place-items:center;z-index:4;pointer-events:none;font-family:var(--disp);font-weight:900;text-transform:uppercase;font-size:clamp(40px,7vw,104px);letter-spacing:.05em;color:#fff;text-align:center;opacity:0;text-shadow:0 0 46px rgba(140,170,255,.55);padding:0 20px;line-height:.95}
.rd-title small{display:block;font-family:var(--mono);font-size:12px;letter-spacing:.42em;color:#9fb4ff;margin-bottom:18px;font-weight:400;text-shadow:none}
.rd-skip{position:absolute;right:20px;bottom:calc(var(--bar) + 16px);z-index:5;display:none;font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#d8d2c8;border:1px solid rgba(255,255,255,.22);background:rgba(0,0,0,.45);border-radius:9px;padding:9px 13px;cursor:pointer}
#ride.banging .rd-skip{display:block}#ride.banging .rd-ch,#ride.banging .rd-loc,#ride.banging .rd-bar,#ride.banging .rd-spd,#ride.banging .rd-keys{visibility:hidden}
@media(max-width:760px){.rd-alert div{white-space:normal;width:86vw;top:auto;bottom:96px}.rd-alert b{font-size:11.5px;letter-spacing:.14em}.rd-skip{right:12px}}
.rd-hitfx{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 40%,rgba(255,40,20,.6))}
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
.rd-cap{position:absolute;left:50%;bottom:calc(var(--bar) + 20px);transform:translateX(-50%);z-index:3;width:max-content;max-width:min(860px,88vw);text-align:center;font-size:clamp(15px,1.2vw,19px);line-height:1.45;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.95),0 0 3px #000;pointer-events:none;opacity:0;font-weight:500;letter-spacing:.005em}
.rd-cap b{display:block;font-family:var(--mono);font-size:10px;letter-spacing:.26em;text-transform:uppercase;color:var(--a,#ff9a5c);margin-bottom:6px;font-weight:600}
.rd-labs{position:absolute;inset:0;z-index:2;pointer-events:none;overflow:hidden}
.rd-lab{position:absolute;left:0;top:0;opacity:0;white-space:nowrap;will-change:transform,opacity}
.rd-lab i{position:absolute;left:-6px;top:-6px;width:12px;height:12px;border:1px solid rgba(255,255,255,.9);border-radius:50%;box-shadow:0 0 10px rgba(255,255,255,.35)}
.rd-lab i::after{content:'';position:absolute;left:11px;top:-14px;width:22px;height:1px;background:rgba(255,255,255,.6);transform:rotate(-40deg);transform-origin:0 0}
.rd-lab span{position:absolute;left:28px;top:-46px;padding:2px 0 2px 10px;border-left:1px solid rgba(255,255,255,.55);text-shadow:0 1px 8px rgba(0,0,0,.9)}
.rd-lab b{display:block;font-family:var(--mono);font-size:12px;letter-spacing:.22em;color:#fff;text-transform:uppercase;font-weight:600}
.rd-lab em{display:block;font-style:normal;font-size:11.5px;color:#d6cfc4;margin-top:4px;letter-spacing:.02em}
@media(max-width:860px){.rd-spd button:not(.on){display:none}.rd-spd button.on{padding:6px 9px}.rd-keys,.rd-loc{display:none}.rd-seg span{display:none}.rd-ctl .hl{display:none}.rd-top,.rd-bot{padding:0 12px}}
@media(max-width:760px){
 .rd-card,.rd-card.rd-wide{left:10px;right:10px;width:auto;top:auto;bottom:calc(var(--bar) + 8px);transform:translateY(var(--y,0px));padding:18px 18px 16px;max-height:54vh}
 .rd-h{font-size:28px}.rd-big{font-size:42px}.rd-card p{font-size:13.5px}.rd-yr{font-size:58px}
 .rd-stats{grid-template-columns:repeat(2,1fr)}.rd-feats li{font-size:12.5px}
 .rd-ch{font-size:10px;gap:8px;letter-spacing:.14em}.rd-ch span{display:none}
 .rd-ctl{gap:4px}.rd-ctl button{padding:7px 8px;letter-spacing:.06em}.rd-vo .vl{display:none}.rd-vo .vs{display:inline}
 .rd-cap{bottom:auto;top:calc(var(--bar) + 10px);font-size:13.5px;max-width:92vw}
 .rd-lab em{display:none}.rd-lab b{font-size:10.5px}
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
  <div class="rd-labs" aria-hidden="true"></div><div class="rd-cap" aria-live="polite"></div>
  <div class="rd-cards" aria-live="polite"></div>
  <div class="rd-top"><div class="rd-ch"><b>01/07</b><span>Lift-off</span></div><div class="rd-loc"><i></i><span></span><em></em></div>
   <div class="rd-ctl"><button type="button" class="rd-snd on" aria-pressed="true" title="Sound (M)">&#9835;<span class="hl"> Sound</span></button><button type="button" class="rd-rec" title="Record my ride as a video (R)"><i class="rd-dot"></i><span class="hl"> Rec</span><span class="rt"></span></button><button type="button" class="rd-vo on" aria-pressed="true" title="Captain's voice (V)"><span class="vl">VOICE</span><span class="vs">VO</span></button><button type="button" class="rd-cc on" aria-pressed="true" title="Captions (C)">CC</button><button type="button" class="rd-4d" title="4D: the view follows your head through the webcam">4D<span class="hl"> head</span></button><button type="button" class="rd-pp" title="Pause (Space)">&#10073;&#10073;<span class="hl"> Pause</span></button><button type="button" class="rd-x" title="Exit (Esc)">&#10005;<span class="hl"> Exit</span></button></div></div>
  <div class="rd-bot"><div class="rd-bar"></div><div class="rd-spd" role="group" aria-label="Ride speed">${SPEEDS.map(v => '<button type="button" data-s="' + v + '"' + (v === 1 ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + v + 'x</button>').join('')}</div><div class="rd-keys">Space pause · &larr; &rarr; chapters · R record · Esc exit</div></div>
  <div class="rd-hold">Paused while you read · move away to continue</div><div class="rd-tip"></div><div class="rd-count"></div><div class="rd-hitfx"></div><div class="rd-alert" aria-live="assertive"><div><b></b><span></span></div></div><div class="rd-title" aria-hidden="true"><div><small>Before the beginning</small>13.8 billion<br>years ago</div></div><button type="button" class="rd-skip">Skip the Big Bang &#8250;</button><div class="rd-fast">Fast track · under a minute<button type="button">Watch the full ride</button></div><div class="rd-ret"></div>
  <div class="rd-game" aria-live="polite"><b>You have the controls</b><span class="gs">Steer through the rocks</span><span class="gc">Dodged <i>0</i> · Hits <i>0</i></span><span class="gbar"><u></u></span><button type="button" class="gskip">Skip</button></div>
  <div class="rd-intro"><div class="rd-in"><small>Now boarding · Welcome, traveller from ${esc(HOME.name)}</small><h2>Fasten your<br>seatbelt</h2>
   <p>A self-driving ride from Earth orbit past every planet: into Jupiter's clouds, through Saturn's rings, out of the solar system, across the Milky Way, through a black hole, out to billions of galaxies and beyond. Your captain explains everything on the way, and my journey, skills and projects come up too. In the asteroid belt, you take the controls. About five minutes. Press REC to save your ride as a video. Sound on.</p>
   ${BELT}<button type="button" class="rd-go" disabled><span>Loading the universe 0%</span><i></i></button><button type="button" class="rd-go2" disabled>Recruiter? Under-a-minute fast track &#8594;</button>
   <p class="rd-cred">Real imagery: star map NASA/Goddard SVS and ESA Gaia · Hubble (incl. Ultra Deep Field): NASA, ESA · Webb: NASA, ESA, CSA, STScI · Moon: NASA LRO colour and LOLA heights (NASA SVS) · planet maps: Solar System Scope (CC BY 4.0), from NASA mission data. Jupiter's clouds, the black hole, the cosmic web and the multiverse are simulations.</p></div>
   <button type="button" class="rd-x2" aria-label="Close">&#10005; Close</button></div>`;
  document.body.appendChild(el);
  const q = s => el.querySelector(s);
  ui = { el, cv: q('.rd-gl'), fb: q('.rd-fb'), cards: q('.rd-cards'), labs: q('.rd-labs'), cap: q('.rd-cap'), ch: q('.rd-ch'), loc: q('.rd-loc span'), cred: q('.rd-loc em'), snd: q('.rd-snd'), vo: q('.rd-vo'), cc: q('.rd-cc'), spd: q('.rd-spd'), d4: q('.rd-4d'), pp: q('.rd-pp'), x: q('.rd-x'),
    bar: q('.rd-bar'), hold: q('.rd-hold'), tip: q('.rd-tip'), count: q('.rd-count'), intro: q('.rd-intro'), go: q('.rd-go'), goT: q('.rd-go span'), goB: q('.rd-go i'), x2: q('.rd-x2'), bl: q('.rd-bl'), ok: q('.rd-ok'),
    rec: q('.rd-rec'), recT: q('.rd-rec .rt'), game: q('.rd-game'), gB: q('.rd-game b'), gS: q('.rd-game .gs'), gC: q('.rd-game .gc'), gBar: q('.rd-game .gbar u'), gSkip: q('.rd-game .gskip'), hitfx: q('.rd-hitfx'), go2: q('.rd-go2'), fast: q('.rd-fast'), fastB: q('.rd-fast button'), alert: q('.rd-alert'), alB: q('.rd-alert b'), alS: q('.rd-alert span'), title: q('.rd-title'), skip: q('.rd-skip') };
  // chapter bar
  CH.forEach((c, i) => {
    const t1 = i < CH.length - 1 ? CH[i + 1].t : END, b = document.createElement('button'); b.type = 'button'; b.className = 'rd-seg'; b.style.flex = String(realDur(c.t, t1).toFixed(2));
    b.setAttribute('aria-label', 'Go to chapter ' + (i + 1) + ': ' + c.n); b.innerHTML = '<span>' + (i + 1) + ' · ' + esc(c.n) + '</span><i><b></b></i>';
    b.onclick = ev => { const r = b.getBoundingClientRect(), f = clamp((ev.clientX - r.left) / r.width, 0, .96); seek(c.t + (t1 - c.t) * (f < .12 ? 0 : f)); };
    ui.bar.appendChild(b); c.seg = b; c.fill = b.querySelector('b');
  });
  ui.x.onclick = ui.x2.onclick = close;
  ui.pp.onclick = () => setPause(!S.paused);
  ui.snd.onclick = () => setSound(!AU.want);
  ui.vo.onclick = () => setVoice(!VO.on); ui.cc.onclick = () => setCC(!S.cc);
  ui.spd.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = +b.dataset.s; setSpeed(v === S.spd && matchMedia('(max-width:860px)').matches ? SPEEDS[(SPEEDS.indexOf(v) + 1) % SPEEDS.length] : v); });
  try { if (localStorage.getItem('rideVO') === '0') setVoice(false); if (localStorage.getItem('rideCC') === '0') setCC(false); } catch (e) {}
  ui.d4.onclick = () => head.on ? headStop() : headStart();
  ui.rec.onclick = () => REC.on ? recStop() : recStart(); ui.gSkip.onclick = () => gameEnd(false);
  ui.go.onclick = () => launch(S.fastPick); ui.go2.onclick = () => launch(true); ui.fastB.onclick = () => setFast(false); ui.skip.onclick = () => bangEnd();
  ui.cards.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest('.rd-card')) S.hold = true; });
  ui.cards.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.rd-card'))) S.hold = false; });
  ui.cards.addEventListener('click', e => {
    const pm = e.target.closest('[data-pm]'); if (pm && typeof window.openPM === 'function') { e.preventDefault(); e.stopPropagation(); openCase(pm.dataset.pm); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'pass') { const inp = ui.cards.querySelector('.rd-pass input'); boardingPass(inp ? inp.value : ''); return; }
    if (a.dataset.act === 'exit') close(); else { seek(-16); S.counted = false; bangStart(); }
  });
  addEventListener('keydown', onKey);
  addEventListener('pointerdown', e => { if (G.on && !(e.target.closest && e.target.closest('button'))) gameIn(e); });
  addEventListener('keyup', e => { const d = GK[e.key]; if (d && G.keys) G.keys[d] = 0; });
  addEventListener('pointermove', e => { if (G.on) gameIn(e); if (e.pointerType !== 'mouse') return; eyeIn.x = (e.clientX / innerWidth - .5) * 2; eyeIn.y = -(e.clientY / innerHeight - .5) * 2; }, { passive: true });
  addEventListener('deviceorientation', e => { if (!S.on || e.gamma == null) return; eyeIn.x = clamp(e.gamma / 30, -1, 1); eyeIn.y = clamp((e.beta - 45) / -30, -1, 1); });
  buildCards();
}
function onKey(e) {
  if (!S.on) return;
  if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter' && e.target.closest('.rd-pass')) { e.preventDefault(); boardingPass(e.target.value); } else if (e.key === 'Escape') e.target.blur(); return; } const pm = document.getElementById('pm');
  if (S.pm || (pm && pm.classList.contains('open'))) return; // Esc there closes the case study first
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  if (S.state !== 'play') { if ((e.key === 'Enter' || e.key === ' ') && !ui.go.disabled && document.activeElement !== ui.go) { e.preventDefault(); launch(S.fastPick); } return; }
  if (G.on && GK[e.key]) { e.preventDefault(); G.keys[GK[e.key]] = 1; G.inT = performance.now(); return; }
  if (e.key === 'r' || e.key === 'R') { REC.on ? recStop() : recStart(); return; }
  if (e.key === ' ' || e.key === 'k') { if (e.target && e.target.closest && e.target.closest('a,button')) return; e.preventDefault(); setPause(!S.paused); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); const i = chIndex(S.t); if (i < CH.length - 1) seek(CH[i + 1].t); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); const i = chIndex(S.t); seek(S.t - CH[i].t > 3 || i === 0 ? CH[i].t : CH[i - 1].t); }
  else if (e.key === 'm' || e.key === 'M') setSound(!AU.want);
  else if (e.key === 'v' || e.key === 'V') setVoice(!VO.on);
  else if (e.key === 'c' || e.key === 'C') setCC(!S.cc);
  else if (e.key === '+' || e.key === '=' || e.key === '.' || e.key === '>') setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(S.spd) + 1)]);
  else if (e.key === '-' || e.key === '_' || e.key === ',' || e.key === '<') setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(S.spd) - 1)]);
}
function openCase(k) {
  const pm = document.getElementById('pm'); if (!pm) return;
  pm.style.zIndex = '4600'; S.pm = true; window.openPM(k);
}

/* ============================== state ============================== */
const S = { on: false, state: 'intro', t: -16, rate: 0, paused: false, hold: false, pm: false, startAt: 0, counted: false, gl: false, ready: false, flash: 0, fbOn: false, lastCh: -1, lastLoc: -1, prevT: -99, capI: -1, spd: 1, cc: true };
function setSpeed(v) { S.spd = v; ui.spd.querySelectorAll('button').forEach(b => { const on = +b.dataset.s === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); if (v > 2) hush(); }
function setVoice(on) { VO.on = on; ui.vo.classList.toggle('on', on); ui.vo.setAttribute('aria-pressed', String(on)); if (!on) hush(); try { localStorage.setItem('rideVO', on ? '1' : '0'); } catch (e) {} }
function setCC(on) { S.cc = on; ui.cc.classList.toggle('on', on); ui.cc.setAttribute('aria-pressed', String(on)); try { localStorage.setItem('rideCC', on ? '1' : '0'); } catch (e) {} }
const eyeIn = { x: 0, y: 0 }, eye = { x: 0, y: 0 }, head = { on: false, x: 0, y: 0 };
// the recruiter's fast track: who I am, skills, projects, contact, in under a minute
const FAST = [[-1.2, 19.4, 2.6], [78.6, 122.6, 2.8], [218.5, 284, 2.9], [368, 1e9, 1]];
function setFast(on) { S.fast = !!on; if (ui) ui.el.classList.toggle('fast', S.fast); }
function fastStep(dt) {
  const seg = FAST.find(f => S.t < f[1]) || FAST[FAST.length - 1];
  if (S.t < seg[0] - .01) { seek(seg[0], true); return; }
  S.t += dt * S.rate * seg[2]; if (seg[0] >= 368) setFast(false);
}

// where the real ISS is right now (public tracker, called from the visitor's own browser; nothing about them is sent)
const LIVE = { asked: false, iss: null }; let ISSLAB = null;
const THE = new Set(['US', 'GB', 'AE', 'NL', 'PH', 'BS', 'DO', 'CF', 'CD', 'KM', 'MV', 'MH', 'SB', 'GM']);
function ctry(cc) { if (!/^[A-Z]{2}$/.test(cc || '')) return ''; let n = cc; try { n = new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc; } catch (e) {} return (THE.has(cc) ? 'the ' : '') + n; }
async function issLive() {
  if (LIVE.asked) return; LIVE.asked = true;
  const get = u => Promise.race([fetch(u, { mode: 'cors', credentials: 'omit' }).then(r => r.ok ? r.json() : null), new Promise(r => setTimeout(() => r(null), 15000))]).catch(() => null);
  const p = await get('https://api.wheretheiss.at/v1/satellites/25544'); if (!p || !isFinite(p.latitude) || !isFinite(p.longitude)) return;
  const c = await get('https://api.wheretheiss.at/v1/coordinates/' + (+p.latitude).toFixed(3) + ',' + (+p.longitude).toFixed(3));
  const where = c ? ctry(c.country_code) || 'the ocean' : '', kmh = Math.round((+p.velocity || 27600) / 100) * 100;
  const la = +p.latitude, lo = +p.longitude, at = Math.abs(la).toFixed(1) + '°' + (la < 0 ? 'S' : 'N') + ' ' + Math.abs(lo).toFixed(1) + '°' + (lo < 0 ? 'W' : 'E');
  LIVE.iss = { where, kmh, at }; issApply();
}
function issApply() {
  const L = LIVE.iss; if (!L) return;
  const lo = LOC.find(l => l[0] === 0); if (lo) { lo[2] = 'Live: the real ISS is ' + (L.where ? 'over ' + L.where : 'at ' + L.at) + ' right now'; S.lastLoc = -1; }
  if (ISSLAB) ISSLAB.el.querySelector('em').textContent = 'Live right now: ' + (L.where ? 'over ' + L.where : L.at) + ' · ' + L.kmh.toLocaleString('en') + ' km/h';
  const n = NAR.find(n => n.t === .6);
  if (n && L.where && !n.live && !(S.state === 'play' && S.t > .3)) { n.live = 1; n.s += ' The real one is over ' + L.where + ' right now.'; n.d = clamp(n.s.split(' ').length * .4 + 1.3, 3.4, 9) * paceAt(n.t); }
}

// the boarding pass: a ticket for this ride, drawn on the device and saved or shared as a picture
function boardingPass(name) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 26);
  const who = name || (HOME.known ? 'Traveller from ' + HOME.short : 'Space traveller');
  const W = 1800, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const rs = getComputedStyle(document.documentElement), v = (k, d) => (rs.getPropertyValue(k) || '').trim() || d;
  const DISP = v('--disp', 'Impact, sans-serif'), MONO = v('--mono', 'monospace'), BODY = v('--body', 'system-ui, sans-serif'), A = v('--a', '#ff9a5c');
  const r = rng((Date.now() / 1000) | 0), seat = (1 + Math.floor(r() * 38)) + 'ABCDEF'[Math.floor(r() * 6)];
  const d = new Date(), date = d.getDate() + ' ' + ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getMonth()] + ' ' + d.getFullYear();
  const P = 1290; // perforation
  // ticket body with two notches
  x.save(); x.beginPath(); if (x.roundRect) x.roundRect(30, 30, W - 60, H - 60, 34); else x.rect(30, 30, W - 60, H - 60); x.clip();
  const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0c0e16'); bg.addColorStop(.6, '#14101c'); bg.addColorStop(1, '#1d1210'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  let gl = x.createRadialGradient(980, 150, 10, 980, 150, 520); gl.addColorStop(0, 'rgba(120,80,255,.22)'); gl.addColorStop(1, 'rgba(120,80,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  gl = x.createRadialGradient(300, 700, 10, 300, 700, 600); gl.addColorStop(0, 'rgba(255,120,60,.16)'); gl.addColorStop(1, 'rgba(255,120,60,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { const sx = r() * W, sy = r() * H, sr = Math.pow(r(), 6) * 2.2 + .35; x.globalAlpha = .25 + r() * .7; x.fillStyle = r() < .15 ? '#ffd9b8' : r() < .3 ? '#b8ccff' : '#fff'; x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  // a ringed planet
  const px = 1120, py = 170, pr = 70; x.save(); x.translate(px, py); x.rotate(-.35);
  x.strokeStyle = 'rgba(255,200,150,.45)'; x.lineWidth = 7; x.beginPath(); x.ellipse(0, 0, pr * 1.9, pr * .42, 0, Math.PI, 2 * Math.PI); x.stroke();
  const pg = x.createRadialGradient(-pr * .4, -pr * .4, pr * .1, 0, 0, pr); pg.addColorStop(0, '#ffd2a8'); pg.addColorStop(.55, A); pg.addColorStop(1, '#5a2410'); x.fillStyle = pg; x.beginPath(); x.arc(0, 0, pr, 0, 7); x.fill();
  x.beginPath(); x.ellipse(0, 0, pr * 1.9, pr * .42, 0, 0, Math.PI); x.stroke(); x.restore();
  x.restore();
  x.globalCompositeOperation = 'destination-out'; [[P, 30], [P, H - 30]].forEach(([nx, ny]) => { x.beginPath(); x.arc(nx, ny, 30, 0, 7); x.fill(); }); x.globalCompositeOperation = 'source-over';
  x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 3; x.setLineDash([4, 12]); x.beginPath(); x.moveTo(P, 70); x.lineTo(P, H - 70); x.stroke(); x.setLineDash([]);
  x.strokeStyle = 'rgba(255,154,92,.35)'; x.lineWidth = 2; x.beginPath(); if (x.roundRect) x.roundRect(31, 31, W - 62, H - 62, 33); else x.rect(31, 31, W - 62, H - 62); x.stroke();
  const fit = (txt, font, size, max) => { let z = size; do { x.font = font.replace('#', z); z -= 2; } while (x.measureText(txt).width > max && z > 12); return x.measureText(txt).width; };
  const lab = (t, X, Y) => { x.font = '600 19px ' + MONO; if ('letterSpacing' in x) x.letterSpacing = '4px'; x.fillStyle = '#8f887f'; x.fillText(t, X, Y); if ('letterSpacing' in x) x.letterSpacing = '0px'; };
  const val = (t, X, Y, max, size) => { fit(t, '700 #px ' + BODY, size || 36, max); x.fillStyle = '#fff'; x.fillText(t, X, Y); };
  x.textBaseline = 'alphabetic';
  // header
  x.font = '700 22px ' + MONO; if ('letterSpacing' in x) x.letterSpacing = '6px'; x.fillStyle = A; x.fillText('BOARDING PASS · VIEW MY WORKFLOW', 100, 118); if ('letterSpacing' in x) x.letterSpacing = '0px';
  // route
  x.fillStyle = '#fff'; const w1 = fit('EARTH', '900 #px ' + DISP, 132, 420); x.fillText('EARTH', 100, 290);
  const ax = 100 + w1 + 34, ax2 = ax + 150; x.strokeStyle = A; x.lineWidth = 4; x.setLineDash([10, 10]); x.beginPath(); x.moveTo(ax, 245); x.lineTo(ax2, 245); x.stroke(); x.setLineDash([]);
  x.fillStyle = A; x.beginPath(); x.moveTo(ax2 + 22, 245); x.lineTo(ax2 - 4, 230); x.lineTo(ax2 - 4, 260); x.closePath(); x.fill();
  x.fillStyle = '#fff'; fit('MULTIVERSE', '900 #px ' + DISP, 132, P - 90 - (ax2 + 50)); x.fillText('MULTIVERSE', ax2 + 50, 290);
  lab('LOW EARTH ORBIT · 408 KM', 104, 336); lab('BEYOND THE OBSERVABLE UNIVERSE', ax2 + 54, 336);
  // fields
  lab('PASSENGER', 100, 430); val(who.toUpperCase(), 100, 478, 600, 42);
  lab('DATE', 740, 430); val(date, 740, 478, 230); lab('SEAT', 1000, 430); val(seat, 1000, 478, 200);
  const sc = G.score ? G.score[0] + ' / ' + G.score[1] : 'AUTOPILOT';
  lab('CLASS', 100, 560); val('EXPLORER', 100, 606, 260); lab('ROCKS DODGED', 400, 560); val(sc, 400, 606, 300); lab('CAPTAIN', 740, 560); val('PRASHANT UPADHYAY', 740, 606, 460, 32);
  // stub
  const SX = P + 70; x.font = '700 20px ' + MONO; if ('letterSpacing' in x) x.letterSpacing = '5px'; x.fillStyle = A; x.fillText('FLIGHT PU 2026', SX, 118); if ('letterSpacing' in x) x.letterSpacing = '0px';
  lab('PASSENGER', SX, 190); val(who.toUpperCase(), SX, 232, W - 100 - SX, 30);
  lab('SEAT', SX, 300); x.fillStyle = '#fff'; fit(seat, '900 #px ' + DISP, 110, 220); x.fillText(seat, SX, 400);
  lab('GATE', SX + 220, 300); val('LEO-408', SX + 220, 346, 170, 34);
  // decorative bars (not a scannable code)
  let bx = SX; const br = rng(seat.charCodeAt(0) * 97 + seat.length); x.fillStyle = 'rgba(255,255,255,.85)'; while (bx < W - 110) { const bw = 2 + Math.floor(br() * 6); x.fillRect(bx, 470, bw, 90); bx += bw + 3 + Math.floor(br() * 5); }
  x.font = '600 18px ' + MONO; x.fillStyle = '#bdb6ac'; fit(location.host, '600 #px ' + MONO, 20, W - 110 - SX); x.fillText(location.host, SX, 610);
  x.font = '500 17px ' + BODY; x.fillStyle = '#8f887f'; x.fillText('Full-Stack Developer · Backend & APIs', 100, 660);
  c.toBlob(async b => {
    if (!b) return; const fn = 'boarding-pass-' + (name ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'traveller' : 'traveller') + '.png';
    try { const file = new File([b], fn, { type: 'image/png' }); if (mob && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'My ride through the universe', text: 'I just rode through the universe: ' + location.origin }); tipShow('Boarding pass ready.'); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fn; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    tipShow('Saved ' + fn + '. Share it anywhere.');
  }, 'image/png');
}

// the pilot moment: in the asteroid belt the visitor flies for twenty seconds (autopilot steps in if they do nothing)
const G_AT = 76.6, G = { on: false, done: false, T: 0, dur: 20, px: 0, py: 0, tx: 0, ty: 0, inT: -1e9, keys: {}, hits: 0, dodged: 0, rt: 0 };
const GK = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' };
function gameIn(e) { G.tx = clamp((e.clientX / innerWidth - .5) * 2.3, -1, 1); G.ty = clamp(-(e.clientY / innerHeight - .5) * 2.3, -1, 1); G.inT = performance.now(); }
function gameStart() {
  if (S.fast) { G.done = true; return; } G.on = true; G.T = 0; G.hits = 0; G.dodged = 0; G.tx = G.ty = 0; G.inT = -1e9; G.keys = {}; clearTimeout(G.rt);
  ui.el.classList.remove('gres'); ui.el.classList.add('game'); ui.gB.textContent = 'You have the controls';
  ui.gS.textContent = mob ? 'Steer with your finger' : 'Steer with your mouse or arrow keys'; ui.gC.innerHTML = 'Dodged <i>0</i> · Hits <i>0</i>'; ui.gBar.style.width = '0';
  E && E.gameReset && E.gameReset(); ping(520, 1040, .4, .2); say('Captain here. You have the controls. Steer us through the rocks!');
}
function gameEnd(quiet) {
  if (!G.on) return; G.on = false; G.done = true; ui.el.classList.remove('game'); G.keys = {};
  if (quiet) { E && E.gameReset && E.gameReset(); ui.el.classList.remove('gres'); return; }
  const n = G.hits + G.dodged; G.score = [G.dodged, n]; ui.gB.textContent = G.hits ? 'Well flown, pilot' : 'Perfect flying';
  ui.gS.textContent = 'You dodged ' + G.dodged + ' of ' + n + ' rocks · autopilot back on'; ui.el.classList.add('gres');
  clearTimeout(G.rt); G.rt = setTimeout(() => ui.el.classList.remove('gres'), 3800);
  say(G.hits ? 'Well flown, pilot. Autopilot back on.' : 'Perfect flying. Not a single scratch. Autopilot back on.');
}

/* ---------- record my ride: the 3D view, captions, cards and music into one video file, made on the device ---------- */
const REC = { on: false, mr: null, chunks: [], c: null, x: null, t0: 0, mime: '', ext: 'webm', sec: -1 };
function recMime() { if (!window.MediaRecorder) return ''; for (const m of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} } return ''; }
function recStart() {
  const mime = recMime();
  if (!mime || !S.gl || !HTMLCanvasElement.prototype.captureStream) { tipShow('Recording is not supported in this browser. Try Chrome, Edge or Safari on a computer.'); return; }
  const c = REC.c = document.createElement('canvas'), sc = Math.min(1, 1920 / Math.max(ui.cv.width, 1), 1080 / Math.max(ui.cv.height, 1));
  c.width = Math.max(2, Math.round(ui.cv.width * sc / 2) * 2); c.height = Math.max(2, Math.round(ui.cv.height * sc / 2) * 2); REC.x = c.getContext('2d');
  const st = c.captureStream(30);
  auInit(); if (AU.ctx && AU.comp) { if (!AU.rec) { AU.rec = AU.ctx.createMediaStreamDestination(); AU.comp.connect(AU.rec); } AU.rec.stream.getAudioTracks().forEach(t => st.addTrack(t)); }
  REC.chunks = []; REC.mime = mime; REC.ext = /mp4/.test(mime) ? 'mp4' : 'webm';
  try { REC.mr = new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: LOW ? 6e6 : 1.4e7 }); } catch (e) { tipShow('Recording could not start on this device.'); return; }
  REC.mr.ondataavailable = e => { if (e.data && e.data.size) REC.chunks.push(e.data); };
  REC.mr.onstop = recSave; REC.mr.start(1000); REC.on = true; REC.t0 = performance.now(); REC.sec = -1;
  ui.rec.classList.add('rec'); ui.rec.setAttribute('aria-pressed', 'true'); tipShow('Recording your ride. Press REC again (or R) to stop and save the video.');
}
function recStop() { if (!REC.on) return; REC.on = false; ui.rec.classList.remove('rec'); ui.rec.setAttribute('aria-pressed', 'false'); ui.recT.textContent = ''; try { REC.mr.stop(); } catch (e) {} }
function recSave() {
  const b = new Blob(REC.chunks, { type: REC.mime.split(';')[0] }); REC.chunks = []; if (!b.size) return;
  const name = 'my-ride-through-the-universe.' + REC.ext, a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120000);
  tipShow('Saved ' + name + ' to your downloads. Share it anywhere.');
}
function recLines(x, txt, maxW) {
  const out = [];
  for (const para of txt.split('\n')) { let line = ''; for (const w of para.split(/\s+/)) { if (!w) continue; const t = line ? line + ' ' + w : w; if (line && x.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; } if (line) out.push(line); }
  return out;
}
function recBox(x, X, Y, W, H, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, r); else x.rect(X, Y, W, H); }
function recText(x, n, sx, a) {
  const r = n.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) return;
  const cs = getComputedStyle(n), fs = parseFloat(cs.fontSize) * sx; x.globalAlpha = a;
  const bg = cs.backgroundColor, bw = parseFloat(cs.borderTopWidth) || 0, hasBg = bg && !/^rgba\(.*, 0\)$/.test(bg) && bg !== 'transparent';
  if (hasBg || bw > 0) { recBox(x, r.left * sx, r.top * sx, r.width * sx, r.height * sx, (parseFloat(cs.borderTopLeftRadius) || 0) * sx); if (hasBg) { x.fillStyle = bg; x.fill(); } if (bw > 0) { x.strokeStyle = cs.borderTopColor; x.lineWidth = bw * sx; x.stroke(); } }
  x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs.toFixed(1) + 'px ' + cs.fontFamily; if ('letterSpacing' in x) x.letterSpacing = ((parseFloat(cs.letterSpacing) || 0) * sx).toFixed(1) + 'px';
  const lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25) * sx, pl = (parseFloat(cs.paddingLeft) || 0) * sx, pr = (parseFloat(cs.paddingRight) || 0) * sx, pt = (parseFloat(cs.paddingTop) || 0) * sx;
  let txt = n.innerText || ''; if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
  const cen = cs.textAlign === 'center', X = cen ? (r.left + r.width / 2) * sx : r.left * sx + pl, lines = recLines(x, txt, r.width * sx - pl - pr + 4);
  const stroke = parseFloat(cs.webkitTextStrokeWidth) > 0 && /, 0\)$/.test(cs.color);
  x.textAlign = cen ? 'center' : 'left'; x.textBaseline = 'middle'; x.fillStyle = cs.color; x.strokeStyle = cs.webkitTextStrokeColor; x.lineWidth = (parseFloat(cs.webkitTextStrokeWidth) || 1) * sx;
  let y = r.top * sx + pt + lh / 2;
  for (const l of lines) { if (stroke) x.strokeText(l, X, y); else x.fillText(l, X, y); y += lh; }
}
function recTextNode(x, tn, p, sx, a) {
  const rg = document.createRange(); rg.selectNodeContents(tn); const r = rg.getBoundingClientRect(), pr = p.getBoundingClientRect(); if (r.width < 1) return;
  const cs = getComputedStyle(p), fs = parseFloat(cs.fontSize) * sx, lh = (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3) * sx; x.globalAlpha = a;
  x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs.toFixed(1) + 'px ' + cs.fontFamily; if ('letterSpacing' in x) x.letterSpacing = '0px';
  const cen = cs.textAlign === 'center', X = cen ? (pr.left + pr.width / 2) * sx : r.left * sx; x.textAlign = cen ? 'center' : 'left'; x.textBaseline = 'middle'; x.fillStyle = cs.color;
  let y = r.top * sx + lh / 2; for (const l of recLines(x, tn.textContent.trim(), (cen ? pr.width - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) : r.width) * sx + 4)) { x.fillText(l, X, y); y += lh; }
}
function recWalk(x, n, sx, a) {
  for (const ch of n.children) {
    const o = parseFloat(getComputedStyle(ch).opacity), ca = a * (isNaN(o) ? 1 : o); if (ca < .02 || ch.tagName === 'BR') continue;
    const direct = [...ch.childNodes].some(t => t.nodeType === 3 && t.textContent.trim());
    if (direct || ([...ch.children].every(c => c.tagName === 'BR') && ch.textContent.trim())) recText(x, ch, sx, ca); else recWalk(x, ch, sx, ca);
  }
}
function recLayer(x, el, sx, box) {
  let a = 1; for (let p = el; p && p !== ui.el; p = p.parentElement) { const o = parseFloat(getComputedStyle(p).opacity); a *= isNaN(o) ? 1 : o; } if (a < .02) return;
  if (box) { const r = el.getBoundingClientRect(); x.globalAlpha = a; recBox(x, r.left * sx, r.top * sx, r.width * sx, r.height * sx, 15 * sx); x.fillStyle = 'rgba(9,9,12,.74)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = sx; x.stroke(); }
  recWalk(x, el, sx, a);
}
function recDraw() {
  const x = REC.x, c = REC.c, W = c.width, H = c.height, sx = W / innerWidth;
  x.save(); x.globalAlpha = 1; x.shadowColor = 'transparent'; x.drawImage(ui.cv, 0, 0, W, H);
  x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 6 * sx;
  for (const L of ui.labs.children) recLayer(x, L, sx, false);
  for (const cd of ui.cards.children) recLayer(x, cd, sx, true);
  recLayer(x, ui.game, sx, true); if (ui.count.textContent) recLayer(x, ui.count, sx, false);
  if (S.cc && S.capI >= 0 && (parseFloat(ui.cap.style.opacity) || 0) > .02) { recLayer(x, ui.cap, sx, false); const a = parseFloat(ui.cap.style.opacity) || 0; for (const tn of ui.cap.childNodes) if (tn.nodeType === 3 && tn.textContent.trim()) recTextNode(x, tn, ui.cap, sx, a); }
  const fs = Math.max(10, 12 * sx); x.globalAlpha = .9; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = (1.5 * sx).toFixed(1) + 'px';
  x.font = '600 ' + fs.toFixed(1) + 'px ui-monospace, Consolas, Menlo, monospace'; x.textAlign = 'left'; x.fillStyle = '#e9e2d6'; x.fillText((ui.loc.textContent || '').toUpperCase(), 24 * sx, 28 * sx);
  x.textAlign = 'right'; x.fillStyle = '#ffbf85'; x.fillText(location.host.toUpperCase() + ' · VIEW MY WORKFLOW', W - 24 * sx, H - 24 * sx);
  x.restore();
  const sec = Math.floor((performance.now() - REC.t0) / 1000); if (sec !== REC.sec) { REC.sec = sec; ui.recT.textContent = ' ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  if (sec >= 480) recStop();
}
function chIndex(t) { let i = 0; CH.forEach((c, k) => { if (t >= c.t) i = k; }); return i; }
function setPause(p) { if (p && !S.paused) hush(); S.paused = p; ui.pp.innerHTML = p ? '&#9654;<span class="hl"> Play</span>' : '&#10073;&#10073;<span class="hl"> Pause</span>'; ui.pp.classList.toggle('on', p); }
function seek(t, keep) { if (S.state === 'bang') bangEnd(); if (!keep) setFast(false); if (G.on) gameEnd(true); G.done = t >= G_AT - .5; S.t = t; S.prevT = t; hush(); S.flash = Math.max(S.flash, .85); E && E.reset && E.reset(); EV.forEach(v => { if (v.el) { v.el.remove(); v.el = null; } }); S.hold = false; if (t < 0) S.counted = false; }

/* ============================== the captain's voice: the browser's own speech, subtitles always ============================== */
const VO = { voice: null, ok: 'speechSynthesis' in window, on: true, busy: false, q: null, qt: 0, end: 0 };
function pickVoice() {
  if (!VO.ok) return; const vs = speechSynthesis.getVoices(), en = vs.filter(v => /^en/i.test(v.lang));
  VO.voice = en.find(v => /Google UK English Male|Daniel|Microsoft (Ryan|Guy|George|Thomas|Christopher|Eric|Davis|Andrew|Brian)/i.test(v.name)) || en.find(v => /en-GB/i.test(v.lang) && /male/i.test(v.name)) || en.find(v => /en-GB/i.test(v.lang)) || en[0] || null;
}
if (VO.ok) { pickVoice(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pickVoice); }
function say(s) {
  if (!VO.ok || !AU.want || !VO.on || !S.on || S.spd > 2 || S.fast) return;
  if (VO.busy && performance.now() < VO.end) { VO.q = s; VO.qt = performance.now(); return; }
  speak(s);
}
function speak(s) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); VO.busy = true; VO.end = performance.now() + s.split(' ').length * 520 + 2500;
    u.onend = u.onerror = () => { VO.busy = false; const n = VO.q; VO.q = null; if (n && performance.now() - VO.qt < 7000 && S.on && VO.on && !S.paused) speak(n); }; if (!VO.voice) pickVoice(); if (VO.voice) { u.voice = VO.voice; u.lang = VO.voice.lang; } else u.lang = 'en-GB'; u.rate = .94 * clamp(S.spd, .8, 1.45); u.pitch = .8; u.volume = 1; speechSynthesis.speak(u); } catch (e) {}
}
function hush() { VO.q = null; VO.busy = false; try { if (VO.ok) speechSynthesis.cancel(); } catch (e) {} }
function chime() { ping(988, 986, 1.1, .16); setTimeout(() => ping(784, 783, 1.5, .16), 520); }

export async function open(chId) {
  if (!ui) buildUI();
  S.on = true; window.RIDE_ON = true; document.documentElement.classList.add('ride-on'); ui.el.classList.add('on', 'intro');
  const ci = Math.max(0, CH.findIndex(c => c.id === chId)); S.startAt = ci; S.fastPick = chId === 'fast'; setFast(false); E && E.escReset && E.escReset(); issLive();
  S.state = 'intro'; S.t = -16; S.prevT = -99; S.paused = false; setPause(false); S.hold = false; S.counted = false;
  ui.intro.style.display = ''; ui.intro.style.opacity = '1'; ui.bl.setAttribute('transform', ''); ui.ok.setAttribute('opacity', '0');
  EV.forEach(v => { if (v.el) { v.el.remove(); v.el = null; } });
  setTimeout(() => ui.go.focus({ preventScroll: true }), 50);
  if (!E) { E = {}; boot(); } else if (S.ready) { goReady(); E.wake && E.wake(); }
}
function close() {
  S.on = false; window.RIDE_ON = false; ui.el.classList.remove('on'); document.documentElement.classList.remove('ride-on');
  headStop(); auSet(0); hush(); recStop(); if (G.on) gameEnd(true); if (S.state === 'bang') bangEnd(); S.state = 'intro';
  const b = document.querySelector('[data-ride]'); if (b && b.focus) b.focus({ preventScroll: true });
}
function goReady() { ui.go.disabled = false; ui.go2.disabled = false; ui.go2.style.display = S.fastPick || S.startAt ? 'none' : ''; ui.goT.textContent = S.fastPick ? 'Buckle up · fast track, under a minute' : S.startAt ? 'Buckle up & jump to ' + CH[S.startAt].n : 'Buckle up & launch'; ui.goB.style.width = '0'; }
function launch(fast) {
  if (ui.go.disabled || S.state !== 'intro') return; S.fastGo = !!fast;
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
      if (S.fastGo) { setFast(true); S.t = FAST[0][0]; S.counted = true; S.flash = 1; } else if (S.startAt) { S.t = CH[S.startAt].t; S.counted = true; S.flash = 1; } else { S.t = -16; }
      G.done = S.t >= G_AT - .5;
      if (!S.fastGo && !S.startAt) bangStart();
      S.prevT = S.t - .001;
    }, 380);
  })(t0);
}

/* ============================== sound: all synthesised, no files ============================== */
const AU = { ctx: null, want: true, on: false };
const CHORDS = [[55, 110, 164.8, 220, 261.6], [43.65, 87.3, 130.8, 174.6, 220], [65.4, 130.8, 196, 261.6, 329.6], [49, 98, 146.8, 196, 246.9], [46.25, 92.5, 138.6, 185, 233.1], [36.7, 73.4, 110, 146.8, 174.6], [27.5, 55, 110, 164.8, 220], [32.7, 65.4, 98, 146.8, 196], [41.2, 82.4, 123.5, 164.8, 246.9]];
function auInit() {
  if (AU.ctx) { AU.ctx.resume && AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const ac = AU.ctx = new C(), comp = AU.comp = ac.createDynamicsCompressor(), m = AU.m = ac.createGain(); m.gain.value = 0; m.connect(comp); comp.connect(ac.destination);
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
function setSound(on) { AU.want = on; ui.snd.classList.toggle('on', on); ui.snd.setAttribute('aria-pressed', String(on)); if (on) auInit(); else hush(); auSet(on && S.on ? .9 : 0); }
function ping(f0, f1, dur, vol, type) { if (!AU.ctx || !AU.want) return; const ac = AU.ctx, o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(AU.m); o.start(t); o.stop(t + dur + .05); }
// trailer-style hits, all synthesised
function noiseBuf() { if (AU.nb) return AU.nb; const ac = AU.ctx, b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return AU.nb = b; }
function sfxBoom(v) {
  if (!AU.ctx || !AU.want) return; const ac = AU.ctx, t = ac.currentTime; v = v || 1;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(22, t + 2.8);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9 * v, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 3.2); o.connect(g); g.connect(AU.m); o.start(t); o.stop(t + 3.3);
  const n = ac.createBufferSource(), lf = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = noiseBuf(); lf.type = 'lowpass'; lf.frequency.setValueAtTime(5200, t); lf.frequency.exponentialRampToValueAtTime(110, t + 2.6);
  ng.gain.setValueAtTime(.75 * v, t); ng.gain.exponentialRampToValueAtTime(.0001, t + 3); n.connect(lf); lf.connect(ng); ng.connect(AU.m); n.start(t); n.stop(t + 3.1);
  [55, 55.7, 82.4, 110.4].forEach(fr => { const s = ac.createOscillator(), sg = ac.createGain(), lp = ac.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.value = fr; lp.type = 'lowpass'; lp.frequency.setValueAtTime(1900, t); lp.frequency.exponentialRampToValueAtTime(150, t + 3.6);
    sg.gain.setValueAtTime(.0001, t); sg.gain.exponentialRampToValueAtTime(.15 * v, t + .06); sg.gain.exponentialRampToValueAtTime(.0001, t + 4.2); s.connect(lp); lp.connect(sg); sg.connect(AU.m); s.start(t); s.stop(t + 4.3); });
}
function sfxRiser(d, v) {
  if (!AU.ctx || !AU.want) return; const ac = AU.ctx, t = ac.currentTime; v = v || 1;
  const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf(); bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(180, t); bp.frequency.exponentialRampToValueAtTime(7000, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.45 * v, t + d); g.gain.exponentialRampToValueAtTime(.0001, t + d + .08); n.connect(bp); bp.connect(g); g.connect(AU.m); n.start(t); n.stop(t + d + .1);
  const o = ac.createOscillator(), og = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(880, t + d); og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.18 * v, t + d); og.gain.exponentialRampToValueAtTime(.0001, t + d + .06); o.connect(og); og.connect(AU.m); o.start(t); o.stop(t + d + .1);
}
function sfxAlarm() { ping(880, 880, .14, .13, 'square'); setTimeout(() => ping(660, 660, .16, .13, 'square'), 180); }
function sfxHeart() { ping(64, 40, .16, .75); setTimeout(() => ping(58, 36, .2, .55), 240); }
// warnings
let alKey = '';
function alertSet(al, t) {
  const k = al ? al[0] + al[1] : ''; if (k !== alKey) { alKey = k; if (al) { ui.alB.textContent = al[0]; ui.alS.textContent = al[1]; } }
  ui.alert.style.opacity = al ? ((t * 1.2) % 1 < .55 ? '1' : '.45') : '0';
}
// the Big Bang opening
const BANGL = [[.3, 3.4, 'Thirteen point eight billion years ago.'], [2.5, 3.4, 'The Big Bang.'], [6.3, 2.6, 'The universe cooled, and went dark.'], [8.4, 3, 'Then gravity pulled matter together. The first stars ignited.'], [11.3, 3, 'Galaxies were born. One of them became our home.']];
function bangStart() { if (!E || !E.bang || S.fast) return; S.state = 'bang'; S.bt = 0; S.bPrev = -1; ui.el.classList.add('banging'); ui.cap.dataset.b = ''; }
function bangEnd() {
  if (S.state !== 'bang') return; S.state = 'play'; S.t = -16; S.prevT = S.t - .001; S.flash = 1; S.capI = -1; ui.el.classList.remove('banging');
  ui.title.style.opacity = '0'; ui.cap.style.opacity = '0'; ui.cap.dataset.b = ''; hush();
}
function bangHud(tau) {
  const pt = S.bPrev; S.bPrev = tau;
  for (const l of BANGL) if (pt < l[0] && tau >= l[0]) say(l[2]);
  if (pt < .05 && tau >= .05) sfxRiser(1.95, 1);
  if (pt < 2 && tau >= 2) sfxBoom(1.3);
  if (pt < 8.4 && tau >= 8.4) for (let i = 0; i < 8; i++) setTimeout(() => ping(1300 + Math.random() * 1900, 900, 1.3, .045), i * 360);
  if (pt < 12.8 && tau >= 12.8) sfxRiser(1.4, .8);
  let cur = null; for (const l of BANGL) if (tau >= l[0] && tau < l[0] + l[1]) cur = l;
  const key = cur ? cur[2] : ''; if (ui.cap.dataset.b !== key) { ui.cap.dataset.b = key; if (cur) ui.cap.innerHTML = '<b>Captain</b>' + esc(cur[2]); }
  ui.cap.style.opacity = S.cc && cur ? (ss((tau - cur[0]) / .35) * ss((cur[0] + cur[1] - tau) / .5)).toFixed(3) : '0';
  ui.title.style.opacity = (ss((tau - .25) / .5) * (1 - ss((tau - 1.55) / .35))).toFixed(3); ui.title.style.transform = 'scale(' + (1 + tau * .035).toFixed(4) + ')';
  ui.count.textContent = ''; ui.count.style.opacity = '0'; alertSet(null, 0);
}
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
  // warnings before the supernova and at the black hole
  let al = null;
  if (S.state === 'play' && S.gl) {
    if (t > 242.4 && t < 245.7) al = ['WARNING · STAR COLLAPSE DETECTED', 'Iron core collapsing · supernova imminent'];
    else if (t > 303 && t < 309.5) al = ['WARNING · TIDAL FORCES CRITICAL', 'Event horizon in ' + Math.max(1, Math.ceil((309.5 - t) / paceAt(t)))];
    if (al) { const bi = Math.floor(t / .95); if (bi !== S.alB) { S.alB = bi; sfxAlarm(); if (t > 303) sfxHeart(); } }
  }
  alertSet(al, t);
  const holding = S.hold && S.state === 'play' && !S.paused;
  ui.hold.style.opacity = holding ? '1' : '0';
  // the captain: speak a line when the clock runs over it, show the current line as a subtitle
  if (S.state === 'play') {
    for (const n of NAR) if (S.prevT < n.t && t >= n.t && t - n.t < .6) { if (n.chime) { chime(); setTimeout(() => S.on && say(n.s), 1500); } else say(n.s); }
    for (const c of CUE) if (S.prevT < c[0] && t >= c[0] && t - c[0] < .6) c[1]();
    S.prevT = t;
  }
  let ci2 = -1; if (S.state === 'play') for (let k = 0; k < NAR.length; k++) if (t >= NAR[k].t && t < NAR[k].t + NAR[k].d) ci2 = k;
  if (ci2 !== S.capI) { S.capI = ci2; if (ci2 >= 0) ui.cap.innerHTML = '<b>Captain</b>' + esc(NAR[ci2].s); }
  const ca2 = ci2 >= 0 ? ss((t - NAR[ci2].t) / .35) * ss((NAR[ci2].t + NAR[ci2].d - t) / .5) : 0;
  ui.cap.style.opacity = S.cc ? ca2.toFixed(3) : '0';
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
  const IM = ['weic2205a', 'weic2216a', 'heic0602a', 'heic0506a', 'weic2205a', 'weic2216a', 'heic0602a', 'hudf', 'heic0506a'];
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
    hud(dt); auTick({ rumble: S.t < 6 && S.t > -4 && S.state === 'play' ? .6 : 0, whoosh: 0, tun: 0, bh: ci === 6 ? .6 : ci > 6 ? .3 : 0 });
  }
  E.wake();
}

function step(dt) {
  if (S.pm) { const pm = document.getElementById('pm'); if (!pm || !pm.classList.contains('open')) { S.pm = false; if (pm) pm.style.zIndex = ''; } }
  if (S.state === 'bang') { if (!S.paused && !S.pm) S.bt += dt * Math.min(S.spd, 4); if (S.bt >= E.bang.END) bangEnd(); S.flash = Math.max(0, S.flash - dt * 1.6); S.rate = 1; return; }
  const target = S.state === 'play' && !S.paused && !S.hold && !S.pm ? 1 : 0;
  S.rate += (target - S.rate) * (1 - Math.exp(-dt * (target ? 2.2 : 5)));
  if (S.state === 'play' && !G.on && !G.done && S.gl && S.spd <= 2 && S.t >= G_AT && S.t - G_AT < 1.5 && S.rate > .5) gameStart();
  if (G.on) { if (!S.paused && !S.pm) { G.T += dt; S.t = Math.min(S.t + dt * .11, G_AT + 2.3); } if (G.T >= G.dur) gameEnd(false); }
  else if (S.state === 'play' && S.fast) fastStep(dt);
  else if (S.state === 'play') S.t += dt * S.rate * paceAt(S.t) * S.spd;
  if (S.t < G_AT - 3) G.done = false;
  if (S.t > END + 600) S.t = END + 600;
  S.flash = Math.max(0, S.flash - dt * 1.6);
}

async function engine() {
  const cv = ui.cv;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.SRGBColorSpace; R.setClearColor(0x000000, 0);
  const maxPR = LOW ? 1 : 2; let PR = LOW ? Math.min(devicePixelRatio || 1, 1) : Math.min(Math.max(devicePixelRatio || 1, 1) * 1.25, maxPR); R.setPixelRatio(PR);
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
    m101: ['heic0602a.jpg', .32], pil: ['weic2216a.jpg', .5], cli: ['weic2205a.jpg', .29], m51: ['heic0506a.jpg', .22],
    moonC: [hi ? 'moon_lroc_4k.jpg' : 'moon_2k.jpg', hi ? 1.6 : .01], moonH: [hi ? 'moon_lola_4k.jpg' : 'moon_2k.jpg', hi ? 1.2 : .01],
    ura: ['uranus_2k.jpg', .03], nep: ['neptune_2k.jpg', .07], hudf: ['hudf.jpg', .67]
  };
  const tex = {}, waiters = {}; let critW = 0, critDone = 0, allW = 0, allDone = 0;
  const TL = new T.TextureLoader();
  const loaded = k => { const w = TX[k][1]; allDone += w; if (TX[k][2]) critDone += w; (waiters[k] || []).forEach(f => f(tex[k])); progress(); };
  Object.keys(TX).forEach(k => { allW += TX[k][1]; if (TX[k][2]) critW += TX[k][1]; });
  const req = {};
  function load(k) {
    if (req[k]) return; req[k] = 1;
    TL.load(SP + TX[k][0], t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANI; if (k === 'moonH') t.colorSpace = T.NoColorSpace; if (k === 'moon' || k === 'moonC' || k === 'moonH') { t.wrapS = t.wrapT = T.RepeatWrapping; } if (k === 'sky') { t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; } tex[k] = t; loaded(k); }, undefined, () => { tex[k] = null; loaded(k); });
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
    uTun: { value: 0 }, uTunP: { value: 0 }, uAx: { value: V(0, 0, -1) }, uT: { value: 0 }, uBl: { value: 0 }
  };
  const skyM = new T.ShaderMaterial({
    uniforms: skyU, depthTest: false, depthWrite: false, vertexShader: FSQ,
    fragmentShader: NOISE + SKYF + `uniform sampler2D tSky,tBH,tGal; uniform mat4 uInvP,uCamW; uniform mat3 uRot,uRotB; uniform float uE,uEB,uMode,uTun,uTunP,uT,uBl; uniform vec4 uWH; uniform vec3 uAx; varying vec2 vU;
    // far away galaxies: faint smudges of many colours and shapes, endless in every direction
    vec3 deep(vec3 d){ vec3 col=vec3(0.);
      for(int k=0;k<3;k++){ float sc=46.*pow(2.3,float(k)); vec3 q=d*sc; vec3 bs=floor(q-.5);
        for(int j=0;j<8;j++){ vec3 cid=bs+vec3(float(j&1),float((j>>1)&1),float((j>>2)&1)); vec3 h=vec3(h31(cid),h31(cid+17.1),h31(cid+31.7)); if(h.x<.5) continue;
          vec3 c=cid+.5+(vec3(h31(cid+3.3),h31(cid+5.9),h31(cid+8.1))-.5)*.5;
          vec3 ax=normalize(vec3(h31(cid+11.),h31(cid+13.),h31(cid+19.))-.5); vec3 off=q-c; off-=d*dot(off,d);
          float along=dot(off,ax); vec3 per=off-ax*along; float e=1.+h.z*2.5; float s=.035+pow(h.y,3.)*.12;
          float r2=(dot(per,per)+along*along*e*e)/(s*s); float g=exp(-r2)+exp(-r2*9.)*.6;
          vec3 tint=mix(vec3(1.,.72,.42),vec3(.62,.76,1.),smoothstep(.3,.8,h.y)); if(h.z>.93) tint=vec3(1.,.45,.35);
          col+=tint*g*(.25+h.z*.9)*1.6/float(k*k+1); } }
      return col; }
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
      if(uMode>1.5) col=deep(d)*uE; else if(uMode>.5){ col=texture(tBH,vU).rgb; if(uBl>.5){ vec2 px=1./vec2(textureSize(tBH,0)); vec3 b=col*.25; b+=(texture(tBH,vU+vec2(px.x,0.)).rgb+texture(tBH,vU-vec2(px.x,0.)).rgb+texture(tBH,vU+vec2(0.,px.y)).rgb+texture(tBH,vU-vec2(0.,px.y)).rgb)*.125; b+=(texture(tBH,vU+px).rgb+texture(tBH,vU-px).rgb+texture(tBH,vU+vec2(px.x,-px.y)).rgb+texture(tBH,vU-vec2(px.x,-px.y)).rgb)*.0625; col=b; } }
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
      n+=(vn3(vec3(cos(a2*3.+log(r)*5.)*9.,sin(a2*3.+log(r)*5.)*9.,r*16.))-.5)*.35;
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
      vec3 col=vec3(0.); float tr=1.; float cap=0.; vec3 ps=vec3(0.);
      for(int i=0;i<240;i++){
        if(i>=uSteps) break;
        float r2=dot(p,p); float r=sqrt(r2);
        float dt=clamp(.07*r,.012,3.5)*(r<4.?.45:1.);
        vec3 a=-1.5*h2*p/(r2*r2*r);
        v+=a*dt; vec3 pn=p+v*dt;
        if(p.y*pn.y<0.){ float f=p.y/(p.y-pn.y); vec3 c=mix(p,pn,f); float rc=length(c.xz);
          if(rc>RIN&&rc<ROUT&&tr>.01){ vec4 dc=disk(c,normalize(v)); col+=tr*dc.rgb; tr*=1.-dc.a; } }
        // hot thin gas above and below the disk: a soft volumetric glow
        float rx=length(pn.xz); if(abs(pn.y)<1.2&&rx>RIN*.9&&rx<ROUT*.8){ float hz=exp(-pn.y*pn.y*9.)*smoothstep(RIN*.9,RIN*1.4,rx)*(1.-smoothstep(ROUT*.35,ROUT*.8,rx)); col+=tr*bb(pow(RIN/rx,.8)*1.1)*hz*pow(RIN/rx,1.6)*dt*.1; }
        // the photon sphere: light that circles the hole before escaping
        ps+=tr*vec3(1.,.8,.6)*exp(-pow((r-1.5)/.06,2.))*dt*.25;
        p=pn;
        if(dot(p,p)<1.){ cap=1.; break; }
        if(r>160.&&dot(p,v)>0.) break;
      }
      vec3 sky=skyS(tSky,uRot*normalize(v))*uE;
      col+=tr*sky*(1.-cap)+ps*(1.-cap);
      gl_FragColor=vec4(col,1.);
    }`
  });
  const bhScene = new T.Scene(), fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bhQ = new T.Mesh(new T.PlaneGeometry(2, 2), bhM); bhQ.frustumCulled = false; bhScene.add(bhQ);

  /* ---------- inside Jupiter: two cloud decks ray-marched in real time, coloured by the real Jupiter map, with lightning ---------- */
  const jRT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const jU = { tSky: { value: grey }, tJ: { value: grey }, uInvP: skyU.uInvP, uCamW: skyU.uCamW, uRot: { value: new T.Matrix3() }, uP: { value: V(0, 16, 0) }, uT: { value: 0 }, uFl: { value: 0 }, uFlP: { value: V(0, 3, -60) }, uSteps: { value: LOW ? 34 : 52 } };
  when('sky', t => { if (t) jU.tSky.value = t; }); when('jup', t => { if (t) jU.tJ.value = t; });
  const jM = new T.ShaderMaterial({
    uniforms: jU, depthTest: false, depthWrite: false, vertexShader: FSQ,
    fragmentShader: NOISE + SKYF + `uniform sampler2D tSky,tJ; uniform mat4 uInvP,uCamW; uniform mat3 uRot; uniform vec3 uP,uFlP; uniform float uT,uFl; uniform int uSteps; varying vec2 vU;
    const vec3 SUN=normalize(vec3(.62,.36,-.7));
    float fb4(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
    float gT=0.;
    float dens(vec3 p,bool fine){
      vec3 q=p*vec3(.05,.09,.05)+vec3(uT*.03,0.,uT*.008);
      float w=fb4(q*.4+3.1);
      float n=fine?fb4(q+w*1.4):vn3(q+w*1.4)*.5+.25;
      // the lower deck: a rolling sea of cloud heaped into domes
      float top=2.4+w*3.4+n*1.6;
      float lo=smoothstep(-1.,.5,p.y)*(1.-smoothstep(top-1.3,top,p.y));
      // towering storm columns rising out of it
      float cell=vn3(vec3(p.x*.018,0.,p.z*.018)+7.); float th=smoothstep(.56,.86,cell); float tH=4.+th*14.;
      float tow=th*(1.-smoothstep(tH-3.,tH,p.y))*smoothstep(.15,.45,n+th*.3);
      float d=max(lo*(n-.3)*3.,tow*(n*1.3-.22)*2.2);
      // billowing, cauliflower edges
      if(fine&&d>0.&&d<.9){ float e=vn3(p*.3+vec3(0.,-uT*.25,0.))*.65+vn3(p*.75)*.35; d-=(1.-e)*.42*(1.-smoothstep(14.,50.,gT)); }
      return clamp(d,0.,1.);
    }
    // low cloud is the brown and orange of Jupiter's belts, high cloud the white of ammonia ice
    vec3 alb(vec3 p){ vec3 c=texture(tJ,vec2(fract(p.x*.0012+.31),clamp(.5+p.z*.0034+sin(p.x*.02)*.01,.02,.98))).rgb; c=pow(c,vec3(1.25))*1.15;
      return mix(c*vec3(1.,.88,.74),vec3(.95,.93,.88),smoothstep(5.,15.,p.y)); }
    void main(){
      vec4 pp=uInvP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(mat3(uCamW)*normalize(pp.xyz/pp.w));
      vec3 col=vec3(0.); float tr=1.; float t=.2; float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float tMx=8.53*pow(1.06,float(uSteps))-8.33;
      vec3 haze=vec3(.36,.29,.22);
      for(int i=0;i<64;i++){
        if(i>=uSteps||tr<.03) break;
        float dt=.5+t*.06; vec3 p=uP+d*(t+dt*jit); if((p.y>19.&&d.y>0.)||(p.y<-2.&&d.y<0.)) break;
        gT=t; float de=dens(p,true);
        if(de>.003){
          float l1=dens(p+SUN*1.3,false), l2=dens(p+SUN*3.6,false), l3=dens(p+SUN*8.,false);
          float sh=exp(-(l1*1.6+l2*1.1+l3*.9)*2.2);
          float amb=mix(.03,.22,smoothstep(0.,14.,p.y));
          vec3 a=alb(p);
          vec3 li=a*(vec3(1.,.92,.8)*sh*2.5*(.55+.45*exp(-de*2.))+vec3(.5,.52,.6)*amb);
          float fd=length(p-uFlP); li+=uFl*vec3(.72,.82,1.)*exp(-fd*.11)*14.*(.4+de);
          float k=de*dt*.95; float ab=1.-exp(-k);
          float fog=max(1.-exp(-t*.011),smoothstep(tMx*.4,tMx*.92,t)); li=mix(li,haze*.55,fog);
          col+=tr*li*ab; tr*=1.-ab;
        }
        t+=dt;
      }
      vec3 bg;
      if(d.y>0.){ bg=skyS(tSky,uRot*d)*.45*smoothstep(.04,.3,d.y)+mix(haze*.55,vec3(.03,.04,.08),smoothstep(0.,.45,d.y))+vec3(1.,.9,.75)*pow(max(dot(d,SUN),0.),900.)*60.; }
      else { bg=haze*.55; }
      bg+=vec3(1.,.8,.55)*pow(max(dot(d,SUN),0.),12.)*.25;
      bg+=uFl*vec3(.5,.6,.9)*.06*smoothstep(.2,-.2,d.y);
      col+=tr*bg;
      gl_FragColor=vec4(col,1.);
    }`
  });
  const jScene = new T.Scene(); const jQ = new T.Mesh(new T.PlaneGeometry(2, 2), jM); jQ.frustumCulled = false; jScene.add(jQ);
  const KJ = [
    [0, V(0, 27, 0), V(0, 13, -52)],
    [4, V(4, 13, -62), V(9, 9, -114)],
    [8, V(-6, 8.6, -128), V(-12, 6.2, -180)],
    [11.5, V(4, 9.5, -190), V(10, 14, -240)],
    [15, V(10, 31, -246), V(10, 46, -286)]
  ];
  const FLASH = [6.1, 6.35, 8.7, 9.6, 9.75, 11.2];

  /* ---------- region groups ---------- */
  const GA = new T.Group(), GB = new T.Group(), GO = new T.Group(), GD = new T.Group(), GM = new T.Group(); scene.add(GA, GB, GO, GD, GM);
  const SUNP = V(12000, 3000, 9000);
  // one sunlight for the hardware (ISS, Hubble, the visitor's ship) plus our own ship's floodlight so we can see them on the night side
  const sunL = new T.DirectionalLight(0xfff2e2, 3.4); sunL.position.copy(SUNP).normalize(); scene.add(sunL, sunL.target);
  const fillL = new T.DirectionalLight(0xbfd2ff, 0); scene.add(fillL, fillL.target);
  const ambL = new T.AmbientLight(0x8090b0, .05); scene.add(ambL);
  const metal = [];
  const stdM = (o) => { const m = new T.MeshStandardMaterial(o); metal.push(m); return m; };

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
  const earthU = { tDay: { value: grey }, tNight: { value: black }, tCloud: { value: black }, uSun: { value: SUNP }, uT: { value: 0 }, uNL: { value: 1 } };
  const earth = new T.Mesh(new T.SphereGeometry(RE, 160, 96), new T.ShaderMaterial({
    uniforms: earthU, vertexShader: PV,
    fragmentShader: `uniform sampler2D tDay,tNight,tCloud; uniform vec3 uSun; uniform float uT,uNL; varying vec2 vUv; varying vec3 vN,vW;
    void main(){ vec3 N=normalize(vN), L=normalize(uSun-vW), V=normalize(cameraPosition-vW); float NL=dot(N,L), NV=max(dot(N,V),0.);
      vec3 day=texture(tDay,vUv).rgb; vec2 cu=vUv+vec2(uT*.0009,0.); float cl=texture(tCloud,cu).r; float cs=texture(tCloud,cu+vec2(.0016,.0008)).r;
      float dl=smoothstep(-.12,.22,NL); float dif=max(NL,0.);
      float ocean=smoothstep(.0,.08,day.b-day.r*1.05)*(1.-cl);
      vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),70.)*ocean*1.6*smoothstep(0.,.2,NL);
      vec3 surf=day*dif*(1.-cs*.45);
      vec3 col=mix(surf,vec3(1.)*pow(dif,.8)*1.05,cl*.92);
      col+=vec3(1.,.93,.82)*sp;
      vec3 night=texture(tNight,vUv).rgb; col+=night*night*vec3(1.,.78,.5)*3.2*uNL*(1.-dl)*(1.-cl*.85);
      float fr=pow(1.-NV,2.6); col=mix(col,vec3(.32,.56,1.)*smoothstep(-.25,.6,NL)*.9,fr*.6);
      float term=smoothstep(-.15,.05,NL)*(1.-smoothstep(.05,.3,NL)); col+=vec3(.5,.2,.06)*term*.08;
      gl_FragColor=vec4(col,0.); }`
  }));
  const INDIA = (() => { const la = HOME.lat * Math.PI / 180, lo = HOME.lon * Math.PI / 180; return V(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); })();
  earth.rotation.z = .41; const eAtm = atmo(RE, 1.028, 0x5a8cff, E0); GA.add(earth, eAtm); OCC.push([E0, RE * 1.01]);
  when('eDay', t => { if (t) earthU.tDay.value = t; }); when('eNight', t => { if (t) earthU.tNight.value = t; }); when('eCloud', t => { if (t) { t.colorSpace = T.NoColorSpace; earthU.tCloud.value = t; } });

  // generic planet: real map, limb darkening, haze, optional ring shadow
  function planet(key, R, pos, o) {
    o = o || {};
    const u = { tMap: { value: grey }, uSun: { value: SUNP }, uAtm: { value: new T.Color(o.atm || 0x000000) }, uAtmK: { value: o.atmK || 0 }, uLimb: { value: o.limb || 0 }, uWrap: { value: o.wrap || 0 }, uE: { value: o.e || 1 }, uBump: { value: o.bump || 0 }, tH: { value: black }, uHB: { value: 0 },
      uRing: { value: new T.Vector4(0, 0, 0, 0) }, uRingN: { value: V(0, 1, 0) }, uCen: { value: pos }, tRing: { value: black } };
    const m = new T.Mesh(new T.SphereGeometry(R, 128, 80), alphaB(new T.ShaderMaterial({
      uniforms: u, vertexShader: PV,
      fragmentShader: `uniform sampler2D tMap,tRing,tH; uniform vec3 uSun,uAtm,uCen,uRingN; uniform float uAtmK,uLimb,uWrap,uE,uBump,uHB; uniform vec4 uRing; varying vec2 vUv; varying vec3 vN,vW;
      void main(){ vec3 N=normalize(vN), L=normalize(uSun-vW), V=normalize(cameraPosition-vW);
        vec3 alb=texture(tMap,vUv).rgb;
        float bk=uBump, h=dot(alb,vec3(.333)); if(uHB>0.){ h=texture(tH,vUv).r; bk=uHB; }
        if(bk>0.){ vec3 dpx=dFdx(vW),dpy=dFdy(vW); float dhx=dFdx(h)*bk,dhy=dFdy(h)*bk; vec3 r1=cross(dpy,N),r2=cross(N,dpx); float det=dot(dpx,r1); N=normalize(abs(det)*N-sign(det)*(dhx*r1+dhy*r2)); }
        float NL=dot(N,L), NV=max(dot(normalize(vN),V),0.);
        float dif=max((NL+uWrap)/(1.+uWrap),0.); dif=pow(dif,.9);
        float limb=mix(1.,pow(NV,.3),uLimb);
        vec3 col=alb*dif*limb*1.15;
        if(uRing.z>0.){ float dn=dot(L,uRingN); float tt=-dot(vW-uCen,uRingN)/(abs(dn)>1e-4?dn:1e-4); vec3 q=vW+L*tt; float rr=length(q-uCen); float uu=(rr-uRing.x)/(uRing.y-uRing.x);
          float a=textureLod(tRing,vec2(clamp(uu,0.,1.),.5),1.).a*step(0.,tt)*step(0.,uu)*step(uu,1.); col*=1.-a*.8; }
        float fr=pow(1.-NV,3.); col+=uAtm*fr*uAtmK*smoothstep(-.25,.5,dot(normalize(vN),L));
        gl_FragColor=vec4(col,uE); }`
    })));
    m.material.depthWrite = true; m.renderOrder = 1; m.position.copy(pos); (o.grp || GA).add(m); if (!o.grp) OCC.push([pos, R]);
    when(key, t => { if (t) u.tMap.value = t; });
    m.userData.u = u; return m;
  }
  const MOONP = V(-60, 10, -80), RM = 2.7;
  const moon = planet('moonC', RM, MOONP, { wrap: 0 });
  // NASA LOLA laser altimeter heights light the real craters and mountains (desktop)
  if (hi) when('moonH', t => { if (t) { moon.userData.u.tH.value = t; moon.userData.u.uHB.value = .065; } });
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
    // boulders sitting on the surface (real asteroids like Bennu and Itokawa are rubble piles)
    const bo = [], nbo = opt.boulders == null ? 40 : opt.boulders;
    for (let i = 0; i < nbo; i++) { const u = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u); bo.push([q * Math.cos(a), u, q * Math.sin(a), .03 + Math.pow(r(), 3) * .11, .4 + r() * .5]); }
    const lobe = opt.lobe ? [r() * 2 - 1, r() * .6 - .3, r() * 2 - 1] : null;
    // fracture planes: real asteroids are broken pieces, with flat faces and sharp edges, not smooth lumps
    const cuts = []; const ncut = opt.cuts == null ? 9 : opt.cuts; for (let i = 0; i < ncut; i++) { const u = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u); cuts.push([q * Math.cos(a), u, q * Math.sin(a), .62 + r() * .3]); }
    for (let i = 0; i < verts.length; i += 3) {
      const x = verts[i], y = verts[i + 1], z = verts[i + 2];
      let h = 1 + (fbmJ(x * 1.1 + 3, y * 1.1, z * 1.1, seed, 3) - .5) * 1.0;
      h += (1 - Math.abs(fbmJ(x * 3.2, y * 3.2, z * 3.2, seed + 9, oct) * 2 - 1)) * .07;
      h += (fbmJ(x * 9, y * 9, z * 9, seed + 21, 3) - .5) * .035;
      for (const c of cuts) { const dn = x * c[0] + y * c[1] + z * c[2]; if (dn > .05) { const lim = c[3] / dn; const k = .035; h = h < lim ? h - Math.max(0, k - (lim - h)) * Math.max(0, k - (lim - h)) / (4 * k) : lim - Math.max(0, k - (h - lim)) * Math.max(0, k - (h - lim)) / (4 * k); } }
      if (lobe) { const l = Math.hypot(lobe[0], lobe[1], lobe[2]) || 1, dd = (x * lobe[0] + y * lobe[1] + z * lobe[2]) / l; h += Math.max(0, dd) * .35 - Math.exp(-dd * dd / .02) * .12; }
      for (const c of cr) { const dt = clamp(x * c[0] + y * c[1] + z * c[2], -1, 1), d = Math.acos(dt) / c[3]; if (d < 1.6) h += c[4] * c[3] * ((d < 1 ? d * d - 1 : 0) * .9 + .32 * Math.exp(-Math.pow((d - 1) / .2, 2))); }
      for (const b of bo) { const dt = clamp(x * b[0] + y * b[1] + z * b[2], -1, 1), d = Math.acos(dt) / b[3]; if (d < 1.4) h += b[3] * b[4] * Math.sqrt(Math.max(0, 1 - d * d * .52)) * .9; }
      verts[i] = x * h * ex[0]; verts[i + 1] = y * h * ex[1]; verts[i + 2] = z * h * ex[2];
    }
    // cavity shading: vertices lower than their neighbours (crater floors, gaps between boulders) get darker
    const nv = verts.length / 3, sum = new Float32Array(nv), cnt = new Float32Array(nv), rad = new Float32Array(nv);
    for (let i = 0; i < nv; i++) rad[i] = Math.hypot(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]);
    for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; sum[a] += rad[b] + rad[c]; sum[b] += rad[a] + rad[c]; sum[c] += rad[a] + rad[b]; cnt[a] += 2; cnt[b] += 2; cnt[c] += 2; }
    const ao = new Float32Array(nv); for (let i = 0; i < nv; i++) { const av = sum[i] / Math.max(1, cnt[i]); ao[i] = clamp(1 + (rad[i] - av) / av * .17 * (detail + 1) * (detail + 1), .25, 1.15); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); g.setAttribute('ao', new T.BufferAttribute(ao, 1)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); src.dispose(); return g;
  }
  // rocks: lunar-regolith texture, a procedural micro-relief normal (stable, no screen-space speckle), cavity darkening,
  // and the Lommel-Seeliger law that makes airless rocks look like the photos from NEAR, Hayabusa and OSIRIS-REx
  const rockU = (tint, e, det) => ({ tRock: { value: grey }, uSun: { value: SUNP }, uTint: { value: new T.Color(...tint) }, uE: { value: e || 1 }, uTS: { value: .55 }, uDet: { value: det == null ? 1 : det }, uPopD: { value: 14 }, uAmb: { value: .025 } });
  const ROCKV = `attribute float ao; varying vec3 vW,vN,vO,vNo,vTi; varying float vS,vAO; varying mat3 vM; uniform float uTS;
    void main(){ mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
      m=m*instanceMatrix;
    #endif
      vTi=vec3(1.);
    #ifdef USE_INSTANCING_COLOR
      vTi=instanceColor;
    #endif
      vec4 w=m*vec4(position,1.); vW=w.xyz; vS=length(m[0].xyz); vM=mat3(m)/max(vS,1e-5); vN=normalize(vM*normal); vO=position*uTS; vNo=normal; vAO=ao; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const ROCKF = NOISE + `uniform sampler2D tRock; uniform vec3 uSun,uTint; uniform float uE,uDet,uPopD,uAmb; varying vec3 vW,vN,vO,vNo,vTi; varying float vS,vAO; varying mat3 vM;
    vec3 tri(vec3 p,vec3 n){ vec3 w=pow(abs(n),vec3(4.)); w/=dot(w,vec3(1.)); return texture(tRock,p.yz).rgb*w.x+texture(tRock,p.xz).rgb*w.y+texture(tRock,p.xy).rgb*w.z; }
    float rel(vec3 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*(1.-abs(vn3(p)*2.-1.)); p=p*2.13+vec3(3.1,1.7,5.3); a*=.5; } return s; }
    void main(){ vec3 N=normalize(vN); vec3 no=normalize(vNo);
      vec3 a0=tri(vO,no); vec3 a=a0*.6+tri(vO*4.3+1.7,no)*.5;
      float fp=length(fwidth(vO));
      float dk=uDet*(1.-smoothstep(.015,.07,fp));
      if(dk>.01){ vec3 q=vO*14.; float e=.05; float h0=rel(q);
        vec3 g=vec3(rel(q+vec3(e,0.,0.))-h0,rel(q+vec3(0.,e,0.))-h0,rel(q+vec3(0.,0.,e))-h0)/e;
        g-=no*dot(g,no); N=normalize(N-vM*g*.09*dk); }
      vec3 L=normalize(uSun-vW), V=normalize(cameraPosition-vW);
      float mu0=max(dot(N,L),0.), mu=max(dot(N,V),0.);
      float ls=mu0/(mu0+mu+1e-3)*2.;
      float ph=acos(clamp(dot(L,V),-1.,1.));
      float opp=1.+.5*exp(-ph/.09);
      float br=mix(mu0,ls,.32)*opp*smoothstep(-.06,.12,dot(normalize(vN),L));
      vec3 alb=a*uTint*vTi*(.78+.44*vn3(vO*2.7+11.));
      float ao=mix(1.,vAO,.85);
      vec3 col=alb*br*1.75*ao+alb*uAmb*ao;
      float vd=length(cameraPosition-vW); float pop=1.-smoothstep(uPopD*.45,uPopD,vd/max(vS,.001)*.6);
      gl_FragColor=vec4(col*uE,pop); }`;
  const rockMats = [];
  function rockMat(tint, e, det) { const u = rockU(tint, e, det); const m = new T.ShaderMaterial({ uniforms: u, vertexShader: ROCKV, fragmentShader: ROCKF }); rockMats.push(u); return m; }
  when('moon', t => { if (t) rockMats.forEach(u => u.tRock.value = t); });
  const BELTSUN = V(-11000, 5200, -2600);
  const rockM = rockMat([.33, .31, .29], 1.0, 0), heroM = rockMat([.33, .31, .29], 1.0, 1), iceM = rockMat([1.15, 1.12, 1.06], 1.0, 0), oumM = rockMat([.55, .33, .25], 1.0, 1);
  rockM.uniforms.uSun.value = heroM.uniforms.uSun.value = BELTSUN;

  /* ---------- the camera path: hand-placed keyframes, smooth in time (cubic Hermite) ---------- */
  const sN = SUNP.clone().normalize(), uN = V(0, 0, 0).crossVectors(V(0, 0, 0).crossVectors(sN, V(0, 1, 0)), sN).normalize();
  const orbitPos = th => sN.clone().multiplyScalar(-Math.cos(th) * 34).addScaledVector(uN, Math.sin(th) * 34);
  const deg = Math.PI / 180;
  const kit = makeOrbit(T, { LOW, ANI, rng, sN, uN, RE, addB, glowTex }); GA.add(kit.meteors, kit.cometG);
  const KH = [V(0, 0, 0), V(0, 0, 0)]; kit.handover(KH[0], KH[1]);
  const EQ0 = new T.Quaternion(), EQ = new T.Quaternion(), EAX = V(0, 0, 0);
  { kit.frameAt(-10.5); const tgt = kit.stationS0.clone().normalize(); const fz = V(0, 0, 0); kit.frameAt(-10.3); fz.copy(kit.stationS0).normalize().sub(tgt).normalize(); tgt.addScaledVector(fz, .14).normalize(); EQ0.setFromUnitVectors(INDIA, tgt); EAX.set(0, 1, 0).applyQuaternion(EQ0); }
  // Saturn ring crossing point (B ring), computed from the arrival direction
  const ARRV = V(190, 20, -2250), arr = ARRV.clone().sub(SATP), side = Math.sign(arr.dot(RN)) || 1;
  const rdir = arr.clone().addScaledVector(RN, -arr.dot(RN)).normalize(), tang = V(0, 0, 0).crossVectors(RN, rdir).normalize();
  const PC = SATP.clone().addScaledVector(rdir, RS * 1.72);
  const WHP = PC.clone().add(V(0, 0, -620)).addScaledVector(RN, -side * 170), WHR = 42;
  const KA = [
    [kit.T_END, KH[0], KH[1]],
    [21, V(-40, 8, -38), V(-58, 10, -78)],
    [28, MOONP.clone().add(V(7.6, 2.6, 4.8)), MOONP.clone().add(V(-2, 0, -14))],
    [36, V(-66, 12, -128), V(-52, -6, -300)],
    [48, V(-56, -6, -290), MARSP],
    [60, MARSP.clone().add(V(9, 4.5, 13.5)), MARSP.clone().add(V(-1, 0, -6))],
    [72, V(-26, -18, -470), V(-6, -14, -580)],
    [82, V(-12, -16, -560), V(4, -12, -660)],
    [96, V(12, -4, -700), V(14, 2, -820)],
    [110, V(-6, 6, -830), V(-2, 10, -960)],
    [124, V(0, 12, -960), JUPP],
    [131.5, V(-36, 44, -1116), JUPP.clone().add(V(20, 10, 0))],
    [137.5, JUPP.clone().addScaledVector(V(110, 60, 180).normalize(), RJ * 1.008), JUPP.clone().addScaledVector(V(30, 10, 200).normalize(), RJ * .97)],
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
  // B's own clock: 0 out of the wormhole into the Eagle Nebula, 17 the Carina Nebula, 38 into the galaxy disc, 68 high above it
  const KB = [
    [0, V(300, -260, -700), PILP],
    [9, V(-700, -440, -1950), PILP.clone().add(V(-420, 0, 0)), PILP],
    [17, PILP.clone().add(V(250, 60, 1500)), PILP.clone().add(V(-480, 0, 0)), PILP],
    [25, V(-150, -380, -3500), CLIP.clone().add(V(-500, 0, 0)), CLIP],
    [36, CLIP.clone().add(V(-450, -20, 1500)), CLIP.clone().add(V(-560, 0, 0)), CLIP],
    [38.6, V(900, 20, 900), V(300, -40, -300)],
    [46, V(560, 8, 260), V(200, -60, -500)],
    [56, V(340, 420, 980), V(-160, -40, -160), V(60, -40, -160)],
    [68, V(0, 1550, 2500), V(-620, -80, 0), V(0, -80, 0)]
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
  // a supernova beside the Cosmic Cliffs: placed off the flight path, its shockwave timed to reach us
  const NOVA_HIT = 29.4, novaAt = (K, side) => { const P = herm(K, 27.7, 1, V(0, 0, 0)), L = herm(K, 27.7, 2, V(0, 0, 0)), f = L.clone().sub(P).normalize(), r = f.clone().cross(V(0, 1, 0)).normalize(), u = r.clone().cross(f); return P.addScaledVector(f, 1500).addScaledVector(r, side).addScaledVector(u, 170); };
  const novaP = [novaAt(KB, 560), novaAt(KBm, 150)], nova = makeNova(T, { LOW, addB, glowTex, rng, pos: novaP, dHit: [novaP[0].distanceTo(herm(KB, NOVA_HIT, 1, V(0, 0, 0))), novaP[1].distanceTo(herm(KBm, NOVA_HIT, 1, V(0, 0, 0)))], hitT: NOVA_HIT });
  GB.add(nova.grp);
  // the Big Bang, opening and finale
  const bang = makeBang(T, { LOW, addB, glowTex, rng }); E.bang = bang;
  // region C: black hole in units of its Schwarzschild radius
  // C's own clock: 0-16 the long approach, 16-24 a close orbit, 24-30 the plunge through the event horizon
  const _sd = V(0, 0, 0);
  function bhPath(t, pos, look) {
    const e = s5(clamp(t / 16, 0, 1)), e2 = ss(clamp((t - 16) / 8, 0, 1)), e3 = Math.pow(clamp((t - 24) / 5.6, 0, 1), 1.7);
    const r = mix(mix(mix(78, 19, e), 9.5, e2), 1.18, e3);
    const a = -.35 + .9 * e + t * .028 + e2 * .7 + e3 * 1.3;
    const y = mix(mix(mix(9, 1.35, e), .95, e2), .12, e3) + Math.sin(t * .11) * .25 * (1 - e3);
    pos.set(Math.sin(a) * r, y, Math.cos(a) * r);
    _sd.set(Math.cos(a), 0, -Math.sin(a)); look.set(0, 0, 0).addScaledVector(_sd, -r * (innerWidth / innerHeight < .8 ? 0 : .2) * (1 - e3));
  }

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
    // three families like the real belt: dark carbon-rich (C), stony brown (S), a few bright metallic (M)
    const n4 = [0, 0, 0, 0], col = new T.Color();
    for (const b of bd) { const x = r(); if (x < .62) col.setRGB(.55 + r() * .1, .55 + r() * .08, .57 + r() * .08); else if (x < .93) col.setRGB(.86 + r() * .1, .8 + r() * .08, .72 + r() * .06); else col.setRGB(1.2, 1.2, 1.25); belts[b.k].setColorAt(n4[b.k]++, col); }
    belts.forEach(b => { if (b.instanceColor) b.instanceColor.needsUpdate = true; });
  }
  const heroDefs = [[84, 9, 4.2, 101], [91, -12, 6.5, 103], [99, 7.5, 3.4, 105], [106, -9.5, 5.2, 107], [114, 11, 7.5, 109], [119.5, 6, 2.6, 111]];
  const heroes = heroDefs.map(([tt, off, s, seed]) => {
    const g = rockGeo(LOW ? 26 : 56, seed, { elong: 1.3, oct: 6, craters: 22, lobe: seed % 4 === 3, boulders: 80 }); const m = new T.Mesh(g, heroM);
    herm(KA, tt, 1, pp); herm(KA, tt + .5, 1, tmp); const fwd = tmp.sub(pp).normalize(), rt = V(0, 0, 0).crossVectors(fwd, V(0, 1, 0)).normalize();
    m.position.copy(pp).addScaledVector(rt, off).addScaledVector(V(0, 1, 0), off * .25); m.scale.setScalar(s); m.rotation.set(seed, seed * .7, seed * 1.3);
    m.userData.w = V((seed % 3 - 1) * .05, .04, .03); GA.add(m); return m;
  });
  // the pilot moment: rocks come at you in the camera's own frame, so it works wherever the path goes
  const GA_X = 9, GA_Y = 5.2, grs = [], gF = V(0, 0, 0), gR = V(0, 0, 0), gU = V(0, 0, 0), gB = V(0, 0, 0);
  let grLive = 0, grNext = 0, gVX = 0, gShake = 0, gHit = 0;
  {
    const gg = [rockGeo(LOW ? 14 : 28, 201, { elong: 1.4, craters: 10, boulders: 24 }), rockGeo(LOW ? 14 : 28, 203, { craters: 14, boulders: 30 }), rockGeo(LOW ? 14 : 28, 205, { elong: 1.8, lobe: true, craters: 8 })];
    const r = rng(41);
    for (let i = 0; i < 18; i++) { const m = new T.Mesh(gg[i % 3], heroM); m.visible = false; m.frustumCulled = false; m.userData = { live: false, x: 0, y: 0, d: 0, s: 1, v: 60, w: V(r() - .5, r() - .5, r() - .5).multiplyScalar(2.4) }; GA.add(m); grs.push(m); }
  }
  E.gameReset = () => { grs.forEach(m => { m.visible = false; m.userData.live = false; }); grLive = 0; grNext = .9; G.px = G.py = 0; gVX = 0; };
  function spawnRock(fr) {
    const m = grs.find(g => !g.userData.live); if (!m) return; const u = m.userData, aim = Math.random() < .65;
    u.s = 1.1 + Math.random() * 2.3; m.scale.setScalar(u.s);
    u.x = aim ? G.px * GA_X + (Math.random() - .5) * 5 : (Math.random() - .5) * 2 * (GA_X + 5); u.y = aim ? G.py * GA_Y + (Math.random() - .5) * 3.5 : (Math.random() - .5) * 2 * (GA_Y + 3);
    u.d = 260; u.v = mix(72, 108, fr) * (.9 + Math.random() * .2); u.live = true; m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  }
  function autopilot() {
    let best = null, bd = 1e9; const ox = G.px * GA_X, oy = G.py * GA_Y;
    for (const m of grs) { const u = m.userData; if (!u.live || u.d < 0 || u.d > 170) continue; if (Math.abs(u.x - ox) < u.s + 3 && Math.abs(u.y - oy) < u.s + 2.6 && u.d < bd) { bd = u.d; best = u; } }
    if (best) { let dir = ox >= best.x ? 1 : -1, nx = (best.x + dir * (best.s + 4.2)) / GA_X; if (Math.abs(nx) > 1) { dir = -dir; nx = (best.x + dir * (best.s + 4.2)) / GA_X; } G.tx = clamp(nx, -1, 1); G.ty *= .98; }
  }
  function gameCam(dt, now) {
    gF.subVectors(cL, cP).normalize(); gR.crossVectors(gF, UP).normalize(); gU.crossVectors(gR, gF).normalize(); gB.copy(cP);
    if (G.on) {
      const k = G.keys || {}; if (k.l || k.r || k.u || k.d) { G.tx = clamp(G.tx + ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * dt * 2.2, -1, 1); G.ty = clamp(G.ty + ((k.u ? 1 : 0) - (k.d ? 1 : 0)) * dt * 2.2, -1, 1); }
      if (now - G.inT > 2500) autopilot();
      const fr = clamp(G.T / G.dur, 0, 1); ui.gBar.style.width = (fr * 100).toFixed(1) + '%';
      grNext -= dt; if (grNext <= 0 && G.T < G.dur - 2.4) { spawnRock(fr); grNext = mix(.85, .4, fr) * (.75 + Math.random() * .5); }
    } else { G.tx *= Math.exp(-dt * 2); G.ty *= Math.exp(-dt * 2); }
    const opx = G.px; G.px += (G.tx - G.px) * (1 - Math.exp(-dt * 4.5)); G.py += (G.ty - G.py) * (1 - Math.exp(-dt * 4.5));
    if (dt > 0) gVX += ((G.px - opx) / dt - gVX) * (1 - Math.exp(-dt * 6));
    const ox = G.px * GA_X, oy = G.py * GA_Y; cP.addScaledVector(gR, ox).addScaledVector(gU, oy); cL.addScaledVector(gR, ox).addScaledVector(gU, oy);
    grLive = 0;
    for (const m of grs) {
      const u = m.userData; if (!u.live) continue;
      const pd = u.d; u.d -= u.v * dt;
      if (pd > 0 && u.d <= 0 && G.on) {
        const dd = Math.hypot(u.x - ox, u.y - oy);
        if (dd < u.s * .95 + 1.2) { G.hits++; gShake = 1; gHit = 1; ping(95, 28, .6, .8, 'triangle'); ping(300, 60, .25, .35, 'sawtooth'); u.live = false; m.visible = false; }
        else { G.dodged++; if (dd < u.s + 5) ping(900, 260, .35, .12, 'sawtooth'); }
        ui.gC.innerHTML = 'Dodged <i>' + G.dodged + '</i> · Hits <i>' + G.hits + '</i>'; if (!u.live) continue;
      }
      if (u.d < -14) { u.live = false; m.visible = false; continue; }
      grLive++; m.position.copy(gB).addScaledVector(gR, u.x).addScaledVector(gU, u.y).addScaledVector(gF, u.d);
      m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt; m.rotation.z += u.w.z * dt; m.visible = true;
    }
    if (gShake > .01) cL.addScaledVector(gR, Math.sin(now * .051) * gShake * .9).addScaledVector(gU, Math.cos(now * .043) * gShake * .7);
    gShake *= Math.exp(-dt * 3.5); gHit *= Math.exp(-dt * 2.8); ui.hitfx.style.opacity = gHit > .01 ? gHit.toFixed(3) : '0';
  }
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
  const PTV = `attribute float size; uniform float uScale,uGain,uNear,uMaxPx; uniform vec3 uTint; varying vec3 vC;
    void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float z=-mv.z; float px=size*length(modelMatrix[0].xyz)*uScale/max(z,.001);
      float a=1.; if(px<1.6){ a=px*px/2.56; px=1.6; } if(px>uMaxPx){ a*=uMaxPx/px; px=uMaxPx; } a*=smoothstep(uNear*.2,uNear,z); vC=color*uTint*uGain*a; gl_PointSize=px; }`;
  const PTF = `varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; float r2=dot(d,d)*4.; if(r2>1.) discard; float a=exp(-r2*3.6)-.027; gl_FragColor=vec4(vC*max(a,0.),0.); }`;
  const ptMats = [];
  function ptMat(gain, near, tint, maxPx) { const u = { uScale: { value: 500 }, uGain: { value: gain }, uNear: { value: near }, uTint: { value: new T.Color(...(tint || [1, 1, 1])) }, uMaxPx: { value: maxPx || 64 } }; ptMats.push(u); const m = addB(new T.ShaderMaterial({ uniforms: u, vertexColors: true, vertexShader: PTV, fragmentShader: PTF })); m.userData.u = u; return m; }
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
  const youHere = V(GALR * .56, 0, GALR * .2); // where the Sun would sit in a galaxy like this, about half way out

  /* ---------- Earth orbit: the International Space Station, Hubble, and satellite glints ---------- */
  const panelTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); const r = rng(5);
    g.fillStyle = '#1b130c'; g.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 512; y += 8) for (let x = 0; x < 256; x += 8) { const v = 120 + r() * 50; g.fillStyle = 'rgb(' + (v + 70 | 0) + ',' + (v * .78 | 0) + ',' + (v * .34 | 0) + ')'; g.fillRect(x + 1, y + 1, 6, 6); }
    g.fillStyle = '#120d09'; for (let y = 0; y < 512; y += 64) g.fillRect(0, y, 256, 3); g.fillRect(126, 0, 4, 512);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = ANI; return t; })();
  const mWhite = stdM({ color: 0xe4e0d8, roughness: .6, metalness: .1 }), mGrey = stdM({ color: 0x9a9da2, roughness: .35, metalness: .8 }), mDark = stdM({ color: 0x24262b, roughness: .45, metalness: .7 }),
    mArr = stdM({ map: panelTex, roughness: .28, metalness: .35 }), mGold = stdM({ color: 0xd4a23a, roughness: .3, metalness: 1 }), mFoil = stdM({ color: 0xb9bcc2, roughness: .32, metalness: .9 });
  const bx = (w, h, d, m, x, y, z, grp) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); grp.add(o); return o; };
  const cy = (r, l, m, x, y, z, axis, grp) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, l, 28, 1), m); o.position.set(x, y, z); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; grp.add(o); return o; };
  const NS = 110, sat0 = []; { const r = rng(21); for (let i = 0; i < NS; i++) { const tr = i < 26, R = tr ? 10.9 : 10.55 + Math.pow(r(), 1.6) * 5.5; sat0.push({ R, inc: tr ? .95 : r() * Math.PI, node: tr ? 1.2 : r() * 6.283, ph: tr ? -i * .032 : r() * 6.283, w: (tr ? .12 : .12 * Math.pow(10.6 / R, 1.5)) * (tr || r() < .7 ? 1 : -1), b: tr ? .7 : .35 + r() * .9 }); } }
  const sgP = new Float32Array(NS * 3), sgC = new Float32Array(NS * 3), sgG = new T.BufferGeometry(); sgG.setAttribute('position', new T.BufferAttribute(sgP, 3)); sgG.setAttribute('color', new T.BufferAttribute(sgC, 3));
  const sGl = new T.Points(sgG, addB(new T.ShaderMaterial({ vertexColors: true, vertexShader: `varying vec3 vC; void main(){ vC=color; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=3.2; }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; gl_FragColor=vec4(vC*exp(-dot(d,d)*20.),0.); }` })));
  sGl.frustumCulled = false; GA.add(sGl);
  const _q1 = new T.Quaternion(), _ax = V(0, 0, 0);
  function orbitLayer(tt) {
    for (let i = 0; i < NS; i++) { const s = sat0[i], a = s.ph + s.w * tt; tmp.set(Math.cos(a) * s.R, 0, Math.sin(a) * s.R); tmp.applyAxisAngle(_ax.set(1, 0, 0), s.inc).applyAxisAngle(_ax.set(0, 1, 0), s.node);
      sgP[i * 3] = tmp.x; sgP[i * 3 + 1] = tmp.y; sgP[i * 3 + 2] = tmp.z; const dp = tmp.dot(sN), lit = dp > 0 || tmp.clone().addScaledVector(sN, -dp).length() > RE ? 1 : 0;
      const f = s.b * lit * (.75 + .25 * Math.sin(tt * 2.3 + i * 1.7)) * (Math.sin(tt * .9 + i) > .93 ? 4 : 1); sgC[i * 3] = f; sgC[i * 3 + 1] = f * .97; sgC[i * 3 + 2] = f * .93; }
    sgG.attributes.position.needsUpdate = true; sgG.attributes.color.needsUpdate = true;
  }

  /* ---------- the outer solar system: Uranus, Neptune, a visitor, an interstellar rock, and a wormhole out ---------- */
  const URP = V(0, 0, -300), RU = 40, NEP = V(380, -60, -1250), RNE = 39, WHO = V(150, 40, -2300);
  const ura = planet('ura', RU, URP, { limb: .35, atm: 0x9fe3ea, atmK: .45, wrap: .08, grp: GO });
  const AXU = V(.55, .12, .83).normalize(); ura.quaternion.setFromUnitVectors(V(0, 1, 0), AXU); GO.add(atmo(RU, 1.03, 0x7fd8e6, URP));
  const uRing = new T.Mesh(new T.RingGeometry(RU * 1.6, RU * 2.06, 384, 1), alphaB(new T.ShaderMaterial({ uniforms: { uE: { value: 1 } }, side: T.DoubleSide, depthWrite: false,
    vertexShader: `varying float vR; void main(){ vR=length(position.xy); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uE; varying float vR; float b(float r,float c,float w){ return exp(-pow((r-c)/w,2.)); }
      void main(){ float r=vR/${RU}.; float a=b(r,1.64,.004)*.45+b(r,1.67,.004)*.35+b(r,1.73,.005)*.5+b(r,1.79,.004)*.4+b(r,1.85,.004)*.5+b(r,2.0,.011)*.95; gl_FragColor=vec4(vec3(.32,.33,.35)*a*uE,a*.4*uE); }` })));
  uRing.position.copy(URP); uRing.quaternion.setFromUnitVectors(V(0, 0, 1), AXU); uRing.renderOrder = 2; GO.add(uRing);
  const nep = planet('nep', RNE, NEP, { limb: .45, atm: 0x4f7dff, atmK: .5, wrap: .06, grp: GO }); nep.rotation.z = .49; GO.add(atmo(RNE, 1.025, 0x3c6cff, NEP));
  const SUNO = SUNP.clone().normalize().multiplyScalar(20000);
  const sunStar = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(9, 8, 6.5) }))); sunStar.scale.setScalar(520); sunStar.position.copy(SUNO); GO.add(sunStar);
  const KO = [
    [0, V(-30, 25, 120), URP],
    [6, URP.clone().add(V(95, 25, 70)), URP],
    [10.5, URP.clone().add(V(60, -10, -120)), NEP],
    [16, NEP.clone().add(V(-120, 30, 190)), NEP],
    [21, NEP.clone().add(V(80, 12, -30)), NEP.clone().add(V(-40, 0, -250))],
    [26, NEP.clone().add(V(150, 40, -420)), WHO],
    [31, WHO.clone().add(V(0, 0, WHR * 1.1)), WHO.clone().add(V(0, 0, -60))],
    [37.5, WHO.clone().add(V(0, 0, -WHR * 1.2)), WHO.clone().add(V(0, 0, -200))]
  ];
  // the visitor: a dark disc ship with a lit cabin, three watchers inside, rim lights and a scanning beam (fiction)
  const cabTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#02100e'); gr.addColorStop(.45, '#0d5a50'); gr.addColorStop(.8, '#43e0c0'); gr.addColorStop(1, '#0b3a34'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 6; i++) { const x = i * 1024 / 6 + 85 + (i % 2) * 14, s = .85 + (i % 3) * .12; g.fillStyle = '#010303';
      g.beginPath(); g.ellipse(x, 252, 62 * s, 46 * s, 0, 0, Math.PI * 2); g.fill(); g.fillRect(x - 9 * s, 170, 18 * s, 60);
      g.beginPath(); g.ellipse(x, 128, 36 * s, 50 * s, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.ellipse(x, 168, 17 * s, 20 * s, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(120,255,225,.55)'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(x + e * 15 * s, 130, 11 * s, 5 * s, e * .45, 0, Math.PI * 2); g.fill(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t; })();
  const ufo = new T.Group();
  const prof = [[0, .5], [.6, .48], [1.4, .4], [2.6, .21], [3.6, .05], [3.9, 0], [3.65, -.1], [2.7, -.3], [1.3, -.48], [0, -.55]].map(p => new T.Vector2(p[0], p[1]));
  ufo.add(new T.Mesh(new T.LatheGeometry(prof, 128), stdM({ color: 0x2b2f36, roughness: .2, metalness: .95 })));
  const dome = new T.Mesh(new T.SphereGeometry(1.3, 64, 24, 0, Math.PI * 2, 0, Math.PI * .5), new T.MeshBasicMaterial({ map: cabTex, color: new T.Color(2.4, 2.4, 2.4) })); dome.position.y = .42; dome.scale.y = .8; ufo.add(dome);
  const uRingL = new T.Mesh(new T.TorusGeometry(2.25, .08, 12, 160), new T.MeshBasicMaterial({ color: new T.Color(.5, 3.4, 2.7) })); uRingL.rotation.x = Math.PI / 2; uRingL.position.y = -.4; ufo.add(uRingL);
  const NRL = 28, rlP = new Float32Array(NRL * 3), rlC = new Float32Array(NRL * 3); for (let i = 0; i < NRL; i++) { const a = i / NRL * 6.2832; rlP[i * 3] = Math.cos(a) * 3.8; rlP[i * 3 + 2] = Math.sin(a) * 3.8; rlP[i * 3 + 1] = .02; }
  const rlG = new T.BufferGeometry(); rlG.setAttribute('position', new T.BufferAttribute(rlP, 3)); rlG.setAttribute('color', new T.BufferAttribute(rlC, 3));
  const rimL = new T.Points(rlG, addB(new T.ShaderMaterial({ vertexColors: true, vertexShader: `varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(60./-mv.z,2.,14.); }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; gl_FragColor=vec4(vC*exp(-dot(d,d)*18.),0.); }` }))); rimL.frustumCulled = false; ufo.add(rimL);
  const beamG = new T.ConeGeometry(9, 70, 64, 1, true); beamG.translate(0, -35, 0);
  const beamU = { uT: { value: 0 }, uA: { value: 0 } };
  const beam = new T.Mesh(beamG, addB(new T.ShaderMaterial({ uniforms: beamU, side: T.DoubleSide,
    vertexShader: `varying float vY; varying vec3 vN,vW; void main(){ vY=-position.y/70.; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT,uA; varying float vY; varying vec3 vN,vW; void main(){ vec3 V=normalize(cameraPosition-vW); float e=1.-abs(dot(normalize(vN),V));
      float b=pow(1.-vY,2.2)*(.06+.94*e*e*e)*(.7+.3*sin(vY*60.-uT*14.)); gl_FragColor=vec4(vec3(.35,1.,.85)*b*uA*.32,0.); }` })));
  beam.frustumCulled = false; ufo.add(beam); ufo.scale.setScalar(2.4); GO.add(ufo);
  const UFOP = V(0, 0, 0), _f = V(0, 0, 0), _r = V(0, 0, 0), _u = V(0, 0, 0);
  { herm(KO, 19.6, 1, pp); herm(KO, 19.9, 1, tmp); _f.subVectors(tmp, pp).normalize(); _r.crossVectors(_f, V(0, 1, 0)).normalize(); UFOP.copy(pp).addScaledVector(_f, 62).addScaledVector(V(0, 1, 0), 13).addScaledVector(_r, -16); }
  const oum = new T.Mesh(rockGeo(LOW ? 14 : 30, 313, { elong: 3.6, craters: 5, boulders: 12 }), oumM); oum.scale.set(2.6, 1.1, 1.1); GO.add(oum);
  const OUMP = V(0, 0, 0); { herm(KO, 24.6, 1, pp); herm(KO, 24.9, 1, tmp); _f.subVectors(tmp, pp).normalize(); _r.crossVectors(_f, V(0, 1, 0)).normalize(); OUMP.copy(pp).addScaledVector(_r, 9).addScaledVector(V(0, 1, 0), 2.5).addScaledVector(_f, 6); }

  /* ---------- intergalactic space: the Hubble Ultra Deep Field turned into 3D, then the cosmic web ---------- */
  let deepPts = null;
  when('hudf', t => {
    if (!t) return;
    const { w, h, d } = pixels(t.image, 1024), r = rng(17), n = LOW ? 70000 : 180000, P = new Float32Array(n * 3), C = new Float32Array(n * 3), Z = new Float32Array(n), tA = .6; let k = 0, tries = 0;
    while (k < n && tries < n * 40) {
      tries++; const x = r() * w, y = r() * h, i = ((y | 0) * w + (x | 0)) * 4, cr = lin(d[i]), cg = lin(d[i + 1]), cb = lin(d[i + 2]), L = .2126 * cr + .7152 * cg + .0722 * cb;
      if (r() > clamp((L - .0025) * 22, 0, 1)) continue;
      const z = 70 + Math.pow(hash3(Math.floor(x / 22), Math.floor(y / 22), 7, 3), .8) * 1500;
      P[k * 3] = (x / w - .5) * 2 * tA * z; P[k * 3 + 1] = (.5 - y / h) * 2 * tA * z; P[k * 3 + 2] = -z;
      C[k * 3] = Math.min(cr * 2.2, 3); C[k * 3 + 1] = Math.min(cg * 2.2, 3); C[k * 3 + 2] = Math.min(cb * 2.2, 3); Z[k] = z * tA * 2 / w * 2.4; k++;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P.subarray(0, k * 3), 3)); g.setAttribute('color', new T.BufferAttribute(C.subarray(0, k * 3), 3)); g.setAttribute('size', new T.BufferAttribute(Z.subarray(0, k), 1));
    deepPts = new T.Points(g, ptMat(1, 6, null, 40)); deepPts.frustumCulled = false; GD.add(deepPts);
  });
  const WEBC = V(0, 0, -1400), WEBS = 5200, RUV = WEBS * .62;
  const webGeo = [null, null];
  {
    const r = rng(31), nN = LOW ? 60 : 110, nodes = [];
    for (let i = 0; i < nN; i++) { const p = V((r() - .5) * WEBS, (r() - .5) * WEBS, (r() - .5) * WEBS); p.m = .3 + Math.pow(r(), 3) * 2.2; nodes.push(p); }
    const edges = [];
    nodes.forEach((a, i) => { const ds = nodes.map((b, j) => [a.distanceTo(b), j]).filter(x => x[1] !== i).sort((x, y) => x[0] - y[0]); for (let q = 0; q < 3; q++) { const j = ds[q][1]; if (!edges.some(e => (e[0] === j && e[1] === i) || (e[0] === i && e[1] === j))) edges.push([i, j]); } });
    const N = LOW ? 90000 : 240000, P = new Float32Array(N * 3), C = new Float32Array(N * 3), Z = new Float32Array(N), p = V(0, 0, 0);
    for (let k = 0; k < N; k++) {
      const x = r();
      if (x < .56) { const e = edges[(r() * edges.length) | 0], a = nodes[e[0]], b = nodes[e[1]], s = r(); p.copy(a).lerp(b, s); const wd = WEBS * .008 * (1 + 2.5 * Math.min(s, 1 - s)); p.x += gauss(r) * wd; p.y += gauss(r) * wd; p.z += gauss(r) * wd; }
      else if (x < .9) { const nd = nodes[(r() * nN) | 0], wd = WEBS * .011 * nd.m; p.copy(nd).add(tmp.set(gauss(r) * wd, gauss(r) * wd, gauss(r) * wd)); }
      else p.set((r() - .5) * WEBS * 1.1, (r() - .5) * WEBS * 1.1, (r() - .5) * WEBS * 1.1);
      P[k * 3] = p.x; P[k * 3 + 1] = p.y; P[k * 3 + 2] = p.z;
      const c = r(), br = .35 + r() * .8; if (c < .6) { C[k * 3] = br; C[k * 3 + 1] = br * .84; C[k * 3 + 2] = br * .64; } else if (c < .9) { C[k * 3] = br * .7; C[k * 3 + 1] = br * .8; C[k * 3 + 2] = br; } else { C[k * 3] = br; C[k * 3 + 1] = br * .58; C[k * 3 + 2] = br * .42; }
      Z[k] = WEBS * .0016 * (.6 + r() * 1.4);
    }
    const mk = (step) => { const m = Math.floor(N / step), P2 = new Float32Array(m * 3), C2 = new Float32Array(m * 3), Z2 = new Float32Array(m); for (let i = 0; i < m; i++) { const j = i * step; P2.set(P.subarray(j * 3, j * 3 + 3), i * 3); C2.set(C.subarray(j * 3, j * 3 + 3), i * 3); Z2[i] = Z[j] * Math.sqrt(step) * .7; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P2, 3)); g.setAttribute('color', new T.BufferAttribute(C2, 3)); g.setAttribute('size', new T.BufferAttribute(Z2, 1)); return g; };
    webGeo[0] = mk(1); webGeo[1] = mk(LOW ? 12 : 8);
  }
  const web = new T.Points(webGeo[0], ptMat(0, 60)); web.position.copy(WEBC); web.frustumCulled = false; GD.add(web);
  function shellMat(hue, op) {
    const u = { uOp: { value: op == null ? 1 : op }, uHue: { value: hue }, uT: { value: 0 } };
    const m = addB(new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide,
      vertexShader: `varying vec3 vW,vN,vP; void main(){ vP=normalize(position); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: NOISE + `uniform float uOp,uHue,uT; varying vec3 vW,vN,vP;
        vec3 hueR(vec3 c,float a){ const vec3 k=vec3(.57735); float co=cos(a); return c*co+cross(k,c)*sin(a)+k*dot(k,c)*(1.-co); }
        void main(){ vec3 V=normalize(cameraPosition-vW); float mu=abs(dot(normalize(vN),V)); float rim=pow(1.-mu,2.4);
          float n=fbm3(vP*5.+uT*.012)*.7+fbm3(vP*21.+3.)*.3;
          vec3 c=mix(vec3(.05,.2,.9),vec3(1.,.42,.08),smoothstep(.38,.62,n)); c=mix(c,vec3(1.,.93,.72),smoothstep(.66,.8,n));
          c=max(hueR(c,uHue),0.); gl_FragColor=vec4(c*(.04+rim*1.25+pow(rim,7.)*2.2)*uOp,0.); }` }));
    m.userData.u = u; return m;
  }
  const obsU = new T.Mesh(new T.SphereGeometry(RUV, 128, 64), shellMat(0, 0)); obsU.position.copy(WEBC); GD.add(obsU);
  const KD = [
    [0, V(0, 0, 40), V(0, 0, -300)],
    [12, V(15, 8, -900), V(25, 10, -1500)],
    [19, V(700, 520, -1200), V(0, 0, -1000)],
    [27, V(2900, 2300, 1900), WEBC],
    [36, WEBC.clone().add(V(6500, 5200, 7900)), WEBC]
  ];

  /* ---------- the multiverse (imagined): our universe is one bubble in a ring of them, billions more inside one circle ---------- */
  const RC = V(-900, 0, 0), RR = 900, RBU = 100, U0 = V(0, 0, 0), RBIG = 3650;
  const bubbles = [], bubR = rng(41);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.2832, rad = i === 0 ? RBU : 55 + bubR() * 85, pos = RC.clone().add(V(Math.cos(a) * RR, Math.sin(a * 3) * 45, Math.sin(a) * RR));
    const hue = i === 0 ? 0 : 1 + i * .47, sh = new T.Mesh(new T.SphereGeometry(rad, 64, 40), shellMat(hue, 1)); sh.position.copy(pos); GM.add(sh);
    const tint = i === 0 ? [1, 1, 1] : [[.6, .9, 1.4], [1.4, .7, 1.1], [1.3, 1.1, .6], [.7, 1.4, .9]][i % 4];
    const inner = new T.Points(webGeo[1], ptMat(1.4, 2, tint, 20)); inner.scale.setScalar(rad / RUV * .95); inner.position.copy(pos); inner.frustumCulled = false; GM.add(inner);
    bubbles.push({ sh, inner, pos, rad });
  }
  const NTB = LOW ? 2600 : 7000, tbP = new Float32Array(NTB * 3), tbC = new Float32Array(NTB * 3), tbZ = new Float32Array(NTB);
  { const r = rng(43); for (let i = 0; i < NTB; i++) { const ring = Math.floor(r() * 9), rr = 1350 + ring * 255 + gauss(r) * 45, a = r() * 6.2832; tbP[i * 3] = Math.cos(a) * rr; tbP[i * 3 + 1] = gauss(r) * 55; tbP[i * 3 + 2] = Math.sin(a) * rr;
      const h = r(), br = .5 + r() * .9; const c = h < .33 ? [.45, .8, 1.3] : h < .66 ? [1.3, .55, 1.1] : [1.3, 1.05, .55]; tbC[i * 3] = c[0] * br; tbC[i * 3 + 1] = c[1] * br; tbC[i * 3 + 2] = c[2] * br; tbZ[i] = 18 + Math.pow(r(), 2) * 70; } }
  const tbG = new T.BufferGeometry(); tbG.setAttribute('position', new T.BufferAttribute(tbP, 3)); tbG.setAttribute('color', new T.BufferAttribute(tbC, 3)); tbG.setAttribute('size', new T.BufferAttribute(tbZ, 1));
  const tbU = { uScale: { value: 500 }, uG: { value: 0 } };
  const tiny = new T.Points(tbG, addB(new T.ShaderMaterial({ uniforms: tbU, vertexColors: true,
    vertexShader: `attribute float size; uniform float uScale,uG; varying vec3 vC; varying float vPx; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float px=size*uScale/max(-mv.z,.001); float a=1.; if(px<2.){ a=px*px/4.; px=2.; } px=min(px,120.); vPx=px; vC=color*uG*a; gl_PointSize=px; }`,
    fragmentShader: `varying vec3 vC; varying float vPx; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float w=clamp(3./vPx,.06,.5); float a=smoothstep(1.-w*2.,1.-w,r)*(1.-smoothstep(1.-w*.6,1.,r))*1.4+(1.-r)*.16; gl_FragColor=vec4(vC*a,0.); }` })));
  tiny.position.copy(RC); tiny.frustumCulled = false; GM.add(tiny);
  const bigRingU = { uG: { value: 0 }, uT: { value: 0 } };
  const bigRing = new T.Mesh(new T.RingGeometry(RBIG - 420, RBIG + 420, 720, 1), addB(new T.ShaderMaterial({ uniforms: bigRingU, side: T.DoubleSide,
    vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uG,uT; varying vec2 vP; void main(){ float r=length(vP), a=atan(vP.y,vP.x); float d=(r-${RBIG}.)/40.; float core=exp(-d*d)*2.2+exp(-abs(d)*.35)*.35;
      float flow=.75+.25*sin(a*24.+uT*.6)*sin(a*7.-uT*.4); gl_FragColor=vec4(mix(vec3(.55,.7,1.),vec3(1.,.8,.55),.5+.5*sin(a*2.+uT*.1))*core*flow*uG,0.); }` })));
  bigRing.rotation.x = -Math.PI / 2; bigRing.position.copy(RC); GM.add(bigRing);
  const bigShell = new T.Mesh(new T.SphereGeometry(RBIG, 128, 64), shellMat(2.4, 0)); bigShell.position.copy(RC); GM.add(bigShell);
  const dirD = V(6500, 5200, 7900).normalize();
  const KM = [
    [0, U0.clone().addScaledVector(dirD, RBU * V(6500, 5200, 7900).length() / RUV), U0],
    [8, V(260, 240, 520), U0.clone().add(V(-260, 0, -80))],
    [17, RC.clone().add(V(500, 1300, 1900)), RC],
    [27, RC.clone().add(V(0, 3600, 4400)), RC],
    [40, RC.clone().add(V(0, 8800, 3000)), RC]
  ];

  /* ---------- labels that follow things across the screen ---------- */
  const LABS = [];
  function lab(g0, g1, reg, pos, name, sub) { const el = document.createElement('div'); el.className = 'rd-lab'; el.innerHTML = '<i></i><span><b>' + esc(name) + '</b><em>' + esc(sub) + '</em></span>'; ui.labs.appendChild(el); LABS.push({ g0, g1, reg, pos, el, on: false }); }
  ui.labs.innerHTML = '';
  const lw = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  lab(-14.5, 4.5, 'A', () => kit.issW(lw[0]), 'International Space Station', '408 km above Earth · 109 m wide'); ISSLAB = LABS[LABS.length - 1]; issApply();
  lab(-12, -4, 'A', () => earth.localToWorld(lw[1].copy(INDIA).multiplyScalar(RE)), HOME.short, HOME.known && HOME.short !== 'India' ? 'Your part of the world, at night' : 'Night, just before sunrise');
  lab(5.2, 11.2, 'A', () => kit.evW(lw[2]), 'Spacewalk', 'Two astronauts outside the station');
  lab(12, 15.2, 'A', () => kit.hubW(curT, lw[3]), 'Hubble Space Telescope', 'In orbit since 1990');
  lab(35.5, 49, 'A', () => kit.cometHead(curT, lw[4]), 'Halley\'s Comet', 'Comes back every 75 to 76 years');
  lab(16, 22, 'A', E0, 'Earth', 'Home · 3rd planet from the Sun');
  lab(23, 33, 'A', MOONP, 'The Moon', '384,400 km from Earth');
  lab(45, 62, 'A', MARSP, 'Mars', '4th planet · home of Olympus Mons');
  lab(119, 133, 'A', JUPP, 'Jupiter', '5th planet · the largest');
  lab(153.5, 165, 'A', SATP, 'Saturn', '6th planet · rings of ice');
  lab(181.5, 191.5, 'O', URP, 'Uranus', '7th planet · spins on its side');
  lab(191.5, 199, 'O', NEP, 'Neptune', '8th planet · the windiest');
  lab(198, 203, 'O', ufo.position, 'Unidentified', 'No match in any database');
  lab(203.6, 206.5, 'O', oum.position, 'Interstellar visitor', 'Shaped like ʻOumuamua, seen in 2017');
  lab(204.5, 209, 'O', SUNO, 'The Sun', 'Our star, seen from the edge');
  lab(219.5, 233, 'B', PILP, 'Pillars of Creation', 'Eagle Nebula · ~6,500 light-years');
  lab(237, 252, 'B', CLIP, 'Cosmic Cliffs', 'Carina Nebula · ~7,600 light-years');
  const yhW = V(0, 0, 0); lab(267, 285, 'B', () => galaxy.localToWorld(yhW.copy(youHere)), 'You are here', 'The Sun, about halfway out');
  lab(288, 300, 'C', V(0, 0, 0), 'Sagittarius A*', 'About 4 million times the Sun\'s mass');
  lab(345, 351.5, 'D', WEBC, 'Observable universe', '93 billion light-years across');
  lab(354, 362, 'M', U0, 'Our universe', 'One bubble among many (imagined)');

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
  const postU = { tB: { value: BL[0].texture }, tS: { value: rt.texture }, uA: { value: 1 }, uWarp: { value: 0 }, uFlash: { value: 0 }, uDark: { value: 0 }, uT: { value: 0 }, uBar: { value: .06 }, uSunP: { value: V(0, 0, 0) }, uX: { value: 1 }, uBk: { value: .32 } };
  const postM = new T.ShaderMaterial({
    uniforms: postU, depthTest: false, depthWrite: false, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `uniform sampler2D tS,tB; uniform float uA,uWarp,uFlash,uDark,uT,uBar,uX,uBk; uniform vec3 uSunP; varying vec2 vU;
      vec3 RRT(vec3 v){ vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 I=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
        const mat3 O=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602)); c*=1./.6; c=I*c; c=RRT(c); c=O*c; return clamp(c,0.,1.); }
      vec3 srgb(vec3 c){ return mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }
      void main(){ vec2 uv=vU; vec2 o=(uv-.5)*(.0008+uWarp*.011);
        vec4 s0=texture(tS,uv); vec3 c=vec3(texture(tS,uv+o).r,s0.g,texture(tS,uv-o).b);
        c+=texture(tB,uv).rgb*uBk;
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
  /* ---------- live escorts: other visitors on this ride right now fly beside you (the site's anonymous presence data) ---------- */
  const escS = new T.Scene(), escC = new T.PerspectiveCamera(50, 1, .1, 400);
  escS.add(new T.HemisphereLight(0xa8baff, 0x2a1c14, 1.1)); { const l = new T.DirectionalLight(0xfff1e0, 3); l.position.set(-3, 5, 2); escS.add(l); const l2 = new T.DirectionalLight(0x6f8cff, .8); l2.position.set(4, -2, -3); escS.add(l2); }
  const ESC = [], escCols = [0xff9a5c, 0x7ee2a8, 0x7fb3ff, 0xff6b8a, 0xffd36b, 0xc49bff];
  function makeShip(col) {
    const g = new T.Group(), hullM = new T.MeshStandardMaterial({ color: 0xdfe3ea, metalness: .55, roughness: .32 }), darkM = new T.MeshStandardMaterial({ color: 0x24272e, metalness: .5, roughness: .45 }),
      accM = new T.MeshStandardMaterial({ color: col, metalness: .3, roughness: .4, emissive: col, emissiveIntensity: .35 }), glassM = new T.MeshStandardMaterial({ color: 0x1b2a3a, metalness: .9, roughness: .08, emissive: 0x0b1d30 });
    const body = new T.Mesh(new T.CylinderGeometry(.17, .3, 2.2, 20), hullM); body.rotation.x = -Math.PI / 2; g.add(body);
    const nose = new T.Mesh(new T.ConeGeometry(.17, .85, 20), hullM); nose.rotation.x = -Math.PI / 2; nose.position.z = -1.52; g.add(nose);
    const cab = new T.Mesh(new T.SphereGeometry(.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassM); cab.position.set(0, .12, -.7); cab.scale.set(1, .85, 2.4); g.add(cab);
    const wing = new T.Shape(); wing.moveTo(0, -.55); wing.lineTo(1.35, .35); wing.lineTo(1.35, .62); wing.lineTo(0, .62); wing.closePath();
    const wg = new T.ExtrudeGeometry(wing, { depth: .05, bevelEnabled: false }); wg.rotateX(Math.PI / 2); wg.translate(0, .03, .25);
    const wL = new T.Mesh(wg, hullM), wR = new T.Mesh(wg, hullM); wR.scale.x = -1; g.add(wL, wR);
    const st = new T.BoxGeometry(1.2, .055, .1); [-1, 1].forEach(sd => { const m = new T.Mesh(st, accM); m.position.set(sd * .72, .035, .62); g.add(m); });
    const fin = new T.Mesh(new T.BoxGeometry(.05, .5, .55), accM); fin.position.set(0, .32, .75); fin.rotation.x = .35; g.add(fin);
    const glow = [];
    [-.36, .36].forEach(ex => {
      const eng = new T.Mesh(new T.CylinderGeometry(.11, .13, .7, 14), darkM); eng.rotation.x = -Math.PI / 2; eng.position.set(ex, -.02, .95); g.add(eng);
      const sp = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(.9, .55, .3) }))); sp.position.set(ex, -.02, 1.36); sp.scale.setScalar(.3); g.add(sp); glow.push(sp);
      const sp2 = new T.Sprite(addB(new T.SpriteMaterial({ map: glowTex, color: new T.Color(.25, .4, 1) }))); sp2.position.set(ex, -.02, 1.6); sp2.scale.set(.2, .2, 1); g.add(sp2); glow.push(sp2);
    });
    return { g, glow };
  }
  for (let i = 0; i < 6; i++) { const sh = makeShip(escCols[i]); sh.g.visible = false; escS.add(sh.g); const el = document.createElement('div'); el.className = 'rd-lab'; el.innerHTML = '<i></i><span><b>Another visitor</b><em></em></span>'; ui.labs.appendChild(el); ESC.push(Object.assign(sh, { el, k: '', a: 0, on: false })); }
  let escSaid = false;
  E.esc = ESC; E.escReset = () => { escSaid = false; ESC.forEach(e => { e.a = 0; e.g.visible = false; e.el.style.opacity = '0'; e.on = false; }); };
  const escP = V(0, 0, 0);
  // where each escort sits, as a share of the half-screen [x, y, depth row]: right of the cards on wide screens, above them on phones
  const ESD = [[.42, -.42, 0], [.7, -.1, .4], [.62, -.66, 1], [.26, -.12, 1.3], [.82, -.5, 1.8], [.5, .14, 2.2]], ESP = [[-.42, .4, 0], [.44, .46, .4], [0, .36, 1], [-.55, .5, 1.4], [.56, .38, 1.8], [.16, .5, 2.2]];
  function escorts(reg, t, tt, dt) {
    const list = (window.PZ_OTHERS || []).filter(o => o && o.s === 'ride').slice(0, 6);
    const okWin = S.state === 'play' && !G.on && !S.fast && ((reg === 'A' && t > 20 && t < 64) || (reg === 'B' && t < 44) || (reg === 'D' && t < 30));
    let any = false; const port = escC.aspect < .8, sc = port ? .8 : 1.35;
    ESC.forEach((e, i) => {
      const o = list[i]; e.a += ((okWin && o ? 1 : 0) - e.a) * (1 - Math.exp(-dt * 1.1));
      if (o && o.k !== e.k) { e.k = o.k; e.el.querySelector('em').textContent = (ctry(o.c) ? 'from ' + ctry(o.c) + ' · ' : '') + (port ? 'live' : 'riding live now'); }
      const vis = e.a > .01; e.g.visible = vis; if (!vis) { if (e.on) { e.el.style.opacity = '0'; e.on = false; } return; }
      any = true;
      const sl = (port ? ESP : ESD)[i], z = -20 - sl[2] * 4, hhz = -z * Math.tan(escC.fov * Math.PI / 360), hwz = hhz * escC.aspect, side = sl[0] < 0 ? -1 : 1;
      const bob = Math.sin(tt * .9 + i * 1.7) * .22, sway = Math.sin(tt * .53 + i) * .3;
      e.g.position.set(sl[0] * hwz + sway, sl[1] * hhz + bob, z + (1 - e.a) * (1 - e.a) * 16);
      e.g.rotation.set(Math.sin(tt * .7 + i) * .05, Math.sin(tt * .4 + i) * .06, -sway * .3 + side * .06); e.g.scale.setScalar(sc);
      e.glow.forEach((g, k) => { g.material.opacity = e.a; const f = .85 + Math.random() * .3; g.scale.setScalar((k % 2 ? .2 : .3) * f); });
      escP.copy(e.g.position).project(escC); const x = (escP.x * .5 + .5) * W, y = (-escP.y * .5 + .5) * H - 34 * sc;
      if (!port && x > 20 && x < W - 60 && y > 60 && y < H - 40) { e.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; e.el.style.opacity = (e.a * .95).toFixed(3); e.on = true; } else if (e.on) { e.el.style.opacity = '0'; e.on = false; }
    });
    if (any && !escSaid && list.length) {
      escSaid = true; const n = list.length, txt = n === 1 ? 'We have company. Another visitor is flying this ride with us, live, right now.' : 'We have company. ' + n + ' other visitors are flying this ride with us, live, right now.';
      say(txt); tipShow(txt);
    }
    return any;
  }
  let W = 1, H = 1, hh = 1, hw = 1, fovY = 50;
  function resize() {
    W = innerWidth; H = innerHeight; R.setPixelRatio(PR); R.setSize(W, H, false);
    const dw = Math.round(W * R.getPixelRatio()), dh = Math.round(H * R.getPixelRatio());
    rt.setSize(dw, dh); let bw = dw, bh2 = dh; BL.forEach(b => { bw = Math.max(2, bw >> 1); bh2 = Math.max(2, bh2 >> 1); b.setSize(bw, bh2); }); const bs = LOW ? .42 : .55; bhRT.setSize(Math.max(4, Math.round(dw * bs)), Math.max(4, Math.round(dh * bs)));
    const js = LOW ? .3 : .42; jRT.setSize(Math.max(4, Math.round(dw * js)), Math.max(4, Math.round(dh * js)));
    fovY = W / H < .8 ? 64 : 48; escC.aspect = W / H; escC.fov = fovY; escC.updateProjectionMatrix(); postU.uA.value = W / H; postU.uBar.value = W / H < .8 ? .0 : .055;
    const sc = dh / 2 / Math.tan(fovY * Math.PI / 360); ptMats.forEach(u => u.uScale.value = sc); kit.coU.uScale.value = sc; bang.resize(W, H, sc); nova.resize(sc); kit.mtU.uRes.value.set(dw, dh); dustU.uScale.value = sc; tbU.uScale.value = sc;
  }
  const EYE = V(0, 0, 0), rgt = V(0, 0, 0), upv = V(0, 0, 0);
  function frustum(Dw) {
    hh = Dw * Math.tan(fovY * Math.PI / 360); hw = hh * W / H; const k = cam.near / Dw;
    const sh = W / H < .8 ? -hh * .42 : 0; // on a phone the card sits at the bottom, so the subject moves up
    cam.projectionMatrix.makePerspective((-hw - EYE.x) * k, (hw - EYE.x) * k, (hh + sh - EYE.y) * k, (-hh + sh - EYE.y) * k, cam.near, cam.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  resize(); addEventListener('resize', () => setTimeout(resize, 60));
  when('sky', t => { if (!t) return; t.mapping = T.EquirectangularReflectionMapping; metal.forEach(m => { m.envMap = t; m.envMapIntensity = .9; m.needsUpdate = true; }); });

  /* ---------- per-frame ---------- */
  const cP = V(0, 0, 0), cL = V(0, 0, 0), prev = V(0, 0, 0), vel = V(0, 0, 0), sp = V(0, 0, 0), look = V(0, 0, 0), fwd0 = V(0, 0, 0), rt0 = V(0, 0, 0), UP = V(0, 1, 0);
  const UFOX = V(.3, 1, -.55).normalize(), OUMV = V(-.2, .05, 1).normalize();
  let last = 0, run = false, ft = .016, fn = 0, prevReg = 'A', curT = 0;
  const envVis = []; const envHide = h => { const L = [skyQ, dust, sGl, kit.meteors, kit.cometG]; if (h) L.forEach((o, i) => { envVis[i] = o.visible; o.visible = false; }); else L.forEach((o, i) => o.visible = envVis[i]); };
  const NEAR = { A: .05, J: .05, O: .05, B: .5, C: .01, D: 1, M: 1 }, FAR = { A: 30000, J: 2000, O: 30000, B: 40000, C: 1000, D: 60000, M: 60000 };
  const DW = { A: 6, J: 6, O: 6, B: 60, C: 1.6, D: 60, M: 60 }, BOX = { A: 40, J: 14, O: 40, B: 380, C: 1, D: 420, M: 420 }, SPD = { A: 25, J: 14, O: 25, B: 140, C: 3, D: 160, M: 300 };
  ROT.J = ROT.A; ROT.O = ROT.A; ROT.D = new T.Matrix3(); ROT.M = ROT.D; SKYE.J = 1; SKYE.O = .95; SKYE.D = 1; SKYE.M = .16;
  function shake(reg, l) {
    if (reg === 'A') return (l > -3.2 && l < 7 ? (l < 0 ? (l + 3.2) / 3.2 * .8 : 1 - l / 7) : 0) + (l > 162 && l < 167 ? ss((l - 162) / 1.5) * ss((167 - l) / 1.5) * .6 : 0) + (l > 166 ? ss((l - 166) / 2) * .7 : 0) + (l > 133 && l < 137.6 ? ss((l - 133) / 3) * .6 : 0);
    if (reg === 'J') return .3 + (l < 2 ? (1 - l / 2) * .7 : 0);
    if (reg === 'O') return (l < 1.5 ? (1 - l / 1.5) * .7 : 0) + (l > 28.5 ? ss((l - 28.5) / 2) * .9 : 0) + (l > 21.8 && l < 23 ? .5 : 0);
    if (reg === 'C') return l > 22 ? ss((l - 22) / 6) * 1.1 : 0;
    return 0;
  }
  function frame(now, force) {
    const dt = last ? Math.min(.05, Math.max(0, now - last) / 1000) : .016; last = now;
    if (!force) step(dt);
    if (S.state === 'bang' || (S.state === 'play' && S.t >= FIN0)) { bangFrame(now, dt); return; }
    const g = S.state === 'play' ? S.t : -16 + Math.sin(now / 4000) * .6, sg = segAt(g), reg = sg[0], t = sg[1], tt = now / 1000;
    // adaptive quality
    ft = ft * .96 + dt * .04; if (++fn > 100 && ft > .034 && PR > .7) { PR = Math.max(.7, PR - .2); fn = 0; ft = .022; resize(); }
    // camera
    curT = t; const leo = reg === 'A' && t < kit.T_END, leoK = reg === 'A' ? ss((t - kit.T_END) / 4) : 1;
    if (leo) kit.cam(t, cP, cL);
    else if (reg === 'C') bhPath(t, cP, cL);
    else { const K = reg === 'A' ? KA : reg === 'J' ? KJ : reg === 'O' ? KO : reg === 'D' ? KD : reg === 'M' ? KM : W / H < .8 ? KBm : KB; herm(K, t, 1, cP); herm(K, t, 2, cL); }
    if (reg === 'M' && t > 40) { tmp.subVectors(cP, RC).applyAxisAngle(UP, (t - 40) * .012); cP.copy(RC).add(tmp); }
    if (reg === 'O') { const w = ss((t - 17.2) / 1.6) * ss((22.8 - t) / 1.2) * (W / H < .8 ? .97 : .8); if (w > 0) cL.lerp(ufo.position, w); }
    const gOn = reg === 'A' && (G.on || grLive > 0 || Math.abs(G.px) + Math.abs(G.py) > .002); if (gOn) gameCam(dt, now); else if (grLive) { grs.forEach(m => { m.visible = false; m.userData.live = false; }); grLive = 0; }
    const nv = nova.update(reg === 'B' ? t : -1, tt, W / H < .8);
    const shk = shake(reg, t) + nv.shake, sd = reg === 'A' || reg === 'O' || reg === 'J' ? .02 : .12;
    if (shk > 0) cL.add(tmp.set(Math.sin(tt * 37) + Math.sin(tt * 23.7), Math.sin(tt * 31.3) + Math.cos(tt * 19.1), Math.cos(tt * 27.9)).multiplyScalar(shk * sd * cP.distanceTo(cL) * .02));
    cam.near = NEAR[reg]; cam.far = FAR[reg];
    cam.position.copy(cP); cam.up.set(0, 1, 0); if (reg === 'A' && leoK < 1) { kit.frameAt(Math.min(t, kit.T_END)); cam.up.copy(kit.up).lerp(UP, leoK).normalize(); }
    if (reg === 'A' && t > 156 && t < 172) cam.up.set(Math.sin(ss((t - 156) / 9) * .5 - ss((t - 165) / 7) * .5) * 1, 1, 0).normalize();
    if (reg === 'B' && t > 46 && t < 68) cam.up.set(Math.sin(ss((t - 46) / 10) * .6 - ss((t - 56) / 12) * .6), 1, 0).normalize();
    if (reg === 'J') cam.up.set(Math.sin(t * .55) * .2, 1, 0).normalize();
    if (reg === 'O' && t > 3 && t < 14) cam.up.set(Math.sin(ss((t - 3) / 4) * .35 - ss((t - 9) / 5) * .35), 1, 0).normalize();
    if (gOn) cam.up.applyAxisAngle(gF, clamp(-gVX * .16, -.42, .42));
    cam.lookAt(cL); cam.updateMatrixWorld();
    // eye: mouse / tilt / head
    const tx = head.on ? head.x : eyeIn.x * .35 + Math.sin(tt * .37) * .08, ty = head.on ? head.y : eyeIn.y * .25 + Math.sin(tt * .29) * .05;
    eye.x += (tx - eye.x) * (head.on ? .25 : .05); eye.y += (ty - eye.y) * (head.on ? .25 : .05);
    const Dw = reg === 'A' && leoK < 1 ? Math.exp(mix(Math.log(12 * kit.UPM), Math.log(DW.A), leoK)) : DW[reg] * (reg === 'C' ? clamp(cP.length() / 15, .6, 4) : 1);
    hh = Dw * Math.tan(fovY * Math.PI / 360); hw = hh * W / H;
    EYE.set(eye.x * hw * .42, eye.y * hh * .42, 0);
    rgt.setFromMatrixColumn(cam.matrixWorld, 0); upv.setFromMatrixColumn(cam.matrixWorld, 1);
    cam.position.addScaledVector(rgt, EYE.x).addScaledVector(upv, EYE.y); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    frustum(Dw);
    // speed
    if (reg !== prevReg) { prev.copy(cP); vel.set(0, 0, 0); prevReg = reg; }
    sp.subVectors(cP, prev); prev.copy(cP); if (dt > 0 && sp.length() < 5000) vel.lerp(sp.multiplyScalar(1 / dt), .15);
    const speedN = clamp(vel.length() / SPD[reg], 0, 3);
    // which scene is on
    GA.visible = reg === 'A'; GB.visible = reg === 'B'; GO.visible = reg === 'O'; GD.visible = reg === 'D'; GM.visible = reg === 'M'; dust.visible = reg !== 'C' && reg !== 'M' && !(reg === 'A' && t < 17);
    skyU.uRot.value = ROT[reg]; skyU.uE.value = reg === 'D' ? mix(1, .22, ss((t - 24) / 10)) : SKYE[reg];
    skyU.uMode.value = reg === 'C' || reg === 'J' ? 1 : reg === 'D' || reg === 'M' ? 2 : 0; skyU.tBH.value = reg === 'J' ? jRT.texture : bhRT.texture; skyU.uBl.value = reg === 'J' ? 1 : 0; skyU.uT.value = tt % 1000;
    skyU.uInvP.value.copy(cam.projectionMatrixInverse); skyU.uCamW.value.copy(cam.matrixWorld);
    dustU.uCam.value.copy(cam.position); dustU.uBox.value = BOX[reg]; dustU.uG.value = (.25 + speedN * .45) * (reg === 'J' ? .45 : reg === 'A' && t > 64 && t < 134 ? .28 : 1);
    fillL.intensity = reg === 'A' && t < 20 ? 1.4 : reg === 'O' ? .6 : 0;
    if (fillL.intensity) { fillL.position.copy(cam.position); fillL.target.position.copy(cL); }
    // wormhole (end of the outer system), and the shorter warp jump from Saturn to Uranus
    skyU.uWH.value.w = 0; skyU.uTun.value = 0; let tun = 0;
    if (reg === 'O' && t > 22) {
      tmp.subVectors(WHO, cam.position); const dist = tmp.length();
      if (dist > WHR * 1.02 && t < 31.1) { skyU.uWH.value.set(tmp.x, tmp.y, tmp.z, WHR); skyU.uRotB.value = ROT.B; skyU.uEB.value = 1.6; }
      if (t > 30.3) { tun = ss((t - 30.3) / .9); skyU.uTun.value = tun; skyU.uTunP.value = clamp((t - 31) / 6.5, 0, 1); skyU.uAx.value.subVectors(cL, cP).normalize(); }
    }
    if ((reg === 'A' && t > 166.5) || (reg === 'O' && t < 1.6)) {
      tun = reg === 'A' ? ss((t - 166.5) / 1.5) * .85 : (1 - ss(t / 1.6)) * .85; skyU.uTun.value = tun; skyU.uTunP.value = reg === 'A' ? 0 : ss(t / 1.6) * .5;
      skyU.uAx.value.subVectors(cL, cP).normalize(); skyU.uRotB.value = ROT.A;
    }
    // planets turn, clouds drift
    earthU.uT.value = tt; earth.quaternion.setFromAxisAngle(EAX, (g - -10.5) * .0005).multiply(EQ0); moon.rotation.y = 2.2 + tt * .002; mars.rotation.y = 4 + tt * .006; jup.rotation.y = 1.3 + tt * .01; sat.rotation.y = tt * .008;
    const beltOn = reg === 'A' && t > 66 && t < 132; belts.forEach(b => b.visible = beltOn); heroes.forEach(h => { h.visible = beltOn; h.rotation.x += h.userData.w.x * dt; h.rotation.y += h.userData.w.y * dt; });
    if (beltOn) { const cnt = [0, 0, 0, 0]; for (const b of bd) { e3.set(b.r.x + b.w.x * tt, b.r.y + b.w.y * tt, b.r.z + b.w.z * tt); q4.setFromEuler(e3); sc3.setScalar(b.s); m4.compose(b.p, q4, sc3); belts[b.k].setMatrixAt(cnt[b.k]++, m4); } belts.forEach((b, i) => { b.count = cnt[i]; b.instanceMatrix.needsUpdate = true; }); }
    ice.visible = reg === 'A' && t > 150 && t < 175 && cP.distanceTo(PC) < 175;
    moon.visible = reg === 'A' && t < 70; mars.visible = reg === 'A' && t > 30 && t < 110; marsAtm.visible = mars.visible; jup.visible = reg === 'A' && t > 98; sat.visible = ring.visible = reg === 'A' && t > 134;
    jup.userData.u.uE.value = ss((t - 98) / 8); sat.userData.u.uE.value = ss((t - 134) / 8); mars.userData.u.uE.value = ss((t - 30) / 6); ringU.uE.value = ss((t - 134) / 8);
    // Earth orbit: the ISS flies in formation with us and then drops behind, Hubble rises past, satellites glint
    const orbitOn = reg === 'A' && t < 24; sGl.visible = orbitOn; if (orbitOn) orbitLayer(tt);
    { const lk = reg === 'A' ? 1 - ss((t - 13) / 6) : 0; eAtm.material.uniforms.uK.value = mix(1, .2, lk); earthU.uNL.value = mix(1, 2.4, lk); }
    const issOn = reg === 'A' && t < kit.T_END + 2.5; kit.meteors.visible = reg === 'A' && t < 16; kit.mtU.uG.value = t;
    kit.cometUpdate(t, tt, reg === 'A' && t > 31 && t < 53);
    // the outer system
    if (reg === 'O') {
      nep.rotation.y = tt * .012; ura.rotateOnAxis(UP, dt * .02);
      const ua = ss((t - 16.5) / 2.2), uz = Math.max(0, t - 22.2);
      ufo.visible = t > 16 && t < 23.3; ufo.position.copy(UFOP).addScaledVector(UP, (1 - ua) * 70).addScaledVector(UFOX, uz * uz * 1400 + uz * 30);
      ufo.rotation.set(.22 + Math.sin(tt * .7) * .05, tt * .9, Math.sin(tt * .5) * .06); ufo.updateMatrixWorld();
      beamU.uT.value = tt; beamU.uA.value = ss((t - 19) / .5) * ss((21.9 - t) / .4);
      if (beamU.uA.value > 0) { tmp.copy(cam.position); beam.parent.worldToLocal(tmp); beam.quaternion.setFromUnitVectors(V(0, -1, 0), tmp.normalize()); }
      for (let i = 0; i < NRL; i++) { const f = .15 + Math.pow(.5 + .5 * Math.sin(tt * 7 - i * .9), 6) * 3; const c = i % 3 === 0 ? [1, .25, .2] : [.4, 1, .9]; rlC[i * 3] = c[0] * f; rlC[i * 3 + 1] = c[1] * f; rlC[i * 3 + 2] = c[2] * f; }
      rlG.attributes.color.needsUpdate = true;
      oum.visible = t > 20 && t < 29; oum.position.copy(OUMP).addScaledVector(OUMV, (t - 24.6) * 5); oum.rotation.set(tt * .35, tt * .13, tt * .22);
    }
    // the Milky Way
    galaxy.rotation.y = tt * .004; galaxy.visible = t > 37; nebs.forEach(n => n.visible = n.userData.key === 'pil' ? t < 21 : t > 14 && t < 39);
    if (galPhoto) photoU[0].uOp.value = ss((Math.abs(cam.position.y) - 60) / 700) * .85 + .15;
    // inside Jupiter: lightning
    if (reg === 'J') {
      jU.uP.value.copy(cam.position); jU.uT.value = tt; jU.uRot.value = ROT.A;
      let fl = 0, fk = -1; FLASH.forEach((f, k) => { const d = t - f; if (d > 0 && d < .6) { const v = Math.exp(-d * 8) * (1 + Math.sin(d * 80) * .35); if (v > fl) { fl = v; fk = k; } } });
      jU.uFl.value = fl; if (fk >= 0) { herm(KJ, Math.min(15, FLASH[fk] + 1.5), 1, jU.uFlP.value); jU.uFlP.value.y = 2.2; jU.uFlP.value.x += fk % 2 ? 10 : -12; }
    }
    // intergalactic space and the cosmic web
    if (reg === 'D') {
      web.material.userData.u.uGain.value = ss((t - 11) / 9) * .9;
      if (deepPts) deepPts.material.userData.u.uGain.value = 1 - ss((t - 19) / 8) * .65;
      obsU.material.userData.u.uOp.value = ss((t - 17) / 9) * .85; obsU.material.userData.u.uT.value = tt;
    }
    if (reg === 'M') {
      bubbles.forEach(b => { b.sh.material.userData.u.uT.value = tt; }); tiny.rotation.y = tt * .008;
      tbU.uG.value = ss((t - 8) / 10) * 1.1; bigRingU.uG.value = ss((t - 18) / 9); bigRingU.uT.value = tt; bigShell.material.userData.u.uOp.value = ss((t - 20) / 10) * .55; bigShell.material.userData.u.uT.value = tt;
    }
    // black hole
    let bh = 0;
    if (reg === 'C') { bhU.uP.value.copy(cam.position); bhU.uT.value = tt; bh = clamp(1 - (cP.length() - 15) / 70, 0, 1); }
    // sun flare
    postU.uSunP.value.z = 0; corona.material.opacity = 1;
    if (reg === 'A') {
      tmp.copy(SUNP).applyMatrix4(cam.matrixWorldInverse);
      if (tmp.z < 0) {
        let vis = 1; const dS = tmp2.subVectors(SUNP, cam.position).normalize(), sunAng = 170 / SUNP.distanceTo(cam.position);
        for (const [c, r] of OCC) { const oc = tmp.subVectors(c, cam.position), dd = oc.length(); if (dd < r) { vis = 0; break; } const ang = Math.acos(clamp(oc.dot(dS) / dd, -1, 1)), pr = Math.asin(clamp(r / dd, 0, 1)); vis = Math.min(vis, clamp((ang - pr) / sunAng * .5 + .5, 0, 1)); } corona.material.opacity = vis;
        tmp.copy(SUNP).project(cam); if (Math.abs(tmp.x) < 1.6 && Math.abs(tmp.y) < 1.6) postU.uSunP.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, vis * (1 - ss((Math.max(Math.abs(tmp.x), Math.abs(tmp.y)) - 1) / .6)));
      }
    }
    if (reg === 'O') { tmp.copy(SUNO).applyMatrix4(cam.matrixWorldInverse); if (tmp.z < 0) { tmp.copy(SUNO).project(cam); if (Math.abs(tmp.x) < 1.6 && Math.abs(tmp.y) < 1.6) postU.uSunP.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, .5 * (1 - ss((Math.max(Math.abs(tmp.x), Math.abs(tmp.y)) - 1) / .6))); } }
    // transitions (on the ride's clock)
    const pk = (c, w) => Math.max(0, 1 - Math.abs(g - c) / w);
    let fl = pk(137.5, .45) * .85 + pk(152.5, .45) * .6 + pk(180.5, .5) * .7 + pk(218, .5) * .95 + pk(352, .6) * .55 + nv.flash;
    if (g > FIN0 - .6) fl = Math.max(fl, ss((g - FIN0 + .6) / .6));
    if (g > 211.4 && g < 212.1) fl += .25 * ss((g - 211.4) / .35) * ss((212.1 - g) / .35);
    if (g > 313.4 && g < 316) fl = Math.max(fl, ss((g - 313.4) / 2.6)); if (g >= 316 && g < 318.6) fl = Math.max(fl, 1 - ss((g - 316) / 2.6));
    postU.uFlash.value = Math.min(1, fl + S.flash * .6);
    postU.uDark.value = (g > 254 && g < 256.6 ? ss((g - 254) / 2.6) : 0) + (g >= 256.6 && g < 259.5 ? 1 - ss((g - 256.6) / 2.9) : 0) + (g > 282.6 && g < 286 ? ss((g - 282.6) / 3.4) : 0) + (g >= 286 && g < 289 ? 1 - ss((g - 286) / 3) : 0);
    postU.uWarp.value = clamp(speedN * .05 + tun * 1.2 + (reg === 'C' ? ss((t - 24) / 5) * 1.1 : 0), 0, 1.8); postU.uT.value = tt % 100; postU.uX.value = 1; postU.uBk.value = reg === 'C' ? .18 : .32;
    if (issOn) kit.update(t, tt, cam, R, scene, envHide);
    // draw
    if (reg === 'C') { R.setRenderTarget(bhRT); R.render(bhScene, fsCam); }
    if (reg === 'J') { R.setRenderTarget(jRT); R.render(jScene, fsCam); }
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(scene, cam);
    if (issOn) kit.render(R);
    if (escorts(reg, t, tt, dt)) { R.clearDepth(); R.render(escS, escC); }
    bloom(); R.setRenderTarget(null); R.clear(); R.render(postScene, fsCam);
    hud(dt);
    // labels that track planets and ships
    for (const L of LABS) {
      let a = S.state === 'play' && reg === L.reg ? ss((g - L.g0) / .8) * ss((L.g1 - g) / .8) : 0;
      if (a > .001) {
        const p = typeof L.pos === 'function' ? L.pos() : L.pos; tmp.copy(p).applyMatrix4(cam.matrixWorldInverse);
        if (tmp.z > -cam.near) a = 0; else { tmp.copy(p).project(cam); const x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H; if (x < 20 || x > W - 40 || y < 50 || y > H - 40) a = 0; else L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; }
      }
      if (a > .001 || L.on) { L.el.style.opacity = a.toFixed(3); L.on = a > .001; }
    }
    if (REC.on) { try { recDraw(); } catch (e) { console.warn(e); } }
    // sound
    let near = 1e9; if (reg === 'A') for (const [c, r] of OCC) near = Math.min(near, c.distanceTo(cP) - r);
    if (reg === 'A' && beltOn) for (const h of heroes) near = Math.min(near, h.position.distanceTo(cP) - h.scale.x * 1.3);
    if (reg === 'A' && t > 160 && t < 168) near = Math.min(near, Math.abs(tmp.subVectors(cP, PC).dot(RN)));
    const whoosh = reg === 'A' ? clamp(vel.length() / Math.max(near, .5) / 6, 0, 1) : reg === 'J' ? .7 : clamp(speedN * .3, 0, .6);
    auTick({ rumble: S.state === 'play' && g > -3.5 && g < 9 ? (g < 0 ? .3 + (g + 3.5) * .2 : 1.1 - g / 9) : reg === 'J' ? .5 + jU.uFl.value * 1.5 : speedN * .08, whoosh, tun, bh: reg === 'D' || reg === 'M' ? .3 : bh });
  }
  function bangFrame(now, dt) {
    const fin = S.state !== 'bang', tt = now / 1000, tau = fin ? Math.min(1.75 + (S.t - FIN0) * 1.8, 11.6) : S.bt;
    ft = ft * .96 + dt * .04; if (++fn > 100 && ft > .034 && PR > .7) { PR = Math.max(.7, PR - .2); fn = 0; ft = .022; resize(); }
    const fx = bang.update(tau, tt, dt, fin);
    postU.uFlash.value = Math.min(1, fx.flash + S.flash * .6); postU.uDark.value = 0; postU.uWarp.value = fx.warp; postU.uSunP.value.z = 0; postU.uBk.value = .5; postU.uT.value = tt % 100; postU.uX.value = 1;
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(bang.scene, bang.cam);
    bloom(); R.setRenderTarget(null); R.clear(); R.render(postScene, fsCam);
    if (fin) hud(dt); else bangHud(tau);
    for (const L of LABS) if (L.on) { L.el.style.opacity = '0'; L.on = false; }
    ESC.forEach(e => { if (e.on) { e.el.style.opacity = '0'; e.on = false; } });
    if (REC.on) { try { recDraw(); } catch (e) { console.warn(e); } }
    auTick({ rumble: fin ? 0 : tau > 1 && tau < 2 ? (tau - 1) * .9 : tau >= 2 && tau < 7 ? 1.3 * Math.exp(-(tau - 2) * .5) : 0, whoosh: !fin && tau > 12.8 ? .7 : 0, tun: 0, bh: .35 });
  }
  function tick(now) { if (!S.on) { run = false; last = 0; return; } requestAnimationFrame(tick); try { frame(now); } catch (e) { console.warn(e); } }
  E.reset = () => { vel.set(0, 0, 0); prevReg = ''; };
  E.wake = () => { if (run) return; run = true; last = 0; requestAnimationFrame(tick); };
  E.frame = t => { S.t = t; frame(performance.now(), true); };
  window.RIDE = { S, E, seek, R, scene, cam, segAt, G, REC };
  // compile everything before the visitor launches
  await new Promise(r => setTimeout(r, 30));
  frustum(6); [GA, GB, GO, GD, GM].forEach(o => o.visible = true); R.compile(scene, cam); R.compile(bhScene, fsCam); R.compile(jScene, fsCam); R.compile(kit.scene, kit.issCam); R.compile(escS, escC); R.compile(bang.scene, bang.cam); R.compile(postScene, fsCam);
  S.gl = true; shadersReady = true; progress();
  if (S.on) E.wake();
  clearTimeout(restTimer); Object.keys(TX).filter(k => !TX[k][2]).forEach(load);
}
