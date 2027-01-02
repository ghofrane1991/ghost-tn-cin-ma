import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import type { AdminStrings } from "@/lib/admin-i18n";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

type AdminBarProps = {
  title: string;
  t: AdminStrings;
  align: "left" | "right";
  onClose: () => void;
  onToggleLang: () => void;
};

/** The top bar of the admin screens: close, the screen's name, and the switch between French and Arabic. */
export function AdminBar({ title, t, align, onClose, onToggleLang }: AdminBarProps) {
  const c = useThemeColors();
  return (
    <View className="min-h-[52px] flex-row items-center gap-2 px-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.close}
        onPress={onClose}
        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
      >
        <SymbolView {...symbolProps("xmark")} size={22} tintColor={c.foreground} />
      </Pressable>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={{ textAlign: align }}
        className="flex-1 text-[17px] font-semibold text-foreground"
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.otherLang}
        onPress={onToggleLang}
        className="min-h-[44px] items-center justify-center rounded-control px-3 active:bg-secondary"
      >
        <Text className="text-[15px] font-semibold text-primary">{t.otherLang}</Text>
      </Pressable>
    </View>
  );
}
