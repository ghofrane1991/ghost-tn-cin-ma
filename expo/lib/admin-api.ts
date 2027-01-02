import type { MediaColumns } from "./admin-logic";
import { getAccessToken } from "./admin-session";
import { loadMedia } from "./media";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-config";

/** "forbidden": the signed-in account is not the one the database lets change titles. */
export type WriteResult = "ok" | "forbidden" | "signedOut" | "missingColumn" | "failed";

async function write(method: "POST" | "PATCH" | "DELETE", query: string, body?: MediaColumns): Promise<WriteResult> {
  const token = await getAccessToken();
  if (!token) return "signedOut";
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/media${query}`, {
      method,
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return "failed";
  }
  if (response.status === 401 || response.status === 403) return "forbidden";
  if (!response.ok) {
    // The database does not have a column the save names yet, such as `genres`.
    const error = (await response.json().catch(() => null)) as { code?: string } | null;
    return error?.code === "PGRST204" ? "missingColumn" : "failed";
  }
  // The database answers an unauthorised change or deletion with "nothing matched" rather than an error.
  const rows = (await response.json().catch(() => [])) as unknown[];
  if (!Array.isArray(rows) || rows.length === 0) return "forbidden";
  await loadMedia();
  return "ok";
}

const only = (id: string) => `?id=eq.${encodeURIComponent(id)}`;

export const createTitle = (columns: MediaColumns) => write("POST", "", columns);
export const updateTitle = (id: string, columns: MediaColumns) => write("PATCH", only(id), columns);
export const deleteTitle = (id: string) => write("DELETE", only(id));
