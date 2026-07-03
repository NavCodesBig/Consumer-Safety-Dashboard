// Detects whether the app is served with its Pages Functions backend
// (proxy + caching + server-held congress.gov key) or as a pure static
// build. Pure static keeps working — fetchers fall back to calling the
// public APIs directly from the browser.

export interface BackendHealth {
  available: boolean;
  /** true when the server holds a congress.gov key (proxy mode, no user key needed). */
  congressKey: boolean;
}

const NO_BACKEND: BackendHealth = { available: false, congressKey: false };

let healthPromise: Promise<BackendHealth> | null = null;

export function getBackendHealth(): Promise<BackendHealth> {
  healthPromise ??= (async () => {
    try {
      const res = await fetch('/api/health');
      // Vite (and most static hosts) answer unknown paths with the SPA's
      // index.html — a 200 that is NOT the backend. The content-type check
      // filters that out.
      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        return NO_BACKEND;
      }
      const body = await res.json();
      return {
        available: body.ok === true,
        congressKey: body.congressKey === true,
      };
    } catch {
      return NO_BACKEND;
    }
  })();
  return healthPromise;
}
