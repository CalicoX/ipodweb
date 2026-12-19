import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { name, siteURL } from "@/lib/pocketpod";
import "./product.css";

export { pageMeta } from "@/lib/page-meta";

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
            <Link key={url} href={en ? "/en" : url}>{!i && <span className="pod-bars" aria-hidden />}{text}</Link>)}
        </nav>
        <a className="pod-language" href={en ? "/?lang=zh" : path === "/download" ? "/en?lang=en#get" : "/en?lang=en"}
          lang={en ? "zh-CN" : "en"} hrefLang={en ? "zh-CN" : "en"}>
          {en ? "中文" : "English"}
        </a>
        <Link className="pp-action" href={en ? "#get" : path === "/download" ? "/features" : "/download"}>
          {en ? "Get the app" : path === "/download" ? "功能体验" : "获取安卓版"} ↗
        </Link>
      </header>
      {children}
      <footer className="pod-more">
        <Link prefetch={false} href="/?lang=zh" hrefLang="zh-CN">PocketPod 中文首页</Link>
        {en ? <a href="#get">Get PocketPod for Android</a> :
          <>
            <Link href="/features">功能体验</Link>
            <Link href="/download">安卓版下载</Link>
            <Link href="/changelog">更新日志</Link>
            <a href="/en?lang=en" hrefLang="en" lang="en">English</a>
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
