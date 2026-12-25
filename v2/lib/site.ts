/** Public address of the site. Set NEXT_PUBLIC_SITE_URL when it moves to its own domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://linkeduiu.vercel.app").replace(/\/$/, "");
