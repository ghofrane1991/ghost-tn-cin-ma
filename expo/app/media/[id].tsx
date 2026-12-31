import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/components/Poster";
import { Button } from "@/components/ui/Button";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { READABLE_WIDTH } from "@/lib/layout";
import { loadMedia, useMedia } from "@/lib/media";
import { categoryLabel, isVideoFile, pickVersion, type VersionKey, videoVersions } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { displayFont, space, useThemeColors } from "@/lib/theme";
import { videoLibrary } from "@/lib/video-player";

function addedOn(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `Ajouté le ${date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`;
}

export default function MediaDetailScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, items } = useMedia();
  const item = items.find((entry) => entry.id === id);
  const [choice, setChoice] = useState<VersionKey | null>(null);

  const heroWidth = Math.min(width, READABLE_WIDTH);
  const heroHeight = Math.min(Math.round(heroWidth * 1.4), 620);

  if (!item) {
    return (
      <View className="flex-1 bg-background">
        <ZoomTarget />
        <View
          className="flex-1 items-center justify-center gap-item px-margin"
          style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
        >
          {status === "loading" ? (
            <View className="w-full gap-item" accessibilityLabel="Chargement">
              <View className="rounded-hero bg-muted" style={{ height: 320 }} />
              <View className="h-[28px] w-2/3 rounded-control bg-muted" />
              <View className="h-[14px] w-full rounded-control bg-muted" />
              <View className="h-[14px] w-5/6 rounded-control bg-muted" />
            </View>
          ) : status === "error" ? (
            <>
              <Text className="text-center text-[17px] text-foreground">Impossible de charger ce titre.</Text>
              <Button onPress={() => void loadMedia()}>Réessayer</Button>
            </>
          ) : (
            <>
              <Text className="text-center text-[17px] text-foreground">Ce titre n'est plus disponible.</Text>
              <Button onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
                Retour au catalogue
              </Button>
            </>
          )}
        </View>
      </View>
    );
  }

  const date = addedOn(item.created_at);
  const versions = videoVersions(item);
  const current = pickVersion(versions, choice);
  const videoUrl = current?.url ?? null;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}
      showsVerticalScrollIndicator={false}
    >
      <ZoomTarget style={{ width: heroWidth, height: heroHeight, alignSelf: "center" }}>
        <Poster item={item} style={{ width: heroWidth, height: heroHeight }} />
        <LinearGradient
          pointerEvents="none"
          colors={[`${c.background}99`, `${c.background}00`, `${c.background}00`, c.background]}
          locations={[0, 0.22, 0.6, 1]}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
      </ZoomTarget>

      <View
        className="gap-inset px-margin"
        style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", marginTop: -space.pause }}
      >
        <View className="gap-stack">
          <Text className="text-[13px] font-semibold uppercase text-primary" style={{ letterSpacing: 1.2 }}>
            {categoryLabel(item.type)}
          </Text>
          <Text
            accessibilityRole="header"
            style={{ fontFamily: displayFont, fontSize: 52, lineHeight: 56, letterSpacing: 0.5 }}
            className="text-foreground"
          >
            {item.title}
          </Text>
          {date ? <Text className="text-[13px] text-muted-foreground">{date}</Text> : null}
        </View>

        <View className="gap-stack">
          {versions.length > 1 ? (
            <View accessibilityRole="radiogroup" accessibilityLabel="Version" className="gap-2">
              <Text className="text-[13px] font-semibold uppercase text-muted-foreground" style={{ letterSpacing: 1.2 }}>
                Choisir la version
              </Text>
              {versions.map((version) => {
                const selected = version.key === current?.key;
                return (
                  <Pressable
                    key={version.key}
                    accessibilityRole="radio"
                    accessibilityLabel={version.hint ? `${version.label}, ${version.hint}` : version.label}
                    accessibilityState={{ selected, checked: selected }}
                    aria-checked={selected}
                    onPress={() => setChoice(version.key)}
                    className={
                      selected
                        ? "min-h-[56px] flex-row items-center gap-3 rounded-control border border-primary bg-card px-4 py-2 active:bg-secondary"
                        : "min-h-[56px] flex-row items-center gap-3 rounded-control border border-border bg-card px-4 py-2 active:bg-secondary"
                    }
                  >
                    <View
                      className={
                        selected
                          ? "h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-primary"
                          : "h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-border"
                      }
                    >
                      {selected ? <View className="h-[10px] w-[10px] rounded-full bg-primary" /> : null}
                    </View>
                    <View className="flex-1">
                      <Text className="text-left text-[17px] font-semibold text-foreground">{version.label}</Text>
                      {version.hint ? (
                        <Text className="text-[13px] text-muted-foreground">{version.hint}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={current ? `Lecture de ${item.title}, ${current.label}` : `Lecture de ${item.title}`}
            accessibilityState={{ disabled: !videoUrl }}
            disabled={!videoUrl}
            onPress={() => {
              if (!videoUrl) return;
              // Video files play in the app's player; pages such as YouTube open in the browser window.
              if (videoLibrary && isVideoFile(videoUrl)) router.push({ pathname: "/lecture/[id]", params: { id: item.id, version: current?.key ?? "original" } });
              else void WebBrowser.openBrowserAsync(videoUrl).catch(() => {});
            }}
            className={
              videoUrl
                ? "min-h-[52px] flex-row items-center justify-center gap-2 rounded-control bg-primary px-4 active:bg-primary/90"
                : "min-h-[52px] flex-row items-center justify-center gap-2 rounded-control bg-muted px-4"
            }
          >
            <SymbolView
              {...symbolProps("play.fill", { android: "play_arrow" })}
              size={20}
              tintColor={videoUrl ? c.primaryForeground : c.mutedForeground}
            />
            <Text
              className={
                videoUrl
                  ? "text-[17px] font-semibold text-primary-foreground"
                  : "text-[17px] font-semibold text-muted-foreground"
              }
            >
              Lecture
            </Text>
          </Pressable>
          {versions.length === 1 && current && current.key !== "original" ? (
            <Text className="text-center text-[13px] text-muted-foreground">{current.label}</Text>
          ) : null}
          {videoUrl ? null : (
            <Text className="text-center text-[13px] text-muted-foreground">
              La vidéo de ce titre n'est pas encore disponible.
            </Text>
          )}
        </View>

        <Text className="text-[17px] leading-[26px] text-foreground">
          {item.description ?? "Aucune description disponible pour ce titre."}
        </Text>
      </View>
    </ScrollView>
  );
}
