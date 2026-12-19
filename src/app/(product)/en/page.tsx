import { Purchase } from "../purchase";
import { appOffer, gumroadOffer, englishFaq, modes, siteURL } from "@/lib/pocketpod";
import { pageMeta } from "@/lib/page-meta";
import { IpodCase } from "@/components/ipod/case";
import { IPOD_PROJECT } from "@/data/project";

const description = "Turn your Android phone into a retro music player with a click wheel, nine skins and five landscape modes. Get the APK and license key on Gumroad.";
export const metadata = pageMeta("/en", "PocketPod — Retro Click-Wheel Music Player for Android", description);

export default function English() {
  const json = {
    "@context": "https://schema.org", "@type": "MobileApplication", name: "PocketPod", description,
    offers: [gumroadOffer, appOffer],
    screenshot: modes.map(m => new URL(`/pod/${m.file}.webp`, siteURL).href),
    operatingSystem: "Android 8.0+", applicationCategory: "MultimediaApplication",
    url: new URL("/en", siteURL).href, inLanguage: "en",
  };
  const questions = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: englishFaq.map(([name, text]) => ({
      "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
    })),
  };
  const work = {
    ...IPOD_PROJECT,
    summary: "PocketPod turns your Android phone into a retro music player. Spin the wheel to choose a song, then turn your phone sideways for cassette, vinyl or CD. Play local lossless files or stream NetEase Cloud Music.",
  };
  return (
    <main lang="en">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([json, questions]).replace(/</g, "\\u003c") }} />
      <IpodCase work={work} en purchase={<Purchase en />} />
    </main>
  );
}
