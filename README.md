# Japan autumn planner

Say what you care about and get a route across Honshu, a card for every day, and a way to rebuild the day when it goes wrong.

**[Open the planner](https://devansh-vaghasiya.github.io/japan-autumn-planner/)**

It started as a real trip: three people, 6 to 19 November 2026. We wanted Kyoto, Nara and Fuji, and also Mount Kurama, the Nakasendo on foot and villages without a coach park.

![The trip in photos](docs/trail.png)

![The route planner](docs/route.png)

## What it does

| | |
|---|---|
| **Route** | Set colour, quiet, sights and easy travel. It searches every order of nine bases and picks the nights. Mark a place as a must and it shows what that costs the rest of the trip. |
| **Photo trail** | The trip in 21 photos, joined in the order it happened. Pick one to see it full size, step through the rest, or go to that day. Day cards show their photos whole, never cropped. A new route borrows a photo only for places we actually went. |
| **Balance** | Slide between the famous list and the quiet places next door to it. |
| **Day cards** | A bar showing how the day is spent, then times, what can't move, what to take, cash, the stories behind the places, what a vegetarian can eat, and one phrase to have ready. Print them, or add them to a calendar. |
| **Cost** | What the route on screen will cost, in rupees, dollars or yen. Travel comes from the hours on the route; everything else is a guess you can change. |
| **Spending log** | Type "700+700+8000 shopping" or "changed $300 at 145" and it files the amount, the kind and how you paid. Edit, delete, undo, and see each day against the plan and the notes left in your pocket. |
| **Running late** | Say how late you are. It keeps the tickets and the last bus, and says what to drop. |
| **Fuji** | How many mornings to keep free, from 35 years of daily records. |
| **Cash** | How much to change at the airport before two weeks of places that want notes. |

![A day card](docs/card.png)

## Where Claude is, and where it isn't

The trip was planned in one long chat with Claude: about 930 messages between us, some of them from a platform with a train coming. The page keeps what worked about that and fixes what didn't.

**Claude reads one sentence and fills in the sliders.** "Ten nights with my parents, we hate crowds" becomes settings, and each is clamped to a legal value before use. It is never asked for a time, a price or a route.

**Plain code decides everything else**, reading your spending included. A wrong train time looks exactly like a right one, and in the chat that happened more than once:

| What the chat said | What was true | How it surfaced |
|---|---|---|
| Only the trains at seven minutes past stop at Mishima | Hikari 640 does too, and reaches the lake two hours sooner | I asked about that train by number |
| Then take the 07:51 | The coaches it met were full | I tried to book |
| Parking at Shirakawa-go is ¥1,000 | It had doubled a year earlier | It was checked again the night before |
| Put the motorway toll in the cash column | The car's toll card pays it | I asked, "Isn't the toll part of ETC card?" |
| $300 changed so far | $500 | I remembered an exchange the ledger had missed. It is why there is now a log |

So each of those kinds of decision is now a rule with a test, and the tests run every time the page opens.

## Choices, and what they cost

| Choice | Instead of | What it costs |
|---|---|---|
| Search every route exactly | Asking a model for an itinerary | Only nine bases, scored by hand |
| Show the scores and let you move them | Hiding them in a recommendation | "Quiet" and "sights" are my judgement, and you may disagree |
| List what didn't fit | Squeezing it in | Some days look emptier than a guidebook's |
| Put the route in the link and the log in the browser | Accounts and a database | The log stays on one device. Save a copy to move it |
| Published times for the days we travelled | A live timetable feed | Check every train and opening hour before you book |
| Treat mornings at Fuji as independent | Modelling the weather | Cloudy days cluster, so real odds are a little lower |

## Run it

No build step and no dependencies.

```
npm start     # opens a local server
npm test      # the trip's decisions, plus 2,160 routes turned into day cards
```

**Host it.** Any static host works, GitHub Pages included. The one-sentence box stays hidden there, because it needs a server to hold a key.

**Turn on the box.** Import the repo into Vercel and set `ANTHROPIC_API_KEY`. `api/ask.js` limits each visitor to 12 requests an hour, but that is per server instance, so set a spend limit on the key as well.

## Files

| | |
|---|---|
| `src/data.js` | Places, leaf dates, travel hours, the cash ledger |
| `src/cards.js` | The fourteen day cards, and notes for every other stop |
| `src/about.js` | Stories, food notes and phrases, for our days and for any other route |
| `src/engine.js` | Route search, day builder, late-start rebuild, calendar file |
| `src/money.js` | Trip cost, and the spending log |
| `src/photos.js`, `photos/` | The trail, its captions and layout |
| `src/checks.js` | Decisions from the trip, as tests |
| `src/prompt.js` | The only prompt |
| `src/app.js`, `index.html` | The page |
| `api/ask.js` | The optional server call |

## Sources

Leaf dates: Japan Meteorological Corporation, first 2026 forecast. Fuji: Fuji City's daily 8 am record, 1991 to 2025. Coastline: Natural Earth. Travel hours are rounded planning estimates. Names of hotels, booking references and personal details are left out, and the last four lines of the ledger are estimates, marked as such.

Written with Claude, the way the trip was planned. The code is under the MIT licence. The photos are mine and are not: please ask before using them.

Devansh Vaghasiya, December 2026
