import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { View, type StyleProp, type ViewStyle } from "react-native";

import type { MediaItem } from "@/lib/media-logic";
import { categoryOf } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type PosterProps = {
  item: MediaItem;
  style?: StyleProp<ViewStyle>;
  /** Corner radius; 0 for a poster that bleeds to the screen's edges. */
  rounded?: number;
};

/** A title's poster at the size its parent gives it, or a quiet mark when the row has no picture. */
export function Poster({ item, style, rounded = 0 }: PosterProps) {
  const c = useThemeColors();
  const source = item.localPoster ?? (item.poster_url ? { uri: item.poster_url } : null);
  const isSeries = categoryOf(item.type) === "serie";

  return (
    <View
      style={[{ borderRadius: rounded, overflow: "hidden", backgroundColor: c.card }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {source ? (
        <Image source={source} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={200} />
      ) : (
        <View className="flex-1 items-center justify-center">
          <SymbolView
            {...(isSeries ? symbolProps("tv") : symbolProps("film", { android: "movie" }))}
            size={36}
            tintColor={c.mutedForeground}
          />
        </View>
      )}
      {rounded > 0 ? (
        // A one-pixel light edge keeps a dark poster from melting into the ground.
        <View
          pointerEvents="none"
          className="absolute inset-0 border-hairline border-foreground/10"
          style={{ borderRadius: rounded }}
        />
      ) : null}
    </View>
  );
}
