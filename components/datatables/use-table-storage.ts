"use client";

import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";

/** Restore preferences after hydration, then persist subsequent changes. */
export function useTableStorage<T>(key: string, initialValue: T, legacyKey?: string) {
  const initial = useRef(initialValue);
  const latest = useRef(initialValue);
  const [value, setValue] = useState<T>(initialValue);
  const [restoredKey, setRestoredKey] = useState<string | null>(null);

  useEffect(() => {
    let restored = initial.current;
    try {
      const saved = localStorage.getItem(key) ?? (legacyKey ? localStorage.getItem(legacyKey) : null);
      if (saved !== null) restored = JSON.parse(saved);
    } catch {
      // Invalid or unavailable storage falls back to the table defaults.
    }
    latest.current = restored;
    setValue(restored);
    setRestoredKey(key);
  }, [key, legacyKey]);

  // A link in a row can unmount the table in this same click.
  const update = useCallback((change: SetStateAction<T>) => {
    const next = typeof change === "function"
      ? (change as (previous: T) => T)(latest.current)
      : change;
    latest.current = next;
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // The table remains usable when browser storage is unavailable or full.
    }
  }, [key]);

  return [value, update, restoredKey === key] as const;
}
