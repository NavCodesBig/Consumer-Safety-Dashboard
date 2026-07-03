// Cached proxy for openFDA enforcement reports. Fixed upstream + validated
// params only — this is not an open proxy.
const KINDS = new Set(['drug', 'food', 'device']);
const CACHE_SECONDS = 1800; // recalls change daily; 30 min is plenty fresh

export const onRequestGet: PagesFunction = async ({ params, request, waitUntil }) => {
  const kind = String(params.kind);
  if (!KINDS.has(kind)) {
    return Response.json({ error: 'unknown FDA endpoint' }, { status: 404 });
  }
  const limitRaw = new URL(request.url).searchParams.get('limit') ?? '100';
  const limit = Math.min(Math.max(parseInt(limitRaw, 10) || 100, 1), 250);

  const upstream = `https://api.fda.gov/${kind}/enforcement.json?limit=${limit}&sort=recall_initiation_date:desc`;
  const cache = caches.default;
  const cacheKey = new Request(upstream);

  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const res = await fetch(upstream);
  // openFDA 404 = zero results, pass through; other failures propagate too
  const body = await res.text();
  const out = new Response(body, {
    status: res.status,
    headers: {
      'content-type': 'application/json',
      'cache-control': `public, max-age=${CACHE_SECONDS}`,
    },
  });
  if (res.ok || res.status === 404) {
    waitUntil(cache.put(cacheKey, out.clone()));
  }
  return out;
};
