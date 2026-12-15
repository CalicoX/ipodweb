import type { MetadataRoute } from "next";
import { siteURL } from "@/lib/pocketpod";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteURL.href }];
}
