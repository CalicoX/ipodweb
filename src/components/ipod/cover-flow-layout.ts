/**
 * Shared Cover Flow geometry. The DOM intro (cover-flow-intro.tsx) and the 3D
 * model's LCD texture (pixel-screen-textures.ts) both lay out their covers with
 * this, so the shrunk overlay and the model's screen show the same scene.
 */

/** Width ÷ height of the LCD content area (below the 27dp status bar). */
export const LCD_CONTENT_ASPECT = 351 / 300;

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

/** Cover edge length for a stage of height `h`. */
export function coverFlowSize(h: number) {
  return h * 0.5;
}

export type CoverFlowPlacement = {
  /** Horizontal offset of the cover's centre from the stage centre. */
  x: number;
  /** Rotation about the Y axis, degrees. */
  rot: number;
  scale: number;
  opacity: number;
  z: number;
};

/** Placement of album `i` when position `p` (fractional album index) is centred. */
export function coverFlowPlacement(i: number, p: number, size: number): CoverFlowPlacement {
  const d = i - p;
  const a = Math.abs(d);
  const side = clamp(a, 0, 1);
  const sign = Math.sign(d);
  return {
    x: sign * (side * size * 0.82 + Math.max(0, a - 1) * size * 0.34),
    rot: -sign * side * 58,
    scale: 1.18 - side * 0.4,
    opacity: clamp(1.4 - a * 0.28, 0, 1),
    z: 100 - Math.round(a * 10),
  };
}

/** Vertical offset of the cover row's centre above the stage centre, in cover sizes. */
export const COVER_FLOW_LIFT = 0.12;
