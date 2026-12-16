import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { features } from "@/lib/features";
import { pageMeta, ProductPage, Phone } from "../parts";

const description = "从转盘选歌到透明 CD 机，看看 PocketPod 在安卓手机上如何播放音乐。打开各个功能页查看实际操作演示，或试换九套竖屏皮肤。";
export const metadata = pageMeta("/features", "PocketPod 功能体验｜转盘、磁带、黑胶、CD 与专辑墙", description);

export default function Features() {
  return (
    <ProductPage path="/features" label="功能体验">
      <h1>你想怎么听？</h1>
      <p>选一种听歌方式，看看它在手机上怎么用。</p>
      <div className="pp-grid">
        {features.map(({ slug, name, poster, en, color }) => (
          <Link key={slug} href={`/features/${slug}`} style={{ "--tone": color } as CSSProperties}>
            <div className="pp-tile">
              {slug === "click-wheel" || slug === "skins" ? <Phone file={poster} alt="" /> :
                <Image unoptimized src={`/pod/${poster}.webp`} width={1280} height={576} alt="" />}
            </div>
            <h2>{name} <small>{en}</small><span aria-hidden>↗</span></h2>
          </Link>
        ))}
      </div>
    </ProductPage>
  );
}
