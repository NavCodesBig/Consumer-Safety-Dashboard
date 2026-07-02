import { useCallback, useState } from 'react';

const STORAGE_KEY = 'csd-congress-api-key';

/**
 * User-supplied api.congress.gov key. Stored only in this browser's
 * localStorage and sent only to api.congress.gov.
 */
export function useCongressKey() {
  const [apiKey, setApiKeyState] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });

  const setApiKey = useCallback((key: string) => {
    const trimmed = key.trim();
    setApiKeyState(trimmed);
    try {
      if (trimmed) localStorage.setItem(STORAGE_KEY, trimmed);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // storage disabled — key still usable this session
    }
  }, []);

  return { apiKey, setApiKey };
}
