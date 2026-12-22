// Pure functions. No page code, no model calls: every date and time shown comes from here.
const REPEAT = 0.45;                         // what a night is worth once a place has shown you what it has
const MOVE = 2.2;                            // changing hotels costs about as much of a day as this many hours of travel
const odds = (p, n) => 1 - Math.pow(1 - p, n);

function colour(b, day) {                     // 0 green or bare, 1 at its best
  if (!b.win) return 0.4;                     // no forecast listed for it
  const [a, z] = b.win;
  if (day >= a && day <= z) return 1;
  if (b.early != null && day >= b.early && day < a) return 0.5;
  const miss = day < a ? a - day : day - z;
  return miss <= 4 ? 0.6 - miss * 0.12 : 0;
}
function quiet(b, day) {
  let q = b.quiet;
  if (b.id === "kyoto" && day >= b.win[0]) q -= 3;                 // the busiest fortnight of the year
  const wd = new Date(SEASON0_ + day * 864e5).getUTCDay();
  if (b.busy && (wd === 5 || wd === 6)) q -= 1;
  return Math.max(0, q) / 10;
}
let SEASON0_ = 0;

function night(b, day, k, w) {                // value of the k-th night at b
  let pull = b.pull / 10;
  if (b.sky) pull *= 0.4 + 0.6 * (odds(0.539, k + 1) - odds(0.539, k)) / 0.539;
  return (k < b.depth ? 1 - k * 0.05 : REPEAT) * (w.sights * pull + w.colour * colour(b, day) + w.quiet * quiet(b, day));
}

// Best order of bases and nights for one start date. First and last night are kept near the airport.
function plan(D, start, nights, w, must = [], avoid = []) {
  SEASON0_ = D.SEASON0;
  const B = D.BASES, n = B.length, N = nights - 2, pace = w.pace * 0.17;
  const mustMask = must.reduce((m, id) => m | 1 << B.findIndex(b => b.id === id), 0);
  const bar = new Set(avoid);
  const gain = B.map(b => Array.from({ length: N }, (_, d) => { const r = [0]; for (let k = 0; k < 4 && d + k < N; k++) r.push(r[k] + night(b, start + 1 + d + k, k, w)); return r; }));
  const hrs = B.map(b => D.HOURS[b.id]), memo = new Map();
  const pop = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  function go(d, mask, last) {
    if (d === N) return (mask & mustMask) === mustMask ? { v: -pace * hrs[last][n], next: null } : { v: -1e9 };
    const key = (d * 512 + mask) * 10 + last, hit = memo.get(key); if (hit) return hit;
    let best = { v: -1e9 };
    if (pop(mask) < 6) for (let b = 0; b < n; b++) {
      if (mask >> b & 1 || bar.has(B[b].id)) continue;
      const h = last < 0 ? hrs[b][n] : hrs[last][b];
      for (let k = 1; k <= 4 && d + k <= N; k++) {
        const r = go(d + k, mask | 1 << b, b), v = gain[b][d][k] - pace * (h + MOVE) + r.v;
        if (v > best.v) best = { v, next: { b, k, h }, tail: r };
      }
    }
    memo.set(key, best); return best;
  }
  const root = go(0, 0, -1), stops = []; let r = root, d = start + 1;
  while (r && r.next) { const { b, k, h } = r.next; stops.push({ base: B[b], from: d, nights: k, hours: h }); d += k; r = r.tail; }
  if (!stops.length) return null;
  const home = D.HOURS[stops[stops.length - 1].base.id][n];
  const all = stops.flatMap(s => Array.from({ length: s.nights }, (_, i) => colour(s.base, s.from + i)));
  return { start, nights, score: root.v, stops, home, hours: stops.reduce((s, x) => s + x.hours, 0) + home, inColour: all.filter(c => c === 1).length };
}

const travel = (a, b) => a[0] === b[0] ? Math.abs(a[1] - b[1]) : a[1] + b[1];

// Best order and subset of a day's stops, given when you leave and what the sky is doing.
function replan(day, late = 0, hidden = false, slack = 8) {
  const items = day.items.map((it, i) => ({ ...it, i, val: hidden && it.view != null ? it.view : it.val, hid: hidden && it.view != null }));
  const t0 = day.leave + late + day.lead, need = items.filter(x => x.must).map(x => x.i);
  let best = null;
  (function walk(t, pos, used, list, v) {
    if (need.every(i => used >> i & 1) && (!best || v > best.v)) best = { v, list };
    if (list.some(s => s.it.drop)) return;
    for (const it of items) {
      if (used >> it.i & 1) continue;
      if (it.seq != null && list.some(x => x.it.seq > it.seq)) continue;
      const mv = travel(pos, it.at), arr = t + mv + (list.length ? slack : 0), s = Math.max(arr, it.open || 0);
      if (s > it.last || s + it.dur > day.end) continue;
      const val = it.am != null && !it.hid && s > it.amBy ? it.am : it.val;
      walk(s + it.dur, it.at, used | 1 << it.i, [...list, { it, s, e: s + it.dur, mv }], v + val - mv * 0.02 - (s - arr) * 0.004);
    }
  })(t0, ["hub", 0], 0, [], 0);
  if (!best) return { ok: false, fallback: day.fallback || "The fixed booking can't be reached from here. Move it or start again from there.", list: [], cut: items };
  const kept = new Set(best.list.map(s => s.it.i));
  return { ok: true, list: best.list, cut: items.filter(x => !kept.has(x.i)) };
}

// Earliest way to the lake: only trains that actually stop at Mishima, with time to cross to the coach.
function toLake(T, C, notBefore, change = 15) {
  return T.filter(t => t.mishima && t.dep >= notBefore).map(t => ({ t, c: C.find(c => c.dep >= t.mishima + change) })).filter(x => x.c).sort((a, b) => a.c.arr - b.c.arr || b.t.dep - a.t.dep)[0];
}
// Fill the half-days of a route so the whole trip lands near the wanted share of quiet ones.
function balance(STOPS, stops, share) {
  let f = 0, q = 0;
  return stops.map(s => {
    const pool = { f: [...STOPS[s.base.id].f], q: [...STOPS[s.base.id].q] }, picks = []; let room = Math.max(1, s.nights * 2 - 1);
    while (room > 0) {
      const want = q < share * (f + q + 1) - 1e-9 ? "q" : "f", other = want === "q" ? "f" : "q";
      let k = null, i = -1; for (const t of [want, other]) { if (t === other && share % 1 === 0) break; i = pool[t].findIndex(x => x[1] <= room); if (i >= 0) { k = t; break; } }
      if (!k) break; const [n, len] = pool[k].splice(i, 1)[0]; picks.push({ n, len, k }); room -= len; k === "f" ? f += len : q += len;
    }
    return { base: s.base, nights: s.nights, picks, free: room };
  });
}
const tally = L => { let b = 0; return L.map(x => { const v = x.usd ? x.usd * x.rate : -x.out; b += v; return { ...x, v, b }; }); };
// Change x dollars at the airport and the rest in Kyoto: how far does the cash get through the mountains?
function early(M, x, air = 145) { let c = x * air; for (const [d, s] of M) { c -= s; if (c < 0) return { dry: d, short: -c }; } return { left: c }; }
// Sunrise and sunset in minutes after midnight, Japan time. Good to a few minutes on flat ground.
function sun(ms, lat, lon) {
  const d = new Date(ms), n = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, rad = Math.PI / 180;
  const B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365) * rad;
  const h = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec))) / rad, noon = 720 + 4 * (135 - lon) - eot;
  return [Math.round(noon - 4 * h), Math.round(noon + 4 * h)];
}

// Turn a route and its chosen stops into one timed card per day.
// Arriving uses the morning. Full-day stops get a day each. A stop that no longer fits is listed as cut, not squeezed in.
function schedule(D, p, legs, HINT, PACK) {
  const cards = [], at = (d, b) => sun(D.SEASON0 + d * D.DAY, b.lat, b.lon), hint = x => HINT[x.n] || { at: "pm", note: "" };
  const wknd = d => [0, 6].includes(new Date(D.SEASON0 + d * D.DAY).getUTCDay());
  const row = (t, n, note = "", x = {}) => ({ t, n, note, ...x });
  cards.push({ day: p.start, at: "Narita", title: "Land at Narita", rows: [row(null, "Clear the airport", "Allow an hour for immigration and bags."), row(null, "Transit cards, and some cash", "Change what the first stops need. City rates are better."), row(null, "Sleep near the airport", "Tomorrow starts early.")], take: ["Passports", "Cash to change"], cut: [] });
  let from = "Narita";
  legs.forEach((leg, li) => {
    const s = p.stops[li], b = s.base, days = Array.from({ length: s.nights }, (_, i) => ({ day: s.from + i, rows: [], took: [], full: i > 0 }));
    const rider = x => { const o = hint(x).on; return o && leg.picks.some(y => y.n === o) ? o : null; };
    const main = leg.picks.filter(x => !rider(x)), late = [], cut = [];
    const leave = s.hours > 4 ? 480 : 540, arrive = Math.round((leave + s.hours * 60) / 15) * 15, free = arrive + 45;
    const slot = (d, x, t) => { const h = hint(x), len = h.dur || (x.len > 1 ? 390 : 120); d.rows.push(row(t, x.n, h.note, { k: x.k, key: h.key, end: t + len })); d.took.push(x); if (h.take) (d.take ||= []).push(h.take); };
    // Can it go on the day we arrive?
    const onArrival = x => { const h = hint(x); if (x.len > 1) return null; if (h.at === "eve") return Math.max(1050, free); const t = h.start ? Math.max(free, h.start) : Math.max(free, h.at === "pm" ? 810 : 0); return t <= (h.latest || Math.min(930, at(s.from, b)[1] - 75)) ? t : null; };
    const paired = x => x.len === 1 && leg.picks.some(y => rider(y) === x.n), full = days.slice(1), big = main.filter(x => x.len > 1 || paired(x) && full.length), small = main.filter(x => !big.includes(x));
    // Keep the arrival day light: the stop that suits an afternoon best goes first.
    const pref = [...small].sort((a, c) => ["pm", "eve", "am"].indexOf(hint(a).at) - ["pm", "eve", "am"].indexOf(hint(c).at));
    const spare = full.length * 2 - big.length * 2, first = small.length > spare || !full.length ? pref.find(x => onArrival(x) != null) : pref.find(x => hint(x).at !== "am" && onArrival(x) != null);
    if (first) slot(days[0], first, onArrival(first));
    const rest = small.filter(x => x !== first);
    // Quiet full days on weekends, famous ones on weekdays, where there is a choice.
    const order = [...full].sort((a, c) => wknd(c.day) - wknd(a.day)), bigs = [...big].sort((a, c) => (c.k === "q") - (a.k === "q"));
    bigs.forEach(x => { const d = order.shift(); d ? slot(d, x, hint(x).start || 540) : cut.push(x); });
    order.sort((a, c) => a.day - c.day);
    for (const d of order) {
      const take = w => { const i = rest.findIndex(x => w.includes(hint(x).at)); return i < 0 ? null : rest.splice(i, 1)[0]; };
      const a = take(["am"]) || take(["pm"]), c = take(["pm"]) || take(["eve"]) || take(["am"]);
      if (a) slot(d, a, hint(a).start || 540);
      if (c) { const t = hint(c).at === "eve" ? 1050 : hint(c).start || 840; slot(d, c, Math.max(t, a ? d.rows[0].end + 60 : 0)); }
    }
    for (const d of days) { while (rest.length && d.full && !d.took.some(x => x.len > 1) && d.took.length < 2) { const t = Math.max(1050, ...d.rows.map(r => r.end + 30)); if (t > 1200) break; slot(d, rest.shift(), t); } }
    cut.push(...rest);
    leg.picks.filter(rider).forEach(x => { const d = days.find(d => d.took.some(y => y.n === rider(x))); if (d) { const r = d.rows.find(r => r.n === rider(x)); d.rows.push(row(hint(x).at === "am" ? r.t + 90 : 840, x.n, hint(x).note, { k: x.k, end: hint(x).at === "am" ? r.t + 180 : 960 })); } else cut.push(x); });
    days.forEach((d, i) => {
      const [up, down] = at(d.day, b), r = [];
      if (!i) r.push(row(leave, `Leave ${from}`, `About ${s.hours} hours, door to door. Check the timetable for the day.`), row(arrive, `Reach ${b.short}`, "Leave the bags."));
      r.push(...d.rows);
      if (!d.took.length) r.push(row(null, i ? "Nothing planned" : "Rest of the day free", i ? "On purpose. Use it for weather, or for somewhere you liked." : "Walk, eat, find the shop you'll need tomorrow."));
      if (i && d.took.length === 1 && d.took[0].len === 1 && d.rows.length === 1 && d.rows[0].end < 780) r.push(row(840, "Afternoon free"));
      const busy = t => r.some(x => x.t != null && x.t < t + 45 && (x.end || x.t + 15) > t);
      if (!r.some(x => x.t >= 1020 && x.k)) r.push(row(Math.max(1110, ...r.map(x => (x.end || x.t || 0) + 30)), "Dinner", b.quiet >= 7 ? "Small-town kitchens close early. Be seated by seven." : ""));
      if (!busy(735) && !(!i && arrive > 735)) r.push(row(735, "Lunch"));
      r.sort((x, y) => (x.t ?? 1e4) - (y.t ?? 1e4));
      const seen = r.filter(x => x.k).map(x => x.n.split(",")[0]);
      cards.push({ day: d.day, at: b.short, base: b.id, title: seen.length ? seen.join(", then ") : i ? `A free day in ${b.short}` : `${from} to ${b.short}`, rows: r, light: [up, down], colour: colour(b, d.day), take: [...new Set([...PACK[b.id] || [], ...d.take || []])], cut: i === days.length - 1 ? cut.map(x => x.n) : [] });
    });
    from = b.short;
  });
  const back = Math.round(p.home * 60 / 15) * 15, out = back > 240 ? 480 : 600;
  cards.push({ day: p.start + p.nights - 1, at: "Narita", title: `${from} to Narita`, rows: [row(out, `Leave ${from}`, `About ${p.home} hours. Sleep by the airport, so a late train can't cost you the flight.`), row(out + back, "Narita", "Repack. Empty the transit cards."), row(1110, "Dinner")], take: ["Tax slips with the goods", "Passports"], cut: [] });
  cards.push({ day: p.start + p.nights, at: "Home", title: "Fly home", rows: [row(null, "Tax refund before you drop the bags", "Since November 2026 it is paid at the airport, on the way out."), row(null, "Fly")], take: ["Passports", "Tax slips"], cut: [] });
  return cards;
}

// The same cards as a calendar file. Times are Japan time, written as UTC.
function calendar(cards, D, stamp = "20260101T000000Z") {
  const esc = s => String(s).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"), z = (d, m) => new Date(D.SEASON0 + d * D.DAY + (m - 540) * 6e4).toISOString().replace(/[-:]|\.\d+/g, ""), ymd = d => new Date(D.SEASON0 + d * D.DAY).toISOString().slice(0, 10).replace(/-/g, "");
  const fold = l => { const out = []; let cur = "", n = 0; for (const ch of l) { const k = new TextEncoder().encode(ch).length; if (n + k > 73) { out.push(cur); cur = " "; n = 1; } cur += ch; n += k; } return [...out, cur].join("\r\n"); };
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//japan-autumn-planner//EN", "CALSCALE:GREGORIAN"];
  cards.forEach(c => {
    const ev = (id, a, b, name, note) => L.push("BEGIN:VEVENT", `UID:${c.day}-${id}@japan-autumn-planner`, `DTSTAMP:${stamp}`, a, b, `SUMMARY:${esc(name)}`, ...(note ? [`DESCRIPTION:${esc(note)}`] : []), "END:VEVENT");
    ev("day", `DTSTART;VALUE=DATE:${ymd(c.day)}`, `DTEND;VALUE=DATE:${ymd(c.day + 1)}`, `${c.at}: ${c.title}`, c.take.length ? "Take: " + c.take.join(", ") : "");
    const T = c.rows.filter(r => r.t != null);
    T.forEach((r, i) => ev(i, `DTSTART:${z(c.day, r.t)}`, `DTEND:${z(c.day, Math.max(r.t + 10, Math.min(r.end || r.t + 60, T[i + 1] ? T[i + 1].t : 1439)))}`, r.n, r.note));
  });
  return [...L, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
if (typeof module !== "undefined") module.exports = { balance, tally, early, odds, colour, quiet, plan, replan, toLake, travel, sun, schedule, calendar };
