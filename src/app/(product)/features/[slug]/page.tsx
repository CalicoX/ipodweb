import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { features } from "@/lib/features";
import { Skins } from "@/components/pocketpod/skins";
import { pageMeta, ProductPage } from "../../parts";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => features.map(({ slug }) => ({ slug }));

async function findFeature({ params }: Props) {
  const { slug } = await params;
  return features.find((item) => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const item = await findFeature(props);
  return pageMeta("/features/" + item.slug, item.search + "｜" + item.name + " · PocketPod", item.intro);
}

export default async function FeaturePage(props: Props) {
  const item = await findFeature(props);
  const next = features[(features.indexOf(item) + 1) % features.length];
  const portrait = item.file === "wheel";
  return (
    <ProductPage path={"/features/" + item.slug} label={item.name}>
      <article style={{ "--tone": item.color } as CSSProperties}>
        <div className={item.file ? "pp-hero" : "pp-title"}>
          <div>
            <strong>{item.en}</strong>
            <h1>{item.title}</h1>
            <p>{item.intro}</p>
            {item.file && <Link className="pp-link" href={portrait ? "/guides/netease-music" : "/guides/landscape"}>
              {portrait ? "用转盘听网易云音乐" : "如何设置横屏模式"} →</Link>}
          </div>
          {item.file && (
            <div className="pp-demo">
              <video className={portrait ? "pp-tall" : ""} controls muted playsInline loop preload="none"
                poster={`/pod/${item.poster}.webp`} src={`/pod/${item.file}.mp4`}
                aria-label={item.name + "操作演示"} />
            </div>
          )}
        </div>
        {!item.file && <Skins />}
        <div className="pp-steps">
          {item.tips.map(([heading, copy]) => <section key={heading}><h2>{heading}</h2><p>{copy}</p></section>)}
        </div>
        <div className="pp-row">
          <Link href="/features">← 全部功能</Link>
          <Link className="pp-link" href={"/features/" + next.slug}>下一项 · {next.name} →</Link>
        </div>
      </article>
    </ProductPage>
  );
}
