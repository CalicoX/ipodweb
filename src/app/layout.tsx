import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_SC } from "next/font/google";

import { SmoothScroll } from "@/components/smooth-scroll";
import { IPOD_PROJECT } from "@/data/project";
import "./globals.css";

// PingFang is first in the CSS stack. Other platforms fetch only the
// unicode-range slices they actually use, without preloading the CJK font.
const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  preload: false,
  display: "swap",
  adjustFontFallback: false,
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${IPOD_PROJECT.title} — ${IPOD_PROJECT.titleZh}`,
  description: IPOD_PROJECT.summary,
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

const CRITICAL_CSS = `html{background:#000000;color:#f5f5f7;color-scheme:dark}a{color:inherit}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${inter.variable} ${notoSansSC.variable} dark h-full antialiased`}
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: CRITICAL_CSS }} />
      </head>
      <body className="min-h-full" suppressHydrationWarning>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
