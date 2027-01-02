import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { getAccessToken } from "./admin-session";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config";

// expo-image-picker is native code: an app installed before it was added has no such module, and importing it there crashes.
const picker =
  Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") != null
    ? (require("expo-image-picker") as typeof import("expo-image-picker"))
    : null;

/** False on a phone whose installed app predates the photo picker: the poster is then set by link only. */
export const canPickPhoto = picker != null;

/** The public storage space of the owner's Supabase project that holds uploaded posters. */
const BUCKET = "posters";

const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" };

export type PosterUpload = { status: "ok"; url: string } | { status: "cancelled" | "failed" | "forbidden" | "signedOut" };

/** Lets the admin pick one photo, uploads it and returns the address it is served from. */
export async function pickAndUploadPoster(): Promise<PosterUpload> {
  if (!picker) return { status: "failed" };
  try {
    // The system photo picker needs no photo library permission, and app.json declares none: never call requestMediaLibraryPermissionsAsync here.
    const picked = await picker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    const asset = picked.canceled ? null : picked.assets[0];
    if (!asset) return { status: "cancelled" };

    const token = await getAccessToken();
    if (!token) return { status: "signedOut" };

    const type = asset.mimeType && EXTENSION[asset.mimeType] ? asset.mimeType : "image/jpeg";
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${EXTENSION[type]}`;
    const file = await (await fetch(asset.uri)).blob();
    const base = SUPABASE_URL.replace(/\/+$/, "");
    const response = await fetch(`${base}/storage/v1/object/${BUCKET}/${name}`, {
      method: "POST",
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${token}`, "Content-Type": type },
      body: file,
    });
    if (response.status === 401 || response.status === 403) return { status: "forbidden" };
    if (!response.ok) return { status: "failed" };
    return { status: "ok", url: `${base}/storage/v1/object/public/${BUCKET}/${name}` };
  } catch {
    return { status: "failed" };
  }
}
