// The new ride, built scene by scene. This file is the theatre: full-screen layer, start screen, loading, playback (by itself or by scrolling),
// sound, pause, skip, a plain text version and the end card. Three.js, the shaders and the scene are fetched only when the ride is opened.
import { chart } from './chart.js';

// ?ride=new opens the whole ride, ?ride=new&scene=6 only that scene
const SCENES = {
  1: { file: './scene1.js', make: 'makeScene1', score: 'score1', name: 'Ignition', next: 2, about: 'The ship wakes up in the dark, the doors open, and you launch through the clouds into the sunrise. It takes about 19 seconds.',
    text: ['The screen is black. There is one heartbeat. Then the lamps of a small cockpit come on, and through the frosted windshield you see that the ship stands at the bottom of a launch shaft. Power, air, engines and guidance report ready.', 'With every number of the countdown three more rings of lamps light up, the doors at the top slide open, and the engines start. The ship shoots out of the shaft and through the clouds, and ice breaks off the hull. As the air gets thinner, the sky turns black and the stars appear.', 'At a height of about 100 kilometres the engines stop and everything goes quiet. The nose tips over, and the sun rises over India and the curved edge of the Earth.'] },
  2: { file: './scene2.js', make: 'makeScene2', score: 'score2', name: 'Warp', next: 3, about: 'A run over the rings of Saturn, a jump close to the speed of light, and a sudden stop in total silence. It takes about 16 seconds.',
    text: ['You drift over the rings of Saturn, behind a small ship that looks like a grain of dust in front of the planet. The other ship jumps first and leaves a line of light. Then your own drive winds up. You race low over the rings, ice flies past the windows, and the stars begin to bend: the faster you go, the more of the sky crowds together ahead of you. In front its light turns blue, behind you it turns red.', 'Then the jump. Gas and stars stream past in a tunnel, blue in the middle and deep red at the sides. The read-outs show the speed as a percentage of the speed of light, with one more nine after the other, and the distance from home grows from billions of kilometres to millions of light years. At the end all the light of the sky shrinks to a single point.', 'The ship stops, and there is no sound at all. In front of you hangs the Whirlpool Galaxy with its small companion, 31 million light years from home. Eleven seconds have passed on the ship clock. On Earth it was 31 million years.'] },
  3: { file: './scene3.js', make: 'makeScene3', score: 'score3', name: 'Skills Galaxy', next: 4, about: 'A red giant falls in on itself and explodes, and gravity pulls every skill into its constellation. Point at a star, or tap it, to see where the skill was used. It takes about 18 seconds.',
    text: ['A giant red star fills the window. Every skill on this page circles it as a small star, and a tiny ship hangs in front of it. Then the giant begins to tremble. It gets hotter, the small stars spiral inwards, and a countdown runs.', 'The giant falls in on itself, and there is no sound at all. The light comes first. Then the shock wave hits the ship, glowing rocks fly over the edge of the picture, and you race into threads of rose and teal gas. The blast has thrown the small stars far out, and gravity pulls them together again: category by category they fall into place, form constellations and fly past the windows.', 'The ship stops, and all constellations hang side by side in silence. The more projects use a skill, the bigger and bluer its star is. When you point at a star it flares, and a card shows where the skill was used. The same details are in the list of skills below.'] },
  4: { file: './scene4.js', make: 'makeScene4', score: 'score4', name: 'Project Worlds', next: 5, about: 'Every project is a planet. You dive into each of them: low over an evening sea, through a canyon in a thunderstorm, and up above the clouds. It takes about 25 seconds.',
    text: ['Three planets hang in the dark, one for each project, and the ship dives through the clouds of the first one. This is Stayora, the place to find a stay: a bay in the evening sun with small islands, villages whose lamps go on, boats, and map pins that pop up over the houses. The features of the project appear on the windshield as you fly over it.', 'A jump, and the ship drops into the night of NexaAI: a canyon of stone columns in a thunderstorm. Two rivers of light run through it, one for Gemini and one for OpenAI, and they join into a single one. Speech bubbles hang between the walls, and their answers are written word by word. Lightning strikes, and in its light you see that the canyon ends in a wall. The ship pulls up at the last moment and disappears in the clouds.', 'Above the clouds it is bright. This is ProLink, the network: tall rocks with rings on top, and beams of light that carry messages from one to the next. Then the ship climbs until the sky is black. The engines stop, and all three worlds hang side by side in silence. When you point at a world, a card shows what the project does. The same details are in the list of projects below.'] },
  5: { file: './scene5.js', make: 'makeScene5', score: 'score5', name: 'The Bug', next: 6, about: 'A test run over all three planets, and one small red bug that breaks everything. Click it, or tap it, to repair the universe. It takes about 18 seconds.',
    text: ['The three planets hang in front of the ship, and a test run goes through the features of Stayora one by one. Every light turns green. But something small and red walks over the first planet, and where it has been only a wireframe is left.', 'Then the test run stops, and everything breaks. The planets burst into pieces, squares of the sky go missing, time runs backwards, and a sign says that a test has failed: two guests want the same dates. The bug jumps onto the windshield, cracks it and runs around on it until you click it. If nobody does, the autopilot takes over after a few seconds.', 'One click, a moment of silence, and a green wave runs through the universe and puts every piece back in its place. All tests have passed. The failed test is only part of the story. What keeps two guests from booking the same dates in the real project, and how it is tested, is in the list of projects below.'] },
  6: { file: './scene6.js', make: 'makeScene6', score: 'score6', name: 'Black hole', next: 7, about: 'A slow approach, a dive over the disk, and a fall through the horizon. It takes about 20 seconds.',
    text: ['You sit in the cockpit of a small ship and drift towards a black hole. A disk of hot gas turns around it, brighter on the side that comes towards you. The name Prashant Upadhyay hangs behind the hole, and its light bends around it into a ring. Two clocks run on the windshield: one for the ship, one for Earth. The closer you get, the slower the ship clock runs.', 'Then the ship dives over the disk. Rocks fly past, ice cracks the glass twice, and the alarm sounds. The engines fail and everything goes quiet. You fall through the horizon, the ship clock stops, and the picture turns white.'] },
  7: { file: './scene7.js', make: 'makeScene7', score: 'score7', name: 'Reveal', next: 0, about: 'One long pull back, until the whole universe is a single green dot. It takes about 18 seconds.',
    text: ['The white light fades. The black hole hangs quietly in front of the window. Then the pilot seat slides backwards through the ship and out of the hatch, and you see your own ship from behind for the first time, small in front of the glowing disk.', 'The view keeps pulling back, faster and faster: past the three project worlds Stayora, NexaAI and ProLink, past the constellations of skills, out of a spiral galaxy, past thousands of galaxies, until the whole universe is a ball of light threads. It turns green and shrinks to a single dot. Everything stops, and the dot beats once like a heart.', 'Then the dots around it light up row by row. The universe was one green dot in the Stayora test report, which has more than 270 automated tests. The name Prashant Upadhyay, the role and the contact links appear and stay on the screen.'] }
};
const ALL = { file: './joined.js', make: 'makeRide', name: 'The ride', next: 0, about: 'From the launch to the edge of the universe: my skills, my projects, one bug that you can fix, and a black hole. It takes about two minutes.', text: [] };
const VENDOR = new URL('../vendor/', import.meta.url).href, NAME = ['Prashant', 'Upadhyay'], KEY = 'cine.sound';
const DISP = '"Big Shoulders Display", Impact, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace';
const { min, max, abs, sin, cos, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), wait = ms => new Promise(r => setTimeout(r, ms));
export const ride = { on: false, state: 'closed' };          // for the page and for tests

/* ---------- small helpers ---------- */
const el = (tag, a = {}, ...kids) => { const n = document.createElement(tag); for (const k in a) { const v = a[k]; if (v === false || v == null) continue; if (k === 'on') for (const e in v) n.addEventListener(e, v[e]); else if (k === 'text') n.textContent = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return n; };
const script = src => new Promise((ok, no) => { if (window.gsap) return ok(); const s = el('script', { src }); s.onload = ok; s.onerror = no; document.head.append(s); });
const webgl2 = () => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); const ok = !!g && !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); const l = g && g.getExtension('WEBGL_lose_context'); l && l.loseContext(); return ok; } catch { return false; } };

const CSS = `
#cine{position:fixed;inset:0;z-index:2147483100;background:#000;color:#f3e6d6;font:400 16px/1.55 Manrope,system-ui,sans-serif;overflow:hidden;overscroll-behavior:none;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#cine,#cine *{cursor:default!important;box-sizing:border-box}
#cine button,#cine a,#cine input,#cine label{cursor:pointer!important}
#cine.star,#cine.star canvas{cursor:pointer!important}
#cine canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0}
#cine.lit canvas{opacity:1}
#cine [hidden]{display:none!important}
#cine button{font:600 15px/1 Manrope,system-ui,sans-serif;color:inherit;background:none;border:0;border-radius:999px;min-height:44px;padding:0 20px;letter-spacing:0;text-transform:none}
#cine:focus{outline:0}
#cine :focus-visible{outline:2px solid #ffbf85;outline-offset:3px}
#cine .cn-ghost{background:rgba(14,11,9,.62);border:1px solid rgba(255,191,133,.34)}
#cine .cn-ghost:hover{border-color:#ffbf85;background:rgba(40,27,17,.8)}
#cine .cn-main{background:#ffbf85;color:#1c0f05;padding:0 30px;min-height:52px;font-size:17px;font-weight:700}
#cine .cn-main:hover{background:#ffd3a8}
#cine .cn-top{position:absolute;top:max(14px,env(safe-area-inset-top));right:max(16px,env(safe-area-inset-right));display:flex;gap:10px;z-index:4}
#cine .cn-start{position:absolute;left:clamp(22px,7vw,120px);right:22px;bottom:clamp(34px,11vh,120px);z-index:2;max-width:820px}
#cine .cn-start::before{content:"";position:absolute;inset:-60vh -60vw -40vh -60vw;z-index:-1;background:linear-gradient(24deg,rgba(0,0,0,.92) 30%,rgba(0,0,0,.55) 46%,rgba(0,0,0,0) 62%);pointer-events:none}
#cine .cn-k{margin:0 0 10px;font-size:16px;font-weight:600;color:#ffbf85;text-shadow:0 0 14px #000,0 0 5px rgba(0,0,0,.7)}
#cine h2{margin:0;font:900 clamp(64px,10.2vw,190px)/.84 ${DISP.replace(/"/g, "'")};text-transform:uppercase;letter-spacing:-.01em;color:#fff1df}
#cine .cn-d{margin:20px 0 26px;font-size:clamp(16px,1.3vw,19px);max-width:33em;color:#e9d9c6;text-shadow:0 0 12px rgba(0,0,0,.8)}
#cine .cn-go{display:flex;flex-wrap:wrap;gap:12px}
#cine .cn-go .cn-ghost{min-height:52px;font-size:16px;padding:0 24px}
#cine .cn-n{margin:20px 0 0;font-size:15px;color:#cbb9a5;max-width:40em}
#cine .cn-load{position:absolute;left:0;right:0;bottom:0;height:3px;z-index:3;background:rgba(255,191,133,.12)}
#cine .cn-load i{display:block;height:100%;width:100%;background:#ffbf85;transform-origin:0 0;transform:scaleX(0)}
#cine .cn-bar{position:absolute;left:0;right:0;bottom:max(0px,env(safe-area-inset-bottom));height:clamp(56px,10.4vh,92px);z-index:3;display:flex;align-items:center;justify-content:center;gap:12px;padding:0 clamp(12px,13vw,230px)}
#cine .cn-bar input{appearance:none;-webkit-appearance:none;flex:1;max-width:460px;height:44px;background:none;margin:0;min-width:70px}
#cine .cn-bar input::-webkit-slider-runnable-track{height:3px;border-radius:3px;background:linear-gradient(90deg,#ffbf85 var(--p,0%),rgba(255,191,133,.25) var(--p,0%))}
#cine .cn-bar input::-moz-range-track{height:3px;border-radius:3px;background:linear-gradient(90deg,#ffbf85 var(--p,0%),rgba(255,191,133,.25) var(--p,0%))}
#cine .cn-bar input::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#ffbf85;margin-top:-6.5px;border:0}
#cine .cn-bar input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#ffbf85;border:0}
#cine .cn-bar button{min-width:92px}
#cine .cn-links{position:absolute;left:0;right:0;bottom:calc(max(0px,env(safe-area-inset-bottom)) + clamp(56px,10.4vh,92px) + 6px);z-index:3;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:0 14px;pointer-events:none}
#cine .cn-links a{pointer-events:auto;display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;font:600 15px/1 Manrope,system-ui,sans-serif;color:#1c0f05;background:#ffbf85;text-decoration:none}
#cine .cn-links a+a{color:#f3e6d6;background:rgba(14,11,9,.78);border:1px solid rgba(255,191,133,.45)}
#cine .cn-links a:hover{background:#ffd3a8}#cine .cn-links a+a:hover{border-color:#ffbf85;background:rgba(40,27,17,.9)}
#cine .cn-links .cn-act{pointer-events:auto}#cine .cn-links .cn-act:not(:focus-visible){position:absolute;width:1px;height:1px;min-height:0;padding:0;overflow:hidden;clip-path:inset(50%)}
#cine .cn-hint{position:absolute;left:50%;bottom:clamp(64px,13vh,118px);transform:translateX(-50%);z-index:3;margin:0;padding:9px 18px;border-radius:999px;background:rgba(8,6,5,.72);font-size:15px;white-space:nowrap}
#cine.quiet .cn-bar,#cine.quiet .cn-top{opacity:0;pointer-events:none}
#cine .cn-bar,#cine .cn-top{transition:opacity .35s}
#cine .cn-end{position:absolute;inset:0;z-index:3;display:grid;place-content:center;justify-items:center;text-align:center;padding:24px;gap:26px}
#cine .cn-end h2{font-size:clamp(44px,8vw,112px)}
#cine .cn-fin{position:absolute;left:0;right:0;bottom:calc(max(0px,env(safe-area-inset-bottom)) + clamp(56px,10.4vh,92px) + 80px);z-index:2;text-align:center;padding:0 18px;pointer-events:none}
#cine .cn-fin h2{font-size:clamp(44px,min(8.6vw,15.5vh),170px);color:#f4fff6;text-shadow:0 0 46px rgba(60,255,130,.30)}
#cine .cn-fin p{margin:clamp(8px,1.7vh,18px) 0 0;font:600 clamp(15px,min(1.5vw,2.6vh),24px)/1.35 Manrope,system-ui,sans-serif;color:#d9efe0}
#cine .cn-fin p b{color:#7dffa9;font-weight:700}
#cine .cn-end.cn-last{inset:auto 0 max(0px,env(safe-area-inset-bottom)) 0;height:clamp(56px,10.4vh,92px);padding:0 12px}
#cine .cn-end.cn-last .cn-go{flex-direction:row;flex-wrap:nowrap}#cine .cn-end.cn-last button{min-height:44px;font-size:15px;padding:0 18px}
#cine .cn-text{display:block;min-height:0;position:absolute;inset:0;z-index:6;background:#0b0908;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;user-select:text;-webkit-user-select:text;padding:0 22px 80px}
#cine .cn-text>div{max-width:720px;margin:0 auto}
#cine .cn-text .cn-x{position:sticky;top:0;z-index:1;display:flex;justify-content:flex-end;margin:0 -22px 14px;padding:max(12px,env(safe-area-inset-top)) 22px 12px;background:#0b0908;border-bottom:1px solid rgba(255,191,133,.16)}
#cine .cn-text .cn-x button{background:#1c130c}
#cine .cn-text h1{font:900 clamp(44px,9vw,84px)/.9 ${DISP.replace(/"/g, "'")};text-transform:uppercase;margin:6px 0 12px;color:#fff1df;letter-spacing:0}
#cine .cn-text h3{font:700 22px/1.3 Manrope,system-ui,sans-serif;margin:38px 0 10px;color:#ffbf85;letter-spacing:0;text-transform:none}
#cine .cn-text h4{font:700 18px/1.4 Manrope,system-ui,sans-serif;margin:22px 0 4px;color:#fff1df;letter-spacing:0;text-transform:none}
#cine .cn-text p,#cine .cn-text li{margin:0 0 8px;color:#e4d5c3;font-size:16px}
#cine .cn-text ul{margin:0;padding:0 0 0 20px}
#cine .cn-text a{color:#ffbf85;text-decoration:underline;text-underline-offset:3px}
#cine .cn-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (orientation:portrait){#cine .cn-start::before{inset:-80px -60vw -60vh;background:linear-gradient(0deg,rgba(0,0,0,.9) 70%,rgba(0,0,0,0))}}
@media (max-width:640px){#cine .cn-links a{padding:0 16px}#cine .cn-go{flex-direction:column;align-items:stretch}#cine .cn-top{gap:6px}#cine .cn-top button{padding:0 14px;font-size:14px}#cine .cn-bar{padding:0 12px;gap:8px}#cine .cn-bar button{min-width:78px;padding:0 12px;font-size:14px}#cine h2{font-size:clamp(64px,23vw,120px)}#cine .cn-end h2{font-size:clamp(44px,14vw,80px)}}
@media (max-width:640px){#cine .cn-fin{bottom:calc(max(0px,env(safe-area-inset-bottom)) + clamp(56px,10.4vh,92px) + 128px)}#cine .cn-fin h2{font-size:clamp(44px,min(17vw,9.5vh),96px)}#cine .cn-fin p{font-size:15px}}
@media (max-height:740px) and (max-width:640px) and (orientation:portrait){#cine h2{font-size:clamp(44px,15vw,84px)}#cine .cn-start{bottom:max(20px,env(safe-area-inset-bottom))}#cine .cn-d{margin:14px 0 18px}#cine .cn-n{margin-top:14px}}
@media (max-height:520px) and (orientation:landscape){#cine .cn-links{top:max(12px,env(safe-area-inset-top));bottom:auto;justify-content:flex-start;gap:8px;padding:0 max(14px,env(safe-area-inset-left))}#cine .cn-links a{padding:0 14px;font-size:14px}#cine h2{font-size:clamp(48px,19vh,96px)}#cine .cn-start{bottom:18px}#cine .cn-d{margin:10px 0 14px;max-width:23em}#cine .cn-n{margin-top:10px}#cine .cn-bar{height:52px}#cine.last .cn-top{display:none}#cine.last .cn-links{top:auto;bottom:56px;justify-content:center;flex-wrap:nowrap}#cine .cn-fin{bottom:104px}#cine .cn-fin h2{font-size:clamp(36px,13.5vh,60px)}#cine .cn-fin p{margin-top:3px;font-size:14px}#cine .cn-end.cn-last{height:52px}}
`;

/* ---------- everything the ride says, as an ordinary page ---------- */
function textVersion(close, no, SC) {
  const D = window.RIDE_DATA || {}, L = (D.CONFIG && D.CONFIG.links) || {}, link = (href, t) => href ? el('a', { href, target: '_blank', rel: 'noopener', text: t }) : null, row = (...a) => { const k = a.filter(Boolean); return k.length ? el('p', {}, k.flatMap((x, i) => i ? [' · ', x] : [x])) : null; };
  const own = { stayora: [link(L.stayoraLive, 'Open Stayora'), link(L.stayoraRepo, 'Stayora code on GitHub')], nexaai: [link(L.nexaRepo, 'NexaAI code on GitHub')], prolink: [link(L.prolinkRepo, 'ProLink code on GitHub')] };
  return el('section', { class: 'cn-text', hidden: true, 'aria-label': 'Text version', tabindex: '-1' }, el('div', {},
    el('div', { class: 'cn-x' }, el('button', { type: 'button', class: 'cn-ghost', text: 'Close text version', on: { click: close } })),
    el('h1', { text: NAME.join(' ') }), D.ROLES && el('p', { text: D.ROLES.join(', ').toLowerCase().replace(/(^|, )([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bapi\b/gi, 'API').replace(/\bmern\b/gi, 'MERN').replace(/\bsde\b/gi, 'SDE') }),
    row(link(L.resume, 'Resume'), link(L.github, 'GitHub'), link(L.linkedin, 'LinkedIn'), link(L.leetcode, 'LeetCode'), link(L.codolio, 'Codolio')),
    el('h3', { text: no ? `What scene ${no} shows` : 'The ride, scene by scene' }), no ? SC.text.map(t => el('p', { text: t })) : Object.values(SCENES).map((s, i) => [el('h4', { text: `${i + 1}. ${s.name}` }), s.text.map(t => el('p', { text: t }))]),
    D.PROJECTS && [el('h3', { text: 'Projects' }), Object.entries(D.PROJECTS).map(([k, p]) => [el('h4', { text: p.name + (p.sub ? ': ' + p.sub : '') }), p.meta && el('p', { text: p.meta.join(' · ') }), p.built && el('p', { text: p.built }), p.challenge && el('p', { text: p.challenge }), p.feats && el('ul', {}, p.feats.map(f => el('li', { text: f.join(': ') })), (p.stats || []).filter(s => /\d/.test(s[0])).map(s => el('li', { text: s[1] + ': ' + s[0] }))), p.stack && el('p', { style: 'margin-top:8px', text: 'Built with ' + p.stack.flatMap(s => s[1]).join(', ') + '.' }), row(...(own[k] || []))])],
    D.SKILLS && [el('h3', { text: 'Skills' }), chart(D).map(c => [el('h4', { text: c.name }), el('ul', {}, c.stars.map(s => el('li', { text: s.name + (s.more ? ' (' + s.more + ')' : '') + (s.used.length ? ': used in ' + s.used.join(', ') + '.' : '') + (s.say ? ' ' + (s.from && s.used.length > 1 ? s.from + ': ' : '') + s.say + (/[.!?]$/.test(s.say) ? '' : '.') : '') })))])],
    D.JOURNEY && [el('h3', { text: 'Journey', 'data-at': 'journey' }), el('ul', {}, D.JOURNEY.map(j => el('li', { text: j.y + ': ' + j.t + (j.s ? ', ' + j.s : '') })))],
    D.CERTS && D.CERTS.length && [el('h3', { text: 'Certificates', 'data-at': 'certificates' }), el('ul', {}, D.CERTS.map(c => el('li', {}, c.t + ' ', link(c.v, 'See the certificate'))))],
    el('h3', { text: 'Pictures used in the ride' }), el('p', { text: 'Stars and Milky Way: star map by NASA/Goddard SVS and ESA Gaia. Maps of the Earth, the Moon and Saturn: Solar System Scope (CC BY 4.0), based on NASA data. Whirlpool Galaxy: NASA, ESA, S. Beckwith (STScI) and the Hubble Heritage Team (STScI/AURA).' })));
}

/* ---------- the ride ---------- */
// at: 'skills' or 'projects' = the whole ride, but from that scene on; 'journey' or 'recognition' = the text version at that place
const AT = { skills: 3, projects: 4 }, READ = { journey: 'journey', recognition: 'certificates' };
export async function open(at) {
  if (ride.on) return ride; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, back = document.activeElement, touch = matchMedia('(pointer: coarse)').matches;
  Object.assign(ride, { on: true, state: 'loading', t: 0, play: false, scrub: null, idle: 9, sound: localStorage.getItem(KEY) !== 'off', ready: false, wanted: null, fails: 0, loads: [], hot: -1, safe: null }); window.RIDE_ON = true;
  const no = +(new URLSearchParams(location.search).get('scene')) in SCENES ? +new URLSearchParams(location.search).get('scene') : 0, SC = SCENES[no] || ALL, first = !no && AT[at] || 0; ride.no = no; ride.first = first;
  const t0 = performance.now(), note = k => ride.loads.push([k, Math.round(performance.now() - t0)]);

  /* the layer */
  const css = el('style', { text: CSS }), cv = el('canvas', { 'aria-hidden': 'true' }), say = el('div', { class: 'cn-sr', 'aria-live': 'polite' }), fill = el('i'), load = el('div', { class: 'cn-load', role: 'progressbar', 'aria-label': 'Loading', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  const btn = (c, t, f, more = {}) => el('button', { type: 'button', class: c, text: t, on: { click: f }, ...more });
  const bFull = btn('cn-main', 'Start', () => want(false)), bCalm = btn('cn-ghost', 'Start with less movement', () => want(true)), bSnd = btn('cn-ghost', '', () => sound(!ride.sound)), bSnd2 = btn('cn-ghost', '', () => sound(!ride.sound)), bPlay = btn('cn-ghost', 'Pause', () => pause(ride.play)), bText = btn('cn-ghost', 'Text version', () => text(true)), bSkip = btn('cn-ghost', 'Skip ride', () => close());
  const seek = el('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Place in the scene', on: { input: () => { ride.scrub = seek.value / 1000 * dur(); ride.idle = 0; ride.held = true; }, change: () => { ride.held = false; ride.idle = 0; } } });
  const start = el('div', { class: 'cn-start' }, el('p', { class: 'cn-k', text: no ? `Scene ${no} of 7` : first ? `Starts at scene ${first}: ${SCENES[first].name}` : 'Seven scenes, one flight' }), el('h2', { text: SC.name }), el('p', { class: 'cn-d', text: SC.about }), el('div', { class: 'cn-go' }, bFull, bCalm), el('p', { class: 'cn-n', text: calm ? 'Your device asks for less movement, so choose the version you like. Sound starts when you press start.' : 'Sound starts when you press start. Headphones help.' }), el('p', { class: 'cn-n', style: 'margin-top:14px' }, bSnd));
  const links = el('div', { class: 'cn-links', hidden: true }), bar = el('div', { class: 'cn-bar', hidden: true }, bPlay, seek, bSnd2), hint = el('p', { class: 'cn-hint', hidden: true, text: touch ? 'Swipe up or down to move through time' : 'Scroll to move through time' });
  const bAgain = btn('cn-main', 'Watch again', () => { end.hidden = true; begin(ride.gentle); }), end = el('div', { class: SC.next ? 'cn-end' : 'cn-end cn-last', hidden: true }, !!SC.next && el('h2', { text: 'End of scene ' + no }), el('div', { class: 'cn-go' }, bAgain, !!SC.next && btn('cn-ghost', 'Go to scene ' + SC.next, () => { const u = new URL(location.href); u.searchParams.set('ride', 'new'); u.searchParams.set('scene', SC.next); location.href = u; }), btn('cn-ghost', 'Back to the portfolio', () => close())));
  // the last picture: name, role and the links stay on the screen
  const D0 = window.RIDE_DATA || {}, role = (D0.ROLES || []).find(r => /full-?stack/i.test(r)) || (D0.ROLES || [])[0] || '', fin = el('div', { class: 'cn-fin', hidden: true }, el('h2', { text: NAME.join(' ') }), el('p', {}, role && el('b', { text: role.toLowerCase().replace(/(^|[ -])([a-z])/g, (m, a, b) => a + b.toUpperCase()) }), role && ' · ', 'Open to SDE roles and internships')); if (!SC.next) bAgain.className = 'cn-ghost';
  const words = textVersion(() => text(false), no, SC), box = el('div', { id: 'cine', tabindex: '-1', role: 'dialog', 'aria-modal': 'true', 'aria-label': no ? `Ride, scene ${no}: ${SC.name}` : 'The ride' }, cv, fin, start, end, hint, links, bar, load, el('div', { class: 'cn-top' }, bText, bSkip), words, say);
  if (calm) { bFull.className = 'cn-ghost'; bFull.textContent = 'Start with full movement'; }
  const others = [...document.body.children].filter(n => !n.inert && !/^(SCRIPT|STYLE|LINK)$/.test(n.tagName)); document.body.append(css, box); const seen = others.map(n => n.style.visibility); others.forEach(n => { n.inert = true; n.style.visibility = 'hidden'; });      // the page behind rests: it is not drawn while the ride is open
  const oldOver = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  bFull.focus({ preventScroll: true }); if (!no && READ[at]) { text(true); const h = words.querySelector(`[data-at=${READ[at]}]`); words.style.paddingBottom = '70vh'; if (h) words.scrollTop = h.offsetTop - 96; }

  let E, sc, au, raf = 0, last = 0, wake = 0, poster = 0, closed = false; const dur = () => sc ? sc.dur : 1;
  let progress = p => { ride.progress = p; fill.style.transform = `scaleX(${p})`; load.setAttribute('aria-valuenow', Math.round(p * 100)); if (ride.wanted != null) { const b = ride.wanted ? bCalm : bFull; b.textContent = 'Starting, ' + Math.round(p * 100) + '% loaded'; } };
  const label = () => { const t = ride.sound ? 'Sound on' : 'Sound off'; for (const b of [bSnd, bSnd2]) { b.textContent = t; b.setAttribute('aria-pressed', ride.sound); } };
  function sound(v) { ride.sound = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch {} label(); if (au) au.mute(!v); stir(); }
  label();

  /* start, pause, end */
  const ear = () => { if (!au && ride.snd && !closed) try { au = ride.au = ride.snd.makePlayer({ muted: !ride.sound }); if (au && ride.score) au.load(ride.score); } catch {} };      // opening the sound device can take half a second, so it happens while the ride loads
  function want(g) {
    ear(); if (au) au.wake();      // woken inside the click, as browsers demand
    tiltOn(); if (ride.ready) begin(g); else { ride.wanted = g; progress(ride.progress || 0); say.textContent = 'Loading. The ride starts by itself.'; }
  }
  function begin(g) {
    if (closed) return; if (links.contains(document.activeElement)) box.focus({ preventScroll: true }); ride.gentle = g; ride.wanted = null; start.hidden = true; load.hidden = true; end.hidden = true; fin.hidden = true; bar.hidden = false; box.classList.remove('lit'); if (ride.safe != null) E.setTier(min(E.tier, ride.safe)); sc.begin(g); room(); E.headK = g ? .5 : 1; if (!ride.tilt) E.want.x = E.want.y = 0; Object.assign(ride, { state: 'ride', t: ride.first && sc.from ? sc.from[ride.first - 1] + .01 : 0, scrub: null, play: true, told: '' }); ride.first = 0; label(); bPlay.textContent = 'Pause'; box.focus({ preventScroll: true });
    if (au) au.start(ride.t); box.classList.add('lit'); last = 0; stir(); say.textContent = 'The ride has started.'; clearTimeout(ride.ht); hint.hidden = true; ride.ht = setTimeout(() => { if (ride.state === 'ride' && !ride.used) { hint.hidden = false; ride.ht = setTimeout(() => { hint.hidden = true; }, 3200); } }, 2600);
  }
  function pause(p) { if (ride.state !== 'ride') return; ride.play = !p; if (!p) ride.scrub = null; bPlay.textContent = p ? 'Play' : 'Pause'; if (au) p ? au.pause() : au.start(ride.t); stir(); }
  function finish() {
    if (sc.last) { ride.state = 'end'; ride.play = false; bar.hidden = hint.hidden = true; end.hidden = false; box.classList.remove('quiet'); if (au) au.pause(); say.textContent = 'End of the ride. The contact links are on the screen.'; return; }
    ride.state = 'end'; links.hidden = true; ride.play = false; bar.hidden = true; hint.hidden = true; end.hidden = false; box.classList.remove('quiet', 'lit'); if (au) au.pause(); bAgain.focus({ preventScroll: true }); say.textContent = `End of scene ${no}.`; }
  function text(v) { words.hidden = !v; if (v) { ride.wasPlay = ride.play; pause(true); words.scrollTop = 0; words.querySelector('button').focus({ preventScroll: true }); } else { bText.focus({ preventScroll: true }); if (ride.wasPlay) pause(false); } }
  function close() {
    if (closed) return; closed = true; cancelAnimationFrame(raf); clearTimeout(ride.ht); ac.abort(); if (au) au.stop(); if (sc && sc.dispose) sc.dispose(); if (E) E.dispose();
    box.remove(); css.remove(); others.forEach((n, i) => { n.inert = false; n.style.visibility = seen[i]; }); document.documentElement.style.overflow = oldOver; window.RIDE_ON = false; Object.assign(ride, { on: false, state: 'closed', E: null, sc: null, au: null, score: null }); if (back && back.focus) back.focus({ preventScroll: true });
  }
  ride.close = close; ride.begin = want; ride.pause = pause;

  /* scrolling, keys, mouse, phone tilt */
  const ac = new AbortController(), on = (n, e, f, o = {}) => n.addEventListener(e, f, { signal: ac.signal, ...o });
  const stir = () => { wake = 2.4; box.classList.remove('quiet'); }, move = s => { if (ride.state !== 'ride') return; ride.used = true; hint.hidden = true; ride.scrub = clamp((ride.scrub ?? ride.t) + s, 0, dur()); ride.idle = 0; };
  on(box, 'wheel', e => { if (!words.hidden) return; e.preventDefault(); move(clamp(e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1), -420, 420) * .0042); }, { passive: false });
  let ty = null, tx = 0, rest = false; on(box, 'touchstart', e => { rest = box.classList.contains('quiet'); if (e.target.closest('button,input,a,.cn-text')) { ty = null; return; } ty = e.touches[0].clientY; tx = e.touches[0].clientX; if (!rest) stir(); }, { passive: true });
  on(box, 'touchmove', e => { if (ty == null) return; const y = e.touches[0].clientY, x = e.touches[0].clientX; if (abs(y - ty) > 1) { move((ty - y) * .011); ty = y; } if (E && !ride.tilt) E.want.x = clamp(E.want.x + (x - tx) / innerWidth * 2.4, -1, 1); tx = x; }, { passive: true });
  let mx = null, my = 0; on(box, 'pointermove', e => { stir(); if (E && e.pointerType === 'mouse') { if (mx != null) { E.want.x = clamp(E.want.x + (e.clientX - mx) / innerWidth * 2.2, -1, 1); E.want.y = clamp(E.want.y - (e.clientY - my) / innerHeight * 2.2, -1, 1); } mx = e.clientX; my = e.clientY; aim(e.target === cv ? e : null); } });
  // pointing at something in the scene: with the mouse, or with a tap
  let finger = false; const aim = e => { if (sc && sc.point && ride.state === 'ride') e ? sc.point(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2) : sc.point(null); }; on(box, 'pointerleave', () => aim(null)); on(box, 'pointerdown', e => { finger = e.pointerType !== 'mouse'; });
  const hit = (x, y) => { const t = sc && sc.press && ride.state === 'ride' && words.hidden ? sc.press(x, y, finger) : null; if (t == null) return false; Object.assign(ride, { t, scrub: null, idle: 9, used: true }); hint.hidden = true; if (!ride.play) pause(false); if (au) au.ping(5); return true; };
  on(box, 'click', e => {
    if (ride.state !== 'ride' || !words.hidden) return; if (!finger) { if (e.target === cv) hit(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); return; } const b = e.target.closest('button,input,a'); if (b && (!rest || links.contains(b))) return; if (b) { e.preventDefault(); e.stopPropagation(); }
    const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; if (!hit(x, y) && !(sc && sc.tap && sc.tap(x, y))) stir(); rest = false;
  }, { capture: true });
  // real links that belong to what is in the picture: the ride waits while somebody is on them
  let over = false; const onLink = () => { const a = document.activeElement; if (sc && sc.hold) sc.hold(links.hidden ? 0 : links.contains(a) && a.matches(':focus-visible') ? 2 : over ? 1 : 0); }, soon = () => setTimeout(onLink, 0);
  on(links, 'pointerover', e => { over = e.pointerType === 'mouse'; soon(); }); on(links, 'pointerout', () => { over = false; soon(); }); on(links, 'focusin', soon); on(links, 'focusout', soon); on(links, 'click', () => setTimeout(() => { over = false; box.focus({ preventScroll: true }); onLink(); }, 0));      // back from the other page the ride goes on
  const show = v => { if (v === !links.hidden) return; if (!v && links.contains(document.activeElement)) box.focus({ preventScroll: true }); links.hidden = !v; onLink(); };
  on(window, 'keydown', e => {
    e.stopPropagation(); const k = e.key, b = e.target && e.target.closest && e.target.closest('button,a,input'); stir();
    if (k === 'Escape') { e.preventDefault(); if (!words.hidden) text(false); else close(); }
    else if (k === 'Tab') { const f = [...(words.hidden ? box : words).querySelectorAll('button,a[href],input')].filter(n => n.offsetParent !== null || n.getClientRects().length); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
    else if (words.hidden && !e.ctrlKey && !e.metaKey && !e.altKey) { if (k === 'm' || k === 'M') sound(!ride.sound); else if (k === 'Enter' && !b) { if (hit()) e.preventDefault(); } else if ((k === ' ' && !b) || k === 'k' || k === 'K') { e.preventDefault(); pause(ride.play); } else if (/^Arrow/.test(k) && !(b && b.tagName === 'INPUT')) { e.preventDefault(); move(k === 'ArrowRight' || k === 'ArrowDown' ? .6 : -.6); } }
  }, { capture: true });
  on(document, 'visibilitychange', () => { last = 0; if (au && ride.state === 'ride' && ride.play) document.hidden ? au.pause() : au.start(ride.t); });
  on(cv, 'webglcontextlost', e => { e.preventDefault(); if (!closed) broken(); });
  let zero = null; const tilt = e => { if (e.gamma == null || !E) return; const a = (screen.orientation && screen.orientation.angle) || window.orientation || 0; let x = e.gamma, y = e.beta; if (a === 90) [x, y] = [e.beta, -e.gamma]; else if (a === 270 || a === -90) [x, y] = [-e.beta, e.gamma]; zero = zero || { x, y }; zero.x += (x - zero.x) * .004; zero.y += (y - zero.y) * .004; ride.tilt = true; E.want.x = clamp((x - zero.x) / 16, -1, 1); E.want.y = clamp((zero.y - y) / 16, -1, 1); };
  function tiltOn() { if (!touch || ride.tiltAsked) return; ride.tiltAsked = true; const go = () => on(window, 'deviceorientation', tilt), D = window.DeviceOrientationEvent; if (D && D.requestPermission) D.requestPermission().then(r => { if (r === 'granted') go(); }).catch(() => {}); else if (D) go(); }
  function place() {      // where the hole stands behind the start screen: beside the title, or above it on upright screens
    if (!sc || start.hidden) return; const W = cv.clientWidth, H = cv.clientHeight, g = document.createRange(); g.selectNodeContents(start.querySelector('h2')); const edge = g.getBoundingClientRect().right, room = start.getBoundingClientRect().top - 62;
    if (W < H) { sc.at.x = 0; sc.at.y = room > 90 ? 1 - 2 * (62 + room * .52) / H : .3; sc.at.cx = 0; sc.at.r = room > 260 ? min(room * .44, W * .40) * 2 / H : 0; } else { sc.at.x = 2 * (edge + (W - edge) * .42) / W - 1; sc.at.y = .12; sc.at.cx = (edge + W * .85) / W - 1; sc.at.r = min(W * .85 - edge, H * .70) / H; }
  }
  // the last picture fits between the buttons at the top and the name
  function room() { if (!sc || !sc.final) return; const h = fin.hidden, l = links.hidden; fin.hidden = false; const H = cv.clientHeight, k = fin.style.transform; fin.style.transform = 'none'; const b = fin.getBoundingClientRect().top; fin.style.transform = k; fin.hidden = h; links.hidden = l; sc.room = { top: H < 480 ? 12 : 64, bottom: b - (H < 480 ? 8 : 22) }; sc.layout(); }
  function broken() { ride.state = 'broken'; cancelAnimationFrame(raf); if (au) au.pause(); start.hidden = bar.hidden = load.hidden = end.hidden = hint.hidden = true; words.hidden = false; if (!words.querySelector('.cn-why')) words.querySelector('h1').before(el('p', { class: 'cn-why', text: 'This browser could not draw the 3D ride, so here is all of it as text.' })); }

  // when the picture may get sharper: on the start screen, in the first seconds, and again once the heaviest moment is over
  function quality() { const p = ride.state === 'poster', t = sc.local ?? ride.t, late = !p && t > (sc.hard || sc.heavy || 12.6) + 1; if (!late && !sc.more) ride.safe = E.tier; E.climb = p || late || t < 7; E.heavy = late ? 1.15 : p ? ride.heavy : sc.ratio || ride.heavy; E.aim = ride.aim * (p ? 1 : .82); }

  const fillLinks = () => links.replaceChildren(...(sc.links || []).map(l => el('a', { href: l.href, target: '_blank', rel: 'noopener', text: l.text })), ...(sc.acts || []).map(a => btn('cn-main cn-act', a.text, () => hit())));
  /* one frame */
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = last ? min((now - last) / 1000, .1) : 1 / 60; last = now; if (document.hidden || !words.hidden || !ride.ready) return;
    if (!ride.tilt) { const k = exp(-dt / 5); E.want.x *= k; E.want.y *= k; }
    if (ride.state === 'poster') { poster += dt; const [a, b] = sc.posterT || [1.3, 1.15]; ride.t = a + (1 - cos(poster * .17)) * b; }
    else if (ride.state === 'ride') {
      ride.idle += dt; if (ride.held) ride.idle = 0;
      if (ride.scrub != null) { ride.t += (ride.scrub - ride.t) * (1 - exp(-dt * 8)); if (ride.play && ride.idle > .9) ride.scrub = null; }      // the hand has let go: the ride goes on from here
      else if (ride.play) ride.t += dt * sc.pace(ride.t);
      if (ride.t >= dur() - .02) { ride.t = dur(); if (ride.play || ride.scrub != null) finish(); }
      if (!ride.held) seek.value = ride.t / dur() * 1000; seek.style.setProperty('--p', (ride.t / dur() * 100).toFixed(2) + '%');
      if ((wake -= dt) <= 0 && ride.play && !(document.activeElement !== box && box.contains(document.activeElement) && document.activeElement.matches(':focus-visible'))) box.classList.add('quiet');
      if (au && ride.play) ride.scrub != null ? ride.hush || (ride.hush = true, au.pause()) : (ride.hush && (ride.hush = false, au.start(ride.t)), au.sync(ride.t, sc.pace(ride.t)));
    } else if (ride.state !== 'end' || !sc.last) return;
    if (sc.tell && ride.state === 'ride') { const m = sc.tell(ride.t); if (m && m !== ride.told) { ride.told = m; say.textContent = m; } }
    if (sc.final) { const k = ride.state === 'poster' ? 0 : sc.final(ride.t); fin.hidden = k <= 0; fin.style.opacity = k.toFixed(3); fin.style.transform = `translateY(${((1 - k) * 26).toFixed(1)}px)`; box.classList.toggle('last', k > 0); }
    if (sc.part !== ride.part) { ride.part = sc.part; fillLinks(); }
    if (sc.linksOn) show((ride.state === 'ride' || (sc.last && ride.state === 'end')) && links.childElementCount > 0 && sc.linksOn(ride.t));
    if (ride.state !== 'end') quality(); E.watch(dt);      // before drawing: a new picture size empties the canvas
    sc.update(ride.t, dt); sc.render(dt); if (sc.point && sc.hot !== ride.hot) { ride.hot = sc.hot; box.classList.toggle('star', sc.hot >= 0); if (sc.hot >= 0 && au && ride.state === 'ride') au.ping(sc.hotStar.c); } ride.frames = (ride.frames || 0) + 1;
  }

  /* load: code, then the scene in steps, then all shaders side by side, then a speed test that chooses the quality */
  (async () => {
    try {
      if (!webgl2()) throw new Error('no WebGL 2'); progress(.02); const [{ Engine }, mod] = await Promise.all([import('./engine.js'), import(SC.file), import('./audio.js').then(m => { ride.snd = m; setTimeout(ear, 0); }), script(VENDOR + 'gsap.min.js'), Promise.race([Promise.all([document.fonts.load('900 100px "Big Shoulders Display"', NAME.join('')), document.fonts.load('700 40px "JetBrains Mono"', 'AB01')]), wait(3500)])]); if (closed) return; note('code');
      const all = !no, PG = progress; if (all) progress = p => PG(p * .24); progress(.14); await wait(0); E = ride.E = new Engine(cv, { tier: touch ? 1 : 5, auto: true }); const step = async p => { progress(.14 + .36 * p); await wait(0); if (closed) throw new Error('closed'); };
      sc = ride.sc = await mod[SC.make](E, { gsap: window.gsap, name: NAME, disp: DISP, mono: MONO, gentle: calm, step, touch, data: window.RIDE_DATA, list: Object.values(SCENES), snd: window.OfflineAudioContext || window.webkitOfflineAudioContext ? import('./audio.js') : null }); E.sizeCb = (a, b, c) => sc.resize(a, b, c); E.resize(); note('scene'); fillLinks(); if (!sc.more && (window.OfflineAudioContext || window.webkitOfflineAudioContext)) ride.snd[SC.score]({ dur: sc.dur, beat: sc.beatAt, clock: sc.clockAt, passes: sc.db.passes, hits: sc.hits, ...sc.score }).then(b => { if (closed) return; ride.score = b; note('sound'); if (au) au.load(b); }).catch(e => console.warn('Ride sound:', e));
      await E.prepare(sc.mats, sc.extra, p => progress(.50 + .38 * p)); if (closed) return; note('shaders');
      for (const [i, t] of (sc.warm || [0, 12.2, 14.6, 17.2]).entries()) { sc.settle(t); sc.update(t, 1 / 60); sc.render(1 / 60); progress(.88 + .02 * (i + 1)); await wait(0); if (closed) return; } note('warm');
      const test = (t = sc.heavy || 12.6) => { sc.settle(t); return E.measure(() => { t += 1 / 60; sc.update(t, 1 / 60); sc.render(1 / 60); }, 5); }; // the heaviest moment and the start screen by turns: the chip may wake up in between, and only their ratio tells how heavy the scene is
      let ms = 1e4; const ratio = []; for (let i = 0; i < 4; i++) { const m = test(), same = abs(m - ms) < ms * .07; sc.poster = true; ratio.push(m / test(sc.posterT ? sc.posterT[0] : 1.3)); sc.poster = false; ms = min(ms, m); if (same) break; await wait(60); if (closed) return; } ratio.sort((a, b) => a - b); const top = touch ? 4 : 8, q = E.pick(ms, E.aim = ride.aim = touch ? 24 : 12.8, top); ride.test = { ms, tier: q }; E.top = top; E.learn(ms); E.heavy = ride.heavy = clamp(ratio[ratio.length >> 1], 1, 4); E.goal = touch ? 33.4 : 17.6; E.setTier(q); note('quality');
      if (sc.more) {      // the whole ride: the first scene stands as the start screen while the other six are built
        progress = PG; const pg = progress; sc.poster = true; place(); const t = sc.posterT[0]; sc.settle(t); for (let i = 0; i < 30; i++) sc.update(t, 1 / 60); sc.render(1 / 60); box.classList.add('lit'); pg(.24); await sc.more(p => pg(.24 + .74 * p), () => closed); if (closed) return; note('all scenes'); const b = await sc.sound(ride.first || 1); if (closed) return; ride.score = b; note('first sound'); if (au && b) au.load(b); sc.sound().then(b => { if (closed || !b) return; ride.score = b; note('sound'); if (au) au.load(b); });      // the player goes on with the longer one when the first scene is over
        sc.poster = false; }
      if (closed) return; new ResizeObserver(() => { if (!closed) { E.resize(); place(); room(); if (/ride|poster/.test(ride.state)) { sc.update(ride.t, 0); sc.render(0); } } }).observe(cv); progress(1); load.hidden = true; ride.ready = true;
      if (ride.wanted != null) begin(ride.wanted); else { sc.poster = true; place(); sc.settle(sc.posterT ? sc.posterT[0] : 1.3); ride.state = 'poster'; box.classList.add('lit'); say.textContent = 'Ready.'; } last = 0; raf = requestAnimationFrame(frame); note('ready');
    } catch (err) { if (closed || String(err && err.message) === 'closed') return; console.warn('Ride:', err); broken(); }
  })();
  return ride;
}
