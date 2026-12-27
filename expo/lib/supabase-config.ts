// The address and the publishable (anon) key of the owner's existing Supabase project.
// While either is empty, the app shows its example titles. Never put a service_role key here.
export const SUPABASE_URL = "https://vzrkhgvkgoknhcggcklm.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_xDn8_OpV4CKAEXMu-5m9jQ_tvv7wmcQ";

export const isSupabaseConfigured = SUPABASE_URL.length > 0 && SUPABASE_PUBLISHABLE_KEY.length > 0;
