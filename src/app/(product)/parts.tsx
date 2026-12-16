import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { name, siteURL } from "@/lib/pocketpod";
import "./product.css";

export function pageMeta(path: string, title: string, description: string): Metadata {
  const en = path === "/en";
  const images = ["/pod/share.jpg"];
  return {
    title, description,
    alternates: { canonical: path, ...(en && { languages: { "zh-CN": "/", en: "/en" } }) },
    openGraph: { title, description, url: path, images, type: "website", siteName: name, locale: en ? "en_US" : "zh_CN" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function ProductPage({ path, label, children }: { path: string; label: string; children: ReactNode }) {
  const en = path === "/en";
  const crumbs = [
    ["/", name],
    ...(path.startsWith("/features/") ? [["/features", "功能体验"]] : []),
    [path, label],
  ];
  const json = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([href, title], i) => ({
      "@type": "ListItem", position: i + 1, name: title, item: new URL(href, siteURL).href,
    })),
  };
  return (
    <main className="ipo pp" lang={en ? "en" : "zh-CN"}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }} />
      <header>
        <nav aria-label={en ? "Breadcrumb" : "面包屑导航"}>
          {crumbs.map(([url, text], i) => i === crumbs.length - 1 ?
            <span key={url} aria-current="page">{text}</span> :
            <Link key={url} href={url}>{!i && <span className="pod-bars" aria-hidden />}{text}</Link>)}
        </nav>
        <Link className="pp-action" href={en ? "#get" : path === "/download" ? "/features" : "/download"}>
          {en ? "Get the app" : path === "/download" ? "功能体验" : "获取安卓版"} ↗
        </Link>
      </header>
      {children}
      <footer className="pod-more">
        <Link href="/">PocketPod 中文首页</Link>
        {en ? <a href="#get">Get PocketPod for Android</a> :
          <>
            <Link href="/features">功能体验</Link>
            <Link href="/download">安卓版下载</Link>
            <Link href="/changelog">更新日志</Link>
            <Link href="/en" hrefLang="en">English</Link>
          </>}
      </footer>
    </main>
  );
}

export function Phone({ file, alt }: { file: string; alt: string }) {
  return (
    <div className="pod-phone">
      <Image unoptimized width={810} height={1800} alt={alt} src={`/pod/${file}.webp`} />
    </div>
  );
}

export function Trio({ alt }: { alt: string }) {
  return (
    <div className="pp-trio">
      <Phone file="ALL_BLACK" alt="" />
      <Phone file="GBA_SP" alt="" />
      <Phone file="home" alt={alt} />
    </div>
  );
}
