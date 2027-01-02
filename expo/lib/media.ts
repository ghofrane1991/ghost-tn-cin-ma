import { useEffect, useSyncExternalStore } from "react";

import { parseGenres, playableUrl, type MediaItem } from "./media-logic";
import { isSupabaseConfigured, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config";

// Example titles shown only until the owner's Supabase project is connected.
const SAMPLE: MediaItem[] = [
  {
    id: "exemple-1",
    created_at: "2026-12-20T20:00:00Z",
    title: "Les Ombres de la Médina",
    description:
      "À Tunis, un ancien inspecteur reprend une affaire classée lorsqu'une silhouette qu'il croyait disparue réapparaît dans les ruelles de la médina. Chaque nuit le rapproche d'une vérité que tout le quartier préfère taire.",
    poster_url: null,
    type: "film",
    localPoster: require("../assets/posters/medina.jpg"),
  },
  {
    id: "exemple-2",
    created_at: "2026-12-14T20:00:00Z",
    title: "La Maison du Cap",
    description:
      "Trois héritiers s'installent dans la vieille demeure familiale face à la mer. Une fenêtre s'allume seule, toujours la même, et la maison semble se souvenir de tout.",
    poster_url: null,
    type: "serie",
    localPoster: require("../assets/posters/maison.jpg"),
  },
  {
    id: "exemple-3",
    created_at: "2026-12-08T20:00:00Z",
    title: "Signal du Sud",
    description:
      "Partis cartographier une piste oubliée du Sahara, deux géologues captent une lueur qui n'obéit à aucune carte du ciel. Le désert n'a jamais été aussi habité.",
    poster_url: null,
    type: "film",
    localPoster: require("../assets/posters/sahara.jpg"),
  },
  {
    id: "exemple-4",
    created_at: "2026-11-30T20:00:00Z",
    title: "Quai 9",
    description:
      "Au port de La Goulette, une commissaire fraîchement mutée enquête sur un cargo arrivé sans équipage. Dix épisodes sous la pluie et les néons.",
    poster_url: null,
    type: "serie",
    localPoster: require("../assets/posters/port.jpg"),
  },
  {
    id: "exemple-5",
    created_at: "2026-11-21T20:00:00Z",
    title: "Élyssa",
    description:
      "Le destin de la fondatrice de Carthage, de l'exil de Tyr aux rivages d'Afrique. Une fresque sur le pouvoir, la mer et le prix d'une cité.",
    poster_url: null,
    type: "film",
    localPoster: require("../assets/posters/carthage.jpg"),
  },
  {
    id: "exemple-6",
    created_at: "2026-11-12T20:00:00Z",
    title: "Les Toits de Sousse",
    description:
      "Trois frères et sœurs se retrouvent chaque soir sur la terrasse familiale pour décider de l'avenir de la maison. Une chronique tendre, saison après saison.",
    poster_url: null,
    type: "serie",
    localPoster: require("../assets/posters/famille.jpg"),
  },
];

type State = {
  status: "loading" | "ready" | "error";
  items: MediaItem[];
  /** True while the list is the bundled examples, not the owner's table. */
  isSample: boolean;
  refreshing: boolean;
};

let state: State = isSupabaseConfigured
  ? { status: "loading", items: [], isSample: false, refreshing: false }
  : { status: "ready", items: SAMPLE, isSample: true, refreshing: false };

const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  for (const notify of listeners) notify();
}
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
const read = () => state;

type Row = {
  id: string | number;
  created_at?: string | null;
  title?: string | null;
  description?: string | null;
  poster_url?: string | null;
  type?: string | null;
  video_url?: string | null;
  video_url_dubbed?: string | null;
  video_url_subtitled?: string | null;
  genres?: unknown;
};

// Read-only: the app only ever selects from the existing `media` table.
// All columns are selected so the list loads whether or not the optional video and genres columns exist yet.
async function fetchMedia(): Promise<MediaItem[]> {
  const base = SUPABASE_URL.replace(/\/+$/, "");
  const response = await fetch(
    `${base}/rest/v1/media?select=*&order=created_at.desc`,
    { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` } },
  );
  if (!response.ok) throw new Error(`media request failed: ${response.status}`);
  const rows = (await response.json()) as Row[];
  return rows.map((row) => ({
    id: String(row.id),
    created_at: row.created_at ?? null,
    title: row.title?.trim() || "Sans titre",
    description: row.description?.trim() || null,
    poster_url: row.poster_url?.trim() || null,
    type: row.type ?? null,
    video_url: playableUrl(row.video_url),
    video_url_dubbed: playableUrl(row.video_url_dubbed),
    video_url_subtitled: playableUrl(row.video_url_subtitled),
    genres: parseGenres(row.genres),
  }));
}

let inFlight: Promise<void> | null = null;

/** Loads the catalogue again; the list on screen stays until the new one arrives. */
export function loadMedia(): Promise<void> {
  if (!isSupabaseConfigured) return Promise.resolve();
  if (inFlight) return inFlight;
  if (state.status === "error") set({ status: "loading" });
  else if (state.status === "ready") set({ refreshing: true });
  inFlight = fetchMedia()
    .then((items) => set({ status: "ready", items, refreshing: false }))
    .catch(() => {
      // Keep what is already on screen when a refresh fails.
      if (state.items.length > 0) set({ status: "ready", refreshing: false });
      else set({ status: "error", refreshing: false });
    })
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

let started = false;

export function useMedia(): State {
  const current = useSyncExternalStore(subscribe, read, read);
  useEffect(() => {
    if (started) return;
    started = true;
    void loadMedia();
  }, []);
  return current;
}
