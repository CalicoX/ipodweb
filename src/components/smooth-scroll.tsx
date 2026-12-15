"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";

export function SmoothScroll({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useLayoutEffect(() => {
    window.__appScroll?.settle?.();
  }, [pathname]);

  useEffect(() => {
    document.documentElement.dataset.hydrated = "1";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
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
      if (reduce.matches) {
        window.addEventListener("scroll", onNative, { passive: true });
      } else {
        // This Lenis version sleeps between gestures when autoRaf is enabled.
        // Its scroll callback drives both ScrollTrigger and the opening scene.
        lenis = new Lenis({
          autoRaf: true,
          smoothWheel: true,
          lerp: 0.085,
          wheelMultiplier: 0.95,
          syncTouch: true,
          syncTouchLerp: 0.085,
          touchMultiplier: 1,
          virtualScroll: ({ event, deltaX, deltaY }) => {
            if ("touches" in event && event.touches.length > 1) return false;
            // Keep horizontal swipes available for the dock and device controls.
            return Math.abs(deltaX) <= Math.abs(deltaY);
          },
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
        else window.scrollTo({ top, behavior: "instant" });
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
    reduce.addEventListener("change", setup);
    return () => {
      lenis?.destroy();
      reduce.removeEventListener("change", setup);
      window.removeEventListener("scroll", onNative);
      delete window.__appScroll;
      delete window.__appScrollY;
    };
  }, []);

  return children;
}
