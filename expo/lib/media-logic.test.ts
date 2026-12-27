import { expect, test } from "bun:test";

import { categoryOf, filterMedia, type MediaItem } from "./media-logic";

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
