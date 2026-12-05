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
import track from "../../public/bike/track2.json";
import track46 from "../../public/bike/track46.json";

/**
 * RAILHOP bike ride — reusable B-roll (no text, no music).
 * Shots (graded clips in public/bike):
 *  app search (hologram of the real app screens) → reserve → scan/unlock → take bike
 *  → foot on pedal: the tyre floods with waving yellow paint → tyre rolls off through real smoke
 *  → ride toward camera → ride past → ride away.
 * Input prop `sfx: false` renders it silent for reuse under other blocks.
 */

type Shot = { id: string; from: number; dur: number; start?: number; rate?: number; look: "cool" | "pop" | "warm" };
export const SHOTS: Shot[] = [
  { id: "b6742", from: 0, dur: 64, start: 0, rate: 0.85, look: "cool" }, // walks up, opens the app
  { id: "b6743", from: 64, dur: 40, rate: 0.75, look: "cool" }, // phone close
  { id: "b6744", from: 104, dur: 57, rate: 0.8, look: "cool" }, // scans the bike
  { id: "b6745", from: 161, dur: 48, look: "warm" }, // takes the bike
  { id: "b6746", from: 209, dur: 36, look: "pop" }, // foot on pedal → paint floods the tyre
  { id: "b6747", from: 245, dur: 58, look: "pop" }, // tyre rolls off
  { id: "b6751", from: 303, dur: 47, start: 0.1, look: "warm" }, // rides toward camera
  { id: "b6753", from: 350, dur: 40, start: 0.35, look: "warm" }, // rides past
  { id: "b6754", from: 390, dur: 84, look: "warm" }, // rides away through the gate
];
export const BIKE_FRAMES = 474;

const IGNITE = 215; // foot lands on the pedal
const ROLL = 245;
const TEAL = "#2EE6D6";

/* ---------- tyre geometry ---------- */
// close-up (IMG_6747): annulus fit at 10 fps on a 270×480 proxy (inner rim r) → ×4 to 1080×1920
const T47 = (track as unknown as Record<string, [number, number, number][]>)["6747"];
const smooth = (arr: number[]) =>
  arr.map((_, i) => {
    const w = arr.slice(Math.max(0, i - 1), i + 2);
    return w.reduce((a, b) => a + b, 0) / w.length;
  });
const CX = smooth(T47.map((t) => t[0] * 4));
const CY = smooth(T47.map((t) => t[1] * 4));
const RR = smooth(T47.map((t) => t[2] * 4));
const wheel47 = (lf: number) => {
  const x = Math.min(T47.length - 1.001, Math.max(0, (lf / 30) * 10));
  const i = Math.floor(x);
  const k = x - i;
  const L = (a: number[]) => a[i] * (1 - k) + a[i + 1] * k;
  const r = L(RR);
  return { cx: L(CX), cy: L(CY), rIn: r * 1.0, rOut: r * 1.14 };
};
// pedal shot (IMG_6746): wheel centre off the right edge; radius measured on a full frame, centre tracked at 10 fps (540×960 proxy → ×2)
const T46 = track46 as unknown as [number, number][];
const CX46 = smooth(T46.map((t) => t[0] * 2));
const CY46 = smooth(T46.map((t) => t[1] * 2));
const wheel46 = (lf: number) => {
  const x = Math.min(T46.length - 1.001, Math.max(0, (lf / 30) * 10));
  const i = Math.floor(x);
  const k = x - i;
  return { cx: CX46[i] * (1 - k) + CX46[i + 1] * k, cy: CY46[i] * (1 - k) + CY46[i + 1] * k, rIn: 484, rOut: 554 };
};

/* ---------- waving yellow paint on the tyre ---------- */
const wavyBand = (cx: number, cy: number, rIn: number, rOut: number, t: number, sweep: number, a0: number) => {
  const N = 220;
  const span = Math.max(0.001, sweep) * Math.PI * 2;
  const wo = (th: number) =>
    rOut * (0.022 * Math.sin(6 * th + 0.22 * t) + 0.012 * Math.sin(13 * th - 0.37 * t) + 0.006 * Math.sin(29 * th + 0.61 * t));
  const wi = (th: number) => rIn * (0.016 * Math.sin(7 * th - 0.25 * t) + 0.008 * Math.sin(17 * th + 0.45 * t));
  const pts: string[] = [];
  for (let k = 0; k <= N; k++) {
    const th = a0 + (span * k) / N;
    const r = rOut + wo(th);
    pts.push(`${(cx + r * Math.cos(th)).toFixed(1)},${(cy + r * Math.sin(th)).toFixed(1)}`);
  }
  for (let k = N; k >= 0; k--) {
    const th = a0 + (span * k) / N;
    const r = rIn - wi(th);
    pts.push(`${(cx + r * Math.cos(th)).toFixed(1)},${(cy + r * Math.sin(th)).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
};

const PaintTyre: React.FC<{ cx: number; cy: number; rIn: number; rOut: number; t: number; sweep: number; alpha: number; spin: number }> = ({
  cx,
  cy,
  rIn,
  rOut,
  t,
  sweep,
  alpha,
  spin,
}) => {
  const a0 = -Math.PI / 2 + Math.PI * 0.85; // paint starts where the foot meets the pedal side and floods round
  const band = wavyBand(cx, cy, rIn, rOut, t, sweep, a0);
  const rMid = (rIn + rOut) / 2;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: alpha }}>
      <defs>
        <radialGradient id="paintFill" cx={cx} cy={cy} r={rOut} gradientUnits="userSpaceOnUse">
          <stop offset={rIn / rOut} stopColor="#E8A800" />
          <stop offset={(rIn / rOut + 1) / 2} stopColor={YELLOW} />
          <stop offset={1} stopColor="#FFE680" />
        </radialGradient>
        <filter id="paintGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={22} in="SourceAlpha" result="b" />
          <feFlood floodColor={YELLOW} floodOpacity={0.55} />
          <feComposite in2="b" operator="in" result="g" />
          <feMerge>
            <feMergeNode in="g" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#paintGlow)">
        <path d={band} fill="url(#paintFill)" />
      </g>
      {/* wet gloss: a soft highlight that slides as the wheel turns */}
      <circle cx={cx} cy={cy} r={rMid + (rOut - rIn) * 0.18} fill="none" stroke="#fffbe6" strokeOpacity={0.55} strokeWidth={(rOut - rIn) * 0.16}
        strokeLinecap="round" strokeDasharray={`${2 * Math.PI * rMid * 0.12} ${2 * Math.PI * rMid * 0.88}`}
        strokeDashoffset={-spin} transform={`rotate(${-150} ${cx} ${cy})`} style={{ filter: "blur(3px)" }} opacity={Math.min(1, sweep * 1.2)} />
    </svg>
  );
};

/** Tread texture: the same shot, masked to the tyre band, multiplied over the paint so it reads as painted rubber. */
const TreadOnPaint: React.FC<{ shot: Shot; cx: number; cy: number; rIn: number; rOut: number; alpha: number }> = ({ shot, cx, cy, rIn, rOut, alpha }) => {
  const mask = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${rIn - 4}px, black ${rIn + 6}px, black ${rOut - 6}px, transparent ${rOut + 4}px)`;
  return (
    <Sequence from={shot.from} durationInFrames={shot.dur} layout="none">
      <AbsoluteFill style={{ mixBlendMode: "multiply", opacity: alpha, WebkitMaskImage: mask, maskImage: mask, filter: "grayscale(1) brightness(2.1) contrast(1.6)" }}>
        <OffthreadVideo src={staticFile(`bike/${shot.id}.mp4`)} startFrom={Math.round((shot.start ?? 0) * 30)} playbackRate={shot.rate ?? 1} muted
          style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
    </Sequence>
  );
};

/** Paint droplets flung off the rolling tyre. */
const Droplets: React.FC = () => {
  const f = useCurrentFrame();
  const out: React.ReactNode[] = [];
  for (let b = ROLL + 8; b < ROLL + 46; b += 3) {
    const age = f - b;
    if (age < 0 || age > 18) continue;
    const w = wheel47(b - ROLL);
    const th = Math.PI * (0.15 + ((b * 37) % 40) / 100); // lower-right quadrant, thrown backwards
    const sx = w.cx + w.rOut * Math.cos(th);
    const sy = w.cy + w.rOut * Math.sin(th);
    const v = 18 + ((b * 13) % 10);
    const x = sx + Math.cos(th - Math.PI / 2) * -v * age;
    const y = sy + Math.sin(th - Math.PI / 2) * -v * age + 1.4 * age * age;
    const s = 26 - age;
    out.push(
      <div key={b} style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s * 1.25, borderRadius: "50%",
        background: `radial-gradient(circle at 35% 30%, #fff6c0, ${YELLOW} 45%, #d99a00)`, boxShadow: `0 0 12px ${YELLOW}`, opacity: 1 - age / 18 }} />,
    );
  }
  return <AbsoluteFill>{out}</AbsoluteFill>;
};

/* ---------- real smoke (Mixkit footage shot on black, screened in) ---------- */
const RealSmoke: React.FC = () => {
  const f = useCurrentFrame();
  if (f < ROLL || f > ROLL + 60) return null;
  const w = wheel47(Math.min(f - ROLL, 24)); // anchor near where the tyre bit the ground
  const contactY = w.cy + w.rOut * 0.98;
  const oGround = interpolate(f, [ROLL + 2, ROLL + 10, ROLL + 50, ROLL + 60], [0, 0.95, 0.9, 0], clamp);
  const oBillow = interpolate(f, [ROLL + 12, ROLL + 24, ROLL + 50, ROLL + 60], [0, 0.6, 0.55, 0], clamp);
  const fade = "radial-gradient(closest-side at 50% 55%, black 30%, transparent 100%)";
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      <Sequence from={ROLL} durationInFrames={60} layout="none">
        <div style={{ position: "absolute", left: w.cx - 700, top: contactY - 640, width: 1700, height: 956, opacity: oGround,
          WebkitMaskImage: fade, maskImage: fade, filter: "brightness(1.5) sepia(0.15)" }}>
          <OffthreadVideo src={staticFile("bike/smoke_ground.mp4")} muted style={{ width: "100%", height: "100%", transform: "scaleX(-1)" }} />
        </div>
      </Sequence>
      <Sequence from={ROLL + 10} durationInFrames={50} layout="none">
        <div style={{ position: "absolute", left: w.cx - 150, top: contactY - 1150, width: 820, height: 1458, opacity: oBillow,
          WebkitMaskImage: fade, maskImage: fade, filter: "brightness(1.25) sepia(0.12)" }}>
          <OffthreadVideo src={staticFile("bike/smoke_billow.mp4")} muted style={{ width: "100%", height: "100%" }} />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

/* ---------- one continuous hologram of the real app screens ---------- */
// The panel stays up through all three phone shots and glides to the free side of the frame on each cut.
const PHONE_END = 161;
const SCREENS: [number, string][] = [
  [4, "06-home"], [30, "07-search"], [64, "12-point-detail"], [86, "14-reservation"], [106, "15-scan"], [138, "16-unlocking"], [152, "17-ride"],
];
// per shot: panel centre, width, tilt, and where the phone sits (beam origin)
const POSE = [
  { at: 0, x: 912, y: 560, w: 300, rotY: -24, phone: [590, 820] },
  { at: 64, x: 895, y: 660, w: 330, rotY: -22, phone: [955, 1310] },
  { at: 104, x: 300, y: 560, w: 390, rotY: 22, phone: [470, 1270] },
];
const pose = (f: number) => {
  const ease = Easing.inOut(Easing.cubic);
  const a = f < 64 ? POSE[0] : f < 104 ? POSE[1] : POSE[2];
  const prev = f < 64 ? POSE[0] : f < 104 ? POSE[0] : POSE[1];
  const k = ease(Math.min(1, Math.max(0, (f - a.at) / 12)));
  const L = (u: number, v: number) => u + (v - u) * k;
  // in the first shot he walks toward camera, so the phone drifts down and right
  const e = Math.pow(Math.min(1, f / 62), 2.5);
  const phone = f < 64 ? [590 + 70 * e, 820 + 270 * e] : a.phone;
  return { x: L(prev.x, a.x), y: L(prev.y, a.y), w: L(prev.w, a.w), rotY: L(prev.rotY, a.rotY), phone };
};

const HoloPanel: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 4 || f >= PHONE_END) return null;
  const appear = prog(f, 4, 14, Easing.out(Easing.cubic));
  const leave = 1 - prog(f, PHONE_END - 6, PHONE_END);
  const flicker = f < 12 ? (f % 2 ? 0.6 : 1) : 1;
  const h = pose(f);
  const H = h.w * (1688 / 780);
  let ci = 0;
  for (let k = 0; k < SCREENS.length; k++) if (f >= SCREENS[k][0]) ci = k;
  const cur = SCREENS[ci];
  const prevScreen = SCREENS[Math.max(0, ci - 1)];
  const swap = ci === 0 ? 1 : prog(f, cur[0], cur[0] + 8, Easing.inOut(Easing.cubic));
  const bob = Math.sin(f / 11) * 8;
  const left = h.x - h.w / 2;
  const top = h.y - H / 2 + bob;
  const bx1 = h.x - h.w * 0.42;
  const bx2 = h.x + h.w * 0.42;
  const by = h.y + H / 2 + bob - 10;
  const beamOn = 1 - 0.85 * (Math.abs(f - 64) < 6 || Math.abs(f - 104) < 6 ? 1 : 0); // beam blinks off while the panel travels on a cut
  return (
    <AbsoluteFill style={{ opacity: appear * leave * flicker }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen", opacity: beamOn }}>
        <defs>
          <linearGradient id="beam" x1={h.phone[0]} y1={h.phone[1]} x2={h.x} y2={by} gradientUnits="userSpaceOnUse">
            <stop offset={0} stopColor={TEAL} stopOpacity={0.55} />
            <stop offset={1} stopColor={TEAL} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <polygon points={`${h.phone[0] - 10},${h.phone[1]} ${h.phone[0] + 10},${h.phone[1]} ${bx2},${by} ${bx1},${by}`} fill="url(#beam)" style={{ filter: "blur(6px)" }} />
        <circle cx={h.phone[0]} cy={h.phone[1]} r={14} fill="#bffcf6" style={{ filter: `drop-shadow(0 0 16px ${TEAL})` }} />
      </svg>
      <div style={{ position: "absolute", left, top, width: h.w, height: H, perspective: 1200 }}>
        <div style={{ width: "100%", height: "100%", transform: `rotateY(${h.rotY}deg) scale(${0.85 + 0.15 * appear})`, transformOrigin: "50% 100%",
          borderRadius: 44, overflow: "hidden", border: `3px solid ${TEAL}`, boxShadow: `0 0 30px ${TEAL}, 0 0 90px rgba(46,230,214,0.45)`, position: "relative", background: "#0b1d2a" }}>
          {swap < 1 && (
            <Img src={staticFile(`bike/app/${prevScreen[1]}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
              opacity: 0.93 * (1 - swap), transform: `translateX(${-swap * 40}px)` }} />
          )}
          <Img src={staticFile(`bike/app/${cur[1]}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
            opacity: 0.93 * swap, transform: `translateX(${(1 - swap) * 40}px)`, filter: "saturate(1.1)" }} />
          <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(46,230,214,0.10) 0px, rgba(46,230,214,0.10) 2px, transparent 2px, transparent 6px)", mixBlendMode: "screen" }} />
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${110 + f * 2}deg, transparent 40%, rgba(255,255,255,0.18) 50%, transparent 60%)` }} />
          <div style={{ position: "absolute", inset: 0, background: "rgba(46,230,214,0.06)" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};


/* ---------- golden light ring around the tyre (director's reference: thin gold circle, two bright sweeping arcs) ---------- */
const GoldRing: React.FC<{ cx: number; cy: number; r: number; draw: number; spin: number; power: number }> = ({ cx, cy, r, draw, spin, power }) => {
  const C = 2 * Math.PI * r;
  const arc = C * 0.22;
  const rot = (spin * 0.35) % 360; // the bright arcs sweep round as the wheel turns
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen", opacity: power }}>
      <defs>
        <filter id="goldGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={14} result="a" />
          <feGaussianBlur stdDeviation={42} in="SourceGraphic" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="a" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* the faint full circle */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E39A12" strokeWidth={9} opacity={0.95}
        strokeDasharray={C} strokeDashoffset={C * (1 - draw)} transform={`rotate(-90 ${cx} ${cy})`} filter="url(#goldGlow)" />
      {/* two bright arcs, opposite each other */}
      {[0, 180].map((o) => (
        <g key={o} transform={`rotate(${rot + o - 140} ${cx} ${cy})`} filter="url(#goldGlow)" opacity={draw}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FFB21A" strokeWidth={30} strokeLinecap="round" strokeDasharray={`${arc} ${C}`} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FFF8DC" strokeWidth={11} strokeLinecap="round" strokeDasharray={`${arc * 0.7} ${C}`} strokeDashoffset={-arc * 0.15} />
          <circle cx={cx} cy={cy} r={r + 14} fill="none" stroke="#FFD25A" strokeWidth={6} strokeLinecap="round" strokeDasharray={`${arc * 0.55} ${C}`} strokeDashoffset={-arc * 0.2} opacity={0.8} />
        </g>
      ))}
    </svg>
  );
};

/* ---------- cartoon smoke (SVG, ink-outlined puffs that match the team's sticker sprites) ---------- */
const INK = "#1d1a1f";
const CloudPuff: React.FC<{ x: number; y: number; size: number; scale: number; rot: number; seed: number }> = ({ x, y, size, scale, rot, seed }) => {
  // 5 overlapping circles; drawn twice: thick ink outline underneath, cream fill on top => one outlined cloud
  const R = (k: number) => ((seed * 9301 + k * 49297) % 233280) / 233280;
  const blobs = [0, 1, 2, 3, 4].map((k) => {
    const a = (k / 5) * Math.PI * 2 + R(k) * 0.8;
    const d = k === 0 ? 0 : 0.32 + 0.12 * R(k + 7);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.75, r: k === 0 ? 0.42 : 0.26 + 0.12 * R(k + 3) };
  });
  return (
    <svg width={size} height={size} viewBox="-1 -1 2 2" style={{ position: "absolute", left: x - size / 2, top: y - size / 2, overflow: "visible",
      transform: `scale(${scale}) rotate(${rot}deg)` }}>
      {blobs.map((b, i) => <circle key={`o${i}`} cx={b.x} cy={b.y} r={b.r + 0.07} fill={INK} />)}
      {blobs.map((b, i) => <circle key={`f${i}`} cx={b.x} cy={b.y} r={b.r} fill="#F6F1E7" />)}
      {/* cartoon shading + shine */}
      {blobs.slice(1, 3).map((b, i) => <circle key={`s${i}`} cx={b.x + 0.05} cy={b.y + 0.08} r={b.r * 0.62} fill="#D9D2C5" />)}
      <circle cx={blobs[0].x - 0.14} cy={blobs[0].y - 0.16} r={0.1} fill="#ffffff" />
    </svg>
  );
};

const ToonSmoke: React.FC = () => {
  const f = useCurrentFrame();
  if (f < ROLL || f >= 303) return null; // puffs end on the cut to the rider (no cloud "from nowhere" on the next shot)
  const out: React.ReactNode[] = [];
  for (let b = ROLL + 2; b < ROLL + 46; b += 3) {
    const age = f - b;
    const LIFE = 26;
    if (age < 0 || age > LIFE) continue;
    const w = wheel47(b - ROLL);
    const j = ((b * 53) % 17) - 8;
    const sx = w.cx + w.rOut * 0.2 + j * 9;
    const sy = w.cy + w.rOut * 0.96;
    // pop in with overshoot, drift back and up, then pop out (cartoon timing, no fade)
    const pop = age < 5 ? Easing.out(Easing.back(3))(age / 5) : age > LIFE - 5 ? Math.max(0, (LIFE - age) / 5) : 1;
    const grow = 1 + age * 0.04;
    const size = 260 + ((b * 31) % 160);
    out.push(
      <CloudPuff key={b} x={sx + age * (9 + (b % 3) * 3)} y={sy - age * (5 + (b % 4))} size={size} scale={pop * grow} rot={(b * 37) % 40 - 20 + age * 2} seed={b} />,
    );
  }
  // ink speed lines behind the tyre while it pulls away
  const w = wheel47(Math.min(f - ROLL, 40));
  const lines = f < ROLL + 50 ? [0, 1, 2].map((k) => {
    const y = w.cy + w.rOut * (0.55 + k * 0.17);
    const x0 = w.cx + w.rOut * (0.85 + k * 0.05);
    const len = 120 + k * 50;
    const o = interpolate(f, [ROLL + 4 + k * 2, ROLL + 8 + k * 2, ROLL + 44, ROLL + 50], [0, 1, 1, 0], clamp);
    return <line key={k} x1={x0} y1={y} x2={x0 + len} y2={y} stroke={INK} strokeWidth={9} strokeLinecap="round" opacity={o} />;
  }) : null;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>{lines}</svg>
      {out}
    </AbsoluteFill>
  );
};

/** Cartoon sparkles (4-point stars, ink-outlined) that pop where the foot lands. */
const Sparkles: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const f = useCurrentFrame();
  const age = f - at;
  if (age < 0 || age > 16) return null;
  const star = (cx: number, cy: number, s: number, d: number) => {
    const p = Math.max(0, Math.min(1, (age - d) / 4));
    const q = age - d > 10 ? Math.max(0, 1 - (age - d - 10) / 5) : 1;
    const k = s * Easing.out(Easing.back(3))(p) * q;
    const pts = `${cx},${cy - k} ${cx + k * 0.28},${cy - k * 0.28} ${cx + k},${cy} ${cx + k * 0.28},${cy + k * 0.28} ${cx},${cy + k} ${cx - k * 0.28},${cy + k * 0.28} ${cx - k},${cy} ${cx - k * 0.28},${cy - k * 0.28}`;
    return <polygon points={pts} fill={YELLOW} stroke={INK} strokeWidth={6} strokeLinejoin="round" />;
  };
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {star(x - 80, y - 110, 70, 0)}
      {star(x + 70, y - 170, 50, 2)}
      {star(x + 130, y - 40, 38, 4)}
    </svg>
  );
};

/* ---------- colour looks ---------- */
const LOOK: Record<Shot["look"], string> = {
  cool: "saturate(0.9) contrast(1.05) hue-rotate(-6deg)",
  pop: "saturate(0.3) contrast(1.15) brightness(0.7)", // world drains so the gold ring owns the frame
  warm: "saturate(1.15) sepia(0.12) contrast(1.06) brightness(1.03)",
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

export const BikeRide: React.FC = () => {
  const f = useCurrentFrame();
  const withSfx = getInputProps().sfx !== false;

  // paint floods round the tyre when the foot lands, keeps waving while it rolls, then the flare takes over
  const sweep = prog(f, IGNITE, IGNITE + 11, Easing.out(Easing.cubic));
  const alpha = interpolate(f, [IGNITE, IGNITE + 2, ROLL + 46, ROLL + 54], [0, 1, 1, 0], clamp);
  const spin = Math.max(0, f - IGNITE) ** 1.5 * 9;
  const w = f < ROLL ? wheel46(f - 209) : wheel47(f - ROLL);
  const punch = 1 + 0.05 * interpolate(f, [IGNITE, IGNITE + 3, IGNITE + 12], [0, 1, 0], clamp);
  const s46 = SHOTS[4];
  const s47 = SHOTS[5];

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

      {/* cool phone section */}
      {f < PHONE_END && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,180,220,0.16), rgba(0,40,80,0.16))", mixBlendMode: "soft-light" }} />}
      <HoloPanel />
      <Flash at={152} dur={8} color={TEAL} peak={0.45} />

      {/* painted tyre */}
      {f >= IGNITE && f < ROLL + 56 && (
        <AbsoluteFill style={{ transform: f < ROLL ? `scale(${punch})` : undefined }}>
          <GoldRing cx={w.cx} cy={w.cy} r={w.rOut + 8} draw={sweep} spin={spin} power={alpha} />
        </AbsoluteFill>
      )}
      <ToonSmoke />
      <Sparkles at={IGNITE} x={560} y={1010} />
      <Flash at={IGNITE} dur={6} color={YELLOW} peak={0.35} />

      {/* warm ride section */}
      <Leak src="leak_amber.mp4" from={ROLL + 50} dur={20} start={4.2} peak={1} />
      <Flash at={ROLL + 56} dur={10} color="#ffe6a0" peak={0.7} />
      <Leak src="leak_amber.mp4" from={343} dur={70} start={2} peak={0.55} />
      <Leak src="leak_amber.mp4" from={426} dur={48} start={8} peak={0.4} />
      <AbsoluteFill style={{ opacity: f >= 303 ? 1 : 0, background: "linear-gradient(0deg, rgba(255,140,0,0.12), rgba(255,200,80,0.05))", mixBlendMode: "soft-light" }} />

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />

      {withSfx && (
        <>
          <Sfx at={4} src="msg_pop" vol={0.4} />
          <Sfx at={5} src="electric_hum" vol={0.25} />
          <Sfx at={30} src="tech_slide" vol={0.3} />
          <Sfx at={64} src="sweep" vol={0.3} />
          <Sfx at={86} src="confirm" vol={0.35} />
          <Sfx at={104} src="sweep" vol={0.25} />
          <Sfx at={110} src="scanner" vol={0.45} />
          <Sfx at={138} src="lock_gear" vol={0.55} />
          <Sfx at={150} src="lock_success" vol={0.6} />
          <Sfx at={161} src="whoosh_fast" vol={0.45} />
          <Sfx at={IGNITE - 18} src="riser" vol={0.35} dur={20} />
          <Sfx at={IGNITE} src="electric_whoosh" vol={0.6} />
          <Sfx at={IGNITE} src="bass_hit" vol={0.55} />
          <Sfx at={IGNITE + 1} src="hard_pop" vol={0.35} />
          <Sfx at={ROLL} src="bike_spin_fast" vol={0.7} />
          <Sfx at={ROLL + 2} src="wind_swoosh" vol={0.45} />
          <Sfx at={ROLL + 52} src="shockwave" vol={0.45} dur={40} />
          <Sfx at={ROLL + 54} src="whoosh_cine" vol={0.5} />
          <Sfx at={303} src="bike_pedal" vol={0.4} dur={171} />
          <Sfx at={333} src="bike_passing" vol={0.75} />
          <Sfx at={361} src="bike_passing" vol={0.6} />
          <Sfx at={390} src="wind_breeze" vol={0.25} dur={84} />
        </>
      )}
    </AbsoluteFill>
  );
};
