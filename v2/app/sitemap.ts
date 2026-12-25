import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Public pages only: the dashboard needs an account, so search engines cannot use it.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/register`, priority: 0.8 },
    { url: `${SITE_URL}/login`, priority: 0.8 },
    { url: `${SITE_URL}/interviews`, priority: 0.7 },
    { url: `${SITE_URL}/privacy`, priority: 0.3 },
    { url: `${SITE_URL}/terms`, priority: 0.3 },
    ...["1", "2", "3"].map((id) => ({ url: `${SITE_URL}/interviews/${id}`, priority: 0.6 })),
  ];
}
