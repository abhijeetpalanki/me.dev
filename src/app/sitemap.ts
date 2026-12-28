import type { MetadataRoute } from "next";

import { SECTIONS, SITE_URL } from "@/content/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return SECTIONS.map((s) => ({ url: `${SITE_URL}${s.path}`, priority: s.id === "home" ? 1 : 0.7 }));
}
