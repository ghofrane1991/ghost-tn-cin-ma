import { Image } from "expo-image";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AdminBar } from "@/components/AdminBar";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { createTitle, deleteTitle, updateTitle, type WriteResult } from "@/lib/admin-api";
import { useAdminLang } from "@/lib/admin-i18n";
import {
  columnsChanged,
  columnsForNew,
  emptyForm,
  formFromItem,
  validateForm,
  type FormErrors,
  type FormField,
  type TitleForm,
} from "@/lib/admin-logic";
import { useAdminSession } from "@/lib/admin-session";
import { success } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { useMedia } from "@/lib/media";
import { GENRES, playableUrl, type Category, type GenreKey } from "@/lib/media-logic";
import { canPickPhoto, pickAndUploadPoster } from "@/lib/poster-upload";

const NEW = "nouveau";

export default function TitleFormScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { t, lang, direction, align, toggle } = useAdminLang();
  const session = useAdminSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === NEW;
  const { status, items } = useMedia();
  const item = isNew ? undefined : items.find((entry) => entry.id === id);

  // Edits start from the saved title; nothing typed is lost if the catalogue reloads meanwhile.
  const [draft, setDraft] = useState<TitleForm | null>(null);
  const form = draft ?? (isNew ? emptyForm : item ? formFromItem(item) : null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState<"save" | "delete" | "upload" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace("/admin"));

  if (session.status === "signedOut") return <Redirect href="/admin" />;

  const toggleGenre = (key: GenreKey) => {
    if (!form) return;
    const chosen = form.genres.includes(key);
    setDraft({ ...form, genres: chosen ? form.genres.filter((other) => other !== key) : [...form.genres, key] });
  };

  const change = (field: Exclude<FormField, "genres">, value: string) => {
    if (!form) return;
    setDraft({ ...form, [field]: value });
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
  };

  const report = (result: WriteResult) =>
    setProblem(
      result === "forbidden"
        ? t.forbidden
        : result === "signedOut"
          ? t.sessionEnded
          : result === "missingColumn"
            ? t.missingColumn
            : t.failed,
    );

  const save = async () => {
    if (!form || busy) return;
    const found = validateForm(form);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;
    setBusy("save");
    let result: WriteResult = "ok";
    if (isNew) result = await createTitle(columnsForNew(form));
    else if (item) {
      const changes = columnsChanged(form, item);
      if (Object.keys(changes).length > 0) result = await updateTitle(item.id, changes);
    }
    setBusy(null);
    if (result !== "ok") return report(result);
    success();
    toast.show({ message: isNew ? t.added : t.saved, symbol: "checkmark" });
    close();
  };

  const remove = async () => {
    if (!item || busy) return;
    setBusy("delete");
    setProblem(null);
    const result = await deleteTitle(item.id);
    setBusy(null);
    if (result !== "ok") {
      setConfirming(false);
      return report(result);
    }
    toast.show({ message: t.deleted, symbol: "trash" });
    close();
  };

  const pickPhoto = async () => {
    if (!form || busy) return;
    setBusy("upload");
    setProblem(null);
    const result = await pickAndUploadPoster();
    setBusy(null);
    if (result.status === "ok") setDraft({ ...form, posterUrl: result.url });
    else if (result.status === "forbidden") setProblem(t.forbidden);
    else if (result.status === "signedOut") setProblem(t.sessionEnded);
    else if (result.status === "failed") setProblem(t.uploadFailed);
  };

  const label = (text: string) => (
    <Text style={{ textAlign: align }} className="text-[15px] text-muted-foreground">
      {text}
    </Text>
  );
  const fieldError = (field: FormField) =>
    errors[field] ? (
      <Text accessibilityRole="alert" style={{ textAlign: align }} className="text-[13px] text-destructive">
        {errors[field] === "required" ? t.required : t.link}
      </Text>
    ) : null;
  const linkField = (field: "posterUrl" | "dubbedUrl" | "subtitledUrl" | "originalUrl", text: string) =>
    form ? (
      <View className="gap-stack">
        {label(text)}
        <Input
          value={form[field]}
          onChangeText={(value) => change(field, value)}
          accessibilityLabel={text}
          placeholder="https://"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          // Web addresses read left to right in both languages.
          style={{ textAlign: "left", writingDirection: "ltr" }}
        />
        {fieldError(field)}
      </View>
    ) : null;

  const posterPreview = form ? playableUrl(form.posterUrl) : null;
  const categories: { value: Category; label: string }[] = [
    { value: "film", label: t.film },
    { value: "serie", label: t.serie },
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View
        className="flex-1 bg-background"
        style={{ direction, paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }}
      >
        <AdminBar title={isNew ? t.newTitle : t.editTitle} t={t} align={align} onClose={close} onToggleLang={toggle} />

        {!form ? (
          status === "loading" || session.status === "restoring" ? (
            <View className="gap-item px-margin pt-inset" accessibilityLabel={t.editTitle}>
              <View className="h-[44px] rounded-control bg-muted" />
              <View className="h-[96px] rounded-control bg-muted" />
              <View className="h-[44px] rounded-control bg-muted" />
            </View>
          ) : (
            <View className="flex-1 items-center justify-center gap-item px-margin">
              <Text className="text-center text-[17px] text-foreground">{t.notFound}</Text>
              <Button onPress={close}>{t.back}</Button>
            </View>
          )
        ) : (
          <>
            <ScrollView
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[readable, { padding: 20, gap: 16 }]}
            >
              <View className="gap-stack">
                {label(t.name)}
                <Input
                  value={form.title}
                  onChangeText={(value) => change("title", value)}
                  accessibilityLabel={t.name}
                  style={{ textAlign: align }}
                />
                {fieldError("title")}
              </View>

              <View className="gap-stack">
                {label(t.description)}
                <Input
                  value={form.description}
                  onChangeText={(value) => change("description", value)}
                  accessibilityLabel={t.description}
                  multiline
                  textAlignVertical="top"
                  style={{ textAlign: align, minHeight: 112 }}
                />
              </View>

              <View className="gap-stack">
                {label(t.category)}
                <SegmentedControl
                  options={categories}
                  value={form.category}
                  onChange={(value) => setDraft({ ...form, category: value })}
                />
              </View>

              <View className="gap-stack">
                {label(t.genres)}
                <View className="flex-row flex-wrap gap-stack">
                  {GENRES.map((genre) => {
                    const checked = form.genres.includes(genre.key);
                    return (
                      <Pressable
                        key={genre.key}
                        accessibilityRole="checkbox"
                        accessibilityLabel={genre[lang]}
                        accessibilityState={{ checked }}
                        aria-checked={checked}
                        onPress={() => toggleGenre(genre.key)}
                        className={
                          checked
                            ? "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-primary px-4"
                            : "min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-secondary px-4 active:opacity-70"
                        }
                      >
                        <Text className={checked ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-foreground"}>
                          {genre[lang]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={{ textAlign: align }} className="text-[13px] text-muted-foreground">
                  {t.genresHint}
                </Text>
              </View>

              <View className="gap-stack">
                {label(t.poster)}
                <View className="flex-row items-center gap-item">
                  <View className="overflow-hidden rounded-control bg-muted" style={{ width: 72, height: 108 }}>
                    {posterPreview ? (
                      <Image
                        source={{ uri: posterPreview }}
                        accessibilityLabel={t.poster}
                        style={{ width: "100%", height: "100%" }}
                        contentFit="cover"
                      />
                    ) : null}
                  </View>
                  {canPickPhoto ? (
                    <Button variant="tinted" className="flex-1" disabled={busy != null} onPress={() => void pickPhoto()}>
                      {busy === "upload" ? t.uploading : t.pickPhoto}
                    </Button>
                  ) : null}
                </View>
              </View>
              {linkField("posterUrl", t.posterLink)}

              {linkField("dubbedUrl", t.dubbedLink)}
              {linkField("subtitledUrl", t.subtitledLink)}
              {linkField("originalUrl", t.originalLink)}

              {item ? (
                <View className="gap-stack pt-group">
                  {confirming ? (
                    <>
                      <Text accessibilityRole="alert" className="text-center text-[15px] text-foreground">
                        {t.removeAsk}
                      </Text>
                      <Button
                        className="bg-destructive active:bg-destructive/90"
                        disabled={busy != null}
                        onPress={() => void remove()}
                      >
                        {t.removeYes}
                      </Button>
                      <Button variant="ghost" disabled={busy != null} onPress={() => setConfirming(false)}>
                        {t.cancel}
                      </Button>
                    </>
                  ) : (
                    <Button variant="ghost" disabled={busy != null} onPress={() => setConfirming(true)}>
                      {t.remove}
                    </Button>
                  )}
                </View>
              ) : null}
            </ScrollView>

            <View className="gap-stack px-margin pt-stack" style={{ paddingBottom: insets.bottom + 12 }}>
              {problem ? (
                <Text accessibilityRole="alert" className="text-center text-[15px] text-destructive">
                  {problem}
                </Text>
              ) : null}
              <Button disabled={busy != null} onPress={() => void save()}>
                {busy === "save" ? t.saving : t.save}
              </Button>
            </View>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
