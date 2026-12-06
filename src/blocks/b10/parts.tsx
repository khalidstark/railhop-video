import React from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, YELLOW, clamp, prog } from "../../kit";

export const TEAL = "#2EE6D6";
const PUB = (f: string) => staticFile(`blocks/b10/${f}`);

export const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

/** Letters slam in one by one (same as the trailer). */
export const Slam: React.FC<{ text: string; at: number; size: number; color?: string; step?: number; style?: React.CSSProperties }> = ({
  text, at, size, color = "#fff", step = 2, style,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", justifyContent: "center", ...style }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color, display: "inline-block",
            opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`, textShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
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

/** Presenter: plate → words behind → cut-out person → front layer. Same punch-zoom on plate and person. */
export const OnCam: React.FC<{ clip: "c10" | "c11"; from: number; to: number; offset: number; zoom: (f: number) => number; behind?: React.ReactNode; front?: React.ReactNode }> = ({
  clip, from, to, offset, zoom, behind, front,
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const z = zoom(f);
  const layer = (src: string, transparent: boolean) => (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: "50% 40%" }}>
      <Sequence from={from} durationInFrames={to - from} layout="none">
        <OffthreadVideo src={PUB(src)} startFrom={from - offset} muted transparent={transparent} style={{ width: 1080, height: 1920 }} />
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

/** Full-frame B-roll clip with a grade. */
export const Broll: React.FC<{ src: string; from: number; to: number; startSec?: number; rate?: number; grade?: string; zoom?: [number, number]; children?: React.ReactNode }> = ({
  src, from, to, startSec = 0, rate = 1, grade, zoom = [1.02, 1.08], children,
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const z = interpolate(f, [from, to], zoom, clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${z})`, filter: grade }}>
        <Sequence from={from} durationInFrames={to - from} layout="none">
          <OffthreadVideo src={PUB(src)} startFrom={Math.round(startSec * 30)} playbackRate={rate} muted style={{ width: 1080, height: 1920 }} />
        </Sequence>
      </AbsoluteFill>
      {children}
    </AbsoluteFill>
  );
};

/** Hologram of a real app screen, beamed from the presenter's hand (after src/bike/BikeRide.tsx). */
export const Holo: React.FC<{ src: string; from: number; to: number; x: number; y: number; w: number; rotY: number; hand: [number, number]; video?: boolean }> = ({
  src, from, to, x, y, w, rotY, hand, video = false,
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const appear = prog(f, from, from + 10, Easing.out(Easing.cubic));
  const leave = 1 - prog(f, to - 5, to);
  const flicker = f < from + 8 ? ((f - from) % 2 ? 0.6 : 1) : 1;
  const H = w * (1688 / 780);
  const bob = Math.sin((f - from) / 11) * 8;
  const top = y - H / 2 + bob;
  const bx1 = x - w * 0.42, bx2 = x + w * 0.42, by = y + H / 2 + bob - 10;
  return (
    <AbsoluteFill style={{ opacity: appear * leave * flicker }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
        <defs>
          <linearGradient id={`beam${from}`} x1={hand[0]} y1={hand[1]} x2={x} y2={by} gradientUnits="userSpaceOnUse">
            <stop offset={0} stopColor={TEAL} stopOpacity={0.55} />
            <stop offset={1} stopColor={TEAL} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <polygon points={`${hand[0] - 10},${hand[1]} ${hand[0] + 10},${hand[1]} ${bx2},${by} ${bx1},${by}`} fill={`url(#beam${from})`} style={{ filter: "blur(6px)" }} />
        <circle cx={hand[0]} cy={hand[1]} r={12} fill="#bffcf6" style={{ filter: `drop-shadow(0 0 16px ${TEAL})` }} />
      </svg>
      <div style={{ position: "absolute", left: x - w / 2, top, width: w, height: H, perspective: 1200 }}>
        <div style={{ width: "100%", height: "100%", transform: `rotateY(${rotY}deg) scale(${0.85 + 0.15 * appear})`, transformOrigin: "50% 100%",
          borderRadius: 40, overflow: "hidden", border: `3px solid ${TEAL}`, boxShadow: `0 0 30px ${TEAL}, 0 0 90px rgba(46,230,214,0.45)`, position: "relative", background: "#0b1d2a" }}>
          {video ? (
            <Sequence from={from} layout="none">
              <OffthreadVideo src={PUB(src)} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.93, filter: "saturate(1.1)" }} />
            </Sequence>
          ) : (
            <Img src={PUB(src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.93, filter: "saturate(1.1)" }} />
          )}
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(46,230,214,0.10) 0px, rgba(46,230,214,0.10) 2px, transparent 2px, transparent 6px)", mixBlendMode: "screen" }} />
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${110 + f * 2}deg, transparent 40%, rgba(255,255,255,0.18) 50%, transparent 60%)` }} />
          <div style={{ position: "absolute", inset: 0, background: "rgba(46,230,214,0.06)" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Small corner label (e.g. "AI illustration", data credits). */
export const SmallLabel: React.FC<{ text: string; right?: number; bottom?: number }> = ({ text, right = 34, bottom = 150 }) => (
  <div style={{ position: "absolute", right, bottom, fontFamily: BODY, fontWeight: 700, fontSize: 22, letterSpacing: 1.5, color: "rgba(255,255,255,0.85)",
    background: "rgba(11,11,15,0.55)", padding: "6px 14px", borderRadius: 8, textTransform: "uppercase" }}>
    {text}
  </div>
);

export { INK, YELLOW };
