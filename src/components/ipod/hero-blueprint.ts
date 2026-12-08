/* ============================================================================
 * Hero CAD Blueprints — 1:1 Front/Side/Module Technical Drafting Sheets
 *
 * Faithful monochrome dark-charcoal CAD blueprints matching the exact UI and
 * Pixel 9 Pro hardware proportions (no blue tint — pure white/grey hairlines
 * over dark charcoal graph paper).
 *
 * Portrait (0°):  402 × 874 MenuClassic split menu + Click Wheel + Side View
 *                 + Click Wheel 10° polar detail + Bottom Profile (8.2 mm)
 * Landscape (90°): 874 × 402 RadioLand 280-seg waveform + 64 ruler ticks + 4×12
 *                 speaker grille + Dual LCD VU + STOP/REC + Transport Wheel
 *                 + Top Profile + Waveform & Transport Wheel detail callouts
 * ========================================================================== */

export type BlueprintStrokeKind = "grid" | "axis" | "frame" | "ui" | "accent" | "dim";

export type BlueprintPath = {
  d: string;
  kind: BlueprintStrokeKind;
};

export type BlueprintLabel = {
  x: number;
  y: number;
  text: string;
  align?: "start" | "middle" | "end";
  size?: number;
  rotate?: number;
  tone?: "muted" | "bright";
};

export type HeroBlueprintSheet = {
  viewBox: string;
  paths: BlueprintPath[];
  dots: Array<{ x: number; y: number; r: number; dim?: boolean }>;
  labels: BlueprintLabel[];
};

const RAD = Math.PI / 180;
const fmt = (n: number) => (Math.round(n * 10) / 10).toString();

function poly(pts: Array<[number, number]>, close = false): string {
  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${fmt(x)} ${fmt(y)}`).join(" ");
  return close ? `${d} Z` : d;
}

function roundRect(x: number, y: number, w: number, h: number, r: number, seg = 7): string {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  if (k < 0.05) {
    return poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      true,
    );
  }
  const arc = (cx: number, cy: number, a0: number, a1: number) => {
    const out: Array<[number, number]> = [];
    for (let i = 0; i <= seg; i += 1) {
      const a = (a0 + ((a1 - a0) * i) / seg) * RAD;
      out.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]);
    }
    return out;
  };
  return poly(
    [
      ...arc(x + w - k, y + k, -90, 0),
      ...arc(x + w - k, y + h - k, 0, 90),
      ...arc(x + k, y + h - k, 90, 180),
      ...arc(x + k, y + k, 180, 270),
    ],
    true,
  );
}

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number, steps = 36): string {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = (a0 + ((a1 - a0) * i) / steps) * RAD;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return poly(pts, Math.abs(a1 - a0) >= 359.9);
}

function circlePath(cx: number, cy: number, r: number, steps = 40): string {
  return arcPath(cx, cy, r, 0, 360, steps);
}

class BlueprintBuilder {
  paths: BlueprintPath[] = [];
  dots: Array<{ x: number; y: number; r: number; dim?: boolean }> = [];
  labels: BlueprintLabel[] = [];

  add(d: string, kind: BlueprintStrokeKind) {
    this.paths.push({ d, kind });
    return this;
  }

  cross(cx: number, cy: number, s = 4, kind: BlueprintStrokeKind = "axis") {
    this.add(poly([[cx - s, cy], [cx + s, cy]]), kind);
    this.add(poly([[cx, cy - s], [cx, cy + s]]), kind);
    return this;
  }

  /** Horizontal CAD dimension line with extension ticks and crisp arrow chevrons. */
  dimH(x0: number, x1: number, y: number, extFromY: number, text: string, above = true) {
    const dir = y < extFromY ? -1 : 1;
    const span = x1 - x0;
    this.add(poly([[x0, extFromY], [x0, y + dir * 4]]), "dim");
    this.add(poly([[x1, extFromY], [x1, y + dir * 4]]), "dim");
    if (span < 34) {
      // Narrow feature: external inward-pointing arrows like standard CAD sheets
      this.add(poly([[x0 - 12, y], [x0, y]]), "dim");
      this.add(poly([[x1, y], [x1 + 12, y]]), "dim");
      this.add(poly([[x0 - 5, y - 2.3], [x0, y], [x0 - 5, y + 2.3]]), "dim");
      this.add(poly([[x1 + 5, y - 2.3], [x1, y], [x1 + 5, y + 2.3]]), "dim");
    } else {
      this.add(poly([[x0, y], [x1, y]]), "dim");
      this.add(poly([[x0 + 5, y - 2.3], [x0, y], [x0 + 5, y + 2.3]]), "dim");
      this.add(poly([[x1 - 5, y - 2.3], [x1, y], [x1 - 5, y + 2.3]]), "dim");
    }
    this.labels.push({
      x: (x0 + x1) / 2,
      y: above ? y - 6 : y + 12,
      text,
      align: "middle",
      size: 8.5,
      tone: "bright",
    });
    return this;
  }

  /** Vertical CAD dimension line with extension ticks, arrows and label. */
  dimV(y0: number, y1: number, x: number, extFromX: number, text: string, left = true) {
    const dir = x < extFromX ? -1 : 1;
    const span = y1 - y0;
    this.add(poly([[extFromX, y0], [x + dir * 4, y0]]), "dim");
    this.add(poly([[extFromX, y1], [x + dir * 4, y1]]), "dim");
    if (span < 34) {
      // Narrow feature (e.g. 8.2 mm thickness): external arrows + horizontal label beside gap
      this.add(poly([[x, y0 - 11], [x, y0]]), "dim");
      this.add(poly([[x, y1], [x, y1 + 11]]), "dim");
      this.add(poly([[x - 2.3, y0 - 5], [x, y0], [x + 2.3, y0 - 5]]), "dim");
      this.add(poly([[x - 2.3, y1 + 5], [x, y1], [x + 2.3, y1 + 5]]), "dim");
      this.labels.push({
        x: left ? x - 8 : x + 8,
        y: (y0 + y1) / 2 + 3,
        text,
        align: left ? "end" : "start",
        size: 8.5,
        tone: "bright",
      });
    } else {
      this.add(poly([[x, y0], [x, y1]]), "dim");
      this.add(poly([[x - 2.3, y0 + 5], [x, y0], [x + 2.3, y0 + 5]]), "dim");
      this.add(poly([[x - 2.3, y1 - 5], [x, y1], [x + 2.3, y1 - 5]]), "dim");
      this.labels.push({
        x: left ? x - 8 : x + 11,
        y: (y0 + y1) / 2,
        text,
        align: "middle",
        size: 8.5,
        rotate: -90,
        tone: "bright",
      });
    }
    return this;
  }

  /** Engineering graph grid (25px step across the sheet). */
  sheetGrid(w = 1000, h = 540, step = 25) {
    for (let x = step; x < w; x += step) {
      this.add(poly([[x, 12], [x, h - 12]]), "grid");
    }
    for (let y = step; y < h; y += step) {
      this.add(poly([[16, y], [w - 16, y]]), "grid");
    }
    // Outer sheet hairline border with corner crop marks
    this.add(roundRect(22, 14, w - 44, h - 28, 6), "axis");
    return this;
  }

  titleBlock(modeLabel: string, canvasSize: string, w = 1000, compact = false) {
    if (compact) {
      this.labels.push(
        { x: 42, y: 36, text: "iPod Classic", size: 12.5, align: "start", tone: "bright" },
        { x: w - 28, y: 36, text: canvasSize, size: 9, align: "end", tone: "muted" },
      );
    } else {
      this.labels.push(
        { x: 42, y: 38, text: "iPod Classic", size: 13, align: "start", tone: "bright" },
        { x: 130, y: 38, text: `·  ${modeLabel}`, size: 9, align: "start", tone: "muted" },
        { x: 792, y: 32, text: "MODEL   :  PIXEL 9 PRO / IPOD", size: 7.5, align: "start", tone: "muted" },
        { x: 792, y: 44, text: `CANVAS  :  ${canvasSize}`, size: 7.5, align: "start", tone: "muted" },
        { x: 792, y: 56, text: "DESIGN  :  STILLPILOT", size: 7.5, align: "start", tone: "muted" },
      );
    }
    // Small wheel mark next to top-left title
    this.add(circlePath(33, 32, 4.5, 20), "ui");
    this.add(circlePath(33, 32, 1.4, 12), "accent");
    return this;
  }

  build(w = 1000, h = 540): HeroBlueprintSheet {
    return {
      viewBox: `0 0 ${w} ${h}`,
      paths: this.paths,
      dots: this.dots,
      labels: this.labels,
    };
  }
}

/* ============================================================================
 * Portrait Blueprint (0°) — 402 × 874 MenuClassic + Click Wheel + Side + Detail
 * ========================================================================== */
export function buildHeroPortraitBlueprint(compact = false): HeroBlueprintSheet {
  const b = new BlueprintBuilder();
  const sheetW = compact ? 540 : 1000;
  const sheetH = 540;
  b.sheetGrid(sheetW, sheetH, 25);
  b.titleBlock("PORTRAIT BLUEPRINT", "402 × 874 DP", sheetW, compact);

  // 1. FRONT VIEW — Dead-center at (sheetW / 2, 270) with 231.1 × 484 outer frame
  // matching the enlarged 3D Pixel 9 Pro model (0.742 × 1.554 at camZ = 3.793) 1:1.
  const fw = 231.1;
  const fh = 484;
  const fcx = sheetW / 2;
  const fcy = sheetH / 2;
  const fx = fcx - fw / 2;
  const fy = fcy - fh / 2; // 28
  const fr = 41.4;

  // Centerlines
  b.add(poly([[fx - 26, fcy], [fx + fw + 26, fcy]]), "axis");
  b.add(poly([[fcx, fy - 18], [fcx, fy + fh + 16]]), "axis");

  // Double-bezel aluminum rail + OLED glass edge + active screen bounds
  b.add(roundRect(fx, fy, fw, fh, fr, 9), "frame");
  b.add(roundRect(fx + 3.2, fy + 3.2, fw - 6.4, fh - 6.4, fr - 2.6, 8), "ui");
  b.add(roundRect(fx + 7.2, fy + 7.2, fw - 14.4, fh - 14.4, fr - 5.4, 8), "ui");

  // Tactile buttons on right rail (Power + Volume rocker)
  b.add(roundRect(fx + fw, fy + 88, 2.6, 20, 1, 3), "frame");
  b.add(roundRect(fx + fw, fy + 122, 2.6, 44, 1, 3), "frame");

  // 6 Antenna band ticks
  for (const [ax, ay, aw, ah] of [
    [fx, fy + 44, 3.2, 1.5],
    [fx + fw - 3.2, fy + 44, 3.2, 1.5],
    [fx, fy + fh - 46, 3.2, 1.5],
    [fx + fw - 3.2, fy + fh - 46, 3.2, 1.5],
  ] as const) {
    b.add(poly([[ax, ay], [ax + aw, ay]]), "ui");
    b.add(poly([[ax, ay + ah], [ax + aw, ay + ah]]), "ui");
  }

  // Earpiece slit & punch-hole camera with concentric lens ring + crosshair
  b.add(roundRect(fcx - 14, fy + 4.4, 28, 1.8, 0.9, 3), "ui");
  b.add(circlePath(fcx, fy + 16.5, 4.2, 20), "frame");
  b.add(circlePath(fcx, fy + 16.5, 2.1, 16), "ui");
  b.cross(fcx, fy + 16.5, 6, "axis");

  // Map 402 × 874 DP UI inside screen (sx..sx+sw, sy..sy+sh)
  const sx = fx + 7.2;
  const sy = fy + 7.2;
  const sw = fw - 14.4; // 171.6
  const sh = fh - 14.4; // 377.6
  const u = (dpX: number) => sx + (dpX / 402) * sw;
  const v = (dpY: number) => sy + (dpY / 874) * sh;
  const sScale = sw / 402; // ~0.4268

  // 350dp Phosphor LCD Chrome (dp 14, 92, 374, 350)
  b.add(roundRect(u(14), v(92), 374 * sScale, 350 * sScale, 5.2, 6), "frame");
  b.add(roundRect(u(25.5), v(103.5), 351 * sScale, 327 * sScale, 2.2, 4), "ui");

  // Status bar (27dp height)
  b.add(poly([[u(25.5), v(130.5)], [u(376.5), v(130.5)]]), "ui");
  b.labels.push({ x: u(34), y: v(120), text: "Pod", size: 6.5, align: "start", tone: "bright" });
  // Battery outline + cap
  b.add(roundRect(u(346), v(113), 20 * sScale, 8 * sScale, 1, 3), "ui");
  b.add(poly([[u(367), v(115)], [u(367), v(119)]]), "ui");

  // 55 / 45 Split Menu divider (dp x = 25.5 + 351 * 0.55 = 218.55)
  const splitX = u(218.55);
  b.add(poly([[splitX, v(130.5)], [splitX, v(430.5)]]), "ui");

  // 10 Menu rows on left (row 0 highlighted pill in accent, rows 1..9 hairline bars + icons)
  for (let idx = 0; idx < 10; idx += 1) {
    const ry = 135.5 + idx * 28;
    if (idx === 0) {
      b.add(roundRect(u(28.5), v(ry), (193 - 6) * sScale, 26 * sScale, 2.6, 4), "accent");
      b.add(circlePath(u(43), v(ry + 13), 2.2, 12), "accent");
      b.add(poly([[u(55), v(ry + 13)], [u(130), v(ry + 13)]]), "accent");
      // Chevron
      b.add(poly([[u(196), v(ry + 9)], [u(201), v(ry + 13)], [u(196), v(ry + 17)]]), "accent");
    } else {
      b.add(circlePath(u(42.5), v(ry + 12.5), 1.5, 10), "axis");
      const lineLen = 58 + ((idx * 19) % 46);
      b.add(poly([[u(55), v(ry + 12.5)], [u(55 + lineLen), v(ry + 12.5)]]), "ui");
    }
  }
  // Footer summary bar
  b.add(poly([[u(32), v(422)], [u(120), v(422)]]), "axis");

  // Right preview column: 96dp Album Cover + reflection box + caption baseline
  const coverSize = 96 * sScale;
  const coverX = u(218.55 + (158 - 96) / 2);
  const coverY = v(194);
  b.add(roundRect(coverX, coverY, coverSize, coverSize, 2, 4), "frame");
  // Subtle album cover diagonal framing lines
  b.add(poly([[coverX, coverY], [coverX + coverSize, coverY + coverSize]]), "axis");
  b.add(roundRect(coverX, coverY + coverSize + 1.5, coverSize, coverSize * 0.32, 1, 2), "axis");
  b.add(poly([[coverX + 8, coverY + coverSize + 19], [coverX + coverSize - 8, coverY + coverSize + 19]]), "ui");

  // Click Wheel (cx = 201, cy = 652, outerR = 161.7, holeR = 61.05)
  const wCx = u(201);
  const wCy = v(652);
  const wOuter = 161.7 * sScale; // ~69
  const wHole = 61.05 * sScale;  // ~26
  b.cross(wCx, wCy, wOuter + 6, "axis");
  b.add(circlePath(wCx, wCy, wOuter, 64), "frame");
  b.add(circlePath(wCx, wCy, wOuter - 2.2, 64), "ui");
  b.add(circlePath(wCx, wCy, wHole, 40), "frame");
  b.add(circlePath(wCx, wCy, wHole - 2, 40), "ui");
  // Quadrant labels/ticks
  const qR = 112.2 * sScale;
  b.labels.push({ x: wCx, y: wCy - qR + 2.5, text: "MENU", size: 6.2, align: "middle", tone: "muted" });
  b.add(poly([[wCx - qR - 3, wCy - 2.5], [wCx - qR - 3, wCy + 2.5]]), "ui");
  b.add(poly([[wCx - qR + 2, wCy - 2.5], [wCx - qR - 2, wCy], [wCx - qR + 2, wCy + 2.5]], true), "ui");
  b.add(poly([[wCx + qR + 3, wCy - 2.5], [wCx + qR + 3, wCy + 2.5]]), "ui");
  b.add(poly([[wCx + qR - 2, wCy - 2.5], [wCx + qR + 2, wCy], [wCx + qR - 2, wCy + 2.5]], true), "ui");
  b.add(poly([[wCx - 3, wCy + qR - 2.5], [wCx + 2, wCy + qR], [wCx - 3, wCy + qR + 2.5]], true), "ui");
  // Subtle 10° angular step ticks on lower-right rim
  for (let deg = 20; deg <= 70; deg += 10) {
    const a = deg * RAD;
    b.add(
      poly([
        [wCx + Math.cos(a) * (wOuter - 7), wCy + Math.sin(a) * (wOuter - 7)],
        [wCx + Math.cos(a) * (wOuter - 2.5), wCy + Math.sin(a) * (wOuter - 2.5)],
      ]),
      "accent",
    );
  }

  // Front View Dimensions + Caption
  b.dimH(fx, fx + fw, fy - 11, fy, "72.0 mm", true);
  b.dimV(fy, fy + fh, fx - 20, fx, "152.8 mm", true);
  b.labels.push({ x: fcx, y: fy + fh + 14, text: "FRONT VIEW", size: 8.5, align: "middle", tone: "muted" });

  // 2. SIDE VIEW (Desktop left of center x = 166, Mobile right of center x = 452 -> 8.2 mm thickness + Camera Bar)
  const svX = compact ? 452 : 166;
  const svW = 25;
  b.add(poly([[svX - 10, fcy], [svX + svW + 18, fcy]]), "axis");
  b.add(roundRect(svX, fy, svW, fh, 5.5, 5), "frame");
  b.add(poly([[svX + 5, fy + 2], [svX + 5, fy + fh - 2]]), "ui");
  b.add(poly([[svX + svW - 5, fy + 2], [svX + svW - 5, fy + fh - 2]]), "ui");
  // Camera Bar Visor bump protruding on left rear side (y: fy + 46..114)
  b.add(roundRect(svX - 9, fy + 46, 9, 68, 2.8, 4), "frame");
  b.add(roundRect(svX - 11.2, fy + 58, 2.2, 44, 0.9, 2), "ui");
  // Side buttons
  b.add(roundRect(svX + 7.5, fy + 106, 10, 24, 2, 3), "ui");
  b.add(roundRect(svX + 7.5, fy + 148, 10, 54, 2, 3), "ui");

  b.dimH(svX, svX + svW, fy - 11, fy, "8.2 mm", true);
  b.labels.push({ x: svX + svW / 2, y: fy + fh + 14, text: "SIDE VIEW", size: 8.5, align: "middle", tone: "muted" });

  if (compact) {
    return b.build(sheetW, sheetH);
  }

  // 3. RIGHT MODULE 1: CLICK WHEEL POLAR CALLOUT (cx = 816, cy = 184)
  const mCx = 816;
  const mCy = 184;
  const mR = 76;
  const mHole = 28;
  b.cross(mCx, mCy, mR + 18, "axis");
  b.add(circlePath(mCx, mCy, mR, 64), "frame");
  b.add(circlePath(mCx, mCy, mR - 5, 64), "ui");
  b.add(circlePath(mCx, mCy, mHole, 44), "frame");
  b.add(circlePath(mCx, mCy, mHole - 4, 44), "ui");

  // 10° atan2 polar sweep visualization
  const pA0 = 15;
  const pA1 = 75;
  const rSweep = 52;
  b.add(
    poly([
      [mCx + Math.cos(pA0 * RAD) * mHole, mCy + Math.sin(pA0 * RAD) * mHole],
      [mCx + Math.cos(pA0 * RAD) * (mR + 10), mCy + Math.sin(pA0 * RAD) * (mR + 10)],
    ]),
    "dim",
  );
  b.add(
    poly([
      [mCx + Math.cos(pA1 * RAD) * mHole, mCy + Math.sin(pA1 * RAD) * mHole],
      [mCx + Math.cos(pA1 * RAD) * (mR + 10), mCy + Math.sin(pA1 * RAD) * (mR + 10)],
    ]),
    "dim",
  );
  b.add(arcPath(mCx, mCy, rSweep, pA0, pA1, 24), "accent");
  for (let deg = pA0; deg <= pA1; deg += 10) {
    const a = deg * RAD;
    b.add(
      poly([
        [mCx + Math.cos(a) * (rSweep - 6), mCy + Math.sin(a) * (rSweep - 6)],
        [mCx + Math.cos(a) * (rSweep + 6), mCy + Math.sin(a) * (rSweep + 6)],
      ]),
      "accent",
    );
  }
  b.dots.push({
    x: mCx + Math.cos(pA1 * RAD) * rSweep,
    y: mCy + Math.sin(pA1 * RAD) * rSweep,
    r: 2.3,
  });
  b.dimH(mCx - mR, mCx + mR, mCy - mR - 22, mCy, "330 dp", true);
  b.labels.push(
    { x: mCx + mR + 10, y: mCy + 42, text: "10° STEP", size: 8, align: "start", tone: "bright" },
    { x: mCx, y: mCy + mR + 24, text: "CLICK WHEEL (ATAN2)", size: 8.5, align: "middle", tone: "muted" },
  );

  // 4. RIGHT MODULE 2: BOTTOM PROFILE (cx = 768, cy = 412, W = 186, H = 21)
  const bx = mCx - fw / 2;
  const by = 402;
  b.add(poly([[bx - 14, by + svW / 2], [bx + fw + 14, by + svW / 2]]), "axis");
  b.add(roundRect(bx, by, fw, svW, 5, 5), "frame");
  // USB-C port oval + speaker holes
  b.add(roundRect(mCx - 12, by + 6.5, 24, 8, 4, 4), "frame");
  b.add(roundRect(mCx - 9, by + 8.5, 18, 4, 2, 3), "ui");
  for (let i = 0; i < 4; i += 1) {
    b.add(circlePath(mCx - 28 - i * 8, by + 10.5, 1.8, 12), "ui");
    b.add(circlePath(mCx + 28 + i * 8, by + 10.5, 1.8, 12), "ui");
  }
  b.dimV(by, by + svW, bx + fw + 20, bx + fw, "8.2 mm", false);
  b.labels.push({ x: mCx, y: by + svW + 24, text: "BOTTOM VIEW", size: 8.5, align: "middle", tone: "muted" });

  return b.build(sheetW, sheetH);
}

/* ============================================================================
 * Landscape Blueprint (90°) — 874 × 402 RadioLand + Top View + Detail Modules
 * ========================================================================== */
export function buildHeroLandscapeBlueprint(compact = false): HeroBlueprintSheet {
  const b = new BlueprintBuilder();
  const sheetW = compact ? 540 : 1000;
  const sheetH = 540;
  b.sheetGrid(sheetW, sheetH, 25);
  b.titleBlock("LANDSCAPE BLUEPRINT", "874 × 402 DP", sheetW, compact);

  // 1. LANDSCAPE FRONT VIEW — Dead-center at (sheetW / 2, 270) with 600 × 286.5 (Desktop)
  // or 484 × 231.1 (Mobile) outer frame matching the enlarged 3D Radio model 1:1.
  const lw = compact ? 484 : 600;
  const lh = compact ? 231.1 : 286.5;
  const lcx = sheetW / 2;
  const lcy = sheetH / 2;
  const lx = lcx - lw / 2;
  const ly = lcy - lh / 2;
  const lr = compact ? 38 : 42.5;

  // Centerlines
  b.add(poly([[lx - 22, lcy], [lx + lw + 22, lcy]]), "axis");
  b.add(poly([[lcx, ly - 18], [lcx, ly + lh + 18]]), "axis");

  // Outer chassis double-bezel & active screen bounds
  b.add(roundRect(lx, ly, lw, lh, lr, 9), "frame");
  b.add(roundRect(lx + 3.4, ly + 3.4, lw - 6.8, lh - 6.8, lr - 2.8, 8), "ui");
  b.add(roundRect(lx + 7.5, ly + 7.5, lw - 15, lh - 15, lr - 5.5, 8), "ui");

  // Top-rail tactile buttons (Power + Volume rotated to top edge)
  b.add(roundRect(lx + 96, ly - 2.6, 22, 2.6, 1, 3), "frame");
  b.add(roundRect(lx + 132, ly - 2.6, 48, 2.6, 1, 3), "frame");

  // Antenna breaks along top/bottom rails
  for (const ax of [lx + 46, lx + lw - 46]) {
    b.add(poly([[ax, ly], [ax, ly + 3.4]]), "ui");
    b.add(poly([[ax, ly + lh - 3.4], [ax, ly + lh]]), "ui");
  }

  // Left punch-hole camera + earpiece slit (cleanly inside bezel margin, clear of speaker grille)
  b.add(roundRect(lx + 4.4, lcy - 14, 1.8, 28, 0.9, 3), "ui");
  b.add(circlePath(lx + 13.5, lcy, 3.6, 20), "frame");
  b.add(circlePath(lx + 13.5, lcy, 1.7, 16), "ui");

  // Map 874 × 402 DP RadioLand UI inside screen (sx..sx+sw, sy..sy+sh)
  const sx = lx + 7.5;
  const sy = ly + 7.5;
  const sw = lw - 15; // 407
  const sh = lh - 15; // 183
  const u = (dpX: number) => sx + (dpX / 874) * sw;
  const v = (dpY: number) => sy + (dpY / 402) * sh;
  const sX = sw / 874; // ~0.4657
  const sY = sh / 402; // ~0.4552

  // Top Waveform Glass LCD seam (dp y = 112)
  b.add(poly([[u(6), v(112)], [u(868), v(112)]]), "frame");
  // Waveform horizontal guide hairlines
  for (const frac of [0.22, 0.5, 0.78]) {
    const wy = v(8 + 76 * frac);
    b.add(poly([[u(18), wy], [u(856), wy]]), "grid");
  }
  // 280-segment waveform envelope contour
  const waveTop: Array<[number, number]> = [];
  const waveBot: Array<[number, number]> = [];
  const N = 84;
  for (let i = 0; i <= N; i += 1) {
    const t = i / N;
    const px = u(18 + t * 838);
    const amp = (8 + 26 * Math.abs(Math.sin(t * Math.PI * 5.5)) * (0.55 + 0.45 * Math.cos(t * 14))) * sY;
    const mid = v(44);
    waveTop.push([px, mid - amp]);
    waveBot.push([px, mid + amp]);
  }
  b.add(poly(waveTop), "ui");
  b.add(poly(waveBot), "ui");
  // Playhead line + top triangle (38% progress)
  const phX = u(18 + 838 * 0.38);
  b.add(poly([[phX, v(8)], [phX, v(84)]]), "accent");
  b.add(poly([[phX - 3, v(8)], [phX + 3, v(8)], [phX, v(14)]], true), "accent");
  // 32 ruler graduation ticks
  for (let i = 0; i <= 32; i += 1) {
    const tx = u(18 + (838 * i) / 32);
    const tickH = i % 8 === 0 ? 5.5 : i % 4 === 0 ? 3.8 : 2.2;
    b.add(poly([[tx, v(96)], [tx, v(96) - tickH]]), i % 8 === 0 ? "ui" : "axis");
  }

  // Left Speaker Grille (4 × 12 matrix)
  for (let row = 0; row < 12; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      b.add(circlePath(u(38 + col * 11), v(199 + row * 11), 1.15, 10), "ui");
    }
  }

  // Center Dual LCD (dp 111.3, 192.4, w 424.2, h 136)
  const lcdX = u(111.3);
  const lcdY = v(192.4);
  const lcdW = 424.2 * sX;
  const lcdH = 136 * sY;
  b.add(roundRect(lcdX, lcdY, lcdW, lcdH, 4.5, 4), "frame");
  b.add(roundRect(lcdX + 2, lcdY + 2, lcdW - 4, lcdH - 4, 3.2, 4), "ui");
  // Split left square art / right status panel
  const lcdSplit = lcdX + lcdH;
  b.add(poly([[lcdSplit, lcdY + 2], [lcdSplit, lcdY + lcdH - 2]]), "ui");
  b.add(poly([[lcdX + 8, lcdY + lcdH - 12], [lcdSplit - 8, lcdY + lcdH - 12]]), "axis");
  // Status LCD: PLAY dot, clock bar, L/R VU meter tracks
  b.dots.push({ x: lcdSplit + 9, y: lcdY + 11, r: 1.7 });
  b.add(poly([[lcdSplit + 15, lcdY + 11], [lcdSplit + 42, lcdY + 11]]), "ui");
  b.add(poly([[lcdSplit + 8, lcdY + 24], [lcdSplit + 66, lcdY + 24]]), "accent");
  b.add(roundRect(lcdSplit + 14, lcdY + 37, lcdW - lcdH - 28, 4.5, 1.2, 2), "ui");
  b.add(roundRect(lcdSplit + 14, lcdY + 46, lcdW - lcdH - 28, 4.5, 1.2, 2), "ui");

  // STOP & REC/PAUSE Neomorphic Discs (cx = 591.2, cy = 225.6 & 295.2)
  const btnX = u(591.2);
  const btnR = 27.74 * sX;
  b.add(circlePath(btnX, v(225.6), btnR, 28), "frame");
  b.add(roundRect(btnX - 2.6, v(225.6) - 2.6, 5.2, 5.2, 0.8, 2), "ui");
  b.add(circlePath(btnX, v(295.2), btnR, 28), "frame");
  b.add(circlePath(btnX, v(295.2), 3.6, 16), "accent");

  // Right Transport Wheel (cx = 735.34, cy = 260.4, R = 88.44, r = 30.07)
  const tCx = u(735.34);
  const tCy = v(260.4);
  const tOuter = 88.44 * sX;
  const tInner = 30.07 * sX;
  b.cross(tCx, tCy, tOuter + 5, "axis");
  b.add(circlePath(tCx, tCy, tOuter, 52), "frame");
  b.add(circlePath(tCx, tCy, tOuter - 2.5, 52), "ui");
  b.add(circlePath(tCx, tCy, tInner, 36), "frame");

  // Front Landscape Dimensions + Label
  b.dimH(lx, lx + lw, ly - 16, ly, "152.8 mm", true);
  b.dimV(ly, ly + lh, lx - 20, lx, "72.0 mm", true);
  b.labels.push({ x: lcx, y: ly + lh + 16, text: "LANDSCAPE RADIO DECK", size: 8.5, align: "middle", tone: "muted" });

  // 2. BOTTOM TOP-PROFILE — Centered below the Landscape Radio Deck (H = 22 -> 8.2 mm + Camera Bar)
  const py = compact ? 438 : 458;
  const ph = 22;
  b.add(poly([[lx - 14, py + ph / 2], [lx + lw + 14, py + ph / 2]]), "axis");
  b.add(roundRect(lx, py, lw, ph, 5, 5), "frame");
  b.add(poly([[lx + 2, py + 4.5], [lx + lw - 2, py + 4.5]]), "ui");
  b.add(poly([[lx + 2, py + ph - 4.5], [lx + lw - 2, py + ph - 4.5]]), "ui");
  // Camera bar bump along top edge of profile
  b.add(roundRect(lx + 42, py - 7.5, 62, 7.5, 2.5, 4), "frame");
  b.add(roundRect(lx + 52, py - 9.5, 42, 2, 0.8, 2), "ui");
  // Power & Volume buttons on front edge
  b.add(roundRect(lx + 102, py + 6, 22, 9, 2, 3), "ui");
  b.add(roundRect(lx + 138, py + 6, 48, 9, 2, 3), "ui");
  b.dimV(py, py + ph, lx + lw + 18, lx + lw, "8.2 mm", false);
  b.labels.push({ x: lcx, y: py + ph + 18, text: "TOP PROFILE", size: 8.5, align: "middle", tone: "muted" });

  if (compact) {
    return b.build(sheetW, sheetH);
  }

  // 3. LEFT MODULE: WAVEFORM LCD DETAIL (x = 34..156, y = 228..312, centered at cy = 270)
  const dx = 34;
  const dy = 228;
  const dw = 122;
  const dh = 84;
  b.add(roundRect(dx, dy, dw, dh, 6, 5), "frame");
  b.add(poly([[dx + 10, dy + 35], [dx + dw - 10, dy + 35]]), "grid");
  // Symmetric vertical audio bar array matching RadioLand's 280-segment waveform
  const barCount = 28;
  const dPhX = dx + 10 + (dw - 20) * 0.42;
  for (let i = 0; i < barCount; i += 1) {
    const t = i / (barCount - 1);
    const bx = dx + 10 + t * (dw - 20);
    const env = Math.sin(Math.PI * t) ** 0.55;
    const h = 4 + 18 * env * (0.45 + 0.55 * Math.abs(Math.sin(t * 21.5 + Math.cos(t * 9) * 1.4)));
    b.add(poly([[bx, dy + 35 - h], [bx, dy + 35 + h]]), bx <= dPhX ? "accent" : "ui");
  }
  // Playhead cursor
  b.add(poly([[dPhX, dy + 10], [dPhX, dy + 59]]), "accent");
  b.add(poly([[dPhX - 3.5, dy + 10], [dPhX + 3.5, dy + 10], [dPhX, dy + 16]], true), "accent");
  // Ruler ticks
  for (let i = 0; i <= 18; i += 1) {
    const tx = dx + 10 + ((dw - 20) * i) / 18;
    const th = i % 6 === 0 ? 7 : i % 3 === 0 ? 4.5 : 2.3;
    b.add(poly([[tx, dy + 72], [tx, dy + 72 - th]]), i % 6 === 0 ? "ui" : "dim");
  }
  b.dimH(dx, dx + dw, dy - 16, dy, "280 SEG", true);
  b.labels.push({ x: dx + dw / 2, y: dy + dh + 18, text: "WAVEFORM LCD", size: 8.5, align: "middle", tone: "muted" });

  // 4. RIGHT MODULE: TRANSPORT WHEEL DETAIL (cx = 898, cy = 270, R = 54)
  const rCx = 898;
  const rCy = 270;
  const rOut = 54;
  const rIn = 18.5;
  b.cross(rCx, rCy, rOut + 16, "axis");
  b.add(circlePath(rCx, rCy, rOut, 64), "frame");
  b.add(circlePath(rCx, rCy, rOut - 5, 64), "ui");
  b.add(circlePath(rCx, rCy, rIn, 40), "frame");
  b.add(circlePath(rCx, rCy, rIn - 4, 40), "ui");
  // Play/Pause twin bars in center
  b.add(roundRect(rCx - 5.5, rCy - 7, 3.8, 14, 1, 2), "accent");
  b.add(roundRect(rCx + 1.7, rCy - 7, 3.8, 14, 1, 2), "accent");
  // 4 Quadrant ticks
  b.add(poly([[rCx - 4, rCy - 46], [rCx, rCy - 53], [rCx + 4, rCy - 46]], true), "ui");
  b.add(poly([[rCx - 4, rCy + 46], [rCx, rCy + 53], [rCx + 4, rCy + 46]], true), "ui");
  b.add(poly([[rCx - 52, rCy - 4], [rCx - 52, rCy + 4]]), "ui");
  b.add(poly([[rCx + 52, rCy - 4], [rCx + 52, rCy + 4]]), "ui");
  b.dimH(rCx - rOut, rCx + rOut, rCy - rOut - 18, rCy, "176.9 dp", true);
  b.labels.push({ x: rCx, y: rCy + rOut + 22, text: "TRANSPORT WHEEL", size: 8.5, align: "middle", tone: "muted" });

  return b.build(sheetW, sheetH);
}
