import { useCallback, useState } from 'react';
import type { AppState } from '../types';

const DEFAULT_STATE: AppState = {
  startYear: 2019,
  endYear: 2024,
  wageStart: 600000,
  wageEnd: 700000,
  level: 1,
  inputMode: 'pct',
  weights: {},
};

function encode(state: AppState): string {
  try {
    return btoa(encodeURIComponent(JSON.stringify(state)));
  } catch {
    return '';
  }
}

function decode(s: string): AppState | null {
  try {
    return JSON.parse(decodeURIComponent(atob(s))) as AppState;
  } catch {
    return null;
  }
}

function readFromUrl(): AppState {
  const params = new URLSearchParams(window.location.search);
  const s = params.get('s');
  if (s) {
    const decoded = decode(s);
    if (decoded) return decoded;
  }
  return DEFAULT_STATE;
}

export function useUrlState() {
  const [state, setStateRaw] = useState<AppState>(readFromUrl);

  const setState = useCallback((updater: AppState | ((prev: AppState) => AppState)) => {
    setStateRaw((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const encoded = encode(next);
      const url = encoded ? `?s=${encoded}` : window.location.pathname;
      window.history.replaceState({}, '', url);
      return next;
    });
  }, []);

  const copyShareLink = useCallback(() => {
    const encoded = encode(state);
    const url = `${window.location.origin}${window.location.pathname}?s=${encoded}`;
    navigator.clipboard.writeText(url).catch(() => {
      prompt('Kopier denne lenken:', url);
    });
  }, [state]);

  return { state, setState, copyShareLink };
}
