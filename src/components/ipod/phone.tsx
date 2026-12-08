import type { CSSProperties, ReactNode } from "react";

/**
 * Google Pixel 9 Pro / 10 Pro hardware chassis for the Pod case.
 * Features Pixel's signature deep-radius G3 continuous corners, polished
 * Porcelain / Hazel anodized aluminum rail, rear camera visor silhouette tab,
 * right-hand power (top) + volume rocker (bottom), 6 antenna splits,
 * centered punch-hole camera, and glass glare overlay.
 */
export function IpodPhone({
  children,
  className,
  style,
  label,
  screenHeight = 874,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  label?: ReactNode;
  /** Visible screen height on the 402 px canvas; shorter crops the bottom. */
  screenHeight?: number;
}) {
  return (
    <figure
      className={["ipo-phone", className].filter(Boolean).join(" ")}
      style={{ "--sh": screenHeight, ...style } as CSSProperties}
    >
      <div className="ipo-phone-chassis">
        <span className="ipo-phone-visor" aria-hidden />
        <span className="ipo-phone-antenna is-tl" aria-hidden />
        <span className="ipo-phone-antenna is-tr" aria-hidden />
        <span className="ipo-phone-antenna is-bl" aria-hidden />
        <span className="ipo-phone-antenna is-br" aria-hidden />
        <span className="ipo-phone-antenna is-top-r" aria-hidden />
        <span className="ipo-phone-antenna is-bot-l" aria-hidden />
        {/* Pixel signature: Power button above Volume rocker, both on the right rail */}
        <span className="ipo-phone-btn is-pixel-pwr" aria-hidden />
        <span className="ipo-phone-btn is-pixel-vol" aria-hidden />
        <div className="ipo-phone-bezel">
          <span className="ipo-phone-earpiece corner-round" aria-hidden />
          <div className="ipo-phone-glass">
            <div className="ipo-ui-screen">{children}</div>
            <i className="ipo-phone-hole corner-round" aria-hidden />
            <span className="ipo-phone-glare" aria-hidden />
          </div>
        </div>
      </div>
      {label ? <figcaption className="ipo-phone-label">{label}</figcaption> : null}
    </figure>
  );
}

/** The same Google Pixel Pro rotated counter-clockwise: screen runs 874 × 402. */
export function IpodPhoneLand({
  children,
  className,
  style,
  label,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  label?: ReactNode;
}) {
  return (
    <figure
      className={["ipo-phone-land", className].filter(Boolean).join(" ")}
      style={style}
    >
      <div className="ipo-phone-chassis">
        <span className="ipo-phone-visor is-land" aria-hidden />
        <span className="ipo-phone-antenna is-tl" aria-hidden />
        <span className="ipo-phone-antenna is-tr" aria-hidden />
        <span className="ipo-phone-antenna is-bl" aria-hidden />
        <span className="ipo-phone-antenna is-br" aria-hidden />
        <span className="ipo-phone-antenna is-land-left-b" aria-hidden />
        <span className="ipo-phone-antenna is-land-right-t" aria-hidden />
        {/* Rotated 90° CCW: right rail becomes top rail (Power on left, Volume on right) */}
        <span className="ipo-phone-btn is-land-pixel-pwr" aria-hidden />
        <span className="ipo-phone-btn is-land-pixel-vol" aria-hidden />
        <div className="ipo-phone-bezel">
          <span className="ipo-phone-earpiece is-side corner-round" aria-hidden />
          <div className="ipo-phone-glass">
            <div className="ipo-ui-land">{children}</div>
            <i className="ipo-phone-hole ipo-phone-hole-side corner-round" aria-hidden />
            <span className="ipo-phone-glare" aria-hidden />
          </div>
        </div>
      </div>
      {label ? <figcaption className="ipo-phone-label">{label}</figcaption> : null}
    </figure>
  );
}
