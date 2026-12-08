"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";

import type { default as Lenis } from "lenis";

import { COARSE_QUERY, PHONE_QUERY } from "@/lib/breakpoints";

export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // Runs after the new route committed and Next (or the home restore) set the
  // scroll position. Without it a wheel glide still in flight drags the new
  // page back toward the old page's offset.
  useLayoutEffect(() => {
    window.__appScroll?.settle?.();
  }, [pathname]);

  useEffect(() => {
    // Read by heavy pages to tell a client-side arrival from first hydration.
    document.documentElement.dataset.hydrated = "1";
    const mobile = window.matchMedia(`${PHONE_QUERY}, ${COARSE_QUERY}`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cleanup: (() => void) | undefined;
    let generation = 0;

    const publish = (scroll: number) => {
      window.__appScrollY = scroll;
      window.dispatchEvent(new CustomEvent("app-scroll", { detail: scroll }));
    };

    const setup = () => {
      const current = ++generation;
      cleanup?.();
      let lenis: Lenis | undefined;
      let locked = window.__appScrollLocked === true;
      const onScroll = () => publish(window.scrollY);
      const preventScroll = (event: Event) => {
        if (locked && event.cancelable) event.preventDefault();
      };
      const preventKeyScroll = (event: KeyboardEvent) => {
        if ([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) {
          const target = event.target;
          if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
          preventScroll(event);
        }
      };
      const controller = {
        stop: () => { locked = true; lenis?.stop(); },
        start: () => { locked = false; lenis?.start(); },
        scrollTo: (top: number) => {
          if (locked) return;
          if (lenis) lenis.scrollTo(top, { duration: 0.88 });
          else window.scrollTo({ top, behavior: reduce.matches ? "instant" : "smooth" });
        },
        settle: () => {
          if (!lenis) return;
          // stop() resets the glide to the native position; resize() swaps in
          // the new page's scroll limit, which would otherwise clamp later.
          if (!locked) {
            lenis.stop();
            lenis.start();
          }
          lenis.resize();
        },
      };
      window.__appScroll = controller;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("wheel", preventScroll, { passive: false });
      window.addEventListener("touchmove", preventScroll, { passive: false });
      window.addEventListener("keydown", preventKeyScroll);
      onScroll();

      // Native touch scrolling needs neither a Lenis instance nor its extra rAF.
      if (!mobile.matches && !reduce.matches) {
        void import("lenis").then(({ default: LenisImpl }) => {
          if (generation !== current) return;
          window.removeEventListener("scroll", onScroll);
          lenis = new LenisImpl({
            autoRaf: true,
            lerp: 0.085,
            smoothWheel: true,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.1,
          });
          lenis.on("scroll", ({ scroll }: { scroll: number }) => publish(scroll));
          if (locked) lenis.stop();
          publish(lenis.scroll);
        }).catch(() => { /* Keep the native scroll API if the chunk fails. */ });
      }

      cleanup = () => {
        lenis?.destroy();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("wheel", preventScroll);
        window.removeEventListener("touchmove", preventScroll);
        window.removeEventListener("keydown", preventKeyScroll);
        if (window.__appScroll === controller) delete window.__appScroll;
      };
    };

    setup();
    mobile.addEventListener("change", setup);
    reduce.addEventListener("change", setup);
    return () => {
      generation += 1;
      cleanup?.();
      mobile.removeEventListener("change", setup);
      reduce.removeEventListener("change", setup);
      delete window.__appScrollY;
    };
  }, []);

  return children;
}
