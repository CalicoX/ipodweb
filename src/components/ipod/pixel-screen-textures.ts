import * as THREE from "three";

import { COVER_ALBUMS } from "./albums";
import { COVER_FLOW_LIFT, coverFlowPlacement, coverFlowSize } from "./cover-flow-layout";
import { formatClock, formatLong, synthWave, TRACKS } from "./radio";
import { GLYPHS, MENU_ITEMS, PHOTO_SELECTED, PHOTO_TILES, photoScale } from "./screens";

/** Album index centred on the Cover Flow screen — where the intro overlay lands. */
const CF_CENTER_ALBUM = 4;

const CANVAS_W = 804;
const CANVAS_H = 1748;
const DP_W = 402;
const DP_H = 874;

type LoadedPhotos = {
  p02: HTMLImageElement | null;
  p11: HTMLImageElement | null;
  p18: HTMLImageElement | null;
};

type ToneSpec = {
  photo: keyof LoadedPhotos;
  alignY: number;
  deg: number;
  stops: [string, string];
  fallback: string;
};

const TONE_SPECS: Record<string, ToneSpec> = {
  dusk: { photo: "p11", alignY: 0.58, deg: 180, stops: ["rgba(8,15,28,0.04)", "rgba(8,15,28,0.46)"], fallback: "#2b3a67" },
  moss: { photo: "p11", alignY: 0.72, deg: 165, stops: ["rgba(15,38,27,0.08)", "rgba(15,38,27,0.5)"], fallback: "#1f3d2b" },
  ember: { photo: "p02", alignY: 0.62, deg: 150, stops: ["rgba(124,45,18,0.06)", "rgba(124,45,18,0.44)"], fallback: "#7c2d12" },
  tide: { photo: "p18", alignY: 0.54, deg: 155, stops: ["rgba(15,118,110,0.08)", "rgba(15,65,75,0.42)"], fallback: "#0f766e" },
  slate: { photo: "p02", alignY: 0.48, deg: 160, stops: ["rgba(39,39,42,0.05)", "rgba(39,39,42,0.48)"], fallback: "#27272a" },
  rose: { photo: "p02", alignY: 0.56, deg: 150, stops: ["rgba(70,20,28,0.03)", "rgba(70,20,28,0.4)"], fallback: "#881337" },
};

// The same artwork appears on several independently mounted WebGL stages.
// Share the source, never the GPU texture or its disposal lifecycle.
const artwork = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(src: string): Promise<HTMLImageElement | null> {
  const existing = artwork.get(src);
  if (existing) return existing;
  const result = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      artwork.delete(src);
      resolve(null);
    };
    img.src = src;
  });
  artwork.set(src, result);
  return result;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackColor: string,
  r = 0,
  alignY = 0.5,
) {
  ctx.save();
  if (r > 0) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(x, y, w, h);
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = x + (w - dw) * 0.5;
    const dy = y + (h - dh) * alignY;
    ctx.drawImage(img, dx, dy, dw, dh);
  }
  ctx.restore();
}

function drawTintedArt(
  ctx: CanvasRenderingContext2D,
  photos: LoadedPhotos,
  tone: string,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 0,
) {
  const spec = TONE_SPECS[tone] ?? TONE_SPECS.dusk;
  const img = photos[spec.photo];
  ctx.save();
  if (r > 0) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  drawCoverImage(ctx, img, x, y, w, h, spec.fallback, 0, spec.alignY);
  const rad = ((spec.deg - 90) * Math.PI) / 180;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = (Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))) / 2;
  const grad = ctx.createLinearGradient(
    cx - Math.cos(rad) * reach,
    cy - Math.sin(rad) * reach,
    cx + Math.cos(rad) * reach,
    cy + Math.sin(rad) * reach,
  );
  grad.addColorStop(0, spec.stops[0]);
  grad.addColorStop(1, spec.stops[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function createTintedTileCanvas(photos: LoadedPhotos, tone: string, size: number, r: number) {
  const scale = 2;
  const c = document.createElement("canvas");
  c.width = Math.round(size * scale);
  c.height = Math.round(size * scale);
  const g = c.getContext("2d");
  if (g) {
    g.scale(scale, scale);
    drawTintedArt(g, photos, tone, 0, 0, size, size, r);
  }
  return c;
}

function createMaskedReflectionCanvas(
  tile: HTMLCanvasElement,
  size: number,
  reflectRatio: number,
  startAlpha: number,
  midAlpha: number,
) {
  const c = document.createElement("canvas");
  c.width = tile.width;
  c.height = Math.max(2, Math.round(tile.height * reflectRatio));
  const g = c.getContext("2d");
  if (!g) return c;
  g.save();
  g.translate(0, tile.height);
  g.scale(1, -1);
  g.drawImage(tile, 0, 0);
  g.restore();

  g.globalCompositeOperation = "destination-in";
  const mask = g.createLinearGradient(0, 0, 0, c.height);
  mask.addColorStop(0, `rgba(0,0,0,${startAlpha})`);
  mask.addColorStop(0.45, `rgba(0,0,0,${midAlpha})`);
  mask.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = mask;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-over";
  void size;
  return c;
}

function drawReflectedCover(
  ctx: CanvasRenderingContext2D,
  photos: LoadedPhotos,
  tone: string,
  x: number,
  y: number,
  size: number,
  r: number,
  reflectRatio = 0.36,
) {
  const tile = createTintedTileCanvas(photos, tone, size, r);
  const refl = createMaskedReflectionCanvas(tile, size, reflectRatio, 0.5, 0.18);
  ctx.drawImage(tile, x, y, size, size);
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.drawImage(refl, x, y + size, size, size * reflectRatio);
  ctx.restore();
}

function createAlbumTile(img: HTMLImageElement | null, size: number, r: number) {
  const scale = 2;
  const c = document.createElement("canvas");
  c.width = Math.round(size * scale);
  c.height = Math.round(size * scale);
  const g = c.getContext("2d");
  if (g) {
    g.scale(scale, scale);
    drawCoverImage(g, img, 0, 0, size, size, "#2b2b30", r);
  }
  return c;
}

function drawPerspectiveCoverY(
  ctx: CanvasRenderingContext2D,
  photos: LoadedPhotos,
  opts: {
    tone: string;
    /** When given (even null), the tile is this album art instead of a tinted photo. */
    albumImg?: HTMLImageElement | null;
    size: number;
    r: number;
    centerX: number;
    centerY: number;
    rotateYDeg: number;
    perspectiveDp: number;
    scale: number;
    reflectRatio: number;
    reflAlpha: number;
    reflMidAlpha: number;
    reflOpacity: number;
    shadowBlur?: number;
    border?: boolean;
  },
) {
  const tile =
    opts.albumImg !== undefined
      ? createAlbumTile(opts.albumImg, opts.size, opts.r)
      : createTintedTileCanvas(photos, opts.tone, opts.size, opts.r);
  const refl = createMaskedReflectionCanvas(tile, opts.size, opts.reflectRatio, opts.reflAlpha, opts.reflMidAlpha);
  const theta = (opts.rotateYDeg * Math.PI) / 180;
  const wScaled = opts.size * opts.scale;
  const hScaled = opts.size * opts.scale;
  const reflH = hScaled * opts.reflectRatio;

  if (Math.abs(opts.rotateYDeg) < 0.5) {
    ctx.save();
    if (opts.shadowBlur) {
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = opts.shadowBlur;
      ctx.shadowOffsetY = 6;
    }
    ctx.drawImage(tile, opts.centerX - wScaled / 2, opts.centerY - hScaled / 2, wScaled, hScaled);
    ctx.restore();
    if (opts.border) {
      ctx.save();
      roundRectPath(ctx, opts.centerX - wScaled / 2, opts.centerY - hScaled / 2, wScaled, hScaled, opts.r * opts.scale);
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = opts.reflOpacity;
    ctx.drawImage(refl, opts.centerX - wScaled / 2, opts.centerY + hScaled / 2, wScaled, reflH);
    ctx.restore();
    return;
  }

  const slices = 44;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  if (opts.shadowBlur) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.filter = "blur(8px)";
    const approxW = Math.max(8, Math.abs(wScaled * cosT));
    ctx.fillRect(opts.centerX - approxW / 2, opts.centerY - hScaled / 2 + 6, approxW, hScaled);
    ctx.restore();
  }

  for (let i = 0; i < slices; i += 1) {
    const u0 = i / slices - 0.5;
    const u1 = (i + 1) / slices - 0.5;
    const lx0 = u0 * wScaled;
    const lx1 = u1 * wScaled;
    const k0 = opts.perspectiveDp / (opts.perspectiveDp + lx0 * sinT);
    const k1 = opts.perspectiveDp / (opts.perspectiveDp + lx1 * sinT);
    const x0 = opts.centerX + lx0 * cosT * k0;
    const x1 = opts.centerX + lx1 * cosT * k1;
    const dx = Math.min(x0, x1);
    const dw = Math.max(0.85, Math.abs(x1 - x0) + 0.55);
    const kMid = (k0 + k1) * 0.5;
    const sh = hScaled * kMid;
    const syTop = opts.centerY - sh * 0.5;
    const sxSrc = (i / slices) * tile.width;
    const swSrc = tile.width / slices;

    ctx.drawImage(tile, sxSrc, 0, swSrc, tile.height, dx, syTop, dw, sh);

    ctx.save();
    ctx.globalAlpha = opts.reflOpacity;
    const sReflH = reflH * kMid;
    ctx.drawImage(refl, sxSrc, 0, swSrc, refl.height, dx, syTop + sh - 0.5, dw, sReflH);
    ctx.restore();
  }
}

function drawSvgGlyph(
  ctx: CanvasRenderingContext2D,
  glyphId: string,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  const pathStr = GLYPHS[glyphId];
  if (!pathStr || typeof Path2D === "undefined") return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(pathStr));
  ctx.restore();
}

function paintClassicFaceplate(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#e8e8e4";
  ctx.fillRect(0, 0, DP_W, DP_H);

  // Linear gradient 150.64deg: (sin 150.64, -cos 150.64) ≈ (0.490, 0.872)
  const baseGrad = ctx.createLinearGradient(0, 0, DP_W, DP_H * 0.84);
  baseGrad.addColorStop(0, "#f4f4f1");
  baseGrad.addColorStop(0.179, "#e9e9e5");
  baseGrad.addColorStop(0.351, "#dcdcd7");
  baseGrad.addColorStop(0.498, "#cbcbc6");
  baseGrad.addColorStop(0.638, "#e2e2dd");
  baseGrad.addColorStop(1, "#e2e2dd");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, DP_W, DP_H);

  // Horizontal edge vignette + top-left sheen + bottom-right shade
  const hEdge = ctx.createLinearGradient(0, 0, DP_W, 0);
  hEdge.addColorStop(0, "rgba(255,255,255,0.14)");
  hEdge.addColorStop(0.035, "rgba(255,255,255,0)");
  hEdge.addColorStop(0.965, "rgba(0,0,0,0)");
  hEdge.addColorStop(1, "rgba(0,0,0,0.08)");
  ctx.fillStyle = hEdge;
  ctx.fillRect(0, 0, DP_W, DP_H);

  const brShade = ctx.createRadialGradient(DP_W * 0.88, DP_H * 0.94, 0, DP_W * 0.88, DP_H * 0.94, 361.8);
  brShade.addColorStop(0, "rgba(0,0,0,0.095)");
  brShade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = brShade;
  ctx.fillRect(0, 0, DP_W, DP_H);

  const tlSheen = ctx.createRadialGradient(DP_W * 0.18, DP_H * 0.06, 0, DP_W * 0.18, DP_H * 0.06, 381.9);
  tlSheen.addColorStop(0, "rgba(255,255,255,0.175)");
  tlSheen.addColorStop(0.5, "rgba(255,255,255,0.04)");
  tlSheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = tlSheen;
  ctx.fillRect(0, 0, DP_W, DP_H);

  const vGrad = ctx.createLinearGradient(0, 0, 0, DP_H);
  vGrad.addColorStop(0, "rgba(255,255,255,0.22)");
  vGrad.addColorStop(0.18, "rgba(255,255,255,0.0792)");
  vGrad.addColorStop(0.45, "rgba(255,255,255,0)");
  vGrad.addColorStop(0.82, "rgba(0,0,0,0.052)");
  vGrad.addColorStop(1, "rgba(0,0,0,0.118)");
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, DP_W, DP_H);
}

function drawClassicClickWheel(ctx: CanvasRenderingContext2D, font: string) {
  // Matches ClickWheel.kt: top 487, left 36, width 330 -> cx 201, cy 652
  const cx = 201;
  const cy = 652;
  const outerR = 161.7;
  const holeR = 61.05;

  ctx.save();
  // Drop shadow pushed +1.667dp down
  ctx.beginPath();
  ctx.arc(cx, cy + 1.67, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy + 1.67, holeR, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fill();

  // Donut ring fill (135deg gradient #222226 -> #161618 -> #0b0b0d)
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy, holeR, 0, Math.PI * 2, true);
  const ringGrad = ctx.createLinearGradient(cx - outerR * 0.7, cy - outerR * 0.7, cx + outerR * 0.7, cy + outerR * 0.7);
  ringGrad.addColorStop(0, "#222226");
  ringGrad.addColorStop(0.5, "#161618");
  ringGrad.addColorStop(1, "#0b0b0d");
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // Specular radial sheen at (37.5%, 35%) of wheel box
  const sheen = ctx.createRadialGradient(
    36 + 330 * 0.375,
    487 + 330 * 0.35,
    0,
    36 + 330 * 0.375,
    487 + 330 * 0.35,
    outerR,
  );
  sheen.addColorStop(0, "rgba(255,255,255,0.1)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.02)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy, holeR, 0, Math.PI * 2, true);
  ctx.clip();
  ctx.fillStyle = sheen;
  ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, outerR * 2);
  ctx.restore();

  // Outer stroke & inner hole seams
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 0.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
  ctx.fillStyle = "#e4e4df";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, holeR + 0.6, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(209,209,217,0.22)";
  ctx.lineWidth = 0.6;
  ctx.stroke();

  // Quadrant MENU label & 22dp glyphs at r = 112.2dp
  const labelColor = "#d1d1d9";
  ctx.fillStyle = labelColor;
  ctx.font = `700 14px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MENU", cx, cy - 112.2);

  drawSvgGlyph(ctx, "prev", cx - 112.2 - 11, cy - 11, 22, labelColor);
  drawSvgGlyph(ctx, "next", cx + 112.2 - 11, cy - 11, 22, labelColor);
  drawSvgGlyph(ctx, "playpause", cx - 11, cy + 112.2 - 11, 22, labelColor);

  ctx.restore();
}

function drawLcdChrome(
  ctx: CanvasRenderingContext2D,
  font: string,
  status: { title: string; playing?: boolean; trailing?: string },
  paintInner: (px: number, py: number, pw: number, ph: number) => void,
) {
  ctx.save();
  // Outer bezel (14, 92, 374, 350, r 12) + 9dp dark recess
  roundRectPath(ctx, 14, 92, 374, 350, 12);
  ctx.fillStyle = "#09090a";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  roundRectPath(ctx, 16.5, 94.5, 369, 345, 10);
  ctx.fillStyle = "#0b0b0c";
  ctx.fill();

  const px = 25.5;
  const py = 103.5;
  const pw = 351;
  const ph = 327;

  roundRectPath(ctx, px, py, pw, ph, 4);
  ctx.clip();

  // Default phosphor background
  const lcdGrad = ctx.createLinearGradient(px, py, px, py + ph);
  lcdGrad.addColorStop(0, "#f2f6ec");
  lcdGrad.addColorStop(1, "#c8d5d4");
  ctx.fillStyle = lcdGrad;
  ctx.fillRect(px, py, pw, ph);

  // Content area below 27dp LCD status bar
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py + 27, pw, ph - 27);
  ctx.clip();
  paintInner(px, py + 27, pw, ph - 27);
  ctx.restore();

  // Status bar (27dp, #ffffff -> #c7ccd4)
  const sbGrad = ctx.createLinearGradient(px, py, px, py + 27);
  sbGrad.addColorStop(0, "#ffffff");
  sbGrad.addColorStop(1, "#c7ccd4");
  ctx.fillStyle = sbGrad;
  ctx.fillRect(px, py, pw, 27);

  ctx.fillStyle = "#000000";
  ctx.font = `700 15px ${font}`;
  ctx.textBaseline = "middle";
  ctx.fillText(status.title, px + 9, py + 13.5);

  // Right cluster: shuffle, play/pause, trailing, battery (exact StatusBar layout)
  let rx = px + pw - 9;
  // Battery cap + body (21 x 9 + 1.5 cap)
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(rx - 1.5, py + 11.5, 1.5, 4);
  rx -= 2.5 + 21;
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.lineWidth = 1;
  roundRectPath(ctx, rx + 0.5, py + 9.5, 20, 8, 2);
  ctx.stroke();
  ctx.fillStyle = "#33a640";
  roundRectPath(ctx, rx + 2, py + 11, 12.2, 5, 1);
  ctx.fill();

  if (status.trailing) {
    rx -= 7;
    ctx.font = `400 10px ${font}`;
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.textAlign = "right";
    ctx.fillText(status.trailing, rx, py + 14);
    const tw = Math.min(132, ctx.measureText(status.trailing).width);
    rx -= tw + 6;
    ctx.textAlign = "left";
  } else {
    rx -= 7;
  }

  // Transport glyph (11x11)
  rx -= 11;
  drawSvgGlyph(ctx, status.playing ? "pause" : "play", rx, py + 8, 11, "#000000");

  // Shuffle glyph (12x12 @ 0.8 alpha)
  rx -= 5 + 12;
  drawSvgGlyph(ctx, "shuffle", rx, py + 7.5, 12, "rgba(0,0,0,0.8)");

  // LcdInsetShadows + CrtLcdOverlay + LcdGlassGlare
  const insetH = ctx.createLinearGradient(px, 0, px + pw, 0);
  insetH.addColorStop(0, "rgba(0,0,0,0.12)");
  insetH.addColorStop(0.04, "rgba(0,0,0,0)");
  insetH.addColorStop(0.96, "rgba(0,0,0,0)");
  insetH.addColorStop(1, "rgba(0,0,0,0.11)");
  ctx.fillStyle = insetH;
  ctx.fillRect(px, py, pw, ph);

  ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
  for (let sy = py; sy < py + ph; sy += 2) {
    ctx.fillRect(px, sy, pw, 0.6);
  }

  const glare = ctx.createLinearGradient(px, py + ph, px + pw, py);
  glare.addColorStop(0.34, "rgba(255,255,255,0)");
  glare.addColorStop(0.47, "rgba(255,255,255,0.07)");
  glare.addColorStop(0.52, "rgba(255,255,255,0.11)");
  glare.addColorStop(0.56, "rgba(255,255,255,0)");
  ctx.fillStyle = glare;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();
}

/**
 * Generate the 4 Retina-sharp (804×1748) Classic Silver screens matching screens.tsx 1:1.
 * `only` restricts painting to the given spec indices (static 3D stills need one
 * screen); omitting it paints all four exactly as before.
 */
export async function createPixelScreenTextures(
  renderer: THREE.WebGLRenderer,
  fontFamily: string,
  only?: readonly number[],
  en = false,
): Promise<THREE.CanvasTexture[]> {
  const menuOnly = only?.length === 1 && only[0] === 0;
  const [p02, p11, p18] = menuOnly ? [null, null, null] : await Promise.all([
    loadImage("/photos/p02.jpg"),
    loadImage("/photos/p11.jpg"),
    loadImage("/photos/p18.jpg"),
  ]);
  const photos: LoadedPhotos = { p02, p11, p18 };
  // Album art only matters for the Cover Flow screen (spec index 2).
  const albumImgs =
    !only || only.includes(2) ? await Promise.all(COVER_ALBUMS.map((a) => loadImage(a.src))) : [];
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const specs: Array<(ctx: CanvasRenderingContext2D) => void> = [
    // 01: MenuClassic — 55/45 Split Menu, 11 glyphs, reflected Nocturne cover
    (ctx) => {
      paintClassicFaceplate(ctx);
      drawLcdChrome(ctx, fontFamily, { title: "Pod", playing: false }, (sx, sy, sw, sh) => {
        const leftW = sw * 0.55;
        ctx.font = `700 13px ${fontFamily}`;
        ctx.textBaseline = "middle";

        MENU_ITEMS.slice(0, 10).forEach(([, label, glyph], idx) => {
          const ry = sy + 5 + idx * 28;
          if (idx === 0) {
            const bg = ctx.createLinearGradient(0, ry, 0, ry + 28);
            bg.addColorStop(0, "#337dee");
            bg.addColorStop(1, "#0a3dad");
            ctx.fillStyle = bg;
            roundRectPath(ctx, sx + 3, ry, leftW - 6, 28, 6);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            drawSvgGlyph(ctx, glyph, sx + 12.5, ry + 7.5, 13, "#ffffff");
            ctx.fillText(label, sx + 32, ry + 14);
            drawSvgGlyph(ctx, "chevron", sx + leftW - 22, ry + 8, 12, "#ffffff");
          } else {
            ctx.fillStyle = "#000000";
            drawSvgGlyph(ctx, glyph, sx + 12.5, ry + 7.5, 13, "#000000");
            ctx.fillText(label, sx + 32, ry + 14);
          }
        });

        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.font = `600 8px ${fontFamily}`;
        ctx.fillText("186 songs · 12 videos", sx + 6, sy + sh - 8);

        // Right column: 96dp reflected dusk cover + "Nocturne"
        ctx.fillStyle = "rgba(0,0,0,0.035)";
        ctx.fillRect(sx + leftW, sy, sw - leftW, sh);
        const colCx = sx + leftW + (sw - leftW) / 2;
        const ax = colCx - 48;
        const ay = sy + (sh - 96 - 34.56 - 20) / 2;
        drawReflectedCover(ctx, photos, "dusk", ax, ay, 96, 4, 0.36);

        ctx.fillStyle = "#000000";
        ctx.font = `700 11px ${fontFamily}`;
        ctx.textAlign = "center";
        ctx.fillText("Nocturne", colCx, ay + 96 + 34.56 + 11);
        ctx.textAlign = "left";
      });
      drawClassicClickWheel(ctx, fontFamily);
    },

    // 02: NowPlayingClassic — 14° Y-tilted reflected rose cover, lyrics, 38% scrubber
    (ctx) => {
      paintClassicFaceplate(ctx);
      drawLcdChrome(
        ctx,
        fontFamily,
        { title: "Now Playing", playing: true, trailing: "Hold MENU · Up Next" },
        (sx, sy, sw, sh) => {
          ctx.fillStyle = "#1c1c1e";
          ctx.fillRect(sx, sy, sw, sh);
          ctx.save();
          ctx.globalAlpha = 0.42;
          drawTintedArt(ctx, photos, "rose", sx - 30, sy - 30, sw + 60, sh + 60);
          ctx.restore();
          const wash = ctx.createLinearGradient(0, sy, 0, sy + sh);
          wash.addColorStop(0, "rgba(0,0,0,0.52)");
          wash.addColorStop(1, "rgba(0,0,0,0.78)");
          ctx.fillStyle = wash;
          ctx.fillRect(sx, sy, sw, sh);

          // Left 125.84dp cover rotated Y +14deg (perspective 864dp)
          const rowCy = sy + (sh - 58) * 0.5;
          drawPerspectiveCoverY(ctx, photos, {
            tone: "rose",
            size: 125.84,
            r: 6,
            centerX: sx + 22 + 62.92,
            centerY: rowCy,
            rotateYDeg: 14,
            perspectiveDp: 864,
            scale: 1,
            reflectRatio: 0.4,
            reflAlpha: 0.55,
            reflMidAlpha: 0.198,
            reflOpacity: 0.8,
            shadowBlur: 10,
          });

          // Right info + 3-line lyrics
          const tx = sx + 162;
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 14px ${fontFamily}`;
          ctx.fillText("Slow Burn", tx, rowCy - 50);
          ctx.fillStyle = "rgba(255,255,255,0.72)";
          ctx.font = `400 10px ${fontFamily}`;
          ctx.fillText("Kasimir · Ash & Oak", tx, rowCy - 33);

          ctx.save();
          ctx.filter = "blur(2.5px)";
          ctx.fillStyle = "rgba(255,255,255,0.28)";
          ctx.font = `400 10.5px ${fontFamily}`;
          ctx.fillText("Fading embers in the dark", tx, rowCy + 2);
          ctx.fillText("the room keeps turning", tx, rowCy + 42);
          ctx.restore();

          ctx.fillStyle = "#ffffff";
          ctx.font = `700 13px ${fontFamily}`;
          ctx.fillText("Slow burn, slow burn", tx, rowCy + 22);

          // Bottom 58dp scrubber (38%, 14dp knob, 1:24 / -2:16)
          const scrubY = sy + sh - 58;
          const barW = sw - 28;
          const fillW = barW * 0.38;
          ctx.fillStyle = "rgba(255,255,255,0.25)";
          roundRectPath(ctx, sx + 14, scrubY + 18.5, barW, 3, 2);
          ctx.fill();

          const fGrad = ctx.createLinearGradient(sx + 14, 0, sx + 14 + fillW, 0);
          fGrad.addColorStop(0, "rgba(255,255,255,0.95)");
          fGrad.addColorStop(1, "rgba(255,255,255,0.6)");
          ctx.fillStyle = fGrad;
          roundRectPath(ctx, sx + 14, scrubY + 18.5, fillW, 3, 2);
          ctx.fill();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(sx + 14 + fillW - 7, scrubY + 20, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.25)";
          ctx.lineWidth = 0.5;
          ctx.stroke();

          ctx.fillStyle = "rgba(255,255,255,0.72)";
          ctx.font = `400 9px ${fontFamily}`;
          ctx.fillText("1:24", sx + 14, scrubY + 41);
          ctx.textAlign = "right";
          ctx.fillText("-2:16", sx + sw - 14, scrubY + 41);
          ctx.textAlign = "left";
        },
      );
      drawClassicClickWheel(ctx, fontFamily);
    },

    // 03: AlbumsClassic — landscape Cover Flow, same scene the scroll intro lands on
    (ctx) => {
      paintClassicFaceplate(ctx);
      const center = COVER_ALBUMS[CF_CENTER_ALBUM];
      drawLcdChrome(
        ctx,
        fontFamily,
        { title: "Cover Flow", playing: true, trailing: `${COVER_ALBUMS.length} albums` },
        (sx, sy, sw, sh) => {
          ctx.fillStyle = "#000000";
          ctx.fillRect(sx, sy, sw, sh);
          // Blurred, enlarged backdrop of the centred album + the intro's dark wash
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, sy, sw, sh);
          ctx.clip();
          ctx.filter = "blur(14px) saturate(1.25)";
          drawCoverImage(ctx, albumImgs[CF_CENTER_ALBUM] ?? null, sx - sw * 0.15, sy - sh * 0.15, sw * 1.3, sh * 1.3, "#14161c");
          ctx.restore();
          const wash = ctx.createLinearGradient(0, sy, 0, sy + sh);
          wash.addColorStop(0, "rgba(0,0,0,0.36)");
          wash.addColorStop(1, "rgba(0,0,0,0.62)");
          ctx.fillStyle = wash;
          ctx.fillRect(sx, sy, sw, sh);

          const size = coverFlowSize(sh);
          const order = COVER_ALBUMS.map((_, i) => i).sort(
            (a, b) => Math.abs(b - CF_CENTER_ALBUM) - Math.abs(a - CF_CENTER_ALBUM),
          );
          ctx.save();
          ctx.beginPath();
          ctx.rect(sx, sy, sw, sh);
          ctx.clip();
          for (const i of order) {
            const pl = coverFlowPlacement(i, CF_CENTER_ALBUM, size);
            if (pl.opacity <= 0.01) continue;
            ctx.save();
            ctx.globalAlpha = pl.opacity;
            drawPerspectiveCoverY(ctx, photos, {
              tone: "dusk",
              albumImg: albumImgs[i] ?? null,
              size,
              r: 4,
              centerX: sx + sw / 2 + pl.x,
              centerY: sy + sh / 2 - COVER_FLOW_LIFT * size,
              rotateYDeg: pl.rot,
              perspectiveDp: size * 3.4,
              scale: pl.scale,
              reflectRatio: 0.5,
              reflAlpha: 0.32,
              reflMidAlpha: 0.1,
              reflOpacity: 1,
              shadowBlur: i === CF_CENTER_ALBUM ? 14 : undefined,
            });
            ctx.restore();
          }
          ctx.restore();

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#ffffff";
          ctx.font = `700 13px ${fontFamily}`;
          ctx.fillText(en ? center.titleEn ?? center.title : center.title, sx + sw / 2, sy + sh - 30);
          ctx.fillStyle = "rgba(255,255,255,0.72)";
          ctx.font = `400 10px ${fontFamily}`;
          ctx.fillText(en ? center.artistEn : center.artist, sx + sw / 2, sy + sh - 14);
          ctx.textAlign = "left";
        },
      );
      drawClassicClickWheel(ctx, fontFamily);
    },

    // 04: PhotosClassic — 4-lane staggered waterfall (PHOTO_TILES + 1.22x focus tile)
    (ctx) => {
      paintClassicFaceplate(ctx);
      drawLcdChrome(
        ctx,
        fontFamily,
        { title: "Photos", playing: false, trailing: "24 photos · 3 albums" },
        (sx, sy, sw, sh) => {
          ctx.fillStyle = "#c8d5d4";
          ctx.fillRect(sx, sy, sw, sh);

          const drawTile = (idx: number) => {
            const tile = PHOTO_TILES[idx];
            if (!tile) return;
            const sc = photoScale(idx);
            const cx = sx + tile.left + tile.width / 2;
            const cy = sy + tile.top + tile.height / 2;
            const tw = tile.width * sc;
            const th = tile.height * sc;
            drawTintedArt(ctx, photos, tile.tone, cx - tw / 2, cy - th / 2, tw, th, 0);
            if (idx === PHOTO_SELECTED) {
              ctx.strokeStyle = "rgba(255,255,255,0.98)";
              ctx.lineWidth = 4;
              ctx.strokeRect(cx - tw / 2 + 2, cy - th / 2 + 2, tw - 4, th - 4);
            }
          };

          for (let i = 0; i < PHOTO_TILES.length; i += 1) {
            if (i !== PHOTO_SELECTED) drawTile(i);
          }
          drawTile(PHOTO_SELECTED);
        },
      );
      drawClassicClickWheel(ctx, fontFamily);
    },
  ];

  const active = only ? specs.filter((_, i) => only.includes(i)) : specs;

  return active.map((paint) => {
    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(2, 2);
      paint(ctx);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAniso;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    // The menu can render immediately with the built-in dusk color.
    if (menuOnly && ctx) {
      let disposed = false;
      texture.addEventListener("dispose", () => { disposed = true; });
      void loadImage("/photos/p11.jpg").then((image) => {
        if (disposed || !image) return;
        photos.p11 = image;
        canvas.width = CANVAS_W;
        ctx.scale(2, 2);
        paint(ctx);
        texture.needsUpdate = true;
      });
    }
    return texture;
  });
}

/* --------------------------------------------------------------------------
 * Landscape Radio Deck real-time CanvasTexture + 3D Raycaster hit testing
 * -------------------------------------------------------------------------- */

const LAND_W = 1748;
const LAND_H = 804;
const L_DP_W = 874;
const L_DP_H = 402;
const WAVE_RED = "#E53935";
const TRANSITION_MS = 520;

export type RadioHitAction =
  | { type: "seek"; ms: number }
  | { type: "seekDelta"; deltaMs: number }
  | { type: "prev" }
  | { type: "next" }
  | { type: "stop" }
  | { type: "toggle" };

export class RadioDeckCanvasController {
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly font: string;
  private photos: LoadedPhotos = { p02: null, p11: null, p18: null };
  private waves: Float32Array[] = TRACKS.map((t) => synthWave(t.id, 280));
  trackIndex = 0;
  positionMs = 84_000;
  playing = true;
  private lastPaintSec = -1;
  private disposed = false;
  private fromIndex = 0;
  private transDir = 1;
  private transStart = -1;

  constructor(renderer: THREE.WebGLRenderer, fontFamily: string) {
    this.font = fontFamily;
    this.canvas = document.createElement("canvas");
    this.canvas.width = LAND_W;
    this.canvas.height = LAND_H;
    this.ctx = this.canvas.getContext("2d");
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.paint(0);
  }

  async loadPhotos() {
    const [p02, p11, p18] = await Promise.all([
      loadImage("/photos/p02.jpg"),
      loadImage("/photos/p11.jpg"),
      loadImage("/photos/p18.jpg"),
    ]);
    if (this.disposed) return;
    this.photos = { p02, p11, p18 };
    this.paint(performance.now());
  }

  get track() {
    return TRACKS[this.trackIndex];
  }

  // Keep transport time running when the shader shows only the portrait
  // texture. A deferred paint is flushed on the first visible blend frame.
  step(deltaMs: number, nowMs: number, visible = true) {
    if (this.playing) {
      if (this.positionMs < this.track.durationMs) {
        this.positionMs = Math.min(this.track.durationMs, this.positionMs + deltaMs);
      } else {
        this.playing = false;
      }
      if (visible) this.paint(nowMs);
      else this.lastPaintSec = -1;
    } else if (visible && (this.lastPaintSec < 0 || this.transStart >= 0)) {
      this.paint(nowMs);
    }
  }

  hitTest(u: number, v: number, allowSeekOnly = false): RadioHitAction | null {
    const lx = u * L_DP_W;
    const ly = (1 - v) * L_DP_H;

    // 1. Top glass waveform LCD (y: 0..112)
    if (ly >= 2 && ly <= 108 && lx >= 12 && lx <= 862) {
      const frac = Math.min(1, Math.max(0, (lx - 14) / 844));
      return { type: "seek", ms: frac * this.track.durationMs };
    }
    if (allowSeekOnly) return null;

    // 2. STOP button (cx: 591.2, cy: 225.6, r: 27.74)
    if (Math.hypot(lx - 591.2, ly - 225.6) <= 32) {
      return { type: "stop" };
    }

    // 3. REC/PAUSE button (cx: 591.2, cy: 295.2, r: 27.74)
    if (Math.hypot(lx - 591.2, ly - 295.2) <= 32) {
      return { type: "toggle" };
    }

    // 4. Transport Wheel (cx: 735.34, cy: 260.4, r: 88.44)
    const dx = lx - 735.34;
    const dy = ly - 260.4;
    const dist = Math.hypot(dx, dy);
    if (dist <= 32) return { type: "toggle" };
    if (dist > 32 && dist <= 92) {
      const angle = Math.atan2(dy, dx);
      if (angle >= (-Math.PI * 3) / 4 && angle <= -Math.PI / 4) return { type: "seekDelta", deltaMs: -10_000 };
      if (angle >= Math.PI / 4 && angle <= (Math.PI * 3) / 4) return { type: "seekDelta", deltaMs: 10_000 };
      if (Math.abs(angle) > (Math.PI * 3) / 4) return { type: "prev" };
      return { type: "next" };
    }

    return null;
  }

  applyAction(action: RadioHitAction, nowMs = performance.now()) {
    if (action.type === "seek") {
      this.positionMs = Math.min(this.track.durationMs, Math.max(0, action.ms));
    } else if (action.type === "seekDelta") {
      this.positionMs = Math.min(this.track.durationMs, Math.max(0, this.positionMs + action.deltaMs));
    } else if (action.type === "prev") {
      this.fromIndex = this.trackIndex;
      this.transDir = -1;
      this.transStart = nowMs;
      this.trackIndex = (this.trackIndex - 1 + TRACKS.length) % TRACKS.length;
      this.positionMs = 0;
    } else if (action.type === "next") {
      this.fromIndex = this.trackIndex;
      this.transDir = 1;
      this.transStart = nowMs;
      this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
      this.positionMs = 0;
    } else if (action.type === "stop") {
      this.playing = false;
      this.positionMs = 0;
    } else if (action.type === "toggle") {
      if (this.positionMs >= this.track.durationMs) this.positionMs = 0;
      this.playing = !this.playing;
    }
    this.paint(nowMs);
  }

  private drawNeoDisc(cx: number, cy: number, radius: number, inset = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.save();
    if (!inset) {
      ctx.shadowColor = "rgba(0,0,0,0.22)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = inset ? "#c9cad0" : "#d4d4d8";
    ctx.fill();
    ctx.shadowColor = "transparent";

    ctx.strokeStyle = "#b4b4ba";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = inset ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  paint(nowMs: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.lastPaintSec = Math.floor(this.positionMs / 1000);
    const track = this.track;
    const isPlaying = this.playing && this.positionMs < track.durationMs;
    const wave = this.waves[this.trackIndex];

    ctx.save();
    ctx.scale(2, 2);

    // Base metallic chassis #d4d4d8
    ctx.fillStyle = "#d4d4d8";
    ctx.fillRect(0, 0, L_DP_W, L_DP_H);

    // 1. Top Waveform Glass LCD (0..112)
    const waveBg = ctx.createLinearGradient(0, 0, 0, 112);
    waveBg.addColorStop(0, "#f8f8fa");
    waveBg.addColorStop(0.5, "#f2f2f4");
    waveBg.addColorStop(1, "#ececef");
    ctx.fillStyle = waveBg;
    ctx.fillRect(0, 0, L_DP_W, 112);

    const wLeft = 14;
    const wRight = 16;
    const wTop = 8;
    const rulerH = 12;
    const waveBottom = 112 - 4 - 11.64 - rulerH;
    const waveH = waveBottom - wTop;
    const waveW = L_DP_W - wLeft - wRight;
    const midY = wTop + waveH / 2;
    const step = waveW / 280;
    const progress = Math.min(1, Math.max(0, this.positionMs / track.durationMs));
    const playX = wLeft + waveW * progress;
    const pulsePhase = (nowMs % 1800) / 900;
    const pulse = isPlaying ? 0.96 + 0.08 * (pulsePhase <= 1 ? pulsePhase : 2 - pulsePhase) : 1;

    // Guide lines
    ctx.strokeStyle = "rgba(0,0,0,0.06)";
    ctx.lineWidth = 0.6;
    for (const f of [0.2, 0.5, 0.8]) {
      const y = wTop + waveH * f;
      ctx.beginPath();
      ctx.moveTo(wLeft, y);
      ctx.lineTo(L_DP_W - wRight, y);
      ctx.stroke();
    }

    // The bars are disjoint and sorted by x. Only the playhead can
    // split the stroke into two colours, so keep one path per colour.
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(0.5, step * 0.48);
    ctx.beginPath();
    let played = true;
    for (let i = 0; i < 280; i += 1) {
      const x = wLeft + i * step + step * 0.5;
      const amp = wave[i] * pulse * waveH * 0.38;
      if (played && x > playX) {
        if (i > 0) {
          ctx.strokeStyle = "#3a3a3e";
          ctx.stroke();
          ctx.beginPath();
        }
        played = false;
      }
      ctx.moveTo(x, midY - amp);
      ctx.lineTo(x, midY + amp);
    }
    ctx.strokeStyle = played ? "#3a3a3e" : "#b6b6bc";
    ctx.stroke();

    // Red playhead + inverted triangle
    ctx.lineCap = "butt";
    ctx.strokeStyle = WAVE_RED;
    ctx.lineWidth = 1.67;
    ctx.beginPath();
    ctx.moveTo(playX, wTop);
    ctx.lineTo(playX, waveBottom);
    ctx.stroke();
    ctx.fillStyle = WAVE_RED;
    ctx.beginPath();
    ctx.moveTo(playX, wTop + 4.7);
    ctx.lineTo(playX - 3, wTop);
    ctx.lineTo(playX + 3, wTop);
    ctx.closePath();
    ctx.fill();

    // 64 ruler ticks
    for (let i = 0; i <= 64; i += 1) {
      const kind = i % 16 === 0 ? 0 : i % 4 === 0 ? 1 : 2;
      const tickH = rulerH * (kind === 0 ? 0.92 : kind === 1 ? 0.58 : 0.36);
      const x = wLeft + (waveW * i) / 64;
      ctx.strokeStyle = kind === 2 ? "rgba(122,122,130,0.75)" : "#7a7a82";
      ctx.lineWidth = kind === 0 ? 0.5 : 0.35;
      ctx.beginPath();
      ctx.moveTo(x, waveBottom + rulerH - tickH);
      ctx.lineTo(x, waveBottom + rulerH);
      ctx.stroke();
    }

    // Ruler clock stamps
    ctx.fillStyle = "#6c6c72";
    ctx.font = `500 10px ui-monospace, Menlo, monospace`;
    ctx.textBaseline = "bottom";
    for (let i = 0; i < 5; i += 1) {
      const label = formatClock((track.durationMs * i) / 4);
      ctx.textAlign = i === 0 ? "left" : i === 4 ? "right" : "center";
      ctx.fillText(label, wLeft + (waveW * i) / 4, 108);
    }
    ctx.textAlign = "left";

    // Hairline seam
    ctx.fillStyle = "#9a9aa0";
    ctx.fillRect(0, 112, L_DP_W, 1);
    ctx.fillStyle = "#f4f4f6";
    ctx.fillRect(0, 113, L_DP_W, 1);

    // 2. Speaker Grille (left)
    const spX = 26.22;
    const spY = 192.4;
    for (let row = 0; row < 12; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const hx = spX + 12 + col * 11;
        const hy = spY + 7 + row * 11;
        ctx.fillStyle = "#4d4d55";
        ctx.beginPath();
        ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Dual LCD Chassis (x: 111.31, y: 192.4, w: 424.17, h: 136)
    const chX = 111.31;
    const chY = 192.4;
    const chW = 424.17;
    const chH = 136;
    roundRectPath(ctx, chX, chY, chW, chH, 10);
    ctx.fillStyle = "#d4d4d8";
    ctx.fill();
    ctx.strokeStyle = "rgba(90,90,98,0.78)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const dX = chX + 2;
    const dY = chY + 2;
    const dW = chW - 4;
    const dH = chH - 4;
    ctx.save();
    roundRectPath(ctx, dX, dY, dW, dH, 8);
    ctx.clip();

    // Left cover art square
    const drawCover = (tr: (typeof TRACKS)[number], offsetX: number, blur: number, alpha: number) => {
      const img = tr.tone === "rose" ? this.photos.p02 : tr.tone === "moss" ? this.photos.p18 : this.photos.p11;
      ctx.save();
      ctx.beginPath();
      ctx.rect(dX, dY, dH, dH);
      ctx.clip();
      ctx.globalAlpha = alpha;
      if (blur > 0.2) ctx.filter = `blur(${blur.toFixed(1)}px)`;
      ctx.translate(offsetX, 0);
      drawCoverImage(ctx, img, dX, dY, dH, dH, "#2b2b30");
      const scrim = ctx.createLinearGradient(0, dY, 0, dY + dH);
      scrim.addColorStop(0, "rgba(0,0,0,0.42)");
      scrim.addColorStop(0.5, "rgba(0,0,0,0.18)");
      scrim.addColorStop(1, "rgba(0,0,0,0.82)");
      ctx.fillStyle = scrim;
      ctx.fillRect(dX, dY, dH, dH);
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 13px ${this.font}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(tr.title, dX + 12, dY + dH - 28);
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.font = `500 10.5px ${this.font}`;
      ctx.fillText(`${tr.artist} · ${formatLong(tr.durationMs)}`, dX + 12, dY + dH - 13);
      ctx.restore();
    };
    const tp = this.transStart < 0 ? 1 : Math.min(1, Math.max(0, (nowMs - this.transStart) / TRANSITION_MS));
    if (tp >= 1) {
      this.transStart = -1;
      drawCover(track, 0, 0, 1);
    } else {
      const e = 1 - Math.pow(1 - tp, 3);
      ctx.fillStyle = "#2b2b30";
      ctx.fillRect(dX, dY, dH, dH);
      drawCover(TRACKS[this.fromIndex], -this.transDir * e * dH * 0.9, e * 9, 1 - e);
      drawCover(track, this.transDir * (1 - e) * dH * 0.9, (1 - e) * 9, e);
    }
    ctx.textBaseline = "middle";

    // Right status LCD
    const sX = dX + dH;
    const sW = dW - dH;
    const stGrad = ctx.createLinearGradient(0, dY, 0, dY + dH);
    stGrad.addColorStop(0, "#f2f2f4");
    stGrad.addColorStop(0.5, "#e6e6ea");
    stGrad.addColorStop(1, "#dcdce0");
    ctx.fillStyle = stGrad;
    ctx.fillRect(sX, dY, sW, dH);

    // Live dot + PLAY/PAUSE
    ctx.textBaseline = "middle";
    ctx.fillStyle = isPlaying ? WAVE_RED : "#a8a8ae";
    ctx.beginPath();
    ctx.arc(sX + 16, dY + 17, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2a2a2e";
    ctx.font = `700 11px ${this.font}`;
    ctx.fillText(isPlaying ? "PLAY" : "PAUSE", sX + 25, dY + 17);

    // Clock
    ctx.font = `700 24px ui-monospace, Menlo, monospace`;
    ctx.fillText(formatLong(this.positionMs), sX + 12, dY + 42);

    // Format
    ctx.fillStyle = "#6c6c70";
    ctx.font = `500 10px ${this.font}`;
    ctx.fillText(`${track.format} · ${track.album}`, sX + 12, dY + 66);

    // Dual VU meters (L/R 16 segments)
    const mod = isPlaying ? 0.54 + Math.sin(this.positionMs / 360) * 0.34 : 0;
    const leftLvl = isPlaying ? Math.min(0.88, Math.max(0.2, mod)) : 0.08;
    const rightLvl = isPlaying ? Math.min(1, Math.max(0.08, 1 - mod * 0.75)) : 0.06;
    const levels: Array<[string, number, string]> = [
      ["L", leftLvl, isPlaying ? "-7dB" : "-∞"],
      ["R", rightLvl, isPlaying ? "-12dB" : "-∞"],
    ];
    levels.forEach(([chLabel, val, dbStr], idx) => {
      const ly = dY + 86 + idx * 18;
      ctx.fillStyle = "#6c6c70";
      ctx.font = `500 9px ${this.font}`;
      ctx.fillText(chLabel, sX + 12, ly + 4);
      const trackX = sX + 24;
      const trackW = sW - 60;
      roundRectPath(ctx, trackX, ly, trackW, 8, 2);
      ctx.fillStyle = "#c8c8ce";
      ctx.fill();
      const segW = (trackW - 17) / 16;
      const lit = Math.floor(16 * val);
      for (let s = 0; s < 16; s += 1) {
        ctx.fillStyle = s < lit ? (s >= 13 ? "#e53935" : s >= 10 ? "#ffc107" : "#4caf50") : "#b0b0b6";
        ctx.fillRect(trackX + 1 + s * (segW + 1), ly + 1, segW, 6);
      }
      ctx.fillStyle = "#6c6c70";
      ctx.font = `500 8px ui-monospace, Menlo, monospace`;
      ctx.fillText(dbStr, trackX + trackW + 5, ly + 4);
    });
    ctx.restore();

    // 4. STOP & REC/PAUSE Neomorphic Buttons (cx: 591.2)
    ctx.textBaseline = "middle";
    this.drawNeoDisc(591.2, 225.6, 27.74, false);
    ctx.fillStyle = "#2c2c30";
    roundRectPath(ctx, 591.2 - 4.5, 225.6 - 4.5, 9, 9, 1.5);
    ctx.fill();
    ctx.fillStyle = "#6c6c70";
    ctx.font = `500 9px ${this.font}`;
    ctx.textAlign = "center";
    ctx.fillText("STOP", 591.2, 261);

    this.drawNeoDisc(591.2, 295.2, 27.74, !isPlaying);
    if (isPlaying) {
      ctx.fillStyle = "#2c2c30";
      roundRectPath(ctx, 591.2 - 5, 295.2 - 5.5, 3.5, 11, 1);
      ctx.fill();
      roundRectPath(ctx, 591.2 + 1.5, 295.2 - 5.5, 3.5, 11, 1);
      ctx.fill();
    } else {
      ctx.fillStyle = WAVE_RED;
      ctx.beginPath();
      ctx.arc(591.2, 295.2, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#6c6c70";
    ctx.fillText("REC/PAUSE", 591.2, 330.5);

    // 5. Right Transport Wheel (cx: 735.34, cy: 260.4, r: 88.44)
    this.drawNeoDisc(735.34, 260.4, 88.44, false);
    this.drawNeoDisc(735.34, 260.4, 30.07, false);

    ctx.fillStyle = "#2c2c30";
    ctx.font = `600 12px ${this.font}`;
    ctx.fillText("▲", 735.34, 260.4 - 61);
    ctx.fillText("▼", 735.34, 260.4 + 61);
    ctx.fillText("⏮", 735.34 - 61, 260.4);
    ctx.fillText("⏭", 735.34 + 61, 260.4);
    if (isPlaying) {
      roundRectPath(ctx, 735.34 - 5.5, 260.4 - 6.5, 3.8, 13, 1);
      ctx.fill();
      roundRectPath(ctx, 735.34 + 1.7, 260.4 - 6.5, 3.8, 13, 1);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(735.34 - 4.5, 260.4 - 7);
      ctx.lineTo(735.34 + 7, 260.4);
      ctx.lineTo(735.34 - 4.5, 260.4 + 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.textAlign = "left";

    ctx.restore();
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.disposed = true;
    this.texture.dispose();
  }
}
