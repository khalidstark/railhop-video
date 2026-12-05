import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const FPS = 30;
export const s = (sec: number) => Math.round(sec * FPS);

export const YELLOW = "#FFD23F";
export const RED = "#FF3B3B";
export const INK = "#0B0B0F";

export const HEAD = "Anton, Impact, sans-serif";
export const BODY = "Montserrat, Arial, sans-serif";

/** Load the bundled fonts once before the first frame renders. */
export const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const fonts = [
      new FontFace("Anton", `url(${staticFile("fonts/Anton-Regular.ttf")})`),
      new FontFace("Montserrat", `url(${staticFile("fonts/Montserrat-VF.ttf")})`, { weight: "100 900" }),
    ];
    Promise.all(fonts.map((f) => f.load()))
      .then((loaded) => {
        loaded.forEach((f) => document.fonts.add(f));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 progress between two frames, eased. */
export const prog = (f: number, a: number, b: number, ease = Easing.out(Easing.cubic)) =>
  interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });

/** Spring pop starting at frame `at`. */
export const usePop = (at: number, damping = 11, stiffness = 180) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - at, fps, config: { damping, stiffness, mass: 0.6 } });
};

/** One sound effect at a frame. */
/** Optional global ducking: returns a gain (0..1) for an absolute frame — used to keep SFX under the voice. */
const sfxDucks: Record<string, (absFrame: number) => number> = {};
/** Register ducking for one composition id (or "*" for every composition in the bundle). */
export const setSfxDuck = (fn: (absFrame: number) => number, compositionId = "*") => {
  sfxDucks[compositionId] = fn;
};

export const Sfx: React.FC<{ at: number; src: string; vol?: number; dur?: number; from?: number }> = ({
  at,
  src,
  vol = 0.8,
  dur,
  from = 0,
}) => {
  const { id } = useVideoConfig();
  const duck = sfxDucks[id] ?? sfxDucks["*"] ?? (() => 1);
  return (
    <Sequence from={at} durationInFrames={dur ?? 600} layout="none">
      <Audio src={staticFile(`sfx/${src}.mp3`)} volume={(lf) => vol * duck(at + lf)} startFrom={from} />
    </Sequence>
  );
};

export const Icon: React.FC<{ name: string; size: number; style?: React.CSSProperties }> = ({ name, size, style }) => (
  <Img src={staticFile(`icons/${name}.svg`)} style={{ width: size, height: size, ...style }} />
);

/** Heavy outlined headline text (reference style: bold white/yellow with black stroke + shadow). */
export const Headline: React.FC<{
  children: React.ReactNode;
  size: number;
  color?: string;
  stroke?: number;
  style?: React.CSSProperties;
}> = ({ children, size, color = "#fff", stroke = 10, style }) => (
  <div
    style={{
      fontFamily: HEAD,
      fontSize: size,
      lineHeight: 0.95,
      color,
      WebkitTextStroke: `${stroke}px ${INK}`,
      paintOrder: "stroke fill",
      textTransform: "uppercase",
      letterSpacing: 1,
      textShadow: "0 10px 30px rgba(0,0,0,0.45)",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Neon glow label (reference: glowing titles). */
export const Neon: React.FC<{ children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties }> = ({
  children,
  size,
  color = YELLOW,
  style,
}) => (
  <div
    style={{
      fontFamily: HEAD,
      fontSize: size,
      color: "#fff8d6",
      textTransform: "uppercase",
      letterSpacing: 3,
      textShadow: `0 0 8px ${color}, 0 0 22px ${color}, 0 0 48px ${color}, 0 0 90px #ff8a00`,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Pill chip. */
export const Chip: React.FC<{ children: React.ReactNode; bg?: string; color?: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  bg = "#fff",
  color = INK,
  size = 30,
  style,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: `${size * 0.35}px ${size * 0.75}px`,
      borderRadius: 999,
      background: bg,
      color,
      fontFamily: BODY,
      fontWeight: 900,
      fontSize: size,
      letterSpacing: 1.5,
      textTransform: "uppercase",
      boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Hand-drawn style red X drawn on with stroke animation. */
export const RedX: React.FC<{ at: number; size: number; style?: React.CSSProperties }> = ({ at, size, style }) => {
  const f = useCurrentFrame();
  const a = prog(f, at, at + 5);
  const b = prog(f, at + 4, at + 9);
  const L = 140;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", ...style }}>
      <path d="M12 14 Q50 52 88 88" stroke={RED} strokeWidth={13} strokeLinecap="round" fill="none"
        strokeDasharray={L} strokeDashoffset={L * (1 - a)} style={{ filter: "drop-shadow(0 4px 6px rgba(0,0,0,.5))" }} />
      <path d="M88 12 Q52 48 14 90" stroke={RED} strokeWidth={13} strokeLinecap="round" fill="none"
        strokeDasharray={L} strokeDashoffset={L * (1 - b)} style={{ filter: "drop-shadow(0 4px 6px rgba(0,0,0,.5))" }} />
    </svg>
  );
};

/** Hand-drawn red arrow. */
export const RedArrow: React.FC<{ at: number; w: number; flip?: boolean; style?: React.CSSProperties }> = ({ at, w, flip, style }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 8);
  const h = prog(f, at + 7, at + 11);
  return (
    <svg width={w} height={w * 0.5} viewBox="0 0 200 100" style={{ overflow: "visible", transform: flip ? "scaleX(-1)" : undefined, ...style }}>
      <path d="M8 70 C60 20, 120 20, 178 48" stroke={RED} strokeWidth={9} fill="none" strokeLinecap="round"
        strokeDasharray={240} strokeDashoffset={240 * (1 - p)} />
      <path d="M150 26 L182 50 L146 66" stroke={RED} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round"
        opacity={h} />
    </svg>
  );
};

/** Subtle film grain + vignette for a cinematic finish. */
export const Finish: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.42) 100%)" }} />
      <svg width="1080" height="1920" style={{ position: "absolute", opacity: 0.07, mixBlendMode: "overlay" }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} />
        </filter>
        <rect width="1080" height="1920" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
