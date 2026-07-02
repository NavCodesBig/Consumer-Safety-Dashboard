import { useCallback, useState } from 'react';

const STORAGE_KEY = 'csd-reviewed-recalls';

function readStored(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // corrupted storage or storage disabled — start fresh
  }
  return new Set();
}

/**
 * Tracks which recalls staff have already triaged, persisted in
 * localStorage so the state survives reloads.
 */
export function useReviewed() {
  const [reviewed, setReviewed] = useState<Set<string>>(readStored);

  const toggleReviewed = useCallback((id: string) => {
    setReviewed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // storage full/disabled — keep in-memory state working anyway
      }
      return next;
    });
  }, []);

  return { reviewed, toggleReviewed };
}
