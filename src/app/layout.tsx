import Link from "next/link";
import { site } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { SmoothScroll } from "@/components/smooth-scroll";
import { description, name, siteURL, title } from "@/lib/pocketpod";
import { measurementId } from "@/lib/analytics";
import "./globals.css";
import "./pocketpod.css";

export const metadata: Metadata = {
  metadataBase: siteURL,
  title,
  description,
  applicationName: name,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: "/",
    title,
    description,
    siteName: name,
    locale: "zh_CN",
    images: [{ url: "/pod/share.jpg", width: 1200, height: 630, alt: "PocketPod 安卓随身听与经典转盘" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/pod/share.jpg"] },
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="dark h-full antialiased" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
              function gtag(){window.dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${measurementId}');`,
          }}
        />
        <script async src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} />
      </head>
      <body className="min-h-full" suppressHydrationWarning>
        <SmoothScroll>{children}</SmoothScroll>
        <footer className="pod-contact">
          <Link href="/legal/privacy">隐私政策 · Privacy</Link>
          <Link href="/legal/terms">服务条款 · Terms</Link>
          <Link href="/legal/refunds">退款政策 · Refunds</Link>
          <span>售后与隐私咨询 · <span lang="en">Support &amp; Privacy</span></span>
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </footer>
      </body>
    </html>
  );
}
