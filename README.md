# Consumer Safety Dashboard

Constituent-services dashboard for any House office, with two sections:

- **Recall monitor** — live FDA and CPSC recalls, normalized into one feed
  and flagged for likely relevance to the configured congressional district.
- **District profile** — the district's representative, ACS census
  demographics with distribution charts, and bill-sponsorship trends from
  the congress.gov API.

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

- Category, severity, free-text search, and IL-8-only filters
- Mark recalls as reviewed (persisted in `localStorage`) + hide reviewed
- CSV export of the current filtered view (BOM for Excel, formula-injection
  guarded)
- Refresh with last-updated timestamp
- Partial-failure handling: if one source is down, the other still renders
  with a warning banner

## District relevance

Neither API tags recalls by congressional district. `src/lib/district.ts`
flags a recall when its text mentions a configured district city or its
affected states include the district's state. It's a heuristic — the UI
labels it "likely relevant." City lists are staff-maintained; a starter list
ships for IL-8 (the district this tool was first built for).

## Development

```bash
npm install
npm run dev      # local dev server
npm run lint     # oxlint
npm run build    # typecheck + production build
```
