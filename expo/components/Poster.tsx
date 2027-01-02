import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { SymbolView } from "expo-symbols";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

import type { MediaItem } from "@/lib/media-logic";
import { categoryOf } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { curtainShade, displayFont, useThemeColors } from "@/lib/theme";

type PosterProps = {
  item: MediaItem;
  style?: StyleProp<ViewStyle>;
  /** Corner radius; 0 for a poster that bleeds to the screen's edges. */
  rounded?: number;
  /** Size of the name on the title card drawn when the title has no picture; 0 where the name already stands beside it. */
  titleSize?: number;
};

/** A title's poster at the size its parent gives it; a title without a picture gets a curtain-red title card. */
export function Poster({ item, style, rounded = 0, titleSize = 24 }: PosterProps) {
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
        <LinearGradient
          colors={[curtainShade, c.card, c.background]}
          locations={[0, 0.6, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 12 }}
        >
          <SymbolView
            {...(isSeries ? symbolProps("tv") : symbolProps("film", { android: "movie" }))}
            size={titleSize > 0 ? 28 : 40}
            tintColor={`${c.foreground}99`}
          />
          {titleSize > 0 ? (
            <Text
              numberOfLines={3}
              style={{ fontFamily: displayFont, fontSize: titleSize, lineHeight: Math.round(titleSize * 1.2), letterSpacing: 0.5 }}
              className="text-center text-foreground"
            >
              {item.title}
            </Text>
          ) : null}
        </LinearGradient>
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
