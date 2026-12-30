// Pure rules for the catalogue: which category a row belongs to and what a search matches.

export type MediaItem = {
  id: string;
  created_at: string | null;
  title: string;
  description: string | null;
  poster_url: string | null;
  type: string | null;
  /** Where the title plays, from the `video_url` column; null when the row has none. */
  video_url?: string | null;
  /** A bundled picture, used only by the example titles. */
  localPoster?: number;
};

export type Category = "film" | "serie";
export type CategoryFilter = "all" | Category;

/** Lowercase, without accents, so "Série" and "serie" compare equal. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const SERIES_WORDS = ["serie", "tv", "show", "saison", "season", "feuilleton"];

/** The `type` column is free text: anything that reads as a series is one, everything else is a film. */
export function categoryOf(type: string | null | undefined): Category {
  const t = normalize(type ?? "");
  return SERIES_WORDS.some((word) => t.includes(word)) ? "serie" : "film";
}

export function categoryLabel(type: string | null | undefined): string {
  return categoryOf(type) === "serie" ? "Série" : "Film";
}

/** Titles of the chosen category whose title or description contains the query. */
export function filterMedia(items: MediaItem[], query: string, category: CategoryFilter): MediaItem[] {
  const q = normalize(query);
  return items.filter((item) => {
    if (category !== "all" && categoryOf(item.type) !== category) return false;
    if (!q) return true;
    return normalize(item.title).includes(q) || normalize(item.description ?? "").includes(q);
  });
}

/** The link the play button opens: a web address (http or https), otherwise null. */
export function playableUrl(value: string | null | undefined): string | null {
  const url = (value ?? "").trim();
  return /^https?:\/\/\S+$/i.test(url) ? url : null;
}

/** True when the link is a video file the in-app player can play; any other link (a web page, YouTube) opens in the browser window. */
export function isVideoFile(url: string | null | undefined): boolean {
  const path = (url ?? "").trim().split(/[?#]/)[0];
  return /^https?:\/\/\S+\.(mp4|m4v|mov|webm|m3u8)$/i.test(path);
}
