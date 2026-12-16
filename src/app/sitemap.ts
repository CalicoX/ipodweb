import type { MetadataRoute } from "next";
import { features } from "@/lib/features";
import { guideLinks } from "@/lib/guides";
import { siteURL } from "@/lib/pocketpod";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/", "/download", "/changelog", "/en", "/features",
    ...features.map(({ slug }) => "/features/" + slug),
    ...guideLinks.map(({ slug }) => "/guides/" + slug),
  ];
  return paths.map((path) => ({ url: new URL(path, siteURL).href }));
}
