// What a route will cost, and what has been spent so far. No page code in here, so it can be tested on its own.
const STYLES = { simple: { n: "Simple", room: 6000, food: 3000 }, comfy: { n: "Comfortable", room: 11000, food: 4500 }, treat: { n: "A treat", room: 22000, food: 9000 } };
const CATS = { food: "Food", stay: "Stays", move: "Transport", see: "Tickets", shop: "Shopping", other: "Other" };
const PAID = { cash: "Cash", card: "Card", ic: "Transit card" };
const PER_HOUR = 3000, CAR_DAY = 20000;      // yen: train fare per person per hour of travel, and a small car with fuel. Rounded from the fares we saw.

// o: people, room and food (yen per person), fun (tickets and local transport, per person per day), car (days), flight (yen per person), buffer (%)
function cost(p, o) {
  const days = p.nights + 1, n = o.people, lines = [
    ["stay", "Rooms", o.room * n * p.nights], ["food", "Food", o.food * n * days], ["move", "Between places", Math.round(PER_HOUR * p.hours * n / 1000) * 1000],
    ["see", "Tickets and local transport", o.fun * n * days], ["car", "Car", o.car * CAR_DAY] ];
  const ground = lines.reduce((s, l) => s + l[2], 0); lines.push(["spare", `Spare, ${o.buffer}%`, Math.round(ground * o.buffer / 100000) * 1000]);
  if (o.flight) lines.push(["fly", "Flights", o.flight * n]);
  const total = lines.reduce((s, l) => s + l[2], 0);
  return { lines: lines.filter(l => l[2]), total, each: total / n, daily: (o.food + o.fun) * n };
}

const WORDS = [["shop", /shop|uniqlo|shoe|souvenir|gift|clothes|\bbag\b|notebook/], ["stay", /hotel|\binn\b|ryokan|hostel|room|lodging|airbnb/], ["move", /train|bus\b|taxi|shinkansen|suica|icoca|pasmo|transit|coach|park(?:ing)?\b|petrol|fuel|toll|metro|subway|ferry|locker|flight|car\b/],
  ["see", /ticket|temple|shrine|museum|garden|castle|entry|entries|teamlab|ropeway|onsen|gorge|admission/], ["food", /breakfast|lunch|dinner|snack|coffee|tea\b|matcha|grocer|soba|ramen|gyoza|mochi|7-?eleven|seven eleven|lawson|family ?mart|konbini|water|beer|sake|food|cafe|bakery|cake|curry|sushi|udon|restaurant|meal|ice cream/]];
const num = s => { const k = /k$/i.test(s); return parseFloat(s.replace(/[,\s]|k$/gi, "")) * (k ? 1000 : 1); };
// Read one line the way people type it: "lunch 2,500", "700+700+8000 shopping", "bus 1000 x3", "changed $300 at 145".
function readLine(text, home = "$") {
  const t = String(text).trim(), low = t.toLowerCase(), N = "\\d[\\d,]*(?:\\.\\d+)?k?";
  const swap = low.match(new RegExp(`(?:chang|exchang|convert)\\w*\\s+(?:another\\s+)?(?:[$\\u20b9\\u20ac\\u00a3]|usd|inr|eur|gbp)?\\s*(${N})\\s*(?:usd|inr|eur|gbp|dollars?|rupees?|euros?|pounds?)?\\s*(?:at|@)\\s*(${N})`));
  if (swap) { const a = num(swap[1]), r = num(swap[2]), sign = (t.match(/[$\u20b9\u20ac\u00a3]/) || [home])[0]; return { kind: "in", what: `Changed ${sign}${a.toLocaleString("en-US")} at ${r}`, yen: Math.round(a * r), cat: "other", paid: "cash" }; }
  const clean = low.replace(/\b7-?eleven\b/g, m => " ".repeat(m.length)).replace(/\b(?:for|day)\s+\d{1,2}\b(?!\s*(?:[+x\u00d7]|k\b))/g, (m, i, s) => /\d/.test(s.slice(i + m.length)) ? " ".repeat(m.length) : m);
  let yen = 0, used = "";
  const sum = clean.match(new RegExp(`${N}(?:\\s*\\+\\s*${N})+`)), times = clean.match(new RegExp(`(${N})\\s*[x\\u00d7]\\s*(\\d{1,2})\\b`));
  if (sum) { used = sum[0]; yen = used.split("+").reduce((s, x) => s + num(x.trim()), 0); }
  else if (times) { used = times[0]; yen = num(times[1]) * +times[2]; }
  else { const all = clean.match(new RegExp(N, "g")) || []; used = all.sort((a, b) => num(b) - num(a))[0] || ""; yen = used ? num(used) : 0; }
  if (!(yen > 0) || yen > 1e8) return null;
  const paid = /\b(?:credit )?card\b/.test(low) && !/(?:transit|ic) card/.test(low) ? "card" : /\b(?:on|by|with) (?:suica|icoca|pasmo|ic|transit card)\b/.test(low) ? "ic" : "cash";
  const at = clean.indexOf(used), what = (t.slice(0, at) + " " + t.slice(at + used.length)).replace(/[\u00a5]|\b(?:yen|jpy|spent)\b/gi, " ").replace(/\b(?:on|by|with|in) (?:the )?(?:credit )?(?:card|cash|suica|icoca|pasmo)\b/gi, " ").replace(/\s(?:card|cash)\s*$/i, " ").replace(/\s+/g, " ").replace(/^[\s,:;-]+|[\s,:;-]+$/g, "");
  const cat = (WORDS.find(([, r]) => r.test(low)) || ["other"])[0];
  return { kind: "out", what: what ? what[0].toUpperCase() + what.slice(1) : CATS[cat], yen: Math.round(yen), cat, paid };
}

// Totals from a log. A transit card is counted when you load it, so a ride paid with one is listed but not added again.
function sums(log) {
  const r = { spent: 0, changed: 0, cash: 0, cats: {}, days: {} };
  for (const e of [...log].sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.id - b.id)) {
    const d = r.days[e.day] ||= { spent: 0, items: [], cash: 0 };
    if (e.kind === "in") { r.changed += e.yen; r.cash += e.yen; } else if (e.paid !== "ic") { r.spent += e.yen; d.spent += e.yen; r.cats[e.cat] = (r.cats[e.cat] || 0) + e.yen; if (e.paid === "cash") r.cash -= e.yen; }
    d.items.push(e); d.cash = r.cash;
  }
  return r;
}
const cell = v => { const s = String(v), t = /^[=+\-@\t]/.test(s) ? "'" + s : s; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
const toCSV = log => ["date,type,what,category,paid with,yen", ...log.map(e => [e.day, e.kind, e.what, e.cat, e.paid, e.yen].map(cell).join(","))].join("\r\n");
function fromCSV(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; } else if (c === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; } else cur += c; }
  if (cur || row.length) rows.push([...row, cur]);
  return rows.slice(1).filter(r => /^\d{4}-\d\d-\d\d$/.test(r[0]) && +r[5] > 0).slice(0, 2000).map((r, i) => ({ id: i + 1, day: r[0], kind: r[1] === "in" ? "in" : "out", what: r[2].replace(/^'/, "").slice(0, 80), cat: CATS[r[3]] ? r[3] : "other", paid: PAID[r[4]] ? r[4] : "cash", yen: Math.round(+r[5]) }));
}
// Our first three days, typed the way we logged them.
const SAMPLE = [["2026-11-06", ["Changed $200 at 145", "Transit cards and the evening 13180"]], ["2026-11-07", ["Changed $300 at 145", "Lunch, groceries, a notebook 5050"]],
  ["2026-11-08", ["Breakfast 1300", "Lunch 2500", "Kurobe tickets 800", "Parking 310", "Groceries 6000", "Dinner 11400"]]];
const sample = () => SAMPLE.flatMap(([day, L]) => L.map(l => ({ day, ...readLine(l) }))).map((e, i) => ({ id: i + 1, ...e }));
if (typeof module !== "undefined") module.exports = { STYLES, CATS, PAID, cost, readLine, sums, toCSV, fromCSV, sample };
