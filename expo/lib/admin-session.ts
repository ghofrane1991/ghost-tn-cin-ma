import { useEffect, useSyncExternalStore } from "react";

import { readSecret, writeSecret } from "./session-storage";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config";

// The admin signs in with an account of the owner's Supabase project. Being signed in only opens the screens:
// the database itself decides who may add, change or delete a title.

type State = { status: "restoring" | "signedOut" | "signedIn"; email: string | null };
type Tokens = { access: string; refresh: string; expiresAt: number };

const KEY = "ghosttn.admin.refresh";
const base = SUPABASE_URL.replace(/\/+$/, "");

let state: State = { status: "restoring", email: null };
let tokens: Tokens | null = null;
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  for (const notify of listeners) notify();
}
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};
const read = () => state;

type TokenResponse = { access_token?: string; refresh_token?: string; expires_in?: number; user?: { email?: string | null } };

async function requestToken(grant: "password" | "refresh_token", body: Record<string, string>): Promise<"ok" | "refused" | "network"> {
  let response: Response;
  try {
    response = await fetch(`${base}/auth/v1/token?grant_type=${grant}`, {
      method: "POST",
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return "network";
  }
  if (response.status >= 500) return "network";
  if (!response.ok) return "refused";
  const data = (await response.json()) as TokenResponse;
  if (!data.access_token || !data.refresh_token) return "refused";
  tokens = {
    access: data.access_token,
    refresh: data.refresh_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  await writeSecret(KEY, tokens.refresh);
  set({ status: "signedIn", email: data.user?.email ?? state.email });
  return "ok";
}

async function forget() {
  tokens = null;
  await writeSecret(KEY, null);
  set({ status: "signedOut", email: null });
}

let restoring: Promise<void> | null = null;
function restore(): Promise<void> {
  restoring ??= (async () => {
    const saved = await readSecret(KEY);
    if (!saved) return set({ status: "signedOut", email: null });
    const result = await requestToken("refresh_token", { refresh_token: saved });
    if (result === "refused") await forget();
    else if (result === "network") set({ status: "signedOut", email: null });
  })();
  return restoring;
}

export type SignInResult = "ok" | "invalid" | "network";

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const result = await requestToken("password", { email: email.trim(), password });
  return result === "refused" ? "invalid" : result;
}

export async function signOut(): Promise<void> {
  const access = tokens?.access;
  await forget();
  if (!access) return;
  try {
    await fetch(`${base}/auth/v1/logout`, {
      method: "POST",
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${access}` },
    });
  } catch {
    // Already signed out on this phone.
  }
}

let refreshing: Promise<"ok" | "refused" | "network"> | null = null;

/** The signed-in admin's access token, renewed when it is about to expire; null when nobody is signed in. */
export async function getAccessToken(): Promise<string | null> {
  if (!tokens) return null;
  if (tokens.expiresAt - Date.now() > 60_000) return tokens.access;
  refreshing ??= requestToken("refresh_token", { refresh_token: tokens.refresh }).finally(() => {
    refreshing = null;
  });
  const result = await refreshing;
  if (result === "refused") await forget();
  return result === "ok" ? (tokens?.access ?? null) : null;
}

export function useAdminSession(): State {
  const current = useSyncExternalStore(subscribe, read, read);
  useEffect(() => {
    void restore();
  }, []);
  return current;
}
