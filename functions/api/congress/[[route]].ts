// Authenticated proxy for the congress.gov API. The key lives here as an
// encrypted environment secret (CONGRESS_API_KEY) — it is never sent to,
// stored in, or readable by the browser.
//
// Strict allowlist: only the member-legislation routes the app uses are
// forwarded. Anything else 404s, so this can't be abused as an open proxy
// to burn the key's quota on arbitrary congress.gov queries.
interface Env {
  CONGRESS_API_KEY?: string;
}

const ROUTE_ALLOWLIST = [
  /^member\/[A-Z][0-9]{6}\/sponsored-legislation$/,
  /^member\/[A-Z][0-9]{6}\/cosponsored-legislation$/,
];

const CACHE_SECONDS = 3600; // sponsorship data moves slowly

export const onRequestGet: PagesFunction<Env> = async ({ env, params, request, waitUntil }) => {
  const route = Array.isArray(params.route) ? params.route.join('/') : String(params.route ?? '');
  if (!ROUTE_ALLOWLIST.some((re) => re.test(route))) {
    return Response.json({ error: 'route not allowed' }, { status: 404 });
  }

  if (!env.CONGRESS_API_KEY) {
    return Response.json({ error: 'congress.gov API key not configured on the server' }, { status: 503 });
  }

  const limitRaw = new URL(request.url).searchParams.get('limit') ?? '250';
  const limit = Math.min(Math.max(parseInt(limitRaw, 10) || 250, 1), 250);

  const upstreamUrl = `https://api.congress.gov/v3/${route}?format=json&limit=${limit}`;
  const cache = caches.default;
  const cacheKey = new Request(upstreamUrl); // key excludes the api_key

  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const res = await fetch(`${upstreamUrl}&api_key=${encodeURIComponent(env.CONGRESS_API_KEY)}`);
  const body = await res.text();
  const out = new Response(body, {
    status: res.status,
    headers: {
      'content-type': 'application/json',
      'cache-control': `public, max-age=${CACHE_SECONDS}`,
    },
  });
  if (res.ok) waitUntil(cache.put(cacheKey, out.clone()));
  return out;
};
