import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// Only Quick view has web storage; the phone's type check has no DOM types.
declare const localStorage: { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };

// expo-secure-store is native code: an app installed before it was added has no such module, and importing it there crashes.
// On such a phone the admin simply signs in again at each launch.
const secure =
  Platform.OS !== "web" && requireOptionalNativeModule("ExpoSecureStore") != null
    ? (require("expo-secure-store") as typeof import("expo-secure-store"))
    : null;

export async function readSecret(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") return localStorage.getItem(key);
    return secure ? await secure.getItemAsync(key) : null;
  } catch {
    return null;
  }
}

export async function writeSecret(key: string, value: string | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } else if (secure) {
      if (value == null) await secure.deleteItemAsync(key);
      else await secure.setItemAsync(key, value);
    }
  } catch {
    // The session then lasts until the app closes.
  }
}
