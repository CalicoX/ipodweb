"use client";

import Image from "next/image";
import { useState } from "react";
import { trackClick } from "@/lib/analytics";
import { skins } from "@/lib/pocketpod";
import { Movie } from "./controls";

const colors = [
  "#e1dfd6",
  "#7e7e84",
  "#c52222",
  "#c099cb",
  "#444451",
  "#adc8dd",
  "#55bd7c",
  "#edaf64",
  "#596e98",
];

export function Skins() {
  const [active, setActive] = useState(0);
  const [file, name, , text] = skins[active];
  return (
    <section id="pod-skins" className="pod-skins" tabIndex={-1} aria-labelledby="pod-skins-title">
      <h2 className="ipo-apple-title" id="pod-skins-title">
        九套皮肤，随心切换
      </h2>
      <div className="pod-skin-grid">
        <div className="pod-picks" role="group" aria-label="选择竖屏皮肤">
          {skins.map(([id, label], i) => (
            <button className="type-copy" key={id} onClick={() => { setActive(i); trackClick("skin_select", id); }} aria-pressed={active === i}>
              <span style={{ backgroundColor: colors[i] }} />
              {label}
            </button>
          ))}
        </div>
        <div className="pod-phone">
          <Image
            unoptimized
            src={`/pod/${file}.webp`}
            width={810}
            height={1800}
            alt={`PocketPod ${name}皮肤`}
          />
        </div>
        <div aria-live="polite" className="pod-skin-description">
          <h3 className="type-section">{name}</h3>
          <p className="type-body text-mute">{text}</p>
          <Movie demo />
        </div>
      </div>
    </section>
  );
}
