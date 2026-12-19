"use client";

import { useEnglish } from "../pocketpod/language";
import { forwardRef } from "react";

import { COVER_ALBUMS } from "./albums";
import { COVER_FLOW_LIFT, coverFlowPlacement, coverFlowSize } from "./cover-flow-layout";

/** How many covers slide past (from index 0) before the shrink-to-screen phase. */
export const COVER_FLOW_TRAVEL = 4;

type Pt = [number, number];

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

/**
 * Lay out the landscape Cover Flow for a fractional position `p` (0 = first
 * album centred) and cross-fade the full-bleed blurred backdrops.
 */
export function applyCoverFlow(comp: HTMLElement, p: number) {
  const w = comp.clientWidth;
  const h = comp.clientHeight;
  if (!w || !h) return;
  const size = coverFlowSize(h);
  const items = comp.querySelectorAll<HTMLElement>(".ipo-cfi-item");
  const bgs = comp.querySelectorAll<HTMLElement>(".ipo-cfi-bg");
  const names = comp.querySelectorAll<HTMLElement>(".ipo-cfi-name");
  items.forEach((el, i) => {
    // Centre cover glides through; neighbours fan out and tilt like Cover Flow.
    const pl = coverFlowPlacement(i, p, size);
    el.style.zIndex = String(pl.z);
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.marginLeft = `${-size / 2}px`;
    el.style.marginTop = `${-size * (0.5 + COVER_FLOW_LIFT)}px`;
    el.style.opacity = String(pl.opacity);
    el.style.transform = `translate3d(${pl.x}px,0,0) perspective(${size * 3.4}px) rotateY(${pl.rot}deg) scale(${pl.scale})`;
  });
  bgs.forEach((el, i) => {
    el.style.opacity = String(clamp(1 - Math.abs(i - p) * 1.15));
  });
  names.forEach((el, i) => {
    const a = Math.abs(i - p);
    el.style.opacity = String(clamp(1 - a * 2.2));
    // Same proportions as the LCD texture (13px / 10px on a 300px-high content area).
    const title = el.firstElementChild as HTMLElement | null;
    const artist = el.lastElementChild as HTMLElement | null;
    if (title) title.style.fontSize = `${(h * 13) / 300}px`;
    if (artist) artist.style.fontSize = `${(h * 10) / 300}px`;
  });
}

/** Homography mapping the 4 corners of `src` onto `dst`, as a CSS matrix3d. */
export function quadToMatrix3d(src: Pt[], dst: Pt[]): string {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c += 1) {
    let piv = c;
    for (let r = c + 1; r < 8; r += 1) if (Math.abs(rows[r][c]) > Math.abs(rows[piv][c])) piv = r;
    [rows[c], rows[piv]] = [rows[piv], rows[c]];
    const div = rows[c][c] || 1e-9;
    for (let k = c; k < 9; k += 1) rows[c][k] /= div;
    for (let r = 0; r < 8; r += 1) {
      if (r === c) continue;
      const f = rows[r][c];
      for (let k = c; k < 9; k += 1) rows[r][k] -= f * rows[c][k];
    }
  }
  const [a, b, c, d, e, f, g, h] = rows.map((r) => r[8]);
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
}

export const CoverFlowIntro = forwardRef<HTMLDivElement>(function CoverFlowIntro(_props, ref) {
  const en = useEnglish();
  return (
    <div ref={ref} className="ipo-cfi" aria-hidden>
      <div className="ipo-cfi-comp">
        <div className="ipo-cfi-bgs">
          {COVER_ALBUMS.map((a) => (
            <div key={a.id} className="ipo-cfi-bg" style={{ backgroundImage: `url(${a.src})` }} />
          ))}
        </div>
        <div className="ipo-cfi-wash" />
        <div className="ipo-cfi-stage">
          {COVER_ALBUMS.map((a) => (
            <div key={a.id} className="ipo-cfi-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" fetchPriority="low" src={a.src} alt="" draggable={false} className="ipo-cfi-art" />
              <span className="ipo-cfi-reflect" style={{ backgroundImage: `url(${a.src})` }} />
            </div>
          ))}
        </div>
        <div className="ipo-cfi-meta">
          {COVER_ALBUMS.map((a) => (
            <div key={a.id} className="ipo-cfi-name">
              <p className="ipo-cfi-title">{en ? a.titleEn ?? a.title : a.title}</p>
              <p className="ipo-cfi-artist">{en ? a.artistEn : a.artist}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
