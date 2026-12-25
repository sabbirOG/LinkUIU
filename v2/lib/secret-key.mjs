/**
 * True for a Supabase key that opens the whole database. Everything named NEXT_PUBLIC_ is sent to
 * every visitor, so such a key must never be used there.
 * @param {string | undefined} key
 */
export function isSecretKey(key) {
  if (!key) return false;
  if (key.startsWith("sb_secret_")) return true;
  try {
    const { role } = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
    return Boolean(role) && role !== "anon";
  } catch {
    return false; // Not one of the older keys, which are tokens with a role inside.
  }
}
