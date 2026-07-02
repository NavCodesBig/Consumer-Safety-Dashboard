# Consumer Safety Dashboard

Live recall monitor for IL-8 constituent services. Pulls current recalls from
two federal sources, normalizes them into one feed, and flags items likely
relevant to Illinois's 8th Congressional District.

## Data sources

- **openFDA enforcement reports** — drugs, food, and medical devices
  (`api.fda.gov/{drug,food,device}/enforcement.json`), fetched in parallel.
  Severity maps from FDA Class I/II/III.
- **CPSC recalls** (`saferproducts.gov/RestWebServices/Recall`) — consumer
  products. Severity is estimated from hazard keywords.

Both APIs send `Access-Control-Allow-Origin: *`, so the app calls them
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
flags a recall when its text mentions a known IL-8 city or its affected
states include IL. It's a heuristic — the UI labels it "likely relevant."

## Development

```bash
npm install
npm run dev      # local dev server
npm run lint     # oxlint
npm run build    # typecheck + production build
```
