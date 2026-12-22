// Photos from the trip. Taken by Devansh Vaghasiya, 7 to 18 November 2026.
// x, y and w place each one inside its leg, as a share of the leg's width; r tilts it. The third list is the phone layout where it differs.
const SHOTS = {
  uozu: { d: 7, s: "680/766", cap: "Uozu, on the Sea of Japan", alt: "Wet pavement and a tall wooden sign in Uozu under a clearing sky" },
  temple: { d: 8, s: "680/653", cap: "Nissekiji, a temple in the rock", alt: "Temple yard with moss-covered stone lanterns, a yellow ginkgo and drifting incense smoke" },
  aqueduct: { d: 8, s: "680/635", cap: "The old water bridge", alt: "Weathered concrete arch bridge across a gorge full of orange trees" },
  bridge: { d: 8, s: "680/542", cap: "Unazuki, where the train starts", alt: "Pink steel bridge over a turquoise river" },
  rails: { d: 8, s: "680/490", cap: "The line up the gorge", alt: "Narrow railway tracks beside a turquoise river and autumn trees" },
  pagoda: { d: 9, s: "680/743", cap: "Kokubunji pagoda, Takayama", alt: "Pagoda roof behind red and orange maple branches" },
  daifuku: { d: 9, s: "680/730", cap: "Fruit wrapped in mochi", alt: "Kiwi, strawberry and orange mochi, cut open, in a wooden boat" },
  house: { d: 10, s: "680/584", cap: "A roof built for snow", alt: "Steep thatched farmhouse under a heavy sky" },
  viewpoint: { d: 10, s: "680/475", cap: "Shirakawa-go from above", alt: "Village of thatched roofs in a valley between autumn hills" },
  parfait: { d: 11, s: "577/780", cap: "Chestnut first, then walk", alt: "Chestnut parfait held up on a stone-paved street" },
  march: { d: 11, s: "680/522", cap: "A lord on the move, 1843", alt: "Old print of a lord's procession, rows of men with spears, boxes and horses" },
  trail: { d: 11, s: "665/780", cap: "Magome to Tsumago, on foot", alt: "Wooden walkway through yellow maples above a stream" },
  shiba: { d: 11, s: "540/780", cap: "Met on the way", alt: "Shiba dog in a red harness looking up, with orange-laced shoes below" },
  kurama: { d: 13, s: "680/671", cap: "Kurama, before the climb", alt: "Stone steps and red lanterns under maples, with a mountain behind" },
  steps: { d: 13, s: "680/508", cap: "Up to Kurama-dera", alt: "Red lanterns beside stone temple steps" },
  deer: { d: 14, s: "680/499", cap: "Nara, and its residents", alt: "Six deer on a path in Nara" },
  inari: { d: 14, s: "680/689", cap: "Fushimi Inari on the way back", alt: "Rows of orange torii gates over stone steps" },
  pilgrim: { d: 15, s: "680/725", cap: "Rain in Arashiyama", alt: "Stone pilgrim and six small statues in red cloths on a wet street corner" },
  leaves: { d: 15, s: "680/580", cap: "A ring of maple leaves", alt: "Seven maple leaves, from yellow to purple, laid in a circle" },
  cone: { d: 17, s: "543/780", cap: "No Fuji, so ice cream", alt: "Two-tone soft serve in a black cone" },
  lake: { d: 18, s: "680/671", cap: "Last morning, Kawaguchiko", alt: "Lakeside path under scarlet maples, with swan boats" },
  fuji: { d: 18, s: "585/780", cap: "And there it was", alt: "Snow-topped Mount Fuji framed by red maple leaves, across the lake" },
  ramen: { d: 18, s: "680/593", cap: "Vegan ramen, then the coach", alt: "Bowl of spicy sesame ramen" },
};
const LEGS = [
  { n: "Uozu and Kurobe", on: "7 and 8 Nov", by: "Bullet train from Tokyo", h: 138, at: [["uozu", 0, 10, 41, -3], ["temple", 47, 0, 52, 2], ["aqueduct", 0, 77, 52, 2], ["bridge", 56, 73, 44, -2]] },
  { n: "Takayama and the villages", on: "9 and 10 Nov", by: "By car, down the Hida valley", h: 138, at: [["pagoda", 0, 0, 46, 2], ["daifuku", 54, 7, 41, -3], ["house", 52, 77, 48, 2], ["viewpoint", 0, 75, 46, -2]] },
  { n: "The Nakasendo", on: "11 Nov", by: "By car, then eight kilometres on foot", h: 138, at: [["parfait", 2, 3, 36, -2], ["march", 45, 0, 55, 2], ["trail", 47, 60, 50, -2], ["shiba", 3, 73, 36, 3]] },
  { n: "Kyoto and Nara", on: "12 to 15 Nov", by: "Two trains west", wide: 1, h: 62, mh: 214, at: [["kurama", 73, 1, 27, 2], ["deer", 43, 0, 27, -2], ["inari", 66, 32, 24, 2], ["pilgrim", 37, 28, 23, -2], ["leaves", 4, 15, 30, 3]],
    m: { kurama: [44, 0, 56], deer: [0, 36, 46], inari: [48, 72, 52], pilgrim: [0, 92, 44], leaves: [30, 148, 54] } },
  { n: "Mount Fuji", on: "16 to 18 Nov", by: "Bullet train, then a coach over the pass", h: 142, at: [["cone", 63, 0, 35, 3], ["lake", 60, 73, 40, -2], ["fuji", 0, 4, 55, -1], ["ramen", 6, 101, 42, 2]] },
];
// Photos for a day card: ours by date, or for a new route, stops on it that we have been to.
const DAYSHOT = { 7: "uozu", 8: "rails", 9: "pagoda", 10: "house", 11: "trail", 13: "steps", 14: "inari", 15: "leaves", 17: "cone", 18: "fuji" };      // the one that stands for the day in the PDF
const SEEN = [[/Kurobe Gorge/, "rails"], [/Nakasendo/, "trail"], [/Shirakawa-go/, "viewpoint"], [/Ainokura/, "house"], [/Kurama/, "steps"], [/Todai-ji and the deer/, "deer"], [/Fushimi Inari/, "inari"], [/Arashiyama/, "leaves"], [/Uozu/, "uozu"], [/Takayama old town/, "pagoda"], [/slow day by the lake/, "lake"], [/cliff temple/, "temple"]];
const shotsFor = c => c.d ? Object.keys(SHOTS).filter(k => SHOTS[k].d === c.d) : [...new Set(SEEN.filter(([re]) => c.rows.some(r => re.test(r.n))).map(x => x[1]))].slice(0, 2);
const ratio = k => { const [w, h] = SHOTS[k].s.split("/"); return w / h; };
// Lay a day's photos out so each keeps its own shape: widths follow the shapes, so a row lines up without cropping anything.
function mosaic(keys, pic) {
  const box = (cells, cls = "") => `<div class="mo ${cls}">${cells.map(([g, html]) => `<div style="flex:${g.toFixed(4)} 1 0">${html}</div>`).join("")}</div>`, row = ks => box(ks.map(k => [ratio(k), pic(k)]));
  if (keys.length === 1) return `<div class="one" style="--a:${ratio(keys[0]).toFixed(4)}">${pic(keys[0])}</div>`;
  if (keys.length === 3) { const [a, ...b] = [...keys].sort((x, y) => ratio(x) - ratio(y)), tall = b.reduce((s, k) => s + 1 / ratio(k), 0); return box([[ratio(a) * tall, pic(a)], [1, b.map(pic).join("")]], "tri"); }
  let out = ""; for (let i = 0; i < keys.length; i += 2) out += row(keys.slice(i, i + 2)); return out;
}

// Dotted line through every photo in order, with an arrowhead wherever the trip moved on.
function drawTrail(board) {
  const svg = board.querySelector("svg"), o = board.getBoundingClientRect(), P = [...board.querySelectorAll("[data-shot]")].map(e => { const r = e.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, leg: e.dataset.leg }; });
  svg.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`); let d = "", heads = "";
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)], k = .17;
    const s = `C${b.x + (c.x - a.x) * k} ${b.y + (c.y - a.y) * k} ${c.x - (e.x - b.x) * k} ${c.y - (e.y - b.y) * k} ${c.x} ${c.y}`; d += (i ? "" : `M${b.x} ${b.y}`) + s;
    if (b.leg !== c.leg) heads += `<path d="M${b.x} ${b.y}${s}" class="mv"/>`;
  }
  svg.innerHTML = `<path d="${d}" class="ln"/>${heads}`;
  for (const m of [...svg.querySelectorAll(".mv")]) {      // put the arrow in the open stretch between two photos, not behind one
    const L = m.getTotalLength(), box = [...board.querySelectorAll("[data-shot],h3")].map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left - 9, r.top - o.top - 9, r.right - o.left + 9, r.bottom - o.top + 9]; });
    const free = []; for (let t = 0; t <= 60; t++) { const p = m.getPointAtLength(L * t / 60); if (!box.some(b => p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3])) free.push(t / 60); }
    if (free.length) { const t = free[free.length >> 1], p = m.getPointAtLength(L * t), q = m.getPointAtLength(Math.min(L, L * t + 1)), g = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI; svg.insertAdjacentHTML("beforeend", `<path class="hd" d="M-9 -8L8 0L-9 8" transform="translate(${p.x} ${p.y}) rotate(${g})"/>`); }
    m.remove();
  }
}
if (typeof module !== "undefined") module.exports = { SHOTS, LEGS, DAYSHOT, SEEN, shotsFor, ratio, mosaic };
