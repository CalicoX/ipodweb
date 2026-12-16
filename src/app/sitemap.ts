import type { MetadataRoute } from "next";
import { guideLinks } from "@/lib/guides";
import { siteURL } from "@/lib/pocketpod";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteURL.href },
    ...guideLinks.map(({ slug }) => ({ url: new URL("/guides/" + slug, siteURL).href })),
  ];
}
