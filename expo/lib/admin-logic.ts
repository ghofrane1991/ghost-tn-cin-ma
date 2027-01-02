// Pure rules for the admin page: which titles a filter keeps, what a valid form is, and which columns a save touches.
import { categoryOf, filterMedia, genresColumn, playableUrl, type Category, type GenreKey, type MediaItem } from "./media-logic";

export type AdminFilter = "all" | "film" | "serie" | "dubbed" | "subtitled";

/** Titles matching the search, kept by category or by the Arabic version they have a link for. */
export function filterAdmin(items: MediaItem[], query: string, filter: AdminFilter): MediaItem[] {
  return filterMedia(items, query, "all").filter((item) => {
    if (filter === "film" || filter === "serie") return categoryOf(item.type) === filter;
    if (filter === "dubbed") return playableUrl(item.video_url_dubbed) != null;
    if (filter === "subtitled") return playableUrl(item.video_url_subtitled) != null;
    return true;
  });
}

export type TitleForm = {
  title: string;
  description: string;
  posterUrl: string;
  category: Category;
  genres: GenreKey[];
  dubbedUrl: string;
  subtitledUrl: string;
  originalUrl: string;
};
export type FormField = keyof TitleForm;
export type FormProblem = "required" | "link";
export type FormErrors = Partial<Record<FormField, FormProblem>>;

export const emptyForm: TitleForm = {
  title: "",
  description: "",
  posterUrl: "",
  category: "film",
  genres: [],
  dubbedUrl: "",
  subtitledUrl: "",
  originalUrl: "",
};

export function formFromItem(item: MediaItem): TitleForm {
  return {
    title: item.title,
    description: item.description ?? "",
    posterUrl: item.poster_url ?? "",
    category: categoryOf(item.type),
    genres: item.genres ?? [],
    dubbedUrl: item.video_url_dubbed ?? "",
    subtitledUrl: item.video_url_subtitled ?? "",
    originalUrl: item.video_url ?? "",
  };
}

const LINK_FIELDS = ["posterUrl", "dubbedUrl", "subtitledUrl", "originalUrl"] as const;

/** A title needs a name; every link is either empty or a web address. */
export function validateForm(form: TitleForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.title.trim()) errors.title = "required";
  for (const field of LINK_FIELDS) {
    const value = form[field].trim();
    if (value && !playableUrl(value)) errors[field] = "link";
  }
  return errors;
}

export type MediaColumns = Partial<
  Record<"title" | "description" | "poster_url" | "type" | "genres" | "video_url_dubbed" | "video_url_subtitled" | "video_url", string | null>
>;

const COLUMN_OF = {
  title: "title",
  description: "description",
  posterUrl: "poster_url",
  category: "type",
  genres: "genres",
  dubbedUrl: "video_url_dubbed",
  subtitledUrl: "video_url_subtitled",
  originalUrl: "video_url",
} as const;

function columnValue(form: TitleForm, field: FormField): string | null {
  if (field === "category") return form.category === "serie" ? "series" : "movie";
  if (field === "genres") return genresColumn(form.genres);
  return form[field].trim() || null;
}

/** What a field holds, as one comparable text. */
function fieldText(form: TitleForm, field: FormField): string {
  if (field === "genres") return genresColumn(form.genres) ?? "";
  return form[field].trim();
}

/** The row a new title is saved as; genres are sent only when some are chosen. */
export function columnsForNew(form: TitleForm): MediaColumns {
  const columns: MediaColumns = {};
  for (const field of Object.keys(COLUMN_OF) as FormField[]) {
    if (field === "genres" && form.genres.length === 0) continue;
    columns[COLUMN_OF[field]] = columnValue(form, field);
  }
  return columns;
}

/** Only the columns the admin changed: everything left as it was is never sent, so it cannot be overwritten. */
export function columnsChanged(form: TitleForm, item: MediaItem): MediaColumns {
  const before = formFromItem(item);
  const columns: MediaColumns = {};
  for (const field of Object.keys(COLUMN_OF) as FormField[]) {
    const next = fieldText(form, field);
    const previous = fieldText(before, field);
    if (next !== previous) columns[COLUMN_OF[field]] = columnValue(form, field);
  }
  return columns;
}
