// Visit counter for the portfolio, stored in Upstash Redis (free, added from Vercel Storage).
// POST /visits  -> counts one visit (only from this site) and returns the new total
// GET  /visits  -> returns the total without counting
const KEY = "portfolio:visits";

async function redis(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("not configured");
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return (await r.json()).result;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "POST") {
      const origin = req.headers.origin || "";
      const host = req.headers["x-forwarded-host"] || req.headers.host || "";
      if (!origin || new URL(origin).host !== host) return res.status(403).json({ error: "forbidden" });
      // robots and automated browsers (link previews, deployment screenshots) are not visitors
      if (/bot|crawl|spider|slurp|headless|preview|lighthouse|vercel|screenshot|prerender/i.test(req.headers["user-agent"] || "")) return res.status(204).end();
      return res.status(200).json({ total: Number(await redis(["INCR", KEY])) });
    }
    if (req.method === "GET") return res.status(200).json({ total: Number((await redis(["GET", KEY])) || 0) });
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  } catch (e) {
    return res.status(503).json({ total: null });
  }
};
