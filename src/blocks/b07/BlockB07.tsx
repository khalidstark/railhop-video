import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, Finish, HEAD, INK, RED, Sfx, YELLOW, clamp, prog, s, setSfxDuck, useFonts } from "../../kit";
import { Clipping, M, Pin, QRCard, Sheet, Tag, Tape, torn } from "./paper";
import { WORDS } from "./words";
import { dupOfBig } from "./dedupe";
import STUDY from "../../../public/blocks/b07/study.json";
import SYS from "../../../public/blocks/b07/system.json";

/* ───────────────────────── Block 07: "Where do the zones and spots go?" ─────────────────────────
   Source: 07_VO_where-do-the-zones-go.mp4 (38.5 s). Its audio plays untouched from frame 0.
   Picture: one continuous paper wall (camera glides), her on camera only in two pinned polaroids
   (the opening question, "MILP again"), real GIS map recordings pinned as prints and zoomed through. */
export const B07_FRAMES = 1155;
const T = (sec: number) => Math.round(sec * 30);
const ease5 = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);

// voice spans (silencedetect -38 dB on the source) for SFX ducking, music ducking and caption hold
const SPEECH: [number, number][] = [
  [0.31, 4.31], [4.54, 7.93], [8.19, 10.64], [10.86, 12.8], [12.99, 13.87], [14.77, 16.65], [16.86, 18.57], [18.83, 21.3],
  [21.58, 25.02], [25.2, 27.17], [27.43, 31.35], [31.65, 34.27], [34.53, 35.75], [35.98, 38.4],
];
const speaking = (f: number, pre = 2, post = 2) => SPEECH.some(([a, b]) => f >= T(a) - pre && f <= T(b) + post);

/* ───────────────────────── world layout (wall coordinates, px) ───────────────────────── */
type Rect = { x: number; y: number; w: number; h: number; r: number };
const P1: Rect = { x: 420, y: 560, w: 540, h: 960, r: -4 }; // her, opening question
const P2: Rect = { x: 3700, y: 3520, w: 540, h: 960, r: 3 }; // her, "MILP again"
const M1: Rect = { x: 1000, y: 2480, w: 540, h: 960, r: 3 }; // map recording: 100 m demand columns
const M2: Rect = { x: 2920, y: 3280, w: 540, h: 960, r: -3 }; // map recording: zone + spots
const M3: Rect = { x: 4480, y: 2760, w: 540, h: 960, r: -2 }; // map recording: pilot stations
const SM = { x: 1700, y: 1500, w: 1050, h: 1400 }; // study printout (1500x2000 px source)
const SMK = SM.w / STUDY.W;
const smW = (p: number[]) => [SM.x - SM.w / 2 + p[0] * SMK, SM.y - SM.h / 2 + p[1] * SMK];
const SY = { x: 4760, y: 3960, w: 1400, h: 560 }; // system printout
const SYK = 1300 / SYS.W;
const syW = (p: number[]) => [SY.x - 650 + p[0] * SYK, SY.y - SY.h / 2 + 60 + p[1] * SYK];

const route = STUDY.route;
const routeMid = smW([(route.cell[0] + route.station[0]) / 2, (route.cell[1] + route.station[1]) / 2]);
const z7 = STUDY.zones.find((z) => z.id === "Z007")!;
const z7w = smW(z7.c);
const nasr = syW([(31.345 - 31.27) / 0.49 * SYS.W, (30.1 - 30.058) / 0.12 * SYS.H]);

/* ───────────────────────── camera ───────────────────────── */
type Cam = [number, number, number, number, number]; // t(s), x, y, zoom, rot(deg)
// the photo area sits 37 px above the print's centre (18 px top border, 110 px bottom border)
const fill = (t: number, R: Rect): Cam => {
  const a = (R.r * Math.PI) / 180;
  return [t, R.x + 37 * Math.sin(a), R.y - 37 * Math.cos(a), 1080 / R.w, R.r];
};
const CAM: Cam[] = [
  fill(0, P1),
  fill(2.18, P1),
  [2.95, 900, 820, 0.86, 1.5], // OSM wall
  [3.9, 1350, 1150, 0.66, 0], // streets drawn on the study map, OSM + Geofabrik cards in view
  [4.5, 1360, 1150, 0.66, 0],
  [5.8, 2780, 1330, 0.62, 1], // one calm glide to a wide hold: census, WorldPop and TfC together
  [7.95, 2800, 1380, 0.66, 0],
  [8.55, SM.x + 20, SM.y, 1.0, 0], // back to the study map: grid
  [9.25, SM.x - 5, SM.y + 100, 1.04, 0.5],
  fill(9.72, M1), // through into the map recording
  fill(10.7, M1),
  [11.25, routeMid[0], routeMid[1], 1.55, 0], // street vs straight
  [13.8, routeMid[0] + 20, routeMid[1] - 10, 1.7, -0.5],
  [14.55, z7w[0], z7w[1] + 120, 1.05, 0], // zones
  [15.6, z7w[0], z7w[1] + 100, 1.1, 0.5],
  [16.2, 1760, 3060, 0.8, -1], // MILP wall (QR cards in the band under the big words)
  [19.3, 1760, 3090, 0.84, -1],
  [20.2, 1500, 4560, 1.1, 1], // Hakimi + p-median, stacked, the MILP cards out of frame
  [21.3, 1500, 4570, 1.12, 1],
  [21.85, z7w[0] - 30, z7w[1] + 30, 1.9, 0], // spots picked inside the zone
  [23.35, z7w[0] - 30, z7w[1] + 40, 2.05, 0],
  fill(23.95, M2),
  fill(25.05, M2),
  [25.6, 2860, 4170, 1.05, 2], // solver: exact
  [27.0, 2860, 4180, 1.1, 2],
  fill(27.55, P2),
  fill(30.05, P2),
  [30.32, 4100, 3150, 0.9, 0],
  fill(30.62, M3),
  fill(32.75, M3),
  [33.2, nasr[0], nasr[1], 1.55, 1], // system printout, Nasr City end
  [34.9, nasr[0] + 40, nasr[1], 1.7, 1],
  [35.5, SY.x, SY.y, 0.74, 1],
  [36.1, 4700, 4700, 0.95, -1], // the system MILP card
  [38.5, 4700, 4710, 1.02, -1],
];
const camAt = (fr: number) => {
  const t = fr / 30;
  let i = 0;
  while (i < CAM.length - 1 && CAM[i + 1][0] <= t) i++;
  if (i >= CAM.length - 1) return CAM[CAM.length - 1].slice(1) as number[];
  const a = CAM[i], b = CAM[i + 1];
  const k = ease5(Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))));
  // zoom interpolates in log space so glides feel even
  const z = Math.exp(Math.log(a[3]) + (Math.log(b[3]) - Math.log(a[3])) * k);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, z, a[4] + (b[4] - a[4]) * k];
};
const layerTf = (c: number[], par = 1) => `translate(540px,960px) rotate(${-c[3]}deg) scale(${c[2] * (par === 1 ? 1 : 0.5 + 0.5 * par)}) translate(${-c[0] * par}px,${-c[1] * par}px)`;

/* ───────────────────────── small helpers ───────────────────────── */
const Place: React.FC<{ x: number; y: number; r?: number; children: React.ReactNode; z?: number; style?: React.CSSProperties }> = ({ x, y, r = 0, children, z, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${r}deg)`, zIndex: z, ...style }}>{children}</div>
);
const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);
/** Element lands on the wall: drops from above with a small rotation, like a print being pinned. */
const Land: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 9, Easing.out(Easing.back(1.4)));
  if (f < at) return null;
  return <div style={{ transform: `translateY(${(1 - p) * -70}px) scale(${1.08 - 0.08 * p})`, opacity: Math.min(1, p * 2.5) }}>{children}</div>;
};

/** Letters slam in one by one (trailer "big word"). */
const Slam: React.FC<{ text: string; at: number; size: number; color?: string; stroke?: number; step?: number; colors?: string[] }> = ({
  text,
  at,
  size,
  color = "#fff",
  stroke = 0,
  step = 2,
  colors,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap" }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: HEAD, fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color: colors?.[i] ?? color,
            WebkitTextStroke: stroke ? `${stroke}px ${INK}` : undefined, paintOrder: "stroke fill", display: "inline-block",
            opacity: p > 0 && colors?.[i] !== "transparent" ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`, textShadow: "0 18px 40px rgba(0,0,0,0.45)" }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};
/** Screen-space big word with 3D tilt, slam in and a quick exit. */
const Big: React.FC<{ text: string; at: number; out: number; x: number; y: number; size: number; color?: string; stroke?: number; rx?: number; ry?: number; step?: number }> = ({
  text, at, out, x, y, size, color = "#fff", stroke = 10, rx = 0, ry = 0, step = 2,
}) => {
  const f = useCurrentFrame();
  if (f < at || f > out + 6) return null;
  const o = 1 - prog(f, out, out + 6);
  const drift = (f - at) * 0.35;
  return (
    <AbsoluteFill style={{ perspective: 1400, pointerEvents: "none" }}>
      <At x={x} y={y - drift} style={{ transform: `translate(-50%,-50%) rotateX(${rx}deg) rotateY(${ry}deg) scale(${1 + 0.06 * (1 - o)})`, opacity: o }}>
        <Slam text={text} at={at} size={size} color={color} stroke={stroke} step={step} />
      </At>
    </AbsoluteFill>
  );
};

/** Pinned print that holds a video (her, or a map recording). Shows a still outside its window. */
const Screen: React.FC<{ R: Rect; src: string; from: number; dur: number; startAt?: number; poster: string; posterEnd?: string; children?: React.ReactNode; border?: string }> = ({
  R, src, from, dur, startAt = 0, poster, posterEnd, children, border = "#f7f3ea",
}) => {
  const f = useCurrentFrame();
  const live = f >= from && f < from + dur;
  return (
    <Place x={R.x} y={R.y} r={R.r} z={5}>
      <div style={{ position: "relative", width: R.w + 36, height: R.h + 110, background: border, boxShadow: "0 30px 50px rgba(0,0,0,0.45), 0 4px 6px rgba(0,0,0,0.3)" }}>
        <div style={{ position: "absolute", left: 18, top: 18, width: R.w, height: R.h, overflow: "hidden", background: "#000" }}>
          <div style={{ width: 1080, height: 1920, transform: `scale(${R.w / 1080})`, transformOrigin: "0 0", position: "relative" }}>
            {live ? (
              <Sequence from={from} durationInFrames={dur} layout="none">
                <OffthreadVideo src={M(src)} startFrom={startAt} muted style={{ width: 1080, height: 1920 }} />
              </Sequence>
            ) : (
              <Img src={M(f < from ? poster : posterEnd ?? poster)} style={{ width: 1080, height: 1920 }} />
            )}
            {children}
          </div>
        </div>
        <Tape w={170} rot={-5} style={{ left: (R.w + 36) / 2, top: 2 }} />
      </div>
    </Place>
  );
};

/* ───────────────────────── her, on camera (inside the polaroids) ───────────────────────── */
const OnCamA: React.FC = () => {
  const f = useCurrentFrame();
  const where = T(0.31);
  const q = T(2.08);
  return (
    <>
      <AbsoluteFill style={{ perspective: 1400 }}>
        {f >= where && (
          <At x={540} y={640} style={{ transform: `translate(-50%,-50%) rotateY(-16deg) rotateX(6deg)` }}>
            <Slam text="Where" at={where} size={300} color={YELLOW} step={2} />
          </At>
        )}
        {f >= q && (
          <At x={880} y={980} style={{ transform: `translate(-50%,-50%) rotate(${8 * (1 - prog(f, q, q + 6))}deg)` }}>
            <Slam text="?" at={q} size={420} color={RED} />
          </At>
        )}
      </AbsoluteFill>
      {f < T(2.8) && (
        <AbsoluteFill>
          <OffthreadVideo src={M("person_A.webm")} transparent muted style={{ width: 1080, height: 1920 }} />
        </AbsoluteFill>
      )}
    </>
  );
};
const B_START = T(26.8); // person_B.webm starts at 26.8 s
const OnCamB: React.FC = () => {
  const f = useCurrentFrame() + B_START;
  const milp = T(28.7);
  const again = T(29.38);
  return (
    <>
      <AbsoluteFill style={{ perspective: 1400 }}>
        {f >= milp - 1 && (
          <At x={540} y={560} style={{ transform: `translate(-50%,-50%) rotateY(14deg)` }}>
            <Slam text="MILP" at={milp - 1 - B_START} size={360} color={YELLOW} step={2} />
          </At>
        )}
      </AbsoluteFill>
      <AbsoluteFill>
        <OffthreadVideo src={M("person_B.webm")} transparent muted style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
      {f >= again && (
        <AbsoluteFill style={{ perspective: 1400 }}>
          <At x={560} y={1330} style={{ transform: `translate(-50%,-50%) rotateY(-10deg)` }}>
            <Slam text="again" at={again - B_START} size={190} color="#fff" stroke={9} step={2} />
          </At>
        </AbsoluteFill>
      )}
    </>
  );
};

/* ───────────────────────── the study printout (real data, layered) ───────────────────────── */
const StudyMap: React.FC = () => {
  const f = useCurrentFrame();
  const st = STUDY.station;
  const rStreets = interpolate(f, [T(2.9), T(4.25)], [0, 2700], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const rGrid = interpolate(f, [T(8.45), T(9.35)], [0, 2700], { ...clamp, easing: Easing.out(Easing.cubic) });
  const straightK = prog(f, T(11.05), T(11.55));
  const streetK = prog(f, T(11.6), T(12.75), Easing.inOut(Easing.cubic));
  const xK = f >= T(13.1);
  const routeO = 1 - prog(f, T(14.45), T(14.85));
  const zonesK = prog(f, T(14.7), T(15.6), Easing.inOut(Easing.cubic));
  const spotsAt = T(21.75);
  const linksK = prog(f, T(22.2), T(23.4), Easing.inOut(Easing.quad));
  const pts = route.path.map((p) => p.join(",")).join(" ");
  const L = route.path.reduce((acc, p, i) => (i ? acc + Math.hypot(p[0] - route.path[i - 1][0], p[1] - route.path[i - 1][1]) : 0), 0);
  const sl = Math.hypot(route.cell[0] - st[0], route.cell[1] - st[1]);
  const fmt = (n: number) => n.toLocaleString("en-US");
  const label = (at: number, x: number, y: number, txt: string, col: string, rot: number) =>
    f >= at && routeO > 0 && (
      <div style={{ opacity: routeO }}>
      <div style={{ position: "absolute", left: x * SMK, top: y * SMK, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.6 + 0.4 * prog(f, at, at + 6, Easing.out(Easing.back(2)))})` }}>
        <Tag rot={0} size={34} bg={col} color={col === INK ? "#fff" : INK}>{txt}</Tag>
      </div>
      </div>
    );
  const midS = [(route.cell[0] + st[0]) / 2, (route.cell[1] + st[1]) / 2];
  const endP = route.path[Math.floor(route.path.length * 0.62)];
  return (
    <Place x={SM.x} y={SM.y} r={0}>
      <Sheet w={SM.w + 60} h={SM.h + 60} seed={11} tint="#ece3cc">
        <div style={{ position: "absolute", left: 30, top: 30, width: SM.w, height: SM.h }}>
          <Img src={M("streets.png")} style={{ position: "absolute", inset: 0, width: SM.w, height: SM.h, clipPath: `circle(${rStreets * SMK}px at ${st[0] * SMK}px ${st[1] * SMK}px)`, mixBlendMode: "multiply" }} />
          <Img src={M("grid.png")} style={{ position: "absolute", inset: 0, width: SM.w, height: SM.h, clipPath: `circle(${rGrid * SMK}px at ${st[0] * SMK}px ${st[1] * SMK}px)`, mixBlendMode: "multiply" }} />
          <svg viewBox={`0 0 ${STUDY.W} ${STUDY.H}`} style={{ position: "absolute", inset: 0, width: SM.w, height: SM.h, overflow: "visible" }}>
            {/* zones (300 m circles drawn as polygons, OR_MODEL section 1) */}
            {STUDY.zones.map((z, i) => (
              <polygon key={z.id} points={z.poly.map((p) => p.join(",")).join(" ")} fill={`rgba(255,59,59,${0.13 * prog(f, T(14.9) + i, T(15.5) + i)})`}
                stroke="#b3201b" strokeWidth={5} strokeDasharray="1" pathLength={1} strokeDashoffset={1 - zonesK} strokeLinejoin="round" />
            ))}
            {/* p-median assignment: each 100 m block to its spot (parking_links) */}
            {linksK > 0 &&
              STUDY.links.map((l, i) => {
                const k = Math.max(0, Math.min(1, linksK * 1.6 - (i / STUDY.links.length) * 0.6));
                return k > 0 ? (
                  <line key={i} x1={l.a[0]} y1={l.a[1]} x2={l.a[0] + (l.b[0] - l.a[0]) * k} y2={l.a[1] + (l.b[1] - l.a[1]) * k} stroke={INK} strokeWidth={2.6} strokeOpacity={0.75} strokeLinecap="round" />
                ) : null;
              })}
            {/* straight line vs the real street route (cell -> station) */}
            <g opacity={routeO}>
            {straightK > 0 && (
              <line x1={route.cell[0]} y1={route.cell[1]} x2={route.cell[0] + (st[0] - route.cell[0]) * straightK} y2={route.cell[1] + (st[1] - route.cell[1]) * straightK}
                stroke={INK} strokeWidth={9} strokeDasharray="22 16" strokeLinecap="round" opacity={xK ? 0.45 : 0.9} />
            )}
            {streetK > 0 && (
              <>
                <polyline points={pts} fill="none" stroke={INK} strokeWidth={22} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - streetK)} />
                <polyline points={pts} fill="none" stroke={YELLOW} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - streetK)} />
              </>
            )}
            {f >= T(11.0) && f < T(14.7) && (
              <>
                <circle cx={route.cell[0]} cy={route.cell[1]} r={20} fill={RED} stroke={INK} strokeWidth={6} />
                <circle cx={st[0]} cy={st[1]} r={24} fill="#fff" stroke={INK} strokeWidth={8} />
              </>
            )}
            {xK && (() => {
              const a = prog(f, T(13.1), T(13.1) + 5), b = prog(f, T(13.1) + 4, T(13.1) + 9), cx = midS[0], cy = midS[1], d = 70;
              return (
                <g stroke={RED} strokeWidth={16} strokeLinecap="round" fill="none" style={{ filter: "drop-shadow(0 4px 4px rgba(0,0,0,.45))" }}>
                  <path d={`M${cx - d} ${cy - d} L${cx + d} ${cy + d}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - a} />
                  <path d={`M${cx + d} ${cy - d} L${cx - d} ${cy + d}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - b} />
                </g>
              );
            })()}
            </g>
          </svg>
          {label(T(11.35), midS[0] - 150, midS[1] - 60, `${fmt(route.straight_m)} m`, "#f6f0e1", -4)}
          {label(T(12.55), endP[0] + 190, endP[1] + 20, `${fmt(route.street_m)} m`, YELLOW, 3)}
          {/* spots chosen by the p-median (parking_spots, OSM street nodes) */}
          {STUDY.spots.map((sp, i) => {
            const at = spotsAt + (i % 12) * 1.2;
            if (f < at) return null;
            const p = prog(f, at, at + 7, Easing.out(Easing.back(2.2)));
            return (
              <div key={sp.id} style={{ position: "absolute", left: sp.p[0] * SMK, top: sp.p[1] * SMK, transform: `translate(-50%,-50%) translateY(${(1 - p) * -40}px) scale(${0.4 + 0.6 * p})` }}>
                <Pin size={30} color={RED} style={{ left: 0, top: 0 }} />
              </div>
            );
          })}
          <div style={{ position: "absolute", left: SM.w * 0.06, top: SM.h * 0.93, opacity: prog(f, T(3.6), T(4.0)) }}>
            <Tag rot={-3} size={24}>{fmt(1916699)} street segments · Geofabrik</Tag>
          </div>
        </div>
      </Sheet>
      <Pin style={{ left: 60, top: 60 }} />
      <Pin style={{ left: SM.w, top: 56 }} color="#1f5fbf" />
    </Place>
  );
};

/* ───────────────────────── system printout (sa_model headline run) ───────────────────────── */
const SystemMap: React.FC = () => {
  const f = useCurrentFrame();
  const line = SYS.line.map((p) => p.join(",")).join(" ");
  const spotsAt = T(33.28);
  const bikesAt = T(34.92);
  const hubBikes = Object.fromEntries(SYS.hubs.map((h) => [h.station_id, h.hub_bikes]));
  return (
    <Place x={SY.x} y={SY.y} r={1}>
      <Sheet w={SY.w} h={SY.h} seed={23} tint="#efe6d0">
        <svg viewBox={`0 0 ${SYS.W} ${SYS.H}`} style={{ position: "absolute", left: 50, top: 30 + 30, width: 1300, height: SYS.H * SYK, overflow: "visible" }}>
          <polyline points={line} fill="none" stroke={INK} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} opacity={0.85} />
          {SYS.stations.map((st) => (
            <circle key={st.id} cx={st.p[0]} cy={st.p[1]} r={st.open ? 12 : 6} fill={st.open && f >= T(32.9) ? YELLOW : "#f3ecdc"} stroke={INK} strokeWidth={st.open ? 5 : 3} />
          ))}
          {SYS.spots.map((sp, i) => {
            const at = spotsAt + (i % 18) * 1.1;
            if (f < at) return null;
            const p = prog(f, at, at + 6, Easing.out(Easing.back(2.4)));
            return <circle key={sp.id} cx={sp.p[0]} cy={sp.p[1]} r={6.5 * p} fill={RED} stroke={INK} strokeWidth={2} />;
          })}
          {/* bikes: one small bar per bike next to its spot / hub (2 per spot, 3-4 per hub) */}
          {f >= bikesAt &&
            SYS.spots.map((sp, i) =>
              Array.from({ length: sp.bikes }).map((_, b) => {
                const at = bikesAt + (i % 14) * 1.0 + b * 2;
                const p = prog(f, at, at + 5);
                return <rect key={sp.id + b} x={sp.p[0] + 8 + b * 6} y={sp.p[1] - 14} width={4} height={14 * p} fill={INK} />;
              }),
            )}
          {f >= bikesAt &&
            SYS.stations.filter((st) => st.open).map((st, i) =>
              Array.from({ length: hubBikes[st.id] ?? 0 }).map((_, b) => {
                const p = prog(f, bikesAt + i * 2 + b * 2, bikesAt + i * 2 + b * 2 + 5);
                return <rect key={st.id + b} x={st.p[0] - 12 + b * 6} y={st.p[1] - 34} width={4} height={14 * p} fill="#7a5b00" />;
              }),
            )}
        </svg>
      </Sheet>
      <Pin style={{ left: 40, top: 40 }} />
      <Pin style={{ left: SY.w - 40, top: 44 }} color="#1f5fbf" />
    </Place>
  );
};

/* ───────────────────────── typeset formulas (from the code) ───────────────────────── */
const SER = "'STIX Two Text', 'Times New Roman', Georgia, serif";
const V: React.FC<{ children: React.ReactNode }> = ({ children }) => <i style={{ fontFamily: SER }}>{children}</i>;
const Sum: React.FC<{ sub: string }> = ({ sub }) => (
  <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", verticalAlign: "middle", margin: "0 6px", lineHeight: 0.9 }}>
    <span style={{ fontSize: "1.5em" }}>Σ</span>
    <span style={{ fontSize: "0.5em", fontStyle: "italic" }}>{sub}</span>
  </span>
);
const Mark: React.FC<{ on: number; children: React.ReactNode; color?: string }> = ({ on, children, color = "rgba(255,210,63,0.85)" }) => (
  <span style={{ position: "relative", isolation: "isolate", display: "inline-block" }}>
    <span style={{ position: "absolute", left: -8, right: -8, top: "14%", bottom: "6%", background: color, zIndex: -1, transform: `scaleX(${on}) skewX(-6deg)`, transformOrigin: "left center", borderRadius: 4 }} />
    {children}
  </span>
);
const PMedianCard: React.FC = () => (
  <Sheet w={780} h={470} seed={31} tint="#f4eee0">
    <div style={{ position: "absolute", inset: "34px 40px", fontFamily: SER, color: INK }}>
      <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 20, letterSpacing: 3, color: "#7b6a50" }}>P-MEDIAN · ONE ZONE · scripts/15_parking_spots.py</div>
      <div style={{ fontSize: 46, marginTop: 26, whiteSpace: "nowrap" }}>
        min <Sum sub="i" />
        <Sum sub="j" /> <V>w</V>
        <sub>i</sub> <V>d</V>
        <sub>ij</sub> <V>y</V>
        <sub>ij</sub>
      </div>
      <div style={{ fontSize: 30, marginTop: 18, lineHeight: 1.45 }}>
        s.t. <Sum sub="j" /> <V>y</V><sub>ij</sub> = 1,&nbsp; <V>y</V><sub>ij</sub> ≤ <V>x</V><sub>j</sub>,&nbsp; <Sum sub="j" /> <V>x</V><sub>j</sub> = <V>k</V>,&nbsp; <V>x</V><sub>j</sub> ∈ {"{0,1}"}
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 19, marginTop: 14, color: "#5b4d38", lineHeight: 1.4 }}>
        w = demand of a 100 m block · d = walk on OSM streets (Dijkstra) · x = spot on a street node
      </div>
    </div>
  </Sheet>
);
const SolverCard: React.FC = () => (
  <Sheet w={700} h={400} seed={41} tint="#f2ecdd">
    <div style={{ position: "absolute", inset: "36px 42px", fontFamily: "'SF Mono', Menlo, monospace", fontSize: 27, color: INK, lineHeight: 1.6 }}>
      <div style={{ color: "#7b6a50" }}>scipy.optimize.milp · HiGHS</div>
      <div>options = {"{"}mip_rel_gap: 0{"}"}</div>
      <div>zones solved: 80 + 100</div>
      <div>
        p-median gap: <b>0</b> <span style={{ color: "#7b6a50" }}>(max 3e-15)</span>
      </div>
      <div>time: 20 s + 39 s</div>
    </div>
  </Sheet>
);
const SystemCard: React.FC = () => {
  const f = useCurrentFrame();
  const mP = prog(f, T(36.6), T(37.0));
  const mB = prog(f, T(37.7), T(38.1));
  return (
    <Sheet w={1000} h={760} seed={53} tint="#f4eee0">
      <div style={{ position: "absolute", inset: "40px 50px", fontFamily: SER, color: INK }}>
        <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 20, letterSpacing: 3, color: "#7b6a50" }}>SYSTEM DESIGN · scripts/sa_model.py · solve()</div>
        <div style={{ fontSize: 40, marginTop: 30, whiteSpace: "nowrap" }}>
          <Mark on={mP}>
            max <Sum sub="j" /> <V>fare</V>
            <sub>j</sub>·0.97·30.42·<V>r</V>
            <sub>j</sub>
          </Mark>{" "}
          − 514 <Sum sub="" /> <V>n</V>
        </div>
        <div style={{ fontSize: 30, marginTop: 26, lineHeight: 1.6 }}>
          <div>
            s.t.&nbsp; <Mark on={mB}>7,000 <Sum sub="" /> <V>n</V> ≤ 924,000 EGP</Mark>
          </div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;3<V>y</V><sub>s</sub> ≤ <V>n</V><sub>hub</sub> ≤ 10<V>y</V><sub>s</sub>, &nbsp;2 ≤ <V>n</V><sub>spot</sub> ≤ 6</div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<Sum sub="k" /> <V>u</V><sub>zk</sub> = <V>y</V><sub>s</sub> &nbsp;(2 to 8 spots per zone)</div>
          <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<V>r</V><sub>j</sub> ≤ 8 <V>n</V><sub>j</sub>, &nbsp;<V>y</V>, <V>u</V> ∈ {"{0,1}"}, <V>n</V> ∈ ℤ</div>
        </div>
        <div style={{ fontFamily: "'SF Mono', Menlo, monospace", fontSize: 23, marginTop: 26, color: "#2c6b2f" }}>HiGHS Status 7: Optimal</div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 20, marginTop: 8, color: "#5b4d38", letterSpacing: 1 }}>
          PITCH SCENARIO · 7 STATIONS · 7 HUBS + 43 SPOTS · 123 BIKES · CAPEX 1,011,000 EGP
        </div>
      </div>
    </Sheet>
  );
};
const HakimiCard: React.FC = () => (
  <div style={{ position: "relative", width: 640 }}>
    <Sheet w={640} h={470} seed={61} tint="#f6f1e4">
      <div style={{ position: "absolute", inset: "40px 40px", fontFamily: SER, color: INK }}>
        <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 18, letterSpacing: 3, color: "#7b6a50" }}>OPERATIONS RESEARCH · VOL. 12, NO. 3 · 1964</div>
        <div style={{ fontSize: 34, marginTop: 18, lineHeight: 1.2, fontWeight: 700 }}>Optimum Locations of Switching Centers and the Absolute Centers and Medians of a Graph</div>
        <div style={{ fontSize: 26, marginTop: 14, fontStyle: "italic" }}>S. L. Hakimi</div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 18 }}>
          <div style={{ background: "#fbf8f0", padding: 6, boxShadow: "0 1px 3px rgba(0,0,0,.2)" }}>
            <Img src={M("qr_hakimi.png")} style={{ width: 130, height: 130, display: "block" }} />
          </div>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 18, letterSpacing: 1, color: "#5b4d38", lineHeight: 1.4 }}>
            pp. 450–459
            <br />
            doi.org/10.1287/opre.12.3.450
          </div>
        </div>
      </div>
    </Sheet>
    <Tape w={150} rot={4} style={{ left: 320, top: 6 }} />
  </div>
);

/* ───────────────────────── the wall ───────────────────────── */
const yarn = (pts: number[][], sag = 90) => {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    d += ` Q${(ax + bx) / 2} ${(ay + by) / 2 + sag} ${bx} ${by}`;
  }
  return d;
};
const YARNS: { pts: number[][]; at: number }[] = [
  { pts: [[1110, 852], [SM.x - SM.w / 2 + 40, SM.y - SM.h / 2 + 60]], at: T(3.7) },
  { pts: [[3340, 842], [SM.x + SM.w / 2, SM.y - SM.h / 2 + 56]], at: T(5.9) },
  { pts: [[2600, 1622], [SM.x + SM.w / 2, SM.y + 300]], at: T(7.2) },
  { pts: [[1812, 4150], [1880, 4650]], at: T(20.4) },
  { pts: [[2920, 4000], [2920, 3800]], at: T(25.7) },
];

const Wall: React.FC = () => {
  const f = useCurrentFrame();
  const c = camAt(f);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#bfae8c" }}>
      {/* back layer: board texture, slower (parallax) */}
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: layerTf(c, 0.86) }}>
        <div style={{ position: "absolute", left: -1600, top: -1600, width: 9000, height: 8400, background: "#d6c8aa" }} />
        <div style={{ position: "absolute", left: -1600, top: -1600, width: 9000, height: 8400, backgroundImage: `url(${M("crumple_gray.png")})`, backgroundSize: "1400px 933px", mixBlendMode: "soft-light", opacity: 1 }} />
        <div style={{ position: "absolute", left: -1600, top: -1600, width: 9000, height: 8400, backgroundImage: `url(${M("crumple_gray.png")})`, backgroundSize: "2300px 1533px", backgroundPosition: "400px 300px", mixBlendMode: "multiply", opacity: 0.18 }} />
        {/* faint old sheets pinned long ago */}
        {[
          [300, 1900, -8], [2300, 200, 6], [2250, 2500, -5], [3500, 1200, 9], [700, 3300, 7], [3400, 4300, -6], [4100, 1900, 5], [5000, 3300, -9], [1500, 4600, 4],
        ].map(([x, y, r], i) => (
          <Img key={i} src={M(i % 2 ? "paper_kraft.png" : "paper_old.png")} style={{ position: "absolute", left: x - 400, top: y - 260, width: 800, transform: `rotate(${r}deg)`, opacity: 0.55, filter: "drop-shadow(0 10px 12px rgba(0,0,0,.25))" }} />
        ))}
      </div>

      {/* main layer */}
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: layerTf(c) }}>
        {/* OSM + Geofabrik */}
        <Place x={1110} y={420} r={4}>
          <Clipping img="s_osm.jpg" w={560} h={720} seed={4} pos="center" filter="contrast(1.05) sepia(0.15)" />
        </Place>
        <Place x={470} y={1420} r={-5}>
          <Clipping img="s_geofabrik.jpg" w={560} h={500} seed={6} />
        </Place>

        {/* census + WorldPop */}
        <Place x={2650} y={470} r={3}>
          <Sheet w={740} h={510} seed={7} tint="#f3ede0">
            <Img src={M("residents.jpg")} style={{ position: "absolute", left: 24, top: 24, width: 692, height: 433, objectFit: "cover" }} />
            <div style={{ position: "absolute", left: 30, bottom: 12, fontFamily: BODY, fontWeight: 900, fontSize: 18, letterSpacing: 2, color: "#5b4d38" }}>
              RESIDENTS PER KM² · 7,276 UNITS · CAPMAS-ANCHORED
            </div>
          </Sheet>
          <Pin style={{ left: 370, top: 26 }} />
        </Place>
        <Place x={2560} y={1090} r={-4}>
          <Clipping img="s_worldpop.jpg" w={600} h={380} seed={9} pos="left top" />
        </Place>

        {/* TfC OD survey */}
        <Place x={3020} y={1960} r={-2}>
          <Sheet w={860} h={680} seed={12} tint="#efe7d2">
            <Img src={M("trips.png")} style={{ position: "absolute", left: 30, top: 34, width: 800, height: 591, mixBlendMode: "multiply", clipPath: `inset(0 ${100 - 100 * prog(f, T(5.95), T(7.3), Easing.inOut(Easing.cubic))}% 0 0)` }} />
            <div style={{ position: "absolute", left: 34, bottom: 14, fontFamily: BODY, fontWeight: 900, fontSize: 18, letterSpacing: 2, color: "#5b4d38" }}>
              ORIGIN → DESTINATION · ONE LINE PER INTERVIEW · 2021–2024
            </div>
          </Sheet>
          <Pin style={{ left: 430, top: 24 }} />
        </Place>
        <Place x={3330} y={2600} r={4}>
          <Clipping img="s_tfc.jpg" w={460} h={570} seed={13} />
        </Place>

        <StudyMap />
        <Screen R={M1} src="map_grid.mp4" from={T(9.05)} dur={96} poster="map_grid_first.jpg" posterEnd="map_grid_last.jpg" />

        {/* MILP wall */}
        <Place x={1330} y={3020} r={-3}>
          <Clipping img="s_scipy.jpg" w={640} h={615} seed={15} />
        </Place>
        <Place x={2150} y={2980} r={4}>
          <Clipping img="s_highs.jpg" w={600} h={410} seed={16} filter="none" />
        </Place>
        <Place x={1500} y={4870} r={2}>
          <Land at={T(20.1)}>
            <PMedianCard />
          </Land>
        </Place>

        <Screen R={M2} src="map_spots.mp4" from={T(23.3)} dur={110} poster="map_spots_first.jpg" posterEnd="map_spots_last.jpg" />
        <Place x={2880} y={4180} r={2}>
          <SolverCard />
          <Pin style={{ left: 350, top: 24 }} />
        </Place>

        {/* her, late */}
        <Place x={P2.x} y={P2.y} r={P2.r}>
          <div style={{ position: "relative", width: P2.w + 36, height: P2.h + 110, background: "#f7f3ea", boxShadow: "0 30px 50px rgba(0,0,0,0.45)" }}>
            <div style={{ position: "absolute", left: 18, top: 18, width: P2.w, height: P2.h, overflow: "hidden", background: "#000" }}>
              <div style={{ width: 1080, height: 1920, transform: `scale(${P2.w / 1080})`, transformOrigin: "0 0", position: "relative" }}>
                {f >= B_START && f < B_START + 132 ? (
                  <Sequence from={B_START} durationInFrames={132} layout="none">
                    <OffthreadVideo src={M("src.mp4")} startFrom={B_START} muted style={{ width: 1080, height: 1920 }} />
                    <OnCamB />
                  </Sequence>
                ) : (
                  <Img src={M("still_b.jpg")} style={{ width: 1080, height: 1920 }} />
                )}
              </div>
            </div>
            <Tape w={170} rot={4} style={{ left: (P2.w + 36) / 2, top: 2 }} />
          </div>
        </Place>

        <Screen R={M3} src="map_system.mp4" from={T(30.0)} dur={110} poster="map_system_first.jpg" posterEnd="map_system_last.jpg" />
        <SystemMap />
        <Place x={4700} y={4700} r={-1}>
          <SystemCard />
          <Pin style={{ left: 500, top: 26 }} />
        </Place>

        {/* her, opening (drawn last among the left items so the pull-out starts clean) */}
        <Place x={P1.x} y={P1.y} r={P1.r}>
          <div style={{ position: "relative", width: P1.w + 36, height: P1.h + 110, background: "#f7f3ea", boxShadow: "0 30px 50px rgba(0,0,0,0.45)" }}>
            <div style={{ position: "absolute", left: 18, top: 18, width: P1.w, height: P1.h, overflow: "hidden", background: "#000" }}>
              <div style={{ width: 1080, height: 1920, transform: `scale(${P1.w / 1080})`, transformOrigin: "0 0", position: "relative" }}>
                {f < T(3.6) ? (
                  <>
                    <OffthreadVideo src={M("src.mp4")} muted style={{ width: 1080, height: 1920 }} />
                    <OnCamA />
                  </>
                ) : (
                  <Img src={M("still_a.jpg")} style={{ width: 1080, height: 1920 }} />
                )}
              </div>
            </div>
            <Tape w={170} rot={-4} style={{ left: (P1.w + 36) / 2, top: 2 }} />
          </div>
        </Place>

        {/* QR cards: drawn above every print so nothing covers them */}
        <Place x={945} y={960} r={-3} z={6}>
          <Land at={T(3.2)}>
            <QRCard qr="osm" title="OpenStreetMap" source="streets · ODbL" w={440} seed={2} titleSize={30} />
          </Land>
        </Place>
        <Place x={905} y={1610} r={3} z={6}>
          <Land at={T(3.0)}>
            <QRCard qr="geofabrik" title="Geofabrik Egypt" source="OSM extract · 2026-11-29" w={420} seed={3} />
          </Land>
        </Place>
        <Place x={3170} y={950} r={-2} z={6}>
          <Land at={T(5.5)}>
            <QRCard qr="capmas" title="Census" source="CAPMAS · via HDX" w={400} seed={8} />
          </Land>
        </Place>
        <Place x={2600} y={1435} r={3} z={6}>
          <Land at={T(5.6)}>
            <QRCard qr="worldpop" title="WorldPop 100 m" source="Egypt 2020 · CC BY 4.0" w={400} seed={10} />
          </Land>
        </Place>
        <Place x={2460} y={1700} r={-3} z={6}>
          <Land at={T(6.0)}>
            <QRCard qr="tfc" title="Transport for Cairo" source="OD survey · geonode:trip_lines · CC BY-NC" w={430} seed={14} />
          </Land>
        </Place>
        <Place x={2120} y={3570} r={-3} z={6}>
          <QRCard qr="highs" title="HiGHS" source="MILP solver · MIT licence" w={400} seed={17} />
        </Place>
        <Place x={1420} y={3560} r={2} z={6}>
          <QRCard qr="scipy" title="scipy milp" source="SciPy reference" w={400} seed={18} />
        </Place>
        <Place x={1500} y={4368} r={-2} z={6}>
          <Land at={T(19.6)}>
            <HakimiCard />
          </Land>
        </Place>

        {/* red yarn between sources and the map */}
        <svg width={6000} height={6000} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
          {YARNS.map((y, i) => {
            const k = prog(f, y.at, y.at + 14, Easing.inOut(Easing.cubic));
            if (k <= 0) return null;
            const d = yarn(y.pts);
            return (
              <g key={i}>
                <path d={d} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={9} transform="translate(5 10)" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} style={{ filter: "blur(3px)" }} />
                <path d={d} fill="none" stroke="#7A1414" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
                <path d={d} fill="none" stroke="#D32F2F" strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
              </g>
            );
          })}
        </svg>
        {YARNS.flatMap((y, i) => y.pts.map((p, j) => (f >= y.at + (j ? 12 : 0) ? <Pin key={`${i}-${j}`} style={{ left: p[0], top: p[1] }} /> : null)))}
      </div>

      {/* near layer: out-of-focus scraps, faster (parallax) */}
      <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: layerTf(c, 1.18), pointerEvents: "none" }}>
        {[
          [200, 2300, 14], [2300, 1300, -10], [2000, 2450, 8], [3600, 3000, -12], [700, 4200, 10], [3400, 4700, 6], [5200, 4300, -8], [4100, 2200, 12],
        ].map(([x, y, r], i) => (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 300, height: 120, transform: `rotate(${r}deg)`, filter: "blur(9px)", opacity: 0.8 }}>
            <Tape w={300} rot={0} style={{ left: 150, top: 60, height: 70 }} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── MILP letters ───────────────────────── */
const MILP_LINES: [string, number][] = [
  ["mixed", 16.28],
  ["integer", 16.62],
  ["linear", 17.44],
  ["programming", 17.76],
];
const FINAL_X = [321, 515, 640, 814];
const MilpWords: React.FC = () => {
  const f = useCurrentFrame();
  const a = T(16.2), col = T(18.62), end = T(19.45);
  if (f < a || f > end + 6) return null;
  const k = prog(f, col, col + 9, Easing.inOut(Easing.cubic)); // collapse
  const o = 1 - prog(f, end, end + 6);
  const size = 168;
  return (
    <AbsoluteFill style={{ perspective: 1500, opacity: o }}>
      <div style={{ position: "absolute", inset: 0, opacity: prog(f, a, a + 8), background: "linear-gradient(180deg, rgba(11,11,15,0.35) 0%, rgba(11,11,15,0.35) 58%, rgba(11,11,15,0) 64%)" }} />
      {MILP_LINES.map(([w, t], i) => {
        const at = T(t);
        if (f < at) return null;
        const y = 520 + i * 200;
        const x0 = 70;
        const iw = w[0] === "m" ? 0.746 : w[0] === "i" ? 0.227 : w[0] === "l" ? 0.397 : 0.472;
        const sx = x0 + (iw * size) / 2, fx = FINAL_X[i];
        const fy = 960;
        const fs = 400 / size;
        const lx = sx + (fx - sx) * k, ly = y + (fy - y) * k;
        return (
          <React.Fragment key={w}>
            <div style={{ position: "absolute", left: x0, top: y, transform: `translateY(-50%) rotateY(${-10 + 10 * k}deg)`, opacity: 1 - Math.min(1, k * 2.5) }}>
              <Slam text={w} at={at} size={size} color="#fff" stroke={8} step={1} colors={[ "transparent" ]} />
            </div>
            <div style={{ position: "absolute", left: lx, top: ly, transform: `translate(-50%,-50%) scale(${1 + (fs - 1) * k})` }}>
              <Slam text={w[0]} at={at} size={size} color={YELLOW} stroke={k > 0.5 ? 0 : 8} />
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/* ───────────────────────── system counters ───────────────────────── */
const Count: React.FC<{ n: string; word: string; at: number; out: number; y: number; color?: string }> = ({ n, word, at, out, y, color = YELLOW }) => {
  const f = useCurrentFrame();
  if (f < at || f > out + 6) return null;
  const o = 1 - prog(f, out, out + 6);
  return (
    <AbsoluteFill style={{ perspective: 1400, opacity: o }}>
      <At x={540} y={y} style={{ transform: "translate(-50%,-50%) rotateY(-12deg) rotateX(8deg)" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 26 }}>
          <Slam text={n} at={at} size={330} color={color} stroke={10} />
          <div style={{ paddingBottom: 30 }}>
            <Slam text={word} at={at + 4} size={130} color="#fff" stroke={8} step={1} />
          </div>
        </div>
      </At>
    </AbsoluteFill>
  );
};

/* ───────────────────────── captions ───────────────────────── */
/** Big slammed text and its on-screen frames [first, last] (mirrors the Big/MilpWords/Count/OnCam layers), for caption dedupe. */
const BIGS: [string, number, number][] = [
  ["Where", T(0.31), T(3.6) - 1],
  ["OpenStreetMap", T(3.44), T(4.38) + 6],
  ["22,220", T(6.38), T(7.95) + 6],
  ["trips", T(7.22), T(7.95) + 6],
  ["100 m", T(9.84), T(10.68) + 6],
  ...MILP_LINES.map(([w, t]) => [w, T(t), T(19.45) + 6] as [string, number, number]),
  ["MILP", T(18.62), T(19.45) + 6],
  ["p-median", T(20.24), T(21.3) + 6],
  ["Exact.", T(25.94), T(27.05) + 6],
  ["Not a guess.", T(26.44), T(27.05) + 6],
  ["MILP", T(28.7) - 1, B_START + 131],
  ["again", T(29.38), B_START + 131],
  ["7 stations", T(31.82), T(32.7) + 6],
  ["43 spots", T(33.28), T(34.3) + 6],
  ["123 bikes", T(34.92), T(35.72) + 6],
];
const bigText = (f: number) => BIGS.filter(([, a, b]) => f >= a && f <= b).map(([w]) => w);

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  let cur = -1;
  for (let i = 0; i < WORDS.length; i++) if (f >= T(Math.max(WORDS[i][0], i === 0 ? 0.31 : 0))) cur = i;
  if (cur < 0) return null;
  const [st, en, w, key] = WORDS[cur];
  const next = WORDS[cur + 1];
  const startF = T(cur === 0 ? 0.31 : st);
  if (f > T(en) + 6 && (!next || f < T(next[0]))) return null;
  if (dupOfBig(w, bigText(f))) return null; // the big word already says it
  const p =prog(f, startF, startF + 4, Easing.out(Easing.back(3)));
  return (
    <At x={540} y={1640}>
      <div style={{ transform: `scale(${0.75 + 0.25 * p})`, fontFamily: BODY, fontWeight: 900, fontSize: 72, letterSpacing: 1, color: key ? YELLOW : "#fff",
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap", textTransform: "uppercase" }}>
        {w.replace(/[,.:?]$/, "")}
      </div>
    </At>
  );
};

/* ───────────────────────── sound ───────────────────────── */
setSfxDuck((f) => (speaking(f) ? 0.3 : 1));
const musicVol = (f: number) => (speaking(f, 8, 6) ? 0.085 : 0.38) * interpolate(f, [0, 10, B07_FRAMES - 20, B07_FRAMES - 1], [0, 1, 1, 0], clamp);
const Sound: React.FC = () => {
  const withMusic = !!getInputProps().withMusic;
  return (
    <>
      <Audio src={M("src.mp4")} volume={1} />
      {withMusic && <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} volume={musicVol} />}
      <Sfx at={0} src="deep_impact" vol={0.5} />
      <Sfx at={T(2.2)} src="whoosh_cine" vol={0.6} />
      <Sfx at={T(3.42)} src="hard_pop" vol={0.5} />
      <Sfx at={T(4.3)} src="swipe_zoom" vol={0.55} />
      <Sfx at={T(6.38)} src="bass_hit" vol={0.6} />
      <Sfx at={T(7.92)} src="whoosh_fast" vol={0.55} />
      <Sfx at={T(9.55)} src="whoosh_cine" vol={0.45} />
      <Sfx at={T(9.82)} src="zoom_impact" vol={0.45} />
      <Sfx at={T(10.62)} src="tech_slide" vol={0.55} />
      <Sfx at={T(13.1)} src="glitch_break" vol={0.35} />
      <Sfx at={T(13.9)} src="deep_impact" vol={0.6} />
      <Sfx at={T(14.4)} src="sweep" vol={0.45} />
      <Sfx at={T(16.25)} src="glitch_text" vol={0.3} dur={60} />
      <Sfx at={T(18.58)} src="trailer_impact" vol={0.6} />
      <Sfx at={T(21.3)} src="whoosh_fast" vol={0.55} />
      <Sfx at={T(21.75)} src="bubble_pop" vol={0.35} />
      <Sfx at={T(23.6)} src="whoosh_cine" vol={0.4} />
      <Sfx at={T(25.02)} src="shutter" vol={0.6} />
      <Sfx at={T(25.92)} src="bass_hit" vol={0.6} />
      <Sfx at={T(27.17)} src="whoosh_cine" vol={0.55} />
      <Sfx at={T(28.66)} src="hard_pop" vol={0.5} />
      <Sfx at={T(30.05)} src="swipe_zoom" vol={0.5} />
      <Sfx at={T(31.36)} src="bass_hit" vol={0.6} />
      <Sfx at={T(32.7)} src="whoosh_fast" vol={0.45} />
      <Sfx at={T(34.28)} src="bike_bell_small" vol={0.55} />
      <Sfx at={T(35.76)} src="whoosh_fast" vol={0.5} />
      <Sfx at={T(37.72)} src="cash_register_alt" vol={0.4} />
      <Sfx at={T(38.25)} src="deep_impact" vol={0.45} />
    </>
  );
};

/* ───────────────────────── composition ───────────────────────── */
export const BlockB07: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Wall />
      <Big text="OpenStreetMap" at={T(3.44)} out={T(4.38)} x={540} y={330} size={150} color="#fff" rx={10} ry={-8} step={1} />
      <Big text="22,220" at={T(6.38)} out={T(7.95)} x={540} y={240} size={240} color={YELLOW} rx={8} ry={10} />
      <Big text="trips" at={T(7.22)} out={T(7.95)} x={560} y={430} size={130} color="#fff" rx={8} ry={10} />
      <Big text="100 m" at={T(9.84)} out={T(10.68)} x={540} y={560} size={330} color={YELLOW} rx={14} ry={-10} />
      <MilpWords />
      <Big text="p-median" at={T(20.24)} out={T(21.3)} x={540} y={290} size={180} color="#fff" rx={10} ry={8} step={1} />
      <Big text="Exact." at={T(25.94)} out={T(27.05)} x={540} y={520} size={290} color={YELLOW} rx={8} ry={-10} />
      <Big text="Not a guess." at={T(26.44)} out={T(27.05)} x={540} y={760} size={150} color="#fff" rx={8} ry={-10} step={1} />
      <Count n="7" word="stations" at={T(31.82)} out={T(32.7)} y={520} />
      <Count n="43" word="spots" at={T(33.28)} out={T(34.3)} y={430} />
      <Count n="123" word="bikes" at={T(34.92)} out={T(35.72)} y={430} />
      <Captions />
      <Finish />
      <Sound />
    </AbsoluteFill>
  );
};
