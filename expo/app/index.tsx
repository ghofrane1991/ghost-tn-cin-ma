import { LinearGradient } from "expo-linear-gradient";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/components/Poster";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { ZoomLink } from "@/components/ui/ZoomLink";
import { useColumns } from "@/lib/layout";
import { loadMedia, useMedia } from "@/lib/media";
import { categoryLabel, filterMedia, type CategoryFilter, type MediaItem } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { displayFont, radius, space, useThemeColors } from "@/lib/theme";

const CATEGORIES: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "Tout" },
  { value: "film", label: "Films" },
  { value: "serie", label: "Séries" },
];

export default function HomeScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const grid = useColumns(150, space.inset);
  const columns = Math.max(2, grid.columns);
  const cardWidth = (windowWidth - space.margin * 2 - space.inset * (columns - 1)) / columns;

  const { status, items, isSample, refreshing } = useMedia();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const results = useMemo(() => filterMedia(items, query, category), [items, query, category]);
  const searching = query.trim().length > 0;
  // The newest title opens the screen, unless the person is searching.
  const featured = !searching && status === "ready" ? results[0] : undefined;
  const wall = featured ? results.slice(1) : results;

  const header = (
    <View>
      <View style={{ paddingTop: insets.top + space.item }} className="gap-item px-margin pb-inset">
        <Text
          accessibilityRole="header"
          style={{ fontFamily: displayFont, fontSize: 28, lineHeight: 34, letterSpacing: 1.5 }}
          className="text-foreground"
        >
          GHOST <Text className="text-primary">TN</Text>
        </Text>

        <View className="min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-item">
          <SymbolView {...symbolProps("magnifyingglass")} size={18} tintColor={c.mutedForeground} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Rechercher un film ou une série"
            placeholderTextColor={c.mutedForeground}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Rechercher"
            className="min-h-[44px] flex-1 text-[17px] text-foreground"
          />
          {searching ? (
            <Pressable
              onPress={() => setQuery("")}
              accessibilityRole="button"
              accessibilityLabel="Effacer la recherche"
              className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
            >
              <SymbolView {...symbolProps("xmark.circle.fill")} size={18} tintColor={c.mutedForeground} />
            </Pressable>
          ) : null}
        </View>

        <SegmentedControl options={CATEGORIES} value={category} onChange={setCategory} />

        {isSample ? (
          <Text className="text-[13px] text-muted-foreground">
            Titres d'exemple, remplacés par votre catalogue dès la connexion.
          </Text>
        ) : null}
      </View>

      {featured ? <Featured item={featured} width={windowWidth} /> : null}

      {status === "ready" && wall.length > 0 ? (
        <Text accessibilityRole="header" className="px-margin pb-item text-[22px] font-bold text-foreground">
          {searching
            ? `${results.length} résultat${results.length > 1 ? "s" : ""}`
            : category === "film"
              ? "Tous les films"
              : category === "serie"
                ? "Toutes les séries"
                : "À découvrir"}
        </Text>
      ) : null}
    </View>
  );

  let empty: React.ReactElement | undefined;
  if (status === "loading") {
    empty = <WallSkeleton columns={columns} cardWidth={cardWidth} />;
  } else if (status === "error") {
    empty = (
      <View className="items-center gap-item px-margin pt-pause">
        <Text className="text-center text-[17px] text-foreground">Impossible de charger le catalogue.</Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          Vérifiez votre connexion, puis réessayez.
        </Text>
        <Button className="mt-stack" onPress={() => void loadMedia()}>
          Réessayer
        </Button>
      </View>
    );
  } else if (!featured) {
    empty = (
      <View className="items-center gap-stack px-margin pt-pause">
        <Text className="text-center text-[17px] text-foreground">
          {searching ? `Aucun résultat pour « ${query.trim()} »` : "Aucun titre pour le moment"}
        </Text>
        <Text className="text-center text-[15px] text-muted-foreground">
          {searching
            ? "Essayez un autre mot ou une autre catégorie."
            : "Les films et séries ajoutés au catalogue apparaîtront ici."}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <FlatList
        key={columns}
        data={status === "ready" ? wall : []}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        renderItem={({ item }) => <WallCard item={item} width={cardWidth} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        columnWrapperStyle={{ gap: space.inset, paddingHorizontal: space.margin }}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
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

/** The newest title: its poster across the whole screen, melting into the ground under its name. */
function Featured({ item, width }: { item: MediaItem; width: number }) {
  const c = useThemeColors();
  const height = Math.min(Math.round(width * 1.2), 560);
  return (
    <ZoomLink
      href={{ pathname: "/media/[id]", params: { id: item.id } }}
      accessibilityLabel={`${item.title}, ${categoryLabel(item.type)}. Voir les détails`}
      style={{ marginBottom: space.group }}
    >
      <View style={{ width, height }}>
        <Poster item={item} style={{ width, height }} />
        <LinearGradient
          pointerEvents="none"
          colors={[`${c.background}00`, `${c.background}cc`, c.background]}
          locations={[0.35, 0.72, 1]}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
        <View className="absolute bottom-0 left-0 right-0 gap-stack px-margin">
          <Text className="text-[13px] font-semibold uppercase text-primary" style={{ letterSpacing: 1.2 }}>
            Nouveauté · {categoryLabel(item.type)}
          </Text>
          <Text
            numberOfLines={2}
            style={{ fontFamily: displayFont, fontSize: 52, lineHeight: 56, letterSpacing: 0.5 }}
            className="text-foreground"
          >
            {item.title}
          </Text>
          {item.description ? (
            <Text numberOfLines={2} className="text-[15px] leading-[21px] text-muted-foreground">
              {item.description}
            </Text>
          ) : null}
        </View>
      </View>
    </ZoomLink>
  );
}

function WallCard({ item, width }: { item: MediaItem; width: number }) {
  return (
    <ZoomLink
      href={{ pathname: "/media/[id]", params: { id: item.id } }}
      accessibilityLabel={`${item.title}, ${categoryLabel(item.type)}. Voir les détails`}
      style={{ width, marginBottom: space.group }}
    >
      <View className="gap-stack active:opacity-80">
        <Poster item={item} rounded={radius.card} style={{ width, height: Math.round(width * 1.5) }} />
        <View className="gap-inline">
          <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">
            {item.title}
          </Text>
          <Text numberOfLines={2} className="text-[13px] leading-[18px] text-muted-foreground">
            {item.description ?? categoryLabel(item.type)}
          </Text>
        </View>
      </View>
    </ZoomLink>
  );
}

function WallSkeleton({ columns, cardWidth }: { columns: number; cardWidth: number }) {
  return (
    <View
      className="flex-row flex-wrap px-margin"
      style={{ columnGap: space.inset, rowGap: space.group }}
      accessibilityLabel="Chargement du catalogue"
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
}
