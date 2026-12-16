export const containerId = "GTM-WGBFBPZF";

// Leave unset when the Google tag is managed in GTM.
const id = process.env.NEXT_PUBLIC_GA4_ID;
export const measurementId = id && /^G-[A-Z0-9]+$/.test(id) ? id : undefined;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackClick(event: "xiaohongshu_click" | "demo_open" | "skin_select", label: string) {
  const params = { item_name: label, page_path: window.location.pathname };
  if (measurementId && window.gtag) {
    window.gtag("event", event, { ...params, send_to: measurementId });
  } else {
    (window.dataLayer ??= []).push({ event, ...params });
  }
}
