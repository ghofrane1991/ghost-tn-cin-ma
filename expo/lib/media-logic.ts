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

/** True when the title has a playable Arabic-dubbed link. */
export function isDubbed(item: Pick<MediaItem, "video_url_dubbed">): boolean {
  return playableUrl(item.video_url_dubbed) != null;
}

/** True when the title has a playable Arabic-subtitled link. */
export function isSubtitled(item: Pick<MediaItem, "video_url_subtitled">): boolean {
  return playableUrl(item.video_url_subtitled) != null;
}

/** Titles of the chosen category and language whose title or description contains the query. */
export function filterMedia(
  items: MediaItem[],
  query: string,
  category: CategoryFilter,
  language: LanguageFilter = "all",
): MediaItem[] {
  const q = normalize(query);
  return items.filter((item) => {
    if (category !== "all" && categoryOf(item.type) !== category) return false;
    if (language === "dubbed" && !isDubbed(item)) return false;
    if (language === "subtitled" && !isSubtitled(item)) return false;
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
