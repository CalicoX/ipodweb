type AppScrollController = {
  stop: () => void;
  start: () => void;
  scrollTo?: (top: number) => void;
  /** Drop any in-flight smooth scroll and adopt the current native position. */
  settle?: () => void;
};

declare global {
  interface Window {
    __appScrollY?: number;
    __appScrollLocked?: boolean;
    __appScroll?: AppScrollController;
  }
}

export function readAppScrollY() {
  if (typeof window === "undefined") return 0;
  if (typeof window.__appScrollY === "number") return window.__appScrollY;
  return window.scrollY || document.documentElement.scrollTop || 0;
}

export function lockAppScroll() {
  if (typeof window === "undefined") return;
  window.__appScrollLocked = true;
  window.__appScroll?.stop();
}

export function unlockAppScroll() {
  if (typeof window === "undefined") return;
  window.__appScrollLocked = false;
  window.__appScroll?.start();
}

export function scrollAppTo(top: number) {
  if (typeof window === "undefined") return;
  if (window.__appScroll?.scrollTo) {
    window.__appScroll.scrollTo(top);
    return;
  }
  window.scrollTo({ top, behavior: "smooth" });
}
