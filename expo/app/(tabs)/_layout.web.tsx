import { Tabs } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";

import { FloatingTabBar } from "@/components/floating-tab-bar";
import { useAppLang } from "@/lib/app-i18n";
import { accent, TABS } from "@/lib/tabs";

export default function TabsLayout() {
  const { t } = useAppLang();
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarActiveTintColor: accent }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t.tabs[tab.key],
            tabBarIcon: ({ color, size }) => <SymbolView name={{ web: tab.web }} tintColor={color} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
