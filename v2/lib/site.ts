/** Public address of the site. Set NEXT_PUBLIC_SITE_URL when it moves to its own domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://linkeduiu.vercel.app").replace(/\/$/, "");

/** Where members can reach the student team. Anything that shows it is left out until it is set. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
