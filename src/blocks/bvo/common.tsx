import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, YELLOW, clamp, prog } from "../../kit";

export const TEAL = "#2EE6D6";
export const BRAND_TEAL = "#16B8A6"; // logo stroke (teammate prototype)
export const BRAND_BLUE = "#4C85E8";
export const media = (f: string) => staticFile(`blocks/bvo/${f}`);

export const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

/** Letters slam in one by one (trailer style). `jitter` scatters letters vertically/rotationally. */
export const Slam: React.FC<{
  text: string; at: number; size: number; color?: string; stroke?: number; step?: number; jitter?: number[][]; style?: React.CSSProperties; font?: string;
}> = ({ text, at, size, color = "#fff", stroke = 0, step = 2, jitter, style, font = "Anton, Impact, sans-serif" }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", justifyContent: "center", alignItems: "flex-end", ...style }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        const j = jitter?.[i] ?? [0, 0];
        return (
          <span key={i} style={{ fontFamily: font, fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color,
            WebkitTextStroke: stroke ? `${stroke}px ${INK}` : undefined, paintOrder: "stroke fill", display: "inline-block",
            opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5 + j[0] * p}px) rotate(${j[1] * p}deg) scale(${1.4 - 0.4 * p})`, textShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};

export const Flash: React.FC<{ at: number; dur?: number; color?: string; peak?: number }> = ({ at, dur = 6, color = "#fff", peak = 0.6 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 1, at + dur], [0, peak, 0], clamp);
  return o > 0 ? <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} /> : null;
};

/** Presenter on camera: plate, words behind, cut-out person, front layer. */
export const OnCam: React.FC<{ clip: string; from: number; to: number; zoom: (f: number) => number; behind?: React.ReactNode; front?: React.ReactNode; origin?: string }> = ({
  clip, from, to, zoom, behind, front, origin = "50% 40%",
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const z = zoom(f);
  const layer = (src: string, transparent: boolean) => (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origin }}>
      <Sequence from={from} durationInFrames={to - from} layout="none">
        <OffthreadVideo src={media(src)} startFrom={from} muted transparent={transparent} style={{ width: 1080, height: 1920 }} />
      </Sequence>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      {layer(`${clip}.mp4`, false)}
      <AbsoluteFill style={{ perspective: 1400 }}>{behind}</AbsoluteFill>
      {layer(`${clip}_person.webm`, true)}
      {front}
    </AbsoluteFill>
  );
};

/** One-word captions (trailer theme). */
export type Word = { at: number; end: number; w: string; key?: boolean };
export const Captions: React.FC<{ words: Word[]; hide?: (f: number, w: string) => boolean }> = ({ words, hide }) => {
  const f = useCurrentFrame();
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (f >= words[i].at) cur = i;
  if (cur < 0) return null;
  const it = words[cur];
  if (f > it.end + 4 && (cur + 1 >= words.length || f < words[cur + 1].at)) return null;
  if (hide?.(f, it.w)) return null;
  const p = prog(f, it.at, it.at + 4, Easing.out(Easing.back(3)));
  return (
    <At x={540} y={1640}>
      <div style={{ transform: `scale(${0.75 + 0.25 * p})`, fontFamily: BODY, fontWeight: 900, fontSize: 72, letterSpacing: 1, color: it.key ? YELLOW : "#fff",
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap", textTransform: "uppercase" }}>
        {it.w}
      </div>
    </At>
  );
};

/** Build word list from [start, word] pairs (seconds) with a final end time. */
export const words = (list: [number, string][], endSec: number, keys: Set<string>): Word[] =>
  list.map(([t, w], i) => ({ at: Math.round(t * 30), end: Math.round((i + 1 < list.length ? list[i + 1][0] : endSec) * 30), w, key: keys.has(w) }));

/** Voice spans for ducking. */
export const spansOf = (ws: Word[]) => {
  const S: [number, number][] = [];
  for (const wd of ws) {
    const last = S[S.length - 1];
    if (last && wd.at - last[1] <= 6) last[1] = Math.max(last[1], Math.min(wd.end, wd.at + 18));
    else S.push([wd.at, Math.min(wd.end, wd.at + 18)]);
  }
  return S;
};

/** Floating hologram of real app screens (same look as the bike ride B-roll). */
export const Holo: React.FC<{
  screens: [number, string][]; from: number; to: number; x: number; y: number; w: number; rotY?: number; beam?: [number, number] | null; ratio?: number; video?: string;
}> = ({ screens, from, to, x, y, w, rotY = -20, beam = null, ratio = 2796 / 1290, video }) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const appear = prog(f, from, from + 10, Easing.out(Easing.cubic));
  const leave = 1 - prog(f, to - 6, to);
  const flicker = f < from + 8 ? (f % 2 ? 0.6 : 1) : 1;
  const H = w * ratio;
  let ci = 0;
  for (let k = 0; k < screens.length; k++) if (f >= screens[k][0]) ci = k;
  const cur = screens[ci];
  const prev = screens[Math.max(0, ci - 1)];
  const swap = ci === 0 ? 1 : prog(f, cur[0], cur[0] + 8, Easing.inOut(Easing.cubic));
  const bob = Math.sin(f / 11) * 8;
  const left = x - w / 2;
  const top = y - H / 2 + bob;
  const by = y + H / 2 + bob - 10;
  return (
    <AbsoluteFill style={{ opacity: appear * leave * flicker }}>
      {beam && (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
          <defs>
            <linearGradient id={`beam${from}`} x1={beam[0]} y1={beam[1]} x2={x} y2={by} gradientUnits="userSpaceOnUse">
              <stop offset={0} stopColor={TEAL} stopOpacity={0.55} />
              <stop offset={1} stopColor={TEAL} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <polygon points={`${beam[0] - 10},${beam[1]} ${beam[0] + 10},${beam[1]} ${x + w * 0.42},${by} ${x - w * 0.42},${by}`} fill={`url(#beam${from})`} style={{ filter: "blur(6px)" }} />
          <circle cx={beam[0]} cy={beam[1]} r={14} fill="#bffcf6" style={{ filter: `drop-shadow(0 0 16px ${TEAL})` }} />
        </svg>
      )}
      <div style={{ position: "absolute", left, top, width: w, height: H, perspective: 1200 }}>
        <div style={{ width: "100%", height: "100%", transform: `rotateY(${rotY}deg) scale(${0.85 + 0.15 * appear})`, transformOrigin: "50% 100%",
          borderRadius: w * 0.1, overflow: "hidden", border: `3px solid ${TEAL}`, boxShadow: `0 0 30px ${TEAL}, 0 0 90px rgba(46,230,214,0.45)`, position: "relative", background: "#0b1d2a" }}>
          {video && (
            <Sequence from={from} layout="none">
              <OffthreadVideo src={media(video)} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.94 }} />
            </Sequence>
          )}
          {!video && swap < 1 && (
            <Img src={media(prev[1])} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.94 * (1 - swap), transform: `translateX(${-swap * 40}px)` }} />
          )}
          {!video && <Img src={media(cur[1])} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.94 * swap, transform: `translateX(${(1 - swap) * 40}px)` }} />}
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(46,230,214,0.09) 0px, rgba(46,230,214,0.09) 2px, transparent 2px, transparent 6px)", mixBlendMode: "screen" }} />
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${110 + f * 2}deg, transparent 40%, rgba(255,255,255,0.16) 50%, transparent 60%)` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** RAILHOP logo mark, exactly the teammate prototype's primary SVG (viewBox 44), with a draw-on. */
export const LogoMark: React.FC<{ size: number; draw: number; nodes: number; glow?: boolean }> = ({ size, draw, nodes, glow = true }) => {
  const L = 64;
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 ${size * 0.03}px ${BRAND_TEAL}) drop-shadow(0 ${size * 0.04}px ${size * 0.06}px rgba(0,0,0,0.45))` : undefined }}>
      <path d="M11 32V15C11 12.2 14.5 11 16.2 13.2L27.8 30.8C29.5 33 33 31.8 33 29V12" stroke={BRAND_TEAL} strokeWidth={3.8} strokeLinecap="round"
        strokeDasharray={L} strokeDashoffset={L * (1 - draw)} />
      <circle cx={11} cy={32} r={4.5 * Math.min(1, nodes * 1.6)} fill="#FFFFFF" />
      <circle cx={33} cy={12} r={4.5 * Math.max(0, Math.min(1, nodes * 1.6 - 0.6))} fill={BRAND_BLUE} />
    </svg>
  );
};

export const AiLabel: React.FC<{ o?: number }> = ({ o = 1 }) => (
  <div style={{ position: "absolute", right: 34, top: 120, fontFamily: BODY, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: "rgba(255,255,255,0.85)",
    textTransform: "uppercase", padding: "6px 12px", borderRadius: 6, background: "rgba(0,0,0,0.35)", opacity: o }}>
    AI illustration
  </div>
);
