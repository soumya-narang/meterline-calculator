"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { loadState, type SavedState } from "@/lib/schema";

const KEY = "meterline.workload.v1";
const listeners = new Set<() => void>();
/** Holds the latest value when localStorage is blocked (private windows, strict settings). */
let memory: string | null | undefined;

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): string | null {
  if (memory !== undefined) return memory;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// On the server (and while hydrating) there is no saved form, so the first paint matches the server's.
const getServerSnapshot = (): string | null => null;

/**
 * The form's state, saved to localStorage on every change and restored on reload.
 * useSyncExternalStore keeps server and browser renders consistent without a flash of wrong content.
 */
export function usePersistedState(): [SavedState, (update: (prev: SavedState) => SavedState) => void] {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const state = useMemo(() => loadState(raw), [raw]);

  const setState = useCallback((update: (prev: SavedState) => SavedState) => {
    const next = JSON.stringify(update(loadState(getSnapshot())));
    memory = next;
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Storage is blocked or full: the form still works for this visit, it just will not survive a reload.
    }
    listeners.forEach((l) => l());
  }, []);

  return [state, setState];
}
