import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { useAppLang } from "@/lib/app-i18n";
import { accent, accentTint, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const tabs = usePlatformTabsOptions();
  const { t } = useAppLang();
  return (
    <NativeTabs {...tabs} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled">
      {TABS.map((tab) => (
        // The home banner runs under the status bar, so that tab pads its own content.
        <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets={tab.name === "index"}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{t.tabs[tab.key]}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
