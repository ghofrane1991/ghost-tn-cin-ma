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
  /** The Arabic-dubbed version, from the optional `video_url_dubbed` column. */
  video_url_dubbed?: string | null;
  /** The Arabic-subtitled version, from the optional `video_url_subtitled` column. */
  video_url_subtitled?: string | null;
  /** The title's genres, read from the optional `genres` column; empty when it has none. */
  genres?: GenreKey[];
  /** A bundled picture, used only by the example titles. */
  localPoster?: number;
};

export type Category = "film" | "serie";
export type CategoryFilter = "all" | Category;

export type LanguageFilter = "all" | "dubbed" | "subtitled";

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

export type GenreKey = "action" | "adventure" | "comedy" | "scifi" | "drama" | "horror";
export type GenreFilter = "all" | GenreKey;

/** The genres a title can have, in display order, with the spellings recognised when reading the column. */
export const GENRES: { key: GenreKey; fr: string; ar: string; spellings: string[] }[] = [
  { key: "horror", fr: "Horreur", ar: "رعب", spellings: ["horror", "horreur", "epouvante", "رعب"] },
  { key: "action", fr: "Action", ar: "أكشن", spellings: ["action", "أكشن", "اكشن"] },
  { key: "adventure", fr: "Aventure", ar: "مغامرة", spellings: ["adventure", "aventure", "مغامرة", "مغامرات"] },
  { key: "comedy", fr: "Comédie", ar: "كوميديا", spellings: ["comedy", "comedie", "كوميديا", "كوميدي"] },
  { key: "scifi", fr: "Science-fiction", ar: "خيال علمي", spellings: ["scifi", "sciencefiction", "sf", "خيالعلمي"] },
  { key: "drama", fr: "Drame", ar: "دراما", spellings: ["drama", "drame", "دراما"] },
];

/** The genres written in the `genres` column: a comma-separated text or a list, in English, French or Arabic. Unknown words are ignored. */
export function parseGenres(value: unknown): GenreKey[] {
  let words: unknown[] = [];
  if (Array.isArray(value)) words = value;
  else if (typeof value === "string") {
    const text = value.trim();
    let list: unknown = null;
    if (text.startsWith("[")) {
      try {
        list = JSON.parse(text);
      } catch {
        list = null;
      }
    }
    words = Array.isArray(list) ? list : text.replace(/[{}\[\]"]/g, "").split(/[,;|/،]+/);
  }
  // Spaces, hyphens and Arabic marks are dropped, so "Sci-Fi" and "أكشن" match their spellings.
  const found = new Set(words.map((word) => normalize(String(word ?? "")).replace(/[\s_\u064b-\u065f\u0670-]+/g, "")));
  return GENRES.filter((genre) => genre.spellings.some((spelling) => found.has(spelling))).map((genre) => genre.key);
}

/** What the `genres` column holds for a selection: the keys in display order, comma-separated; null when none. */
export function genresColumn(keys: GenreKey[]): string | null {
  return GENRES.filter((genre) => keys.includes(genre.key)).map((genre) => genre.key).join(",") || null;
}

/** True when the title has a playable Arabic-dubbed link. */
export function isDubbed(item: Pick<MediaItem, "video_url_dubbed">): boolean {
  return playableUrl(item.video_url_dubbed) != null;
}

/** True when the title has a playable Arabic-subtitled link. */
export function isSubtitled(item: Pick<MediaItem, "video_url_subtitled">): boolean {
  return playableUrl(item.video_url_subtitled) != null;
}

/** Titles of the chosen category, language and genre whose title or description contains the query. */
export function filterMedia(
  items: MediaItem[],
  query: string,
  category: CategoryFilter,
  language: LanguageFilter = "all",
  genre: GenreFilter = "all",
): MediaItem[] {
  const q = normalize(query);
  return items.filter((item) => {
    if (category !== "all" && categoryOf(item.type) !== category) return false;
    if (language === "dubbed" && !isDubbed(item)) return false;
    if (language === "subtitled" && !isSubtitled(item)) return false;
    if (genre !== "all" && !(item.genres ?? []).includes(genre)) return false;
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

export type VersionKey = "dubbed" | "subtitled" | "original";
export type VideoVersion = {
  key: VersionKey;
  /** The name shown on the selector. */
  label: string;
  /** The same thing in French, shown under the Arabic names. */
  hint: string | null;
  url: string;
};

const VERSION_COLUMNS: { key: VersionKey; column: "video_url_dubbed" | "video_url_subtitled" | "video_url"; label: string; hint: string | null }[] = [
  { key: "dubbed", column: "video_url_dubbed", label: "مدبلج بالعربية", hint: "Doublé en arabe" },
  { key: "subtitled", column: "video_url_subtitled", label: "مترجم بالعربية", hint: "Sous-titré en arabe" },
  { key: "original", column: "video_url", label: "Version originale", hint: null },
];

/** The versions a title can be played in, Arabic ones first; a version without a web link is left out. */
export function videoVersions(item: Pick<MediaItem, "video_url" | "video_url_dubbed" | "video_url_subtitled">): VideoVersion[] {
  const versions: VideoVersion[] = [];
  for (const { key, column, label, hint } of VERSION_COLUMNS) {
    const url = playableUrl(item[column]);
    if (url) versions.push({ key, label, hint, url });
  }
  return versions;
}

/** The chosen version, or the first one when the choice is missing or has no link. */
export function pickVersion(versions: VideoVersion[], key: string | null | undefined): VideoVersion | null {
  return versions.find((version) => version.key === key) ?? versions[0] ?? null;
}

/** The favourites after a tap on the heart: the title joins at the front, or leaves when it was already there. */
export function toggleFavoriteId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [id, ...ids];
}

/** The favourite titles, most recently added first; a favourite that is no longer in the catalogue is left out. */
export function favoriteItems(items: MediaItem[], ids: string[]): MediaItem[] {
  return ids.map((id) => items.find((item) => item.id === id)).filter((item): item is MediaItem => item != null);
}
