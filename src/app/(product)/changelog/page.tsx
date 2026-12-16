import Link from "next/link";
import { NoteLink } from "@/components/pocketpod/controls";
import { pageMeta, ProductPage, Phone } from "../parts";

const description = "查看 PocketPod 安卓版更新记录。新增网易云音乐支持，扫码登录后即可浏览歌单、每日推荐、私人 FM 和音乐云盘。";
export const metadata = pageMeta("/changelog", "PocketPod 更新日志｜安卓版新增网易云音乐支持", description);

export default function Changelog() {
  return (
    <ProductPage path="/changelog" label="更新日志">
      <h1>更新日志</h1>
      <article className="pp-hero pp-release">
        <div>
          <strong>音乐来源 · 新增</strong>
          <h2>网易云音乐，转着听。</h2>
          <p>现在可以在 PocketPod 里扫码登录网易云音乐。用转盘翻自己的歌单，打开每日推荐或私人 FM，也可以听音乐云盘里的收藏。</p>
          <p>网易云音乐需要联网。本地音乐仍然支持离线播放。</p>
          <NoteLink placement="changelog">查看小红书更新原文</NoteLink>
        </div>
        <div className="pp-demo"><Phone file="home" alt="PocketPod 经典菜单中的网易云音乐入口" /></div>
      </article>
      <div className="pp-steps">
        <section><h2>如何更新</h2><p>在 PocketPod 的「设置」中检查更新，按应用内提示安装。</p><Link href="/download">首次安装 →</Link></section>
        <section><h2>试试新功能</h2><p>从一张熟悉的歌单开始，试试转盘选歌和滚动歌词。</p><Link href="/guides/netease-music">网易云音乐使用指南 →</Link></section>
      </div>
    </ProductPage>
  );
}
