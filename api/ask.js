// Optional. Lets the "describe the trip" box work on your own site. Without ANTHROPIC_API_KEY the box stays hidden.
const { askPrompt } = require("../src/prompt.js"), { BASES } = require("../src/data.js");
const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5", PER_HOUR = 12, seen = new Map();

module.exports = async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (req.method === "GET") return res.status(200).json({ on: !!key });
  if (req.method !== "POST") return res.status(405).json({ error: "POST a note" });
  if (!key) return res.status(503).json({ error: "No API key set" });
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 800) : "";
  if (!note) return res.status(400).json({ error: "Empty note" });

  // Per visitor, per server instance: slows a loop down, doesn't stop a determined one. Set a spend limit on the key too.
  const who = String(req.headers["x-forwarded-for"] || "").split(",")[0], now = Date.now(), hits = (seen.get(who) || []).filter(t => now - t < 36e5);
  if (hits.length >= PER_HOUR) return res.status(429).json({ error: "Too many requests" });
  seen.set(who, [...hits, now]); if (seen.size > 5000) seen.clear();

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, messages: [{ role: "user", content: askPrompt(note, BASES) }] }) });
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: "Claude didn't answer" });
    const text = (await r.json()).content.filter(c => c.type === "text").map(c => c.text).join("");
    return res.status(200).json(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));   // the page clamps every value before using it
  } catch { return res.status(502).json({ error: "Couldn't read the answer" }); }
};
