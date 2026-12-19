import { headers } from "next/headers";
import { gumroadOffer, price, xhs } from "@/lib/pocketpod";
import { PurchaseLink } from "@/components/pocketpod/controls";

export async function Purchase({ en = false }: { en?: boolean }) {
  const country = (await headers()).get("x-vercel-ip-country")?.toUpperCase();
  const domestic = country && /^[A-Z]{2}$/.test(country) && country !== "XX" ? country === "CN" : !en;
  const gumroad = {
    href: gumroadOffer.url,
    label: en ? "Buy on Gumroad" : "在 Gumroad 购买",
    price: `US$${gumroadOffer.price}`,
    note: en ? "Get the latest APK and your license key immediately after checkout. Activate online. Up to three activations, including reinstalls."
      : "付款后在订单页下载最新版 APK，复制密钥并联网激活。每个密钥最多激活三次，重装也可能计次。",
  };
  const redNote = {
    href: xhs,
    label: en ? "Message on RedNote" : "去小红书咨询购买",
    price,
    note: en ? "Send your phone model and Android version in Chinese. The developer sends the download link and a single-device code manually after payment."
      : "私信开发者确认机型和系统版本。付款后由开发者手动发送下载链接和单设备激活码。",
  };
  const [first, second] = domestic ? [redNote, gumroad] : [gumroad, redNote];
  return (
    <div className="pp-channels">
      <PurchaseLink href={first.href} primary en={en}>{first.label} · {first.price} ↗</PurchaseLink>
      <p>{first.note}</p>
      <PurchaseLink href={second.href} en={en}>{second.label} · {second.price} ↗</PurchaseLink>
      <p>{second.note}</p>
    </div>
  );
}
