import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";

// The admin screens are written in French and Arabic; the catalogue screens stay in French.
export type AdminLang = "fr" | "ar";

const fr = {
  admin: "Administration",
  otherLang: "العربية",
  close: "Fermer",
  signInTitle: "Connexion administrateur",
  signInHint: "Réservé à la gestion du catalogue.",
  email: "Adresse e-mail",
  password: "Mot de passe",
  signIn: "Se connecter",
  signingIn: "Connexion…",
  missing: "Saisissez votre e-mail et votre mot de passe.",
  invalid: "E-mail ou mot de passe incorrect.",
  network: "Connexion impossible. Vérifiez votre réseau, puis réessayez.",
  signOut: "Déconnexion",
  search: "Rechercher un titre",
  filterAll: "Tout",
  filterFilm: "Films",
  filterSerie: "Séries",
  filterDubbed: "Doublés",
  filterSubtitled: "Sous-titrés",
  film: "Film",
  serie: "Série",
  tagDubbed: "Doublé",
  tagSubtitled: "Sous-titré",
  add: "Ajouter un titre",
  emptyList: "Aucun titre pour le moment",
  emptyHint: "Ajoutez votre premier film ou votre première série.",
  noResult: "Aucun titre ne correspond.",
  loadError: "Impossible de charger le catalogue.",
  retry: "Réessayer",
  newTitle: "Nouveau titre",
  editTitle: "Modifier le titre",
  name: "Nom",
  description: "Description",
  poster: "Affiche",
  posterLink: "Lien de l'image",
  pickPhoto: "Choisir une photo",
  uploading: "Envoi de la photo…",
  uploadFailed: "L'envoi de la photo a échoué. Réessayez, ou collez un lien.",
  category: "Catégorie",
  genres: "Genres",
  genresHint: "Plusieurs choix possibles.",
  missingColumn: "Les genres ne peuvent pas encore être enregistrés : la colonne « genres » manque dans la base.",
  dubbedLink: "Lien vidéo, doublé en arabe",
  subtitledLink: "Lien vidéo, sous-titré en arabe",
  originalLink: "Lien vidéo, version originale",
  required: "Le nom est obligatoire.",
  link: "Ce lien doit commencer par http:// ou https://.",
  save: "Enregistrer",
  saving: "Enregistrement…",
  saved: "Titre enregistré",
  added: "Titre ajouté",
  deleted: "Titre supprimé",
  forbidden: "Ce compte n'est pas autorisé à modifier le catalogue.",
  failed: "L'enregistrement a échoué. Vérifiez votre connexion, puis réessayez.",
  sessionEnded: "Votre session a expiré. Reconnectez-vous.",
  remove: "Supprimer ce titre",
  removeAsk: "Supprimer définitivement ce titre ?",
  removeYes: "Oui, supprimer",
  cancel: "Annuler",
  notFound: "Ce titre n'existe plus.",
  back: "Retour",
};

const ar: typeof fr = {
  admin: "الإدارة",
  otherLang: "Français",
  close: "إغلاق",
  signInTitle: "دخول المشرف",
  signInHint: "خاص بإدارة المحتوى.",
  email: "البريد الإلكتروني",
  password: "كلمة المرور",
  signIn: "تسجيل الدخول",
  signingIn: "جارٍ الدخول…",
  missing: "أدخل البريد الإلكتروني وكلمة المرور.",
  invalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  network: "تعذّر الاتصال. تحقّق من الشبكة ثم أعد المحاولة.",
  signOut: "تسجيل الخروج",
  search: "ابحث عن عنوان",
  filterAll: "الكل",
  filterFilm: "أفلام",
  filterSerie: "مسلسلات",
  filterDubbed: "مدبلج",
  filterSubtitled: "مترجم",
  film: "فيلم",
  serie: "مسلسل",
  tagDubbed: "مدبلج",
  tagSubtitled: "مترجم",
  add: "إضافة عنوان",
  emptyList: "لا توجد عناوين بعد",
  emptyHint: "أضف أول فيلم أو مسلسل.",
  noResult: "لا توجد نتائج مطابقة.",
  loadError: "تعذّر تحميل القائمة.",
  retry: "إعادة المحاولة",
  newTitle: "عنوان جديد",
  editTitle: "تعديل العنوان",
  name: "الاسم",
  description: "الوصف",
  poster: "الملصق",
  posterLink: "رابط الصورة",
  pickPhoto: "اختيار صورة",
  uploading: "جارٍ رفع الصورة…",
  uploadFailed: "فشل رفع الصورة. أعد المحاولة أو الصق رابطاً.",
  category: "الفئة",
  genres: "الأنواع",
  genresHint: "يمكن اختيار أكثر من نوع.",
  missingColumn: "لا يمكن حفظ الأنواع بعد: عمود «genres» غير موجود في قاعدة البيانات.",
  dubbedLink: "رابط الفيديو، مدبلج بالعربية",
  subtitledLink: "رابط الفيديو، مترجم بالعربية",
  originalLink: "رابط الفيديو، النسخة الأصلية",
  required: "الاسم مطلوب.",
  link: "يجب أن يبدأ الرابط بـ http:// أو https://.",
  save: "حفظ",
  saving: "جارٍ الحفظ…",
  saved: "تم حفظ العنوان",
  added: "تمت إضافة العنوان",
  deleted: "تم حذف العنوان",
  forbidden: "هذا الحساب غير مخوّل بتعديل المحتوى.",
  failed: "فشل الحفظ. تحقّق من الاتصال ثم أعد المحاولة.",
  sessionEnded: "انتهت الجلسة. سجّل الدخول من جديد.",
  remove: "حذف هذا العنوان",
  removeAsk: "هل تريد حذف هذا العنوان نهائياً؟",
  removeYes: "نعم، احذف",
  cancel: "إلغاء",
  notFound: "هذا العنوان لم يعد موجوداً.",
  back: "رجوع",
};

export type AdminStrings = typeof fr;
const strings: Record<AdminLang, AdminStrings> = { fr, ar };

const KEY = "ghosttn.admin.lang";
let lang: AdminLang = "fr";
let loaded = false;
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export function setAdminLang(next: AdminLang) {
  lang = next;
  for (const notify of listeners) notify();
  void AsyncStorage.setItem(KEY, next).catch(() => {});
}

export function useAdminLang() {
  const current = useSyncExternalStore(
    subscribe,
    () => lang,
    () => lang,
  );
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    void AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (saved === "ar" && lang !== "ar") setAdminLang("ar");
      })
      .catch(() => {});
  }, []);
  const rtl = current === "ar";
  return {
    lang: current,
    t: strings[current],
    rtl,
    /** Layout direction for the screen's root view. */
    direction: (rtl ? "rtl" : "ltr") as "rtl" | "ltr",
    /** Alignment for text and fields written in the chosen language. */
    align: (rtl ? "right" : "left") as "right" | "left",
    toggle: () => setAdminLang(rtl ? "fr" : "ar"),
  };
}
