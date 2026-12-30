import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { useMedia } from "@/lib/media";
import { pickVersion, videoVersions } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { videoElementFailed } from "@/lib/video-element";
import { videoLibrary } from "@/lib/video-player";

type Library = NonNullable<typeof videoLibrary>;

const LOAD_TIMEOUT_MS = 25000;

function Player({ library, url, title }: { library: Library; url: string; title: string }) {
  const player = library.useVideoPlayer(url, (p) => {
    p.play();
  });
  // An error is kept until the viewer retries: the player can report "loading" again right after failing.
  const [errored, setErrored] = useState(false);
  const [started, setStarted] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const apply = (next: typeof player.status) => {
      if (next === "error") setErrored(true);
      if (next === "readyToPlay") setStarted(true);
    };
    // Read once mounted too, so a status reached before the listener was attached is not missed.
    apply(player.status);
    const subscription = player.addListener("statusChange", (event) => apply(event.status));
    return () => subscription.remove();
  }, [player]);

  // A link that never answers would otherwise load forever.
  useEffect(() => {
    if (started) return;
    const timer = setTimeout(() => setTimedOut(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [started, attempt]);

  useEffect(() => {
    if (started || errored) return;
    const poll = setInterval(() => {
      if (videoElementFailed()) setErrored(true);
    }, 500);
    return () => clearInterval(poll);
  }, [started, errored]);

  const failed = errored || (timedOut && !started);

  if (failed) {
    return (
      <View className="flex-1 items-center justify-center gap-item px-margin">
        <Text accessibilityRole="alert" className="text-center text-[17px] font-semibold text-foreground">
          Impossible de lire cette vidéo.
        </Text>
        <Text className="text-center text-[15px] leading-[22px] text-muted-foreground">
          Le lien ne répond pas ou le fichier n'est pas lisible. Vérifiez votre connexion, ou ouvrez le lien dans le
          navigateur.
        </Text>
        <Button
          onPress={() => {
            setErrored(false);
            setTimedOut(false);
            setAttempt((n) => n + 1);
            void player
              .replaceAsync(url)
              .then(() => player.play())
              .catch(() => {});
          }}
        >
          Réessayer
        </Button>
        {/* Leaves the app: the phone's own browser opens the link. */}
        <Button variant="ghost" onPress={() => void Linking.openURL(url).catch(() => {})}>
          Ouvrir dans le navigateur
        </Button>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <library.VideoView
        player={player}
        nativeControls
        contentFit="contain"
        accessibilityLabel={`Vidéo de ${title}`}
        style={{ flex: 1, width: "100%" }}
      />
      {!started ? (
        <View
          pointerEvents="none"
          accessibilityRole="progressbar"
          accessibilityLabel="Chargement de la vidéo"
          className="justify-center gap-stack bg-background px-margin"
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        >
          <View className="rounded-hero bg-muted" style={{ height: 220 }} />
          <Text className="text-center text-[15px] text-muted-foreground">Chargement de la vidéo…</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function PlayerScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id, version } = useLocalSearchParams<{ id: string; version?: string }>();
  const { status, items } = useMedia();
  const item = items.find((entry) => entry.id === id);
  const chosen = item ? pickVersion(videoVersions(item), version) : null;
  const url = chosen?.url ?? null;
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  return (
    <View
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <View className="min-h-[52px] flex-row items-center gap-2 px-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la vidéo"
          onPress={close}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
        >
          <SymbolView {...symbolProps("xmark")} size={22} tintColor={c.foreground} />
        </Pressable>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">
            {item?.title ?? ""}
          </Text>
          {chosen ? (
            <Text numberOfLines={1} className="text-[13px] text-muted-foreground">
              {chosen.label}
            </Text>
          ) : null}
        </View>
      </View>

      {url && videoLibrary && item ? (
        <Player key={url} library={videoLibrary} url={url} title={item.title} />
      ) : status === "loading" ? (
        <View className="flex-1 justify-center px-margin" accessibilityLabel="Chargement">
          <View className="rounded-hero bg-muted" style={{ height: 220 }} />
        </View>
      ) : (
        <View className="flex-1 items-center justify-center gap-item px-margin">
          <Text className="text-center text-[17px] text-foreground">
            La vidéo de ce titre n'est pas encore disponible.
          </Text>
          <Button onPress={close}>Retour</Button>
        </View>
      )}
    </View>
  );
}
