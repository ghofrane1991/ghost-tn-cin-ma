import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Poster } from "@/components/Poster";
import { useToast } from "@/components/ui/Toast";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { useAppLang } from "@/lib/app-i18n";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { tick } from "@/lib/haptics";
import { GENRES, categoryOf, isDubbed, isSubtitled, type GenreFilter, type MediaItem } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { hairline, radius, space, useThemeColors } from "@/lib/theme";

/** Adds or removes a favourite at once, and offers the way back. */
export function useFavoriteToggle() {
  const toast = useToast();
  const { t } = useAppLang();
  const favorites = useFavorites();
  return {
    isFavorite: (id: string) => favorites.includes(id),
    toggle: (id: string) => {
      const removing = favorites.includes(id);
      toggleFavorite(id);
      tick();
      toast.show({
        message: removing ? t.favoriteRemoved : t.favoriteAdded,
        symbol: removing ? "heart.slash" : "heart.fill",
        action: { label: t.undo, onPress: () => toggleFavorite(id) },
      });
    },
  };
}

/** What a title is, in the chosen language: its genres, or its category when it has none. */
export function useDescribe() {
  const { t, lang } = useAppLang();
  return {
    category: (item: MediaItem) => (categoryOf(item.type) === "serie" ? t.serie : t.film),
    genres: (item: MediaItem) => GENRES.filter((genre) => (item.genres ?? []).includes(genre.key)).map((genre) => genre[lang]),
  };
}

/** One title on a wall or a shelf: its poster, its name and what it is. Touch and hold to keep it. */
export function PosterCard({ item, width }: { item: MediaItem; width: number }) {
  const c = useThemeColors();
  const { t, align } = useAppLang();
  const describe = useDescribe();
  const favorite = useFavoriteToggle();
  const kept = favorite.isFavorite(item.id);
  const genres = describe.genres(item);
  const badges = [isDubbed(item) ? "مدبلج" : null, isSubtitled(item) ? "مترجم" : null].filter(
    (label): label is string => label != null,
  );
  return (
    <ZoomLink
      href={{ pathname: "/media/[id]", params: { id: item.id } }}
      accessibilityLabel={`${item.title}, ${describe.category(item)}. ${t.details}`}
      style={{ width, marginBottom: space.group }}
      menu={[{ title: kept ? t.removeFavorite : t.addFavorite, onPress: () => favorite.toggle(item.id) }]}
    >
      <View className="gap-stack">
        <View>
          <Poster
            item={item}
            rounded={radius.card}
            titleSize={Math.round(width / 6)}
            style={{ width, height: Math.round(width * 1.5) }}
          />
          {badges.length > 0 ? (
            <View pointerEvents="none" className="absolute bottom-2 left-2 flex-row gap-1.5">
              {badges.map((label) => (
                <View
                  key={label}
                  className="rounded-control bg-background/80 px-2 py-0.5"
                  style={{ borderWidth: hairline, borderColor: `${c.foreground}33` }}
                >
                  <Text className="text-[11px] font-semibold text-foreground">{label}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {kept ? (
            <View
              pointerEvents="none"
              className="absolute right-2 top-2 h-[28px] w-[28px] items-center justify-center rounded-full bg-background/80"
            >
              <SymbolView {...symbolProps("heart.fill", { android: "favorite" })} size={16} tintColor={c.primary} />
            </View>
          ) : null}
        </View>
        <View className="gap-inline">
          <Text numberOfLines={1} style={{ textAlign: align }} className="text-[15px] font-semibold text-foreground">
            {item.title}
          </Text>
          <Text numberOfLines={1} style={{ textAlign: align }} className="text-[13px] text-muted-foreground">
            {genres.length > 0 ? genres.join(", ") : describe.category(item)}
          </Text>
        </View>
      </View>
    </ZoomLink>
  );
}

/** The genre filter: one row that scrolls sideways, the chosen genre in curtain red. */
export function GenreChips({ value, onChange }: { value: GenreFilter; onChange: (genre: GenreFilter) => void }) {
  const { t, lang } = useAppLang();
  const chips: { value: GenreFilter; label: string }[] = [
    { value: "all", label: t.allGenres },
    ...GENRES.map((genre) => ({ value: genre.key as GenreFilter, label: genre[lang] })),
  ];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityRole="tablist"
      accessibilityLabel={t.genres}
      style={{ marginHorizontal: -space.margin }}
      contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}
    >
      {chips.map((chip) => {
        const selected = chip.value === value;
        return (
          <Pressable
            key={chip.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onChange(chip.value)}
            className={
              selected
                ? "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary px-4"
                : "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-secondary px-4 active:opacity-70"
            }
          >
            <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>
              {chip.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
