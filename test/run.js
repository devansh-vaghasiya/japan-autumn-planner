// npm test. No dependencies.
const fs = require("fs"), path = require("path"), vm = require("vm"), src = f => path.join(__dirname, "..", "src", f);
const D = require(src("data.js")), E = require(src("engine.js")), C = require(src("cards.js"));
let failed = 0; const say = (ok, what, got = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${got ? "  (" + got + ")" : ""}`); };

// 1. The decisions from the trip, exactly as the page runs them.
const page = ["data.js", "engine.js", "money.js", "checks.js"].map(f => fs.readFileSync(src(f), "utf8")).join("\n") + "\nconst DATA = { BASES, HOURS, SEASON0, DAY }; runChecks();";
for (const c of vm.runInNewContext(page, { Date, Math, Map, Set, console })) say(c.ok, c.what, c.got);

// 2. Day cards for a couple of thousand routes. Nothing chosen may vanish, overlap, or miss its last bus.
const bad = { "a card for every day": 0, "times run forwards": 0, "no two stops overlap": 0, "the Nakasendo starts by 13:00": 0, "nothing dropped without saying so": 0, "calendar lines fit the format": 0 }; let routes = 0;
for (let start = 0; start <= 33; start += 3) for (let nights = 7; nights <= 15; nights++) for (const [colour, quiet, sights, pace] of [[.8, .8, .8, .6], [1, .2, .4, .4], [.3, 1, .4, .4], [.5, .5, .7, 1]]) for (const share of [0, .3, .5, .8, 1]) {
  const p = E.plan(D, start, nights, { colour, quiet, sights, pace }); if (!p) continue; routes++;
  const legs = E.balance(D.STOPS, p.stops, share), cards = E.schedule(D, p, legs, C.HINT, C.PACK);
  if (cards.length !== nights + 1 || cards.some((c, i) => c.day !== start + i)) bad["a card for every day"]++;
  for (const c of cards) {
    const T = c.rows.filter(r => r.t != null), own = T.filter(r => r.k && !C.HINT[r.n].on);
    if (T.some((r, i) => i && r.t < T[i - 1].t)) bad["times run forwards"]++;
    if (own.some((r, i) => i && r.t < own[i - 1].end)) bad["no two stops overlap"]++;
    if (T.some(r => r.n.startsWith("The Nakasendo") && r.t > 780)) bad["the Nakasendo starts by 13:00"]++;
  }
  const shown = cards.flatMap(c => [...c.rows.filter(r => r.k).map(r => r.n), ...c.cut]).sort().join(), chosen = legs.flatMap(l => l.picks.map(x => x.n)).sort().join();
  if (shown !== chosen) bad["nothing dropped without saying so"]++;
  if (E.calendar(cards, D).split("\r\n").some(l => Buffer.byteLength(l) > 75)) bad["calendar lines fit the format"]++;
}
for (const [what, n] of Object.entries(bad)) say(!n, `${routes} routes: ${what}`, n ? n + " broken" : "");

// 3. Sunset against the times used on the trip.
const kawaguchi = D.BASES.find(b => b.id === "fuji"), set = E.sun(D.SEASON0 + D.sd(11, 16) * D.DAY, kawaguchi.lat, kawaguchi.lon)[1];
say(Math.abs(set - 995) <= 5, "sunset at Lake Kawaguchi on 16 November is close to 16:35", `${Math.floor(set / 60)}:${set % 60}`);

// 4. Reading a spending line. The first five are how we typed them on the trip.
const M = require(src("money.js"));
for (const [line, yen, cat, paid, kind = "out"] of [["Spent in cash: 700+700+8000 shopping", 9400, "shop", "cash"], ["Exchanged 300 usd at 153.75", 46125, "other", "cash", "in"], ["changed $300 at 145", 43500, "other", "cash", "in"], ["dinner 11,400", 11400, "food", "cash"], ["parking 310", 310, "move", "cash"],
  ["bus 1000 x3", 3000, "move", "cash"], ["dinner 11.4k on card", 11400, "food", "card"], ["taxi 1200 on suica", 1200, "move", "ic"], ["7-Eleven 1100", 1100, "food", "cash"], ["lunch for 3 4500", 4500, "food", "cash"], ["day 2 coffee 450", 450, "food", "cash"]]) {
  const r = M.readLine(line) || {}; say(r.yen === yen && r.cat === cat && r.paid === paid && r.kind === kind, `reads "${line}"`, `${r.yen} ${r.cat} ${r.paid}`); }
say(M.readLine("hello") === null, "a line with no amount is refused, not guessed");
const odd = [...M.sample(), { id: 99, day: "2026-11-09", kind: "out", what: '=1+1, "tea"', cat: "food", paid: "card", yen: 5 }], back = M.fromCSV(M.toCSV(odd));
say(back.length === odd.length && back[back.length - 1].what === '=1+1, "tea"' && /'=1/.test(M.toCSV(odd)), "a saved log opens again unchanged, and can't run as a spreadsheet formula");
const trip = M.cost({ nights: 10, hours: 10 }, { people: 2, room: 10000, food: 5000, fun: 2000, car: 1, flight: 50000, buffer: 10 });
say(trip.total === 200000 + 110000 + 60000 + 44000 + 20000 + 43000 + 100000 && trip.lines.reduce((s, l) => s + l[2], 0) === trip.total, "the cost lines add up to the total", "\u00a5" + trip.total.toLocaleString("en-US"));

// 5. Photos: every one placed exists, and a place we never went to never borrows one.
const PH = require(src("photos.js")), placed = PH.LEGS.flatMap(l => l.at.map(a => a[0])), used = [...placed, ...Object.values(PH.DAYSHOT), ...PH.SEEN.map(x => x[1])];
say(used.every(k => PH.SHOTS[k] && PH.SHOTS[k].alt && ["", "large"].every(d => fs.existsSync(path.join(__dirname, "..", "photos", d, k + ".jpg")))), "every photo used has both sizes and a description", `${placed.length} on the trail`);
say(placed.every((k, i) => !i || PH.SHOTS[placed[i - 1]].d <= PH.SHOTS[k].d), "the trail runs in date order");
say(["akita", "nikko", "kanazawa", "koyasan"].every(b => ["f", "q"].every(k => D.STOPS[b][k].every(([n]) => !PH.shotsFor({ rows: [{ n }] }).length))), "places we skipped show no photo");
// A photo is never squashed or cropped: the shape we draw it at is the shape of the file.
const size = f => { const b = fs.readFileSync(f); let i = 2; while (i < b.length) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } };
const off = Object.keys(PH.SHOTS).filter(k => ["", "large"].some(d => { const [w, h] = size(path.join(__dirname, "..", "photos", d, k + ".jpg")); return Math.abs(w / h / PH.ratio(k) - 1) > .01; }));
say(!off.length, "every photo is drawn in its own shape", off.join(", "));

// Every card has something to say, and nothing on it points at a story or a stop that isn't there.
const deck = require(src("cards.js")), A = require(src("about.js"));
say(deck.CARDS.every(c => A.EXTRA[c.d] && A.EXTRA[c.d].k.length === c.rows.length && A.EXTRA[c.d].st.length > 1), "each of our days has stories, and every row has a kind");
say([...Object.values(A.EXTRA).flatMap(e => e.st), ...Object.values(A.TOLD).flat()].every(k => A.STORY[k]) && Object.keys(A.TOLD).every(k => deck.HINT[k]), "every story and stop named exists");
say(deck.CARDS.every(c => c.rows.every(x => x[2])), "no line on a card is left bare");
say([...D.BASES.map(b => b.id), "gate"].every(b => A.LOCAL[b] && A.LOCAL[b].eat && A.LOCAL[b].say.length === 3), "every base has food and a phrase");

// 6. The API route, with Claude faked.
(async () => {
  const ask = require("../api/ask.js"), call = async (method, body, ip = "1") => { const out = {}; const res = { status: s => (out.status = s, res), json: j => (out.body = j, res) }; await ask({ method, body, headers: { "x-forwarded-for": ip } }, res); return out; }, real = global.fetch;
  delete process.env.ANTHROPIC_API_KEY; say((await call("GET")).body.on === false, "without a key the box stays hidden"); say((await call("POST", { note: "x" })).status === 503, "and a direct call is refused");
  process.env.ANTHROPIC_API_KEY = "test"; let sent; global.fetch = async (u, o) => { sent = JSON.parse(o.body); return { ok: true, json: async () => ({ content: [{ type: "text", text: 'Here: {"quiet":9,"must":["kyoto"]}' }] }) }; };
  const ok = await call("POST", { note: "quiet please " + "x".repeat(5000) }); say(ok.status === 200 && ok.body.quiet === 9, "a good answer comes back as settings"); say(sent.messages[0].content.length < 2600, "a long note is cut to 800 characters");
  let last; for (let i = 0; i < 13; i++) last = await call("POST", { note: "again" }, "2"); say(last.status === 429, "the thirteenth request in an hour is turned away");
  global.fetch = async () => ({ ok: true, json: async () => ({ content: [{ type: "text", text: "sorry" }] }) }); say((await call("POST", { note: "a" }, "3")).status === 502, "nonsense from the model is an error, not a setting"); global.fetch = real;
  console.log(failed ? `\n${failed} failed` : "\nAll good"); process.exit(failed ? 1 : 0);
})();
