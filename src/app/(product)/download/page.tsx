import { compatibility } from "@/lib/pocketpod";
import Link from "next/link";
import Image from "next/image";
import { Purchase } from "../purchase";
import { pageMeta, ProductPage, Trio } from "../parts";

const description = "PocketPod 安卓版适用于 Android 8.0 及以上设备。在 Gumroad 购买后立即获取最新版 APK 和激活密钥，或通过小红书咨询购买。";
export const metadata = pageMeta("/download", "PocketPod 安卓版下载与激活｜获取安装包", description);

export default function Download() {
  return (
    <ProductPage path="/download" label="安卓版下载">
      <div className="pp-hero pp-buy">
        <div>
          <strong>Android 8.0+</strong>
          <h1>PocketPod<br />安卓版</h1>
          <p>{compatibility}</p>
          <Purchase />
          <div className="pp-purchase-info">
            <Link href="/legal/refunds">退款政策</Link>
            <Link href="/guides/android-install">安装指南</Link>
          </div>
        </div>
        <Trio alt="PocketPod 安卓版经典银皮肤" />
      </div>
      <div className="pp-steps">
        <section>
          <h2>在电脑上浏览？</h2>
          <div className="pp-qr">
            <Image unoptimized src="/pod/note.svg" alt="PocketPod 小红书更新笔记二维码" width={128} height={128} />
            <p>用手机扫码打开同一篇笔记。私信时可以附上机型和 Android 版本。</p>
          </div>
        </section>
        <section>
          <h2>拿到安装包之后</h2>
          <p>安装后按提示输入激活码。已有 PocketPod 的用户可以直接在应用设置里检查更新。</p>
          <div className="pod-more"><Link href="/guides/android-install">安装指南 →</Link><Link href="/changelog">更新日志 →</Link></div>
        </section>
      </div>
    </ProductPage>
  );
}
