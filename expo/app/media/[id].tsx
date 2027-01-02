import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDescribe, useFavoriteToggle } from "@/components/catalogue";
import { Poster } from "@/components/Poster";
import { Button } from "@/components/ui/Button";
import { ZoomTarget } from "@/components/ui/ZoomLink";
import { useAppLang } from "@/lib/app-i18n";
import { READABLE_WIDTH } from "@/lib/layout";
import { loadMedia, useMedia } from "@/lib/media";
import { isVideoFile, pickVersion, type VersionKey, videoVersions } from "@/lib/media-logic";
import { useEntrance } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { displayFont, space, useThemeColors } from "@/lib/theme";
import { videoLibrary } from "@/lib/video-player";

export default function MediaDetailScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t, lang, direction, align } = useAppLang();
  const describe = useDescribe();
  const favorite = useFavoriteToggle();
  const enter = useEntrance("detail");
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
            <View className="w-full gap-item" accessibilityLabel={t.loading}>
              <View className="rounded-hero bg-muted" style={{ height: 320 }} />
              <View className="h-[28px] w-2/3 rounded-control bg-muted" />
              <View className="h-[14px] w-full rounded-control bg-muted" />
              <View className="h-[14px] w-5/6 rounded-control bg-muted" />
            </View>
          ) : status === "error" ? (
            <>
              <Text className="text-center text-[17px] text-foreground">{t.titleError}</Text>
              <Button onPress={() => void loadMedia()}>{t.retry}</Button>
            </>
          ) : (
            <>
              <Text className="text-center text-[17px] text-foreground">{t.titleGone}</Text>
              <Button onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>
                {t.backToCatalogue}
              </Button>
            </>
          )}
        </View>
      </View>
    );
  }

  const added = item.created_at ? new Date(item.created_at) : null;
  const date =
    added && !Number.isNaN(added.getTime())
      ? t.addedOn(added.toLocaleDateString(lang === "ar" ? "ar-TN" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }))
      : null;
  const versions = videoVersions(item);
  const current = pickVersion(versions, choice);
  const videoUrl = current?.url ?? null;
  const kept = favorite.isFavorite(item.id);
  const tags = [describe.category(item), ...describe.genres(item)];

  const play = () => {
    if (!videoUrl) return;
    // Video files play in the app's player; pages such as YouTube open in the browser window.
    if (videoLibrary && isVideoFile(videoUrl))
      router.push({ pathname: "/lecture/[id]", params: { id: item.id, version: current?.key ?? "original" } });
    else void WebBrowser.openBrowserAsync(videoUrl).catch(() => {});
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: insets.bottom + space.pause }}
      showsVerticalScrollIndicator={false}
    >
      <ZoomTarget style={{ width: heroWidth, height: heroHeight, alignSelf: "center" }}>
        <Poster item={item} titleSize={0} style={{ width: heroWidth, height: heroHeight }} />
        <LinearGradient
          pointerEvents="none"
          colors={[`${c.background}b3`, `${c.background}00`, `${c.background}00`, `${c.background}e6`, c.background]}
          locations={[0, 0.22, 0.5, 0.86, 1]}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
      </ZoomTarget>

      <View
        className="gap-inset px-margin"
        style={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", marginTop: -space.hero, direction }}
      >
        <Animated.View entering={enter(0)} style={{ gap: space.item }}>
          <Text
            accessibilityRole="header"
            style={{ fontFamily: displayFont, fontSize: 56, lineHeight: 64, letterSpacing: 0.5, textAlign: align }}
            className="text-foreground"
          >
            {item.title}
          </Text>
          <View className="flex-row flex-wrap gap-stack">
            {tags.map((tag, index) => (
              <View key={tag} className={index === 0 ? "rounded-full bg-primary px-3 py-1" : "rounded-full bg-secondary px-3 py-1"}>
                <Text className={index === 0 ? "text-[13px] font-semibold text-primary-foreground" : "text-[13px] text-foreground"}>
                  {tag}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ gap: space.item }}>
          <View className="flex-row gap-item">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={current ? `${t.watch} ${item.title}, ${current.label}` : `${t.watch} ${item.title}`}
              accessibilityState={{ disabled: !videoUrl }}
              disabled={!videoUrl}
              onPress={play}
              className={
                videoUrl
                  ? "min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-control bg-primary px-4 active:bg-primary/90"
                  : "min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-control bg-muted px-4"
              }
            >
              <SymbolView
                {...symbolProps("play.fill", { android: "play_arrow" })}
                size={24}
                tintColor={videoUrl ? c.primaryForeground : c.mutedForeground}
              />
              <Text
                className={
                  videoUrl
                    ? "text-[17px] font-bold text-primary-foreground"
                    : "text-[17px] font-bold text-muted-foreground"
                }
              >
                {t.watch}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={kept ? t.removeFavorite : t.addFavorite}
              accessibilityState={{ selected: kept }}
              onPress={() => favorite.toggle(item.id)}
              className="min-h-[56px] min-w-[56px] items-center justify-center rounded-control bg-secondary active:bg-foreground/20"
            >
              <SymbolView
                {...(kept
                  ? symbolProps("heart.fill", { android: "favorite" })
                  : symbolProps("heart", { android: "favorite" }))}
                size={24}
                tintColor={kept ? c.primary : c.foreground}
              />
            </Pressable>
          </View>
          {versions.length === 1 && current && current.key !== "original" ? (
            <Text className="text-center text-[13px] text-muted-foreground">{current.label}</Text>
          ) : null}
          {videoUrl ? null : <Text className="text-center text-[13px] text-muted-foreground">{t.noVideo}</Text>}

          {versions.length > 1 ? (
            <View accessibilityRole="radiogroup" accessibilityLabel={t.chooseVersion} className="gap-stack pt-stack">
              <Text style={{ textAlign: align }} className="text-[15px] font-semibold text-muted-foreground">
                {t.chooseVersion}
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
                      <Text style={{ textAlign: align }} className="text-[17px] font-semibold text-foreground">
                        {version.label}
                      </Text>
                      {version.hint ? (
                        <Text style={{ textAlign: align }} className="text-[13px] text-muted-foreground">
                          {version.hint}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </Animated.View>

        <Animated.View entering={enter(2)} style={{ gap: space.stack }}>
          <Text style={{ textAlign: align }} className="text-[17px] leading-[26px] text-foreground">
            {item.description ?? t.noDescription}
          </Text>
          {date ? (
            <Text style={{ textAlign: align }} className="text-[13px] text-muted-foreground">
              {date}
            </Text>
          ) : null}
        </Animated.View>
      </View>
    </ScrollView>
  );
}
