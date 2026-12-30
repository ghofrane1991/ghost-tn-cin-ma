import { expect, test } from "bun:test";

import { categoryOf, filterMedia, isVideoFile, type MediaItem, playableUrl } from "./media-logic";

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
