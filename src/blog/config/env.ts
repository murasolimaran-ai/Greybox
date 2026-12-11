/** Browser-safe settings. Never put a secret key behind a VITE_ name. */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || "";
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
