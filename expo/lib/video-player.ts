import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// expo-video is native code: an app installed before it was added has no such module, and importing it there crashes.
// Quick view (web) plays through the browser's own video element.
const available = Platform.OS === "web" || requireOptionalNativeModule("ExpoVideo") != null;

/** The video library, or null on a phone whose installed app predates the player. */
export const videoLibrary = available ? (require("expo-video") as typeof import("expo-video")) : null;
