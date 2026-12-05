import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  getInputProps,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Sfx, YELLOW, clamp, prog } from "../kit";
import track from "../../public/bike/track.json";

/**
 * RAILHOP bike ride — reusable B-roll (no text, no music).
 * Shots (graded clips in public/bike): app → scan/unlock → take bike → foot on pedal (wheel ignites)
 * → tyre close-up rolling off (glowing tyre + sprite-sheet smoke) → ride toward camera → ride past → ride away.
 * Input prop `sfx: false` renders it silent for reuse under other blocks.
 */

type Shot = { id: string; from: number; dur: number; start?: number; rate?: number; look: "cool" | "pop" | "warm" };
export const SHOTS: Shot[] = [
  { id: "b6742", from: 0, dur: 43, start: 0.1, rate: 1.2, look: "cool" }, // walks up, opens the app
  { id: "b6743", from: 43, dur: 30, look: "cool" }, // phone close
  { id: "b6744", from: 73, dur: 45, look: "cool" }, // scans the bike
  { id: "b6745", from: 118, dur: 48, look: "warm" }, // takes the bike
  { id: "b6746", from: 166, dur: 36, look: "pop" }, // foot on pedal → ignition
  { id: "b6747", from: 202, dur: 58, look: "pop" }, // tyre rolls off
  { id: "b6751", from: 260, dur: 47, start: 0.1, look: "warm" }, // rides toward camera
  { id: "b6753", from: 307, dur: 40, start: 0.35, look: "warm" }, // rides past
  { id: "b6754", from: 347, dur: 84, look: "warm" }, // rides away through the gate
];
export const BIKE_FRAMES = 431;

const IGNITE = 172; // foot lands on the pedal
const ROLL = 202;

/* ---------- tyre geometry (tracked at 10 fps on a 270×480 proxy → ×4 to 1080×1920) ---------- */
type Trk = [number, number, number, number];
const T47 = (track as unknown as Record<string, Trk[]>)["6747"].slice(0, 20); // valid until ~1.9 s
const smooth = (arr: number[]) => arr.map((_, i) => {
  const w = arr.slice(Math.max(0, i - 1), i + 2);
  return w.reduce((a, b) => a + b, 0) / w.length;
});
const CX = smooth(T47.map((t) => t[1] * 4));
const CY = smooth(T47.map((t) => t[2] * 4));
const R = smooth(T47.map((t) => (t[3] + 10) * 4));
const wheel47 = (lf: number) => {
  const x = Math.min(T47.length - 1.001, Math.max(0, (lf / 30) * 10));
  const i = Math.floor(x);
  const k = x - i;
  const L = (a: number[]) => a[i] * (1 - k) + a[i + 1] * k;
  return { cx: L(CX), cy: L(CY), r: L(R) };
};
const WHEEL46 = { cx: 316 * 4, cy: 224 * 4, r: 140 * 4 };

/* ---------- glowing tyre ---------- */
const GlowRing: React.FC<{ cx: number; cy: number; r: number; draw: number; spin: number; power: number }> = ({ cx, cy, r, draw, spin, power }) => {
  const C = 2 * Math.PI * r;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
      <defs>
        <filter id="bloom" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={18} result="b1" />
          <feGaussianBlur stdDeviation={46} in="SourceGraphic" result="b2" />
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="b1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#bloom)" opacity={power}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={YELLOW} strokeWidth={30} strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - draw)} transform={`rotate(-90 ${cx} ${cy})`} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#fff7d0" strokeWidth={8} strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - draw)} transform={`rotate(-90 ${cx} ${cy})`} />
        {/* travelling light streaks — show the wheel turning */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#ffffff" strokeWidth={16} strokeLinecap="round" opacity={0.9 * draw}
          strokeDasharray={`${C * 0.06} ${C * 0.19}`} strokeDashoffset={-spin} transform={`rotate(-90 ${cx} ${cy})`} />
      </g>
    </svg>
  );
};

/* ---------- sprite-sheet smoke (CC0 smoke_sheet.png: 5×5 grid of 256px frames, 21 used) ---------- */
const Puff: React.FC<{ born: number; x: number; y: number; vx: number; vy: number; size: number }> = ({ born, x, y, vx, vy, size }) => {
  const f = useCurrentFrame();
  const age = f - born;
  const LIFE = 34;
  if (age < 0 || age >= LIFE) return null;
  const idx = Math.min(20, Math.floor((age / LIFE) * 21));
  const col = idx % 5;
  const row = Math.floor(idx / 5);
  const s = size * (0.6 + 1.2 * (age / LIFE));
  const o = interpolate(age, [0, 4, LIFE * 0.5, LIFE], [0, 0.8, 0.55, 0], clamp);
  return (
    <div style={{ position: "absolute", left: x + vx * age - s / 2, top: y + vy * age - s / 2, width: s, height: s, overflow: "hidden", opacity: o,
      filter: "grayscale(0.3) sepia(0.22) brightness(1.3) blur(5px)" }}>
      <Img src={staticFile("bike/smoke_sheet.png")}
        style={{ position: "absolute", width: s * 5, height: s * 5, left: -col * s, top: -row * s, maxWidth: "none" }} />
    </div>
  );
};

const Smoke: React.FC = () => {
  const f = useCurrentFrame();
  const puffs: React.ReactNode[] = [];
  for (let b = ROLL + 2; b < ROLL + 50; b += 1) {
    const w = wheel47(b - ROLL);
    // contact patch = bottom of the tyre; bike rolls left, dust kicks back to the right and up
    const jitter = ((b * 53) % 17) - 8;
    puffs.push(
      <Puff key={b} born={b} x={w.cx + w.r * 0.15 + jitter * 10} y={w.cy + w.r * 0.98} vx={10 + (b % 3) * 5} vy={-7 - (b % 4) * 2} size={560 + ((b * 31) % 300)} />,
    );
  }
  if (f < ROLL || f > ROLL + 85) return null;
  return <AbsoluteFill>{puffs}</AbsoluteFill>;
};

/* ---------- colour looks ---------- */
const LOOK: Record<Shot["look"], string> = {
  cool: "saturate(0.9) contrast(1.05) hue-rotate(-6deg)",
  pop: "saturate(0.3) contrast(1.15) brightness(0.82)", // world drains, tyre glows
  warm: "saturate(1.15) sepia(0.12) contrast(1.06) brightness(1.03)",
};

const ScanBeam: React.FC<{ a: number; b: number }> = ({ a, b }) => {
  const f = useCurrentFrame();
  if (f < a || f > b + 8) return null;
  const p = ((f - a) % 20) / 20;
  const y = 760 + p * 520;
  const o = 1 - prog(f, b, b + 8);
  return (
    <AbsoluteFill style={{ opacity: o, mixBlendMode: "screen" }}>
      <div style={{ position: "absolute", left: 40, width: 620, top: y - 3, height: 6, background: "#7df9ff", boxShadow: "0 0 24px #7df9ff, 0 0 60px #29d4ff" }} />
      <div style={{ position: "absolute", left: 40, width: 620, top: y - 120, height: 120, background: "linear-gradient(180deg, rgba(41,212,255,0), rgba(41,212,255,0.22))" }} />
    </AbsoluteFill>
  );
};

const Flash: React.FC<{ at: number; dur?: number; color?: string; peak?: number }> = ({ at, dur = 8, color = "#fff", peak = 0.85 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 1, at + dur], [0, peak, 0], clamp);
  return <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none", mixBlendMode: "screen" }} />;
};

const Leak: React.FC<{ src: string; from: number; dur: number; start?: number; peak?: number }> = ({ src, from, dur, start = 0, peak = 0.7 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [from, from + 5, from + dur - 6, from + dur], [0, peak, peak, 0], clamp);
  return (
    <Sequence from={from} durationInFrames={dur} layout="none">
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: o }}>
        <OffthreadVideo src={staticFile(`bike/${src}`)} startFrom={Math.round(start * 30)} muted style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
    </Sequence>
  );
};

const LeakTint: React.FC<{ children: React.ReactNode; hue: number }> = ({ children, hue }) => (
  <AbsoluteFill style={{ filter: `hue-rotate(${hue}deg) saturate(1.2)` }}>{children}</AbsoluteFill>
);

export const BikeRide: React.FC = () => {
  const f = useCurrentFrame();
  const withSfx = getInputProps().sfx !== false;

  // glow: ignites when the foot lands, rides the tyre through the roll-off
  const draw = prog(f, IGNITE, IGNITE + 9, Easing.out(Easing.cubic));
  const powerIn = interpolate(f, [IGNITE, IGNITE + 4, IGNITE + 10], [0, 1.25, 1], clamp);
  const powerOut = 1 - prog(f, ROLL + 50, ROLL + 57);
  const spin = Math.max(0, f - IGNITE) ** 1.6 * 6;
  const w = f < ROLL ? WHEEL46 : wheel47(f - ROLL);
  const punch = 1 + 0.05 * interpolate(f, [IGNITE, IGNITE + 3, IGNITE + 12], [0, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SHOTS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} layout="none">
          <AbsoluteFill style={{ filter: LOOK[s.look], transform: s.id === "b6746" ? `scale(${punch})` : undefined }}>
            <OffthreadVideo src={staticFile(`bike/${s.id}.mp4`)} startFrom={Math.round((s.start ?? 0) * 30)} playbackRate={s.rate ?? 1} muted
              style={{ width: 1080, height: 1920 }} />
          </AbsoluteFill>
        </Sequence>
      ))}

      {/* cool phone section: teal wash + scan */}
      {f < 118 && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,180,220,0.18), rgba(0,40,80,0.18))", mixBlendMode: "soft-light" }} />}
      <ScanBeam a={78} b={108} />
      <Flash at={110} dur={8} color="#7df9ff" peak={0.55} />

      {/* the glow */}
      {f >= IGNITE && f < ROLL + 58 && <GlowRing cx={w.cx} cy={w.cy} r={w.r} draw={draw} spin={spin} power={powerIn * powerOut} />}
      {f >= IGNITE && f < ROLL + 58 && (
        <AbsoluteFill style={{ background: `radial-gradient(circle at ${w.cx}px ${w.cy}px, rgba(255,210,63,${0.22 * powerIn * powerOut}) 0%, rgba(255,210,63,0) 55%)`, mixBlendMode: "screen" }} />
      )}
      <Flash at={IGNITE} dur={7} color={YELLOW} peak={0.6} />
      <Smoke />

      {/* warm ride section: light leaks */}
      <Leak src="leak_amber.mp4" from={ROLL + 50} dur={20} start={4.2} peak={1} />
      <Flash at={ROLL + 56} dur={10} color="#ffe6a0" peak={0.7} />
      <Leak src="leak_amber.mp4" from={300} dur={70} start={2} peak={0.55} />
      <Leak src="leak_amber.mp4" from={383} dur={48} start={8} peak={0.4} />
      <AbsoluteFill style={{ opacity: f >= 260 ? 1 : 0, background: "linear-gradient(0deg, rgba(255,140,0,0.12), rgba(255,200,80,0.05))", mixBlendMode: "soft-light" }} />

      {/* vignette */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />

      {withSfx && (
        <>
          <Sfx at={2} src="msg_pop" vol={0.45} />
          <Sfx at={43} src="tech_slide" vol={0.35} />
          <Sfx at={76} src="scanner" vol={0.5} />
          <Sfx at={108} src="lock_success" vol={0.6} />
          <Sfx at={112} src="lock_gear" vol={0.6} />
          <Sfx at={118} src="whoosh_fast" vol={0.45} />
          <Sfx at={IGNITE - 18} src="riser" vol={0.35} dur={20} />
          <Sfx at={IGNITE} src="electric_whoosh" vol={0.7} />
          <Sfx at={IGNITE} src="sparks" vol={0.5} />
          <Sfx at={IGNITE} src="bass_hit" vol={0.55} />
          <Sfx at={ROLL} src="bike_spin_fast" vol={0.7} />
          <Sfx at={ROLL} src="electric_hum" vol={0.35} />
          <Sfx at={ROLL + 6} src="wind_swoosh" vol={0.4} />
          <Sfx at={ROLL + 52} src="shockwave" vol={0.45} dur={40} />
          <Sfx at={ROLL + 54} src="whoosh_cine" vol={0.5} />
          <Sfx at={260} src="bike_pedal" vol={0.4} dur={171} />
          <Sfx at={290} src="bike_passing" vol={0.75} />
          <Sfx at={318} src="bike_passing" vol={0.6} />
          <Sfx at={347} src="wind_breeze" vol={0.25} dur={84} />
        </>
      )}
    </AbsoluteFill>
  );
};
