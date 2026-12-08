"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { Art } from "./screens";

const SAMPLE_COUNT = 280;
const WAVE_COLOR = "#E53935";
/** RadioLandscapePlayer.kt draws its Canvas in raw px; the layout reference density is 3. */
const RAW_PX = 1 / 3;
/** Height of one 10sp monospace line under the ruler. */
const TIMES_HEIGHT = 11.64;

export type RadioTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  format: string;
  durationMs: number;
  tone: string;
};

export const TRACKS: RadioTrack[] = [
  {
    id: "slow-burn",
    title: "Slow Burn",
    artist: "Kasimir",
    album: "Ash & Oak",
    format: "FLAC",
    durationMs: 220_000,
    tone: "rose",
  },
  {
    id: "nocturne",
    title: "Nocturne",
    artist: "Mira Lo",
    album: "After Light",
    format: "ALAC",
    durationMs: 258_000,
    tone: "dusk",
  },
  {
    id: "aurora-drive",
    title: "Aurora Drive",
    artist: "Mira Lo",
    album: "Northbound",
    format: "MP3",
    durationMs: 178_000,
    tone: "moss",
  },
];

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function formatClock(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function formatLong(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}h${String(minutes).padStart(2, "0")}m${rest}s` : `${minutes}m${rest}s`;
}

/** The same smoothed, seeded 280-bar waveform recipe as RadioLandscapePlayer.kt. */
export function synthWave(seedKey: string, count: number) {
  let seed = 0;
  for (let i = 0; i < seedKey.length; i += 1) seed = (seed * 31 + seedKey.charCodeAt(i)) | 0;
  let state = seed >>> 0;
  const random = () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const f1 = 2 + random() * 1.6;
  const f2 = 5.5 + random() * 2.5;
  const f3 = 12 + random() * 4;
  const output = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const envelope = 0.28 + 0.72 * Math.abs(Math.sin(t * Math.PI * 1.15));
    output[i] = clamp(
      (0.44 * Math.abs(Math.sin(t * f1 * 2 * Math.PI)) +
        0.3 * Math.abs(Math.sin(t * f2 * 2 * Math.PI + 0.4)) +
        0.16 * Math.abs(Math.sin(t * f3 * 2 * Math.PI + 1.1)) +
        0.1 * random()) * envelope,
      0.05,
      1,
    );
  }
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 1; i < count - 1; i += 1) {
      output[i] = (output[i - 1] + output[i] * 2 + output[i + 1]) / 4;
    }
  }
  return output;
}

function Waveform({
  track,
  positionMs,
  playing,
  interactive,
  onSeek,
}: {
  track: RadioTrack;
  positionMs: number;
  playing: boolean;
  interactive: boolean;
  onSeek: (ms: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitRef = useRef<HTMLDivElement>(null);
  const drawRef = useRef<(time?: number) => void>(() => {});
  const draggingRef = useRef(false);
  const samples = useMemo(() => synthWave(track.id, SAMPLE_COUNT), [track.id]);
  const progress = clamp(positionMs / track.durationMs);
  const progressRef = useRef(progress);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hit = hitRef.current;
    if (!canvas || !hit) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let frame = 0;
    let alive = true;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const durationSeconds = clamp(track.durationMs / 1000, 30, 600);
    const durationScale = clamp(0.82 + (durationSeconds / 600) * 0.28, 0.82, 1.1);

    const draw = (time = 0) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const left = 14;
      const right = 16;
      const top = 8;
      const rulerHeight = 12;
      const waveBottom = height - 4 - TIMES_HEIGHT - rulerHeight;
      const waveHeight = waveBottom - top;
      const waveWidth = width - left - right;
      const midY = top + waveHeight / 2;
      const step = waveWidth / SAMPLE_COUNT;
      const playX = left + waveWidth * progressRef.current;
      const phase = (time % 1800) / 900;
      const pulse = playing ? 0.96 + 0.08 * (phase <= 1 ? phase : 2 - phase) : 1;
      const boost = pulse * durationScale;

      context.lineWidth = 0.8 * RAW_PX;
      context.strokeStyle = "rgba(0,0,0,0.055)";
      for (const fraction of [0.2, 0.5, 0.8]) {
        const y = top + waveHeight * fraction;
        context.beginPath();
        context.moveTo(left, y);
        context.lineTo(width - right, y);
        context.stroke();
      }

      context.lineCap = "round";
      for (let i = 0; i < SAMPLE_COUNT; i += 1) {
        const x = left + i * step + step * 0.5;
        const amplitude = samples[i] * boost * waveHeight * 0.38;
        context.beginPath();
        context.strokeStyle = x <= playX ? "#3A3A3E" : "#B6B6BC";
        context.lineWidth = Math.max(RAW_PX, step * 0.48);
        context.moveTo(x, midY - amplitude);
        context.lineTo(x, midY + amplitude);
        context.stroke();
      }

      context.lineCap = "butt";
      for (const [offset, fromY, toY, lineWidth, alpha] of [
        [8, 6, 5, 8.5, 0.06],
        [5.5, 4, 3, 6.5, 0.1],
      ] as const) {
        context.beginPath();
        context.strokeStyle = `rgba(0,0,0,${alpha})`;
        context.lineWidth = lineWidth * RAW_PX;
        context.moveTo(playX + offset * RAW_PX, top + fromY * RAW_PX);
        context.lineTo(playX + offset * RAW_PX, waveBottom + toY * RAW_PX);
        context.stroke();
      }
      context.beginPath();
      context.strokeStyle = WAVE_COLOR;
      context.lineWidth = 5 * RAW_PX;
      context.moveTo(playX, top);
      context.lineTo(playX, waveBottom);
      context.stroke();
      context.fillStyle = "rgba(0,0,0,0.09)";
      context.beginPath();
      context.moveTo(playX + 5.5 * RAW_PX, top + 17 * RAW_PX);
      context.lineTo(playX - 4 * RAW_PX, top + 4.5 * RAW_PX);
      context.lineTo(playX + 14.5 * RAW_PX, top + 4.5 * RAW_PX);
      context.closePath();
      context.fill();
      context.fillStyle = WAVE_COLOR;
      context.beginPath();
      context.moveTo(playX, top + 14 * RAW_PX);
      context.lineTo(playX - 9 * RAW_PX, top);
      context.lineTo(playX + 9 * RAW_PX, top);
      context.closePath();
      context.fill();

      for (let i = 0; i <= 64; i += 1) {
        const kind = i % 16 === 0 ? 0 : i % 4 === 0 ? 1 : 2;
        const tickHeight = rulerHeight * (kind === 0 ? 0.92 : kind === 1 ? 0.58 : 0.36);
        const x = left + (waveWidth * i) / 64;
        context.beginPath();
        context.strokeStyle = kind === 2 ? "rgba(122,122,130,0.75)" : "#7A7A82";
        context.lineWidth = (kind === 0 ? 1.2 : 0.9) * RAW_PX;
        context.moveTo(x, waveBottom + rulerHeight - tickHeight);
        context.lineTo(x, waveBottom + rulerHeight);
        context.stroke();
      }
    };

    drawRef.current = draw;
    const animate = (time: number) => {
      if (!alive) return;
      draw(time);
      if (playing && !reduceMotion) frame = window.requestAnimationFrame(animate);
    };
    animate(0);
    const observer = new ResizeObserver(() => draw(0));
    observer.observe(canvas);
    return () => {
      alive = false;
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      drawRef.current = () => {};
    };
  }, [playing, samples, track.durationMs]);

  useEffect(() => {
    progressRef.current = progress;
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) drawRef.current(0);
  }, [playing, progress]);

  function seekFromPointer(event: PointerEvent<HTMLDivElement>) {
    const hit = hitRef.current;
    if (!hit || !interactive) return;
    const rect = hit.getBoundingClientRect();
    const fraction = clamp((event.clientX - rect.left) / rect.width);
    onSeek(fraction * track.durationMs);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!interactive) return;
    let next = positionMs;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next -= 5000;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next += 5000;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = track.durationMs;
    else return;
    event.preventDefault();
    onSeek(clamp(next, 0, track.durationMs));
  }

  return (
    <div className="ipo-ui-radio-wave">
      <canvas ref={canvasRef} className="ipo-ui-radio-wave-canvas" aria-hidden />
      <div
        ref={hitRef}
        className="ipo-ui-radio-wave-hit"
        role={interactive ? "slider" : undefined}
        aria-label={interactive ? "播放进度" : undefined}
        aria-valuemin={interactive ? 0 : undefined}
        aria-valuemax={interactive ? Math.round(track.durationMs / 1000) : undefined}
        aria-valuenow={interactive ? Math.round(positionMs / 1000) : undefined}
        aria-valuetext={interactive ? `${formatClock(positionMs)} / ${formatClock(track.durationMs)}` : undefined}
        tabIndex={interactive ? 0 : -1}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (!interactive) return;
          draggingRef.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          seekFromPointer(event);
        }}
        onPointerMove={(event) => {
          if (draggingRef.current) seekFromPointer(event);
        }}
        onPointerUp={(event) => {
          draggingRef.current = false;
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <span className="ipo-ui-radio-db" aria-hidden>
          <span>0</span>
          <span>-10</span>
          <span>0</span>
        </span>
      </div>
      <div className="ipo-ui-radio-times" aria-hidden>
        {[0, 1, 2, 3, 4].map((index) => (
          <span key={index}>{formatClock((track.durationMs * index) / 4)}</span>
        ))}
      </div>
      <span className="ipo-ui-radio-lcd-inset" aria-hidden />
      <span className="ipo-ui-radio-glare" aria-hidden />
    </div>
  );
}

function SpeakerHoles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    // SpeakerHolesPanel centres every radial gradient away from the circle it fills.
    const paint = (
      gradientX: number,
      gradientY: number,
      gradientRadius: number,
      x: number,
      y: number,
      radius: number,
      stops: ReadonlyArray<readonly [number, string]>,
    ) => {
      const gradient = context.createRadialGradient(gradientX, gradientY, 0, gradientX, gradientY, gradientRadius);
      for (const [offset, color] of stops) gradient.addColorStop(offset, color);
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    };

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pitch = 11;
      const hole = 2.5;
      const outline = 0.5;
      const inset = 1;
      const pad = hole + outline * 2 + 1.5;
      const columns = Math.max(1, Math.floor((width - pad * 2) / pitch));
      const rows = Math.max(1, Math.floor((height - pad * 2) / pitch));
      const originX = (width - (columns - 1) * pitch) / 2;
      const originY = (height - (rows - 1) * pitch) / 2;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const x = originX + column * pitch;
          const y = originY + row * pitch;
          paint(x - hole * 0.35, y - hole * 0.38, hole + outline * 2.2, x - hole * 0.22, y - hole * 0.24, hole + outline * 2.2, [
            [0, "rgba(255,255,255,0.55)"],
            [0.55, "rgba(255,255,255,0.1815)"],
            [1, "rgba(255,255,255,0)"],
          ]);
          paint(x + hole * 0.4, y + hole * 0.42, hole + outline * 1.8, x + hole * 0.28, y + hole * 0.3, hole + outline * 1.8, [
            [0, "rgba(176,177,182,0.22)"],
            [0.6, "rgba(176,177,182,0.0594)"],
            [1, "rgba(176,177,182,0)"],
          ]);
          paint(x - hole * 0.18, y - hole * 0.2, hole * 1.15, x, y, hole, [
            [0, "#7A7A82"],
            [0.55, "#5E5E66"],
            [0.88, "#484850"],
            [1, "#3A3A42"],
          ]);
          paint(x - hole * 0.28, y - hole * 0.32, hole + inset * 0.6, x, y, hole, [
            [0, "rgba(0,0,0,0)"],
            [0.42, "rgba(0,0,0,0)"],
            [0.72, "rgba(0,0,0,0.28)"],
            [1, "rgba(0,0,0,0.48)"],
          ]);
          paint(x + hole * 0.32, y + hole * 0.34, hole * 0.85, x + hole * 0.18, y + hole * 0.2, hole * 0.75, [
            [0, "rgba(255,255,255,0.16)"],
            [0.45, "rgba(255,255,255,0.04)"],
            [1, "rgba(255,255,255,0)"],
          ]);
        }
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return <canvas ref={ref} className="ipo-ui-radio-speaker" aria-hidden />;
}

/** Path for Compose drawArc: degrees run clockwise from 3 o'clock. */
function arcPath(center: number, radius: number, start: number, sweep: number) {
  const point = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${center + radius * Math.cos(angle)} ${center + radius * Math.sin(angle)}`;
  };
  return `M${point(start)}A${radius} ${radius} 0 0 1 ${point(start + sweep)}`;
}

/* Icons are the Canvas paths of PlayIcon, PauseIcon, StopIcon, PrevIcon and NextIcon on a unit square. */

function PlayIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1 1" aria-hidden>
      <path d="M0.3 0.18V0.82L0.82 0.5Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon({ size }: { size: number }) {
  const radius = (2 * RAW_PX) / size;
  return (
    <svg width={size} height={size} viewBox="0 0 1 1" aria-hidden>
      <rect x="0.24" y="0.18" width="0.22" height="0.64" rx={radius} fill="currentColor" />
      <rect x="0.62" y="0.18" width="0.22" height="0.64" rx={radius} fill="currentColor" />
    </svg>
  );
}

function StopIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1 1" aria-hidden>
      <rect x="0.24" y="0.24" width="0.52" height="0.52" rx={(2.5 * RAW_PX) / size} fill="currentColor" />
    </svg>
  );
}

function SkipIcon({ direction }: { direction: "prev" | "next" }) {
  const size = 18;
  const prev = direction === "prev";
  return (
    <svg width={size} height={size} viewBox="0 0 1 1" aria-hidden>
      <path d={prev ? "M0.58 0.18V0.82L0.22 0.5Z" : "M0.42 0.18V0.82L0.78 0.5Z"} fill="currentColor" />
      <rect x={prev ? 0.12 : 0.76} y="0.22" width="0.11" height="0.56" rx={(1.5 * RAW_PX) / size} fill="currentColor" />
    </svg>
  );
}

/** InsetRedDot: a shallow well under a flat matte disc, lit from the top edge. */
function InsetRedDot({ size }: { size: number }) {
  const id = useId().replace(/:/g, "");
  const radius = size / 2;
  const disc = radius * 0.86;
  return (
    <svg className="ipo-ui-radio-rec-dot" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.62" stopColor="#000" stopOpacity={0x14 / 255} />
          <stop offset="0.88" stopColor="#000" stopOpacity={0x28 / 255} />
          <stop offset="1" stopColor="#000" stopOpacity={0x18 / 255} />
        </radialGradient>
      </defs>
      <circle cx={radius} cy={radius} r={radius} fill={`url(#${id})`} />
      <circle cx={radius} cy={radius} r={disc} fill={WAVE_COLOR} />
      <path d={arcPath(radius, disc * 0.92, 200, 140)} fill="none" stroke="#fff" strokeOpacity={0x22 / 255} strokeWidth={1.2 * RAW_PX} strokeLinecap="round" />
      <path d={arcPath(radius, disc * 0.92, 20, 140)} fill="none" stroke="#000" strokeOpacity={0x33 / 255} strokeWidth={1.4 * RAW_PX} strokeLinecap="round" />
    </svg>
  );
}

/**
 * NeoRaisedCircle and the TransportWheel disc. Both are radial-gradient discs, not blurred
 * box-shadows: a dark disc offset to the bottom right and a light one to the top left sit under
 * the clipped face, which carries the groove ring, a hairline and two faint arcs.
 */
function NeoArt({ size, wheel = false }: { size: number; wheel?: boolean }) {
  const id = useId().replace(/:/g, "");
  const radius = size / 2;
  const offset = wheel ? 5 : 4.5;
  const shadowRadius = radius + (wheel ? 10 * 0.26 : 9 * 0.28);
  const ring = wheel ? 1.45 : 1.4;
  const faceRadius = radius - ring * 1.15;
  const arcRadius = faceRadius * 0.88;
  const dark = wheel
    ? ([[0, 0.9], [0.6, 0.9 * 0.55], [0.82, 0.9 * 0.2], [1, 0]] as const)
    : ([[0, 0.92], [0.58, 0.92 * 0.6], [0.8, 0.92 * 0.24], [1, 0]] as const);
  const light = wheel
    ? ([[0, 0.95], [0.58, 0.95 * 0.53], [0.8, 0.95 * 0.17], [1, 0]] as const)
    : ([[0, 0.95], [0.55, 0.95 * 0.58], [0.78, 0.95 * 0.19], [1, 0]] as const);
  const darkArc = arcPath(radius, arcRadius, 200, 110);
  const lightArc = arcPath(radius, arcRadius, 20, 110);
  return (
    <svg className="ipo-ui-radio-neo-art" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <defs>
        <radialGradient id={`${id}d`}>
          {dark.map(([stop, alpha]) => (
            <stop key={stop} offset={stop} stopColor="#9E9FA5" stopOpacity={alpha} />
          ))}
        </radialGradient>
        <radialGradient id={`${id}l`}>
          {light.map(([stop, alpha]) => (
            <stop key={stop} offset={stop} stopColor="#fff" stopOpacity={alpha} />
          ))}
        </radialGradient>
        <radialGradient id={`${id}s`} cx="0.39" cy="0.38" r="0.55">
          <stop offset="0" stopColor="#9E9FA5" stopOpacity="0.3" />
          <stop offset="0.55" stopColor="#9E9FA5" stopOpacity="0.08" />
          <stop offset="1" stopColor="#9E9FA5" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <circle cx={radius} cy={radius} r={radius} />
        </clipPath>
      </defs>
      <g className={wheel ? undefined : "ipo-ui-radio-raised"}>
        <circle cx={radius + offset} cy={radius + offset} r={shadowRadius} fill={`url(#${id}d)`} />
        <circle cx={radius - offset} cy={radius - offset} r={shadowRadius} fill={`url(#${id}l)`} />
      </g>
      <g clipPath={`url(#${id}c)`}>
        <circle cx={radius} cy={radius} r={radius - ring * 0.35} fill="none" stroke="#B4B4BA" strokeWidth={ring * 1.35} />
        <circle cx={radius} cy={radius} r={faceRadius} fill="#D4D4D8" />
        {wheel ? null : <circle className="ipo-ui-radio-pressed" cx={radius} cy={radius} r={faceRadius} fill={`url(#${id}s)`} />}
        <circle cx={radius} cy={radius} r={faceRadius - 0.7} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth={wheel ? 0.9 : 0.85} />
        <g className={wheel ? undefined : "ipo-ui-radio-raised"}>
          <path d={darkArc} fill="none" stroke="#000" strokeOpacity="0.05" strokeWidth={wheel ? 0.95 : 0.9} strokeLinecap="round" />
          <path d={lightArc} fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="0.85" strokeLinecap="round" />
        </g>
        {wheel ? (
          <circle cx={radius} cy={radius} r={faceRadius * 0.9} fill="none" stroke="#B0B1B6" strokeOpacity="0.1" strokeWidth={faceRadius * 0.022} />
        ) : (
          <g className="ipo-ui-radio-pressed">
            <path d={darkArc} fill="none" stroke="#000" strokeOpacity="0.1" strokeWidth="0.9" strokeLinecap="round" />
            <path d={lightArc} fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="0.85" strokeLinecap="round" />
          </g>
        )}
      </g>
    </svg>
  );
}

function NeoButton({
  label,
  size,
  pressed = false,
  disabled,
  onClick,
  children,
  className,
}: {
  label: string;
  size: number;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={["ipo-ui-radio-neo", className].filter(Boolean).join(" ")}
      style={{ "--neo-size": `${size}px` } as CSSProperties}
      data-inset={pressed || undefined}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <NeoArt size={size} />
      {children}
    </button>
  );
}

function LevelRow({ label, level, db }: { label: string; level: number; db: string }) {
  return (
    <div className="ipo-ui-radio-level">
      <span className="ipo-ui-radio-level-label">{label}</span>
      <span className="ipo-ui-radio-level-track" aria-hidden>
        {Array.from({ length: 16 }, (_, index) => (
          <i
            key={index}
            data-on={index < Math.floor(16 * level) || undefined}
            data-hot={index >= 13 ? "red" : index >= 10 ? "amber" : undefined}
          />
        ))}
      </span>
      <span className="ipo-ui-radio-level-db">{db}</span>
    </div>
  );
}

function RadioDisplay({ track, positionMs, playing }: { track: RadioTrack; positionMs: number; playing: boolean }) {
  const modulation = playing ? 0.54 + Math.sin(positionMs / 360) * 0.34 : 0;
  const left = playing ? clamp(modulation, 0.2, 0.88) : 0.08;
  const right = playing ? clamp(1 - modulation * 0.75, 0.08, 1) : 0.06;
  return (
    <div className="ipo-ui-radio-chassis">
      <div className="ipo-ui-radio-face">
        <div className="ipo-ui-radio-display">
          <div className="ipo-ui-radio-cover" key={track.id}>
            <Art tone={track.tone} className="ipo-ui-radio-cover-art" />
            <span className="ipo-ui-radio-cover-scrim" aria-hidden />
            <div className="ipo-ui-radio-cover-copy">
              <p>{track.title}</p>
              <span>{track.artist} · {formatLong(track.durationMs)}</span>
            </div>
          </div>
          <div className="ipo-ui-radio-status">
            <p className="ipo-ui-radio-play-state">
              <i className="corner-round" data-live={playing || undefined} />
              {playing ? "PLAY" : "PAUSE"}
            </p>
            <p className="ipo-ui-radio-clock">{formatLong(positionMs)}</p>
            <p className="ipo-ui-radio-format">{track.format} · {track.album}</p>
            <LevelRow label="L" level={left} db={playing ? "-7dB" : "-∞"} />
            <LevelRow label="R" level={right} db={playing ? "-12dB" : "-∞"} />
          </div>
          <span className="ipo-ui-radio-lcd-inset" aria-hidden />
          <span className="ipo-ui-radio-glare" aria-hidden />
        </div>
      </div>
    </div>
  );
}

const WHEEL_SIZE = 176.88;

function TransportWheel({
  playing,
  disabled,
  onToggle,
  onPrevious,
  onNext,
  onSeek,
}: {
  playing: boolean;
  disabled: boolean;
  onToggle: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (delta: number) => void;
}) {
  return (
    <div className="ipo-ui-radio-wheel">
      <NeoArt size={WHEEL_SIZE} wheel />
      <button type="button" className="ipo-ui-radio-hit is-top" aria-label="快退 10 秒" disabled={disabled} onClick={() => onSeek(-10_000)}>▲</button>
      <button type="button" className="ipo-ui-radio-hit is-bottom" aria-label="快进 10 秒" disabled={disabled} onClick={() => onSeek(10_000)}>▼</button>
      <button type="button" className="ipo-ui-radio-hit is-left" aria-label="上一曲" disabled={disabled} onClick={onPrevious}>
        <SkipIcon direction="prev" />
      </button>
      <button type="button" className="ipo-ui-radio-hit is-right" aria-label="下一曲" disabled={disabled} onClick={onNext}>
        <SkipIcon direction="next" />
      </button>
      <NeoButton label={playing ? "暂停" : "播放"} size={WHEEL_SIZE * 0.34} disabled={disabled} onClick={onToggle} className="ipo-ui-radio-wheel-center">
        {playing ? <PauseIcon size={WHEEL_SIZE * 0.11} /> : <PlayIcon size={WHEEL_SIZE * 0.12} />}
      </NeoButton>
    </div>
  );
}

/** A functional recreation of ui/screen/RadioLandscapePlayer.kt (light deck). */
export function RadioLand({
  interactive = false,
  initialPlaying = false,
  initialTrackIndex = 0,
  initialPositionMs = 84_000,
}: {
  interactive?: boolean;
  initialPlaying?: boolean;
  initialTrackIndex?: number;
  initialPositionMs?: number;
}) {
  const [trackIndex, setTrackIndex] = useState(initialTrackIndex);
  const [positionMs, setPositionMs] = useState(initialPositionMs);
  const [playing, setPlaying] = useState(initialPlaying);
  const track = TRACKS[trackIndex];
  const isPlaying = playing && positionMs < track.durationMs;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setPositionMs((current) => Math.min(track.durationMs, current + 250));
    }, 250);
    return () => window.clearInterval(timer);
  }, [isPlaying, track.durationMs]);

  function changeTrack(direction: number) {
    setTrackIndex((current) => (current + direction + TRACKS.length) % TRACKS.length);
    setPositionMs(0);
  }

  function seek(next: number) {
    setPositionMs(clamp(next, 0, track.durationMs));
  }

  function togglePlaying() {
    if (positionMs >= track.durationMs) {
      setPositionMs(0);
      setPlaying(true);
      return;
    }
    setPlaying((current) => !current);
  }

  return (
    <div className="ipo-ui ipo-ui-radio" aria-label={interactive ? "横屏收音机播放器" : undefined} aria-hidden={!interactive || undefined}>
      <Waveform track={track} positionMs={positionMs} playing={isPlaying} interactive={interactive} onSeek={seek} />
      <span className="ipo-ui-radio-hairline is-dark" aria-hidden />
      <span className="ipo-ui-radio-hairline is-light" aria-hidden />
      <div className="ipo-ui-radio-controls">
        <SpeakerHoles />
        <RadioDisplay track={track} positionMs={positionMs} playing={isPlaying} />
        <div className="ipo-ui-radio-small-controls">
          <div className="ipo-ui-radio-labeled">
            <NeoButton
              label="停止并归零"
              size={55.48}
              disabled={!interactive}
              onClick={() => {
                setPlaying(false);
                setPositionMs(0);
              }}
            >
              <StopIcon size={16.64} />
            </NeoButton>
            <span>STOP</span>
          </div>
          <div className="ipo-ui-radio-labeled">
            <NeoButton
              label={isPlaying ? "暂停" : "播放"}
              size={55.48}
              pressed={!isPlaying}
              disabled={!interactive}
              onClick={togglePlaying}
            >
              {isPlaying ? <PauseIcon size={15.53} /> : <InsetRedDot size={21.08} />}
            </NeoButton>
            <span>REC/PAUSE</span>
          </div>
        </div>
        <TransportWheel
          playing={isPlaying}
          disabled={!interactive}
          onToggle={togglePlaying}
          onPrevious={() => changeTrack(-1)}
          onNext={() => changeTrack(1)}
          onSeek={(delta) => seek(positionMs + delta)}
        />
      </div>
    </div>
  );
}
