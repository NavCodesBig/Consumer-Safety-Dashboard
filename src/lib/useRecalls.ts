import { useEffect, useState } from 'react';
import type { Recall } from '../types/recall';
import { fetchFdaRecalls } from './fetchFda';
import { fetchCpscRecalls } from './fetchCpsc';

interface UseRecallsResult {
  recalls: Recall[];
  isLoading: boolean;
  error: string | null;
}

export function useRecalls(): UseRecallsResult {
  // Three pieces of state: the data itself, whether we're still loading,
  // and whether something went wrong. This trio is such a common pattern
  // in data-fetching hooks that you'll write it dozens of times.
  const [recalls, setRecalls] = useState<Recall[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // The empty dependency array `[]` at the bottom means: run this once,
    // when the component first mounts. Never again (unless the component
    // unmounts and remounts).
    let cancelled = false;

    async function load() {
      try {
        const [fda, cpsc] = await Promise.all([fetchFdaRecalls(), fetchCpscRecalls()]);
        if (cancelled) return; // component unmounted before fetch finished — don't set state on it
        const merged = [...fda, ...cpsc].sort((a, b) => b.date.localeCompare(a.date));
        setRecalls(merged);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load recalls');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();

    // Cleanup function: React calls this if the component unmounts.
    // Prevents the classic "can't update state on unmounted component" warning.
    return () => {
      cancelled = true;
    };
  }, []);

  return { recalls, isLoading, error };
}
