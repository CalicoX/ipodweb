"use client";

import { useEnglish } from "@/components/pocketpod/language";
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";

export type NavItem = { id: string; index: string; title: string; sub: string };

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const MOVE_MS = 560;
/* Scrolling back up, the bar stays docked until the list is this far below the bar. */
const UNDOCK_SLACK = 24;

/**
 * The case contents. Below the overview it is a vertical list; once the list
 * scrolls past the top edge the very same links dock into a horizontal
 * bar that follows the page and marks the current chapter.
 *
 * The docking is a FLIP: each index and title is measured in the list, the
 * bar layout is applied, and the elements animate from where they were to
 * where they are now. Dock state, selection and pill position are written
 * straight to the DOM from one rAF-throttled scroll pass, so scrolling never
 * re-renders React.
 */
export function MoomooNav({ items }: { items: readonly NavItem[] }) {
  const en = useEnglish();
  const slotRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const clickRef = useRef<(event: MouseEvent<HTMLElement>) => void>(() => {});

  useEffect(() => {
    const slot = slotRef.current;
    const nav = navRef.current;
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!slot || !nav || !track || !pill) return;

    const links = [...track.querySelectorAll<HTMLAnchorElement>("a")];
    const parts = links.flatMap((a) => [
      a.querySelector<HTMLElement>(".moo-toc-index"),
      a.querySelector<HTMLElement>(".moo-toc-title"),
    ]).filter((el): el is HTMLElement => el !== null);
    const subs = links.map((a) => a.querySelector<HTMLElement>(".moo-toc-sub")).filter((el): el is HTMLElement => el !== null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    let docked = false;
    let active = -1;
    let lock = -1;
    let started = false;
    let frame = 0;
    let idleTimer = 0;
    let lockTimer = 0;
    let movingTimer = 0;
    let running: Animation[] = [];

    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    /** Height of the docked bar, which sits on the viewport's top edge. */
    const barBottom = () => (parseFloat(getComputedStyle(nav).getPropertyValue("--moo-bar-h")) || 2.75) * rem();

    /** Glyph origin of each moving part, with any running transform included. */
    const snapshot = () =>
      parts.map((el) => {
        const rect = el.getBoundingClientRect();
        const scale = el.offsetHeight ? rect.height / el.offsetHeight : 1;
        return { left: rect.left, mid: rect.top + rect.height / 2, size: parseFloat(getComputedStyle(el).fontSize) * scale };
      });

    const jump = (el: HTMLElement, set: () => void, flag: string) => {
      el.setAttribute(flag, "");
      set();
      void el.offsetWidth;
      el.removeAttribute(flag);
    };

    /** Layout position inside the track, ignoring transforms (items may still be revealing). */
    const slotOf = (link: HTMLElement) => {
      let left = 0;
      let top = 0;
      let node: HTMLElement | null = link;
      while (node && node !== track) {
        left += node.offsetLeft;
        top += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return { left, top, width: link.offsetWidth, height: link.offsetHeight };
    };

    const placePill = (animate: boolean) => {
      const link = links[active];
      if (!docked || !link) return;
      const set = () => {
        const box = slotOf(link);
        pill.style.setProperty("--x", `${box.left}px`);
        pill.style.setProperty("--y", `${box.top}px`);
        pill.style.setProperty("--w", `${box.width}px`);
        pill.style.setProperty("--h", `${box.height}px`);
      };
      if (animate) set();
      else jump(pill, set, "data-snap");
    };

    const follow = (smooth: boolean) => {
      const link = links[active];
      if (!docked || !link || track.scrollWidth <= track.clientWidth + 1) return;
      const box = slotOf(link);
      const left = box.left - (track.clientWidth - box.width) / 2;
      track.scrollTo({ left, behavior: smooth && !reduce.matches ? "smooth" : "instant" });
    };

    const select = (next: number) => {
      if (next === active) return;
      const before = active;
      active = next;
      links.forEach((link, i) => {
        if (i === next) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      nav.toggleAttribute("data-active", next >= 0);
      // First selection appears in place instead of sliding in from the corner.
      placePill(before >= 0);
      follow(true);
    };

    const dock = (next: boolean, animate: boolean) => {
      if (next === docked) return;
      const flip = animate && !reduce.matches;
      const first = flip ? snapshot() : [];

      window.clearTimeout(movingTimer);
      for (const animation of running) animation.cancel();
      running = [];

      // The slot keeps the list's footprint while the nav leaves the flow.
      if (next) slot.style.height = `${slot.offsetHeight}px`;
      else slot.style.height = "";

      docked = next;
      nav.setAttribute("data-docked", String(next));
      if (flip && next) nav.setAttribute("data-moving", "");
      nav.setAttribute("data-snap", "");
      const last = flip ? snapshot() : [];
      void nav.offsetWidth;
      nav.removeAttribute("data-snap");

      placePill(false);
      follow(false);
      if (!flip) {
        nav.removeAttribute("data-moving");
        return;
      }

      parts.forEach((el, i) => {
        const from = first[i];
        const to = last[i];
        if (!from || !to || !to.size) return;
        const scale = from.size / to.size;
        const dx = from.left - to.left;
        const dy = from.mid - to.mid;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(scale - 1) < 0.01) return;
        running.push(
          el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: "none" }], {
            duration: MOVE_MS,
            easing: EASE,
          }),
        );
      });
      for (const sub of subs) {
        running.push(
          sub.animate(next ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], {
            duration: next ? 180 : 320,
            delay: next ? 0 : 140,
            easing: "ease-out",
            fill: next ? "forwards" : "backwards",
          }),
        );
      }
      if (next) movingTimer = window.setTimeout(() => nav.removeAttribute("data-moving"), 260);
    };

    let edge = barBottom();
    const update = () => {
      frame = 0;
      const top = slot.getBoundingClientRect().top;
      dock(docked ? top < edge + UNDOCK_SLACK : top < edge, started);

      let next = -1;
      if (!docked && top > window.innerHeight && active < 0 && lock < 0) {
        started = true;
        return;
      }
      const line = edge + window.innerHeight * 0.3;
      for (let i = 0; i < items.length; i += 1) {
        const section = document.getElementById(items[i].id);
        if (section && section.getBoundingClientRect().top <= line) next = i;
      }
      select(lock >= 0 ? lock : next);
      started = true;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const release = () => {
      lock = -1;
      schedule();
    };

    const onScroll = () => {
      if (lock >= 0) {
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(release, 180);
      }
      schedule();
    };

    /** Re-measure after a layout change; the slot holds the list's old height while docked. */
    let layoutWidth = window.innerWidth;
    const measureNav = () => {
      layoutWidth = window.innerWidth;
      edge = barBottom();
      if (docked) {
        nav.setAttribute("data-snap", "");
        nav.setAttribute("data-docked", "false");
        slot.style.height = "";
        const height = slot.offsetHeight;
        nav.setAttribute("data-docked", "true");
        slot.style.height = `${height}px`;
        void nav.offsetWidth;
        nav.removeAttribute("data-snap");
      }
      placePill(false);
      follow(false);
      schedule();
    };

    const onResize = () => {
      // Mobile browser chrome changes height during a swipe. Keep the
      // docked bar in place instead of putting it back into the document.
      if (window.innerWidth === layoutWidth) schedule();
      else measureNav();
    };

    clickRef.current = (event) => {
      // The case root already glides to the anchor and prevents the default jump, so defaultPrevented is expected.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      const index = link ? links.indexOf(link as HTMLAnchorElement) : -1;
      if (index < 0) return;
      // Hold the chosen chapter while the page glides, so it does not flicker through the ones in between.
      lock = index;
      window.clearTimeout(lockTimer);
      window.clearTimeout(idleTimer);
      lockTimer = window.setTimeout(release, 1600);
      idleTimer = window.setTimeout(release, 700);
      schedule();
    };

    update();
    window.addEventListener("app-scroll", onScroll);
    window.addEventListener("resize", onResize);
    void document.fonts?.ready.then(measureNav);

    return () => {
      window.removeEventListener("app-scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(idleTimer);
      window.clearTimeout(lockTimer);
      window.clearTimeout(movingTimer);
      for (const animation of running) animation.cancel();
      slot.style.height = "";
      for (const name of ["data-docked", "data-moving", "data-snap", "data-active"]) nav.removeAttribute(name);
      for (const link of links) link.removeAttribute("aria-current");
    };
  }, [items]);

  return (
    <div ref={slotRef} className="moo-nav-slot">
      <nav ref={navRef} className="moo-nav" aria-label={en ? "Chapters" : "章节目录"} onClick={(event) => clickRef.current(event)}>
        <div ref={trackRef} className="moo-nav-track">
          <span ref={pillRef} className="moo-nav-pill" aria-hidden />
          <ol className="moo-toc">
            {items.map((item, index) => (
              <li key={item.id} data-reveal style={{ "--d": index } as CSSProperties}>
                <a href={`#${item.id}`}>
                  <span className="moo-toc-index meta">{item.index}</span>
                  <span className="moo-toc-text type-section">
                    <span className="moo-toc-title">{item.title}</span>
                    <span className="moo-toc-sub"> - {item.sub}</span>
                  </span>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    </div>
  );
}
