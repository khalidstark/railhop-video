import React, { useEffect, useState } from "react";
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, RED, YELLOW, clamp, prog } from "../../kit";

/* ───────── the collage wall: one continuous paper board, camera glides across it ─────────
   World units = px at zoom 1. The satellite print is 4096x3072 map px shown at 0.5 → 2048x1536 world. */

export const M = 0.5; // map px → world px
type Pt = [number, number];
export type MapData = {
  W: number; H: number; geofence: string; hub: Pt;
  zones: { id: string; name: string; d: string }[];
  routes: { id: string; len: number; tier: string; pts: Pt[] }[];
  spots: { id: string; tier: string; xy: Pt }[];
  mono: Pt[][];
  stations: { id: string; name: string; xy: Pt }[];
};

export const useMapData = () => {
  const [data, setData] = useState<MapData | null>(null);
  const [handle] = useState(() => delayRender("b08 map"));
  useEffect(() => {
    fetch(staticFile("blocks/b08/map.json"))
      .then((r) => r.json())
      .then((d) => { setData(d); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [handle]);
  return data;
};

const rng = (s: number) => { const x = Math.sin(s * 9301.7 + 49297.3) * 233280; return x - Math.floor(x); };
export const torn = (seed: number, j = 1.6) => {
  const pts: string[] = []; const n = 16;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n * 100).toFixed(1)}% ${(rng(seed + i) * j).toFixed(2)}%`);
  for (let i = 1; i <= n; i++) pts.push(`${(100 - rng(seed + 40 + i) * j * 0.6).toFixed(2)}% ${(i / n * 100).toFixed(1)}%`);
  for (let i = n - 1; i >= 0; i--) pts.push(`${(i / n * 100).toFixed(1)}% ${(100 - rng(seed + 80 + i) * j).toFixed(2)}%`);
  for (let i = n - 1; i >= 1; i--) pts.push(`${(rng(seed + 120 + i) * j * 0.6).toFixed(2)}% ${(i / n * 100).toFixed(1)}%`);
  return `polygon(${pts.join(",")})`;
};

/** Point at fraction u along a polyline. */
export const along = (pts: Pt[], u: number): Pt => {
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const t = Math.max(0, Math.min(1, u)) * L[L.length - 1];
  let i = 1;
  while (i < L.length - 1 && L[i] < t) i++;
  const a = pts[i - 1], b = pts[i], k = (t - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
/** First k (0..1) of a polyline by length. */
export const partial = (pts: Pt[], k: number): Pt[] => {
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const t = Math.max(0, Math.min(1, k)) * L[L.length - 1];
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= t) out.push(pts[i]);
    else { const u = (t - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]); break; }
  }
  return out;
};
const dOf = (pts: Pt[]) => "M" + pts.map(([x, y]) => `${x},${y}`).join(" L");

/* camera: [frame, x, y, zoom] — glides with ease-in-out between keys */
export type Key = [number, number, number, number];
export const camAt = (keys: Key[], f: number) => {
  if (f <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const [f1, x1, y1, z1] = keys[i];
    const [f0, x0, y0, z0] = keys[i - 1];
    if (f <= f1) {
      const u = Easing.inOut(Easing.cubic)((f - f0) / Math.max(1, f1 - f0));
      return [f, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, Math.exp(Math.log(z0) + (Math.log(z1) - Math.log(z0)) * u)] as Key;
    }
  }
  return keys[keys.length - 1];
};

/* ───────── paper bits ───────── */
export const Tape: React.FC<{ x: number; y: number; w?: number; rot?: number }> = ({ x, y, w = 170, rot = -8 }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - 22, width: w, height: 44, transform: `rotate(${rot}deg)`,
    background: "linear-gradient(180deg, rgba(250,246,236,0.62), rgba(236,230,216,0.55))", clipPath: torn(x + y, 6),
    boxShadow: "0 2px 4px rgba(0,0,0,0.25)", mixBlendMode: "normal" }} />
);
export const Pin: React.FC<{ x: number; y: number; col?: string }> = ({ x, y, col = "#C9302C" }) => (
  <svg width={80} height={80} viewBox="-40 -40 80 80" style={{ position: "absolute", left: x - 40, top: y - 40, overflow: "visible" }}>
    <ellipse cx={12} cy={18} rx={22} ry={9} fill="rgba(0,0,0,0.45)" style={{ filter: "blur(3px)" }} />
    <ellipse cx={0} cy={6} rx={12} ry={5} fill="#6d1210" />
    <circle cx={0} cy={0} r={19} fill={col} />
    <circle cx={0} cy={0} r={19} fill="url(#b08pin)" />
    <ellipse cx={-7} cy={-8} rx={7} ry={4.5} fill="rgba(255,255,255,0.75)" />
    <defs>
      <radialGradient id="b08pin" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.3)" /><stop offset="55%" stopColor="rgba(255,255,255,0)" /><stop offset="100%" stopColor="rgba(0,0,0,0.38)" />
      </radialGradient>
    </defs>
  </svg>
);
/** Small torn paper tag with a name on it. */
export const Tag: React.FC<{ x: number; y: number; text: string; rot?: number; k?: number; size?: number; seed?: number }> = ({ x, y, text, rot = -3, k = 1, size = 30, seed = 3 }) =>
  k <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.85 + 0.15 * k})`, opacity: Math.min(1, k * 2.5),
      filter: "drop-shadow(0 6px 6px rgba(0,0,0,0.45))" }}>
      <div style={{ position: "relative", padding: "12px 22px 10px", clipPath: torn(seed, 7) }}>
        <Img src={staticFile("blocks/b08/paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "relative", fontFamily: BODY, fontWeight: 900, fontSize: size, letterSpacing: 2, color: INK, whiteSpace: "nowrap", textTransform: "uppercase" }}>{text}</div>
      </div>
    </div>
  );

/* ───────── map overlays (in map px; the print scales them) ───────── */
export type MapState = {
  fence: number; // stroke draw 0..1
  fenceFill: number; // fill 0..1
  dimOut: number; // outside darkening 0..1
  zones: number; // neighbourhood fill 0..1
  routes: number; // route draw 0..1
  mono: number; // monorail glow 0..1
  red: number; // fence turns red 0..1
  dot?: { xy: Pt; col: string; ring?: number };
  reject?: { pts: Pt[]; k: number; x: number; xAt: Pt };
  trail?: { pts: Pt[]; k: number };
};

const MapOverlay: React.FC<{ d: MapData; st: MapState; f: number }> = ({ d, st, f }) => {
  const fenceCol = st.red > 0 ? interpolateColor(st.red) : YELLOW;
  return (
    <svg width={d.W} height={d.H} viewBox={`0 0 ${d.W} ${d.H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <mask id="b08out">
          <rect x={-2000} y={-2000} width={d.W + 4000} height={d.H + 4000} fill="#fff" />
          <path d={d.geofence} fill="#000" />
        </mask>
        <pattern id="b08hatch" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="26" height="26" fill="rgba(255,210,63,0.13)" />
          <rect width="6" height="26" fill="rgba(255,210,63,0.42)" />
        </pattern>
        <filter id="b08glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {/* outside the allowed area goes dark */}
      <rect x={0} y={0} width={d.W} height={d.H} fill={`rgba(8,8,12,${0.62 * st.dimOut})`} mask="url(#b08out)" />
      {st.red > 0 && <rect x={0} y={0} width={d.W} height={d.H} fill={`rgba(255,40,40,${0.16 * st.red})`} mask="url(#b08out)" />}
      {/* fence fill */}
      <path d={d.geofence} fill={`rgba(255,210,63,${0.1 * st.fenceFill})`} />
      {/* neighbourhoods */}
      {st.zones > 0 && d.zones.filter((z) => z.id !== "NAC-GIU").map((z) => (
        <path key={z.id} d={z.d} fill="url(#b08hatch)" opacity={st.zones} />
      ))}
      {/* monorail */}
      {d.mono.map((m, i) => (
        <g key={i}>
          <path d={dOf(m)} fill="none" stroke="rgba(10,10,14,0.85)" strokeWidth={14} strokeLinecap="round" />
          <path d={dOf(m)} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.55 + 0.45 * st.mono} />
          {st.mono > 0 && <path d={dOf(m)} fill="none" stroke={YELLOW} strokeWidth={10} strokeLinecap="round" opacity={st.mono} filter="url(#b08glow)" />}
        </g>
      ))}
      {/* routes from the station */}
      {st.routes > 0 && d.routes.map((r, i) => {
        const k = Math.max(0, Math.min(1, st.routes * 1.6 - (i % 9) * 0.07));
        return (
          <g key={r.id}>
            <path d={dOf(r.pts)} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
            <path d={dOf(r.pts)} fill="none" stroke="#fff" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
          </g>
        );
      })}
      {st.routes > 0 && d.spots.map((s, i) => {
        const k = prog(st.routes * 30, 14 + (i % 9), 22 + (i % 9));
        return k > 0 ? <circle key={s.id} cx={s.xy[0]} cy={s.xy[1]} r={11 * k} fill="#fff" stroke={INK} strokeWidth={4} /> : null;
      })}
      {/* the geofence line */}
      <path d={d.geofence} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={16} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - st.fence} />
      <path d={d.geofence} fill="none" stroke={fenceCol} strokeWidth={8} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - st.fence}
        filter={st.red > 0 ? "url(#b08glow)" : undefined} />
      {/* station */}
      <circle cx={d.hub[0]} cy={d.hub[1]} r={26} fill={INK} stroke="#fff" strokeWidth={7} />
      <circle cx={d.hub[0]} cy={d.hub[1]} r={10} fill={YELLOW} />
      {st.mono > 0 && [0, 1].map((j) => {
        const u = ((f + j * 15) % 30) / 30;
        return <circle key={j} cx={d.hub[0]} cy={d.hub[1]} r={30 + 90 * u} fill="none" stroke={YELLOW} strokeWidth={6} opacity={st.mono * (1 - u)} />;
      })}
      {/* a trip leaving the allowed area */}
      {st.reject && st.reject.k > 0 && (
        <g>
          <path d={dOf(partial(st.reject.pts, st.reject.k))} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
          <path d={dOf(partial(st.reject.pts, st.reject.k))} fill="none" stroke={RED} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24 14" />
        </g>
      )}
      {st.trail && st.trail.k > 0 && (
        <path d={dOf(st.trail.pts)} fill="none" stroke={YELLOW} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - st.trail.k} filter="url(#b08glow)" />
      )}
      {st.dot && (
        <g transform={`translate(${st.dot.xy[0]} ${st.dot.xy[1]})`}>
          {(st.dot.ring ?? 0) > 0 && [0, 1, 2].map((j) => {
            const u = ((f + j * 9) % 27) / 27;
            return <circle key={j} r={26 + 120 * u} fill="none" stroke={st.dot!.col} strokeWidth={7} opacity={(st.dot!.ring ?? 0) * (1 - u)} />;
          })}
          <circle r={30} fill="rgba(0,0,0,0.45)" transform="translate(4 6)" />
          <circle r={26} fill={st.dot.col} stroke="#fff" strokeWidth={6} />
          <BikeGlyph />
        </g>
      )}
    </svg>
  );
};

/** Tiny drawn bicycle (two wheels + frame), not an emoji. */
const BikeGlyph: React.FC = () => (
  <g stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" transform="scale(0.9)">
    <circle cx={-9} cy={5} r={7} />
    <circle cx={9} cy={5} r={7} />
    <path d="M-9 5 L-2 -6 L6 -6 L9 5 M-2 -6 L1 5 L6 -6 M-4 -9 L0 -9 M5 -10 L8 -10" />
  </g>
);

const interpolateColor = (k: number) => {
  const a = [255, 210, 63], b = [255, 59, 59];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, k)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

/* ───────── wall layout (world coords) ───────── */
export const PHONE = { x: 2260, y: 60, w: 600 };
export const PHONE_H = (PHONE.w * 2796) / 1290;
export const CLIP = { x: 2170, y: 1640 };
const SS = 1000 / 1138; // strip scale (300 dpi px → world)

export type WallProps = {
  d: MapData;
  keys: Key[];
  st: MapState;
  tags: { r2: number; r3: number; cbd: number; giu: number };
  app?: { start: number; rate: number; from: number; taps: { at: number; x: number; y: number }[] };
  marks?: { veh: number; row: number };
  pins?: { lock: number; gps: number };
};

export const Wall: React.FC<WallProps> = ({ d, keys, st, tags, app, marks, pins }) => {
  const f = useCurrentFrame();
  const [, cx, cy, z] = camAt(keys, f);
  const mw = d.W * M, mh = d.H * M;
  return (
    <AbsoluteFill style={{ background: "#cdbfa6", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0",
        transform: `translate(540px,960px) scale(${z}) translate(${-cx}px,${-cy}px)` }}>
        {/* the board */}
        <div style={{ position: "absolute", left: -1800, top: -1800, width: 6800, height: 6400, background: "#d6c8ae" }} />
        <div style={{ position: "absolute", left: -1800, top: -1800, width: 6800, height: 6400, backgroundImage: `url(${staticFile("blocks/b08/crumple_gray.png")})`,
          backgroundSize: "1080px 1920px", mixBlendMode: "multiply", opacity: 0.55 }} />

        {/* satellite print with the real allowed-area data */}
        <div style={{ position: "absolute", left: -26, top: -26, width: mw + 52, height: mh + 52, transform: "rotate(-0.8deg)", background: "#f3efe6",
          boxShadow: "0 40px 60px rgba(0,0,0,0.45), 0 6px 10px rgba(0,0,0,0.35)" }}>
          <div style={{ position: "absolute", left: 26, top: 26, width: mw, height: mh, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: d.W, height: d.H, transform: `scale(${M})`, transformOrigin: "0 0" }}>
              <Img src={staticFile("blocks/b08/sat_s132.jpg")} style={{ position: "absolute", left: 0, top: 0, width: d.W, height: d.H, filter: "saturate(0.85) contrast(1.08) brightness(0.86)" }} />
              <MapOverlay d={d} st={st} f={f} />
            </div>
          </div>
          <div style={{ position: "absolute", right: 34, bottom: 4, fontFamily: BODY, fontWeight: 600, fontSize: 13, color: "rgba(30,30,30,0.7)", letterSpacing: 1 }}>
            Imagery: Esri, Maxar, Earthstar Geographics · Data: OpenStreetMap, RAILHOP analysis
          </div>
          <Tape x={120} y={10} rot={-14} w={220} />
          <Tape x={mw - 80} y={14} rot={10} w={220} />
          <Tape x={mw / 2 + 40} y={mh + 44} rot={4} w={200} />
        </div>
        <Tag x={(1050 + 0) * M + 40} y={330} text="R2" k={tags.r2} seed={11} rot={-4} size={34} />
        <Tag x={1360} y={250} text="R3" k={tags.r3} seed={12} rot={3} size={34} />
        <Tag x={d.hub[0] * M - 210} y={d.hub[1] * M + 70} text="CBD station" k={tags.cbd} seed={13} rot={-2} size={26} />
        <Tag x={1500} y={1190} text="GIU" k={tags.giu} seed={14} rot={5} size={26} />

        {/* the app, pinned */}
        <div style={{ position: "absolute", left: PHONE.x, top: PHONE.y, width: PHONE.w + 40, height: PHONE_H + 40, transform: "rotate(1.6deg)", borderRadius: 78,
          background: "linear-gradient(145deg,#2a2b30,#0b0b0e)", boxShadow: "0 40px 60px rgba(0,0,0,0.5), 0 6px 12px rgba(0,0,0,0.4)", padding: 20 }}>
          <div style={{ position: "relative", width: PHONE.w, height: PHONE_H, borderRadius: 60, overflow: "hidden", background: "#081a2b" }}>
            {app && (
              <Sequence from={app.from} layout="none">
                <OffthreadVideo src={staticFile("blocks/b08/app_unlock.mp4")} muted startFrom={Math.round(app.start * 30)} playbackRate={app.rate}
                  style={{ position: "absolute", left: 0, top: 0, width: PHONE.w, height: PHONE_H }} />
              </Sequence>
            )}
            {app && f < app.from && (
              <Img src={staticFile("blocks/b08/app_first.jpg")} style={{ position: "absolute", left: 0, top: 0, width: PHONE.w, height: PHONE_H }} />
            )}
            {app && app.taps.map((t, i) => {
              const u = prog(f, t.at, t.at + 14);
              return f >= t.at && f < t.at + 16 ? (
                <div key={i} style={{ position: "absolute", left: (t.x / 430) * PHONE.w - 60, top: (t.y / 932) * PHONE_H - 60, width: 120, height: 120, borderRadius: 60,
                  border: "5px solid rgba(255,255,255,0.9)", background: "rgba(255,255,255,0.25)", transform: `scale(${0.4 + 0.9 * u})`, opacity: 1 - u }} />
              ) : null;
            })}
          </div>
          <Tape x={PHONE.w / 2 + 20} y={-4} rot={-3} w={240} />
        </div>

        {/* business case: two strips cut from the real document */}
        <Strip src="bc_a.png" sw={1138} sh={187} x={CLIP.x} y={CLIP.y} rot={-1.6} seed={77} hl={[94, 130, 505, 44]} k={marks?.veh ?? 0} />
        <Strip src="bc_b.png" sw={1373} sh={133} x={CLIP.x - 40} y={CLIP.y + 300} rot={1.2} seed={78} hl={[31, 74, 737, 40]} k={marks?.row ?? 0} />
        <div style={{ position: "absolute", left: CLIP.x + 10, top: CLIP.y + 470, fontFamily: BODY, fontWeight: 800, fontSize: 24, letterSpacing: 3, color: "rgba(20,20,24,0.72)",
          textTransform: "uppercase", transform: "rotate(-1deg)", whiteSpace: "nowrap" }}>
          GIW26 Business Case, Team 10, 2 Dec 2026
        </div>

        {/* the hardware, pinned under the cost line */}
        {pins && pins.lock > 0 && (
          <div style={{ position: "absolute", left: 2190, top: 2160, width: 470, padding: "18px 18px 70px", background: "#f6f3ec", transform: `rotate(${-5 + 3 * (1 - pins.lock)}deg) translateY(${(1 - pins.lock) * -60}px)`,
            opacity: Math.min(1, pins.lock * 3), boxShadow: "0 24px 30px rgba(0,0,0,0.45)" }}>
            <Img src={staticFile("blocks/b08/lock_photo.jpg")} style={{ width: 434, height: 330, objectFit: "cover", display: "block", filter: "contrast(1.05)" }} />
            <Pin x={235} y={6} />
          </div>
        )}
        {pins && pins.gps > 0 && (
          <div style={{ position: "absolute", left: 2800, top: 2150, width: 380, transform: `rotate(${6 - 4 * (1 - pins.gps)}deg) scale(${0.9 + 0.1 * pins.gps})`, opacity: Math.min(1, pins.gps * 3) }}>
            <Img src={staticFile("blocks/b08/gps_tracker.png")} style={{ width: 380, filter: "drop-shadow(0 22px 18px rgba(0,0,0,0.5))" }} />
            <Pin x={190} y={40} col="#1f1f24" />
          </div>
        )}
      </div>
      {/* board lighting */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,240,215,0.10) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.35) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** A torn strip of the real document, with a highlighter pass over [x,y,w,h] (source px). */
const Strip: React.FC<{ src: string; sw: number; sh: number; x: number; y: number; rot: number; seed: number; hl: [number, number, number, number]; k: number }> = ({ src, sw, sh, x, y, rot, seed, hl, k }) => {
  const w = sw * SS, h = sh * SS;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 22px 18px rgba(0,0,0,0.42)) drop-shadow(0 3px 3px rgba(0,0,0,0.3))" }}>
      <div style={{ position: "absolute", left: -34, right: -34, top: -30, bottom: -30, clipPath: torn(seed, 5), background: "#fbf8f1" }} />
      <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
        <Img src={staticFile(`blocks/b08/${src}`)} style={{ position: "absolute", inset: 0, width: w, height: h, mixBlendMode: "multiply" }} />
        {k > 0 && (
          <div style={{ position: "absolute", left: (hl[0] - 10) * SS, top: (hl[1] - 8) * SS, width: (hl[2] + 20) * SS * Math.min(1, k), height: (hl[3] + 16) * SS,
            background: "rgba(255,210,63,0.8)", mixBlendMode: "multiply", borderRadius: 4, transform: "skewX(-6deg)" }} />
        )}
      </div>
      <Tape x={40} y={-14} rot={-18} w={150} />
      <Tape x={w - 40} y={-12} rot={14} w={150} />
    </div>
  );
};

export const lerpPt = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
export { clamp, interpolate };
