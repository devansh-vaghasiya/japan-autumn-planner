const DATA = { BASES, HOURS, SEASON0, DAY };
{
  const $ = id => document.getElementById(id), hm = hhmm, SPAN = 42;
  const date = (n, wd) => new Date(SEASON0 + n * DAY).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", ...(wd ? { weekday: "short" } : {}) });
  const PRE = {
    trip:   { n: "The trip we took",   w: [8, 8, 8, 6], nights: 13, start: sd(11, 6),  must: ["kyoto", "fuji"], skip: ["akita", "nikko", "koyasan"] },
    colour: { n: "Peak colour",        w: [10, 2, 4, 4],  nights: 13, best: 1, must: [], skip: [] },
    quiet:  { n: "Nobody around",      w: [3, 10, 4, 4],  nights: 11, best: 1, must: [], skip: [] },
    easy:   { n: "Easy with parents",  w: [5, 5, 7, 10],  nights: 10, best: 1, must: ["kyoto"], skip: [] } };
  let last = null;
  const S = { must: new Set(PRE.trip.must), skip: new Set(PRE.trip.skip), pre: "trip", day: "arashiyama", mo: "Nov", whose: "ours", at: 5 };
  const KEYS = ["colour", "quiet", "sights", "pace"];
  const W = () => Object.fromEntries(KEYS.map(k => [k, $("w-" + k).value / 10]));
  const run = (start, must = S.must, skip = S.skip) => plan(DATA, start, +$("nights").value, W(), [...must], [...skip]);
  let curve = [], timer;

  function draw() {
    const start = +$("start").value, p = run(start);
    $("nightsOut").textContent = $("nights").value; $("startOut").textContent = date(start, 1);
    $("presets").innerHTML = Object.entries(PRE).map(([k, v]) => `<button class="chip" type="button" data-p="${k}" aria-pressed="${S.pre === k}">${v.n}</button>`).join("");
    if (!p) { $("when").innerHTML = "No route fits.<small>Add nights, or drop one of your musts.</small>"; map([], start); season(null); $("cost").textContent = ""; return; }
    $("when").innerHTML = p.stops.map(s => s.base.short + "\u00a0" + s.nights).join(", ") + `<small>${date(start)} to ${date(start + p.nights)}. ${p.inColour} of ${p.nights - 2} nights in full colour, ${Math.round(p.hours)} hours between places. First and last night by Narita.</small>`;
    last = p; mix(); keep(); costs(); map(p.stops, start); season(p); price(p, start); drawCurve(start);
  }
  function mix() {
    if (!last) return; const B = balance(STOPS, last.stops, $("mix").value / 100), all = B.flatMap(x => x.picks), sum = k => all.filter(p => p.k === k).reduce((s, p) => s + p.len, 0), f = sum("f"), q = sum("q"), free = B.reduce((s, x) => s + x.free, 0), pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
    $("mixT").textContent = `${pl(f, "famous half\u2011day")}, ${pl(q, "quiet one")}`;
    $("mx").style.setProperty("--n", B.length); const half = (x, k) => x.picks.filter(p => p.k === k).map(p => `<div class="${p.len > 1 ? "two" : ""}">${p.n}</div>`).join("");
    $("mx").innerHTML = B.map(x => `<div class="leg"><div class="hf f">${half(x, "f")}</div><h3>${x.base.short}<small>${x.nights} ${x.nights === 1 ? "night" : "nights"}</small></h3><div class="hf q">${half(x, "q")}</div></div>`).join("");
    legs = B; if (S.pre !== "trip" || +$("mix").value !== 50) S.whose = "yours"; cards();
    $("mixN").textContent = (free ? `${pl(free, "half-day")} left empty. ` : "") + "Taller blocks take a full day. Arriving somewhere uses up the first half-day.";
  }
  $("mix").addEventListener("input", mix);

  // Day cards: the ones carried on the trip, or the same thing worked out for the route on screen.
  let legs = [], deck = [];
  const safe = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt() + ";");
  const ours = () => CARDS.map(c => ({ ...c, day: sd(11, c.d), rows: c.rows.map(([t, n, note, key]) => ({ t: /^\d/.test(t) ? +t.slice(0, 2) * 60 + +t.slice(3) : null, w: t, n, note, key })), cut: [] }));
  // The shape of a day: what each stretch is spent on, over the hours of light.
  const LOOKS = { m: "Getting around", s: "Looking around", e: "Eating", o: "Errands" };
  const shape = (c, mine, light) => {
    const r = c.rows.map((x, i) => ({ t: x.t, end: x.end || mine && mine.mins && mine.mins[i] && x.t + mine.mins[i], key: x.key, n: x.n, k: mine ? mine.k[i] : x.k ? "s" : /^(Lunch|Dinner)/.test(x.n) ? "e" : /^Leave /.test(x.n) ? "m" : /^Reach /.test(x.n) ? "o" : null })).filter(x => x.t != null && x.k), a = 300, z = 1320, at = t => ((Math.max(a, Math.min(z, t)) - a) / (z - a) * 100).toFixed(2);
    if (r.length < 3) return "";
    const cap = { m: 240, s: 480, e: 75, o: 45 }, seg = r.map((x, i) => { const nx = r[i + 1] ? r[i + 1].t : 1e4, own = x.end || (i === r.length - 1 ? x.t + (x.k === "m" || x.k === "s" ? 60 : 45) : 1e4); return { ...x, z: Math.min(nx, own, x.t + cap[x.k]) }; }), sum = {};
    seg.forEach(x => sum[x.k] = (sum[x.k] || 0) + x.z - x.t); const len = m => (m >= 60 ? `${Math.floor(m / 60)} h ` : "") + (m % 60 ? `${m % 60} min` : "");
    const says = Object.keys(LOOKS).filter(q => sum[q]).map(q => [q, LOOKS[q], len(sum[q]).trim()]);
    return `<div class="shape"><div class="dbar" role="img" aria-label="${says.map(x => x[1] + " " + x[2]).join(", ")}">${light ? `<i class="sun" style="left:${at(light[0])}%;width:${(at(light[1]) - at(light[0])).toFixed(2)}%"></i>` : ""}${seg.map(x => `<i class="${x.k}" style="left:${at(x.t)}%;width:${(at(x.z) - at(x.t)).toFixed(2)}%" title="${hm(x.t)} ${safe(x.n)}"></i>`).join("")}${seg.filter(x => x.key).map(x => `<u style="left:${at(x.t)}%"></u>`).join("")}</div><div class="hrs num" aria-hidden="true">${[6, 9, 12, 15, 18, 21].map(h => `<span style="left:${at(h * 60)}%">${String(h).padStart(2, "0")}:00</span>`).join("")}</div><div class="dkey num">${says.map(x => `<span><i class="${x[0]}"></i>${x[1]} <b>${x[2]}</b></span>`).join("")}${seg.some(x => x.key) ? "<span><u></u>Can\u2019t move</span>" : ""}</div></div>`;
  };
  const face = (c, i) => {
    const wd = new Date(SEASON0 + c.day * DAY).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }), yen = n => "\u00a5" + n.toLocaleString("en-US"), sum = (c.cash || []).reduce((s, x) => s + (+x[1] || 0), 0);
    const light = c.light || (b => b && sun(SEASON0 + c.day * DAY, b.lat, b.lon))(BASES.find(b => b.id === { Uozu: "kurobe", Kurobe: "kurobe", Takayama: "takayama", Hida: "takayama", Kiso: "kiso", Kyoto: "kyoto", Nara: "kyoto", Fuji: "fuji" }[c.at]));
    const sh = shotsFor(c), pic = k => `<button class="snap" type="button" data-open="${k}"><img src="photos/${k}.jpg" width="${SHOTS[k].s.split("/")[0]}" height="${SHOTS[k].s.split("/")[1]}" alt="${SHOTS[k].alt}"></button>`;
    const mine = c.d && EXTRA[c.d], more = mine || LOCAL[c.base || "gate"], told = mine ? mine.st : c.base ? [...new Set(c.rows.flatMap(r => TOLD[r.n] || []))].slice(0, 3) : c.at === "Narita" && !i ? ["card"] : [];
    // Share the stories out so both columns end at about the same height.
    const r = sh.map(ratio), pics = !r.length ? 0 : r.length === 1 ? 480 : r.length === 3 ? 440 : 520 / (r[0] + r[1]) + (r[3] ? 520 / (r[2] + r[3]) : 0);
    const left = (c.rows.length + c.cut.length) * 70, right = pics + 60 + c.take.length * 36 + (c.cash ? 60 + c.cash.length * 34 : 0), high = n => n && 40 + n * 118, N = told.length;
    const put = [...Array(N + 1).keys()].reduce((b, n) => { const off = Math.abs(left + high(n) - right - high(N - n)) + (n && n < N ? 60 : 0); return off < b[0] ? [off, n] : b; }, [1e9, 0])[1];
    const tell = (ks, t) => ks.length ? `<div class="known"><h4>${t}</h4>${ks.map(k => `<p><b>${STORY[k][0]}</b>${STORY[k][1]}</p>`).join("")}</div>` : "";
    return `<div class="chd"><span class="num">Day ${i + 1}, ${wd}${light ? `. Light from ${hm(light[0])} to ${hm(light[1])}` : ""}</span><h3>${safe(c.title)}</h3>${c.line ? `<p>${safe(c.line)}</p>` : ""}</div>${shape(c, mine, light)}
    <div class="cbd${sh.length ? " wp" : ""}">${sh.length ? `<div class="shots">${mosaic(sh, pic)}${c.d ? "" : `<p>From our own trip, ${[...new Set(sh.map(k => SHOTS[k].d))].sort((a, b) => a - b).join(" and ")} November</p>`}</div>` : ""}<div class="dayl"><ol class="tl num">${c.rows.map(r => `<li class="${r.k || ""}"><time>${r.t != null ? hm(r.t) : r.w || ""}</time><div><b>${safe(r.n)}</b>${r.note ? `<small>${safe(r.note)}</small>` : ""}</div>${r.key ? "<em>can\u2019t move</em>" : ""}</li>`).join("")}${c.cut.map(n => `<li><time></time><div><b><s>${safe(n)}</s></b><small>No room for it on this route.</small></div></li>`).join("")}</ol>${tell(told.slice(0, put), "Worth knowing")}</div>
    <div class="cs">${c.take.length ? `<div><h4>Take</h4><ul>${c.take.map((t, j) => `<li><label><input type="checkbox" id="tk-${S.whose}-${i}-${j}">${safe(t)}</label></li>`).join("")}</ul></div>` : ""}${c.cash ? `<div class="num"><h4>Cash, for three</h4>${c.cash.map(([n, v]) => `<div class="y"><span>${safe(n)}</span><span>${typeof v === "number" ? yen(v) : v === "in" ? "coming in" : v}</span></div>`).join("")}<div class="y"><span>Going out</span><span>${yen(sum)}</span></div></div>` : ""}${c.colour != null && BASES.find(b => b.id === c.base).win ? `<div><h4>Leaves</h4><p>${c.colour === 1 ? "At their best." : c.colour >= .4 ? "Turning, or just past." : "Little colour here on this date."}</p></div>` : ""}${tell(told.slice(put), put ? "Also worth knowing" : "Worth knowing")}</div></div>
    <div class="cx">${c.doubt ? `<div><h4>If in doubt</h4><dl>${c.doubt.map(([q, a]) => `<dt>${safe(q)}</dt><dd>${safe(a)}</dd>`).join("")}</dl></div>` : ""}${more ? `<div><h4>Eating vegetarian</h4><p>${more.eat}</p></div><div class="phrase"><h4>Worth saying</h4><p><b>${more.say[2]}</b><span lang="ja">${more.say[0]}</span><i>${more.say[1]}</i></p></div>` : ""}</div>${c.was ? `<div class="was"><span>What happened:</span> ${safe(c.was)}</div>` : ""}`;
  };
  function cards() {
    deck = S.whose === "ours" ? ours() : last ? schedule(DATA, last, legs, HINT, PACK) : []; S.at = Math.min(S.at, deck.length - 1);
    $("cardT").textContent = S.whose === "ours" ? "Fourteen cards, one a day" : `Your ${last.nights} nights, day by day`;
    $("cardP").textContent = S.whose === "ours" ? "Each was made the night before or on the road, and carried on a phone. A mark means a ticket or a last departure; everything else can move. The yellow strip is what the day did to the card. The background notes were added once we were home." : "The route and the balance above, laid out hour by hour. Early stops go early, and quiet full days land on weekends. Times are a starting point: check trains and opening hours before you book.";
    $("cardW").innerHTML = [["ours", "The trip we took"], ["yours", "The route on the map"]].map(([k, n]) => `<button class="chip" type="button" data-w="${k}" aria-pressed="${S.whose === k}">${n}</button>`).join("");
    $("cardD").innerHTML = deck.map((c, i) => `<button type="button" data-i="${i}" aria-pressed="${i === S.at}"><b>${new Date(SEASON0 + c.day * DAY).getUTCDate()}</b>${c.at}</button>`).join("");
    turn();
  }
  function turn(by) {
    if (by != null) S.at = Math.max(0, Math.min(deck.length - 1, by));
    $("card").innerHTML = deck[S.at] ? face(deck[S.at], S.at) : ""; $("cPrev").disabled = S.at === 0; $("cNext").disabled = S.at === deck.length - 1;
    [...$("cardD").children].forEach((b, i) => { b.setAttribute("aria-pressed", i === S.at); if (i === S.at) $("cardD").scrollTo({ left: b.offsetLeft - $("cardD").offsetLeft - $("cardD").clientWidth / 2 + b.offsetWidth / 2 }); });
  }
  // Photo trail. Each photo opens the day it was taken on.
  $("trail").innerHTML = `<svg aria-hidden="true"></svg>` + LEGS.map((g, i) => `<article class="lgp"><h3><span>${g.n}, ${g.on}</span><small><span>${g.by}</span></small></h3><div class="clu" style="--h:${g.h}%;--mh:${g.mh || g.h}%">${g.at.map(([k, x, y, w, r]) => { const s = SHOTS[k], [mx, my, mw] = g.m?.[k] || [x, y, w], [a, b] = s.s.split("/"); return `<button class="pho" type="button" data-shot="${k}" data-leg="${i}" style="--x:${x}%;--y:${(y / g.h * 100).toFixed(2)}%;--w:${w}%;--mx:${mx}%;--my:${(my / (g.mh || g.h) * 100).toFixed(2)}%;--mw:${mw}%;--r:${r}deg"><img src="photos/${k}.jpg" width="${a}" height="${b}" loading="lazy" alt="${s.alt}"><span>${s.cap}</span></button>`; }).join("")}</div></article>`).join("");
  $("trail").onclick = e => { const b = e.target.closest("[data-shot]"); if (b) view(b.dataset.shot); };
  $("card").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) view(b.dataset.open, shotsFor(deck[S.at])); });
  // One photo, whole, as large as the screen allows. Steps through the same set it was opened from.
  let set = [], on = null; const all = LEGS.flatMap(l => l.at.map(a => a[0])), lb = $("lb");
  function view(k, from = all) { set = from; on = k; const s = SHOTS[k], [w, h] = s.s.split("/"), im = $("lbI"); im.style.setProperty("--a", w / h); im.style.backgroundImage = `url(photos/${k}.jpg)`; im.src = `photos/large/${k}.jpg`; im.alt = s.alt; $("lbC").textContent = s.cap; $("lbD").textContent = `${s.d} November, ${set.indexOf(k) + 1} of ${set.length}`; $("lbP").disabled = $("lbN").disabled = set.length < 2; if (!lb.open) lb.showModal(); }
  const go = n => set.length > 1 && view(set[(set.indexOf(on) + n + set.length) % set.length], set);
  $("lbP").onclick = () => go(-1); $("lbN").onclick = () => go(1); $("lbX").onclick = () => lb.close(); lb.onclick = e => { if (e.target === lb || e.target.id === "lbS") lb.close(); };
  lb.addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); });
  let x0 = null; $("lbS").addEventListener("touchstart", e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true }); $("lbS").addEventListener("touchend", e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1); x0 = null; });
  $("lbG").onclick = () => { lb.close(); S.whose = "ours"; S.at = CARDS.findIndex(c => c.d === SHOTS[on].d); cards(); $("cardT").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" }); };
  new ResizeObserver(() => drawTrail($("trail"))).observe($("trail")); document.fonts?.ready.then(() => drawTrail($("trail")));
  $("cardW").onclick = e => { const w = e.target.dataset.w; if (w) { S.whose = w; cards(); } };
  $("cardD").onclick = e => { const b = e.target.closest("button"); if (b) turn(+b.dataset.i); };
  $("cPrev").onclick = () => turn(S.at - 1); $("cNext").onclick = () => turn(S.at + 1);
  const site = !window.claude && /^http/.test(location.protocol);
  const fill = () => { $("print").innerHTML = deck.map((c, i) => `<div class="dcard">${face(c, i).replace(/ id="tk[^"]*"/g, "")}</div>`).join(""); };
  addEventListener("beforeprint", fill);
  if (!window.claude) { $("cPrint").hidden = false; $("cPrint").onclick = () => { fill(); print(); }; }
  (async () => {
    const dl = window.claude ? await window.claude.use("downloads").then(d => d && { save: ({ filename, data }) => d.save({ filename, data }) }) : { save: ({ filename, data, type = "text/calendar" }) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } };
    if (!dl) { $("lSave").remove(); return; } $("cCal").hidden = false;
    $("lSave").onclick = async () => { try { await dl.save({ filename: "japan-expenses.csv", data: toCSV(log), type: "text/csv" }); tell("Copy saved. It opens in any spreadsheet."); } catch { tell("Not saved. Try again."); } };
    $("cCal").onclick = async () => { const b = $("cCal"), was = b.textContent; try { await dl.save({ filename: "japan-autumn.ics", data: calendar(deck, DATA) }); b.textContent = "Saved. Open the file to add it"; } catch { b.textContent = "Not saved. Try again"; } setTimeout(() => b.textContent = was, 3500); };
  })();
  // Cost of the route, and the running log. Both live in this browser.
  const KEY = "japan-autumn-planner", F = ["people", "car", "room", "food", "fun", "buffer", "cur", "rate", "fly"], store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ c: Object.fromEntries(F.map(f => [f, $("c-" + f).value])), log })); return true; } catch { return false; } };
  let log = Array.isArray(store.log) ? store.log.filter(e => /^\d{4}-\d\d-\d\d$/.test(e?.day) && e.yen > 0) : [], editing = 0, undo = null;
  F.forEach(f => { if (store.c?.[f] != null) $("c-" + f).value = store.c[f]; });
  const V = (f, a, z) => Math.max(a, Math.min(z, +$("c-" + f).value || 0)), Y = n => (n < 0 ? "\u2212" : "") + "\u00a5" + Math.round(Math.abs(n)).toLocaleString("en-US"), sign = () => $("c-cur").value, rate = () => sign() ? V("rate", 0, 1e4) : 0;
  const mine = n => rate() ? `${n < 0 ? "\u2212" : ""}${sign()}${Math.round(Math.abs(n) / rate()).toLocaleString(sign() === "\u20b9" ? "en-IN" : "en-US")}` : "";
  let budget = 0;
  function costs() {
    if (!last) return; const s = sign(), fly = V("fly", 0, 1e8), r = cost(last, { people: V("people", 1, 12), car: V("car", 0, last.nights), room: V("room", 0, 5e5), food: V("food", 0, 5e5), fun: V("fun", 0, 5e5), buffer: V("buffer", 0, 50), flight: s ? fly * rate() : fly }), top = Math.max(...r.lines.map(l => l[2]), 1);
    $("rateW").hidden = !s; $("flyL").textContent = `Flights, ${s || "\u00a5"} each`;
    $("cSt").innerHTML = Object.entries(STYLES).map(([k, v]) => `<button class="chip" type="button" data-s="${k}" aria-pressed="${+$("c-room").value === v.room && +$("c-food").value === v.food}">${v.n}</button>`).join("");
    $("cTot").textContent = mine(r.total) || Y(r.total); $("cEach").textContent = `${mine(r.total) ? Y(r.total) + " in all, " : ""}${mine(r.each) || Y(r.each)} each for ${last.nights} nights${fly ? "" : ", before flights"}.`;
    $("cLines").innerHTML = r.lines.map(([, n, v]) => `<div><span>${n}</span><span>${Y(v)}</span><i style="width:${v / top * 100}%"></i></div>`).join("");
    budget = r.daily; book();
  }
  $("cSt").onclick = e => { const s = STYLES[e.target.dataset.s]; if (s) { $("c-room").value = s.room; $("c-food").value = s.food; costs(); save(); } };
  let was = [sign(), rate()];      // flights are typed in your money, so they follow a change of currency
  $("c-cur").addEventListener("change", () => { const fly = V("fly", 0, 1e8) * (was[0] ? was[1] : 1); $("c-rate").value = { "\u20b9": 1.64, "$": 154 }[sign()] || ""; $("c-fly").value = fly && (!sign() || rate()) ? Math.round(fly / (rate() || 1)) : ""; was = [sign(), rate()]; costs(); save(); });
  $("c-rate").addEventListener("input", () => { was = [sign(), rate()]; });
  F.forEach(f => $("c-" + f).addEventListener("input", () => { costs(); save(); }));

  const iso = n => new Date(SEASON0 + n * DAY).toISOString().slice(0, 10), nice = d => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  const pick = (o, v, id) => `<select class="fld" id="${id}">${Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
  function book() {
    const r = sums(log), has = log.length, d = Object.entries(r.days), n = d.filter(x => x[1].spent).length, big = Math.max(...Object.values(r.cats), 1);
    if (!$("l-day").value) { const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), a = iso(+$("start").value), z = iso(+$("start").value + +$("nights").value); $("l-day").value = d.length ? d[d.length - 1][0] : now >= a && now <= z ? now : a; }
    $("lT").textContent = !has ? "Keep a tally as you go" : r.changed && r.cash < 0 ? `Spent ${Y(-r.cash)} more cash than you changed` : r.changed ? `${Y(r.cash)} in notes, ${Y(r.spent)} spent` : `${Y(r.spent)} spent so far`;
    $("lW").classList.toggle("none", !has); $("lS").innerHTML = has ? [[Y(r.spent), `spent${mine(r.spent) ? ", " + mine(r.spent) : ""}`], [Y(n ? r.spent / n : 0), `a day, against ${Y(budget)} for food and tickets`], [r.changed ? Y(r.cash) : "\u2013", r.changed ? "should be in your pocket" : "log the yen you buy to track cash"]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("") : "";
    $("lC").innerHTML = Object.entries(r.cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div><span>${CATS[k]}</span><span>${Y(v)}</span><i style="width:${v / big * 100}%"></i></div>`).join("");
    $("lD").innerHTML = d.reverse().map(([day, x]) => `<div class="dy"><h3>${nice(day)}<span>${Y(x.spent)} of ${Y(budget)}${r.changed ? `, ${Y(x.cash)} left in notes` : ""}</span></h3><div class="bu"><i class="${x.spent > budget ? "ov" : ""}" style="width:${budget ? Math.min(100, x.spent / budget * 100) : 0}%"></i></div>${x.items.map(e => e.id === editing ? `<form class="en" data-id="${e.id}"><div class="ed"><div><label for="e-day">Day</label><input class="fld" id="e-day" type="date" value="${e.day}" required></div><div><label for="e-what">What</label><input class="fld" id="e-what" maxlength="80" value="${safe(e.what)}" required></div><div><label for="e-yen">Yen</label><input class="fld" id="e-yen" type="number" inputmode="numeric" min="1" max="99999999" value="${e.yen}" required></div>${e.kind === "in" ? "<span></span><span></span>" : `<div><label for="e-cat">Kind</label>${pick(CATS, e.cat, "e-cat")}</div><div><label for="e-paid">Paid with</label>${pick(PAID, e.paid, "e-paid")}</div>`}<div class="bt"><button class="addb" type="submit">Save</button><button class="tx" type="button" data-a="stop">Cancel</button></div></div></form>` :
      `<div class="en"><div><b>${safe(e.what)}</b><small>${e.kind === "in" ? "Yen bought" : `${CATS[e.cat]}, ${PAID[e.paid].toLowerCase()}${e.paid === "ic" ? ", counted when you loaded it" : ""}`}</small></div><span class="am ${e.kind === "in" ? "in" : ""}">${e.kind === "in" ? "+" : ""}${Y(e.yen)}</span><div class="bt"><button class="tx" type="button" data-a="edit" data-id="${e.id}" aria-label="Edit ${safe(e.what)}">Edit</button><button class="tx" type="button" data-a="del" data-id="${e.id}" aria-label="Delete ${safe(e.what)}">Delete</button></div></div>`).join("")}</div>`).join("");
    if ($("lSave")) $("lSave").hidden = !has; $("lClear").hidden = !has; $("lTry").hidden = !!has;
  }
  const tell = (t, back) => { undo = back || null; $("lM").textContent = t; if (back) { const b = document.createElement("button"); b.type = "button"; b.className = "tx"; b.textContent = "Undo"; b.onclick = () => { log = back; undo = null; tell("Put back."); keepLog(); }; $("lM").append(" ", b); } };
  const keepLog = () => { if (!save()) $("lM").textContent = "This browser won't store the log, so save a copy before you close the page."; book(); };
  $("lF").onsubmit = e => { e.preventDefault(); const x = readLine($("l-line").value, sign() || "$"), day = $("l-day").value; if (!x || !day) { tell(day ? "I need an amount in there, like \u201clunch 2500\u201d." : "Pick a day first."); return $("l-line").focus(); }
    log.push({ id: Math.max(0, ...log.map(e => e.id)) + 1, day, ...x }); $("l-line").value = ""; tell(x.kind === "in" ? `${x.what}: ${Y(x.yen)} in.` : `${x.what}, ${Y(x.yen)}, filed under ${CATS[x.cat].toLowerCase()}, paid with ${PAID[x.paid].toLowerCase()}.`); keepLog(); $("l-line").focus(); };
  $("lD").onclick = e => { const { a, id } = e.target.dataset; if (a === "edit") { editing = +id; book(); $("e-what").focus(); } else if (a === "stop") { editing = 0; book(); } else if (a === "del") { const was = [...log], x = log.find(y => y.id === +id); log = log.filter(y => y.id !== +id); tell(`Deleted ${x.what}.`, was); keepLog(); } };
  $("lD").onsubmit = e => { e.preventDefault(); const x = log.find(y => y.id === editing); if (!x) return; const what = $("e-what").value.trim(); x.day = $("e-day").value; x.what = what || x.what; x.yen = Math.round(+$("e-yen").value); if (x.kind === "out") { x.cat = $("e-cat").value; x.paid = $("e-paid").value; } editing = 0; tell(`Changed ${x.what}.`); keepLog(); };
  $("lTry").onclick = () => { log = sample(); tell("Three days from our trip, as we typed them. Edit one, or clear them and start your own."); keepLog(); };
  $("lClear").onclick = () => { const was = [...log]; log = []; editing = 0; $("l-day").value = ""; tell("Log cleared.", was); keepLog(); };
  $("lLoad").onclick = () => $("lFile").click();
  $("lFile").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const x = fromCSV(await f.text().catch(() => "")); if (!x.length) return tell("That file has no log in it. Open one you saved from here."); const was = [...log]; log = x; tell(`Opened ${x.length} entries.`, was.length ? was : null); keepLog(); };

  // On its own site, the address carries the route, so a link reopens the same plan.
  function keep() { if (!site) return; const q = new URLSearchParams({ w: KEYS.map(k => $("w-" + k).value).join("."), n: $("nights").value, d: $("start").value, m: $("mix").value }); if (S.must.size) q.set("must", [...S.must].join(".")); if (S.skip.size) q.set("skip", [...S.skip].join(".")); history.replaceState(null, "", S.pre === "trip" && $("mix").value === "50" ? location.pathname : "#" + q); }
  function reopen() {
    const q = new URLSearchParams(location.hash.slice(1)); if (!site || !q.get("w")) return; const set = (id, v) => { if (v !== "" && v != null && Number.isFinite(+v)) $(id).value = v; }, ids = v => (v || "").split(".").filter(x => BASES.some(b => b.id === x));
    q.get("w").split(".").slice(0, 4).forEach((v, i) => set("w-" + KEYS[i], v)); set("nights", q.get("n")); set("start", q.get("d")); set("mix", q.get("m")); S.must = new Set(ids(q.get("must"))); S.skip = new Set(ids(q.get("skip"))); S.pre = "";
  }
  if (site) { $("cLink").hidden = false; $("cLink").onclick = async () => { try { await navigator.clipboard.writeText(location.href); $("cLink").textContent = "Link copied"; } catch { $("cLink").textContent = "Copy it from the address bar"; } setTimeout(() => $("cLink").textContent = "Copy a link to this route", 2500); }; }
  function map(stops, start) {
    const on = new Map(stops.map((s, i) => [s.base.id, i])), pt = b => [MAP.x(b.lon), MAP.y(b.lat)];
    const path = [GATE, ...stops.map(s => s.base), GATE].map(pt);
    const right = new Set(["akita", "nikko", "fuji", "kiso"]);
    const dot = b => { const s = stops[on.get(b.id)], d = s ? s.from : start + 5, c = colour(b, d); return !b.win ? "var(--bare)" : c === 1 ? "var(--maple)" : c >= .4 ? "var(--ginkgo)" : b.win && d < b.win[0] ? "var(--leaf)" : "var(--bare)"; };
    const seg = path.slice(1).map((q, i) => { const a = path[i], mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2, dx = q[0] - a[0], dy = q[1] - a[1], back = i === path.length - 2 ? .16 : -.12; return `M${a}Q${(mx - dy * back).toFixed(0)} ${(my + dx * back).toFixed(0)} ${q}`; }).join("");
    $("map").setAttribute("viewBox", `0 40 ${MAP.w} ${MAP.h - 60}`); $("map").setAttribute("preserveAspectRatio", "xMidYMid meet");
    $("map").innerHTML = `<path class="land" d="${COAST}"/><path d="${stops.length ? seg : ""}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".95"/><path d="${stops.length ? seg : ""}" fill="none" stroke="#12242c" stroke-width="3" stroke-linecap="round"/>` +
      BASES.map(b => { const [x, y] = pt(b), i = on.get(b.id), live = i != null, r = live ? 15 : 6, R = right.has(b.id); return `<g class="${live ? "" : "off"}"><circle cx="${x}" cy="${y}" r="${r}" fill="${live ? dot(b) : "var(--bare)"}" stroke="#fff" stroke-width="${live ? 3 : 1.5}"/>${live ? `<text x="${x}" y="${y + 6}" text-anchor="middle" style="stroke:none;fill:#fff;font-weight:900">${stops[i].nights}</text>` : ""}<text x="${x + (R ? r + 7 : -r - 7)}" y="${y + 5}" text-anchor="${R ? "start" : "end"}">${b.short}</text></g>`; }).join("") +
      `<g><rect x="${pt(GATE)[0] - 6}" y="${pt(GATE)[1] - 6}" width="12" height="12" fill="#fff"/><text x="${pt(GATE)[0] + 13}" y="${pt(GATE)[1] + 5}">Narita</text></g>`;
  }
  function season(p) {
    const pc = v => Math.max(0, Math.min(100, v / SPAN * 100)), bar = (a, z, c) => `<i class="${c}" style="left:${pc(a)}%;width:${pc(z + 1) - pc(a)}%"></i>`;
    $("season").innerHTML = BASES.map(b => { const s = p && p.stops.find(s => s.base === b), st = S.must.has(b.id) ? "must" : S.skip.has(b.id) ? "skip" : "";
      return `<div class="sr"><div><b>${b.name}</b><small>${b.what}</small></div><div class="tr" title="${b.win ? date(b.win[0]) + " to " + date(b.win[1]) : "No forecast listed"}">${b.early != null ? bar(b.early, b.win[0] - 1, "e") : ""}${b.win ? bar(b.win[0], b.win[1], "w") : ""}${s ? bar(s.from, s.from + s.nights - 1, "n") : ""}</div><div class="pick" role="group" aria-label="${b.short}"><button type="button" data-b="${b.id}" data-s="must" aria-pressed="${st === "must"}">Must</button><button type="button" data-b="${b.id}" data-s="skip" aria-pressed="${st === "skip"}">Skip</button></div></div>`; }).join("");
    $("axis").innerHTML = [0, 7, 14, 21, 28, 35].map(d => `<span style="left:${pc(d)}%;${d ? "" : "transform:none"}">${date(d)}</span>`).join("");
  }
  function price(p, start) {
    const out = [];
    for (const id of S.must) { const m = new Set(S.must); m.delete(id); const q = run(start, m); if (q) out.push([id, "Insisting on", (q.score - p.score) / q.score]); }
    for (const id of S.skip) { const k = new Set(S.skip); k.delete(id); const q = run(start, S.must, k); if (q) out.push([id, "Skipping", (q.score - p.score) / q.score]); }
    out.sort((a, b) => b[2] - a[2]);
    const say = ([id, v, c]) => `${v} ${BASES.find(b => b.id === id).short} costs ${c < .005 ? "nothing" : Math.round(c * 100) + "%"}`;
    $("cost").textContent = out.length ? out.map((o, i) => i ? say(o).replace(/^./, c => c.toLowerCase()) : say(o)).join("; ") + "." : "No musts and nothing ruled out: this is the planner's own first choice.";
  }
  function drawCurve(start) {
    clearTimeout(timer); let i = 0; curve = [];
    const step = () => { const t = performance.now(); while (i <= 33 && performance.now() - t < 24) { const q = run(i); curve.push(q ? q.score : 0); i++; } if (i <= 33) return timer = setTimeout(step, 0);
      const ok = curve.filter(Boolean), hi = Math.max(...ok), lo = Math.min(...ok) - .2, best = curve.indexOf(hi);
      $("curve").innerHTML = curve.map((v, d) => `<i class="${d === best ? "top" : ""} ${d === start ? "on" : ""}" style="width:calc(${100 / SPAN}% - 2px);height:${v ? Math.max(3, (v - lo) / (hi - lo || 1) * 100) : 2}%" title="${date(d)}"></i>`).join("");
      $("curve").setAttribute("aria-label", `Best landing date ${date(best)}`);
      $("seasonT").textContent = start === best ? `${date(best)} is the best day to land` : `Landing on ${date(best)} would score higher than ${date(start)}`;
      if (S.wantBest) { S.wantBest = 0; if (best !== start) { $("start").value = best; draw(); } } };
    timer = setTimeout(step, 60);
  }
  const preset = k => { const v = PRE[k]; S.pre = k; if (k === "trip") { S.whose = "ours"; $("mix").value = 50; } KEYS.forEach((x, i) => $("w-" + x).value = v.w[i]); $("nights").value = v.nights; S.must = new Set(v.must); S.skip = new Set(v.skip); if (v.start != null) $("start").value = v.start; S.wantBest = v.best; draw(); };
  $("presets").onclick = e => e.target.dataset.p && preset(e.target.dataset.p);
  $("season").onclick = e => { const { b, s } = e.target.dataset; if (!b) return; const set = S[s], other = S[s === "must" ? "skip" : "must"]; set.has(b) ? set.delete(b) : (set.add(b), other.delete(b)); S.pre = ""; draw(); document.querySelector(`[data-b=${b}][data-s=${s}]`).focus(); };
  [...KEYS.map(k => "w-" + k), "nights", "start"].forEach(id => $(id).addEventListener("input", () => { S.pre = ""; draw(); }));

  function day() {
    const d = DAYS.find(x => x.id === S.day), late = +$("late").value, r = replan(d, late, d.sky && $("sky").checked), full = replan(d, 0, false);
    $("days").innerHTML = DAYS.map(x => `<button class="chip" type="button" data-d="${x.id}" aria-pressed="${x.id === S.day}">${x.name}</button>`).join("");
    $("dayHub").textContent = `${d.date}. Planned start ${hm(d.leave)}, by way of ${d.hub}.`;
    $("lateOut").textContent = late ? (late >= 60 ? Math.floor(late / 60) + " h " : "") + (late % 60 ? late % 60 + " min" : "") : "On time"; $("skyWrap").style.display = d.sky ? "" : "none";
    $("dayNote").textContent = { arashiyama: "Set to what happened: we left Kyoto at 12:35. Lunch orders stop at 14:00 and the exchange counter shuts at 19:00.", ridge: "We left half an hour late. The timed ticket at 17:00 is the wall everything else leans on.", walk: "Set to what happened: about eighty minutes behind. Eight kilometres one way, four buses back a day, the last at 16:42.", fuji: "The mountain is clearest early. If it hides, the ponds and the lit maples don't need it. We climbed the pagoda anyway, dropped the ponds, and took the rest slowly." }[d.id];
    $("dayCard").innerHTML = r.ok ? `<ol>${r.list.map(s => `<li><time class="num">${hm(s.s)}</time><div><b>${s.it.n}</b><br><small>until ${hm(s.e)}${s.it.open && s.s === s.it.open ? ", fixed or opening time" : s.it.last - s.s <= 30 ? `, last entry ${hm(s.it.last)}` : ""}${s.it.note ? ". " + s.it.note : ""}</small></div>${s.it.cash ? "<em>cash</em>" : "<span></span>"}</li>`).join("")}</ol>` +
      (r.cut.length ? `<div class="cut">${r.cut.map(c => `<div><s>${c.n}</s> <small>${c.hid && !c.val ? "needs the mountain" : c.open ? `last entry ${hm(c.last)}` : "no time left for it"}</small></div>`).join("")}</div>` : `<p style="margin-top:14px;font-weight:700">Nothing cut.</p>`) : `<h3>Don't start this one</h3><p style="margin-top:8px">${r.fallback}</p>`;
  }
  $("days").onclick = e => { const id = e.target.dataset.d; if (!id) return; S.day = id; $("late").value = { arashiyama: 290, ridge: 30, walk: 80, fuji: 0 }[id]; $("sky").checked = id === "fuji"; day(); };
  $("late").addEventListener("input", day); $("sky").addEventListener("input", day);

  function fuji() {
    const n = +$("morn").value, p = FUJI[S.mo] / 100; $("mornOut").textContent = n; $("odd").textContent = Math.round(odds(p, n) * 100) + "%";
    $("oddT").textContent = `chance of at least one clear view in ${n} ${S.mo} ${n > 1 ? "mornings" : "morning"}. One morning gives ${Math.round(p * 100)}%.`;
    $("mos").innerHTML = Object.entries(FUJI).map(([m, v]) => `<button type="button" data-m="${m}" aria-pressed="${m === S.mo}" aria-label="${m}, ${v}% of mornings"><i style="height:${v * 1.25}%"></i>${m[0]}</button>`).join("");
  }
  $("mos").onclick = e => { const b = e.target.closest("button"); if (b) { S.mo = b.dataset.m; fuji(); } }; $("morn").addEventListener("input", fuji);

  const yen = n => (n < 0 ? "\u2212" : "") + "\u00a5" + Math.round(Math.abs(n)).toLocaleString("en-US"), T = tally(LEDGER), top = Math.max(...T.map(x => x.b));
  $("ledger").innerHTML = `<div class="le hd"><span>Date</span><span></span><span class="v">Change</span><span class="b">In hand</span></div>` + T.map(x => {
    const sub = [x.usd && `$${x.usd} at ${x.rate}`, x.back && "worked back", x.est && "estimate"].filter(Boolean).join(", ");
    return `<div class="le ${x.est ? "est" : ""} ${x.b < 5000 ? "low" : ""}"><span>${x.d}</span><b>${x.n}${sub ? `<small>${sub}</small>` : ""}</b><span class="v ${x.v > 0 ? "plus" : ""}">${x.v > 0 ? "+" : "\u2212"}${yen(Math.abs(x.v))}</span><span class="b">${yen(x.b)}</span><div class="m"><i style="width:${Math.max(1, x.b / top * 100)}%"></i></div></div>`; }).join("");
  $("pre").innerHTML = PREPAID.map(([n, p]) => `<div><span>${n}</span><span class="num">${Math.round(p)}%</span><i style="width:${p / PREPAID[0][1] * 100}%"></i></div>`).join("");
  function cash() {
    const x = +$("usd").value, r = early(MOUNTAIN, x), cost = x * (153.75 - 145); $("usdN").textContent = "$" + x.toLocaleString("en-US");
    $("usdT").innerHTML = r.dry ? `Cash runs out on ${r.dry}<small>${yen(r.short)} short, in a place with no good exchange.${x === 500 ? " This is what we did. The 140 machine covered the gap." : ""}</small>` : `Gets to Kyoto with ${yen(r.left)}<small>Costs ${yen(cost)} against waiting for the Kyoto counter.</small>`;
  }
  $("usd").addEventListener("input", cash); cash();
  $("strip").innerHTML = TRIP.map(t => `<div>${t.f ? `<i class="f">${t.f}</i>` : "<span></span>"}<b><span>${t.d}</span>${t.at}</b>${t.q ? `<i class="q">${t.q}</i>` : "<span></span>"}</div>`).join("");

  $("log").innerHTML = [
    ["Before", "October, built around Hokkaido. Then the forecast ranges came out, place by place.", "Moved to 6 to 19 November. Out of Kyoto before its crush starts on the 22nd."],
    ["Before", "Akita was the quietest option, and a dead end: about nine hours across the country to reach Kyoto.", "Kurobe Gorge instead, on a straight line west. Its railway had reopened on 1 October after two years shut."],
    ["8 Nov", "The gorge train only had seats at 12:09.", "Spent the day before by the sea at Uozu, and kept the gorge day for the gorge."],
    ["10 Nov", "Five village names on the map, and a fair question: aren\u2019t they all the same?", "Three are real villages. Paired Shirakawa-go with Ainokura, a hamlet of about twenty houses."],
    ["11 Nov", "Eighty minutes behind at the start of the Nakasendo, with one bus home that still worked.", "Set 13:00 as the latest time to be walking. Walked all eight kilometres and caught the 16:42."],
    ["13 Nov", "Left thirty minutes late for Kurama.", "Changed nothing. Forty minutes of slack were already in the day."],
    ["15 Nov", "Left for Arashiyama at 12:35, half a day late.", "Straight to the temple lunch, in time for last orders. Gave up Otagi."],
    ["16 Nov", "One more look at the timetable found a train that reached the lake by 11:50. The coaches it met were full.", "Went later and got in at about 15:00, with ninety minutes of light. Fuji was out."],
    ["17 Nov", "Fuji hidden, on the day kept for it.", "Climbed to Chureito and went to Oishi Park anyway. Dropped the ponds and took the rest of the day slowly."],
    ["18 Nov", "Coach to Narita at 13:10, with the morning left empty on purpose.", "Fuji again. The temple town by the airport was dropped."],
  ].map(([d, a, b]) => `<article><b>${d}</b><p>${a}</p><p>${b}</p></article>`).join("");
  $("dishes").innerHTML = DISHES.map(d => `<div><b>${d.n}</b><span class="${d.fish ? "bad" : ""}">${d.fish || "Safe by default"}</span></div>`).join("");
  $("copy").onclick = async e => { try { await navigator.clipboard.writeText("かつおだしも入っていますか"); e.target.textContent = "Copied"; } catch { e.target.textContent = "Select the text above to copy"; } };

  const ck = runChecks(), good = ck.filter(c => c.ok).length;
  $("ckT").textContent = `${good} of ${ck.length} checks pass`;
  $("checks").innerHTML = ck.map(c => `<div><svg viewBox="0 0 24 24" role="img" aria-label="${c.ok ? "Pass" : "Fail"}"><circle cx="12" cy="12" r="11" fill="var(${c.ok ? "--leaf" : "--maple"})"/><path d="${c.ok ? "M7 12.5l3.4 3.4L17 9" : "M8 8l8 8M16 8l-8 8"}" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><div style="display:block;border:0;padding:0"><b>${c.what}</b><small>${c.why}. Now: ${c.got}.</small></div></div>`).join("");
  reopen(); draw(); day(); fuji();

  // Claude turns a sentence into settings. Every value is clamped here before the planner sees it.
  (async () => {
    const sample = await window.claude?.use?.("sample"); let read = sample && (q => sample.json(askPrompt(q, BASES)));
    if (!read && site) { const on = await fetch("api/ask").then(r => r.ok ? r.json() : null).catch(() => null); if (on?.on) read = async q => { const r = await fetch("api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ note: q }) }); if (!r.ok) throw { code: r.status === 429 ? "rate_limited" : "failed" }; return r.json(); }; }
    if (!read) return; $("talk").hidden = false;
    $("askGo").onclick = async () => {
      const q = $("ask").value.trim(); if (!q) return $("ask").focus();
      $("askGo").disabled = true; $("askOut").textContent = "Reading it.";
      try {
        const r = await read(q);
        const c = (v, a, z, d) => Number.isFinite(+v) && v !== null ? Math.max(a, Math.min(z, +v)) : d, ids = a => (Array.isArray(a) ? a : []).filter(x => BASES.some(b => b.id === x));
        KEYS.forEach(k => $("w-" + k).value = c(r[k], 0, 10, 5)); $("nights").value = c(r.nights, 7, 15, 12);
        S.must = new Set(ids(r.must).slice(0, 4)); S.skip = new Set(ids(r.skip).filter(x => !S.must.has(x))); S.pre = "";
        const t = Date.parse(r.start); if (Number.isFinite(t)) $("start").value = Math.max(0, Math.min(33, Math.round((t - SEASON0) / DAY))); else S.wantBest = 1;
        $("askOut").textContent = String(r.reading || "Settings updated.").slice(0, 300); draw();
      } catch (e) { $("askOut").textContent = e?.code === "rate_limited" ? "Too many requests just now. The sliders still work." : "That didn't go through. Set the sliders by hand, or try again."; }
      $("askGo").disabled = false;
    };
  })();
}
