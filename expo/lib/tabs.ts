import type { AndroidSymbol, SFSymbol } from "expo-symbols";

// The app's places, defined once: the phone tab bar and Quick view's bar both map over this list.
export type TabKey = "home" | "films" | "series" | "favorites";

export const TABS: {
  /** The route file under app/(tabs)/. */
  name: string;
  /** Which title in lib/app-i18n.ts names the tab. */
  key: TabKey;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}[] = [
  { name: "index", key: "home", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "films", key: "films", sf: { default: "film", selected: "film.fill" }, md: "movie", web: "movie" },
  { name: "series", key: "series", sf: { default: "tv", selected: "tv.fill" }, md: "tv", web: "tv" },
  { name: "favoris", key: "favorites", sf: { default: "heart", selected: "heart.fill" }, md: "favorite", web: "favorite" },
];

/** The curtain red: the selected tab. */
export const accent = "#e52238";
/** Its dark tint, behind the selected tab's icon on Android. */
export const accentTint = "#4f101a";
