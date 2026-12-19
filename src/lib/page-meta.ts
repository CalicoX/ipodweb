import type { Metadata } from "next";
import { homeLanguages, name } from "./pocketpod";

export function pageMeta(path: string, title: string, description: string): Metadata {
  const en = path === "/en";
  const images = ["/pod/share.jpg"];
  return {
    title, description,
    alternates: { canonical: path, ...(en && { languages: homeLanguages }) },
    openGraph: { title, description, url: path, images, type: "website", siteName: name, locale: en ? "en_US" : "zh_CN" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
