import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GenreChips, PosterCard, useDescribe, useFavoriteToggle } from "@/components/catalogue";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SegmentedControl } from "@/components/native";
import { Poster } from "@/components/Poster";
import { Button } from "@/components/ui/Button";
import { Shelf } from "@/components/ui/Shelf";
import { useAppLang } from "@/lib/app-i18n";
import { useFavorites } from "@/lib/favorites";
import { useColumns } from "@/lib/layout";
import { loadMedia, useMedia } from "@/lib/media";
import {
  GENRES,
  categoryOf,
  favoriteItems,
  filterMedia,
  type GenreFilter,
  type LanguageFilter,
  type MediaItem,
} from "@/lib/media-logic";
import { useEntrance } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { displayFont, hairline, space, useThemeColors } from "@/lib/theme";

/** Which place of the app this is: the home with its banner and shelves, one category's wall, or the favourites. */
export type BrowseMode = "home" | "film" | "serie" | "favorites";

const VERSION_NAMES: Record<Exclude<LanguageFilter, "all">, string> = {
  dubbed: "مدبلج بالعربية",
  subtitled: "مترجم بالعربية",
};

const SHELF_CARD = 132;

export function Browse({ mode }: { mode: BrowseMode }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const clearance = useTabBarClearance();
  const { t, lang, direction, align, toggle } = useAppLang();
  const describe = useDescribe();
  const favorite = useFavoriteToggle();
  const enter = useEntrance(`browse-${mode}`);
  const { width: windowWidth } = useWindowDimensions();
  const grid = useColumns(150, space.inset);
  const columns = Math.max(2, grid.columns);
  const cardWidth = (windowWidth - space.margin * 2 - space.inset * (columns - 1)) / columns;

  const { status, items, isSample, refreshing } = useMedia();
  const favoriteIds = useFavorites();
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<LanguageFilter>("all");
  const [genre, setGenre] = useState<GenreFilter>("all");

  const source = useMemo(
    () => (mode === "favorites" ? favoriteItems(items, favoriteIds) : items),
    [mode, items, favoriteIds],
  );
  const category = mode === "film" || mode === "serie" ? mode : "all";
  const results = useMemo(
    () => filterMedia(source, query, category, language, genre),
    [source, query, category, language, genre],
  );
  const searching = query.trim().length > 0;
  const narrowed = searching || language !== "all" || genre !== "all";
  const ready = status === "ready";
  // The home opens on the newest title and its shelves; a search or a filter turns it into a wall of results.
  const shelved = mode === "home" && ready && !narrowed && items.length > 0;
  const featured = shelved ? items[0] : undefined;
  const bannerHeight = Math.min(Math.round(windowWidth * 1.3), 620);
  const genreName = GENRES.find((entry) => entry.key === genre)?.[lang] ?? "";

  const shelves = useMemo(() => {
    if (!shelved) return [];
    return [
      {
        key: "film",
        title: t.tabs.films,
        items: items.filter((item) => categoryOf(item.type) === "film"),
        onAll: () => router.navigate("/films"),
      },
      {
        key: "serie",
        title: t.tabs.series,
        items: items.filter((item) => categoryOf(item.type) === "serie"),
        onAll: () => router.navigate("/series"),
      },
      ...GENRES.map((entry) => ({
        key: entry.key as string,
        title: entry[lang],
        items: items.filter((item) => (item.genres ?? []).includes(entry.key)),
        onAll: () => setGenre(entry.key),
      })),
    ].filter((shelf) => shelf.items.length > 0);
  }, [shelved, items, lang, t, router]);

  // iPhone's tab bar insets every tab but the home, whose banner runs under the status bar.
  const topInset = mode === "home" || Platform.OS !== "ios" ? insets.top : 0;
  const bottomInset =
    clearance + space.group + (mode === "home" && Platform.OS !== "web" ? insets.bottom + (Platform.OS === "ios" ? 56 : 0) : 0);

  const title = mode === "film" ? t.tabs.films : mode === "serie" ? t.tabs.series : t.tabs.favorites;

  const topBar = (
    <View className="min-h-[44px] flex-row items-center gap-stack">
      {mode === "home" ? (
        <Text
          accessibilityRole="header"
          style={{ fontFamily: displayFont, fontSize: 28, lineHeight: 34, letterSpacing: 1.5, textAlign: align }}
          className="flex-1 text-foreground"
        >
          GHOST <Text className="text-primary">TN</Text>
        </Text>
      ) : (
        <Text
          accessibilityRole="header"
          style={{ fontFamily: displayFont, fontSize: 34, lineHeight: 42, letterSpacing: 1, textAlign: align }}
          className="flex-1 text-foreground"
        >
          {title}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.otherLang}
        onPress={toggle}
        className="min-h-[44px] min-w-[44px] items-center justify-center px-2 active:opacity-60"
      >
        <Text className="text-[15px] font-semibold text-foreground">{t.otherLang}</Text>
      </Pressable>
      {mode === "home" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.admin}
          onPress={() => router.push("/admin")}
          className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
        >
          <SymbolView {...symbolProps("person.circle")} size={24} tintColor={c.foreground} />
        </Pressable>
      ) : null}
    </View>
  );

  const searchField =
    mode === "favorites" ? null : (
      <View
        className="min-h-[48px] flex-row items-center gap-stack rounded-full bg-secondary/90 px-inset"
        style={{ borderWidth: hairline, borderColor: `${c.foreground}1f` }}
      >
        <SymbolView {...symbolProps("magnifyingglass")} size={18} tintColor={c.mutedForeground} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.search}
          placeholderTextColor={c.mutedForeground}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={t.searchLabel}
          style={{ textAlign: align }}
          className="min-h-[48px] flex-1 text-[17px] text-foreground"
        />
        {searching ? (
          <Pressable
            onPress={() => setQuery("")}
            accessibilityRole="button"
            accessibilityLabel={t.clearSearch}
            className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
          >
            <SymbolView {...symbolProps("xmark.circle.fill")} size={18} tintColor={c.mutedForeground} />
          </Pressable>
        ) : null}
      </View>
    );

  const kept = featured ? favorite.isFavorite(featured.id) : false;
  const featuredGenres = featured ? describe.genres(featured) : [];

  const header = (
    <View>
      {/* The banner's layers and the bar keep their places whether or not a title is featured, so the search field keeps its focus. */}
      <View style={featured ? { minHeight: bannerHeight } : undefined}>
        {featured ? (
          <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
            <Poster item={featured} titleSize={0} style={{ flex: 1 }} />
            <LinearGradient
              colors={[`${c.background}d9`, `${c.background}40`, `${c.background}00`, `${c.background}e6`, c.background]}
              locations={[0, 0.24, 0.42, 0.82, 1]}
              style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
            />
          </View>
        ) : null}
        {featured ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${featured.title}, ${describe.category(featured)}. ${t.details}`}
            onPress={() => router.push({ pathname: "/media/[id]", params: { id: featured.id } })}
            style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
          />
        ) : null}
        <View style={{ paddingTop: topInset + space.stack }} className="gap-item px-margin" pointerEvents="box-none">
          {topBar}
          {searchField}
        </View>
        {featured ? <View className="flex-1" style={{ minHeight: space.hero }} pointerEvents="none" /> : null}
        {featured ? (
          <Animated.View
            entering={enter(0)}
            pointerEvents="box-none"
            style={{ gap: space.item, paddingHorizontal: space.margin, paddingBottom: space.inset }}
          >
            <View className="flex-row" pointerEvents="none">
              <View className="rounded-full bg-primary px-3 py-1">
                <Text className="text-[13px] font-semibold text-primary-foreground">{t.isNew}</Text>
              </View>
            </View>
            <Text
              numberOfLines={2}
              pointerEvents="none"
              style={{ fontFamily: displayFont, fontSize: 56, lineHeight: 64, letterSpacing: 0.5, textAlign: align }}
              className="text-foreground"
            >
              {featured.title}
            </Text>
            <Text pointerEvents="none" style={{ textAlign: align }} className="text-[15px] font-semibold text-foreground">
              {[describe.category(featured), ...featuredGenres].join("  •  ")}
            </Text>
            {featured.description ? (
              <Text
                numberOfLines={2}
                pointerEvents="none"
                style={{ textAlign: align }}
                className="text-[15px] leading-[21px] text-muted-foreground"
              >
                {featured.description}
              </Text>
            ) : null}
            <View className="flex-row gap-item pt-stack">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t.watch} ${featured.title}`}
                onPress={() => router.push({ pathname: "/media/[id]", params: { id: featured.id } })}
                className="min-h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-control bg-primary px-4 active:bg-primary/90"
              >
                <SymbolView {...symbolProps("play.fill", { android: "play_arrow" })} size={20} tintColor={c.primaryForeground} />
                <Text className="text-[17px] font-semibold text-primary-foreground">{t.watch}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={kept ? t.removeFavorite : t.addFavorite}
                accessibilityState={{ selected: kept }}
                onPress={() => favorite.toggle(featured.id)}
                className="min-h-[52px] flex-1 flex-row items-center justify-center gap-2 rounded-control bg-foreground/15 px-4 active:bg-foreground/25"
              >
                <SymbolView
                  {...(kept
                    ? symbolProps("heart.fill", { android: "favorite" })
                    : symbolProps("heart", { android: "favorite" }))}
                  size={20}
                  tintColor={kept ? c.primary : c.foreground}
                />
                <Text className="text-[17px] font-semibold text-foreground">{kept ? t.inMyList : t.myList}</Text>
              </Pressable>
            </View>
          </Animated.View>
        ) : null}
      </View>

      {mode === "favorites" ? (
        <View className="pb-inset" />
      ) : (
        <View className="gap-item px-margin pb-group pt-inset">
          <GenreChips value={genre} onChange={setGenre} />
          <SegmentedControl
            options={[
              { value: "all", label: t.allVersions },
              { value: "dubbed", label: "مدبلج" },
              { value: "subtitled", label: "مترجم" },
            ]}
            value={language}
            onChange={setLanguage}
          />
          {isSample ? (
            <Text style={{ textAlign: align }} className="text-[13px] text-muted-foreground">
              {t.sample}
            </Text>
          ) : null}
        </View>
      )}

      {shelves.map((shelf, index) => (
        <Animated.View key={shelf.key} entering={enter(index + 1)} style={{ paddingBottom: space.stack }}>
          <View className="min-h-[44px] flex-row items-center px-margin">
            <Text
              accessibilityRole="header"
              style={{ textAlign: align }}
              className="flex-1 text-[22px] font-bold text-foreground"
            >
              {shelf.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t.seeAll}, ${shelf.title}`}
              onPress={shelf.onAll}
              className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
            >
              <Text className="text-[15px] font-semibold text-muted-foreground">{t.seeAll}</Text>
            </Pressable>
          </View>
          {/* The shelf snaps by its left edge, so it keeps that direction in Arabic too. */}
          <View style={{ direction: "ltr" }} className="pt-stack">
            <Shelf
              data={shelf.items}
              keyExtractor={(item: MediaItem) => item.id}
              itemWidth={SHELF_CARD}
              accessibilityLabel={shelf.title}
              renderItem={(item: MediaItem) => <PosterCard item={item} width={SHELF_CARD} />}
            />
          </View>
        </Animated.View>
      ))}

      {ready && !shelved && narrowed && results.length > 0 ? (
        <Text
          accessibilityRole="header"
          style={{ textAlign: align }}
          className="px-margin pb-item text-[22px] font-bold text-foreground"
        >
          {searching ? t.results(results.length) : genre !== "all" ? genreName : VERSION_NAMES[language as "dubbed" | "subtitled"]}
        </Text>
      ) : null}
    </View>
  );

  let empty: React.ReactElement | undefined;
  if (status === "loading") {
    empty = (
      <View
        className="flex-row flex-wrap px-margin"
        style={{ columnGap: space.inset, rowGap: space.group }}
        accessibilityLabel={t.loading}
      >
        {Array.from({ length: columns * 2 }, (_, i) => (
          <View key={i} className="gap-stack" style={{ width: cardWidth }}>
            <View className="rounded-card bg-muted" style={{ height: Math.round(cardWidth * 1.5) }} />
            <View className="h-[16px] w-3/4 rounded-control bg-muted" />
            <View className="h-[12px] w-full rounded-control bg-muted" />
          </View>
        ))}
      </View>
    );
  } else if (status === "error") {
    empty = (
      <View className="items-center gap-item px-margin pt-pause">
        <Text className="text-center text-[17px] text-foreground">{t.loadError}</Text>
        <Text className="text-center text-[15px] text-muted-foreground">{t.loadErrorHint}</Text>
        <Button className="mt-stack" onPress={() => void loadMedia()}>
          {t.retry}
        </Button>
      </View>
    );
  } else if (!shelved) {
    const nothingKept = mode === "favorites" && source.length === 0;
    const [line, hint] = searching
      ? [t.noResultFor(query.trim()), t.tryOther]
      : genre !== "all"
        ? [t.noneInGenre(genreName), t.noneInGenreHint]
        : language !== "all"
          ? [t.noneInVersion(VERSION_NAMES[language]), t.noneInVersionHint]
          : nothingKept
            ? [t.favoritesEmpty, t.favoritesEmptyHint]
            : [t.noTitles, t.noTitlesHint];
    empty = (
      <View className="items-center gap-stack px-margin pt-pause">
        {nothingKept ? (
          <SymbolView {...symbolProps("heart", { android: "favorite" })} size={40} tintColor={c.mutedForeground} />
        ) : null}
        <Text className="text-center text-[17px] text-foreground">{line}</Text>
        <Text className="text-center text-[15px] text-muted-foreground">{hint}</Text>
        {nothingKept ? (
          <Button className="mt-item" onPress={() => router.navigate("/")}>
            {t.browse}
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      testID={`browse-${mode}`}
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        key={columns}
        style={{ direction }}
        data={ready && !shelved ? results : []}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        renderItem={({ item }) => <PosterCard item={item} width={cardWidth} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        columnWrapperStyle={{ gap: space.inset, paddingHorizontal: space.margin }}
        contentContainerStyle={{ paddingBottom: bottomInset }}
        keyboardShouldPersistTaps="handled"
        // In the browser any scroll, even one caused by the list changing, would take the focus from the search field.
        keyboardDismissMode={Platform.OS === "web" ? "none" : "on-drag"}
        showsVerticalScrollIndicator={false}
        refreshControl={
          isSample ? undefined : (
            <RefreshControl refreshing={refreshing} onRefresh={() => void loadMedia()} tintColor={c.primary} />
          )
        }
      />
    </KeyboardAvoidingView>
  );
}
