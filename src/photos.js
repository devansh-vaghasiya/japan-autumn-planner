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
  { n: "Uozu and Kurobe", on: "7 and 8 Nov", by: "Bullet train from Tokyo", h: 134, at: [["uozu", 0, 12, 41, -3], ["temple", 47, 0, 52, 2], ["aqueduct", 0, 72, 52, 2], ["bridge", 56, 68, 44, -2]] },
  { n: "Takayama and the villages", on: "9 and 10 Nov", by: "By car, down the Hida valley", h: 134, at: [["pagoda", 0, 0, 47, 2], ["daifuku", 54, 9, 41, -3], ["house", 50, 70, 50, 2], ["viewpoint", 0, 66, 46, -2]] },
  { n: "The Nakasendo", on: "11 Nov", by: "By car, then eight kilometres on foot", h: 134, at: [["parfait", 2, 4, 36, -2], ["march", 45, 0, 55, 2], ["trail", 47, 57, 50, -2], ["shiba", 3, 67, 36, 3]] },
  { n: "Kyoto and Nara", on: "12 to 15 Nov", by: "Two trains west", wide: 1, h: 62, mh: 214, at: [["kurama", 73, 1, 27, 2], ["deer", 43, 0, 27, -2], ["inari", 66, 32, 24, 2], ["pilgrim", 37, 28, 23, -2], ["leaves", 4, 15, 30, 3]],
    m: { kurama: [44, 0, 56], deer: [0, 36, 46], inari: [48, 72, 52], pilgrim: [0, 92, 44], leaves: [30, 148, 54] } },
  { n: "Mount Fuji", on: "16 to 18 Nov", by: "Bullet train, then a coach over the pass", h: 136, at: [["cone", 64, 0, 34, 3], ["lake", 55, 66, 45, -2], ["fuji", 0, 6, 57, -1], ["ramen", 4, 97, 42, 2]] },
];
// A photo for a day card: ours by date, or for a new route, a stop on it that we have been to.
const DAYSHOT = { 7: "uozu", 8: "rails", 9: "pagoda", 10: "house", 11: "trail", 13: "steps", 14: "inari", 15: "leaves", 17: "cone", 18: "fuji" };
const SEEN = [[/Kurobe Gorge/, "rails"], [/Nakasendo/, "trail"], [/Shirakawa-go/, "viewpoint"], [/Ainokura/, "house"], [/Kurama/, "steps"], [/Todai-ji and the deer/, "deer"], [/Fushimi Inari/, "inari"], [/Arashiyama/, "leaves"], [/Uozu/, "uozu"], [/Takayama old town/, "pagoda"], [/slow day by the lake/, "lake"], [/cliff temple/, "temple"]];
const shotFor = c => c.d ? DAYSHOT[c.d] : (SEEN.find(([re]) => c.rows.some(r => re.test(r.n))) || [])[1];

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
if (typeof module !== "undefined") module.exports = { SHOTS, LEGS, DAYSHOT, SEEN, shotFor };
