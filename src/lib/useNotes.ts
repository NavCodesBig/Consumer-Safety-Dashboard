import { useCallback, useState } from 'react';

const STORAGE_KEY = 'csd-recall-notes';

function readStored(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') out[k] = v;
      }
      return out;
    }
  } catch {
    // corrupted storage — start fresh
  }
  return {};
}

/**
 * Per-recall staff notes, persisted in localStorage. (Shared office notes
 * need the backend — this is the single-browser version.)
 */
export function useNotes() {
  const [notes, setNotes] = useState<Record<string, string>>(readStored);

  const setNote = useCallback((id: string, text: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim()) next[id] = text;
      else delete next[id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage full/disabled — in-memory notes still work this session
      }
      return next;
    });
  }, []);

  return { notes, setNote };
}
