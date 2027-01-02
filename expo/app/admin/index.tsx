import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AdminBar } from "@/components/AdminBar";
import { Poster } from "@/components/Poster";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAdminLang, type AdminStrings } from "@/lib/admin-i18n";
import { filterAdmin, type AdminFilter } from "@/lib/admin-logic";
import { signIn, signOut, useAdminSession } from "@/lib/admin-session";
import { readable } from "@/lib/layout";
import { loadMedia, useMedia } from "@/lib/media";
import { categoryOf, type MediaItem } from "@/lib/media-logic";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

function SignInForm({ t, align }: { t: AdminStrings; align: "left" | "right" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !password) return setProblem(t.missing);
    setBusy(true);
    setProblem(null);
    const result = await signIn(email, password);
    setBusy(false);
    if (result === "invalid") setProblem(t.invalid);
    else if (result === "network") setProblem(t.network);
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 20, gap: 16 }]}>
      <View className="gap-inline">
        <Text style={{ textAlign: align }} className="text-[22px] font-bold text-foreground">
          {t.signInTitle}
        </Text>
        <Text style={{ textAlign: align }} className="text-[15px] text-muted-foreground">
          {t.signInHint}
        </Text>
      </View>
      <View className="gap-stack">
        <Text style={{ textAlign: align }} className="text-[15px] text-muted-foreground">
          {t.email}
        </Text>
        <Input
          value={email}
          onChangeText={setEmail}
          accessibilityLabel={t.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
      </View>
      <View className="gap-stack">
        <Text style={{ textAlign: align }} className="text-[15px] text-muted-foreground">
          {t.password}
        </Text>
        <Input
          value={password}
          onChangeText={setPassword}
          accessibilityLabel={t.password}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
        />
      </View>
      {problem ? (
        <Text accessibilityRole="alert" style={{ textAlign: align }} className="text-[15px] text-destructive">
          {problem}
        </Text>
      ) : null}
      <Button disabled={busy} onPress={() => void submit()}>
        {busy ? t.signingIn : t.signIn}
      </Button>
    </ScrollView>
  );
}

function Row({ item, t, align, onPress }: { item: MediaItem; t: AdminStrings; align: "left" | "right"; onPress: () => void }) {
  const tags = [
    categoryOf(item.type) === "serie" ? t.serie : t.film,
    item.video_url_dubbed ? t.tagDubbed : null,
    item.video_url_subtitled ? t.tagSubtitled : null,
  ].filter((tag): tag is string => tag != null);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${tags.join(", ")}`}
      onPress={onPress}
      className="min-h-[88px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      <Poster item={item} rounded={6} style={{ width: 48, height: 72 }} />
      <View className="flex-1 gap-stack">
        <Text numberOfLines={2} style={{ textAlign: align }} className="text-[17px] font-semibold text-foreground">
          {item.title}
        </Text>
        <View className="flex-row flex-wrap gap-stack">
          {tags.map((tag, index) => (
            <View key={tag} className={index === 0 ? "rounded-full bg-secondary px-2 py-0.5" : "rounded-full bg-primary/15 px-2 py-0.5"}>
              <Text className={index === 0 ? "text-[13px] text-muted-foreground" : "text-[13px] text-primary"}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

export default function AdminScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { t, direction, align, toggle } = useAdminLang();
  const session = useAdminSession();
  const { status, items } = useMedia();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AdminFilter>("all");

  const results = useMemo(() => filterAdmin(items, query, filter), [items, query, filter]);
  const narrowed = query.trim().length > 0 || filter !== "all";
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const filters: { value: AdminFilter; label: string }[] = [
    { value: "all", label: t.filterAll },
    { value: "film", label: t.filterFilm },
    { value: "serie", label: t.filterSerie },
    { value: "dubbed", label: t.filterDubbed },
    { value: "subtitled", label: t.filterSubtitled },
  ];

  const header = (
    <View className="gap-item pb-stack">
      <View className="mx-margin min-h-[44px] flex-row items-center gap-stack rounded-control bg-input px-item">
        <SymbolView {...symbolProps("magnifyingglass")} size={18} tintColor={c.mutedForeground} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.search}
          placeholderTextColor={c.mutedForeground}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={t.search}
          style={{ textAlign: align }}
          className="min-h-[44px] flex-1 text-[17px] text-foreground"
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        accessibilityRole="tablist"
      >
        {filters.map((option) => {
          const selected = option.value === filter;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              aria-selected={selected}
              onPress={() => setFilter(option.value)}
              className={
                selected
                  ? "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary px-4"
                  : "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-secondary px-4 active:opacity-70"
              }
            >
              <Text className={selected ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  let empty: React.ReactElement;
  if (status === "loading") {
    empty = (
      <View className="gap-item px-margin pt-stack" accessibilityLabel={t.admin}>
        {[0, 1, 2, 3].map((n) => (
          <View key={n} className="flex-row items-center gap-item">
            <View className="rounded-control bg-muted" style={{ width: 48, height: 72 }} />
            <View className="h-[18px] flex-1 rounded-control bg-muted" />
          </View>
        ))}
      </View>
    );
  } else if (status === "error") {
    empty = (
      <View className="items-center gap-item px-margin pt-pause">
        <Text className="text-center text-[17px] text-foreground">{t.loadError}</Text>
        <Button onPress={() => void loadMedia()}>{t.retry}</Button>
      </View>
    );
  } else {
    empty = (
      <View className="items-center gap-stack px-margin pt-pause">
        <Text className="text-center text-[17px] text-foreground">{narrowed ? t.noResult : t.emptyList}</Text>
        {narrowed ? null : <Text className="text-center text-[15px] text-muted-foreground">{t.emptyHint}</Text>}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View
        className="flex-1 bg-background"
        style={{ direction, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}
      >
        <AdminBar title={t.admin} t={t} align={align} onClose={close} onToggleLang={toggle} />

        {session.status === "restoring" ? (
          <View className="gap-item px-margin pt-inset" accessibilityLabel={t.admin}>
            <View className="h-[28px] w-2/3 rounded-control bg-muted" />
            <View className="h-[44px] rounded-control bg-muted" />
            <View className="h-[44px] rounded-control bg-muted" />
          </View>
        ) : session.status === "signedOut" ? (
          <SignInForm t={t} align={align} />
        ) : (
          <>
            <FlatList
              style={{ flex: 1 }}
              data={status === "ready" ? results : []}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Row
                  item={item}
                  t={t}
                  align={align}
                  onPress={() => router.push({ pathname: "/admin/titre/[id]", params: { id: item.id } })}
                />
              )}
              ItemSeparatorComponent={() => <View className="mx-margin h-hairline bg-border" />}
              ListHeaderComponent={header}
              ListEmptyComponent={empty}
              ListFooterComponent={
                <View className="items-center gap-inline px-margin pt-group">
                  {session.email ? <Text className="text-[13px] text-muted-foreground">{session.email}</Text> : null}
                  <Button variant="ghost" onPress={() => void signOut()}>
                    {t.signOut}
                  </Button>
                </View>
              }
              contentContainerStyle={{ paddingTop: 8, paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            />
            <View className="px-margin pt-stack" style={{ paddingBottom: insets.bottom + 12 }}>
              <Button onPress={() => router.push({ pathname: "/admin/titre/[id]", params: { id: "nouveau" } })}>
                {t.add}
              </Button>
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
