import React from "react";
import { AbsoluteFill, Loop, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, Sfx, YELLOW, clamp, prog } from "../kit";

/**
 * A drawn monorail station from inside (Central Business District platform), in the same ink-outline cartoon
 * style as the team stickers. One-point perspective; the stickers live on the platform:
 * Rushdy rides through fast, Mena walks across, Khalid and Lamar work side by side, Ahmed works by the wall.
 */
const VP: [number, number] = [560, 800];
const TEAL = "#16B8A6";
const NAVY = "#1d3557";
const LINE = "#1d1a1f";

// lines toward the vanishing point, given the screen y they have at x = 400 (left/far) or x = 720 (right/far)
const yLeft = (farY: number, x: number) => VP[1] + (x - VP[0]) * ((farY - VP[1]) / (400 - VP[0]));
const yRight = (farY: number, x: number) => VP[1] + (x - VP[0]) * ((farY - VP[1]) / (720 - VP[0]));
const floorR = (x: number) => yRight(930, x);
const ceilR = (x: number) => yRight(650, x);
/** a point on the right wall: screen x, height v (0 floor → 1 ceiling) */
const RW = (x: number, v: number): [number, number] => [x, floorR(x) + v * (ceilR(x) - floorR(x))];
const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

type Who = { id: string; frames: number };
const SP: Record<string, Who> = {
  rushdy: { id: "Rushdy", frames: 52 },
  lamar: { id: "Lamar", frames: 50 },
  khalid: { id: "Khalid", frames: 100 },
  mena: { id: "Mena", frames: 98 },
  ahmed: { id: "Ahmed", frames: 73 },
};

const Char: React.FC<{ who: Who; x: number; y: number; h: number; flip?: boolean; ghost?: number; shadow?: boolean }> = ({ who, x, y, h, flip, ghost = 1, shadow = true }) => {
  const loop = Math.round((who.frames / 25) * 30);
  return (
    <>
      {shadow && (
        <div style={{ position: "absolute", left: x - h * 0.22, top: y - h * 0.035, width: h * 0.44, height: h * 0.07, borderRadius: "50%",
          background: "radial-gradient(ellipse, rgba(20,16,10,0.38), rgba(20,16,10,0) 70%)", opacity: ghost }} />
      )}
      <div style={{ position: "absolute", left: x, top: y, height: h, transform: `translate(-50%,-100%) ${flip ? "scaleX(-1)" : ""}`, transformOrigin: "50% 100%", opacity: ghost,
        filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.25))" }}>
        <Loop durationInFrames={loop} layout="none">
          <OffthreadVideo src={staticFile(`team/${who.id}.webm`)} transparent muted style={{ height: h, width: "auto" }} />
        </Loop>
      </div>
    </>
  );
};

/** The platform, train, walls and ceiling (static drawing; light sweeps are animated). */
const Hall: React.FC<{ f: number }> = ({ f }) => {
  // train geometry (left side): far end at x = 400
  const trainTop = (x: number) => yLeft(690, x);
  const trainBot = (x: number) => yLeft(930, x);
  const band = (a: number, b: number, x0: number, x1: number): [number, number][] => [[x0, yLeft(a, x0)], [x1, yLeft(a, x1)], [x1, yLeft(b, x1)], [x0, yLeft(b, x0)]];
  // floor tiles
  const radial = Array.from({ length: 22 }, (_, i) => -1300 + i * 160);
  const cross = Array.from({ length: 14 }, (_, k) => VP[1] + 130 * Math.pow(1.28, k)).filter((y) => y < 1920);
  // tactile strip along the platform edge
  const E = (t: number): [number, number] => [400 + t * (-60 - 400), 930 + t * (1300 - 930)];
  const I = (t: number): [number, number] => [414 + t * (40 - 414), 934 + t * (1372 - 934)];
  const sweep = ((f * 9) % 900) - 200; // reflection travelling along the train windows
  const ceilBeams = [0.18, 0.4, 0.58, 0.72, 0.82];
  const lerp2 = (a: [number, number], b: [number, number], s: number): [number, number] => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
  const doors = [[-40, 70], [255, 300]];
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd0ec" />
          <stop offset="1" stopColor="#e9f6f8" />
        </linearGradient>
        <linearGradient id="stCeil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3340" />
          <stop offset="1" stopColor="#465364" />
        </linearGradient>
        <linearGradient id="stFloor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfc6b4" />
          <stop offset="1" stopColor="#e6dfd0" />
        </linearGradient>
        <linearGradient id="stWallR" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#e9e3d6" />
          <stop offset="1" stopColor="#d4cdbd" />
        </linearGradient>
        <linearGradient id="stTrain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbfcfd" />
          <stop offset="1" stopColor="#dfe5ea" />
        </linearGradient>
        <filter id="stGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="10" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="stFloorClip">
          <polygon points={pts([[400, 930], [720, 930], [1080, floorR(1080)], [1080, 1920], [-900, 1920], [-900, trainBot(-900)]])} />
        </clipPath>
        <clipPath id="stEnd"><rect x={400} y={650} width={320} height={280} /></clipPath>
        <clipPath id="stTrainWin"><polygon points={pts(band(735, 800, -10, 400))} /></clipPath>
      </defs>

      {/* ceiling */}
      <polygon points={pts([[-10, -10], [1090, -10], [1090, ceilR(1090)], [720, 650], [400, 650], [-10, yLeft(650, -10)]])} fill="url(#stCeil)" />
      {ceilBeams.map((s) => {
        const L = lerp2([0, yLeft(650, 0)], VP, s);
        const Rr = lerp2([1080, ceilR(1080)], VP, s);
        return <line key={s} x1={L[0]} y1={L[1]} x2={Rr[0]} y2={Rr[1]} stroke="#1c232c" strokeWidth={14 * (1 - s) + 3} />;
      })}
      {[200, 560, 920].map((x) => {
        const s = (650 - 0) / (VP[1] - 0);
        const fx = x + (VP[0] - x) * s;
        return <polygon key={x} points={pts([[x - 34, -10], [x + 34, -10], [fx + 6, 650], [fx - 6, 650]])} fill="#fff6d8" filter="url(#stGlow)" />;
      })}

      {/* glass end wall with the CBD skyline */}
      <g clipPath="url(#stEnd)">
        <rect x={400} y={650} width={320} height={280} fill="url(#stSky)" />
        <path d="M612 930 L612 705 Q616 690 620 670 L624 655 Q628 690 632 705 L632 930 Z" fill="#7fa6ba" stroke={LINE} strokeWidth={2} />
        {[[430, 820, 26], [462, 790, 22], [492, 845, 30], [530, 770, 24], [560, 810, 34], [648, 780, 26], [680, 830, 30], [705, 800, 20]].map(([x, y, w]) => (
          <rect key={x} x={x} y={y} width={w} height={930 - y} fill="#9dbccb" stroke={LINE} strokeWidth={2} />
        ))}
        {[460, 520, 580, 640, 700].map((x) => <line key={x} x1={x} y1={650} x2={x} y2={930} stroke="#2b3440" strokeWidth={4} />)}
        <line x1={400} y1={720} x2={720} y2={720} stroke="#2b3440" strokeWidth={4} />
      </g>
      <rect x={400} y={650} width={320} height={280} fill="none" stroke={LINE} strokeWidth={5} />

      {/* right wall + livery band, a RAILHOP poster and the line map */}
      <polygon points={pts([[720, 650], [720, 930], [1090, floorR(1090)], [1090, ceilR(1090)]])} fill="url(#stWallR)" stroke={LINE} strokeWidth={5} />
      <polygon points={pts([RW(720, 0.06), RW(1090, 0.06), RW(1090, 0.12), RW(720, 0.12)])} fill={TEAL} />
      <polygon points={pts([RW(720, 0.86), RW(1090, 0.86), RW(1090, 0.95), RW(720, 0.95)])} fill={NAVY} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const x = 735 + i * 52;
        const [cx, cy] = RW(x, 0.905);
        return <circle key={i} cx={cx} cy={cy} r={6 + i * 0.9} fill={i === 3 ? YELLOW : "#fff"} stroke={LINE} strokeWidth={2} />;
      })}
      {/* poster */}
      <polygon points={pts([RW(780, 0.36), RW(905, 0.36), RW(905, 0.76), RW(780, 0.76)])} fill="#0f1720" stroke={LINE} strokeWidth={5} />
      {(() => {
        // RAILHOP mark drawn on the wall plane (polyline through the projected logo path)
        const m = (u: number, v: number) => RW(800 + u * 85, 0.47 + v * 0.22);
        const mark: [number, number][] = [m(0.15, 0.05), m(0.15, 0.85), m(0.3, 0.95), m(0.7, 0.1), m(0.85, 0.15), m(0.85, 0.95)];
        const a = m(0.15, 0.05), b = m(0.85, 0.95);
        return (
          <g>
            <polyline points={pts(mark)} fill="none" stroke={TEAL} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
            <circle cx={a[0]} cy={a[1]} r={7} fill="#fff" />
            <circle cx={b[0]} cy={b[1]} r={7} fill="#4C85E8" />
          </g>
        );
      })()}
      {(() => {
        const [x, y] = RW(842, 0.41);
        const k = (ceilR(842) - floorR(842)) / 600;
        return (
          <text transform={`matrix(0.62, ${0.8125 - 1.75 * 0.41}, 0, 1, ${x}, ${y})`} textAnchor="middle" fontFamily="Anton, Impact, sans-serif" fontSize={64 * k} fill="#fff" letterSpacing={2}>
            RAILHOP
          </text>
        );
      })()}

      {/* left wall above the train */}
      <polygon points={pts([[-10, yLeft(650, -10)], [400, 650], [400, 690], [-10, trainTop(-10)]])} fill="#3b4655" stroke={LINE} strokeWidth={4} />

      {/* floor + tiles */}
      <polygon points={pts([[400, 930], [720, 930], [1090, floorR(1090)], [1090, 1930], [-900, 1930], [-900, trainBot(-900)]])} fill="url(#stFloor)" />
      <g clipPath="url(#stFloorClip)" stroke="rgba(60,50,40,0.22)" strokeWidth={2.5}>
        {radial.map((x) => <line key={x} x1={VP[0]} y1={VP[1]} x2={x} y2={1920} />)}
        {cross.map((y) => <line key={y} x1={-900} y1={y} x2={1090} y2={y} />)}
      </g>
      {/* light pools on the floor */}
      {[[560, 1250, 380], [250, 1500, 300], [880, 1450, 320]].map(([x, y, r]) => (
        <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.28} fill="rgba(255,236,190,0.28)" style={{ filter: "blur(30px)" }} />
      ))}
      {/* tactile strip at the platform edge */}
      <polygon points={pts([E(0), E(2.4), I(2.4), I(0)])} fill={YELLOW} stroke={LINE} strokeWidth={4} />
      <polygon points={pts([E(0), E(2.4), [E(2.4)[0], E(2.4)[1] + 30], [E(0)[0], E(0)[1] + 3]])} fill="#2b2b2f" />

      {/* the monorail train at the platform */}
      <polygon points={pts([[-10, trainTop(-10)], [400, 690], [400, 930], [-10, trainBot(-10)]])} fill="url(#stTrain)" stroke={LINE} strokeWidth={6} />
      <polygon points={pts(band(735, 800, -10, 400))} fill="#1f2a36" />
      <polygon points={pts(band(838, 858, -10, 400))} fill={TEAL} />
      <polygon points={pts(band(862, 872, -10, 400))} fill={NAVY} />
      {/* window pillars + a moving reflection */}
      {[-10, 30, 110, 170, 225, 300, 340, 372].map((x) => (
        <line key={x} x1={x} y1={yLeft(735, x)} x2={x} y2={yLeft(800, x)} stroke="#e8edf1" strokeWidth={Math.max(2, (400 - x) * 0.03)} />
      ))}
      <polygon points={pts([[sweep, yLeft(735, sweep)], [sweep + 60, yLeft(735, sweep + 60)], [sweep + 20, yLeft(800, sweep + 20)], [sweep - 40, yLeft(800, sweep - 40)]])}
        fill="rgba(255,255,255,0.22)" clipPath="url(#stTrainWin)" />
      {doors.map(([a, b]) => (
        <g key={a}>
          <polygon points={pts([[a, yLeft(712, a)], [b, yLeft(712, b)], [b, yLeft(920, b)], [a, yLeft(920, a)]])} fill="#c9d2da" stroke={LINE} strokeWidth={4} />
          <line x1={(a + b) / 2} y1={yLeft(712, (a + b) / 2)} x2={(a + b) / 2} y2={yLeft(920, (a + b) / 2)} stroke={LINE} strokeWidth={3} />
          <polygon points={pts([[a + (b - a) * 0.12, yLeft(735, a)], [b - (b - a) * 0.12, yLeft(735, b)], [b - (b - a) * 0.12, yLeft(800, b)], [a + (b - a) * 0.12, yLeft(800, a)]])} fill="#26323f" />
        </g>
      ))}
      <path d={`M -10 ${trainTop(-10) - 30} Q 180 ${yLeft(690, 180) - 34} 400 684`} fill="none" stroke={LINE} strokeWidth={5} />

      {/* pillars */}
      {[[330, 1060], [1035, 1250]].map(([x, fy]) => {
        const d = fy - VP[1];
        const w = d * 0.27;
        const top = VP[1] - 1.154 * d;
        return (
          <g key={x}>
            <rect x={x - w / 2} y={top - 20} width={w} height={fy - top + 20} fill="#d9d2c4" stroke={LINE} strokeWidth={5} />
            <rect x={x - w / 2} y={top - 20} width={w * 0.28} height={fy - top + 20} fill="#bdb4a3" />
            <rect x={x - w * 0.62} y={fy - 14} width={w * 1.24} height={16} fill="#a59c8a" stroke={LINE} strokeWidth={4} />
          </g>
        );
      })}

      {/* hanging station sign (as on the real platform: Arabic + English) */}
      <line x1={360} y1={250} x2={360} y2={392} stroke={LINE} strokeWidth={5} />
      <line x1={760} y1={262} x2={760} y2={392} stroke={LINE} strokeWidth={5} />
      <rect x={292} y={390} width={536} height={150} rx={14} fill="#fbfbf8" stroke={LINE} strokeWidth={6} />
      <rect x={292} y={518} width={536} height={22} fill={TEAL} stroke={LINE} strokeWidth={0} />
      <text x={560} y={452} textAnchor="middle" fontFamily="'Geeza Pro', 'Noto Naskh Arabic', sans-serif" fontWeight={700} fontSize={44} fill={NAVY}>حي المال والأعمال</text>
      <text x={560} y={500} textAnchor="middle" fontFamily={BODY} fontWeight={800} fontSize={30} fill={NAVY} letterSpacing={1}>Central Business District</text>
    </svg>
  );
};

/** Rushdy's speed lines (ink) trailing behind the bike. */
const Speed: React.FC<{ x: number; y: number; h: number; dir: 1 | -1; o: number }> = ({ x, y, h, dir, o }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o }}>
    {[0.25, 0.45, 0.62, 0.8].map((k, i) => {
      const yy = y - h * k;
      const x0 = x - dir * h * (0.32 + (i % 2) * 0.06);
      const len = h * (0.5 + 0.2 * ((i * 7) % 3));
      return <line key={k} x1={x0} y1={yy} x2={x0 - dir * len} y2={yy} stroke={INK} strokeWidth={8} strokeLinecap="round" />;
    })}
  </svg>
);

export const Station: React.FC = () => {
  const f = useCurrentFrame();
  const push = 1 + 0.05 * prog(f, 0, 120, (x) => x);
  const drift = -24 * prog(f, 0, 120, (x) => x);

  // Mena walks forward (his sticker faces right): in from the left, across the platform, and out of frame on the right
  const menaX = interpolate(f, [0, 112], [60, 1250], clamp);
  // Rushdy: one fast pass left → right in the foreground, then back right → left a little further away
  const r1 = interpolate(f, [16, 52], [-330, 1420], clamp);
  const r2 = interpolate(f, [66, 100], [1420, -330], clamp);
  const pass1 = f >= 16 && f <= 52;
  const pass2 = f >= 66 && f <= 100;

  return (
    <AbsoluteFill style={{ background: "#0a0d12", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateX(${drift * 0.5}px) scale(${push})`, transformOrigin: "560px 900px" }}>
        <Hall f={f} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `translateX(${drift}px) scale(${push})`, transformOrigin: "560px 900px" }}>
        {/* back to front */}
        <Char who={SP.ahmed} x={735} y={1125} h={300} />
        {pass2 && (
          <>
            <Speed x={r2} y={1215} h={330} dir={-1} o={0.8} />
            <Char who={SP.rushdy} x={r2 + 34} y={1215} h={330} flip ghost={0.18} shadow={false} />
            <Char who={SP.rushdy} x={r2} y={1215} h={330} flip />
          </>
        )}
        <Char who={SP.mena} x={menaX} y={1335} h={400} />
        <Char who={SP.lamar} x={610} y={1585} h={470} />
        <Char who={SP.khalid} x={840} y={1595} h={485} />
        {pass1 && (
          <>
            <Speed x={r1} y={1860} h={560} dir={1} o={0.9} />
            <Char who={SP.rushdy} x={r1 - 70} y={1860} h={560} ghost={0.15} shadow={false} />
            <Char who={SP.rushdy} x={r1 - 35} y={1860} h={560} ghost={0.25} shadow={false} />
            <Char who={SP.rushdy} x={r1} y={1860} h={560} />
          </>
        )}
      </AbsoluteFill>
      {/* warm grade + vignette, and the floor running into the dark below (the camera scrolls down into the team grid) */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,190,110,0.08), rgba(255,160,60,0.05))", mixBlendMode: "soft-light" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.4) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 140, background: "linear-gradient(180deg, rgba(10,13,18,0), #0a0d12)" }} />

      <Sfx at={0} src="wind_breeze" vol={0.18} dur={120} />
      <Sfx at={0} src="electric_hum" vol={0.08} dur={120} />
      <Sfx at={10} src="bike_bell_small" vol={0.35} />
      <Sfx at={18} src="bike_passing" vol={0.45} />
      <Sfx at={68} src="bike_passing" vol={0.35} />
      <Sfx at={60} src="bike_bell_small" vol={0.25} />
    </AbsoluteFill>
  );
};
