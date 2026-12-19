import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NoteLink } from "@/components/pocketpod/controls";
import { guideLinks } from "@/lib/guides";
import { name, siteURL } from "@/lib/pocketpod";
import { guides } from "./content";
import "./guide.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return guideLinks.map(({ slug }) => ({ slug }));
}

async function getGuide({ params }: Props) {
  const { slug } = await params;
  const link = guideLinks.find((item) => item.slug === slug);
  if (!link) notFound();
  return { ...link, ...guides[link.slug], url: new URL("/guides/" + slug, siteURL).href };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title: heading, description, url } = await getGuide(props);
  const title = heading.startsWith(name) ? heading : heading + "｜" + name;
  const images = ["/pod/share.jpg"];
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, images, type: "article", siteName: name, locale: "zh_CN" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function GuidePage(props: Props) {
  const { title, slug, description, sections, url, clip, caption } = await getGuide(props);
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name, item: siteURL.href },
      { "@type": "ListItem", position: 2, name: title, item: url },
    ],
  };
  const json = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title, description, url, inLanguage: "zh-CN",
    author: { "@type": "Organization", name, url: siteURL.href },
    image: new URL("/pod/share.jpg", siteURL).href,
    about: { "@type": "MobileApplication", name, url: siteURL.href, operatingSystem: "Android 8.0+" },
  };
  return (
    <main className="ipo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([json, breadcrumbs]).replace(/</g, "\\u003c") }} />
      <article className="pod-guide">
        <a className="pod-language float-right" href="/en?lang=en" lang="en" hrefLang="en">English</a>
        <Link href="/"><span className="pod-bars" aria-hidden /> PocketPod</Link>
        <h1>{title}</h1>
        <p>{description}</p>
        <NoteLink placement="guide">去小红书获取安卓版</NoteLink>
        <figure>
          <video controls playsInline muted preload="metadata" aria-label={caption} src={`/pod/${clip}.mp4`} />
          <figcaption>{caption}</figcaption>
        </figure>
        {sections.map(([heading, text]) => (
          <section key={heading}><h2>{heading}</h2><p>{text}</p></section>
        ))}
        <nav className="pod-guide-links" aria-label="更多使用指南">
          {guideLinks.filter((item) => item.slug !== slug).map((item) => (
            <Link key={item.slug} href={`/guides/${item.slug}`}>{item.title}</Link>
          ))}
          <Link href="/features">浏览 PocketPod 功能</Link>
          <Link href="/download">获取安卓版与激活码</Link>
          <Link href="/">返回 PocketPod 官网</Link>
        </nav>
      </article>
    </main>
  );
}
