// Who is on the portfolio right now. Nothing personal is stored: a random id per browser tab,
// the section being read, and the country Vercel already knows from the IP. Entries vanish after 40 s.
// POST /presence  { id, s }        -> heartbeat, returns the other people here now
// POST /presence  { id, s, q, p }  -> same, plus the last few seconds of the mouse path, so other visitors
//                                     see it as a little spaceship: p = [[section index, x 0..1, y 0..1], ...]
// POST /presence  { id, leave: 1 } -> the tab closed
const SET = "presence:live", INFO = "presence:info", TTL = 40000;
// a short mouse path: at most 40 points, each [section index, x, y] with x and y between 0 and 1
function cleanPath(p) {
  if (!Array.isArray(p)) return null;
  const out = [];
  for (const pt of p.slice(0, 40)) {
    if (!Array.isArray(pt) || pt.length !== 3) return null;
    const [i, x, y] = pt.map(Number);
    if (!Number.isInteger(i) || i < 0 || i > 30 || !(x >= 0 && x <= 1) || !(y >= 0 && y <= 1)) return null;
    out.push([i, Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
  }
  return out.length ? out : null;
}
const BOT = /bot|crawl|spider|slurp|headless|preview|lighthouse|vercel|screenshot|prerender/i;

async function pipeline(cmds) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("not configured");
  const r = await fetch(url.replace(/\/$/, "") + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return (await r.json()).map(x => x.result);
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch (e) { return {}; }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method not allowed" }); }
  const origin = req.headers.origin || "", host = req.headers["x-forwarded-host"] || req.headers.host || "";
  try { if (!origin || new URL(origin).host !== host) return res.status(403).json({ error: "forbidden" }); }
  catch (e) { return res.status(403).json({ error: "forbidden" }); }
  if (BOT.test(req.headers["user-agent"] || "")) return res.status(204).end();
  const b = readBody(req), id = String(b.id || "");
  if (!/^[a-z0-9]{8,24}$/.test(id)) return res.status(400).json({ error: "bad id" });
  try {
    if (b.leave) { await pipeline([["ZREM", SET, id], ["HDEL", INFO, id]]); return res.status(200).json({ ok: true }); }
    const s = /^[a-z0-9]{1,20}$/.test(String(b.s || "")) ? String(b.s) : "hero";
    const c = /^[A-Z]{2}$/.test(String(req.headers["x-vercel-ip-country"] || "")) ? req.headers["x-vercel-ip-country"] : "";
    const path = cleanPath(b.p), q = Number.isInteger(b.q) && b.q >= 0 && b.q < 1e9 ? b.q : 0;
    const now = Date.now();
    const [, , , live, info] = await pipeline([
      ["ZADD", SET, now, id],
      ["HSET", INFO, id, JSON.stringify(path ? { s, c, q, p: path } : { s, c })],
      ["ZREMRANGEBYSCORE", SET, "-inf", now - TTL],
      ["ZRANGE", SET, 0, -1],
      ["HGETALL", INFO],
    ]);
    const alive = new Set(live || []), others = [], stale = [];
    for (let i = 0; i < (info || []).length; i += 2) {
      const who = info[i];
      if (!alive.has(who)) { stale.push(who); continue; }
      if (who === id) continue;
      try { const v = JSON.parse(info[i + 1]); const o = { k: who.slice(0, 6), s: v.s, c: v.c }; if (v.p) { o.p = v.p; o.q = v.q; } others.push(o); } catch (e) {}
    }
    if (stale.length) await pipeline([["HDEL", INFO, ...stale]]).catch(() => {});
    return res.status(200).json({ here: others.length + 1, others: others.slice(0, 40) });
  } catch (e) {
    return res.status(503).json({ here: null });
  }
};
