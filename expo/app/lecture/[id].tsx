import { useEvent } from "expo";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import * as WebBrowser from "expo-web-browser";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { useMedia } from "@/lib/media";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { videoLibrary } from "@/lib/video-player";

type Library = NonNullable<typeof videoLibrary>;

function Player({ library, url, title }: { library: Library; url: string; title: string }) {
  const player = library.useVideoPlayer(url, (p) => {
    p.play();
  });
  const { status } = useEvent(player, "statusChange", { status: player.status });

  if (status === "error") {
    return (
      <View className="flex-1 items-center justify-center gap-item px-margin">
        <Text className="text-center text-[17px] text-foreground">Impossible de lire cette vidéo.</Text>
        <Button onPress={() => void player.replaceAsync(url).then(() => player.play())}>Réessayer</Button>
        <Button variant="ghost" onPress={() => void WebBrowser.openBrowserAsync(url).catch(() => {})}>
          Ouvrir dans le navigateur
        </Button>
      </View>
    );
  }

  return (
    <library.VideoView
      player={player}
      nativeControls
      contentFit="contain"
      accessibilityLabel={`Vidéo de ${title}`}
      style={{ flex: 1, width: "100%" }}
    />
  );
}

export default function PlayerScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status, items } = useMedia();
  const item = items.find((entry) => entry.id === id);
  const url = item?.video_url ?? null;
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
        <Text numberOfLines={1} className="flex-1 text-[17px] font-semibold text-foreground">
          {item?.title ?? ""}
        </Text>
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
