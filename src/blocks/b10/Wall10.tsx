import React from "react";
import { AbsoluteFill, Easing, Img, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, prog } from "../../kit";

/* One continuous paper wall; the camera glides across it. World units = px at zoom 1. */
const PUB = (f: string) => staticFile(`blocks/b10/${f}`);
const rng = (s: number) => { const x = Math.sin(s * 9301.7 + 49297.3) * 233280; return x - Math.floor(x); };
const torn = (seed: number, j = 1.6) => {
  const pts: string[] = []; const n = 16;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n * 100).toFixed(1)}% ${(rng(seed + i) * j).toFixed(2)}%`);
  for (let i = 1; i <= n; i++) pts.push(`${(100 - rng(seed + 40 + i) * j * 0.6).toFixed(2)}% ${(i / n * 100).toFixed(1)}%`);
  for (let i = n - 1; i >= 0; i--) pts.push(`${(i / n * 100).toFixed(1)}% ${(100 - rng(seed + 80 + i) * j).toFixed(2)}%`);
  for (let i = n - 1; i >= 1; i--) pts.push(`${(rng(seed + 120 + i) * j * 0.6).toFixed(2)}% ${(i / n * 100).toFixed(1)}%`);
  return `polygon(${pts.join(",")})`;
};

export type Key = [number, number, number, number]; // frame, x, y, zoom
export const camAt = (keys: Key[], f: number): Key => {
  if (f <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const [f1, x1, y1, z1] = keys[i];
    const [f0, x0, y0, z0] = keys[i - 1];
    if (f <= f1) {
      const u = Easing.inOut(Easing.cubic)((f - f0) / Math.max(1, f1 - f0));
      return [f, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, Math.exp(Math.log(z0) + (Math.log(z1) - Math.log(z0)) * u)];
    }
  }
  return keys[keys.length - 1];
};

const Tape: React.FC<{ x: number; y: number; w?: number; rot?: number }> = ({ x, y, w = 170, rot = -8 }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - 22, width: w, height: 44, transform: `rotate(${rot}deg)`,
    background: "linear-gradient(180deg, rgba(250,246,236,0.62), rgba(236,230,216,0.55))", clipPath: torn(x + y, 6), boxShadow: "0 2px 4px rgba(0,0,0,0.25)" }} />
);
const Pin: React.FC<{ x: number; y: number; col?: string }> = ({ x, y, col = "#C9302C" }) => (
  <svg width={80} height={80} viewBox="-40 -40 80 80" style={{ position: "absolute", left: x - 40, top: y - 40, overflow: "visible" }}>
    <ellipse cx={12} cy={18} rx={22} ry={9} fill="rgba(0,0,0,0.45)" style={{ filter: "blur(3px)" }} />
    <ellipse cx={0} cy={6} rx={12} ry={5} fill="#6d1210" />
    <circle cx={0} cy={0} r={19} fill={col} />
    <circle cx={0} cy={0} r={19} fill="url(#b10pin)" />
    <ellipse cx={-7} cy={-8} rx={7} ry={4.5} fill="rgba(255,255,255,0.75)" />
    <defs>
      <radialGradient id="b10pin" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.3)" /><stop offset="55%" stopColor="rgba(255,255,255,0)" /><stop offset="100%" stopColor="rgba(0,0,0,0.38)" />
      </radialGradient>
    </defs>
  </svg>
);

type HL = { r: [number, number, number, number]; k: number };
/** A torn strip of the real document, with highlighter passes over [x,y,w,h] (source px). */
const Strip: React.FC<{ src: string; sw: number; sh: number; s: number; x: number; y: number; rot: number; seed: number; hl: HL[] }> = ({ src, sw, sh, s, x, y, rot, seed, hl }) => {
  const w = sw * s, h = sh * s;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 22px 18px rgba(0,0,0,0.42)) drop-shadow(0 3px 3px rgba(0,0,0,0.3))" }}>
      <div style={{ position: "absolute", left: -30, right: -30, top: -26, bottom: -26, clipPath: torn(seed, 5), background: "#fbf8f1" }} />
      <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
        <Img src={PUB(src)} style={{ position: "absolute", inset: 0, width: w, height: h, mixBlendMode: "multiply" }} />
        {hl.map(({ r, k }, i) => k > 0 && (
          <div key={i} style={{ position: "absolute", left: (r[0] - 10) * s, top: (r[1] - 8) * s, width: (r[2] + 20) * s * Math.min(1, k), height: (r[3] + 16) * s,
            background: "rgba(255,210,63,0.85)", mixBlendMode: "multiply", borderRadius: 4, transform: "skewX(-6deg)" }} />
        ))}
      </div>
      <Tape x={40} y={-12} rot={-18} w={140} />
      <Tape x={w - 40} y={-10} rot={14} w={140} />
    </div>
  );
};

/* the model output, printed as it is in the file */
const JSON_LINES: [string, string | null][] = [
  ['"pilot_2026": {', null],
  ['  "n_stations": 7,', "st"],
  ['  "hubs": 7,', null],
  ['  "spots": 43,', null],
  ['  "bikes": 123,', "bk"],
  ['  "capex_cum": 1011000,', "cx"],
  ['  "new_bike_capex": 861000,', null],
];
const Printout: React.FC<{ x: number; y: number; k: { st: number; bk: number; cx: number } }> = ({ x, y, k }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 860, transform: "rotate(-1.4deg)", filter: "drop-shadow(0 26px 22px rgba(0,0,0,0.45)) drop-shadow(0 3px 3px rgba(0,0,0,0.3))" }}>
    <div style={{ position: "relative", padding: "46px 54px 40px", clipPath: torn(91, 2.2) }}>
      <Img src={PUB("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.55 }} />
      <div style={{ position: "absolute", inset: 0, background: "rgba(250,247,240,0.7)" }} />
      <div style={{ position: "relative", fontFamily: BODY, fontWeight: 800, fontSize: 20, letterSpacing: 3, color: "rgba(20,20,24,0.6)", textTransform: "uppercase", marginBottom: 18 }}>
        railhop / shared/data/pitch_scenario.json
      </div>
      <div style={{ position: "relative", isolation: "isolate" }}>
        {JSON_LINES.map(([t, id], i) => {
          const kk = id ? (k as Record<string, number>)[id] : 0;
          return (
            <div key={i} style={{ position: "relative", fontFamily: "Menlo, 'Courier New', monospace", fontSize: 40, lineHeight: "62px", color: INK, whiteSpace: "pre", fontWeight: id ? 700 : 400 }}>
              {kk > 0 && <div style={{ position: "absolute", left: 30, top: 8, height: 48, width: (t.length * 24.1 - 30) * Math.min(1, kk), background: "rgba(255,210,63,0.9)", mixBlendMode: "multiply", borderRadius: 4, transform: "skewX(-6deg)" }} />}
              <span style={{ position: "relative" }}>{t}</span>
            </div>
          );
        })}
      </div>
    </div>
    <Tape x={120} y={8} rot={-10} w={200} />
    <Tape x={760} y={12} rot={8} w={200} />
  </div>
);

export type WallState = {
  terms25: number; light: number; capex: number; reward: number;
  json: { st: number; bk: number; cx: number };
};

/* layout (world) */
const ILL = { x: -620, y: -360, w: 1240 }; // owners illustration print
const S = 0.6; // strip scale
export const WALL = { terms: { x: -600, y: 640 }, light: { x: -455, y: 870 }, fleet: { x: -440, y: 1040 }, json: { x: -430, y: 1500 } };

export const Wall10: React.FC<{ keys: Key[]; st: WallState }> = ({ keys, st }) => {
  const f = useCurrentFrame();
  const [, cx, cy, z] = camAt(keys, f);
  const ih = ILL.w * (752 / 1344);
  return (
    <AbsoluteFill style={{ background: "#cdbfa6", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(540px,960px) scale(${z}) translate(${-cx}px,${-cy}px)` }}>
        <div style={{ position: "absolute", left: -3000, top: -2600, width: 6000, height: 6400, background: "#d6c8ae" }} />
        <div style={{ position: "absolute", left: -3000, top: -2600, width: 6000, height: 6400, backgroundImage: `url(${PUB("crumple_gray.png")})`, backgroundSize: "1080px 1920px", mixBlendMode: "multiply", opacity: 0.55 }} />
        <div style={{ position: "absolute", left: -900, top: -1300, width: 900, height: 700, transform: "rotate(4deg)", backgroundImage: `url(${PUB("paper_kraft.png")})`, backgroundSize: "cover", opacity: 0.7, clipPath: torn(5, 3) }} />

        {/* owners illustration (Higgsfield, AI) as a pinned print */}
        <div style={{ position: "absolute", left: ILL.x, top: ILL.y, width: ILL.w + 44, padding: 22, paddingBottom: 70, background: "#f6f3ec", transform: "rotate(-1.8deg)",
          boxShadow: "0 40px 60px rgba(0,0,0,0.45), 0 6px 10px rgba(0,0,0,0.35)" }}>
          <Img src={PUB("chapter_owners.webp")} style={{ width: ILL.w, height: ih, display: "block", filter: "contrast(1.04) saturate(0.95)" }} />
          <div style={{ position: "absolute", right: 30, bottom: 22, fontFamily: BODY, fontWeight: 700, fontSize: 20, letterSpacing: 2, color: "rgba(30,30,30,0.65)", textTransform: "uppercase" }}>
            AI illustration · RAILHOP site
          </div>
          <Pin x={ILL.w / 2 + 22} y={14} />
        </div>

        {/* business case strips (GIW26 Business Case, Team 10, 2 Dec 2026) */}
        <Strip src="bc_terms.png" sw={1991} sh={144} s={S} x={WALL.terms.x} y={WALL.terms.y} rot={-1.2} seed={71}
          hl={[{ r: [903, 85, 427, 44], k: st.terms25 }, { r: [1429, 24, 521, 43], k: st.reward }]} />
        <Strip src="bc_light.png" sw={1500} sh={80} s={S} x={WALL.light.x} y={WALL.light.y} rot={1.4} seed={72} hl={[{ r: [1265, 17, 194, 44], k: st.light }]} />
        <Strip src="bc_fleet.png" sw={1291} sh={159} s={S} x={WALL.fleet.x} y={WALL.fleet.y} rot={-0.8} seed={73}
          hl={[{ r: [1032, 56, 207, 40], k: Math.min(1, st.capex * 2) }, { r: [708, 105, 103, 39], k: Math.max(0, st.capex * 2 - 1) }]} />
        <div style={{ position: "absolute", left: WALL.fleet.x + 20, top: WALL.fleet.y + 150, fontFamily: BODY, fontWeight: 800, fontSize: 20, letterSpacing: 3, color: "rgba(20,20,24,0.7)",
          textTransform: "uppercase", transform: "rotate(-1deg)", whiteSpace: "nowrap" }}>
          GIW26 Business Case, Team 10, 2 Dec 2026
        </div>

        <Printout x={WALL.json.x} y={WALL.json.y} k={st.json} />
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,240,215,0.10) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.35) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

export { prog };
