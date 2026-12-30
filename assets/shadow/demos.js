// Small working models of the features. They run in the browser with sample data; nothing is sent anywhere.
const $ = (s, r = document) => r.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const say = (box, t, c = '') => { const d = document.createElement('div'); d.className = c; d.textContent = t; box.append(d); while (box.children.length > 5) box.firstChild.remove(); };
const hmac = async (hash, key, data) => crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash }, false, ['sign']), data);
const head = (a, b = 'Sample data, runs in your browser') => `<div class="cap"><b>${a}</b><span>${b}</span></div>`;

export const demos = {
  // One record per night, and the database refuses a second record for the same night
  race(el) {
    el.innerHTML = head('Two guests, the same nights') + `<div class="nights"></div><div class="row"><button class="go">Both press Book now</button><button class="go alt">Clear</button></div><div class="log" aria-live="polite"></div>`;
    const box = $('.nights', el), log = $('.log', el), [go, clear] = el.querySelectorAll('button'); let table = new Map(), run = 0;
    const want = { a: [13, 14, 15], b: [14, 15, 16] }, name = { a: 'Guest A', b: 'Guest B' };
    const draw = w => box.innerHTML = [11, 12, 13, 14, 15, 16, 17].map(n => `<div class="${table.get(n) || ''} ${w && !table.has(n) && n > 12 && n < 17 ? 'want' : ''}">${n}<small>${table.has(n) ? name[table.get(n)].slice(6) : ''}</small></div>`).join('');
    const insert = who => { if (want[who].some(n => table.has(n))) return false; want[who].forEach(n => table.set(n, who)); return true; };   // all nights or none
    go.onclick = async () => { const me = ++run; table = new Map(); go.disabled = true; log.textContent = ''; draw(true); say(log, 'A wants 13, 14, 15. B wants 14, 15, 16.');
      const order = Math.random() < .5 ? ['a', 'b'] : ['b', 'a']; await wait(650);
      for (const w of order) { if (me !== run) return; const ok = insert(w); draw(!ok); say(log, ok ? `${name[w]}: 3 nights saved, held for 15 minutes to pay` : `${name[w]}: refused, night ${want[w].find(n => table.has(n))} already has a record`, ok ? 'ok' : 'no'); await wait(500); }
      go.disabled = false; go.textContent = 'Race again'; };
    clear.onclick = () => { run++; table = new Map(); go.disabled = false; log.textContent = ''; draw(); }; draw();
  },
  // Price with Stayora's own rules, then the payment message: real HMAC-SHA256
  pay(el) {
    el.innerHTML = head('A bill, then the payment message') + `<label><span></span><input type="range" min="600" max="9600" step="200" value="4200" aria-label="Price of one night"></label><div class="bill"></div><div class="row"><button class="go">Payment arrives</button><button class="go alt">Same message again</button><button class="go alt">Fake message</button></div><div class="log" aria-live="polite"></div>`;
    const r = $('input', el), lab = $('label span', el), bill = $('.bill', el), log = $('.log', el), [a, b, c] = el.querySelectorAll('button'), key = crypto.getRandomValues(new Uint8Array(16)); let total = 0, seen = new Set(), last = null, no = 41;
    const calc = () => { const p = +r.value, room = p * 3, rate = p < 1000 ? 0 : p <= 7500 ? .05 : .18, fee = room * .08, tax = room * rate; total = room + fee + tax; lab.innerHTML = `One night: <b>${inr(p)}</b>`; bill.innerHTML = `<span>3 nights</span><b>${inr(room)}</b><span>Service fee 8%</span><b>${inr(fee)}</b><span>GST ${rate * 100}%</span><b>${inr(tax)}</b><span class="tot">Total</span><b class="tot">${inr(total)}</b>`; }; r.oninput = calc; calc();
    const receive = async m => { const good = hex(await hmac('SHA-256', key, enc.encode(m.body))); if (good !== m.sign) return say(log, `${m.id}: signature is wrong, ignored`, 'no'); if (seen.has(m.id)) return say(log, `${m.id}: seen before, nothing charged twice`); seen.add(m.id); say(log, `${m.id}: signature ${m.sign.slice(0, 10)}… is right, booking confirmed`, 'ok'); };
    const make = async () => { const id = 'evt_' + ++no, body = JSON.stringify({ id, amount: Math.round(total * 100) }); return { id, body, sign: hex(await hmac('SHA-256', key, enc.encode(body))) }; };
    a.onclick = async () => receive(last = await make()); b.onclick = async () => receive(last = last || await make()).then(() => 0); c.onclick = async () => receive({ ...await make(), sign: 'f'.repeat(64) });
    b.onclick = async () => { if (!last) await receive(last = await make()); await receive(last); };
  },
  // The same sum an authenticator app does (RFC 6238)
  totp(el) {
    el.innerHTML = head('Your own 6-digit code', 'Real TOTP, made in your browser') + `<div class="code"><strong>······</strong><div class="ring"><span></span></div></div><div class="row" style="margin-top:14px"><input type="text" inputmode="numeric" maxlength="7" placeholder="Type the code" aria-label="6-digit code"><button class="go">Check</button></div><div class="log" style="min-height:24px" aria-live="polite"></div>`;
    const key = crypto.getRandomValues(new Uint8Array(20)), out = $('strong', el), ring = $('.ring', el), inp = $('input', el), log = $('.log', el); let shown = -1;
    const code = async step => { const m = new DataView(new ArrayBuffer(8)); m.setUint32(4, step); const h = new Uint8Array(await hmac('SHA-1', key, m.buffer)), o = h[19] & 15; return String(((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1e6).padStart(6, '0'); };
    const tick = async () => { const s = Date.now() / 1000, step = Math.floor(s / 30), left = 30 - s % 30; ring.style.setProperty('--p', left / 30); ring.firstChild.textContent = Math.ceil(left); if (step !== shown) { shown = step; const c = await code(step); out.textContent = c.slice(0, 3) + ' ' + c.slice(3); } }; tick(); setInterval(tick, 500);
    const check = async () => { const v = inp.value.replace(/\D/g, ''), now = Math.floor(Date.now() / 30000); log.textContent = ''; say(log, v === await code(now) || v === await code(now - 1) ? 'Correct. You are in.' : 'Wrong code. A stolen password alone does not get in.', v === await code(now) || v === await code(now - 1) ? 'ok' : 'no'); }; $('button', el).onclick = check; inp.onkeydown = e => { if (e.key === 'Enter') check(); };
  },
  find(el) {
    const P = [[16, 34, 1800], [29, 68, 3400], [41, 26, 5200], [52, 58, 2600], [63, 30, 7800], [72, 72, 4400], [84, 42, 9200], [47, 82, 1200], [23, 14, 6400]];
    el.innerHTML = head('Stays on a map') + `<div class="map"><svg viewBox="0 0 300 178" preserveAspectRatio="none" aria-hidden="true"><path d="M0 118Q70 92 128 128T300 96V178H0Z" fill="#1d4f6b"/><path d="M0 60Q110 88 170 40T300 48M88 0Q104 90 70 178M214 0Q196 84 246 178" fill="none" stroke="#ffffff26" stroke-width="3"/></svg>${P.map(([x, y, p]) => `<span style="left:${x}%;top:${y}%">${inr(p)}</span>`).join('')}</div><label><span></span><input type="range" min="1000" max="10000" step="200" value="5000" aria-label="Highest price for a night"></label>`;
    const r = $('input', el), t = $('label span', el), f = () => { let n = 0; el.querySelectorAll('.map span').forEach((s, i) => { const ok = P[i][2] <= +r.value; s.classList.toggle('off', !ok); n += ok; }); t.innerHTML = `<b>${n} stays</b> up to ${inr(+r.value)} a night`; }; r.oninput = f; f();
  },
  stream(el) {
    const W = 'Redis keeps the answers people ask for often. The next person gets them at once, and the model is not paid twice for the same work.'.split(' ');
    el.innerHTML = head('The same answer, sent two ways', 'Simulated reply, real timers') + `<div class="two"><div class="pane"><h4>All at once<em></em></h4><p class="wait"></p></div><div class="pane"><h4>Streamed<em></em></h4><p></p></div></div><div class="row" style="margin-top:12px"><button class="go">Ask both</button><span class="fine" style="margin:0">Same finish time. One of them you can read from the start.</span></div>`;
    const [A, B] = el.querySelectorAll('.pane'), go = $('button', el); go.onclick = async () => { go.disabled = true; const t0 = performance.now(), sec = () => ((performance.now() - t0) / 1000).toFixed(1) + ' s', pa = $('p', A), pb = $('p', B), ea = $('em', A), eb = $('em', B); pa.className = 'wait'; pa.textContent = 'Waiting…'; pb.textContent = ''; ea.textContent = eb.textContent = '';
      await wait(350); for (let i = 0; i < W.length; i++) { pb.textContent += (i ? ' ' : '') + W[i]; if (!i) eb.textContent = 'first word ' + sec(); await wait(105); } pa.className = ''; pa.textContent = W.join(' '); ea.textContent = 'first word ' + sec(); go.disabled = false; go.textContent = 'Ask again'; };
  },
  recall(el) {
    const C = [['Trip to Jaipur', 'Two days, one fort in the morning and the market after sunset'], ['Fix a slow query', 'The index was missing on userId, so MongoDB read every record'], ['Cover letter', 'Shorter first paragraph, one project, one result'], ['Redis or MongoDB?', 'Redis for things that expire, MongoDB for things you keep'], ['Learn WebSockets', 'One open line between browser and server, both can speak'], ['Dinner ideas', 'Paneer, peppers and rice in twenty minutes']];
    el.innerHTML = head('Search every old chat') + `<div class="row"><input type="text" placeholder="Try: redis, index, dinner" aria-label="Search chats"></div><ul class="hits" aria-live="polite" style="min-height:196px"></ul>`;
    const i = $('input', el), u = $('ul', el), f = () => { const q = i.value.trim().toLowerCase(), hi = s => { const k = q ? s.toLowerCase().indexOf(q) : -1; return k < 0 ? esc(s) : esc(s.slice(0, k)) + '<mark>' + esc(s.slice(k, k + q.length)) + '</mark>' + esc(s.slice(k + q.length)); }, R = C.filter(c => !q || c.join(' ').toLowerCase().includes(q)).slice(0, 3); u.innerHTML = R.length ? R.map(c => `<li><b>${hi(c[0])}</b><span>${hi(c[1])}</span></li>`).join('') : '<li><span>No chat with that word.</span></li>'; }; i.oninput = f; f();
  },
  tokens(el) {
    el.innerHTML = head('What each new question carries', 'Worked example') + `<label><span></span><input type="range" min="4" max="80" value="40" aria-label="Messages in the chat"></label><div class="bars"><span>Whole chat</span><i></i><b></b><span>With summary</span><i class="b"></i><b></b></div><p class="fine">Assumes 120 tokens a message, a 250-token summary and the last 6 messages sent as they are.</p>`;
    const r = $('input', el), t = $('label span', el), [a, b] = el.querySelectorAll('i'), [x, y] = el.querySelectorAll('.bars b'), f = () => { const n = +r.value, all = n * 120, sm = n <= 6 ? all : 250 + 720; t.innerHTML = `A chat of <b>${n} messages</b>`; a.style.width = all / 96 + '%'; b.style.width = Math.min(all, sm) / 96 + '%'; x.textContent = all.toLocaleString('en-IN'); y.textContent = Math.min(all, sm).toLocaleString('en-IN'); }; r.oninput = f; f();
  },
  ticks(el) {
    el.innerHTML = head('Two people, one open line') + `<div class="two"><div class="pane"><h4>Asha <span></span></h4><div class="chatbox"></div></div><div class="pane"><h4>Ravi <span class="on-off y">online</span></h4><div class="chatbox"></div></div></div><form class="row" style="margin-top:10px"><input type="text" maxlength="60" placeholder="Write as Asha" aria-label="Message"><button class="go">Send</button><button type="button" class="go alt">Ravi goes offline</button></form>`;
    const [a, b] = el.querySelectorAll('.chatbox'), st = $('.on-off', el), f = $('form', el), i = $('input', el), sw = f.querySelectorAll('button')[1], q = []; let on = true;
    const add = (box, t, me) => { const p = document.createElement('p'); p.textContent = t; if (me) { p.className = 'me'; const s = document.createElement('s'); s.textContent = '✓'; s.setAttribute('aria-label', 'sent'); p.append(s); } box.append(p); box.scrollTop = 1e4; return p; };
    const deliver = async (t, p) => { await wait(350); add(b, t); const s = $('s', p); s.textContent = '✓✓'; s.setAttribute('aria-label', 'delivered'); await wait(800); s.classList.add('rd'); s.setAttribute('aria-label', 'read'); };
    f.onsubmit = e => { e.preventDefault(); const t = i.value.trim() || ['Are you free at six?', 'The build is green', 'Call me when you can'][Math.random() * 3 | 0]; i.value = ''; const p = add(a, t, true); on ? deliver(t, p) : q.push([t, p]); };
    sw.onclick = async () => { on = !on; st.classList.toggle('y', on); st.textContent = on ? 'online' : 'offline'; sw.textContent = on ? 'Ravi goes offline' : 'Ravi comes back'; if (on) for (const m of q.splice(0)) await deliver(...m); }; add(a, 'Hi! One tick is sent, two is delivered, blue is read.');
  },
  rank(el) {
    const T = ['React', 'Backend', 'Design', 'Careers'], P = [['How we cut a page to one request', 'Backend', 14, 2], ['A form that never loses your text', 'React', 9, 5], ['Colour for people who fear colour', 'Design', 22, 9], ['First internship: what I would redo', 'Careers', 31, 20]];
    el.innerHTML = head('A feed that listens') + `<div class="pill" aria-label="I care about">${T.map((t, i) => `<button aria-pressed="false">${t}</button>`).join('')}</div><ul class="feed">${P.map(p => `<li><span><b>${p[0]}</b><small>${p[1]}, ${p[2]} likes, ${p[3]} h ago</small></span><em></em></li>`).join('')}</ul><p class="fine">Sample score: your interests + likes − age. Pick what you care about.</p>`;
    const L = [...el.querySelectorAll('li')], on = new Set(), f = () => { const s = P.map(p => (on.has(p[1]) ? 40 : 0) + p[2] - p[3]), o = s.map((_, i) => i).sort((a, b) => s[b] - s[a]); o.forEach((i, k) => { L[i].style.transform = `translateY(${k * 57}px)`; $('em', L[i]).textContent = s[i]; L[i].classList.toggle('up', on.has(P[i][1])); }); }; el.querySelectorAll('.pill button').forEach((b, i) => b.onclick = () => { on.has(T[i]) ? on.delete(T[i]) : on.add(T[i]); b.classList.toggle('on', on.has(T[i])); b.setAttribute('aria-pressed', on.has(T[i])); f(); }); f();
  },
  bell(el) {
    el.innerHTML = head('Alerts, without the noise') + `<div class="row"><button class="go">New message</button><button class="go alt">Profile view</button><button class="go alt">Spam 8 times</button></div><div class="bells" aria-live="polite"></div>`;
    const box = $('.bells', el), B = el.querySelectorAll('button'), put = (t, c) => { const d = document.createElement('div'); d.textContent = t; d.className = c || ''; box.prepend(d); while (box.children.length > 3) box.lastChild.remove(); }; let n = 0;
    B[0].onclick = () => put('Asha sent you a message'); B[1].onclick = () => put('Someone looked at your profile'); B[2].onclick = async () => { B[2].disabled = true; for (n = 1; n <= 3; n++) { put(`"Buy followers", number ${n}`); await wait(170); } put('Too many in a short time. The other 5 were stopped.', 'no'); B[2].disabled = false; }; put('You are online. Alerts come in here live.');
  },
};
