// One scroll, one heap of bricks. The page says where the reader is, the room shows that stop.
import { demos } from './demos.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const root = document.documentElement, secs = $$('.stop'), room = $('#room'), cv = $('#room canvas'), shade = $('#shade'), hint = $('#hint');
window.SECS = secs.map(s => s.id);

const ALL = ['C++', 'Java', 'JavaScript', 'SQL', 'React.js', 'HTML5', 'CSS3', 'Tailwind CSS', 'Bootstrap', 'EJS', 'Node.js', 'Express.js', 'REST APIs', 'Webhooks', 'WebSocket', 'Passport.js', 'Razorpay', 'MongoDB', 'Mongoose', 'Redis', 'OAuth 2.0', 'TOTP 2FA', 'Passkeys', 'Rate Limiting', 'Playwright', 'Docker'];
const L = { warm: ['#ffb27a', '#ff9a5c'], stay: ['#ff8468', '#ff7a5e'], nexa: ['#927aff', '#ab98ff'], link: ['#48dfc0', '#3fdcbb'], gold: ['#ffc05a', '#ffc15c'] };
const stops = secs.map(s => ({ shape: s.dataset.shape, skills: s.dataset.skills ? s.dataset.skills.split(',') : ALL, light: L[s.dataset.light][0], tint: L[s.dataset.light][1], at: s.id === 'hero' ? [0, .2, .1, -.72] : undefined, tall: s.id === 'hero' ? [0, .2, .05, -.6] : s.id === 'contact' ? [0, .31, .02, -.6] : undefined }));
secs.forEach((s, i) => s.style.setProperty('--t', stops[i].tint));

$$('[data-demo]').forEach(d => demos[d.dataset.demo](d));

/* where are we: 0 = first stop in the middle of the screen, 1 = second one, ... */
let mids = [], heads = []; const measure = () => { mids = secs.map((s, i) => { const r = s.getBoundingClientRect(), t = r.top + scrollY; return i ? t + r.height / 2 - innerHeight / 2 : 0; }); mids[mids.length - 1] = Math.min(mids.at(-1), root.scrollHeight - innerHeight); };
const where = () => { const y = scrollY; let i = 0; while (i < mids.length - 2 && y > mids[i + 1]) i++; return clamp(i + (y - mids[i]) / Math.max(1, mids[i + 1] - mids[i]), 0, mids.length - 1); };
const goTo = i => scrollTo({ top: mids[i], behavior: 'smooth' });

/* links inside the page, dots, menu */
const dots = $('#dots'); secs.forEach((s, i) => { const b = document.createElement('button'); b.innerHTML = `<span>${s.dataset.name}</span>`; b.setAttribute('aria-label', s.dataset.name); b.onclick = () => { tour(false); goTo(i); }; dots.append(b); });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = secs.findIndex(s => '#' + s.id === a.hash); if (i < 0) return; e.preventDefault(); tour(false); goTo(i); history.replaceState(null, '', a.hash); });
const nav = $$('.top nav a'); let cur = -1;
function mark(p) { const i = Math.round(p); if (i === cur) return; cur = i; tb.hidden = !i; $$('button', dots).forEach((b, k) => { b.classList.toggle('on', k === i); b.toggleAttribute('aria-current', k === i); }); let best = null; nav.forEach(a => { const k = secs.findIndex(s => '#' + s.id === a.hash); if (k <= i) best = a; }); nav.forEach(a => a.classList.toggle('on', a === best)); }

/* the tour: slow and even, stops at the first touch */
let touring = 0, carry = 0; const tb = $('#tour');
function tour(on) { touring = on ? 1 : 0; carry = scrollY; tb.classList.toggle('on', !!on); tb.textContent = on ? 'Stop the tour' : 'Play the tour'; }
tb.onclick = () => { if (!touring && scrollY > mids.at(-1) - 40) scrollTo(0, 0); tour(!touring); }; $$('[data-tour]').forEach(b => b.onclick = () => tour(true));
['wheel', 'touchstart', 'keydown'].forEach(k => addEventListener(k, e => { if (touring && !(e.target.closest && e.target.closest('#tour'))) tour(false); }, { passive: true }));
// slower where something stands to be read, quicker in between
const pace = p => { const f = Math.abs(p - Math.round(p)) * 2; return innerHeight * (.09 + .46 * f * f * (3 - 2 * f)); };

let stage = null, last = 0, p = 0;
function loop(t) {
  requestAnimationFrame(loop); const ms = Math.min(100, t - last || 16); last = t; if (document.hidden) return;
  if (touring) { carry += pace(where()) * ms / 1000; scrollTo(0, carry); if (carry >= mids.at(-1)) tour(false); }
  const w = where(); p += (w - p) * (1 - Math.exp(-ms / 110)); if (Math.abs(w - p) < .0005) p = w; mark(w); shade.style.setProperty('--sd', innerWidth < 761 ? 1 : clamp(p * 2.2, 0, 1));
  if (stage && !root.classList.contains('rec-open')) { stage.st.p = p; stage.frame(ms); }
}

/* skills: point at one to find its bricks; click to see where it was used */
const USED = {
  'C++': '600+ DSA problems, in C++ and Java', 'Java': '600+ DSA problems, in C++ and Java', 'SQL': 'Mastering MySQL course (HCL GUVI)', 'JavaScript': 'Stayora, NexaAI and ProLink, browser and server', 'React.js': 'The screens of NexaAI and ProLink', 'HTML5': 'All three projects', 'CSS3': 'All three projects', 'Tailwind CSS': 'In my toolkit', 'Bootstrap': 'Stayora, page layout', 'EJS': 'Stayora, pages made on the server',
  'Node.js': 'The server of all three projects', 'Express.js': 'The API of all three projects', 'REST APIs': 'Stayora, NexaAI and ProLink', 'Webhooks': 'Stayora, payment messages from Razorpay', 'WebSocket': 'Live replies in NexaAI, live chat in ProLink', 'Passport.js': 'Stayora, sign-in', 'Razorpay': 'Stayora, payments and refunds (test mode)', 'MongoDB': 'All three projects', 'Mongoose': 'Stayora, unique and expiring indexes', 'Redis': 'NexaAI cache and limits, ProLink fast lookups',
  'OAuth 2.0': 'Stayora, sign in with Google or GitHub', 'TOTP 2FA': 'Stayora, second step at sign-in', 'Passkeys': 'Stayora, sign in without a password', 'Rate Limiting': 'Stayora and NexaAI', 'Playwright': 'Stayora, tests in a real browser', 'Docker': 'Stayora, packed to run anywhere',
};
$$('.uses').forEach(u => { const list = u.id === 'allskills' ? ALL : u.closest('.stop').dataset.skills.split(','); let kept = null; const out = $('.used', u.parentElement);
  list.forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onpointerenter = b.onfocus = () => stage && stage.hot(n); b.onpointerleave = b.onblur = () => stage && stage.hot(kept); b.onclick = () => { kept = kept === n ? null : n; $$('button', u).forEach(x => x.classList.toggle('on', x.textContent === kept)); stage && stage.hot(kept); if (out) out.textContent = kept ? `${kept}: ${USED[kept]}.` : out.dataset.empty; }; u.append(b); }); });

/* contact */
$$('.cform [data-go]').forEach(b => b.onclick = () => { const d = Object.fromEntries(new FormData($('#cform'))), name = (d.name || '').trim(), sub = (d.subject || '').trim(), msg = (d.message || '').trim(), body = (name ? 'Hi Prashant, I am ' + name + '.' : 'Hi Prashant,') + (sub ? '\n\nRegarding: ' + sub : '') + (msg ? '\n\n' + msg : ''); open(b.dataset.go === 'wa' ? 'https://wa.me/918923282551?text=' + encodeURIComponent(body) : 'https://mail.google.com/mail/?view=cm&fs=1&to=uprashant704@gmail.com&su=' + encodeURIComponent(sub || 'Hello from your portfolio') + '&body=' + encodeURIComponent(body), '_blank', 'noopener'); });
$('#cform').onsubmit = e => e.preventDefault();
$('#copyMail').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('uprashant704@gmail.com'); b.textContent = 'Address copied'; } catch (x) { b.textContent = 'uprashant704@gmail.com'; } };

/* the lamp follows the mouse a little; hold and drag to carry it away */
let held = null; const pos = e => [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1];
addEventListener('pointermove', e => { if (!stage) return; const [x, y] = pos(e); if (held) { stage.lamp(x - held[0], y - held[1], true); } else if (e.pointerType === 'mouse' && !camOn) stage.lamp(x, y, false); }, { passive: true });
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; held = pos(e); room.classList.add('drag'); hint.classList.remove('on'); hint.done = 1; tour(false); if (e.pointerType === 'mouse') getSelection()?.removeAllRanges(); });
const drop = () => { if (!held) return; held = null; room.classList.remove('drag'); stage && stage.lamp(0, 0, false); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', drop); cv.addEventListener('dragstart', e => e.preventDefault());

/* the lamp in a real hand, seen by the camera. The picture never leaves the device */
let camOn = false; const handBtn = $('#hand'); if (navigator.mediaDevices?.getUserMedia) handBtn.onclick = async () => { if (camOn) return; const m = await import('./hand.js'); m.start({ on: v => { camOn = v; if (!v) stage && stage.lamp(0, 0, false); }, move: (x, y) => stage && stage.lamp(x, y, true) }); }; else handBtn.hidden = true;

/* go */
measure(); addEventListener('resize', () => { measure(); stage && stage.size(); }); new ResizeObserver(measure).observe($('main')); p = where();
if (location.hash) { const i = secs.findIndex(s => '#' + s.id === location.hash); if (i > 0) setTimeout(() => { measure(); scrollTo(0, mids[i]); }, 60); }
requestAnimationFrame(loop);
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('900 40px "Big Shoulders Display"', 'PRASHANT'), document.fonts.load('700 40px "JetBrains Mono"', 'Node.js')]), new Promise(r => setTimeout(r, 3500))]); } catch (e) {}
  try { const { makeStage } = await import('./stage.js'); stage = makeStage(cv, stops); window.STAGE = stage; if (p > .5) stage.st.born = .6; setTimeout(() => { if (!hint.done && scrollY < 80) hint.classList.add('on'); }, 3200); addEventListener('scroll', () => { if (scrollY > 200) hint.classList.remove('on'); }, { passive: true }); }
  catch (e) { // no 3D here: the pictures still stand on the wall
    console.warn('3D off', e); const { SHAPES } = await import('./shapes.js'); $('#hand').hidden = true; const c = cv.cloneNode(); cv.replaceWith(c); let was = '';
    const flat = () => { const i = Math.round(where()), k = i + '/' + innerWidth + '/' + innerHeight; if (k !== was) { was = k; const W = c.width = innerWidth, H = c.height = innerHeight, g = c.getContext('2d'), s = SHAPES[stops[i].shape], w = s.w || 100, h = s.h || 100, tall = W < 761, u = Math.min(W * (i && !tall ? .3 : .8) / w, H * (tall ? .3 : .5) / h), x = i && !tall ? W * .72 : W / 2, y = tall ? H * .26 : H * (i ? .5 : .32), q = g.createRadialGradient(x, y, 0, x, y, H * .75); q.addColorStop(0, stops[i].light); q.addColorStop(1, '#060507'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.translate(x - w * u / 2, y - h * u / 2); g.scale(u, u); g.fillStyle = g.strokeStyle = '#120a10'; const o = Object.assign(document.createElement('canvas'), { width: w * 6, height: h * 6 }), og = o.getContext('2d'); og.scale(6, 6); og.fillStyle = og.strokeStyle = '#120a10'; s.draw(og); g.drawImage(o, 0, 0, w, h); } requestAnimationFrame(flat); }; flat();
  }
  root.classList.add('ready');
})();
