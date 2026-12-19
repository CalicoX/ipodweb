// Send PocketPod traffic only to its dedicated GA4 property.
export const measurementId = "G-C269BMT0H0";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackClick(event: "gumroad_click" | "xiaohongshu_click" | "download_click" | "demo_open" | "skin_select", label: string) {
  const params = { item_name: label, page_path: window.location.pathname };
  window.gtag?.("event", event, { ...params, send_to: measurementId });
}
