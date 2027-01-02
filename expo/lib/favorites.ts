import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";

import { toggleFavoriteId } from "./media-logic";

// Favourites are this phone's own list of title ids, newest first. Nothing is written to the catalogue.
const KEY = "ghosttn.favorites";
let ids: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

function set(next: string[]) {
  ids = next;
  for (const notify of listeners) notify();
  void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
}

/** Adds the title to the favourites, or removes it when it is already there. */
export function toggleFavorite(id: string) {
  set(toggleFavoriteId(ids, id));
}

export function useFavorites(): string[] {
  const current = useSyncExternalStore(
    subscribe,
    () => ids,
    () => ids,
  );
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    void AsyncStorage.getItem(KEY)
      .then((saved) => {
        const list: unknown = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(list)) return;
        // Anything favourited before storage answered stays in front.
        const stored = list.filter((id): id is string => typeof id === "string" && !ids.includes(id));
        if (stored.length > 0) set([...ids, ...stored]);
      })
      .catch(() => {});
  }, []);
  return current;
}
