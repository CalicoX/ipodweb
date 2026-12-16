import type { Metadata, Viewport } from "next";
import { SmoothScroll } from "@/components/smooth-scroll";
import { description, name, siteURL, title } from "@/lib/pocketpod";
import { containerId, measurementId } from "@/lib/analytics";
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
              window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
              gtag('js', new Date());
              ${measurementId ? "gtag('config', '" + measurementId + "');" : ""}`,
          }}
        />
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${containerId}`} />
        {measurementId && (
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} />
        )}
      </head>
      <body className="min-h-full" suppressHydrationWarning>
        <noscript>
          <iframe title="Google Tag Manager" src={`https://www.googletagmanager.com/ns.html?id=${containerId}`} height="0" width="0" hidden />
        </noscript>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
