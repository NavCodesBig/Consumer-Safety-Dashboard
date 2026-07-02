import { useCallback, useEffect, useRef, useState } from 'react';
import type { Recall } from '../types/recall';
import { fetchFdaRecalls } from './fetchFda';
import { fetchCpscRecalls } from './fetchCpsc';

interface UseRecallsResult {
  recalls: Recall[];
  isLoading: boolean;
  /** Set only when NO data could be loaded at all. */
  error: string | null;
  /** Set when one source failed but the other loaded — data is partial. */
  warning: string | null;
  lastUpdated: Date | null;
  refresh: () => void;
}

export function useRecalls(): UseRecallsResult {
  const [recalls, setRecalls] = useState<Recall[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  // Incremented on every refresh; lets an in-flight load detect it's stale
  // (superseded or unmounted) and skip setting state.
  const loadId = useRef(0);

  const load = useCallback(async () => {
    const id = ++loadId.current;
    setIsLoading(true);
    setError(null);
    setWarning(null);

    // allSettled instead of all: one source going down shouldn't blank out
    // the other. We show what we got and flag what we couldn't.
    const [fda, cpsc] = await Promise.allSettled([fetchFdaRecalls(), fetchCpscRecalls()]);
    if (id !== loadId.current) return; // superseded by newer load or unmount

    const merged: Recall[] = [];
    const failed: string[] = [];
    if (fda.status === 'fulfilled') merged.push(...fda.value);
    else failed.push('FDA');
    if (cpsc.status === 'fulfilled') merged.push(...cpsc.value);
    else failed.push('CPSC');

    merged.sort((a, b) => b.date.localeCompare(a.date));
    setRecalls(merged);
    setLastUpdated(new Date());

    if (failed.length === 2) {
      setError('Neither FDA nor CPSC could be reached. Check your connection and try again.');
    } else if (failed.length === 1) {
      setWarning(`${failed[0]} data could not be loaded — showing ${failed[0] === 'FDA' ? 'CPSC' : 'FDA'} recalls only.`);
    }
    setIsLoading(false);
  }, []);

  // Invalidates any in-flight load (used as the effect cleanup on unmount).
  const invalidate = useCallback(() => {
    loadId.current += 1;
  }, []);

  useEffect(() => {
    load();
    return invalidate;
  }, [load, invalidate]);

  return { recalls, isLoading, error, warning, lastUpdated, refresh: load };
}
