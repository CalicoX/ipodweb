"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  buildHeroLandscapeBlueprint,
  buildHeroPortraitBlueprint,
} from "./hero-blueprint";
import type { BentoSvgSpec } from "./iso-geometry";

export type { BentoSvgSpec } from "./iso-geometry";
export type { HeroBlueprintSheet } from "./hero-blueprint";
export {
  buildHeroLandscapeBlueprint,
  buildHeroPortraitBlueprint,
} from "./hero-blueprint";
export {
  buildIsoArcadeSpec,
  buildIsoDecoderSpec,
  buildIsoHmacSpec,
  buildIsoMedia3Spec,
  buildIsoNasSpec,
  buildIsoWheelSpec,
} from "./iso-geometry";

/* ============================================================================
 * BentoArt — minimalist CAD blueprint isometric vector artwork.
 * All line-trim and floating animations are driven by GSAP with smooth easing.
 * ========================================================================== */
export function BentoArt({ spec }: { spec: BentoSvgSpec }) {
  return (
    <div className="ipo-eng-visual" aria-hidden="true">
      <svg
        className="ipo-eng-svg"
        viewBox={spec.viewBox}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        <g className="ipo-iso-art">
          {spec.items.map((item, index) => (
            <path key={index} d={item.d} className={`ipo-iso-line is-${item.role}`} />
          ))}
        </g>
        {spec.float.length > 0 ? (
          <g className="ipo-iso-float">
            {spec.float.map((item, index) => (
              <path key={index} d={item.d} className={`ipo-iso-line is-${item.role}`} />
            ))}
          </g>
        ) : null}
        <g className="ipo-iso-dots">
          {spec.dots.map((dot, index) => (
            <circle key={index} cx={dot.x} cy={dot.y} r={dot.r} className="ipo-iso-dot" />
          ))}
        </g>
      </svg>
    </div>
  );
}

function measureLen(path: SVGPathElement): number {
  const cached = Number(path.dataset.len);
  if (Number.isFinite(cached) && cached > 0) return cached;
  let len = 400;
  try {
    const measured = path.getTotalLength();
    if (Number.isFinite(measured) && measured > 0) len = Math.ceil(measured + 2);
  } catch {
    len = 400;
  }
  path.dataset.len = String(len);
  return len;
}

function prepareTrim(paths: SVGPathElement[], ratio = 1) {
  for (const p of paths) {
    const len = measureLen(p);
    p.style.strokeDasharray = `${len}px ${len * 2}px`;
    p.style.strokeDashoffset = `${len * ratio}px`;
  }
}

function finishTrim(paths: SVGPathElement[]) {
  for (const p of paths) {
    p.style.strokeDasharray = "none";
    p.style.strokeDashoffset = "0px";
  }
}

/**
 * Pure GSAP animation controller for Section 04 blueprint illustrations:
 * - Scroll-in: eased staggered line-trim (ground → base → accent/float) + dot fade-in.
 * - Continuous float: smooth sine.inOut vertical bobbing for `.ipo-iso-float` (download arrow).
 * - Hover: smooth eased GSAP re-trim across the blueprint and primary geometry.
 */
export function setupIsoBentoAnimations(root: HTMLElement): () => void {
  const cards = Array.from(root.querySelectorAll<HTMLElement>(".ipo-eng-card"));
  if (cards.length === 0) return () => {};

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const engSection = root.querySelector<HTMLElement>("#ipo-features");
  const timelines = new Map<HTMLElement, gsap.core.Timeline>();
  const floatTweens = new Map<HTMLElement, gsap.core.Tween>();
  const played = new Set<HTMLElement>();
  const offs: Array<() => void> = [];

  cards.forEach((card, i) => {
    const ground = Array.from(card.querySelectorAll<SVGPathElement>(".ipo-iso-line.is-ground"));
    const base = Array.from(card.querySelectorAll<SVGPathElement>(".ipo-iso-line.is-base"));
    const accent = Array.from(card.querySelectorAll<SVGPathElement>(".ipo-iso-line.is-accent"));
    const dots = Array.from(card.querySelectorAll<SVGCircleElement>(".ipo-iso-dot"));
    const floatGroup = card.querySelector<SVGGElement>(".ipo-iso-float");
    const allPaths = [...ground, ...base, ...accent];

    if (reduced) {
      finishTrim(allPaths);
      if (dots.length) gsap.set(dots, { opacity: 1 });
      card.dataset.drawn = "1";
      return;
    }

    card.dataset.drawn = "0";
    card.dataset.hover = "0";
    gsap.set(card, { opacity: 0, y: 18 });
    if (dots.length) gsap.set(dots, { opacity: 0 });
    prepareTrim(allPaths, 1);

    if (floatGroup) {
      const ft = gsap.fromTo(
        floatGroup,
        { y: -5 },
        {
          y: 6,
          duration: 1.35,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          paused: true,
        },
      );
      floatTweens.set(card, ft);
    }

    const tl = gsap.timeline({
      paused: true,
      delay: (i % 2) * 0.06,
      onComplete: () => {
        finishTrim(allPaths);
        card.dataset.drawn = "1";
        floatTweens.get(card)?.play();
      },
    });
    tl.to(card, { opacity: 1, y: 0, duration: 0.85, ease: "power3.out" }, 0);
    if (ground.length) {
      tl.to(ground, { strokeDashoffset: 0, duration: 0.65, stagger: { amount: 0.2 }, ease: "power2.out" }, 0.04);
    }
    if (base.length) {
      tl.to(base, { strokeDashoffset: 0, duration: 0.9, stagger: { amount: 0.3 }, ease: "power3.inOut" }, 0.14);
    }
    if (accent.length) {
      tl.to(accent, { strokeDashoffset: 0, duration: 0.85, stagger: { amount: 0.25 }, ease: "expo.out" }, 0.42);
    }
    if (dots.length) {
      tl.to(dots, { opacity: 1, duration: 0.45, stagger: 0.06, ease: "sine.out" }, 0.65);
    }
    timelines.set(card, tl);

    if (allPaths.length === 0) return;

    let hoverTl: gsap.core.Timeline | null = null;
    const replayTrim = () => {
      if (!played.has(card) || tl.isActive() || card.dataset.drawn !== "1") {
        played.add(card);
        tl.progress(1);
      }
      card.dataset.hover = "1";
      hoverTl?.kill();
      prepareTrim(ground, 0.45);
      prepareTrim(base, 0.7);
      prepareTrim(accent, 1);

      hoverTl = gsap.timeline({
        onComplete: () => {
          finishTrim(allPaths);
        },
      });
      if (ground.length) {
        hoverTl.to(ground, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, 0);
      }
      if (base.length) {
        hoverTl.to(base, { strokeDashoffset: 0, duration: 0.68, stagger: { amount: 0.2 }, ease: "power3.out" }, 0);
      }
      if (accent.length) {
        hoverTl.to(accent, { strokeDashoffset: 0, duration: 0.82, stagger: { amount: 0.24 }, ease: "expo.out" }, 0.06);
      }
      if (dots.length) {
        hoverTl.fromTo(dots, { opacity: 0.3 }, { opacity: 1, duration: 0.5, stagger: 0.05, ease: "sine.out" }, 0.2);
      }
    };
    const leave = () => {
      card.dataset.hover = "0";
    };

    if (canHover) {
      card.addEventListener("pointerenter", replayTrim);
      card.addEventListener("pointerleave", leave);
      offs.push(() => {
        card.removeEventListener("pointerenter", replayTrim);
        card.removeEventListener("pointerleave", leave);
        hoverTl?.kill();
      });
    } else {
      card.addEventListener("click", replayTrim);
      offs.push(() => {
        card.removeEventListener("click", replayTrim);
        hoverTl?.kill();
      });
    }
  });

  if (reduced) return () => offs.forEach((off) => off());

  let pending = 0;
  const check = () => {
    pending = 0;
    if (engSection && parseFloat(getComputedStyle(engSection).opacity || "1") < 0.65) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const inViewport = rect.bottom > 0 && rect.top < vh;
      const ft = floatTweens.get(card);
      if (ft && card.dataset.drawn === "1") {
        if (inViewport) ft.play();
        else ft.pause();
      }
      if (!played.has(card) && rect.top <= vh * 0.95) {
        played.add(card);
        timelines.get(card)?.play();
      }
    }
  };

  const schedule = () => {
    if (!pending) pending = requestAnimationFrame(check);
  };
  const io = new IntersectionObserver(schedule, { threshold: [0, 0.2, 0.5] });
  cards.forEach((card) => io.observe(card));
  const st = ScrollTrigger.create({
    trigger: engSection ?? cards[0],
    start: "top bottom",
    end: "bottom top",
    onUpdate: schedule,
    onEnter: schedule,
    onEnterBack: schedule,
    onLeave: schedule,
    onLeaveBack: schedule,
  });
  schedule();

  return () => {
    io.disconnect();
    st.kill();
    cancelAnimationFrame(pending);
    timelines.forEach((tl) => tl.kill());
    floatTweens.forEach((ft) => ft.kill());
    offs.forEach((off) => off());
  };
}

/* ============================================================================
 * HeroBlueprint — One-shot detailed CAD Blueprint drafting sequence.
 * Draws faithful Portrait or Landscape engineering sheets via GSAP line-trim
 * (grid → axes → chassis frame → UI geometry → dimensions & labels), pauses
 * briefly, then dissolves out as the 3D Pixel model is swept with studio light.
 * ========================================================================== */
export function HeroBlueprint({
  sheet,
  compact = false,
  onRevealModel,
  onDone,
}: {
  sheet: "portrait" | "landscape";
  compact?: boolean;
  onRevealModel: () => void;
  onDone: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const revealCbRef = useRef(onRevealModel);
  const doneCbRef = useRef(onDone);

  useEffect(() => {
    revealCbRef.current = onRevealModel;
    doneCbRef.current = onDone;
  }, [onRevealModel, onDone]);

  const blueprint = useMemo(
    () => (sheet === "landscape" ? buildHeroLandscapeBlueprint(compact) : buildHeroPortraitBlueprint(compact)),
    [sheet, compact],
  );

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const grid = Array.from(wrap.querySelectorAll<SVGPathElement>(".ipo-hero-bp-line.is-grid"));
    const axis = Array.from(wrap.querySelectorAll<SVGPathElement>(".ipo-hero-bp-line.is-axis"));
    const frame = Array.from(wrap.querySelectorAll<SVGPathElement>(".ipo-hero-bp-line.is-frame"));
    const ui = Array.from(wrap.querySelectorAll<SVGPathElement>(".ipo-hero-bp-line.is-ui"));
    const accent = Array.from(wrap.querySelectorAll<SVGPathElement>(".ipo-hero-bp-line.is-accent"));
    const dim = Array.from(wrap.querySelectorAll<SVGPathElement>(".ipo-hero-bp-line.is-dim"));
    const dots = Array.from(wrap.querySelectorAll<SVGCircleElement>(".ipo-hero-bp-dot"));
    const labels = Array.from(wrap.querySelectorAll<SVGTextElement>(".ipo-hero-bp-label"));
    const trimPaths = [...axis, ...frame, ...ui, ...accent, ...dim];

    // Measure & hide all strokes/dots/labels synchronously BEFORE browser paint
    // so the completed blueprint never flashes for 1 frame on mount.
    prepareTrim(trimPaths, 1);
    gsap.set(grid, { opacity: 0 });
    if (dots.length) gsap.set(dots, { opacity: 0 });
    gsap.set(labels, { opacity: 0 });
    gsap.set(wrap, { opacity: 1, scale: 1 });

    let revealed = false;
    const tl = gsap.timeline().timeScale(1.7);

    // 1. Subtle charcoal blueprint grid + datum axes fade/trim in
    tl.to(grid, { opacity: 1, duration: 0.65, stagger: { amount: 0.4 }, ease: "power1.out" }, 0);
    tl.to(axis, { strokeDashoffset: 0, duration: 1.0, stagger: { amount: 0.35 }, ease: "power2.out" }, 0.1);

    // 2. Outer hardware double-bezel, Side/Bottom profiles & module frames
    tl.to(frame, { strokeDashoffset: 0, duration: 1.3, stagger: { amount: 0.55 }, ease: "power3.inOut" }, 0.38);

    // 3. Detailed UI layout (Menu rows, LCD, Wheel / Waveform, Speaker grid, VU bars)
    tl.to(ui, { strokeDashoffset: 0, duration: 1.35, stagger: { amount: 0.75 }, ease: "power2.inOut" }, 0.95);
    tl.to(accent, { strokeDashoffset: 0, duration: 1.05, stagger: { amount: 0.45 }, ease: "expo.out" }, 1.65);

    // 4. Dimension arrows, crosshairs & CAD labels finish the blueprint
    tl.to(dim, { strokeDashoffset: 0, duration: 0.9, stagger: { amount: 0.45 }, ease: "power2.out" }, 1.95);
    if (dots.length) tl.to(dots, { opacity: 1, duration: 0.5, stagger: 0.08, ease: "sine.out" }, 2.25);
    tl.to(labels, { opacity: 1, duration: 0.65, stagger: { amount: 0.35 }, ease: "power2.out" }, 2.25);

    // 5. Hold completed CAD blueprint briefly so the detail reads, then trigger the 1:1 scanline sweep
    tl.call(
      () => {
        if (!revealed) {
          revealed = true;
          revealCbRef.current();
        }
      },
      undefined,
      3.35,
    );

    return () => {
      tl.kill();
    };
  }, [sheet, compact]);

  return (
    <div
      ref={wrapRef}
      className="ipo-hero-bp"
      data-sheet={sheet}
      style={{ opacity: 0 }}
      aria-hidden="true"
    >
      <svg
        className="ipo-hero-bp-svg"
        viewBox={blueprint.viewBox}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        <g className="ipo-hero-bp-paths">
          {blueprint.paths.map((item, i) => (
            <path key={`p-${i}`} d={item.d} className={`ipo-hero-bp-line is-${item.kind}`} />
          ))}
        </g>
        <g className="ipo-hero-bp-dots">
          {blueprint.dots.map((dot, i) => (
            <circle key={`d-${i}`} cx={dot.x} cy={dot.y} r={dot.r} className="ipo-hero-bp-dot" />
          ))}
        </g>
        <g className="ipo-hero-bp-labels">
          {blueprint.labels.map((label, i) => (
            <text
              key={`l-${i}`}
              x={label.x}
              y={label.y}
              fontSize={label.size ?? 8.5}
              textAnchor={label.align ?? "start"}
              transform={label.rotate ? `rotate(${label.rotate} ${label.x} ${label.y})` : undefined}
              className={`ipo-hero-bp-label ${label.tone === "bright" ? "is-bright" : "is-muted"}`}
            >
              {label.text}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}

/* ============================================================================
 * HeroMagneticDots — Interactive magnetic dot-matrix background for the Hero.
 * A precision CAD micro-dot lattice that magnetically pulls toward the cursor
 * with spring-damper rebound and subtle displacement tension tails.
 * ========================================================================== */

type MagneticDot = {
  hx: number;
  hy: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  major: boolean;
};

export function HeroMagneticDots() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = canvas?.closest<HTMLElement>(".ipo-hero");
    if (!canvas || !hero) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let dots: MagneticDot[] = [];
    let raf = 0;
    let visible = true;

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    };

    const buildGrid = () => {
      // Use layout dimensions, independent of the tunnel's animated scale.
      const w = Math.max(1, hero.clientWidth);
      const h = Math.max(1, hero.clientHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (w === width && h === height && ratio === dpr) return;
      width = w;
      height = h;
      dpr = ratio;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const step = width < 768 ? 24 : 26;
      const cols = Math.floor(width / step);
      const rows = Math.floor(height / step);
      const offsetX = (width - (cols - 1) * step) * 0.5;
      const offsetY = (height - (rows - 1) * step) * 0.5;

      const next: MagneticDot[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          next.push({
            hx: offsetX + c * step,
            hy: offsetY + r * step,
            ox: 0,
            oy: 0,
            vx: 0,
            vy: 0,
            major: r % 4 === 0 && c % 4 === 0,
          });
        }
      }
      dots = next;
      cancelAnimationFrame(raf);
      drawStaticOrStep();
    };

    const RADIUS = 175;
    const MAX_PULL = 19;
    const STIFFNESS = 0.125;
    const DAMPING = 0.79;

    const drawStaticOrStep = () => {
      raf = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, width, height);

      let moving = false;
      const px = pointer.x;
      const py = pointer.y;
      const isPtrActive = pointer.active && !reduceMotion;

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let tx = 0;
        let ty = 0;
        let field = 0;

        if (isPtrActive) {
          const dx = px - d.hx;
          const dy = py - d.hy;
          const distSq = dx * dx + dy * dy;
          if (distSq < RADIUS * RADIUS && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const t = 1 - dist / RADIUS;
            field = t * t;
            // Smooth magnetic attraction toward the cursor with core cushion
            const pull = Math.sin(t * Math.PI) * Math.pow(t, 0.72) * MAX_PULL;
            tx = (dx / dist) * pull;
            ty = (dy / dist) * pull;
          }
        }

        if (!reduceMotion) {
          const ax = (tx - d.ox) * STIFFNESS;
          const ay = (ty - d.oy) * STIFFNESS;
          d.vx = (d.vx + ax) * DAMPING;
          d.vy = (d.vy + ay) * DAMPING;
          d.ox += d.vx;
          d.oy += d.vy;

          const tolerance = field ? 0.001 : 0.04;
          if (
            Math.abs(d.ox - tx) > tolerance ||
            Math.abs(d.oy - ty) > tolerance ||
            Math.abs(d.vx) > tolerance ||
            Math.abs(d.vy) > tolerance
          ) {
            moving = true;
          } else {
            d.ox = tx;
            d.oy = ty;
            d.vx = 0;
            d.vy = 0;
          }
        }

        const disp = Math.hypot(d.ox, d.oy);
        const boost = Math.min(1, Math.max(field, disp / MAX_PULL));
        const x = d.hx + d.ox;
        const y = d.hy + d.oy;

        if (disp > 1.2) {
          ctx.beginPath();
          ctx.moveTo(d.hx, d.hy);
          ctx.lineTo(x, y);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.06 + boost * 0.16).toFixed(3)})`;
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }

        const baseAlpha = d.major ? 0.25 : 0.135;
        const alpha = baseAlpha + boost * 0.56;
        const r = (d.major ? 1.25 : 0.95) + boost * 0.85;

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (moving) {
        raf = requestAnimationFrame(drawStaticOrStep);
      }
    };

    const wake = () => {
      if (raf === 0 && visible && !reduceMotion) {
        raf = requestAnimationFrame(drawStaticOrStep);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active =
        pointer.x >= -40 &&
        pointer.x <= rect.width + 40 &&
        pointer.y >= -40 &&
        pointer.y <= rect.height + 40;
      wake();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      wake();
    };

    buildGrid();
    const ro = new ResizeObserver(buildGrid);
    ro.observe(hero);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible && !raf) drawStaticOrStep();
      },
      { rootMargin: "100px 0px" },
    );
    io.observe(hero);

    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    hero.addEventListener("pointerleave", onPointerLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="ipo-hero-magnet" aria-hidden="true" />;
}
