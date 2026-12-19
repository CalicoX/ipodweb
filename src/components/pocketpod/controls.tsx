"use client";

import { useEnglish } from "@/components/pocketpod/language";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { lockAppScroll, unlockAppScroll } from "@/lib/app-scroll";
import { trackClick } from "@/lib/analytics";
import { guideLinks } from "@/lib/guides";
import { englishFaq, faq, gumroadOffer, price, xhs } from "@/lib/pocketpod";

export function NoteLink({ children, placement }: { children: React.ReactNode; placement: "hero" | "footer" | "guide" | "download" | "changelog" | "english" }) {
  return (
    <a className="pod-note corner-round" href={xhs} onClick={() => trackClick("xiaohongshu_click", placement)} rel="noopener noreferrer" target="_blank">
      {children}
      <svg aria-hidden width="16" height="16" viewBox="0 0 20 20" fill="none">
        <path
          d="M4 16 16 4M5 4h11v11"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
}

export function PurchaseLink({ href, primary, en, children }: {
  href: string; primary?: boolean; en: boolean; children: React.ReactNode;
}) {
  return (
    <a href={href} className={primary ? "pod-note corner-round" : "pp-link"}
      target="_blank" rel="noopener noreferrer"
      onClick={() => trackClick(href === xhs ? "xiaohongshu_click" : "gumroad_click", en ? "english" : "download")}>
      {children}
    </a>
  );
}

export function Movie({ demo = false }: { demo?: boolean }) {
  const en = useEnglish();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const label = en ? (demo ? "Watch the wheel" : "Watch trailer") : (demo ? "看转盘选歌演示" : "观看宣传片");
  useEffect(() => {
    if (!open) return;
    const modal = dialog.current!;
    modal.showModal();
    lockAppScroll();
    return () => {
      modal.close();
      unlockAppScroll();
    };
  }, [open]);
  return (
    <>
      <button type="button" className="pod-watch" onClick={() => { setOpen(true); trackClick("demo_open", demo ? "wheel" : "trailer"); }}>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="m8 6 6 4-6 4Z" fill="currentColor" />
        </svg>
        {label}
      </button>
      <dialog
        ref={dialog}
        data-lenis-prevent
        className="pod-movie"
        aria-label={label}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <button
          type="button"
          aria-label={en ? "Close" : "关闭"}
          className="corner-round"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        {open && (
          <video
            controls
            autoPlay
            playsInline
            src={demo ? "/pod/wheel.mp4" : "/pod/infinite.mp4"}
            aria-label={label}
          />
        )}
      </dialog>
    </>
  );
}

export function HeroTools() {
  const en = useEnglish();
  return (
    <div className="pod-tools type-copy">
      <a href="#ipo-overview" aria-label={en ? "Contents" : "功能目录"}>
        <span className="pod-bars" aria-hidden />
        <span>{en ? "Contents" : "功能目录"}</span>
      </a>
      <a className="pod-language" href={en ? "/?lang=zh" : "/en?lang=en"} hrefLang={en ? "zh-CN" : "en"} lang={en ? "zh-CN" : "en"}>{en ? "中文" : "English"}</a>
      <Movie />
      {en ? <a className="pod-note corner-round" href="#get">Get the app</a> :
        <Link className="pod-note corner-round" href="/download" onClick={() => trackClick("download_click", "hero")}>获取安卓版</Link>}
    </div>
  );
}

export function Ribbon() {
  return (
    <svg aria-hidden className="pod-ribbon" viewBox="0 0 1440 440" preserveAspectRatio="none">
      {["#ff4c2e", "#ff9c29", "#e9cd59", "#29bf9b", "#1999ca"].map((color, i) => (
        <path
          key={color}
          stroke={color}
          strokeWidth="7"
          fill="none"
          d={`M-20 ${305 + i * 10} C245 ${305 + i * 10},266 ${124 + i * 10},467 ${124 + i * 10} S816 ${286 + i * 10},991 ${286 + i * 10} S1210 ${89 + i * 10},1460 ${89 + i * 10}`}
        />
      ))}
    </svg>
  );
}

export function GetPod({ purchase }: { purchase?: React.ReactNode }) {
  const en = useEnglish();
  return (
    <div className="pod-get">
      <Image
        unoptimized
        src="/pod/note.svg"
        width={152}
        height={152}
        alt={en ? "Scan for PocketPod updates on RedNote" : "扫码查看 PocketPod 小红书更新笔记"}
      />
      {en ? (
        <>
          {purchase}
          <nav className="pod-more" aria-label="More about PocketPod">
            <a href="#ipo-features">Features</a>
            <Link href="/changelog">Release notes (Chinese)</Link>
            <a href="https://ifdian.net/a/pocketpod" target="_blank" rel="noopener noreferrer">Afdian ↗</a>
            <Link prefetch={false} href="/?lang=zh" hrefLang="zh-CN" lang="zh-CN">中文</Link>
          </nav>
        </>
      ) : (
        <>
          <p className="type-body">小红书 {price} 人工发码，Gumroad US${gumroadOffer.price} 自动发码。购买前请先确认机型兼容性。</p>
          <Link className="pod-note corner-round" href="/download" onClick={() => trackClick("download_click", "footer")}>查看购买与安装说明</Link>
          <p className="type-copy">
            <a href={gumroadOffer.url} target="_blank" rel="noopener noreferrer" onClick={() => trackClick("gumroad_click", "footer")}>Gumroad ↗</a> · <a href="https://ifdian.net/a/pocketpod" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Still.Pilot 的爱发电主页 ↗</a>
          </p>
          <nav className="pod-more" aria-label="更多 PocketPod 页面">
            <Link href="/features">功能体验</Link>
            <Link href="/changelog">更新日志</Link>
            <a href="/en?lang=en" hrefLang="en" lang="en">English</a>
          </nav>
        </>
      )}
    </div>
  );
}

export function Questions() {
  const en = useEnglish();
  return (
    <section className="pod-faq" aria-labelledby="pod-faq-title">
      <h2 className="type-section" id="pod-faq-title">
        {en ? "Frequently asked questions" : "常见问题"}
      </h2>
      {(en ? englishFaq : faq).map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p className="type-body text-mute">{a}</p>
        </details>
      ))}
      <nav className="pod-guide-links" aria-labelledby="pod-guide-title">
        <h2 className="type-section" id="pod-guide-title">{en ? "PocketPod guides (Chinese)" : "PocketPod 使用指南"}</h2>
        {guideLinks.map(({ slug, title, english }) => (
          <Link key={slug} href={`/guides/${slug}`}>{en ? english : title}</Link>
        ))}
      </nav>
    </section>
  );
}
