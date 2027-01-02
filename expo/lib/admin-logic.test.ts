import { expect, test } from "bun:test";

import { columnsChanged, columnsForNew, emptyForm, filterAdmin, formFromItem, validateForm } from "./admin-logic";
import type { MediaItem } from "./media-logic";

const inception: MediaItem = {
  id: "1",
  created_at: "2026-12-27T13:10:31Z",
  title: "Inception",
  description: "A thief who steals corporate secrets.",
  poster_url: null,
  type: "movie",
  video_url: "https://example.com/vo.mp4",
  video_url_dubbed: null,
  video_url_subtitled: null,
};
const quai: MediaItem = {
  ...inception,
  id: "2",
  title: "Quai 9",
  description: "Une enquête",
  type: "Série",
  video_url: null,
  video_url_dubbed: "https://example.com/dub.mp4",
};
const sahara: MediaItem = { ...inception, id: "3", title: "Sahara", video_url_subtitled: "https://example.com/sub.mp4" };
const all = [inception, quai, sahara];

test("the admin list filters by films, series, dubbed and subtitled", () => {
  expect(filterAdmin(all, "", "all")).toHaveLength(3);
  expect(filterAdmin(all, "", "film").map((i) => i.id)).toEqual(["1", "3"]);
  expect(filterAdmin(all, "", "serie").map((i) => i.id)).toEqual(["2"]);
  expect(filterAdmin(all, "", "dubbed").map((i) => i.id)).toEqual(["2"]);
  expect(filterAdmin(all, "", "subtitled").map((i) => i.id)).toEqual(["3"]);
});

test("the admin search combines with the filter", () => {
  expect(filterAdmin(all, "quai", "all").map((i) => i.id)).toEqual(["2"]);
  expect(filterAdmin(all, "quai", "subtitled")).toHaveLength(0);
});

test("a title needs a name, and links must be web addresses or empty", () => {
  expect(validateForm({ ...emptyForm, title: "Élyssa" })).toEqual({});
  expect(validateForm(emptyForm)).toEqual({ title: "required" });
  expect(validateForm({ ...emptyForm, title: "A", posterUrl: "affiche.jpg", dubbedUrl: "ftp://x", subtitledUrl: " https://example.com/s.mp4 " })).toEqual({
    posterUrl: "link",
    dubbedUrl: "link",
  });
});

test("a new title is saved with its name, description, poster, category and a link per version", () => {
  expect(
    columnsForNew({
      title: " Élyssa ",
      description: "Carthage",
      posterUrl: "https://example.com/p.jpg",
      category: "serie",
      genres: [],
      dubbedUrl: "https://example.com/dub.mp4",
      subtitledUrl: "",
      originalUrl: "",
    }),
  ).toEqual({
    title: "Élyssa",
    description: "Carthage",
    poster_url: "https://example.com/p.jpg",
    type: "series",
    video_url_dubbed: "https://example.com/dub.mp4",
    video_url_subtitled: null,
    video_url: null,
  });
});

test("saving an untouched title changes nothing, and an edit sends only what changed", () => {
  expect(columnsChanged(formFromItem(inception), inception)).toEqual({});
  expect(columnsChanged({ ...formFromItem(inception), dubbedUrl: "https://example.com/dub.mp4" }, inception)).toEqual({
    video_url_dubbed: "https://example.com/dub.mp4",
  });
  // The free-text type "Série" is kept as written unless the category itself changes.
  expect(columnsChanged({ ...formFromItem(quai), title: "Quai 10" }, quai)).toEqual({ title: "Quai 10" });
  expect(columnsChanged({ ...formFromItem(quai), category: "film" }, quai)).toEqual({ type: "movie" });
});

test("a title can have several genres, saved together in the genres column", () => {
  expect(columnsForNew({ ...emptyForm, title: "A", genres: ["drama", "action"] }).genres).toBe("action,drama");
  // A new title without genres does not name the column at all.
  expect("genres" in columnsForNew({ ...emptyForm, title: "A" })).toBe(false);
});

test("changing only the genres sends only the genres, and clearing them empties the column", () => {
  const tagged: MediaItem = { ...inception, genres: ["action", "scifi"] };
  expect(columnsChanged(formFromItem(tagged), tagged)).toEqual({});
  expect(columnsChanged({ ...formFromItem(tagged), genres: ["scifi", "action"] }, tagged)).toEqual({});
  expect(columnsChanged({ ...formFromItem(tagged), genres: ["action", "scifi", "comedy"] }, tagged)).toEqual({
    genres: "action,comedy,scifi",
  });
  expect(columnsChanged({ ...formFromItem(tagged), genres: [] }, tagged)).toEqual({ genres: null });
});

test("horror is saved with the other genres", () => {
  expect(columnsForNew({ ...emptyForm, title: "A", genres: ["horror", "action"] }).genres).toBe("horror,action");
});
