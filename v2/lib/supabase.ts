import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** False when the environment variables are missing; the public pages still work. */
export const isConfigured = Boolean(url && key);

if (!isConfigured) {
  console.warn("NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is missing. Sign-in and all data are disabled.");
}

export const supabase = createClient(url || "http://localhost:54321", key || "missing");
