// Decisions from the trip, re-run every time the page loads.
const hhmm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
function runChecks() {
  const by = id => BASES.find(b => b.id === id), day = id => DAYS.find(d => d.id === id);
  const names = r => r.list.map(s => s.it.n), has = (r, t) => names(r).some(n => n.includes(t));
  const real = plan(DATA, sd(11, 6), 13, { colour: .8, quiet: .8, sights: .8, pace: .6 }, ["kyoto", "fuji"], ["akita", "nikko", "koyasan"]);
  const late = replan(day("arashiyama"), 290), ridge = replan(day("ridge"), 30), walk = replan(day("walk"), 0), tooLate = replan(day("walk"), 210), cloud = replan(day("fuji"), 0, true);
  const lake = toLake(TRAINS, COACHES, 460), open = toLake(TRAINS, COACHES.filter(c => !c.full), 460), order = real.stops.map(s => s.base.short + " " + s.nights).join(", ");
  const viaAkita = HOURS.akita[9] + HOURS.akita[6], viaKurobe = HOURS.kurobe[9] + HOURS.kurobe[6];
  const kept = tally(LEDGER).filter(x => !x.est), usd = kept.reduce((s, x) => s + (x.usd || 0), 0), e5 = early(MOUNTAIN, 500), hike = replan(day("walk"), 80);
  return [
    ["Kyoto's leaves are not out on 14 November", "City maples start on the 22nd; Nara on the 13th", colour(by("kyoto"), sd(11, 14)) < 1, "colour " + colour(by("kyoto"), sd(11, 14)) + " of 1"],
    ["Akita costs more travel than Kurobe on the way to Kyoto", "The emptiest place on the list was also a dead end", viaAkita > viaKurobe + 2, viaAkita.toFixed(1) + " h against " + viaKurobe.toFixed(1) + " h"],
    ["Without the three places we passed on, it returns the route we took", "Same settings as the button at the top of the page", order === "Kurobe 2, Takayama 2, Kiso 1, Kyoto 4, Fuji 2", order],
    ["Hikari 638 is refused: it runs through Mishima", "A faster train is no use if it doesn't stop", !TRAINS.find(t => t.n === "Hikari 638").mishima && lake.t.n !== "Hikari 638", "uses " + lake.t.n],
    ["On paper, the 07:51 reaches the lake by 11:50", "The first answer was a 13:50 arrival", lake.c.arr === 710, hhmm(lake.t.dep) + " to " + hhmm(lake.c.arr)],
    ["With the early coaches full, it falls back to the 09:10", "The fast train is no use without a seat on the coach", open.t.n === "Kodama 812" && open.c.arr === 830, hhmm(open.t.dep) + " to " + hhmm(open.c.arr)],
    ["Leaving Kyoto at 12:35 still makes lunch before 14:00", "Last orders at the temple kitchen", late.list.some(s => s.it.n.includes("Shigetsu") && s.s <= 840), hhmm(late.list.find(s => s.it.n.includes("Shigetsu")).s)],
    ["The same late start gives up Otagi, not the money exchange", "Two cash-only towns were next", !has(late, "Otagi") && has(late, "Change money"), "cut: " + late.cut.map(c => c.n).join(", ")],
    ["Thirty minutes late to Kurama cuts nothing", "The day had slack, so the answer was to change nothing", ridge.cut.length === 0, ridge.cut.length + " stops cut"],
    ["No Nakasendo plan misses the 16:42 bus", "Past the point of no return, it says drive instead", has(walk, "Last bus") && !tooLate.ok, tooLate.ok ? "walked anyway" : "refused at 14:00"],
    ["Eighty minutes late on the Nakasendo, the walk and the last bus both survive", "What gives is a stroll, not the trail", has(hike, "pass") && has(hike, "Tsumago") && has(hike, "Last bus"), "cut: " + (hike.cut.map(x => x.n).join(", ") || "nothing")],
    ["When Fuji hides, the pagoda climb goes and the ponds stay", "398 steps for half a picture", !has(cloud, "Chureito") && has(cloud, "Oshino"), "cut: " + cloud.cut.map(c => c.n.split(",")[0]).join(", ")],
    ["The cash ledger lands on the last count, \u00a534,000", "Three gaps are worked back and marked; estimates come after", kept[kept.length - 1].b === 34000, "\u00a5" + kept[kept.length - 1].b.toLocaleString("en-US") + " from $" + usd.toLocaleString("en-US")],
    ["Five hundred dollars at the airport runs out on the Nakasendo day", "We were down to \u00a52,000 the night before", e5.dry === "11 Nov", "short by \u00a5" + Math.round(e5.short).toLocaleString("en-US") + " on " + e5.dry],
    ["The log reads a message the way we sent it", "\u201c700+700+8000 shopping\u201d, from Kurama on the 13th", readLine("700+700+8000 shopping").yen === 9400, "\u00a5" + readLine("700+700+8000 shopping").yen.toLocaleString("en-US") + " of " + readLine("700+700+8000 shopping").what.toLowerCase()],
    ["Our first three days, typed into the log, match the notes in hand", "The same total the trip ledger reached another way", sums(sample()).cash === kept.find(x => x.b === 31960)?.b, "\u00a5" + sums(sample()).cash.toLocaleString("en-US")],
  ].map(([what, why, ok, got]) => ({ what, why, ok: !!ok, got }));
}
