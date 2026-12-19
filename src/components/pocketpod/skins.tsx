"use client";

import { useEnglish } from "@/components/pocketpod/language";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
  const en = useEnglish();
  const [active, setActive] = useState(0);
  const [, label, english, description, englishDescription] = skins[active];
  const name = en ? english : label;
  const text = en ? englishDescription : description;
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: "1800px 0px" });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={section} id="pod-skins" className="pod-skins" tabIndex={-1} aria-labelledby="pod-skins-title">
      <h2 className="ipo-apple-title" id="pod-skins-title">
        {en ? "Nine skins to choose from" : "九套皮肤，随心切换"}
      </h2>
      <div className="pod-skin-grid">
        <div className="pod-picks" role="group" aria-label={en ? "Choose a portrait skin" : "选择竖屏皮肤"}>
          {skins.map(([id, label, english], i) => (
            <button className="type-copy" key={id} onClick={() => { setActive(i); trackClick("skin_select", id); }} aria-pressed={active === i}>
              <span style={{ backgroundColor: colors[i] }} />
              {en ? english : label}
            </button>
          ))}
        </div>
        <div className="pod-phone" role="img" aria-label={en ? `PocketPod ${name} skin` : `PocketPod ${name}皮肤`}>
          {/* Keep the selected preview underneath its own full-resolution image.
              A late response for a different skin must never replace it. */}
          {(near || active !== 0) && (
            <div
              className="pod-skin-preview"
              style={{
                backgroundSize: `${skins.length * 100}% 100%`,
                backgroundPosition: `${active * 100 / (skins.length - 1)}% center`,
              }}
            />
          )}
          {skins.map(([id], i) => (near || i === active) && (
            <Image
              key={id}
              unoptimized
              loading={near ? "eager" : "lazy"}
              fetchPriority={active === i ? "auto" : "low"}
              src={`/pod/${id}.webp`}
              width={810}
              height={1800}
              alt=""
              style={{ visibility: active === i ? "visible" : "hidden" }}
            />
          ))}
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
