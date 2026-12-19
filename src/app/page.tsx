import { IpodCase } from "@/components/ipod/case";
import { IPOD_PROJECT } from "@/data/project";
import { description, name, siteURL, xhs, modes, faq, appOffer, gumroadOffer, homeLanguages } from "@/lib/pocketpod";

export const metadata = {
  alternates: { canonical: "/", languages: homeLanguages },
};

const features = [
  "本地无损播放",
  "网易云音乐",
  "转盘选歌",
  "Wi-Fi 与 NAS 传歌",
  "后台播放",
  "相册、视频和游戏",
];
const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name,
  url: siteURL.href,
};

const questions = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map(([question, text]) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text },
  })),
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "MobileApplication",
  name,
  offers: [appOffer, gumroadOffer],
  description,
  url: siteURL.href,
  operatingSystem: "Android 8.0+",
  applicationCategory: "MultimediaApplication",
  inLanguage: "zh-CN",
  image: new URL("/pod/share.jpg", siteURL).href,
  screenshot: modes.map((m) => new URL(`/pod/${m.file}.webp`, siteURL).href),
  featureList: features.concat(modes.map((m) => m.name)),
  subjectOf: { "@type": "SocialMediaPosting", url: xhs, headline: "PocketPod 支持网易云音乐" },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([website, structuredData, questions]).replace(/</g, "\\u003c") }}
      />
      <main>
        <IpodCase work={IPOD_PROJECT} />
      </main>
    </>
  );
}
