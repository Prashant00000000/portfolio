// The star chart of scene 3. Every skill on the page is a star and every category a constellation, whose figure shows what the category is about.
// Nothing is made up here: names, categories, the projects that use a skill and the sentence about it all come from the page's own data.

/* figures: at = places for the skills in the order of the page (right, up, side of the name, how much farther away the name stands), aid = small stars without a name, by = lines, cap = place of the title */
const FIGURES = {
  // curly braces
  languages: { at: [[-.34, .84, 'L'], [-.34, -.84, 'L'], [.34, .84, 'R'], [.34, -.84, 'R']], aid: [[-.56, .66], [-.56, .20], [-.78, 0], [-.56, -.20], [-.56, -.66], [.56, .66], [.56, .20], [.78, 0], [.56, -.20], [.56, -.66]], by: [[0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 1], [2, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 3]], cap: [0, 0] },
  // a screen on its stand
  frontend: { at: [[0, .30, 'B'], [-.84, .78, 'T'], [.84, .78, 'T'], [.84, -.30, 'B'], [-.84, -.30, 'B'], [-.40, -.82, 'L'], [.40, -.82, 'R']], aid: [[0, -.30], [0, -.74]], by: [[1, 2], [2, 3], [3, 7], [7, 4], [4, 1], [7, 8], [8, 5], [8, 6]] },
  // a hexagon with a hub: a block that everything else is plugged into
  backend: { at: [[0, 0, 'B', .35], [0, .90, 'R'], [.76, .45, 'R'], [.76, -.45, 'R'], [0, -.90, 'R'], [-.76, -.45, 'L'], [-.76, .45, 'L']], aid: [], by: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [0, 1], [0, 3], [0, 5]] },
  // a drum
  databases: { at: [[-.60, .56, 'L'], [.60, .56, 'R'], [.60, -.56, 'R'], [-.60, -.56, 'L']], aid: [[0, .82], [0, .32], [0, -.84], [-.60, 0], [0, -.26], [.60, 0]], by: [[0, 4], [4, 1], [1, 5], [5, 0], [0, 7], [7, 3], [1, 9], [9, 2], [3, 6], [6, 2], [7, 8], [8, 9]] },
  // a shield with a keyhole
  security: { at: [[-.62, .60, 'L'], [.62, .60, 'R'], [.52, -.18, 'R'], [0, -.90, 'R'], [-.52, -.18, 'L']], aid: [[0, .84], [0, .22], [0, -.16]], by: [[0, 5], [5, 1], [1, 2], [2, 3], [3, 4], [4, 0], [6, 7]] },
  // the endless loop of building and running
  'testing & devops': { at: [[-.52, .54, 'T'], [-.52, -.54, 'B'], [0, 0, 'B', .55], [.52, .54, 'T'], [.98, 0, 'R'], [.52, -.54, 'B'], [-.98, 0, 'L']], aid: [[.86, .36], [.86, -.36], [-.86, .36], [-.86, -.36]], by: [[2, 3], [3, 7], [7, 4], [4, 8], [8, 5], [5, 2], [2, 0], [0, 9], [9, 6], [6, 10], [10, 1], [1, 2]] },
  // a tree of nodes
  'core cs': { at: [[0, .86, 'R'], [-.46, .22, 'L'], [.46, .22, 'R'], [-.82, -.50, 'B'], [-.10, -.50, 'B'], [.76, -.50, 'B']], aid: [], by: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]] },
  // two branches that split and meet again
  'developer tools': { at: [[-.46, .84, 'L'], [-.46, 0, 'L'], [-.46, -.84, 'L'], [.44, .40, 'R'], [.44, -.40, 'R']], aid: [], by: [[0, 1], [1, 2], [2, 4], [4, 3], [3, 0]] }
};
// how a skill is written in the texts about the projects, where that differs from its name
const WORDS = { 'javascript (es6+)': /node\.js|javascript/i, 'node.js': /node\.js(?! test)/i, 'rest apis': /\bREST\b/, websocket: /websocket/i, webhooks: /webhook/i, 'oauth 2.0': /oauth/i, '2fa (totp)': /2fa|totp/i, 'passkeys (webauthn)': /passkey|webauthn/i, rbac: /role-based access/i, 'rate limiting': /rate limit/i, 'node.js test runner': /test runner/i, 'github actions (ci)': /github actions/i, 'google lighthouse': /lighthouse/i, github: /a^/, git: /a^/, sql: /a^/, java: /a^/ };
// the parts of a project, as they are written in a sentence
const AREA = { frontend: 'the frontend', backend: 'the backend', database: 'the database', data: 'the data layer', payments: 'payments', security: 'security', 'testing & ci': 'testing and CI', deploy: 'deployment' };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), plain = s => s.replace(/\s*\(.*\)\s*$/, '');

/* which projects use a skill, and the one sentence on the page that says most about it */
export function facts(skill, D) {
  const key = skill.toLowerCase(), base = plain(skill), re = WORDS[key] || new RegExp('(^|[^a-z0-9])' + esc(base.replace(/\.js$/i, '')) + '([^a-z0-9]|$)', 'i'), used = []; let say = '', from = '';
  for (const [k, p] of Object.entries(D.PROJECTS || {})) {
    const row = (p.stack || []).find(r => r[1].some(x => re.test(x))), feat = (p.feats || []).find(f => re.test(f[0] + ' ' + f[1])), flow = (p.flow || []).find(f => re.test(f[1])), stat = (p.stats || []).find(f => re.test(f[1])), other = [...(p.meta || []), ...(p.integ || []), ...(p.arch || []).map(a => a.join(' ')), p.built || ''].some(x => re.test(x));
    if (key === 'github' && D.CONFIG && D.CONFIG.links && D.CONFIG.links[k + 'Repo']) { used.push(p.name); if (!say) { say = 'The code of ' + p.name + ' is on GitHub.'; from = ''; } continue; }
    if (!(row || feat || flow || stat || other)) continue; used.push(p.name);
    if (!say) { if (feat) { say = feat[1]; from = p.name; } else if (stat) { say = stat[1] + ': ' + stat[0].replace(/→/g, 'to'); from = p.name; } else if (flow) { say = flow[1]; from = p.name; } else if (row) { const o = row[1].filter(x => !re.test(x)).map(plain), a = AREA[row[0].toLowerCase()]; say = a ? 'used for ' + a + (o.length ? ' with ' + (o.length > 1 ? o.slice(0, -1).join(', ') + ' and ' : '') + o[o.length - 1] : '') + '.' : row[0] + ': ' + row[1].join(', '); from = p.name; } }
  }
  if (used.length < 2) say = say.charAt(0).toUpperCase() + say.slice(1); const more = /\((.*)\)\s*$/.exec(skill);
  return { name: base, more: more ? more[1] : '', used, say, from };
}

// long names go on two lines, split where the longer half is shortest
const lines = s => { if (s.length <= 12 || !s.includes(' ')) return [s]; const w = s.split(' '); let best = [s], len = 99; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(a.length, b.length); if (m <= len) { len = m; best = [a, b]; } } return best; };

/* the chart: one entry for every category */
export function chart(D) {
  return (D.SKILLS || []).map(c => {
    const n = c.i.length, F = FIGURES[c.t.toLowerCase()] || ring(n), at = F.at.slice(0, n); for (let i = at.length; i < n; i++) { const a = 2.4 + i * 2.4; at.push([Math.cos(a) * 1.05, Math.sin(a) * .98, Math.cos(a) < 0 ? 'L' : 'R']); }      // more skills than the figure has places: they stand round it
    const spare = F.at.slice(n), aid = [...spare.map(p => [p[0], p[1]]), ...F.aid], k = i => i < F.at.length ? (i < n ? i : n + i - n) : at.length + spare.length + i - F.at.length;
    const stars = c.i.map((s, i) => ({ ...facts(s, D), lines: lines(plain(s).toUpperCase()), x: at[i][0], y: at[i][1], side: at[i][2], off: at[i][3] || 0, cat: c.t }));
    return { name: c.t, stars, aid, by: F.by.map(([a, b]) => [k(a), k(b)]), cap: F.cap || null };
  });
}
const ring = n => ({ at: Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 - i / n * Math.PI * 2; return [Math.cos(a) * .8, Math.sin(a) * .8, Math.cos(a) < -.01 ? 'L' : 'R']; }), aid: [], by: Array.from({ length: n }, (_, i) => [i, (i + 1) % n]) });
