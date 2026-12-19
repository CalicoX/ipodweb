import { price } from "@/lib/pocketpod";
import { NoteLink } from "@/components/pocketpod/controls";
import { modes, siteURL } from "@/lib/pocketpod";
import { pageMeta, ProductPage, Trio } from "../parts";

const description = "Turn your Android phone into a retro music player with a click wheel, nine skins and five landscape modes. Play local files offline or sign in to NetEase Cloud Music.";
export const metadata = pageMeta("/en", "PocketPod — Retro music player for Android", description);
const captions = [
  "Watch the tape wind from one reel to the other as the track plays.",
  "Move the tonearm onto the record to play, then lift it to pause.",
  "Drag the red playhead along the waveform to replay a favorite line.",
  "Pick an album, open the clear lid and swap discs.",
  "Browse album covers, then open a sleeve to see the track list.",
];

export default function English() {
  const json = {
    "@context": "https://schema.org", "@type": "MobileApplication", name: "PocketPod", description,
    operatingSystem: "Android 8.0+", applicationCategory: "MultimediaApplication",
    url: new URL("/en", siteURL).href, inLanguage: "en",
  };
  return (
    <ProductPage path="/en" label="English">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }} />
      <div className="pp-hero">
        <div>
          <strong>Android 8.0+</strong>
          <h1>A click wheel in your pocket.</h1>
          <p>{description}</p>
          <a className="pp-link" href="#players">Watch the players in action ↓</a>
        </div>
        <Trio alt="PocketPod with the classic silver click wheel" />
      </div>
      <div className="pp-steps">
        <section><h2>Scroll with your thumb</h2><p>Trace a circle around the wheel. Every 10 degrees moves the selection one step, with a tap of haptic feedback. Press the center to pick a track.</p></section>
        <section><h2>Bring your own albums</h2><p>Transfer songs over Wi-Fi or browse your home NAS. After activation, local files including MP3, AAC and FLAC play offline.</p></section>
      </div>
      <section id="players">
        <h2>Turn your phone sideways.</h2>
        <p>Choose a landscape player in Settings. Each clip below shows the Android app in use.</p>
        <div className="pp-grid">
          {modes.map(({ file, en }, i) => (
            <figure key={file}>
              <video controls playsInline muted preload="none" aria-label={en + " demo"} src={`/pod/${file}.mp4`} poster={`/pod/${file}.webp`} />
              <figcaption><h3>{en}</h3><p>{captions[i]}</p></figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section id="get">
        <h2>Get PocketPod for Android</h2>
        <p>Android 8.0+ · {price} CNY. Older phones may stutter during 3D animations. Message the developer on RedNote with your phone model before buying. The installer and activation code are sent manually after payment. The post is in Chinese.</p>
        <NoteLink placement="english">Open RedNote</NoteLink>
      </section>
    </ProductPage>
  );
}
