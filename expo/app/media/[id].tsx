import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Poster } from "@/components/Poster";
import { Button } from "@/components/ui/Button";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { READABLE_WIDTH } from "@/lib/layout";
import { loadMedia, useMedia } from "@/lib/media";
import { categoryLabel, isVideoFile } from "@/lib/media-logic";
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
  const videoUrl = item.video_url ?? null;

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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Lecture de ${item.title}`}
            accessibilityState={{ disabled: !videoUrl }}
            disabled={!videoUrl}
            onPress={() => {
              if (!videoUrl) return;
              // Video files play in the app's player; pages such as YouTube open in the browser window.
              if (videoLibrary && isVideoFile(videoUrl)) router.push({ pathname: "/lecture/[id]", params: { id: item.id } });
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
