// Cached proxy for CPSC recalls. The upstream API is quirky (needs a date
// window with a non-future end date, fails wide windows, and reports
// backend errors as HTTP 200 with a sentinel record) — handling all of
// that here means every client gets the retry logic and a warm cache.
const CACHE_SECONDS = 1800;

interface CpscRecord {
  RecallID?: number;
  Title?: string;
}

function isErrorSentinel(data: unknown): boolean {
  return (
    Array.isArray(data) &&
    data.some(
      (r: CpscRecord) => r?.RecallID === 0 && typeof r?.Title === 'string' && r.Title.startsWith('Error retrieving')
    )
  );
}

async function fetchWindow(months: number): Promise<Response> {
  const start = new Date();
  start.setMonth(start.getMonth() - months);
  const startParam = start.toISOString().slice(0, 10);
  const endParam = new Date().toISOString().slice(0, 10);
  return fetch(
    `https://www.saferproducts.gov/RestWebServices/Recall?RecallDateStart=${startParam}&RecallDateEnd=${endParam}&format=json`
  );
}

export const onRequestGet: PagesFunction = async ({ waitUntil }) => {
  const cache = caches.default;
  // Cache key is date-based so a new day naturally busts the window.
  const cacheKey = new Request(
    `https://cache.local/cpsc?day=${new Date().toISOString().slice(0, 10)}&v=1`
  );
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  let res = await fetchWindow(6);
  let body = res.ok ? await res.json() : null;
  if (!res.ok || isErrorSentinel(body)) {
    res = await fetchWindow(3);
    body = res.ok ? await res.json() : null;
    if (!res.ok || isErrorSentinel(body)) {
      return Response.json({ error: 'CPSC API unavailable' }, { status: 502 });
    }
  }

  const out = Response.json(body, {
    headers: { 'cache-control': `public, max-age=${CACHE_SECONDS}` },
  });
  waitUntil(cache.put(cacheKey, out.clone()));
  return out;
};
