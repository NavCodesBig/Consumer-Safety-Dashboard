// Backend health probe. The client uses this to decide between proxy mode
// (backend fetches upstream, holds the congress.gov key, caches) and pure
// static mode (browser calls the public APIs directly). Vite's dev server
// answers this path with index.html, which the client detects as "no
// backend" via the content-type check.
interface Env {
  CONGRESS_API_KEY?: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  return Response.json({
    ok: true,
    congressKey: Boolean(env.CONGRESS_API_KEY),
  });
};
