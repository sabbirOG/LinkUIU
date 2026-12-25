import { supabase } from "./supabase";
import type { UserType } from "./types";

export const MIN_PASSWORD = 8;
export const UIU_EMAIL_RULE = "Please use your UIU email address, ending in uiu.ac.bd."
export const UIU_EMAIL_EXAMPLE = "name@bscse.uiu.ac.bd";

/** Same rule as is_uiu_email() in the database, which is the one that counts. */
const isUiuEmail = (email: string) => /^[^@\s]+@([a-z0-9-]+\.)*uiu\.ac\.bd$/i.test(email.trim());

function requireUiuEmail(email: string) {
  if (!isUiuEmail(email)) throw new Error(UIU_EMAIL_RULE);
}

function fail(error: { message: string; status?: number } | null) {
  if (!error) return;
  if (error.status === 429) throw new Error("Too many attempts from this network. Please wait a minute and try again.");
  // Browsers report an unreachable server as "Failed to fetch".
  if (/fetch|network/i.test(error.message)) throw new Error("We can't reach the server right now. Please try again in a moment.");
  throw new Error(error.message);
}

export interface SignUpDetails {
  email: string; password: string; fullName: string; studentId: string; userType: UserType; dept: string; batch: string; captchaToken?: string;
}

export const authService = {
  /** Returns true when the member must confirm their email before signing in. */
  async signUp({ email, password, fullName, studentId, userType, dept, batch, captchaToken }: SignUpDetails) {
    requireUiuEmail(email);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        captchaToken,
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { full_name: fullName.trim(), student_id: studentId, user_type: userType, dept, batch: batch.trim() },
      },
    });
    fail(error);
    return !data.session;
  },

  async signIn(email: string, password: string, captchaToken?: string) {
    requireUiuEmail(email);
    fail((await supabase.auth.signInWithPassword({ email: email.trim(), password, options: { captchaToken } })).error);
  },

  async signInWithGoogle() {
    fail((await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    })).error);
  },

  async sendPasswordReset(email: string, captchaToken?: string) {
    requireUiuEmail(email);
    fail((await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password`, captchaToken })).error);
  },

  async setPassword(password: string) {
    fail((await supabase.auth.updateUser({ password })).error);
  },
};
