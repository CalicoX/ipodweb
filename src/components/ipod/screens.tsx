import type { CSSProperties } from "react";

/**
 * The Pod app's Classic portrait screens, rebuilt as flat HTML/CSS on a fixed
 * design canvas. The landscape Radio skin lives in radio.tsx.
 *
 * Every metric here is taken from the Compose source of iPod-Classic-Apk:
 * ui/theme/SkinTokens.kt (classic skin tokens), ui/screen/MenuScreen.kt
 * (split-classic menu + status bar), ui/screen/ClassicScreenContent.kt
 * (LCD chrome, phosphor stack), ui/wheel/ClickWheel.kt (click wheel),
 * ui/shell/IPodShell.kt (shell metrics), ui/screen/NowPlayingScreen.kt
 * (classic portrait now playing), ui/screen/PhotoBrowserScreen.kt (photos).
 *
 * Canvas is 402 × 874 (1 px = 1 dp on the reference phone). Copy stays
 * English, like the shipped app.
 */

/* Shared bits ------------------------------------------------------------ */

/** MainMenuItem order of the shipped app. */
export const MENU_ITEMS: Array<[string, string, string]> = [
  ["music", "Music", "music"],
  ["now_playing", "Now Playing", "play"],
  ["albums", "Albums", "albums"],
  ["artists", "Artists", "artists"],
  ["photos", "Photos", "photos"],
  ["camera", "Camera", "camera"],
  ["books", "Books", "books"],
  ["video", "Video", "video"],
  ["games", "Games", "games"],
  ["shuffle", "Shuffle", "shuffle"],
  ["settings", "Settings", "settings"],
];

/** Flat gradient stand-ins for real album art, keyed by tone. */
const ARTS: Record<string, string> = {
  dusk: "linear-gradient(180deg, rgb(8 15 28 / 0.04), rgb(8 15 28 / 0.46)), url('/photos/p11.jpg') center 58% / cover, #2b3a67",
  moss: "linear-gradient(165deg, rgb(15 38 27 / 0.08), rgb(15 38 27 / 0.5)), url('/photos/p11.jpg') center 72% / cover, #1f3d2b",
  ember: "linear-gradient(150deg, rgb(124 45 18 / 0.06), rgb(124 45 18 / 0.44)), url('/photos/p02.jpg') center 62% / cover, #7c2d12",
  tide: "linear-gradient(155deg, rgb(15 118 110 / 0.08), rgb(15 65 75 / 0.42)), url('/photos/p18.jpg') center 54% / cover, #0f766e",
  slate: "linear-gradient(160deg, rgb(39 39 42 / 0.05), rgb(39 39 42 / 0.48)), url('/photos/p02.jpg') center 48% / cover, #27272a",
  rose: "linear-gradient(150deg, rgb(70 20 28 / 0.03), rgb(70 20 28 / 0.4)), url('/photos/p02.jpg') center 56% / cover, #881337",
};

/** Publishes the artwork as --art so reflections can reuse it in CSS. */
export function Art({
  tone,
  className,
  style,
}: {
  tone: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={["ipo-ui-art", className].filter(Boolean).join(" ")}
      style={{ "--art": ARTS[tone], background: ARTS[tone], ...style } as CSSProperties}
      aria-hidden
    />
  );
}

/** Filled 24×24 glyphs, same family as the app's reicon drawables. */
export const GLYPHS: Record<string, string> = {
  music:
    "M10.0909 11.9629L19.3636 8.63087V14.1707C18.8126 13.8538 18.1574 13.67 17.4545 13.67C15.4964 13.67 13.9091 15.096 13.9091 16.855C13.9091 18.614 15.4964 20.04 17.4545 20.04C19.4126 20.04 21 18.614 21 16.855L21 7.49236C21 6.37238 21 5.4331 20.9123 4.68472C20.8999 4.57895 20.8852 4.4738 20.869 4.37569C20.7845 3.86441 20.6352 3.38745 20.347 2.98917C20.2028 2.79002 20.024 2.61055 19.8012 2.45628L19.6621 2.36679C18.8906 1.90553 18.0233 1.93852 17.1298 2.14305C16.2657 2.34086 15.1944 2.74368 13.8808 3.23763L11.5963 4.09656C10.9806 4.32806 10.4589 4.52419 10.0494 4.72734C9.61376 4.94348 9.23849 5.1984 8.95707 5.57828C8.67564 5.95817 8.55876 6.36756 8.50501 6.81203C8.4545 7.22978 8.45452 7.7378 8.45455 8.33743V16.1307C7.90347 15.8138 7.24835 15.63 6.54545 15.63C4.58735 15.63 3 17.056 3 18.815C3 20.574 4.58735 22 6.54545 22C8.50355 22 10.0909 20.574 10.0909 18.815L10.0909 11.9629Z",
  play:
    "M21.4086 9.35258C23.5305 10.5065 23.5305 13.4935 21.4086 14.6474L8.59662 21.6145C6.53435 22.736 4 21.2763 4 18.9671L4 5.0329C4 2.72368 6.53435 1.26402 8.59661 2.38548L21.4086 9.35258Z",
  albums: [
    "M7.62891 1.25H4.37109C3.97574 1.24999 3.63465 1.24998 3.35373 1.27293C3.05722 1.29715 2.76231 1.35064 2.47852 1.49524C2.05516 1.71095 1.71095 2.05516 1.49524 2.47852C1.35064 2.76231 1.29715 3.05722 1.27293 3.35373C1.24998 3.63465 1.24999 3.97572 1.25 4.37106V7.62891C1.24999 8.02426 1.24998 8.36535 1.27293 8.64627C1.29715 8.94278 1.35064 9.2377 1.49524 9.52148C1.71095 9.94485 2.05516 10.2891 2.47852 10.5048C2.76231 10.6494 3.05722 10.7028 3.35373 10.7271C3.63466 10.75 3.97572 10.75 4.37108 10.75H7.62893C8.02428 10.75 8.36535 10.75 8.64627 10.7271C8.94278 10.7028 9.2377 10.6494 9.52148 10.5048C9.94485 10.2891 10.2891 9.94485 10.5048 9.52148C10.6494 9.2377 10.7028 8.94278 10.7271 8.64627C10.75 8.36535 10.75 8.02428 10.75 7.62893V4.37108C10.75 3.97572 10.75 3.63466 10.7271 3.35373C10.7028 3.05722 10.6494 2.76231 10.5048 2.47852C10.2891 2.05516 9.94485 1.71095 9.52148 1.49524C9.2377 1.35064 8.94278 1.29715 8.64627 1.27293C8.36535 1.24998 8.02426 1.24999 7.62891 1.25Z",
    "M19.6289 1.25H16.3711C15.9757 1.24999 15.6347 1.24998 15.3537 1.27293C15.0572 1.29715 14.7623 1.35064 14.4785 1.49524C14.0552 1.71095 13.711 2.05516 13.4952 2.47852C13.3506 2.76231 13.2972 3.05722 13.2729 3.35373C13.25 3.63465 13.25 3.97571 13.25 4.37105V7.62891C13.25 8.02425 13.25 8.36535 13.2729 8.64627C13.2972 8.94278 13.3506 9.2377 13.4952 9.52148C13.711 9.94485 14.0552 10.2891 14.4785 10.5048C14.7623 10.6494 15.0572 10.7028 15.3537 10.7271C15.6347 10.75 15.9757 10.75 16.3711 10.75H19.6289C20.0243 10.75 20.3653 10.75 20.6463 10.7271C20.9428 10.7028 21.2377 10.6494 21.5215 10.5048C21.9448 10.2891 22.2891 9.94485 22.5048 9.52148C22.6494 9.2377 22.7028 8.94278 22.7271 8.64627C22.75 8.36535 22.75 8.02428 22.75 7.62893V4.37108C22.75 3.97572 22.75 3.63466 22.7271 3.35373C22.7028 3.05722 22.6494 2.76231 22.5048 2.47852C22.2891 2.05516 21.9448 1.71095 21.5215 1.49524C21.2377 1.35064 20.9428 1.29715 20.6463 1.27293C20.3654 1.24998 20.0243 1.24999 19.6289 1.25Z",
    "M19.6289 13.25H16.3711C15.9758 13.25 15.6346 13.25 15.3537 13.2729C15.0572 13.2972 14.7623 13.3506 14.4785 13.4952C14.0552 13.711 13.711 14.0552 13.4952 14.4785C13.3506 14.7623 13.2972 15.0572 13.2729 15.3537C13.25 15.6346 13.25 15.9757 13.25 16.371V19.6289C13.25 20.0243 13.25 20.3654 13.2729 20.6463C13.2972 20.9428 13.3506 21.2377 13.4952 21.5215C13.711 21.9448 14.0552 22.2891 14.4785 22.5048C14.7623 22.6494 15.0572 22.7028 15.3537 22.7271C15.6347 22.75 15.9757 22.75 16.3711 22.75H19.6289C20.0243 22.75 20.3653 22.75 20.6463 22.7271C20.9428 22.7028 21.2377 22.6494 21.5215 22.5048C21.9448 22.2891 22.2891 21.9448 22.5048 21.5215C22.6494 21.2377 22.7028 20.9428 22.7271 20.6463C22.75 20.3653 22.75 20.0243 22.75 19.6289V16.3711C22.75 15.9757 22.75 15.6347 22.7271 15.3537C22.7028 15.0572 22.6494 14.7623 22.5048 14.4785C22.2891 14.0552 21.9448 13.711 21.5215 13.4952C21.2377 13.3506 20.9428 13.2972 20.6463 13.2729C20.3654 13.25 20.0243 13.25 19.6289 13.25Z",
    "M7.62891 13.25H4.37109C3.97575 13.25 3.63465 13.25 3.35373 13.2729C3.05722 13.2972 2.76231 13.3506 2.47852 13.4952C2.05516 13.711 1.71095 14.0552 1.49524 14.4785C1.35064 14.7623 1.29715 15.0572 1.27293 15.3537C1.24998 15.6347 1.24999 15.9757 1.25 16.3711V19.6289C1.24999 20.0243 1.24998 20.3654 1.27293 20.6463C1.29715 20.9428 1.35064 21.2377 1.49524 21.5215C1.71095 21.9448 2.05516 22.2891 2.47852 22.5048C2.76231 22.6494 3.05722 22.7028 3.35373 22.7271C3.63466 22.75 3.97572 22.75 4.37108 22.75H7.62893C8.02428 22.75 8.36535 22.75 8.64627 22.7271C8.94278 22.7028 9.2377 22.6494 9.52148 22.5048C9.94485 22.2891 10.2891 21.9448 10.5048 21.5215C10.6494 21.2377 10.7028 20.9428 10.7271 20.6463C10.75 20.3653 10.75 20.0243 10.75 19.6289V16.3711C10.75 15.9757 10.75 15.6347 10.7271 15.3537C10.7028 15.0572 10.6494 14.7623 10.5048 14.4785C10.2891 14.0552 9.94485 13.711 9.52148 13.4952C9.2377 13.3506 8.94278 13.2972 8.64627 13.2729C8.36536 13.25 8.02425 13.25 7.62891 13.25Z",
  ].join(" "),
  artists:
    "M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5Zm0 2c-4.418 0-8 2.239-8 5v.75C4 20.44 4.56 21 5.25 21h13.5c.69 0 1.25-.56 1.25-1.25V19c0-2.761-3.582-5-8-5Z",
  photos:
    "M4 3C2.343 3 1 4.343 1 6V18C1 19.657 2.343 21 4 21H20C21.657 21 23 19.657 23 18V6C23 4.343 21.657 3 20 3H4ZM4 5.25H20C20.414 5.25 20.75 5.586 20.75 6V15.265L17.64 12.155C16.859 11.374 15.593 11.374 14.812 12.155L12.6 14.367L8.935 10.702C8.154 9.921 6.888 9.921 6.107 10.702L3.25 13.559V6C3.25 5.586 3.586 5.25 4 5.25ZM3.25 16.742L7.521 12.47C7.618 12.373 7.775 12.373 7.872 12.47L14.153 18.75H4C3.586 18.75 3.25 18.414 3.25 18V16.742ZM17.085 13.923L20.75 17.588V18C20.75 18.414 20.414 18.75 20 18.75H17.335L14.191 15.606L16.459 13.338C16.556 13.241 16.988 13.826 17.085 13.923ZM17.25 7.25C16.145 7.25 15.25 8.145 15.25 9.25C15.25 10.355 16.145 11.25 17.25 11.25C18.355 11.25 19.25 10.355 19.25 9.25C19.25 8.145 18.355 7.25 17.25 7.25Z",
  camera:
    "M8.1 4.2 9.35 2.75C9.6 2.45 9.98 2.28 10.38 2.28h3.24c.4 0 .78.17 1.03.47L15.9 4.2H19c1.66 0 3 1.34 3 3v10.6c0 1.66-1.34 3-3 3H5c-1.66 0-3-1.34-3-3V7.2c0-1.66 1.34-3 3-3h3.1ZM12 8.15c-2.35 0-4.25 1.9-4.25 4.25s1.9 4.25 4.25 4.25 4.25-1.9 4.25-4.25-1.9-4.25-4.25-4.25Zm0 1.7c1.41 0 2.55 1.14 2.55 2.55s-1.14 2.55-2.55 2.55-2.55-1.14-2.55-2.55 1.14-2.55 2.55-2.55ZM6.2 6.35m-1.15 0a1.15 1.15 0 1 0 2.3 0 1.15 1.15 0 1 0-2.3 0",
  books: "M18 2H6C4.9 2 4 2.9 4 4v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2ZM6 4h5v8l-2.5-1.5L6 12V4Z",
  video: [
    "M10.0957 2.00445C6.62194 2.03072 4.71683 2.2121 3.46447 3.46447C2.6068 4.32213 2.25143 5.48593 2.10418 7.25002H6.59861L10.0957 2.00445Z",
    "M2.02644 8.75002C2 9.68875 2 10.7633 2 12C2 16.714 2 19.0711 3.46447 20.5355C4.92893 22 7.28595 22 12 22C16.714 22 19.0711 22 20.5355 20.5355C22 19.0711 22 16.714 22 12C22 10.7633 22 9.68875 21.9736 8.75002H2.02644Z",
    "M21.8958 7.25002C21.7486 5.48593 21.3932 4.32213 20.5355 3.46447C19.9382 2.86714 19.1924 2.51345 18.1987 2.30403L14.9014 7.25002H21.8958Z",
    "M16.5401 2.08783C15.3293 2 13.8452 2 12 2C11.967 2 11.9342 2 11.9014 2L8.40139 7.25002H13.0986L16.5401 2.08783Z",
  ].join(" "),
  games:
    "M6.5 6.5C4.01 6.5 2 8.51 2 11v2c0 2.49 2.01 4.5 4.5 4.5h1.2c.35 0 .68-.18.86-.48L9.2 15.8h5.6l.64 1.72c.18.3.51.48.86.48h1.2c2.49 0 4.5-2.01 4.5-4.5v-2c0-2.49-2.01-4.5-4.5-4.5h-11ZM7.5 10.2c.55 0 1 .45 1 1v.3h.3c.55 0 1 .45 1 1s-.45 1-1 1h-.3v.3c0 .55-.45 1-1 1s-1-.45-1-1v-.3h-.3c-.55 0-1-.45-1-1s.45-1 1-1h.3v-.3c0-.55.45-1 1-1Zm7.7 1c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1Zm2.3 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1Z",
  shuffle:
    "M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41ZM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5Zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13Z",
  settings:
    "M12.4277 2C11.3139 2 10.2995 2.6007 8.27081 3.80211L7.58466 4.20846C5.55594 5.40987 4.54158 6.01057 3.98466 7C3.42773 7.98943 3.42773 9.19084 3.42773 11.5937V12.4063C3.42773 14.8092 3.42773 16.0106 3.98466 17C4.54158 17.9894 5.55594 18.5901 7.58466 19.7915L8.27081 20.1979C10.2995 21.3993 11.3139 22 12.4277 22C13.5416 22 14.5559 21.3993 16.5847 20.1979L17.2708 19.7915C19.2995 18.5901 20.3139 17.9894 20.8708 17C21.4277 16.0106 21.4277 14.8092 21.4277 12.4063V11.5937C21.4277 9.19084 21.4277 7.98943 20.8708 7C20.3139 6.01057 19.2995 5.40987 17.2708 4.20846L16.5847 3.80211C14.5559 2.6007 13.5416 2 12.4277 2ZM8.67773 12C8.67773 9.92893 10.3567 8.25 12.4277 8.25C14.4988 8.25 16.1777 9.92893 16.1777 12C16.1777 14.0711 14.4988 15.75 12.4277 15.75C10.3567 15.75 8.67773 14.0711 8.67773 12Z",
  pause:
    "M2 6C2 4.11438 2 3.17157 2.58579 2.58579C3.17157 2 4.11438 2 6 2C7.88562 2 8.82843 2 9.41421 2.58579C10 3.17157 10 4.11438 10 6V18C10 19.8856 10 20.8284 9.41421 21.4142C8.82843 22 7.88562 22 6 22C4.11438 22 3.17157 22 2.58579 21.4142C2 20.8284 2 19.8856 2 18V6ZM14 6C14 4.11438 14 3.17157 14.5858 2.58579C15.1716 2 16.1144 2 18 2C19.8856 2 20.8284 2 21.4142 2.58579C22 3.17157 22 4.11438 22 6V18C22 19.8856 22 20.8284 21.4142 21.4142C20.8284 22 19.8856 22 18 22C16.1144 22 15.1716 22 14.5858 21.4142C14 20.8284 14 19.8856 14 18V6Z",
  chevron:
    "M9.29 6.71c-.39.39-.39 1.02 0 1.41L13.17 12l-3.88 3.88c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0l4.59-4.59c.39-.39.39-1.02 0-1.41L10.7 6.7c-.38-.38-1.02-.38-1.41.01Z",
  prev:
    "M5.75 5.5C5.75 5.08579 6.08579 4.75 6.5 4.75C6.91421 4.75 7.25 5.08579 7.25 5.5V10.3251C7.31464 10.2671 7.38351 10.2119 7.4566 10.1601L14.1888 5.38419C15.5794 4.39769 17.5039 5.392 17.5039 7.09697V16.8934C17.5039 18.5984 15.5794 19.5927 14.1888 18.6062L7.4566 13.8303C7.38351 13.7785 7.31464 13.7234 7.25 13.6653V18.5C7.25 18.9142 6.91421 19.25 6.5 19.25C6.08579 19.25 5.75 18.9142 5.75 18.5V5.5Z",
  next:
    "M18.2539 5.5C18.2539 5.08579 17.9181 4.75 17.5039 4.75C17.0897 4.75 16.7539 5.08579 16.7539 5.5V10.3251C16.6893 10.2671 16.6204 10.2119 16.5473 10.1601L9.81506 5.38419C8.42447 4.39769 6.5 5.392 6.5 7.09697V16.8934C6.5 18.5984 8.42446 19.5927 9.81506 18.6062L16.5473 13.8303C16.6204 13.7785 16.6893 13.7234 16.7539 13.6653V18.5C16.7539 18.9142 17.0897 19.25 17.5039 19.25C17.9181 19.25 18.2539 18.9142 18.2539 18.5V5.5Z",
  playpause: "M6 5h3.5v14H6zM10.5 5H14v14h-3.5zM16 5.5v13l6.5-6.5Z",
};

export function Glyph({ id, className }: { id: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path d={GLYPHS[id]} fill="currentColor" />
    </svg>
  );
}

/**
 * Status bar: title leading, play-mode glyph, transport glyph (Pause while
 * playing, Play otherwise, like the app), optional trailing text, battery.
 */
function StatusBar({
  title,
  playing = false,
  trailing,
}: {
  title: string;
  playing?: boolean;
  trailing?: string;
}) {
  return (
    <span className="ipo-ui-status">
      <span className="ipo-ui-status-title">{title}</span>
      <Glyph id="shuffle" className="ipo-ui-status-mode" />
      <Glyph id={playing ? "pause" : "play"} className="ipo-ui-status-transport" />
      {trailing ? <span className="ipo-ui-status-trailing">{trailing}</span> : null}
      <span className="ipo-ui-battery" aria-hidden>
        <i className="ipo-ui-battery-body">
          <i className="ipo-ui-battery-fill" />
        </i>
        <i className="ipo-ui-battery-cap" />
      </span>
    </span>
  );
}

/**
 * The click wheel drawing: donut ring, hole edge, MENU and the three glyphs.
 * It sizes itself from the wheel's own width, so the in-device wheel and the
 * anatomy diagram share it.
 */
export function WheelFace() {
  return (
    <>
      <span className="ipo-ui-wheel-ring" />
      <span className="ipo-ui-wheel-hole" />
      <span className="ipo-ui-wheel-label ipo-ui-wheel-menu">MENU</span>
      <span className="ipo-ui-wheel-label ipo-ui-wheel-prev">
        <Glyph id="prev" />
      </span>
      <span className="ipo-ui-wheel-label ipo-ui-wheel-next">
        <Glyph id="next" />
      </span>
      <span className="ipo-ui-wheel-label ipo-ui-wheel-play">
        <Glyph id="playpause" />
      </span>
    </>
  );
}

function Wheel() {
  return (
    <span className="ipo-ui-wheel" aria-hidden>
      <WheelFace />
    </span>
  );
}

/** The classic LCD: dark bezel, phosphor plate, scanlines, narrow glare. */
function ClassicScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="ipo-ui-lcd">
      <div className="ipo-ui-recess">
        <div className="ipo-ui-plate">
          <div className="ipo-ui-screen-inner">{children}</div>
          <span className="ipo-ui-inset" aria-hidden />
          <span className="ipo-ui-glare" aria-hidden />
          <span className="ipo-ui-crt" aria-hidden />
        </div>
      </div>
    </div>
  );
}

/* Portrait screens (402 × 874 canvas) ------------------------------------ */

/** Cover with its floor reflection: the flipped art, clipped, faded by a mask. */
function ReflectedCover({
  tone,
  className,
  artClassName,
}: {
  tone: string;
  className: string;
  artClassName: string;
}) {
  return (
    <>
      <Art tone={tone} className={artClassName} />
      <span className={className} aria-hidden>
        <Art tone={tone} className="ipo-ui-flip" />
      </span>
    </>
  );
}

/** Classic skin menu: 55/45 split, 28 dp rows, blue BAR selection. */
export function MenuClassic() {
  return (
    <div className="ipo-ui ipo-ui-classic">
      <div className="ipo-ui-face" />
      <ClassicScreen>
        <StatusBar title="Pod" />
        <div className="ipo-ui-menu-split">
          <div className="ipo-ui-menu-col">
            <ul className="ipo-ui-menu">
              {MENU_ITEMS.map(([id, label, glyph], index) => (
                <li key={id} className={index === 0 ? "is-selected" : undefined}>
                  <Glyph id={glyph} className="ipo-ui-menu-glyph" />
                  <span>{label}</span>
                  {index === 0 ? <Glyph id="chevron" className="ipo-ui-menu-chevron" /> : null}
                </li>
              ))}
            </ul>
            <p className="ipo-ui-status-msg">186 songs · 12 videos</p>
          </div>
          <div className="ipo-ui-cover-col">
            <div className="ipo-ui-cover-stack">
              <ReflectedCover
                tone="dusk"
                className="ipo-ui-cover-reflection"
                artClassName="ipo-ui-cover-art"
              />
            </div>
            <p className="ipo-ui-cover-title">Nocturne</p>
          </div>
        </div>
      </ClassicScreen>
      <Wheel />
    </div>
  );
}

/** Classic Now Playing lives inside the same 350 dp LCD and click-wheel shell. */
export function NowPlayingClassic() {
  return (
    <div className="ipo-ui ipo-ui-classic">
      <div className="ipo-ui-face" />
      <ClassicScreen>
        <StatusBar title="Now Playing" playing trailing="Hold MENU · Up Next" />
        <div className="ipo-ui-np">
          <Art tone="rose" className="ipo-ui-np-bg" />
          <span className="ipo-ui-np-wash" aria-hidden />
          <div className="ipo-ui-np-row">
            <div className="ipo-ui-np-cover">
              <ReflectedCover
                tone="rose"
                className="ipo-ui-np-reflection"
                artClassName="ipo-ui-np-art"
              />
            </div>
            <div className="ipo-ui-np-copy">
              <p className="ipo-ui-np-title">Slow Burn</p>
              <p className="ipo-ui-np-artist">Kasimir · Ash &amp; Oak</p>
              <div className="ipo-ui-np-lyrics">
                <span className="ipo-ui-np-lyric">
                  <span>Fading embers in the dark</span>
                </span>
                <strong>Slow burn, slow burn</strong>
                <span className="ipo-ui-np-lyric">
                  <span>the room keeps turning</span>
                </span>
              </div>
            </div>
          </div>
          <div className="ipo-ui-np-scrub">
            <span className="ipo-ui-np-hit" style={{ "--progress": "38%" } as CSSProperties}>
              <i className="ipo-ui-np-track">
                <i className="ipo-ui-np-fill" />
              </i>
              <i className="ipo-ui-np-knob corner-round" />
            </span>
            <span className="ipo-ui-np-times">
              <span>1:24</span>
              <span>-2:16</span>
            </span>
          </div>
        </div>
      </ClassicScreen>
      <Wheel />
    </div>
  );
}

/* PhotoBrowserScreen: sample album, aspect ratios clamped to 0.45–2.2 like the app. */
export const PHOTOS: Array<[tone: string, ratio: number]> = [
  ["dusk", 1.5],
  ["moss", 0.75],
  ["ember", 1],
  ["tide", 0.75],
  ["rose", 1.78],
  ["slate", 1],
  ["tide", 0.56],
  ["ember", 1.33],
  ["slate", 0.75],
  ["dusk", 1.5],
  ["rose", 1],
  ["moss", 0.75],
  ["tide", 1.33],
  ["rose", 0.56],
  ["dusk", 0.75],
  ["slate", 1],
  ["ember", 1.78],
  ["moss", 0.75],
  ["slate", 1],
  ["ember", 1.33],
  ["tide", 0.75],
  ["dusk", 1.5],
  ["rose", 0.56],
  ["moss", 1],
];
const PHOTO_COLUMNS = 4;
export const PHOTO_SELECTED = 5;

/**
 * LazyVerticalStaggeredGrid on the 351 dp plate: four lanes, 2 dp content
 * padding and gaps, each photo dropped into the shortest lane (ties go to the
 * lowest lane).
 */
function layoutPhotos() {
  const pad = 2;
  const gap = 2;
  const lane = (351 - pad * 2 - gap * (PHOTO_COLUMNS - 1)) / PHOTO_COLUMNS;
  const ends = Array<number>(PHOTO_COLUMNS).fill(pad);
  return PHOTOS.map(([tone, ratio]) => {
    const column = ends.indexOf(Math.min(...ends));
    const height = lane / ratio;
    const tile = { tone, left: pad + column * (lane + gap), top: ends[column], width: lane, height };
    ends[column] += height + gap;
    return tile;
  });
}

export const PHOTO_TILES = layoutPhotos();

/** Focus scale: the selected photo pops, near ones ease smaller (grid distance by index). */
export function photoScale(index: number) {
  if (index === PHOTO_SELECTED) return 1.22;
  const distance =
    Math.abs(Math.trunc(index / PHOTO_COLUMNS) - Math.trunc(PHOTO_SELECTED / PHOTO_COLUMNS)) +
    Math.abs((index % PHOTO_COLUMNS) - (PHOTO_SELECTED % PHOTO_COLUMNS));
  return distance === 1 ? 0.88 : distance === 2 ? 0.93 : 0.97;
}

/** Classic skin Photos: four-lane waterfall on the phosphor bottom tone. */
export function PhotosClassic() {
  return (
    <div className="ipo-ui ipo-ui-classic">
      <div className="ipo-ui-face" />
      <ClassicScreen>
        <StatusBar title="Photos" trailing="24 photos · 3 albums" />
        <div className="ipo-ui-photos">
          {PHOTO_TILES.map(({ tone, left, top, width, height }, index) => (
            <Art
              key={index}
              tone={tone}
              className={index === PHOTO_SELECTED ? "ipo-ui-photo is-selected" : "ipo-ui-photo"}
              style={
                {
                  left: `${left}px`,
                  top: `${top}px`,
                  width: `${width}px`,
                  height: `${height}px`,
                  "--scale": photoScale(index),
                } as CSSProperties
              }
            />
          ))}
        </div>
      </ClassicScreen>
      <Wheel />
    </div>
  );
}

export const CF_ALBUMS: Array<{ tone: string; delta: number }> = [
  { tone: "slate", delta: -2 },
  { tone: "moss", delta: -1 },
  { tone: "dusk", delta: 0 },
  { tone: "rose", delta: 1 },
  { tone: "tide", delta: 2 },
];

/** Classic skin Cover Flow (AlbumsScreen.kt on the 351 × 300 dp LCD plate). */
export function AlbumsClassic() {
  return (
    <div className="ipo-ui ipo-ui-classic">
      <div className="ipo-ui-face" />
      <ClassicScreen>
        <StatusBar title="Cover Flow" playing trailing="18 albums" />
        <div className="ipo-ui-cf">
          <Art tone="dusk" className="ipo-ui-cf-bg" />
          <span className="ipo-ui-cf-wash" aria-hidden />
          <div className="ipo-ui-cf-stage">
            {CF_ALBUMS.map(({ tone, delta }) => {
              const abs = Math.abs(delta);
              const sign = Math.sign(delta);
              const x =
                delta === 0
                  ? 0
                  : sign * (85.92 + Math.max(0, abs - 1) * 28.64);
              const rot = -delta * 56;
              const scale = delta === 0 ? 1.22 : 0.55;
              const zIndex = 10 - abs;
              return (
                <div
                  key={delta}
                  className="ipo-ui-cf-item"
                  style={
                    {
                      zIndex,
                      transform: `translate3d(${x}px, 0, 0) perspective(864px) rotateY(${rot}deg) scale(${scale})`,
                    } as CSSProperties
                  }
                >
                  <ReflectedCover
                    tone={tone}
                    className="ipo-ui-cf-reflection"
                    artClassName="ipo-ui-cf-art"
                  />
                </div>
              );
            })}
          </div>
          <div className="ipo-ui-cf-bar">
            <p className="ipo-ui-cf-album">After Light</p>
            <p className="ipo-ui-cf-artist">Mira Lo</p>
          </div>
        </div>
      </ClassicScreen>
      <Wheel />
    </div>
  );
}

