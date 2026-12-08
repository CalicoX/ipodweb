/* ============================================================================
 * Section 04 isometric line art — minimal blueprint geometry
 *
 * One 30° isometric projection, pure hairline strokes, zero fills or masks.
 * Every primitive emits single-contour paths (one M per path) so SVG
 * getTotalLength() and GSAP eased line-trim animations work seamlessly.
 *
 * Roles:
 *   ground — blueprint construction guides, axes & crosshairs (16% white, 0.55px)
 *   base   — primary object geometry (50% white, 0.75px)
 *   accent — semantic feature highlight (96% white, 0.95px)
 *   float  — elements animated continuously by GSAP (e.g. download arrow)
 *
 * Pure module (no React) so it can be rendered outside Next for previews.
 * ========================================================================== */

export type IsoRole = "ground" | "base" | "accent";
export type IsoItem = { d: string; role: IsoRole };
export type IsoDot = { x: number; y: number; r: number };

export type BentoSvgSpec = {
  viewBox: string;
  items: IsoItem[];
  float: IsoItem[];
  dots: IsoDot[];
};

type V2 = [number, number];
type V3 = [number, number, number];
type RawStroke = { pts: V2[]; close: boolean; role: IsoRole };
type RawDot = { p: V2; r: number };

type RoundRectSpec = {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z: number;
  r: number;
};

const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;
const RAD = Math.PI / 180;

const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

function proj([x, y, z]: V3): V2 {
  return [(x - y) * C30, (x + y) * S30 - z];
}

function dedupe(pts: V2[]): V2[] {
  const out: V2[] = [];
  for (const p of pts) {
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.02) {
      out.push(p);
    }
  }
  return out;
}

function arcXY(cx: number, cy: number, z: number, r: number, a0: number, a1: number, steps = 32): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (a0 + ((a1 - a0) * i) / steps) * RAD;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]);
  }
  return pts;
}

function arcXZ(cx: number, y: number, cz: number, r: number, a0: number, a1: number, steps = 28): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (a0 + ((a1 - a0) * i) / steps) * RAD;
    pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
  }
  return pts;
}

function roundRectXY(x0: number, x1: number, y0: number, y1: number, z: number, r: number, seg = 8): V3[] {
  const k = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
  if (k < 0.05) {
    return [
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
    ];
  }
  return [
    ...arcXY(x1 - k, y0 + k, z, k, -90, 0, seg),
    ...arcXY(x1 - k, y1 - k, z, k, 0, 90, seg),
    ...arcXY(x0 + k, y1 - k, z, k, 90, 180, seg),
    ...arcXY(x0 + k, y0 + k, z, k, 180, 270, seg),
  ];
}

function roundRectXZ(x0: number, x1: number, y: number, z0: number, z1: number, r: number, seg = 8): V3[] {
  const k = Math.max(0, Math.min(r, (x1 - x0) / 2, (z1 - z0) / 2));
  if (k < 0.05) {
    return [
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
    ];
  }
  return [
    ...arcXZ(x1 - k, y, z1 - k, k, 0, 90, seg),
    ...arcXZ(x0 + k, y, z1 - k, k, 90, 180, seg),
    ...arcXZ(x0 + k, y, z0 + k, k, 180, 270, seg),
    ...arcXZ(x1 - k, y, z0 + k, k, 270, 360, seg),
  ];
}

function sdRoundRect(u: number, v: number, rect: RoundRectSpec): number {
  const k = Math.max(0, Math.min(rect.r, (rect.x1 - rect.x0) / 2, (rect.y1 - rect.y0) / 2));
  const cx = (rect.x0 + rect.x1) / 2;
  const cy = (rect.y0 + rect.y1) / 2;
  const hx = (rect.x1 - rect.x0) / 2 - k;
  const hy = (rect.y1 - rect.y0) / 2 - k;
  const dx = Math.abs(u - cx) - hx;
  const dy = Math.abs(v - cy) - hy;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - k;
}

/**
 * Clips a closed horizontal 3D polyline against an upper horizontal rounded
 * rectangle in exact isometric projection.
 */
function clipLoopAgainstRect(pts: V3[], blocker: RoundRectSpec): V3[][] {
  const n = pts.length;
  if (n < 2) return [];
  const dz = blocker.z - pts[0][2];
  const sdAt = (p: V3) => sdRoundRect(p[0] + dz, p[1] + dz, blocker);
  const lerpP = (a: V3, b: V3, t: number): V3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  const bisect = (a: V3, b: V3, visA: boolean): V3 => {
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 18; k += 1) {
      const mid = (lo + hi) / 2;
      const visM = sdAt(lerpP(a, b, mid)) >= -0.02;
      if (visM === visA) lo = mid;
      else hi = mid;
    }
    return lerpP(a, b, (lo + hi) / 2);
  };

  const dense: V3[] = [];
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const subs = Math.max(1, Math.ceil(dist / 2.5));
    for (let j = 0; j < subs; j += 1) {
      dense.push(lerpP(a, b, j / subs));
    }
  }

  const m = dense.length;
  const vis = dense.map((p) => sdAt(p) >= -0.02);
  if (vis.every(Boolean)) return [dense];
  if (vis.every((v) => !v)) return [];

  const startIdx = vis.findIndex((v) => !v);
  const runs: V3[][] = [];
  let cur: V3[] | null = null;

  for (let step = 0; step < m; step += 1) {
    const i = (startIdx + step) % m;
    const j = (i + 1) % m;
    const pA = dense[i];
    const pB = dense[j];
    const vA = vis[i];
    const vB = vis[j];

    if (vA) {
      if (!cur) cur = [pA];
      else cur.push(pA);
      if (!vB) {
        cur.push(bisect(pA, pB, true));
        runs.push(cur);
        cur = null;
      }
    } else if (vB) {
      cur = [bisect(pA, pB, false)];
    }
  }
  if (cur && cur.length > 1) runs.push(cur);
  return runs;
}

class Scene {
  private strokes: RawStroke[] = [];
  private floats: RawStroke[] = [];
  private dotList: RawDot[] = [];

  line(pts: V3[], role: IsoRole = "base", close = false) {
    const mapped = dedupe(pts.map(proj));
    if (mapped.length >= 2) {
      this.strokes.push({ pts: mapped, close, role });
    }
    return this;
  }

  floatLine(pts: V3[], role: IsoRole = "accent", close = false) {
    const mapped = dedupe(pts.map(proj));
    if (mapped.length >= 2) {
      this.floats.push({ pts: mapped, close, role });
    }
    return this;
  }

  /** Isometric blueprint registration crosshair (+) on the xy plane. */
  cross(x: number, y: number, z = 0, s = 3.5) {
    this.line([[x - s, y, z], [x + s, y, z]], "ground");
    this.line([[x, y - s, z], [x, y + s, z]], "ground");
    return this;
  }

  dot(p: V3, r = 2.2) {
    this.dotList.push({ p: proj(p), r });
    return this;
  }

  /** Rounded slab on the ground plane, emitting separate continuous edge paths. */
  slab(x0: number, x1: number, y0: number, y1: number, z: number, dz: number, r: number, role: IsoRole = "base") {
    const k = Math.max(0, Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2));
    this.line(roundRectXY(x0, x1, y0, y1, z + dz, k), role, true);
    if (dz <= 0) return this;

    const foot: V3[] =
      k < 0.05
        ? [
            [x1, y0, z],
            [x1, y1, z],
            [x0, y1, z],
          ]
        : [
            ...arcXY(x1 - k, y0 + k, z, k, -45, 0, 5),
            ...arcXY(x1 - k, y1 - k, z, k, 0, 90, 8),
            ...arcXY(x0 + k, y1 - k, z, k, 90, 135, 5),
          ];

    const rightBot = foot[0];
    const leftBot = foot[foot.length - 1];
    this.line(foot, role, false);
    this.line([rightBot, [rightBot[0], rightBot[1], z + dz]], role, false);
    this.line([leftBot, [leftBot[0], leftBot[1], z + dz]], role, false);
    return this;
  }

  /** Upright rounded slab on the xz plane (faces viewer's front-left). */
  uprightSlab(
    x0: number,
    x1: number,
    yFront: number,
    depth: number,
    z0: number,
    z1: number,
    r: number,
    role: IsoRole = "base",
  ) {
    const k = Math.max(0, Math.min(r, (x1 - x0) / 2, (z1 - z0) / 2));
    this.line(roundRectXZ(x0, x1, yFront, z0, z1, k), role, true);
    if (depth <= 0) return this;
    const yBack = yFront - depth;

    const backRim: V3[] =
      k < 0.05
        ? [
            [x0, yBack, z1],
            [x1, yBack, z1],
            [x1, yBack, z0],
          ]
        : [
            ...arcXZ(x0 + k, yBack, z1 - k, k, 135, 90, 5),
            ...arcXZ(x1 - k, yBack, z1 - k, k, 90, 0, 8),
            ...arcXZ(x1 - k, yBack, z0 + k, k, 0, -45, 5),
          ];

    const topLeftPt = backRim[0];
    const botRightPt = backRim[backRim.length - 1];
    this.line(backRim, role, false);
    this.line([[topLeftPt[0], yFront, topLeftPt[2]], topLeftPt], role, false);
    this.line([[botRightPt[0], yFront, botRightPt[2]], botRightPt], role, false);
    return this;
  }

  finalize(targetW: number, targetH: number, pad = 16): BentoSvgSpec {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const expand = ([x, y]: V2) => {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    };

    this.strokes.forEach((s) => s.pts.forEach(expand));
    this.floats.forEach((s) => s.pts.forEach(expand));
    this.dotList.forEach((d) => expand(d.p));

    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);
    const k = Math.min((targetW - pad * 2) / spanX, (targetH - pad * 2) / spanY);
    const ox = (targetW - spanX * k) / 2 - minX * k;
    const oy = (targetH - spanY * k) / 2 - minY * k;

    const toPath = (pts: V2[], close: boolean) => {
      const mapped = pts
        .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${fmt(x * k + ox)} ${fmt(y * k + oy)}`)
        .join(" ");
      return close ? `${mapped} Z` : mapped;
    };

    return {
      viewBox: `0 0 ${targetW} ${targetH}`,
      items: this.strokes.map((s) => ({ d: toPath(s.pts, s.close), role: s.role })),
      float: this.floats.map((s) => ({ d: toPath(s.pts, s.close), role: s.role })),
      dots: this.dotList.map((d) => ({
        x: Math.round((d.p[0] * k + ox) * 10) / 10,
        y: Math.round((d.p[1] * k + oy) * 10) / 10,
        r: d.r,
      })),
    };
  }
}

/* ============================================================================
 * 01 — FLAC · ALAC: Stacked music format sheets (♫) → decoder → lossless wave
 * ========================================================================== */
export function buildIsoDecoderSpec(): BentoSvgSpec {
  const s = new Scene();

  // Left: 3 stacked format cards, clipped cleanly with zero masks.
  const deckX0 = 0;
  const deckX1 = 64;
  const deckY0 = 0;
  const deckY1 = 64;
  const deckR = 8;

  for (const z of [0, 12]) {
    const loop = roundRectXY(deckX0, deckX1, deckY0, deckY1, z, deckR, 10);
    clipLoopAgainstRect(loop, {
      x0: deckX0,
      x1: deckX1,
      y0: deckY0,
      y1: deckY1,
      z: z + 12,
      r: deckR,
    }).forEach((run) => s.line(run, "base", false));
  }

  // Top format card
  const zTop = 24;
  s.line(roundRectXY(deckX0, deckX1, deckY0, deckY1, zTop, deckR, 10), "base", true);

  // Isometric beamed musical note (♫) on the top format card
  s.line(arcXY(28, 41, zTop, 3.8, 0, 360, 20), "accent", true);
  s.line(arcXY(41, 28, zTop, 3.8, 0, 360, 20), "accent", true);
  // Two stems rising along the (-1, -1) isometric vertical on the sheet + top beam
  s.line([[30.7, 38.3, zTop], [18.5, 26.1, zTop]], "accent");
  s.line([[43.7, 25.3, zTop], [31.5, 13.1, zTop]], "accent");
  s.line([[18.5, 26.1, zTop], [31.5, 13.1, zTop]], "accent");
  s.line([[21.2, 28.8, zTop], [34.2, 15.8, zTop]], "accent");

  // Blueprint extension lines around the deck (at zTop outside the top sheet)
  s.line([[-14, 32, zTop], [0, 32, zTop]], "ground");
  s.line([[32, -14, zTop], [32, 0, zTop]], "ground");

  // Center: Minimalist decoder chip
  const cx0 = 106;
  const cx1 = 158;
  const cy0 = -62;
  const cy1 = -10;
  s.slab(cx0, cx1, cy0, cy1, 0, 10, 6, "base");
  s.line(roundRectXY(cx0 + 14, cx1 - 14, cy0 + 14, cy1 - 14, 10, 3), "accent", true);
  s.cross((cx0 + cx1) / 2, (cy0 + cy1) / 2, 10, 3);

  // Single clean blueprint axis from format deck → decoder chip
  s.line([
    [64, 32, 5],
    [132, 32, 5],
    [132, cy1, 5],
  ], "base");

  // Right: Output bus → lossless waveform with blueprint amplitude rails
  const wx = 192;
  const wy0 = -36;
  const wy1 = -196;
  const wzBase = 16;
  s.line([
    [cx1, wy0, 5],
    [wx, wy0, 5],
    [wx, wy0, wzBase],
  ], "base");

  // Blueprint zero-crossing axis & vertical range ticks
  s.line([[wx, wy0, wzBase], [wx, wy1, wzBase]], "ground");
  s.line([[wx, wy0, wzBase - 24], [wx, wy0, wzBase + 24]], "ground");
  s.line([[wx, wy1, wzBase - 24], [wx, wy1, wzBase + 24]], "ground");

  // Continuous lossless sine envelope
  const wave: V3[] = [];
  const N = 128;
  for (let i = 0; i <= N; i += 1) {
    const t = i / N;
    const env = Math.sin(Math.PI * t) ** 1.15;
    const mod = 0.65 + 0.35 * Math.sin(t * 10);
    const amp = 32 * env * mod;
    wave.push([wx, wy0 + (wy1 - wy0) * t, wzBase + Math.sin(t * Math.PI * 7.5) * amp]);
  }
  s.line(wave, "accent");
  s.dot([wx, wy1, wzBase], 2.0);

  return s.finalize(540, 195, 16);
}

/* ============================================================================
 * 02 — 10° atan2: Clean Click Wheel polar angle sweep & menu highlight
 * ========================================================================== */
export function buildIsoWheelSpec(): BentoSvgSpec {
  const s = new Scene();

  // Isometric iPod Classic body
  const bx0 = -74;
  const bx1 = 74;
  const by0 = -120;
  const by1 = 110;
  const zFace = 9;
  s.slab(bx0, bx1, by0, by1, 0, zFace, 18, "base");

  // Blueprint extension ticks outside the chassis along the isometric axes
  s.line([[bx0 - 14, 0, zFace], [bx0, 0, zFace]], "ground");
  s.line([[bx1, 0, 0], [bx1 + 14, 0, 0]], "ground");
  s.line([[0, by0 - 14, zFace], [0, by0, zFace]], "ground");
  s.line([[0, by1, 0], [0, by1 + 14, 0]], "ground");

  // Upper screen frame (flush on zFace)
  s.line(roundRectXY(-56, 56, -104, -20, zFace, 7), "base", true);

  // Clean menu rows inside screen: 1 highlighted pill + 2 muted rows
  s.line([[-44, -88, zFace], [22, -88, zFace]], "ground");
  s.line(roundRectXY(-46, 46, -72, -56, zFace, 3.5), "accent", true);
  s.line([[-44, -38, zFace], [16, -38, zFace]], "ground");

  // Click Wheel on lower half — pure flat outer & inner rings (no extra 3D rim clutter)
  const wCy = 46;
  const wR = 52;
  const cR = 18;
  s.line(arcXY(0, wCy, zFace, wR, 0, 360, 64), "base", true);
  s.line(arcXY(0, wCy, zFace, cR, 0, 360, 44), "base", true);
  s.cross(0, wCy, zFace, 3.5);

  // 10° atan2 polar sweep along the front arc (20° to 70°)
  const a0 = 20;
  const a1 = 70;
  const rMid = 35;
  const polar = (a: number, r: number): V3 => [
    Math.cos(a * RAD) * r,
    wCy + Math.sin(a * RAD) * r,
    zFace,
  ];

  // Subtle blueprint angle rays from center button to outer rim
  s.line([polar(a0, cR), polar(a0, wR)], "ground");
  s.line([polar(a1, cR), polar(a1, wR)], "ground");

  // Swept finger arc + 10° tick marks + touch dot
  s.line(arcXY(0, wCy, zFace, rMid, a0, a1, 28), "accent");
  for (let a = a0; a <= a1; a += 10) {
    s.line([polar(a, rMid - 4.5), polar(a, rMid + 4.5)], "accent");
  }
  s.dot(polar(a1, rMid), 2.6);

  return s.finalize(380, 370, 26);
}

/* ============================================================================
 * 03 — Media3: Minimalist lock-screen player phone → clean headphones on desk
 * ========================================================================== */
export function buildIsoMedia3Spec(): BentoSvgSpec {
  const s = new Scene();

  // Left: Clean isometric phone with Lock-Screen play glyph & progress bar directly on screen
  const px0 = -56;
  const px1 = 8;
  const py0 = -52;
  const py1 = 56;
  const pz = 6;
  s.slab(px0, px1, py0, py1, 0, pz, 10, "base");
  s.line(roundRectXY(px0 + 7, px1 - 7, py0 + 8, py1 - 8, pz, 5), "ground", true);

  // Centered Play triangle (▶) and progress bar on the phone screen
  s.line([
    [-30, -14, pz],
    [-30, 6, pz],
    [-12, -4, pz],
  ], "accent", true);
  s.line([[-38, 24, pz], [-10, 24, pz]], "ground");
  s.line([[-38, 24, pz], [-20, 24, pz]], "accent");

  // Right: Clean headphones lying flat on the same xy desk plane
  const hCx = 78;
  const hCy = -6;
  const hTop = 5;
  // Headband C-arc stops cleanly at the back edge of both earcups
  s.line(arcXY(hCx, hCy, hTop, 25, 165, 377, 36), "accent");
  s.line(arcXY(hCx, hCy, hTop, 21.5, 166, 379, 32), "base");
  // Left & right earcup capsules at the two ends of the headband
  s.slab(hCx - 30, hCx - 16, hCy + 8, hCy + 30, 0, hTop, 6, "base");
  s.slab(hCx + 16, hCx + 30, hCy + 8, hCy + 30, 0, hTop, 6, "base");

  // Single smooth curved audio cable from phone bottom edge to left earcup front edge
  const cable: V3[] = [];
  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    cable.push([
      px1 + (hCx - 23 - px1) * t,
      36 + (hCy + 30 - 36) * t + Math.sin(t * Math.PI) * 16,
      2,
    ]);
  }
  s.line(cable, "base");

  // Blueprint datum extensions
  s.line([[px0 - 12, 2, pz], [px0, 2, pz]], "ground");
  s.cross(hCx, hCy + 4, 0, 3.5);

  return s.finalize(300, 195, 18);
}

/* ============================================================================
 * 04 — Wi-Fi :8080: Home NAS tower → wireless transfer arc → Phone library
 * ========================================================================== */
export function buildIsoNasSpec(): BentoSvgSpec {
  const s = new Scene();

  // Left: Minimalist NAS tower with 2 single-line bay dividers
  s.slab(0, 40, 0, 40, 0, 58, 4, "base");
  s.line([[9, 40, 20], [31, 40, 20]], "base");
  s.line([[9, 40, 34], [31, 40, 34]], "base");
  s.dot([30, 40, 46], 1.7);

  // Right: Phone lying flat with track lines
  s.slab(82, 124, -30, 30, 0, 5, 7, "base");
  s.line([[92, 6, 5], [114, 6, 5]], "accent");
  s.line([[92, 15, 5], [108, 15, 5]], "ground");

  // Blueprint floor projection line between NAS and Phone
  s.line([[40, 20, 0], [82, 0, 0]], "ground");

  // Parabolic wireless transfer arc
  const arc: V3[] = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    arc.push([20 + t * 83, 20 - t * 28, 58 * (1 - t) + 5 * t + Math.sin(t * Math.PI) * 36]);
  }
  s.line(arc, "accent");
  s.dot([20, 20, 58], 1.8);
  s.dot([103, -8, 5], 1.8);

  // Minimalist 2-arc Wi-Fi mark above the stream
  const wx = 80;
  const wy = -20;
  const wz = 42;
  s.line(arcXZ(wx, wy, wz, 9, 40, 140, 16), "accent");
  s.line(arcXZ(wx, wy, wz, 16, 40, 140, 18), "accent");
  s.dot([wx, wy, wz], 1.7);

  return s.finalize(225, 195, 16);
}

/* ============================================================================
 * 05 — 60 fps: Three minimal single-line game frames on a blueprint baseline
 * ========================================================================== */
export function buildIsoArcadeSpec(): BentoSvgSpec {
  const s = new Scene();

  // Three flat single-contour upright game frames (no 3D extrusion clutter)
  const screens = [
    { x0: 0, x1: 52, y: 36 },
    { x0: 68, x1: 120, y: 0 },
    { x0: 136, x1: 188, y: -36 },
  ];

  // Blueprint alignment rail underneath the 3 game frames
  s.line([[-14, 36, 4], [202, -36, 4]], "ground");

  screens.forEach(({ x0, x1, y }) => {
    s.line(roundRectXZ(x0, x1, y, 10, 84, 5), "base", true);
  });

  // Frame 1 — Brick Breaker (2 brick pills, paddle bar, V-bounce + ball dot)
  const s1 = screens[0];
  s.line(roundRectXZ(s1.x0 + 9, s1.x0 + 23, s1.y, 67, 73, 1.5), "base", true);
  s.line(roundRectXZ(s1.x0 + 29, s1.x0 + 43, s1.y, 67, 73, 1.5), "accent", true);
  s.line([[s1.x0 + 16, s1.y, 20], [s1.x0 + 36, s1.y, 20]], "base");
  s.line([
    [s1.x0 + 26, s1.y, 22],
    [s1.x0 + 12, s1.y, 44],
    [s1.x0 + 35, s1.y, 66],
  ], "accent");
  s.dot([s1.x0 + 21, s1.y, 53], 2.0);

  // Frame 2 — Tetris (clean T-tetromino + single bottom step line)
  const s2 = screens[1];
  s.line([
    [s2.x0 + 10, s2.y, 20],
    [s2.x0 + 26, s2.y, 20],
    [s2.x0 + 26, s2.y, 27],
    [s2.x0 + 42, s2.y, 27],
  ], "base");
  s.line([
    [s2.x0 + 14, s2.y, 64],
    [s2.x0 + 38, s2.y, 64],
    [s2.x0 + 38, s2.y, 56],
    [s2.x0 + 30, s2.y, 56],
    [s2.x0 + 30, s2.y, 48],
    [s2.x0 + 22, s2.y, 48],
    [s2.x0 + 22, s2.y, 56],
    [s2.x0 + 14, s2.y, 56],
  ], "accent", true);

  // Frame 3 — Flappy Bird (simple top/bottom pipe U-lines + flight curve + dot)
  const s3 = screens[2];
  s.line([
    [s3.x0 + 24, s3.y, 84],
    [s3.x0 + 24, s3.y, 58],
    [s3.x0 + 36, s3.y, 58],
    [s3.x0 + 36, s3.y, 84],
  ], "base");
  s.line([
    [s3.x0 + 24, s3.y, 10],
    [s3.x0 + 24, s3.y, 34],
    [s3.x0 + 36, s3.y, 34],
    [s3.x0 + 36, s3.y, 10],
  ], "base");
  const flight: V3[] = [];
  for (let i = 0; i <= 20; i += 1) {
    const t = i / 20;
    flight.push([s3.x0 + 9 + t * 34, s3.y, 45 + Math.sin(t * Math.PI * 1.5) * 6]);
  }
  s.line(flight, "accent");
  s.dot([s3.x0 + 16, s3.y, 48], 2.1);

  return s.finalize(460, 195, 16);
}

/* ============================================================================
 * 06 — HMAC-SHA256: Clean upright padlock + update plate with GSAP bobbing arrow
 * ========================================================================== */
export function buildIsoHmacSpec(): BentoSvgSpec {
  const s = new Scene();

  // Left: Upright isometric security padlock (shackle sits cleanly atop yBack, zero crossings)
  const lx0 = 0;
  const lx1 = 40;
  const lyFront = 15;
  const lDepth = 8;
  const lzTop = 42;
  const shCx = 20;
  const shY = lyFront - lDepth;

  s.uprightSlab(lx0, lx1, lyFront, lDepth, 0, lzTop, 7, "base");
  s.line(arcXZ(shCx, shY, lzTop, 12, 0, 180, 28), "base");
  s.line(arcXZ(shCx, shY, lzTop, 7.5, 0, 180, 22), "base");

  // Front verification emblem with check mark
  s.line(arcXZ(shCx, lyFront, 21, 10, 0, 360, 32), "base", true);
  s.line([
    [15, lyFront, 21],
    [18.8, lyFront, 16.8],
    [26.5, lyFront, 25.5],
  ], "accent");

  // Straight blueprint axis connecting padlock to update plate
  s.line([[lx1 + 2, 11, 3], [96, 11, 3]], "ground");
  s.line([[164, 11, 3], [178, 11, 3]], "ground");

  // Right: Single clean app update plate (no floating second box or stilts)
  const ax0 = 96;
  const ax1 = 164;
  const ay0 = -23;
  const ay1 = 45;
  const az = 6;
  s.slab(ax0, ax1, ay0, ay1, 0, az, 9, "base");
  s.line(roundRectXY(ax0 + 9, ax1 - 9, ay0 + 9, ay1 - 9, az, 4), "ground", true);

  // Blueprint target crosshair + vertical guide on the app plate directly below the download arrow
  const arrowX = (ax0 + ax1) / 2;
  const arrowY = (ay0 + ay1) / 2;
  s.cross(arrowX, arrowY, az, 4.5);
  s.line([[arrowX, arrowY, az], [arrowX, arrowY, 34]], "ground");

  // Download arrow (↓) placed in spec.float so GSAP moves it smoothly up and down
  s.floatLine([
    [arrowX, arrowY, 84],
    [arrowX, arrowY, 46],
  ], "accent");
  s.floatLine([
    [arrowX - 9, arrowY, 56],
    [arrowX, arrowY, 46],
    [arrowX + 9, arrowY, 56],
  ], "accent");

  return s.finalize(460, 195, 16);
}
