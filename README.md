# Consumer Safety Dashboard

Constituent-services dashboard for any House office, with three sections:

- **Recall monitor** — live FDA and CPSC recalls, normalized into one feed
  and flagged for likely relevance to the configured congressional district.
- **District profile** — the district's representative, ACS census
  demographics with distribution charts, and bill-sponsorship trends from
  the congress.gov API.
- **Constituent lookup** — public-facing: a constituent enters their zip
  code and sees active recalls likely affecting products near them (the
  zip is resolved to its congressional district(s) via the bundled Census
  ZCTA data and matched with the same relevance heuristics staff use).

## Configuring your district

Click **Change district** in the header and pick your state/territory and
seat — that's it. Every district's cities, towns, and communities load
automatically from bundled U.S. Census Bureau data. Config is saved in the
browser and encoded in the URL (`?district=TX-38`), so a staffer can bookmark
or share a link that opens pointed at the right district. All 435 districts
plus DC and territorial delegate seats are supported.

### District place data

`src/data/districtCities.json` maps every district to the Census places
(cities, towns, villages, CDPs) whose land lies in it, generated from the
Census Bureau's 119th-Congress district-to-place relationship file by
`scripts/gen-cities.mjs`. Boundary slivers are dropped (a place counts only
if ≥2% of its land or ≥2 km² lies in the district), names shorter than 4
characters are excluded, and matching is word-boundary to limit false flags.
Regenerate after redistricting:

```bash
curl -O https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_place20_natl.txt
node scripts/gen-cities.mjs   # writes districtCities.json
```

## Data sources

- **openFDA enforcement reports** — drugs, food, and medical devices
  (`api.fda.gov/{drug,food,device}/enforcement.json`), fetched in parallel.
  Severity maps from FDA Class I/II/III.
- **CPSC recalls** (`saferproducts.gov/RestWebServices/Recall`) — consumer
  products. Severity is estimated from hazard keywords.
- **Census Reporter** (`api.censusreporter.org`) — latest ACS demographics
  per district (population, income, age, housing, education, poverty,
  income distribution, race/ethnicity). Keyless; the Census Bureau's own
  API now requires a registered key for every request.
- **@unitedstates congress-legislators** (GitHub Pages) — current House
  roster with party, terms, contact info, and portrait images. Public
  domain, keyless.
- **congress.gov API** (`api.congress.gov`) — sponsored/cosponsored
  legislation counts, bills-per-year trend, and recent bills. Requires a
  free key (https://api.congress.gov/sign-up/) that the user pastes into
  the UI; it's stored only in localStorage and sent only to
  api.congress.gov. Everything else works without it.

All of these send `Access-Control-Allow-Origin: *`, so the app calls them
directly from the browser — no backend or proxy required.

### CPSC API quirks (learned the hard way)

- A query with no criteria returns `[]`, not the full dataset — you must send
  a date window.
- `RecallDateEnd` is effectively required and must not be in the future.
- Windows much wider than ~6 months make the backend fail.
- Failures come back as **HTTP 200** with a single sentinel record whose
  title starts with `"Error retrieving Recalls:"`. `fetchCpsc.ts` detects
  this, retries once with a narrower window, then reports the source as down.

## Features

- Category, severity, free-text search, and district-only filters
- **Priority sort** (default): severity-weighted district score ranks
  "district-relevant + high severity" recalls to the top; newest-first also
  available
- **Trend chart** — recalls per month by category (recharts), CVD-validated
  categorical palette
- **Recall density calendar** — day-level heatmap (sequential single-hue
  ramp) of severity-weighted recall volume for spotting seasonal clusters
- **Oversight topic tags** — recalls matching the member's public Oversight
  focus areas (baby/infant products, vaping, heavy metals, children's
  products — edit `src/lib/committee.ts` per office) get an OVERSIGHT chip
  and a dedicated filter, for spotting press-statement candidates
- **Severity provenance badges** — FDA severity is the official Class
  I/II/III; CPSC has no official classification, so its severity shows an
  "EST." badge and the detail view states how it was derived
- **Mobile staffer view** — on phones the charts and tagline collapse so
  the priority-sorted cards load first
- **Recall detail view** — click any title for all fields: firm, zip,
  distribution pattern, remedy, consumer contact, official notice link
- **Staff notes** per recall (localStorage) with NOTE indicator on cards
- Mark recalls as reviewed (localStorage) + hide reviewed
- **"Brief the boss"** — Print brief button renders a print-only summary
  sheet (top 25 by priority, remedies, staff notes) via the browser's
  Save-as-PDF; Copy digest puts a Slack/email-ready text summary on the
  clipboard
- CSV export of the current filtered view (BOM for Excel, formula-injection
  guarded)
- Refresh with last-updated timestamp
- Partial-failure handling: if one source is down, the other still renders
  with a warning banner

## District relevance

Neither API tags recalls by congressional district. `src/lib/district.ts`
flags a recall when any of these hit:

- an affected state matches the district's state,
- the text mentions a district place (word-boundary match against the
  bundled Census place list), or
- the recalling firm's zip — or any 5-digit zip in the text (FDA
  distribution patterns often list them) — falls in the district's ZCTA
  list (`src/data/districtZips.json`, generated by `scripts/gen-zips.mjs`
  from the Census CD-to-ZCTA relationship file).

It's a heuristic — the UI labels it "likely relevant."

## Backend (optional, recommended for real deployments)

The app ships with a thin backend as Cloudflare Pages Functions in
[functions/](functions/). It's optional — served as pure static files the
app detects the missing backend (via `/api/health`) and falls back to
calling the public APIs directly from the browser.

With the backend:

- `/api/congress/*` — authenticated proxy to api.congress.gov. The key
  lives server-side as an encrypted secret (`CONGRESS_API_KEY`) and never
  reaches the browser; one key serves every user with no signup step. A
  strict route allowlist (only the member-legislation endpoints the app
  uses) prevents open-proxy abuse. Responses cached 1 hour.
- `/api/fda/{drug|food|device}` and `/api/cpsc` — cached (30 min) proxies
  for the recall sources. The CPSC endpoint absorbs that API's quirks
  (date-window requirements, sentinel error records, narrow-window retry)
  server-side, so every visitor gets the retry logic and a warm cache.
- `/api/health` — tells the client which mode it's in; when the server
  holds a congress.gov key the key-input UI disappears entirely.

### Deploy (Cloudflare Pages, free tier)

```bash
npx wrangler login
npm run deploy                                  # builds + wrangler pages deploy dist
npx wrangler pages secret put CONGRESS_API_KEY  # paste your api.congress.gov key
```

Or connect the repo in the Cloudflare dashboard (build command
`npm run build`, output `dist`) and set `CONGRESS_API_KEY` as an encrypted
environment variable — functions deploy automatically from `functions/`.

### Local backend dev

```bash
npm run preview:cf         # build + serve dist with functions locally
# optional: echo "CONGRESS_API_KEY=..." > .dev.vars   (gitignored)
```

## Development

```bash
npm install
npm run dev                  # vite dev server (static mode, direct API calls)
npm run lint                 # oxlint
npm run build                # typecheck + production build
npm run typecheck:functions  # typecheck the Pages Functions
```
