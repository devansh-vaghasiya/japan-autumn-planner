// Everything the planner knows. Facts carry a source; judgements are marked as judgements.
const DAY = 864e5, SEASON0 = Date.UTC(2026, 9, 28);            // season day 0 = 28 Oct 2026
const sd = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - SEASON0) / DAY);

// win: viewing window from the Japan Meteorological Corporation's first 2026 forecast (published Sept 2026).
// quiet, pull: 0-10. depth: nights before a place starts to repeat itself. All three are our judgement; change them and the route changes.
const BASES = [
  { id: "akita",    name: "Lake Tazawa, Akita",       short: "Akita",      lon: 140.73, lat: 39.72, win: [sd(10,31), sd(11,9)],  quiet: 9, pull: 7, depth: 3, what: "Dakigaeri Valley, Nyuto hot springs" },
  { id: "nikko",    name: "Nikko",                    short: "Nikko",      lon: 139.60, lat: 36.75, win: [sd(11,3),  sd(11,17)], quiet: 3, pull: 7, depth: 2, busy: 1, what: "Toshogu in the cedar forest" },
  { id: "kurobe",   name: "Kurobe Gorge, Toyama",     short: "Kurobe",     lon: 137.58, lat: 36.86, win: [sd(11,5),  sd(11,23)], quiet: 6, pull: 9, depth: 2, what: "Open-sided gorge railway, Toyama Bay" },
  { id: "takayama", name: "Takayama, Shirakawa-go",   short: "Takayama",   lon: 137.25, lat: 36.14, win: [sd(10,31), sd(11,13)], quiet: 5, pull: 8, depth: 2, busy: 1, what: "Thatched villages, Ainokura" },
  { id: "kiso",     name: "Kiso Valley",              short: "Kiso",       lon: 137.57, lat: 35.53, win: null,                    quiet: 8, pull: 7, depth: 1, what: "Walk the Nakasendo, Magome to Tsumago" },
  { id: "kanazawa", name: "Kanazawa",                 short: "Kanazawa",   lon: 136.66, lat: 36.56, win: [sd(11,19), sd(12,2)],  quiet: 4, pull: 7, depth: 2, what: "Kenrokuen garden, samurai quarter" },
  { id: "kyoto",    name: "Kyoto, with Nara",         short: "Kyoto",      lon: 135.76, lat: 35.01, win: [sd(11,22), sd(12,7)],  early: sd(11,13), quiet: 4, pull: 10, depth: 4, busy: 1, what: "Arashiyama; Nara turns nine days earlier" },
  { id: "koyasan",  name: "Koyasan",                  short: "Koyasan",    lon: 135.58, lat: 34.21, win: [sd(11,1),  sd(11,12)], quiet: 7, pull: 7, depth: 1, what: "Temple lodging, Okunoin cedars" },
  { id: "fuji",     name: "Lake Kawaguchi, Mt Fuji",  short: "Fuji",       lon: 138.77, lat: 35.50, win: [sd(11,13), sd(11,21)], quiet: 4, pull: 9, depth: 2, busy: 1, sky: true, what: "Maple corridor, the mountain if it shows" },
];
const GATE = { id: "gate", name: "Narita", lon: 140.39, lat: 35.77 };

// Door-to-door hours, rounded. Row order = BASES, last column = Narita. Planning estimates; check a timetable before booking.
const HOURS = {
  akita:    [0,   4.2, 5.0, 6.5, 7.0, 5.5, 6.5, 9.0, 6.5, 4.2],
  nikko:    [4.2, 0,   4.0, 6.0, 5.5, 4.5, 4.2, 6.5, 4.5, 3.3],
  kurobe:   [5.0, 4.0, 0,   2.3, 4.0, 1.2, 2.8, 5.2, 5.5, 4.5],
  takayama: [6.5, 6.0, 2.3, 0,   1.6, 2.2, 3.8, 6.0, 5.5, 5.5],
  kiso:     [7.0, 5.5, 4.0, 1.6, 0,   4.0, 2.5, 5.0, 4.5, 5.0],
  kanazawa: [5.5, 4.5, 1.2, 2.2, 4.0, 0,   2.3, 4.8, 6.0, 4.5],
  kyoto:    [6.5, 4.2, 2.8, 3.8, 2.5, 2.3, 0,   2.7, 4.0, 3.8],
  koyasan:  [9.0, 6.5, 5.2, 6.0, 5.0, 4.8, 2.7, 0,   6.5, 6.0],
  fuji:     [6.5, 4.5, 5.5, 5.5, 4.5, 6.0, 4.0, 6.5, 0,   3.4],
};

// Half-days at each base. f: on everyone's list. q: what most visitors to the same place leave out.
const STOPS = {
  akita:    { f: [["Kakunodate samurai street", 1]], q: [["Dakigaeri Valley on foot", 1], ["Nyuto's mountain baths", 2], ["Lake Tazawa shore", 1]] },
  nikko:    { f: [["Toshogu shrine", 1], ["Kegon Falls", 1]], q: [["Kanmangafuchi's stone figures", 1], ["The old cedar avenue", 1]] },
  kurobe:   { f: [["Kurobe Gorge railway", 2]], q: [["Uozu seafront, Tateyama across the bay", 1], ["Kamiichi's cliff temple", 1]] },
  takayama: { f: [["Shirakawa-go, the famous village", 1], ["Takayama old town", 1]], q: [["Ainokura, twenty thatched houses", 1], ["Higashiyama temple walk", 1]] },
  kiso:     { f: [["Magome's stone slope", 1]], q: [["The Nakasendo on foot, 8 km", 1]] },
  kanazawa: { f: [["Kenrokuen garden", 1], ["Higashi Chaya teahouses", 1]], q: [["Utatsuyama's hill temples", 1]] },
  kyoto:    { f: [["Arashiyama", 2], ["Nara, Todai-ji and the deer", 2], ["Gion after dark", 1], ["teamLab", 1], ["Fushimi Inari", 1]], q: [["Mount Kurama and Kibune", 2], ["Nara's forest path to Nigatsu-do", 1], ["Otagi's 1,200 stone faces", 1]] },
  koyasan:  { f: [["Okunoin by lantern", 1]], q: [["Dawn service at a temple lodging", 1], ["The old pilgrims' trail", 1]] },
  fuji:     { f: [["Maple corridor, lit", 1], ["Chureito pagoda", 1], ["Oishi Park", 1]], q: [["A slow day by the lake", 2]] },
};

// The fourteen days as they went. f and q as above.
const TRIP = [
  { d: 6, at: "Narita" }, { d: 7, at: "Uozu", q: "The seafront at dusk" }, { d: 8, at: "Kurobe", f: "Gorge railway, 12:09 up" }, { d: 9, at: "Takayama", f: "The old town" },
  { d: 10, at: "Hida", f: "Shirakawa-go", q: "Ainokura\u2019s twenty houses" }, { d: 11, at: "Kiso", q: "Nakasendo, 8 km on foot" }, { d: 12, at: "Kyoto", f: "Into the city" }, { d: 13, at: "Kyoto", f: "teamLab at 17:00", q: "Mount Kurama and Kibune" },
  { d: 14, at: "Nara", f: "Todai-ji, the deer, Fushimi Inari" }, { d: 15, at: "Kyoto", f: "Arashiyama temple lunch" }, { d: 16, at: "Fuji", f: "Fuji out; maples lit" }, { d: 17, at: "Fuji", f: "Chureito, Oishi Park", q: "Slow hours on the shore" }, { d: 18, at: "Fuji", f: "Fuji again, then the coach" }, { d: 19, at: "Home" } ];

// Cash, for three people, in yen. usd and rate where dollars were changed. Kept in the chat as it happened.
const LEDGER = [
  { d: "6 Nov",     n: "Changed at Narita", usd: 200, rate: 145 },
  { d: "6 Nov",     n: "Three transit cards loaded, and the evening", out: 13180 },
  { d: "7 Nov",     n: "Changed at Narita", usd: 300, rate: 145 },
  { d: "7 Nov",     n: "Lunch, groceries, a notebook", out: 5050 },
  { d: "8 Nov",     n: "Gorge day. Dinner was 11,400 of it", out: 22310 },
  { d: "9\u201310 Nov", n: "Takayama and the villages", out: 29960, back: 1 },
  { d: "10 Nov",    n: "Changed at a machine in Takayama", usd: 300, rate: 140 },
  { d: "12 Nov",    n: "Changed at a counter by Kyoto Station", usd: 800, rate: 153.75 },
  { d: "11\u201312 Nov", n: "The Nakasendo, trains to Kyoto, three pairs of shoes", out: 102000 },
  { d: "12 Nov",    n: "Gyoza, then Uniqlo", out: 16800 },
  { d: "12 Nov",    n: "Changed again, same rate", usd: 300, rate: 153.75 },
  { d: "12 Nov",    n: "Notes counted, more than the tally said", out: -5675, back: 1 },
  { d: "13 Nov",    n: "Kurama, and some shopping", out: 9400 },
  { d: "13\u201315 Nov", n: "teamLab, Nara, Arashiyama", out: 56600, back: 1 },
  { d: "15 Nov",    n: "Changed before leaving Kyoto", usd: 200, rate: 154, est: 1 },
  { d: "16 Nov",    n: "To the lake: transit cards, lockers, food", out: 20000, est: 1 },
  { d: "17 Nov",    n: "Lake day", out: 11900, est: 1 },
  { d: "18\u201319 Nov", n: "Last lunch, Narita, breakfast", out: 14900, est: 1 } ];
// back: worked back from the notes in hand. est: the plan for that day, not a record.
const MOUNTAIN = [["6 Nov", 13180], ["7 Nov", 5050], ["8 Nov", 22310], ["10 Nov", 29960], ["11 Nov", 14600]];   // spend before Kyoto; the 11th is the planned figure
// Whole trip without shopping, as shares, after points. The last line is what remains once the booked items are taken off the total.
const PREPAID = [["Flights, after points", 34], ["Food, tickets and transport on the ground", 26], ["Thirteen nights", 25], ["Car, five days", 8], ["Trains and coach booked ahead, visas, permits", 6]];

// Share of days the whole mountain was visible at 8 am, 1991-2025. Fuji City observation record.
const FUJI = { Jan: 60.0, Feb: 52.6, Mar: 40.7, Apr: 36.3, May: 30.2, Jun: 12.4, Jul: 9.9, Aug: 14.6, Sep: 27.2, Oct: 41.1, Nov: 53.9, Dec: 61.7 };
const FUJI_YEAR = 36.6;

// at: [branch, minutes from the hub]. last: latest start. val: how much we wanted it. am: value once the morning has gone.
const DAYS = [
  { id: "ridge", date: "13 Nov", name: "Kurama and Kibune", hub: "Demachiyanagi station", leave: 470, lead: 25, end: 1290,
    items: [
      { n: "Kurama temple, cable car up", at: ["north", 35], dur: 70, open: 540, last: 960, val: 8, seq: 0 },
      { n: "Ridge trail to Kibune", at: ["north", 40], dur: 75, last: 840, val: 5, seq: 1, note: "Roots and stone. Skip it when wet." },
      { n: "Kifune shrine steps", at: ["north", 45], dur: 40, last: 1020, val: 8, seq: 2 },
      { n: "Lunch in Kibune", at: ["north", 45], dur: 55, open: 660, last: 840, val: 7, seq: 2, cash: 1 },
      { n: "Shimogamo forest shrine", at: ["north", 5], dur: 35, last: 990, val: 2 },
      { n: "teamLab, timed ticket", at: ["south", 30], dur: 90, open: 1020, last: 1020, val: 20, must: 1 } ] },
  { id: "walk", date: "11 Nov", name: "The Nakasendo, on foot", hub: "Magome", leave: 630, lead: 0, end: 1290,
    items: [
      { n: "Magome's stone slope", at: ["trail", 0], dur: 40, last: 960, val: 4, seq: 0 },
      { n: "Teahouse at the pass", at: ["trail", 45], dur: 15, last: 930, val: 5, seq: 1, cash: 1 },
      { n: "Odaki and Medaki falls", at: ["trail", 95], dur: 20, last: 960, val: 4, seq: 2 },
      { n: "Tsumago post town", at: ["trail", 165], dur: 40, last: 1000, val: 7, seq: 3 },
      { n: "Gohei-mochi, late lunch", at: ["trail", 165], dur: 30, last: 960, val: 5, seq: 4, cash: 1 },
      { n: "Last bus back to Magome", at: ["trail", 165], dur: 28, last: 1002, open: 1002, val: 30, must: 1, seq: 5, cash: 1, drop: 1 } ],
    fallback: "Too late to walk it and still catch the 16:42, the last bus. Drive to Tsumago in 25 minutes and walk a flat stretch out and back." },
  { id: "arashiyama", date: "15 Nov", name: "Arashiyama", hub: "Saga-Arashiyama station", leave: 465, lead: 17, end: 1290,
    items: [
      { n: "Bamboo grove", at: ["west", 15], dur: 25, last: 1010, val: 6, am: 4, amBy: 570 },
      { n: "Otagi's 1,200 stone faces", at: ["west", 35], dur: 45, open: 480, last: 960, val: 3, cash: 1 },
      { n: "Okochi Sanso villa and tea", at: ["west", 20], dur: 50, open: 540, last: 990, val: 6, cash: 1 },
      { n: "Temple lunch at Shigetsu", at: ["west", 10], dur: 60, open: 660, last: 840, val: 20, must: 1 },
      { n: "Tenryu-ji pond garden", at: ["west", 10], dur: 35, open: 510, last: 1000, val: 7, cash: 1 },
      { n: "Change money, Kyoto Station", at: ["east", 40], dur: 20, last: 1130, val: 20, must: 1, note: "Last good rate before Fuji and Narita." } ] },
  { id: "fuji", date: "17 Nov", name: "Lake Kawaguchi", hub: "Kawaguchiko station", leave: 495, lead: 0, end: 1290, sky: true,
    items: [
      { n: "Chureito pagoda, 398 steps", at: ["rail", 25], dur: 60, last: 990, val: 9, am: 4, amBy: 660, view: 0 },
      { n: "Oishi Park across the water", at: ["north", 30], dur: 45, last: 990, val: 8, am: 4, amBy: 660, view: 3 },
      { n: "Oshino Hakkai ponds, soba lunch", at: ["south", 30], dur: 100, last: 930, val: 7, cash: 1 },
      { n: "Tenjo ropeway", at: ["town", 8], dur: 45, last: 970, val: 5, view: 0 },
      { n: "Lake shore on foot", at: ["town", 10], dur: 50, last: 1000, val: 4 },
      { n: "Maple corridor, lit", at: ["north", 25], dur: 50, open: 1000, last: 1220, val: 9 } ] },
];

// 16 Nov, Kyoto to Mishima. Times as published for that date. full: no seats left when we went to book.
const TRAINS = [
  { n: "Hikari 640", dep: 471, mishima: 597 }, { n: "Kodama 808", dep: 490, mishima: 649 },
  { n: "Hikari 638", dep: 507, mishima: null }, { n: "Hikari 700", dep: 547, mishima: 657 }, { n: "Kodama 812", dep: 550, mishima: 709 } ];
const COACHES = [{ dep: 620, arr: 710, full: 1 }, { dep: 680, arr: 770, full: 1 }, { dep: 740, arr: 830 }];

const DISHES = [
  { n: "Vegetable soba, hot", fish: "Broth is bonito stock", ask: 1 }, { n: "Zaru soba, cold", fish: "Dipping sauce is bonito stock", ask: 1 },
  { n: "Miso soup", fish: "Usually bonito or sardine stock", ask: 1 }, { n: "Agedashi tofu", fish: "Sits in bonito broth", ask: 1 },
  { n: "Okonomiyaki", fish: "Bonito flakes on top", ask: 1 }, { n: "Temple cuisine (shojin ryori)", fish: null },
  { n: "Kelp or plum onigiri", fish: null }, { n: "Inari sushi", fish: "Pouch often simmered in bonito stock", ask: 1 }, { n: "Kappa maki", fish: null } ];

if (typeof module !== "undefined") module.exports = { STOPS, TRIP, LEDGER, MOUNTAIN, PREPAID, BASES, GATE, HOURS, FUJI, FUJI_YEAR, DAYS, TRAINS, COACHES, DISHES, sd, SEASON0, DAY };
