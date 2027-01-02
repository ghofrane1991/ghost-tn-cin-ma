import { expect, test } from "bun:test";

import { categoryOf, favoriteItems, filterMedia, isVideoFile, type MediaItem, parseGenres, pickVersion, toggleFavoriteId, playableUrl, videoVersions } from "./media-logic";

const item = (id: string, title: string, type: string, description = ""): MediaItem => ({
  id,
  title,
  type,
  description,
  created_at: null,
  poster_url: null,
});

const items = [
  item("1", "Les Ombres de la Médina", "film", "Un thriller à Tunis"),
  item("2", "Le Port", "Série", "Une enquête sur les quais"),
  item("3", "Sahara", "movie"),
  item("4", "La Maison", "series"),
];
const dubbed = { ...item("5", "Migration", "movie"), video_url_dubbed: "https://example.com/dub.mp4" };
const subtitled = { ...item("6", "Pastoral", "movie"), video_url_subtitled: "https://example.com/sub.mp4" };

test("the type column sorts rows into Films and Séries, whatever its spelling", () => {
  expect(categoryOf("film")).toBe("film");
  expect(categoryOf("Movie")).toBe("film");
  expect(categoryOf("Série")).toBe("serie");
  expect(categoryOf("SERIES")).toBe("serie");
  expect(categoryOf("tv show")).toBe("serie");
  expect(categoryOf(null)).toBe("film");
});

test("the category filter keeps only that category", () => {
  expect(filterMedia(items, "", "film").map((i) => i.id)).toEqual(["1", "3"]);
  expect(filterMedia(items, "", "serie").map((i) => i.id)).toEqual(["2", "4"]);
  expect(filterMedia(items, "", "all")).toHaveLength(4);
});

test("search matches title or description, ignoring case and accents", () => {
  expect(filterMedia(items, "medina", "all").map((i) => i.id)).toEqual(["1"]);
  expect(filterMedia(items, "ENQUÊTE", "all").map((i) => i.id)).toEqual(["2"]);
  expect(filterMedia(items, "port", "film")).toHaveLength(0);
});

test("the play button only opens a web link saved for the title", () => {
  expect(playableUrl(" https://example.com/film.mp4 ")).toBe("https://example.com/film.mp4");
  expect(playableUrl("http://example.com/v")).toBe("http://example.com/v");
  expect(playableUrl(null)).toBeNull();
  expect(playableUrl("")).toBeNull();
  expect(playableUrl("javascript:alert(1)")).toBeNull();
  expect(playableUrl("film.mp4")).toBeNull();
});

test("video files play in the app's player, other links open in the browser", () => {
  expect(isVideoFile("https://cdn.example.com/films/inception.mp4")).toBe(true);
  expect(isVideoFile("https://cdn.example.com/live/master.M3U8?token=abc")).toBe(true);
  expect(isVideoFile("https://www.youtube.com/watch?v=abc")).toBe(false);
  expect(isVideoFile("https://example.com/page?file=a.mp4")).toBe(false);
  expect(isVideoFile(null)).toBe(false);
});

test("each title lists its dubbed, subtitled and original versions, each with its own link", () => {
  const versions = videoVersions({
    video_url: "https://example.com/vo.mp4",
    video_url_dubbed: "https://example.com/dub.mp4",
    video_url_subtitled: "https://example.com/sub.mp4",
  });
  expect(versions.map((v) => [v.label, v.url])).toEqual([
    ["مدبلج بالعربية", "https://example.com/dub.mp4"],
    ["مترجم بالعربية", "https://example.com/sub.mp4"],
    ["Version originale", "https://example.com/vo.mp4"],
  ]);
});

test("a version without a link is not offered, and an existing video link still plays alone", () => {
  expect(videoVersions({ video_url: "https://example.com/vo.mp4" }).map((v) => v.key)).toEqual(["original"]);
  expect(videoVersions({ video_url: null, video_url_dubbed: "", video_url_subtitled: "https://example.com/sub.mp4" }).map((v) => v.label)).toEqual(["مترجم بالعربية"]);
  expect(videoVersions({})).toEqual([]);
});

test("the language filter keeps only titles with a playable link in that Arabic version", () => {
  const catalogue = [...items, dubbed, subtitled];
  expect(filterMedia(catalogue, "", "all", "dubbed").map((i) => i.id)).toEqual(["5"]);
  expect(filterMedia(catalogue, "", "all", "subtitled").map((i) => i.id)).toEqual(["6"]);
  expect(filterMedia(catalogue, "", "all").map((i) => i.id)).toEqual(["1", "2", "3", "4", "5", "6"]);
  // Language narrows within the category, never widens it.
  expect(filterMedia(catalogue, "", "serie", "dubbed")).toEqual([]);
});

test("the language filter survives a non-empty search", () => {
  const catalogue = [...items, dubbed, subtitled];
  expect(filterMedia(catalogue, "migration", "all", "dubbed").map((i) => i.id)).toEqual(["5"]);
  expect(filterMedia(catalogue, "migration", "all", "subtitled")).toEqual([]);
});

test("playback uses the chosen version, else the first available one", () => {
  const versions = videoVersions({ video_url: "https://example.com/vo.mp4", video_url_subtitled: "https://example.com/sub.mp4" });
  expect(pickVersion(versions, "original")?.url).toBe("https://example.com/vo.mp4");
  expect(pickVersion(versions, "dubbed")?.key).toBe("subtitled");
  expect(pickVersion(versions, undefined)?.key).toBe("subtitled");
  expect(pickVersion([], "dubbed")).toBeNull();
});

test("genres are read from the column in English, French or Arabic, as text or as a list", () => {
  expect(parseGenres("action,scifi")).toEqual(["action", "scifi"]);
  expect(parseGenres("Science Fiction, Comédie ; دراما")).toEqual(["comedy", "scifi", "drama"]);
  expect(parseGenres(["Adventure", "أكشن"])).toEqual(["action", "adventure"]);
  expect(parseGenres("خيال علمي، مغامرة")).toEqual(["adventure", "scifi"]);
  expect(parseGenres("horror")).toEqual(["horror"]);
  expect(parseGenres("Horreur, رعب")).toEqual(["horror"]);
  expect(parseGenres("drama,رعب")).toEqual(["horror", "drama"]);
  expect(parseGenres("western")).toEqual([]);
  expect(parseGenres(null)).toEqual([]);
  expect(parseGenres(undefined)).toEqual([]);
});

test("the genre filter keeps titles that have the genre, within the category", () => {
  const base = { created_at: null, description: null, poster_url: null };
  const list: MediaItem[] = [
    { ...base, id: "a", title: "Un", type: "movie", genres: ["action", "drama"] },
    { ...base, id: "b", title: "Deux", type: "series", genres: ["drama"] },
    { ...base, id: "c", title: "Trois", type: "movie" },
  ];
  expect(filterMedia(list, "", "all", "all", "drama").map((i) => i.id)).toEqual(["a", "b"]);
  expect(filterMedia(list, "", "all", "all", "action").map((i) => i.id)).toEqual(["a"]);
  expect(filterMedia(list, "", "serie", "all", "drama").map((i) => i.id)).toEqual(["b"]);
  expect(filterMedia(list, "", "all", "all", "comedy")).toEqual([]);
  expect(filterMedia(list, "", "all", "all", "all")).toHaveLength(3);
});

test("the heart adds a title to the favourites, newest first, and a second tap removes it", () => {
  expect(toggleFavoriteId([], "1")).toEqual(["1"]);
  expect(toggleFavoriteId(["1"], "2")).toEqual(["2", "1"]);
  expect(toggleFavoriteId(["2", "1"], "2")).toEqual(["1"]);
});

test("the favourites list shows saved titles in the order they were added, skipping titles no longer in the catalogue", () => {
  const base = { created_at: null, description: null, poster_url: null, type: "movie" };
  const list: MediaItem[] = [
    { ...base, id: "a", title: "Un" },
    { ...base, id: "b", title: "Deux" },
  ];
  expect(favoriteItems(list, ["b", "gone", "a"]).map((i) => i.id)).toEqual(["b", "a"]);
  expect(favoriteItems(list, [])).toEqual([]);
});
