"use client";

import { useEnglish } from "@/components/pocketpod/language";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { readAppScrollY } from "@/lib/app-scroll";
import { modes } from "@/lib/pocketpod";
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

const anchor = (i: number) => "pod-" + modes[i].file;

function Mode({ index }: { index: number }) {
  const en = useEnglish();
  const item = modes[index];
  const name = en ? item.en : item.name;
  return (
    <section
      className={`pod-scene pod-mode ${item.file}`}
      style={{ "--mode-color": item.color } as CSSProperties}
      aria-label={name}
    >
      <div className="pod-mode-title">
        <div className="pod-counter">0{index + 1} / 05　{en ? "Landscape player" : "横屏播放模式"}</div>
        <h2 className="type-page">{name}</h2>
        <p className="type-body text-mute">{en ? item.description : item.text}</p>
      </div>
      <div className="pod-phone pod-wide">
        <div className="pod-display">
          <video
            muted
            loop
            playsInline
            preload="none"
            poster={`/pod/${item.file}.webp`}
            src={`/pod/${item.file}.mp4`}
            aria-label={en ? `${name} demo` : `${name}操作演示`}
          />
          <span className="pod-focus" style={{ left: `${item.x}%`, top: `${item.y}%` }} />
        </div>
      </div>
    </section>
  );
}

export function Journey({ children }: { children: React.ReactNode }) {
  const en = useEnglish();
  const root = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const stage = el.querySelector<HTMLElement>(".pod-stage")!;
    const scenes = Array.from(stage.querySelectorAll<HTMLElement>(".pod-scene"));
    const nav = stage.querySelector<HTMLElement>(".pod-mode-nav")!;
    const layers = scenes.map((scene) => ({
      phone: scene.querySelector<HTMLElement>(".pod-wide"),
      title: scene.querySelector<HTMLElement>(".pod-mode-title"),
      focus: scene.querySelector<HTMLElement>(".pod-focus")!,
    }));
    const hero = scenes[0];
    const heroUI = hero.querySelectorAll<HTMLElement>(".ipo-hero-copy,.ipo-hero-controls,.pod-tools");
    const tunnel = stage.querySelector<HTMLElement>(".pod-tunnel")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0,
      height = 0,
      step = 0,
      start = 0;
    let origins: { x: number; y: number; radius: number }[] = [];
    let lastIndex = -1;
    let lastT = -1;
    let lastLayers = -1;
    let activeMode = 0;

    function measure() {
      heroUI.forEach((el) => {
        el.style.opacity = "";
        el.inert = false;
      });
      scenes.forEach((scene, i) => {
        scene.style.contentVisibility = "";
        const { phone, title } = layers[i];
        if (phone) phone.style.transform = "";
        if (title) title.style.opacity = "";
        scene.style.transform = "";
        scene.style.clipPath = "";
        scene.style.visibility = "";
      });
      start = el.getBoundingClientRect().top + window.scrollY;
      width = stage.clientWidth;
      height = stage.clientHeight;
      step = (el.offsetHeight - height) / modes.length;
      const box = stage.getBoundingClientRect();
      origins = layers.map(({ focus }) => {
        const point = focus.getBoundingClientRect();
        return {
          x: point.left + point.width / 2 - box.left,
          y: point.top + point.height / 2 - box.top,
          radius: Math.max(1, point.width / 2),
        };
      });
      lastIndex = lastLayers = -1;
      paint();
    }

    // Map each aperture to its position on the actual screen, including the
    // phone tilt. The following scene is visible inside it before the cut.
    function paint() {
      if (reduce.matches || step <= 0) {
        if (activeMode) setCurrent(0);
        activeMode = 0;
        return;
      }
      const progress = Math.min(modes.length, Math.max(0, (readAppScrollY() - start) / step));
      const index = Math.floor(progress);
      const t = ease((progress - index - (index ? 0.27 : 0.025)) / (index ? 0.69 : 0.93));
      // Hold intervals between transitions need no style or React updates.
      if (index === lastIndex && t === lastT) return;
      lastIndex = index;
      lastT = t;
      const next = index + (t > 0.55 ? 1 : 0);
      if (next !== activeMode) {
        activeMode = next;
        setCurrent(next);
      }
      if (!index)
        heroUI.forEach((el) => {
          el.style.opacity = String(1 - ease(t * 5));
          if (el.inert !== (t > 0.2)) el.inert = t > 0.2;
        });
      nav.style.opacity = String(1 - ease(t * 5) + ease((t - 0.82) / 0.18));
      nav.style.visibility = t > 0.2 && t < 0.82 ? "hidden" : "";
      const origin = origins[index];
      const x = origin.x + (width / 2 - origin.x) * ease(t * 1.65);
      const y = origin.y + (height / 2 - origin.y) * ease(t * 1.65);
      const radius = origin.radius * (1 + 4 * t) + Math.hypot(width, height) * 0.68 * t ** 3;
      const aperture = radius * ease((t - 0.08) / 0.54);
      const showing = t > 0.08 && t < 1;
      const twist = index % 2 ? -1 : 1;
      const layerState = index * 3 + (showing ? 1 : t === 1 ? 2 : 0);
      const layersChanged = layerState !== lastLayers;
      lastLayers = layerState;
      scenes.forEach((scene, i) => {
        const incoming = i === index + 1 && t > 0.08;
        const outgoing = i === index && t < 1;
        if (layersChanged) {
          scene.toggleAttribute("data-visible", incoming || outgoing);
          scene.style.zIndex = incoming ? "3" : "1";
          scene.style.visibility = incoming || outgoing ? "visible" : "hidden";
          if (!i) scene.style.contentVisibility = outgoing ? "" : "hidden";
          if (!incoming && !outgoing) {
            scene.style.transform = "";
            scene.style.clipPath = "";
          }
        }
        if (!incoming && !outgoing) return;
        scene.style.clipPath = incoming && showing ? `circle(${aperture}px at ${x}px ${y}px)` : "";
        if (outgoing && t > 0) {
          scene.style.transformOrigin = `${origin.x}px ${origin.y}px`;
          scene.style.transform = `translate3d(${x - origin.x}px,${y - origin.y}px,0) rotate(${twist * 14 * t}deg) scale(${Math.min(9, radius / origin.radius)})`;
        } else {
          scene.style.transform = "";
        }
        const { phone, title } = layers[i];
        if (phone && title) {
          title.style.opacity = String(incoming ? ease((t - 0.54) / 0.38) : 1 - ease(t * 3));
          const depth = incoming ? 1 - ease((t - 0.13) / 0.87) : 0;
          phone.style.transform = depth
            ? `translateY(${-height * 0.12 * depth}px) rotate(${-twist * 23 * depth}deg) scale(${1 - 0.64 * depth})`
            : "";
        }
      });
      tunnel.style.visibility = showing ? "visible" : "hidden";
      if (showing) {
        const ring = aperture + (radius - aperture) * 0.42 + radius * 0.4 * Math.sin(t * Math.PI) ** 2;
        tunnel.style.transform = `translate3d(${x}px,${y}px,0) rotate(${twist * t * 210}deg) scale(${ring / 300})`;
        tunnel.style.opacity = String(ease((t - 0.08) * 8) * (1 - ease((t - 0.76) * 4.2)));
      }
    }
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    const viewChange = new MutationObserver(measure);
    viewChange.observe(hero, { attributes: true, attributeFilter: ["data-view"] });
    measure();
    reduce.addEventListener("change", measure);
    window.addEventListener("app-scroll", paint);
    return () => {
      viewChange.disconnect();
      window.removeEventListener("app-scroll", paint);
      reduce.removeEventListener("change", measure);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const videos = root.current!.querySelectorAll<HTMLVideoElement>(".pod-mode video");
    const stage = root.current!.querySelector<HTMLElement>(".pod-stage")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    function update() {
      videos.forEach((video, i) => {
        if (visible && !document.hidden && !paused && !reduce.matches && i + 1 === current)
          void video.play().catch(() => {});
        else video.pause();
      });
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(stage);
    document.addEventListener("visibilitychange", update);
    reduce.addEventListener("change", update);
    return () => {
      observer.disconnect();
      reduce.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [current, paused]);

  return (
    <div
      className="pod-journey"
      id="top"
      ref={root}
      tabIndex={-1}
      style={{ "--count": modes.length } as CSSProperties}
    >
      {en && <span className="pod-jump" id="players" style={{ "--i": 1 } as CSSProperties} />}
      {modes.map((m, i) => (
        <span
          key={m.file}
          className="pod-jump"
          id={anchor(i)}
          tabIndex={-1}
          style={{ "--i": i + 1 } as CSSProperties}
        />
      ))}
      <div className="pod-stage">
        {children}
        <div className="pod-tunnel" aria-hidden>
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        {modes.map((m, i) => (
          <Mode key={m.file} index={i} />
        ))}
        <nav className="pod-mode-nav" aria-label={en ? "Choose a player" : "切换播放模式"} hidden={current === 0}>
          {modes.map((m, i) => (
            <a href={`#${anchor(i)}`} key={m.file} aria-current={current === i + 1 ? "step" : undefined}>
              {en ? m.en : m.name}
            </a>
          ))}
          <button aria-label={en ? (paused ? "Play demo" : "Pause demo") : (paused ? "播放操作演示" : "暂停操作演示")} onClick={() => setPaused(!paused)}>
            {paused ? "▶" : "Ⅱ"}
          </button>
        </nav>
      </div>
    </div>
  );
}
