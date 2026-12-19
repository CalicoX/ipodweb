"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { COARSE_QUERY, PHONE_QUERY } from "@/lib/breakpoints";

export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useLayoutEffect(() => {
    document.documentElement.lang = pathname === "/en" ? "en" : "zh-CN";
    window.__appScroll?.settle?.();
  }, [pathname]);

  useEffect(() => {
    document.documentElement.dataset.hydrated = "1";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia(`${PHONE_QUERY}, ${COARSE_QUERY}`);
    let lenis: Lenis | undefined;
    let locked = window.__appScrollLocked === true;

    function publish(scroll: number) {
      if (scroll === window.__appScrollY) return;
      window.__appScrollY = scroll;
      window.dispatchEvent(new CustomEvent("app-scroll", { detail: scroll }));
    }
    const onNative = () => publish(window.scrollY);

    function setup() {
      lenis?.destroy();
      lenis = undefined;
      window.removeEventListener("scroll", onNative);
      // Let the browser own the entire touch gesture, including momentum.
      // The animation subscribers only need the actual scroll position.
      if (mobile.matches || reduce.matches) {
        window.addEventListener("scroll", onNative, { passive: true });
      } else {
        // This Lenis version sleeps between gestures when autoRaf is enabled.
        // Its scroll callback drives both ScrollTrigger and the opening scene.
        lenis = new Lenis({
          autoRaf: true,
          smoothWheel: true,
          lerp: 0.085,
          wheelMultiplier: 0.95,
          syncTouch: false,
          // Hybrid laptops can switch from wheel to touch mid-glide.
          virtualScroll: ({ event, deltaX, deltaY }) =>
            "touches" in event || Math.abs(deltaX) <= Math.abs(deltaY),
        });
        lenis.on("scroll", ({ scroll }) => publish(scroll));
        if (locked) lenis.stop();
      }
      onNative();
    }

    window.__appScroll = {
      stop() {
        locked = true;
        lenis?.stop();
      },
      start() {
        locked = false;
        lenis?.start();
      },
      scrollTo(top) {
        if (locked) return;
        if (lenis) lenis.scrollTo(top, { duration: 0.88 });
        else window.scrollTo({ top, behavior: reduce.matches ? "instant" : "smooth" });
      },
      settle() {
        if (!lenis) return;
        if (!locked) {
          lenis.stop();
          lenis.start();
        }
        lenis.resize();
      },
    };

    setup();
    mobile.addEventListener("change", setup);
    reduce.addEventListener("change", setup);
    return () => {
      lenis?.destroy();
      mobile.removeEventListener("change", setup);
      reduce.removeEventListener("change", setup);
      window.removeEventListener("scroll", onNative);
      delete window.__appScroll;
      delete window.__appScrollY;
    };
  }, []);

  return children;
}
