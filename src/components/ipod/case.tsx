"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type PointerEvent,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import type { IpodProject } from "@/data/project";
import { scrollAppTo } from "@/lib/app-scroll";
import { site } from "@/lib/site";

import { MoomooNav, type NavItem } from "../moomoo/nav";
import {
  BentoArt,
  type BentoSvgSpec,
  buildIsoArcadeSpec,
  buildIsoDecoderSpec,
  buildIsoHmacSpec,
  buildIsoMedia3Spec,
  buildIsoNasSpec,
  buildIsoWheelSpec,
  HeroBlueprint,
  HeroMagneticDots,
  setupIsoBentoAnimations,
} from "./iso-art";
import { PIXEL_STAGE_SKINS, Pixel3DHeroStage, Pixel3DRadioStage, Pixel3DStage, Pixel3DStill } from "./pixel-3d";
import { applyCoverFlow, CoverFlowIntro, COVER_FLOW_TRAVEL, quadToMatrix3d } from "./cover-flow-intro";
import { LCD_CONTENT_ASPECT } from "./cover-flow-layout";

const d = (i: number) => ({ "--d": i } as CSSProperties);

function IpodWheelMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 36" aria-hidden>
      <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="18" cy="18" r="5.5" fill="currentColor" />
      <circle cx="18" cy="6.2" r="1.4" fill="currentColor" />
      <circle cx="18" cy="29.8" r="1.4" fill="currentColor" />
      <circle cx="6.2" cy="18" r="1.4" fill="currentColor" />
      <circle cx="29.8" cy="18" r="1.4" fill="currentColor" />
    </svg>
  );
}

function IpodLogo({ className }: { className?: string }) {
  return (
    <span className={["moo-ui moo-ui-logo", className].filter(Boolean).join(" ")} role="img" aria-label="Pod Classic Audio Player">
      <IpodWheelMark className="moo-ui-logo-bull" />
      <span className="moo-ui-logo-words" aria-hidden>
        <span className="moo-ui-logo-word">Pod</span>
        <span className="moo-ui-logo-sub">Classic Audio</span>
      </span>
    </span>
  );
}

function IpodLockup({ className }: { className?: string }) {
  return (
    <span className={["moo-lockup", className].filter(Boolean).join(" ")}>
      <IpodLogo />
      <i aria-hidden />
      <span className="moo-ui moo-ui-lockup-title" aria-hidden>
        <b>
          iPod <em>Classic</em>
        </b>
        <small>Android Redesign</small>
      </span>
    </span>
  );
}

function Slide({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} tabIndex={-1} className={["ipo-slide", className].filter(Boolean).join(" ")} aria-labelledby={`${id}-title`}>
      {children}
    </section>
  );
}

/**
 * Apple MacBook Pro / XDR style section header placed strictly ABOVE pinned
 * interactive stages in normal document flow so headlines scale down and
 * illuminate on scroll without ever overlapping device frames.
 */
function AppleHead({
  id,
  title,
  lead,
}: {
  id: string;
  kicker?: string;
  title: string;
  lead: ReactNode;
}) {
  return (
    <header className="ipo-apple-head">
      <h2 id={id} className="ipo-apple-title">
        {title}
      </h2>
      <p className="ipo-apple-lead type-lead">{lead}</p>
    </header>
  );
}

/**
 * GSAP + ScrollTrigger Apple-style scroll choreography scope.
 * Respects `prefers-reduced-motion: reduce` by rendering final static layouts.
 */
function IpodRoot({
  className,
  spinProgressRef,
  spinTriggerRef,
  radioProgressRef,
  onStageChange,
  children,
}: {
  className: string;
  spinProgressRef: MutableRefObject<number>;
  spinTriggerRef: MutableRefObject<ScrollTrigger | null>;
  radioProgressRef: MutableRefObject<number>;
  onStageChange: (index: number) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.setAttribute("data-motion", reduceMotion ? "reduce" : "on");

    // Reveal `[data-reveal]` elements once they enter the viewport (matching MoomooRoot)
    const revealEls = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];
    const revealIo = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.dataset.in = "";
          revealIo.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
    );
    if (reduceMotion) {
      for (const el of revealEls) el.dataset.in = "";
    } else {
      for (const el of revealEls) revealIo.observe(el);
    }

    // Smoothly glide in-page chapter links (TOC & docked bar) with top bar clearance
    const barOffset = () => (parseFloat(getComputedStyle(root).getPropertyValue("--moo-bar-h")) || 3.5) * 16;
    const onAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      const id = link?.hash.slice(1);
      const target = id ? document.getElementById(decodeURIComponent(id)) : null;
      if (!link || !target) return;
      event.preventDefault();
      history.pushState(history.state, "", link.hash);
      target.focus({ preventScroll: true });
      const top = target.getBoundingClientRect().top + window.scrollY - barOffset();
      if (reduceMotion) {
        window.scrollTo({ top, behavior: "instant" });
      } else {
        scrollAppTo(top);
      }
    };
    root.addEventListener("click", onAnchorClick);

    if (reduceMotion) {
      return () => {
        revealIo.disconnect();
        root.removeEventListener("click", onAnchorClick);
      };
    }

    gsap.registerPlugin(ScrollTrigger);

    // Sync ScrollTrigger with the site's custom scroll event from Lenis / SmoothScroll
    const onAppScroll = () => ScrollTrigger.update();
    window.addEventListener("app-scroll", onAppScroll);

    const ctx = gsap.context(() => {
      // Apple-style headline scale-down & gradient illumination on scroll (all viewports)
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      const appleHeads = gsap.utils.toArray<HTMLElement>(".ipo-apple-head");
      for (const head of appleHeads) {
        if (isDesktop && head.closest("#ipo-features")) continue;
        const kicker = head.querySelector<HTMLElement>(".ipo-apple-kicker");
        const title = head.querySelector<HTMLElement>(".ipo-apple-title");
        const lead = head.querySelector<HTMLElement>(".ipo-apple-lead");

        if (kicker) {
          gsap.fromTo(
            kicker,
            { opacity: 0, y: 14 },
            {
              opacity: 1,
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: head,
                start: "top 92%",
                end: "top 64%",
                scrub: 0.6,
              },
            },
          );
        }

        if (title) {
          gsap.fromTo(
            title,
            {
              scale: isDesktop ? 1.24 : 1.04,
              y: isDesktop ? 22 : 14,
              "--grad-pos": "100%",
            },
            {
              scale: 1,
              y: 0,
              "--grad-pos": "0%",
              ease: "none",
              scrollTrigger: {
                trigger: head,
                start: "top 92%",
                end: isDesktop ? "top 34%" : "top 48%",
                scrub: 0.7,
              },
            },
          );
        }

        if (lead) {
          gsap.fromTo(
            lead,
            { scale: isDesktop ? 1.07 : 1, opacity: 0.22, y: isDesktop ? 18 : 12 },
            {
              scale: 1,
              opacity: 1,
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: head,
                start: "top 88%",
                end: isDesktop ? "top 34%" : "top 52%",
                scrub: 0.7,
              },
            },
          );
        }
      }

      // Hero entrance sheen, release count-up, and scroll depth exit
      const heroCopy = root.querySelector<HTMLElement>(".ipo-hero-copy");
      const heroEm = root.querySelector<HTMLElement>(".ipo-hero-title em");
      const heroBp = root.querySelector<HTMLElement>(".ipo-hero-bp-stage");
      const heroDeviceLayer = root.querySelector<HTMLElement>(".ipo-hero-device-layer");
      const heroControls = root.querySelector<HTMLElement>(".ipo-hero-controls");

      if (heroEm) {
        gsap.fromTo(
          heroEm,
          { "--em-pos": "120%" },
          { "--em-pos": "-20%", duration: 1.5, delay: 0.25, ease: "power2.inOut" },
        );
      }

      if (heroCopy) {
        gsap.to(heroCopy, {
          yPercent: -18,
          scale: 0.95,
          opacity: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ".ipo-hero",
            start: "top top",
            end: "62% top",
            scrub: true,
          },
        });
      }
      if (heroBp) {
        gsap.to(heroBp, {
          scale: 1.07,
          opacity: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ".ipo-hero",
            start: "top top",
            end: "75% top",
            scrub: true,
          },
        });
      }
      if (heroDeviceLayer) {
        gsap.to(heroDeviceLayer, {
          yPercent: -7,
          scale: 1.04,
          ease: "none",
          scrollTrigger: {
            trigger: ".ipo-hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }
      if (heroControls) {
        gsap.to(heroControls, {
          opacity: 0,
          y: -12,
          ease: "none",
          scrollTrigger: {
            trigger: ".ipo-hero",
            start: "top top",
            end: "45% top",
            scrub: true,
          },
        });
      }

      // Desktop (≥ 1024px) 3-column pinned Apple XDR choreographies
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px)", () => {
        // 1. Section 01: Apple Pro Display XDR Macro-to-Hardware Zoom & Callouts
        const shellPin = root.querySelector<HTMLElement>(".ipo-xdr-pin");
        const shellDevice = root.querySelector<HTMLElement>(".ipo-xdr-device");
        const shellGlow = root.querySelector<HTMLElement>(".ipo-xdr-glow");
        const screenMenu = root.querySelector<HTMLElement>(".ipo-xdr-layer-menu");
        const screenNp = root.querySelector<HTMLElement>(".ipo-xdr-layer-np");
        const calloutLeft = gsap.utils.toArray<HTMLElement>(".ipo-xdr-callout[data-side='left']");
        const calloutRight = gsap.utils.toArray<HTMLElement>(".ipo-xdr-callout[data-side='right']");
        const pillSteps = gsap.utils.toArray<HTMLElement>(".ipo-xdr-pill-step");

        if (shellPin && shellDevice) {
          // Mathematically bounded zoom: 24% * (1.65 - 1) = 15.6% < 18%, so zoomed phone never clips upward
          gsap.set(shellDevice, { scale: 1.65, yPercent: 18, transformOrigin: "50% 24%" });
          gsap.set(shellGlow, { opacity: 0.2, scale: 0.78 });
          gsap.set(screenNp, { opacity: 0 });
          gsap.set(calloutLeft, { opacity: 0, x: -40, y: 10 });
          gsap.set(calloutRight, { opacity: 0, x: 40, y: 10 });
          if (pillSteps.length === 3) {
            gsap.set(pillSteps[0], { opacity: 1, y: 0 });
            gsap.set(pillSteps[1], { opacity: 0, y: 8 });
            gsap.set(pillSteps[2], { opacity: 0, y: 8 });
          }

          const tlShell = gsap.timeline({
            scrollTrigger: {
              trigger: shellPin,
              start: "top top",
              end: "+=480%",
              pin: true,
              scrub: 0.9,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          // Phase 0: full-viewport Cover Flow slides left through the albums,
          // then the whole scene shrinks and warps onto the model's LCD.
          const INTRO = 1.25;
          const cfi = shellPin.querySelector<HTMLElement>(".ipo-cfi");
          const cfiComp = cfi?.querySelector<HTMLElement>(".ipo-cfi-comp") ?? null;
          const lcdWrap = shellDevice.querySelector<HTMLElement>(".ipo-xdr-layer-menu .ipo-3d-still");
          if (cfi && cfiComp) {
            gsap.set(cfi, { display: "block", autoAlpha: 1 });
            gsap.set(cfiComp, { transform: "none", borderRadius: 0 });
            applyCoverFlow(cfiComp, 0);
            const cf = { p: 0, s: 0 };
            const fullQuad = (): Array<[number, number]> => {
              const w = cfiComp.clientWidth;
              const h = cfiComp.clientHeight;
              return [
                [0, 0],
                [w, 0],
                [w, h],
                [0, h],
              ];
            };
            const lcdQuad = (): Array<[number, number]> | null => {
              const raw = lcdWrap?.dataset.lcd?.split(",").map(Number);
              if (!lcdWrap || !raw || raw.length !== 8 || raw.some((n) => Number.isNaN(n))) return null;
              const box = lcdWrap.getBoundingClientRect();
              const origin = cfi.getBoundingClientRect();
              const pts: Array<[number, number]> = [];
              for (let i = 0; i < 8; i += 2) {
                pts.push([box.left + raw[i] * box.width - origin.left, box.top + raw[i + 1] * box.height - origin.top]);
              }
              return pts;
            };
            const renderCf = () => {
              applyCoverFlow(cfiComp, cf.p);
              const target = cf.s > 0 ? lcdQuad() : null;
              if (!target) {
                cfiComp.style.transform = "none";
                cfiComp.style.clipPath = "none";
                return;
              }
              // Source region: full viewport -> a centred crop with the LCD's aspect,
              // so covers stay square while the whole scene warps onto the screen.
              const full = fullQuad();
              const w = full[1][0];
              const h = full[2][1];
              const cropW = Math.min(w, h * LCD_CONTENT_ASPECT);
              const left = ((w - cropW) / 2) * cf.s;
              const src = [
                [left, 0],
                [w - left, 0],
                [w - left, h],
                [left, h],
              ] as Array<[number, number]>;
              const dst = full.map(([x, y], i) => [x + (target[i][0] - x) * cf.s, y + (target[i][1] - y) * cf.s]) as Array<[number, number]>;
              cfiComp.style.transform = quadToMatrix3d(src, dst);
              cfiComp.style.clipPath = `inset(0 ${left}px 0 ${left}px round ${cf.s * 14}px)`;
            };
            tlShell
              .to(cf, { p: COVER_FLOW_TRAVEL, duration: 0.85, ease: "none", onUpdate: renderCf }, 0)
              .to(cf, { s: 1, duration: 0.3, ease: "power2.inOut", onUpdate: renderCf }, 0.85)
              .to(cfi, { autoAlpha: 0, duration: 0.12, ease: "power1.inOut" }, INTRO - 0.12);
          }

          tlShell
            // Phase 1: Pull out from macro 350dp phosphor LCD to full Pixel Pro frame
            .to(
              shellDevice,
              { scale: 1, yPercent: 0, duration: 0.42, ease: "power2.inOut" },
              INTRO,
            )
            .to(
              shellGlow,
              { opacity: 0.85, scale: 1.06, duration: 0.42, ease: "power2.out" },
              INTRO + 0.04,
            )
            // Phase 2: Left callouts scrub in + stage pill switches to phase 02
            .to(
              calloutLeft,
              { opacity: 1, x: 0, y: 0, stagger: 0.05, duration: 0.2, ease: "power2.out" },
              INTRO + 0.34,
            )
            // Phase 3: Screen crossfades MenuClassic -> NowPlayingClassic + Right callouts scrub in
            .to(screenMenu, { opacity: 0, duration: 0.22, ease: "power1.inOut" }, INTRO + 0.52)
            .to(screenNp, { opacity: 1, duration: 0.22, ease: "power1.inOut" }, INTRO + 0.52)
            .to(
              calloutRight,
              { opacity: 1, x: 0, y: 0, stagger: 0.05, duration: 0.2, ease: "power2.out" },
              INTRO + 0.54,
            )
            // Phase 4: Settle gracefully before unpin
            .to(shellDevice, { scale: 0.96, yPercent: -1.5, duration: 0.14, ease: "power1.inOut" }, INTRO + 0.86);

          if (pillSteps.length === 3) {
            tlShell
              .to(pillSteps[0], { opacity: 0, y: -8, duration: 0.08, ease: "power1.in" }, INTRO + 0.3)
              .to(pillSteps[1], { opacity: 1, y: 0, duration: 0.08, ease: "power1.out" }, INTRO + 0.34)
              .to(pillSteps[1], { opacity: 0, y: -8, duration: 0.08, ease: "power1.in" }, INTRO + 0.52)
              .to(pillSteps[2], { opacity: 1, y: 0, duration: 0.08, ease: "power1.out" }, INTRO + 0.56);
          }
        }

        // 2. Section 02: 3D Google Pixel 9 Pro — Pinned Scroll Spin & 4 Authentic Classic UI Transitions
        const spinPin = root.querySelector<HTMLElement>(".ipo-spin-pin");
        const spinBarFill = root.querySelector<HTMLElement>(".ipo-spin-progress-fill");
        if (spinPin) {
          let lastIdx = 0;
          const st = ScrollTrigger.create({
            trigger: spinPin,
            start: "top top",
            end: "+=300%",
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            onUpdate: (self) => {
              spinProgressRef.current = self.progress;
              if (spinBarFill) {
                spinBarFill.style.transform = `scaleX(${Math.max(0.08, self.progress)})`;
              }
              const nextIdx = Math.min(3, Math.max(0, Math.round(self.progress * 3)));
              if (nextIdx !== lastIdx) {
                lastIdx = nextIdx;
                onStageChange(nextIdx);
              }
            },
          });
          spinTriggerRef.current = st;
        }

        // 3. Section 03: Landscape Radio — 3D Pixel Pro Pinned Zoom-Down Choreography & Stepwise Notes
        const radioPin = root.querySelector<HTMLElement>(".ipo-radio-pin");
        const radioBar = root.querySelector<HTMLElement>(".ipo-radio-demo-bar");
        const radioControls = root.querySelector<HTMLElement>(".ipo-radio-3d-controls");
        const radioGlow = root.querySelector<HTMLElement>(".ipo-radio-glow");
        const radioNotes = gsap.utils.toArray<HTMLElement>(".ipo-radio-notes li");

        if (radioPin) {
          gsap.set(radioGlow, { opacity: 0.18, scale: 0.82 });
          gsap.set(radioBar, { opacity: 0, y: 16 });
          if (radioControls) gsap.set(radioControls, { opacity: 0, y: 14 });
          gsap.set(radioNotes, { opacity: 0, y: 36, scale: 0.95 });

          const tlRadio = gsap.timeline({
            scrollTrigger: {
              trigger: radioPin,
              start: "top top",
              end: "+=260%",
              pin: true,
              scrub: 0.25,
              anticipatePin: 1,
              onUpdate: (self) => {
                radioProgressRef.current = Math.min(1, self.progress / 0.615);
              },
            },
          });

          tlRadio
            .to(
              radioGlow,
              { opacity: 0.9, scale: 1.06, duration: 0.45, ease: "power2.out" },
              0.04,
            )
            .to(
              radioBar,
              { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" },
              0.28,
            );
          if (radioControls) {
            tlRadio.to(
              radioControls,
              { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" },
              0.42,
            );
          }
          // Phase 2: Reveal the 3 architectural breakdown cards sequentially
          tlRadio.to(
            radioNotes,
            {
              opacity: 1,
              y: 0,
              scale: 1,
              stagger: 0.1,
              duration: 0.28,
              ease: "power2.out",
            },
            0.52,
          );
          // Exit phase (last 100vh of the pin): the 3D model zooms in and
          // vanishes while screen 04 blooms out of the viewport center.
          const eng = root.querySelector<HTMLElement>("#ipo-features");
          const EXIT_AT = 1.0;
          const EXIT_LEN = 0.625; // 0.625 / 1.625 of 260% == exactly 100vh of scroll
          // Supporting UI (demo bar, controls, notes) fades first...
          tlRadio.to(
            [radioBar, radioControls, ...radioNotes, ".ipo-radio-stage > :not(.ipo-radio-runway):not(.ipo-radio-phone-wrap)"].filter(Boolean) as gsap.TweenTarget[],
            { opacity: 0, duration: EXIT_LEN * 0.3, ease: "power1.in" },
            EXIT_AT,
          );
          // ...while the 3D phone itself zooms in and gradually vanishes.
          tlRadio.to(
            ".ipo-radio-phone-wrap",
            {
              scale: 2.4,
              transformOrigin: "50% 50%",
              duration: EXIT_LEN,
              ease: "power2.in",
            },
            EXIT_AT,
          );
          tlRadio.to(
            ".ipo-radio-phone-wrap",
            { opacity: 0, duration: EXIT_LEN * 0.7, ease: "power1.in" },
            EXIT_AT + EXIT_LEN * 0.2,
          );
          tlRadio.to(radioGlow, { opacity: 0, duration: EXIT_LEN * 0.6, ease: "power1.in" }, EXIT_AT);
          if (eng) {
            // Screen 04 is pulled up 100svh (CSS) so it overlaps the pin; hold
            // it still on screen by cancelling the scroll, then let it go.
            gsap.set(eng, {
              opacity: 0,
              scale: 0.7,
              y: () => window.innerHeight,
              transformOrigin: () => `50% ${window.innerHeight / 2}px`,
            });
            tlRadio.to(
              eng,
              {
                y: 0,
                ease: "none",
                duration: EXIT_LEN,
              },
              EXIT_AT,
            );
            tlRadio.to(
              eng,
              { opacity: 1, scale: 1, ease: "power2.out", duration: EXIT_LEN * 0.8 },
              EXIT_AT + EXIT_LEN * 0.2,
            );
          }
        }
      });

      mm.add("(max-width: 1023px)", () => {
        const navOffset = () => Math.round(barOffset());

        // 1. Section 01 on mobile & iPad: CSS sticky runway holds phone + stage pill
        //    centered until zoom-out & Menu -> NowPlaying crossfade finish 100%, then releases.
        const shellRunway = root.querySelector<HTMLElement>(".ipo-xdr-runway");
        const shellDevice = root.querySelector<HTMLElement>(".ipo-xdr-device");
        const shellGlow = root.querySelector<HTMLElement>(".ipo-xdr-glow");
        const screenMenu = root.querySelector<HTMLElement>(".ipo-xdr-layer-menu");
        const screenNp = root.querySelector<HTMLElement>(".ipo-xdr-layer-np");
        const pillSteps = gsap.utils.toArray<HTMLElement>(".ipo-xdr-pill-step");
        const callouts = gsap.utils.toArray<HTMLElement>(".ipo-xdr-callout");

        if (shellRunway && shellDevice) {
          gsap.set(shellDevice, { scale: 1.14, yPercent: 0, transformOrigin: "50% 42%" });
          if (shellGlow) gsap.set(shellGlow, { opacity: 0.2, scale: 0.85 });
          if (screenNp) gsap.set(screenNp, { opacity: 0 });
          if (pillSteps.length === 3) {
            gsap.set(pillSteps[0], { opacity: 1, y: 0 });
            gsap.set(pillSteps[1], { opacity: 0, y: 8 });
            gsap.set(pillSteps[2], { opacity: 0, y: 8 });
          }

          const tlMobileShell = gsap.timeline({
            scrollTrigger: {
              trigger: shellRunway,
              start: () => `top ${navOffset()}px`,
              end: "bottom bottom",
              scrub: 0.45,
              invalidateOnRefresh: true,
            },
          });
          // Complete all transitions by t=0.86, leaving a clean settle hold before unsticking
          tlMobileShell.to(shellDevice, { scale: 1, yPercent: 0, duration: 0.36, ease: "power2.inOut" }, 0);
          if (shellGlow) {
            tlMobileShell.to(shellGlow, { opacity: 0.85, scale: 1.04, duration: 0.36, ease: "power2.out" }, 0);
          }
          if (screenMenu && screenNp) {
            tlMobileShell
              .to(screenMenu, { opacity: 0, duration: 0.28, ease: "power1.inOut" }, 0.48)
              .to(screenNp, { opacity: 1, duration: 0.28, ease: "power1.inOut" }, 0.48);
          }
          if (pillSteps.length === 3) {
            tlMobileShell
              .to(pillSteps[0], { opacity: 0, y: -8, duration: 0.08, ease: "power1.in" }, 0.24)
              .to(pillSteps[1], { opacity: 1, y: 0, duration: 0.08, ease: "power1.out" }, 0.30)
              .to(pillSteps[1], { opacity: 0, y: -8, duration: 0.08, ease: "power1.in" }, 0.50)
              .to(pillSteps[2], { opacity: 1, y: 0, duration: 0.08, ease: "power1.out" }, 0.56);
          }
          // Trailing hold spacer so total timeline duration = 1.0
          tlMobileShell.to({}, { duration: 0.14 }, 0.86);
        }

        for (const callout of callouts) {
          gsap.fromTo(
            callout,
            { opacity: 0, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              ease: "power2.out",
              scrollTrigger: { trigger: callout, start: "top 92%", once: true },
            },
          );
        }

        // 2. Section 02 on mobile & iPad: CSS sticky runway holds 3D phone + 4-stage nav + active detail
        //    pinned in viewport until all 4 classic UI transitions finish, then releases.
        const spinPin = root.querySelector<HTMLElement>(".ipo-spin-pin");
        const spinBarFill = root.querySelector<HTMLElement>(".ipo-spin-progress-fill");
        if (spinPin) {
          let lastIdx = 0;
          const st = ScrollTrigger.create({
            trigger: spinPin,
            start: () => `top ${navOffset()}px`,
            end: "bottom bottom",
            scrub: 0.35,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = Math.min(1, self.progress / 0.9);
              spinProgressRef.current = p;
              if (spinBarFill) {
                spinBarFill.style.transform = `scaleX(${Math.max(0.08, p)})`;
              }
              const nextIdx = Math.min(3, Math.max(0, Math.round(p * 3)));
              if (nextIdx !== lastIdx) {
                lastIdx = nextIdx;
                onStageChange(nextIdx);
              }
            },
          });
          spinTriggerRef.current = st;
        }

        // 3. Section 03 on mobile & iPad: CSS sticky runway holds 3D radio centered while 0°→90°
        //    morph completes and settles before scrolling down to the 3 architecture notes.
        const radioRunway = root.querySelector<HTMLElement>(".ipo-radio-runway");
        const radioNotes = gsap.utils.toArray<HTMLElement>(".ipo-radio-notes li");
        if (radioRunway) {
          ScrollTrigger.create({
            trigger: radioRunway,
            start: () => `top ${navOffset()}px`,
            end: "bottom bottom",
            scrub: 0.25,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              radioProgressRef.current = Math.min(1, self.progress / 0.78);
            },
          });

          for (const el of radioNotes) {
            gsap.fromTo(
              el,
              { opacity: 0, y: 14 },
              {
                opacity: 1,
                y: 0,
                duration: 0.45,
                ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 92%", once: true },
              },
            );
          }
        }

        // 4. Section 04 heading gentle reveal on mobile & iPad
        const engHead = root.querySelector<HTMLElement>("#ipo-features .ipo-apple-head");
        if (engHead) {
          gsap.fromTo(
            engHead,
            { opacity: 0.3, scale: 0.97, transformOrigin: "50% 50%" },
            {
              opacity: 1,
              scale: 1,
              ease: "none",
              scrollTrigger: { trigger: "#ipo-features", start: "top 88%", end: "top 52%", scrub: 0.6 },
            },
          );
        }
      });
    }, root);

    const cleanupIsoBento = setupIsoBentoAnimations(root);

    return () => {
      spinTriggerRef.current = null;
      revealIo.disconnect();
      cleanupIsoBento();
      root.removeEventListener("click", onAnchorClick);
      window.removeEventListener("app-scroll", onAppScroll);
      ctx.revert();
    };
  }, [onStageChange, radioProgressRef, spinProgressRef, spinTriggerRef]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const [heroMode, setHeroMode] = useState<"portrait" | "landscape">("portrait");
  const [stageMode, setStageMode] = useState<"portrait" | "landscape">("portrait");
  const [bpRun, setBpRun] = useState<{ sheet: "portrait" | "landscape"; compact: boolean; key: number } | null>(null);
  const [sweepSeq, setSweepSeq] = useState(0);

  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const deviceStageRef = useRef<HTMLDivElement>(null);
  const drawnPortraitRef = useRef(false);
  const drawnLandscapeRef = useRef(false);
  const handoffTweenRef = useRef<gsap.core.Animation | null>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const deviceStage = deviceStageRef.current;
    if (!stage || !deviceStage) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      drawnPortraitRef.current = true;
      drawnLandscapeRef.current = true;
      gsap.set(stage, { "--hero-scan": 100, "--hero-scan-alpha": 0 });
      gsap.set(deviceStage, { opacity: 1, scale: 1 });
      queueMicrotask(() => {
        setBpRun(null);
        setSweepSeq(1);
      });
      return;
    }

    // Initial load: run the detailed Portrait Blueprint once at 1:1 scale while
    // the 1:1 3D model sits clipped at --hero-scan: 0 behind the top scanline.
    const isCompact = window.matchMedia("(max-width: 767px)").matches;
    drawnPortraitRef.current = true;
    gsap.set(stage, { "--hero-scan": 0, "--hero-scan-alpha": 0 });
    gsap.set(deviceStage, { opacity: 1, scale: 1 });
    queueMicrotask(() => {
      setBpRun({ sheet: "portrait", compact: isCompact, key: 1 });
    });

    return () => {
      handoffTweenRef.current?.kill();
    };
  }, []);

  const revealModelFromBlueprint = () => {
    const stage = stageRef.current;
    const deviceStage = deviceStageRef.current;
    setSweepSeq((s) => s + 1);
    if (!stage || !deviceStage) return;
    handoffTweenRef.current?.kill();
    gsap.set(deviceStage, { opacity: 1, scale: 1 });
    const tl = gsap.timeline({
      onComplete: () => {
        setBpRun(null);
      },
    });
    tl.fromTo(
      stage,
      { "--hero-scan": 0, "--hero-scan-alpha": 0 },
      { "--hero-scan": 100, duration: 1.35, ease: "power2.inOut" },
      0,
    );
    tl.to(stage, { "--hero-scan-alpha": 1, duration: 0.16, ease: "power2.out" }, 0);
    tl.to(stage, { "--hero-scan-alpha": 0, duration: 0.24, ease: "power2.in" }, 1.11);
    handoffTweenRef.current = tl;
  };

  const switchHeroMode = (nextMode: "portrait" | "landscape") => {
    if (nextMode === heroMode) return;
    const stage = stageRef.current;
    const deviceStage = deviceStageRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCompact = window.matchMedia("(max-width: 767px)").matches;

    setHeroMode(nextMode);
    handoffTweenRef.current?.kill();

    if (nextMode === "landscape" && !drawnLandscapeRef.current && !reduceMotion) {
      // First switch to Landscape: shrink & retract the Portrait model until gone,
      // then draw the 1:1 Landscape Blueprint once, then sweep-scan the 1:1 Landscape model in.
      drawnLandscapeRef.current = true;
      setBpRun(null);
      const currentScan = stage ? parseFloat(String(gsap.getProperty(stage, "--hero-scan"))) || 0 : 0;
      if (deviceStage && stage && currentScan > 5) {
        handoffTweenRef.current = gsap.to(deviceStage, {
          opacity: 0,
          scale: 0.6,
          duration: 0.55,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(stage, { "--hero-scan": 0, "--hero-scan-alpha": 0 });
            gsap.set(deviceStage, { opacity: 1, scale: 1 });
            setStageMode("landscape");
            setBpRun({ sheet: "landscape", compact: isCompact, key: 2 });
          },
        });
      } else {
        if (stage) gsap.set(stage, { "--hero-scan": 0, "--hero-scan-alpha": 0 });
        if (deviceStage) gsap.set(deviceStage, { opacity: 1, scale: 1 });
        setStageMode("landscape");
        setBpRun({ sheet: "landscape", compact: isCompact, key: 2 });
      }
      return;
    }

    // Subsequent switches (each Blueprint only draws once): smoothly rotate the 3D model at 1:1 scale.
    setBpRun(null);
    setStageMode(nextMode);
    if (stage) {
      gsap.set(stage, { "--hero-scan": 100, "--hero-scan-alpha": 0 });
    }
    if (deviceStage) {
      handoffTweenRef.current = gsap.to(deviceStage, {
        opacity: 1,
        scale: 1,
        duration: 0.45,
        ease: "power2.out",
      });
    }
  };

  const onHeroPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    el.style.setProperty("--hx", `${x.toFixed(1)}%`);
    el.style.setProperty("--hy", `${y.toFixed(1)}%`);
  };

  return (
    <section
      ref={heroRef}
      className="ipo-hero"
      aria-labelledby="ipo-title"
      onPointerMove={onHeroPointerMove}
    >
      <HeroMagneticDots />
      <div className="ipo-hero-copy">
        <h1 id="ipo-title" className="ipo-hero-title">
          iPod <em>Classic</em>
        </h1>
        <p className="ipo-hero-sub type-lead">经典的转盘和收音机，装进你的安卓手机。</p>
      </div>

      <div ref={stageRef} className="ipo-hero-stage">
        <div className="ipo-hero-glow" aria-hidden />
        <div className="ipo-hero-bp-stage" aria-hidden="true">
          {bpRun ? (
            <HeroBlueprint
              key={bpRun.key}
              sheet={bpRun.sheet}
              compact={bpRun.compact}
              onRevealModel={revealModelFromBlueprint}
              onDone={() => setBpRun((cur) => (cur?.key === bpRun.key ? null : cur))}
            />
          ) : null}
        </div>
        <div className="ipo-hero-device-layer">
          <div ref={deviceStageRef} className="ipo-hero-device-stage">
            <Pixel3DHeroStage
              mode={stageMode}
              sweepSeq={sweepSeq}
              className="ipo-hero-device"
            />
          </div>
          <div className="ipo-hero-scanline" aria-hidden="true" />
        </div>
      </div>

      <div className="ipo-hero-controls">
        <div className="ipo-hero-switch corner-round" role="group" aria-label="切换首屏设备形态">
          <button
            type="button"
            className="ipo-hero-switch-btn corner-round"
            aria-pressed={heroMode === "portrait"}
            onClick={() => switchHeroMode("portrait")}
          >
            0° 竖屏转盘
          </button>
          <button
            type="button"
            className="ipo-hero-switch-btn corner-round"
            aria-pressed={heroMode === "landscape"}
            onClick={() => switchHeroMode("landscape")}
          >
            90° 横屏收音机
          </button>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- overview */

const TOC_ITEMS: NavItem[] = [
  { id: "ipo-shell", index: "01", title: "转盘与屏幕", sub: "点按转盘与液晶屏" },
  { id: "ipo-portrait", index: "02", title: "竖屏界面", sub: "四大经典页面" },
  { id: "ipo-landscape", index: "03", title: "横屏收音机", sub: "横屏台式收音机" },
  { id: "ipo-features", index: "04", title: "核心功能", sub: "播放、传歌与小游戏" },
  { id: "ipo-summary", index: "05", title: "项目总结", sub: "功能回顾" },
];

function Overview({ work }: { work: IpodProject }) {
  return (
    <Slide id="ipo-overview" className="moo-slide-overview">
      <h2 id="ipo-overview-title" className="sr-only">
        目录
      </h2>
      <div className="moo-overview">
        <MoomooNav items={TOC_ITEMS} />
        <div className="moo-overview-side" data-reveal style={d(2)}>
          <p className="type-lead">{work.summary}</p>
          <dl className="moo-meta">
            {(
              [
                ["年份", work.year],
                ["性质", work.client],
                ["角色", work.role],
                ["分类", work.categoryLabel],
              ] as Array<[string, ReactNode]>
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="meta moo-dim">{label}</dt>
                <dd className="type-copy">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Slide>
  );
}

/* ----------------------------------------------------------------- shell */

const CALLOUTS: Array<{ side: "left" | "right"; tag: string; label: string; note: string }> = [
  { side: "left", tag: "350dp Phosphor LCD", label: "复古液晶屏质感", note: "还原细微的像素网格与玻璃表面反光，观感贴近真实老屏幕" },
  { side: "left", tag: "MENU · Quadrant", label: "顶部返回与待播", note: "短按顶部返回上一级菜单，长按直接打开待播歌曲列表" },
  { side: "left", tag: "⏮ / ⏭ · ▶ / ⏸", label: "四向按键控制", note: "按左右切歌、按底部播放或暂停，按键位置与原版 iPod 完全一致" },
  { side: "right", tag: "10° Angular Step", label: "转盘画圈滚动", note: "手指沿转盘每划过 10° 就滚动一格，转得越快，列表滚得越快" },
  { side: "right", tag: "Center · Scrub", label: "中心确认与快进", note: "短按中心键进入选中项；听歌时长按可每次快进或快退 5 秒" },
  { side: "right", tag: "Piezo · Haptics", label: "滴答声与震动", note: "每滚动一格都会发出清脆的滴答声并伴随轻微震动，还原实体转盘手感" },
];

const SHELL_PILL_STEPS = [
  "01 · 屏幕特写：专辑封面墙",
  "02 · 完整机身与 Click Wheel 转盘",
  "03 · 正在播放与画圈调进度",
];

function ShellSection() {
  return (
    <section id="ipo-shell" tabIndex={-1} className="ipo-xdr-section" aria-labelledby="ipo-shell-title">
      <AppleHead
        id="ipo-shell-title"
        kicker="01 · Click Wheel & Phosphor LCD"
        title="经典转盘，装进手机"
        lead={
          <>
            <strong>银色金属面板、复古液晶屏与标志性的 Click Wheel 点按转盘。</strong>
            向下滚动页面，镜头会从屏幕特写拉远到整台手机，并从专辑封面墙切换到正在播放页。
          </>
        }
      />

      <div className="ipo-xdr-pin">
        <CoverFlowIntro />
        <div className="ipo-xdr-glow" aria-hidden />
        <div className="ipo-xdr-stage">
          <div className="ipo-xdr-col is-left">
            {CALLOUTS.filter((c) => c.side === "left").map((c) => (
              <div key={c.label} className="ipo-xdr-callout" data-side="left">
                <h3 className="type-card">{c.label}</h3>
                <p className="type-copy text-mute">{c.note}</p>
              </div>
            ))}
          </div>

          <div className="ipo-xdr-runway">
            <div className="ipo-xdr-sticky">
              <div className="ipo-xdr-device">
                <div className="ipo-xdr-layer ipo-xdr-layer-menu">
                  <Pixel3DStill screen="albums" />
                </div>
                <div className="ipo-xdr-layer ipo-xdr-layer-np">
                  <Pixel3DStill screen="nowPlaying" />
                </div>
              </div>

              <div className="ipo-xdr-pill corner-round" aria-hidden>
                <span className="ipo-xdr-pill-dot corner-round" />
                <span className="ipo-xdr-pill-track">
                  {SHELL_PILL_STEPS.map((label) => (
                    <span key={label} className="ipo-xdr-pill-step meta">
                      {label}
                    </span>
                  ))}
                </span>
              </div>
            </div>
          </div>

          <div className="ipo-xdr-col is-right">
            {CALLOUTS.filter((c) => c.side === "right").map((c) => (
              <div key={c.label} className="ipo-xdr-callout" data-side="right">
                <h3 className="type-card">{c.label}</h3>
                <p className="type-copy text-mute">{c.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- portraits */

const PORTRAIT_SHOWCASE: Array<{
  id: string;
  index: string;
  tag: string;
  skinName: string;
  title: string;
  desc: string;
  pills: string[];
}> = [
  {
    id: "menu",
    index: "01",
    tag: "01 / Split Menu",
    skinName: "Classic Silver · 阳极氧化银",
    title: "左右分屏主菜单",
    desc: "左边是 11 项功能菜单和蓝色高亮条，右边展示当前播放的专辑封面与倒影，还原第 6 代 iPod Classic 的经典布局。",
    pills: ["11 项菜单", "封面倒影"],
  },
  {
    id: "np",
    index: "02",
    tag: "02 / Now Playing",
    skinName: "Classic Silver · 阳极氧化银",
    title: "正在播放与歌词",
    desc: "左侧专辑封面微微侧倾，右侧歌词随音乐进度自动滚动并高亮当前句；长按转盘中心键即可快进或快退 5 秒。",
    pills: ["14° 侧倾封面", "歌词同步高亮"],
  },
  {
    id: "cf",
    index: "03",
    tag: "03 / Cover Flow",
    skinName: "Classic Silver · 阳极氧化银",
    title: "立体专辑封面墙",
    desc: "Cover Flow 专辑封面像黑胶唱片一样立体排开，底部带有镜面投影。顺着转盘画圈滑动，就能快速翻找想听的专辑。",
    pills: ["±56° 立体翻转", "转盘快速翻找"],
  },
  {
    id: "photos",
    index: "04",
    tag: "04 / Staggered Photos",
    skinName: "Classic Silver · 阳极氧化银",
    title: "四列照片墙",
    desc: "自动读取手机相册，把不同比例的照片紧凑排成四列；用转盘移到某张照片时，会自动放大并加上白框。",
    pills: ["四列紧凑排版", "选中放大预览"],
  },
];

function PortraitSection({
  spinProgressRef,
  activeStage,
  onSelectStage,
}: {
  spinProgressRef: MutableRefObject<number>;
  activeStage: number;
  onSelectStage: (index: number) => void;
}) {
  const [rearPeek, setRearPeek] = useState(false);
  const active = PORTRAIT_SHOWCASE[activeStage] ?? PORTRAIT_SHOWCASE[0];

  return (
    <section id="ipo-portrait" tabIndex={-1} className="ipo-spin-section" aria-labelledby="ipo-portrait-title">
      <AppleHead
        id="ipo-portrait-title"
        kicker="02 · 3D Google Pixel 9 Pro"
        title="四大经典界面，随滚动切换"
        lead={
          <>
            <strong>主菜单、正在播放、专辑封面墙与照片墙，四个常用页面全部按原版重做。</strong>
            向下滚动即可依次查看，也可以直接拖动手机模型 360° 旋转，或翻到背面看看机身细节。
          </>
        }
      />

      <div className="ipo-spin-pin">
        <div className="ipo-spin-glow" aria-hidden />
        <div className="ipo-spin-grid">
          <nav className="ipo-spin-nav" aria-label="四大经典界面切换">
            {PORTRAIT_SHOWCASE.map((item, idx) => {
              const skin = PIXEL_STAGE_SKINS[idx];
              const isCurrent = idx === activeStage;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="ipo-spin-nav-item"
                  data-active={isCurrent || undefined}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => onSelectStage(idx)}
                >
                  <span
                    className="ipo-spin-swatch corner-round"
                    style={{
                      background: `linear-gradient(135deg, ${skin.railColor}, ${skin.visorColor})`,
                    }}
                    aria-hidden
                  />
                  <span className="ipo-spin-nav-copy">
                    <span className="meta text-mute">{item.index}</span>
                    <span className="ipo-spin-nav-title type-copy">{item.title}</span>
                  </span>
                </button>
              );
            })}
            <div className="ipo-spin-progress corner-round" aria-hidden>
              <span className="ipo-spin-progress-fill corner-round" />
            </div>
          </nav>

          <div className="ipo-spin-center">
            <Pixel3DStage
              progressRef={spinProgressRef}
              activeIndex={activeStage}
              rearPeek={rearPeek}
            />
            <div className="ipo-spin-controls">
              <span className="meta text-mute">拖动机身可 360° 旋转 · 滚动或点按切换页面</span>
              <button
                type="button"
                className="ipo-spin-flip corner-round"
                onClick={() => setRearPeek((v) => !v)}
              >
                {rearPeek ? "回到手机正面" : "翻看手机背面"}
              </button>
            </div>
          </div>

          <div key={active.id} className="ipo-spin-detail">
            <h3 className="type-section">{active.title}</h3>
            <p className="type-body text-mute mt-3">{active.desc}</p>
            <div className="ipo-hcard-pills">
              {active.pills.map((pill) => (
                <span key={pill} className="ipo-hcard-pill meta corner-round">
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- landscape */

function LandscapeSection({ radioProgressRef }: { radioProgressRef: MutableRefObject<number> }) {
  return (
    <section id="ipo-landscape" tabIndex={-1} className="ipo-radio-section" aria-labelledby="ipo-landscape-title">
      <AppleHead
        id="ipo-landscape-title"
        kicker="03 · Landscape Radio Deck"
        title="手机横过来，变身台式收音机"
        lead={
          <>
            <strong>把手机横放，界面就会从经典转盘切换成一台浅灰色复古收音机。</strong>
            可以直接在屏幕上拖动音频波形跳到任意位置，也可以点击右侧按键切歌、暂停，或拖动边框旋转机身。
          </>
        }
      />

      <div className="ipo-radio-pin">
        <div className="ipo-radio-glow" aria-hidden />
        <div className="ipo-radio-stage">
          <div className="ipo-radio-demo-bar">
            <span className="type-copy text-mute">直接拖动屏幕上的波形调进度、点击右侧圆盘按键切歌，或拖动边框旋转机身</span>
          </div>
          <div className="ipo-radio-runway">
            <div className="ipo-radio-sticky">
              <div className="ipo-radio-phone-wrap">
                <Pixel3DRadioStage progressRef={radioProgressRef} />
              </div>
            </div>
          </div>
          <ul className="ipo-radio-notes">
            <li>
              <h3 className="type-card">波形进度条，一拖即达</h3>
              <p className="type-copy text-mute">上方长条屏幕把整首歌画成 280 段波形，深色代表已播放。手指左右拖动就能跳到想听的位置。</p>
            </li>
            <li>
              <h3 className="type-card">双小屏显示封面与状态</h3>
              <p className="type-copy text-mute">左下小窗展示当前专辑封面，中间液晶屏实时显示播放状态、播放时间、无损格式和左右声道音量条。</p>
            </li>
            <li>
              <h3 className="type-card">立体圆盘按键</h3>
              <p className="type-copy text-mute">右侧还原了实体收音机的凸起按键手感：按上下快进或快退 10 秒，按左右切歌，也可以随时暂停或停止归零。</p>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- features */

const BENTO_FEATURES: Array<{
  index: string;
  kicker: string;
  metric: string;
  title: string;
  text: string;
  span: string;
  svg: BentoSvgSpec;
}> = [
  {
    index: "01",
    kicker: "Audio Decoder",
    metric: "FLAC · ALAC",
    title: "常见与无损格式都能播",
    text: "直接导入手机里的 MP3、AAC、FLAC、OGG、WAV 音乐；遇到苹果 ALAC 无损格式也能通过内置解码器直接播放。",
    span: "is-span-7",
    svg: buildIsoDecoderSpec(),
  },
  {
    index: "02",
    kicker: "Wheel Gestures",
    metric: "10° atan2",
    title: "顺手跟指的转盘手感",
    text: "实时计算手指绕圆心转动的角度，每转过 10° 就滚动一格菜单，同时发出滴答声和轻微震动。",
    span: "is-span-5 is-tall",
    svg: buildIsoWheelSpec(),
  },
  {
    index: "03",
    kicker: "Background Engine",
    metric: "Media3",
    title: "后台播放与耳机控制",
    text: "基于 Android 官方 Media3 播放引擎，锁屏或切到后台都能继续听歌，支持系统锁屏卡片、有线线控和蓝牙耳机切歌。",
    span: "is-span-4",
    svg: buildIsoMedia3Spec(),
  },
  {
    index: "04",
    kicker: "Local Transfer",
    metric: "Wi-Fi :8080",
    title: "Wi-Fi 与家庭网盘无线传歌",
    text: "不用插数据线，同一 Wi-Fi 下用电脑浏览器就能把歌传到手机，也可以直接连接家里的 NAS 网盘读取音乐。",
    span: "is-span-3",
    svg: buildIsoNasSpec(),
  },
  {
    index: "05",
    kicker: "Offline Arcade",
    metric: "60 fps",
    title: "内置三款转盘小游戏",
    text: "内置打砖块、俄罗斯方块和 Flappy Bird 三款经典小游戏，全部用转盘控制方向，不联网也能随时玩。",
    span: "is-span-6",
    svg: buildIsoArcadeSpec(),
  },
  {
    index: "06",
    kicker: "Zero Backend",
    metric: "HMAC-SHA256",
    title: "离线激活与应用内更新",
    text: "支持在应用内直接检查并安装新版本；激活验证在手机本地完成，不需要注册账号，也不依赖服务器。",
    span: "is-span-6",
    svg: buildIsoHmacSpec(),
  },
];

function FeaturesSection() {
  return (
    <section id="ipo-features" tabIndex={-1} className="ipo-eng-section" aria-labelledby="ipo-features-title">
      <AppleHead
        id="ipo-features-title"
        kicker="04 · Architecture & Engineering"
        title="好看之外，更好用"
        lead={
          <>
            <strong>不需要注册账号，也不依赖任何云端服务器。</strong>
            从无损音乐播放、锁屏控制、无线传歌到内置转盘小游戏，所有功能都在手机本地安静、稳定地运行。
          </>
        }
      />
      <div className="ipo-eng-grid">
        {BENTO_FEATURES.map((item) => (
          <article key={item.index} className={["ipo-eng-card", item.span].join(" ")}>
            <p className="ipo-eng-metric type-section">{item.metric}</p>
            <h3 className="ipo-eng-title type-copy">{item.title}</h3>
            <p className="ipo-eng-desc type-copy text-mute">{item.text}</p>
            <BentoArt spec={item.svg} />
          </article>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- proof */

const PROOF_STATS: Array<{ value: string; unit?: string; caption: string }> = [
  { value: "123", caption: "持续更新版本" },
  { value: "350", unit: "dp", caption: "复古液晶屏尺寸" },
  { value: "10°", caption: "转盘每格转动角度" },
  { value: "±56°", caption: "专辑封面倾斜角度" },
  { value: "280", unit: "段", caption: "收音机实时音频波形" },
  { value: "0", caption: "云端与账号依赖" },
];

function ProofSection() {
  return (
    <section id="ipo-proof" className="ipo-proof" aria-labelledby="ipo-proof-title">
      <h2 id="ipo-proof-title" className="ipo-proof-title type-page" data-reveal>
        <span>细节打磨，</span>
        <span>用数字说话。</span>
      </h2>
      <dl className="ipo-stats">
        {PROOF_STATS.map((stat, idx) => (
          <div key={stat.caption} data-reveal style={d(idx % 3)}>
            <dt className="type-body">{stat.caption}</dt>
            <dd className="ipo-stat-num">
              {stat.value}
              {stat.unit ? <span className="ipo-stat-unit">{stat.unit}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------------- end */

const SUMMARY_GROUPS: Array<[string, string[]]> = [
  [
    "外观与手感",
    [
      "还原银色金属面板与复古液晶屏质感，像素网格和玻璃反光都按真实比例绘制",
      "手指顺着 Click Wheel 转盘每划过 10° 滚动一格，配合清脆的滴答声与震动反馈，在触摸屏上找回实体转盘手感",
    ],
  ],
  [
    "竖屏与横屏两种形态",
    [
      "竖屏完整重现左右分屏主菜单、滚动歌词播放、Cover Flow 专辑封面墙与四列照片墙",
      "横屏自动切换成浅灰色台式收音机，支持拖动 280 段音频波形跳进度、查看左右声道音量条与点击圆盘按键切歌",
    ],
  ],
  [
    "纯本地音乐体验",
    [
      "基于 Media3 与 FFmpeg 支持多种无损音乐格式，锁屏后台播放、有线耳机线控与蓝牙耳机均可直接控制",
      "支持 Wi-Fi 浏览器传歌与连接家庭 NAS 网盘，内置三款转盘小游戏，无需注册登录即可离线使用",
    ],
  ],
];

const SUMMARY_STILL_POSE = { yaw: -0.08, pitch: 0.02, roll: 0 };

function SummarySection() {
  return (
    <Slide id="ipo-summary">
      <h2 id="ipo-summary-title" className="sr-only">
        项目总结
      </h2>
      <div className="moo-summary">
        <div className="moo-summary-scene ipo-summary-scene" data-reveal aria-hidden>
          <div className="moo-summary-light" />
          <div className="moo-summary-phone">
            <Pixel3DStill screen="nowPlaying" pose={SUMMARY_STILL_POSE} />
          </div>
        </div>
        <div className="moo-summary-copy">
          {SUMMARY_GROUPS.map(([title, items]) => (
            <div key={title}>
              <h3 className="type-card" data-reveal>
                {title}
              </h3>
              <ul className="moo-bullets is-dots">
                {items.map((item, idx) => (
                  <li key={item} data-reveal style={d(idx)}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </Slide>
  );
}

function ThanksSection() {
  return (
    <Slide id="ipo-thanks" className="moo-slide-thanks ipo-slide-end">
      <div className="moo-thanks">
        <div className="moo-thanks-copy">
          <IpodLockup className="moo-thanks-lockup" />
          <h2 id="ipo-thanks-title" className="ipo-hero-title" data-reveal>
            谢谢观看
          </h2>
          <p className="moo-cover-sub moo-dim" data-reveal style={d(1)}>
            感谢浏览本项目
          </p>
        </div>
        <div className="moo-thanks-card" data-reveal style={d(2)}>
          <span className="moo-thanks-mark" aria-hidden>
            <IpodWheelMark />
          </span>
          <p className="type-section">StillPilot</p>
          <dl>
            <div>
              <dt className="meta moo-dim">邮箱</dt>
              <dd className="type-copy">
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </dd>
            </div>
            <div>
              <dt className="meta moo-dim">角色</dt>
              <dd className="type-copy">设计 · Android 开发</dd>
            </div>
          </dl>
        </div>
      </div>
    </Slide>
  );
}

/* ------------------------------------------------------------------- case */

export function IpodCase({ work }: { work: IpodProject }) {
  const spinProgressRef = useRef(0);
  const spinTriggerRef = useRef<ScrollTrigger | null>(null);
  const radioProgressRef = useRef(0);
  const [activeStage, setActiveStage] = useState(0);

  const handleSelectStage = (index: number) => {
    const st = spinTriggerRef.current;
    const targetProgress = index / (PORTRAIT_SHOWCASE.length - 1);
    if (st) {
      const scrollFraction = window.innerWidth >= 1024 ? targetProgress : targetProgress * 0.9;
      const targetY = st.start + (st.end - st.start) * scrollFraction;
      if (window.__appScroll?.scrollTo) {
        window.__appScroll.scrollTo(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    } else {
      gsap.to(spinProgressRef, {
        current: targetProgress,
        duration: 0.6,
        ease: "power2.out",
        onUpdate: () => {
          const fill = document.querySelector<HTMLElement>(".ipo-spin-progress-fill");
          if (fill) {
            fill.style.transform = `scaleX(${Math.max(0.08, spinProgressRef.current)})`;
          }
        },
      });
      setActiveStage(index);
    }
  };

  return (
    <IpodRoot
      className="ipo"
      spinProgressRef={spinProgressRef}
      spinTriggerRef={spinTriggerRef}
      radioProgressRef={radioProgressRef}
      onStageChange={setActiveStage}
    >
      <Hero />
      <Overview work={work} />
      <ShellSection />
      <PortraitSection
        spinProgressRef={spinProgressRef}
        activeStage={activeStage}
        onSelectStage={handleSelectStage}
      />
      <LandscapeSection radioProgressRef={radioProgressRef} />
      <FeaturesSection />
      <ProofSection />
      <SummarySection />
      <ThanksSection />
    </IpodRoot>
  );
}
