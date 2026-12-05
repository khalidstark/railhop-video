import React, { useEffect, useState } from "react";
import { AbsoluteFill, Easing, Img, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { BODY, HEAD, INK, YELLOW, prog } from "../../kit";
import { Pin, QRCard, Tape, torn } from "./paper";

const M = (p: string) => staticFile(`blocks/b14/${p}`);
type Pt = [number, number];

/* camera: [frame, x, y, zoom], ease-in-out between keys */
export type Key = [number, number, number, number];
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

/** The paper board: camera glides over one continuous wall. */
const Board: React.FC<{ keys: Key[]; children: React.ReactNode; blur?: number; cam?: (f: number) => Key }> = ({ keys, children, blur = 0, cam }) => {
  const f = useCurrentFrame();
  const [, cx, cy, z] = cam ? cam(f) : camAt(keys, f);
  return (
    <AbsoluteFill style={{ background: "#cdbfa6", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
        transform: `translate(540px,960px) scale(${z}) translate(${-cx}px,${-cy}px)` }}>
        <div style={{ position: "absolute", left: -2400, top: -2400, width: 8000, height: 7000, background: "#d6c8ae" }} />
        <div style={{ position: "absolute", left: -2400, top: -2400, width: 8000, height: 7000, backgroundImage: `url(${M("crumple_gray.png")})`,
          backgroundSize: "1080px 1920px", mixBlendMode: "multiply", opacity: 0.55 }} />
        {children}
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,240,215,0.10) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.35) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** Cream paper card with texture, tape and shadow. */
const Card: React.FC<{ x: number; y: number; w: number; h: number; rot: number; seed: number; children: React.ReactNode }> = ({ x, y, w, h, rot, seed, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`,
    filter: "drop-shadow(0 30px 34px rgba(0,0,0,0.42)) drop-shadow(0 4px 5px rgba(0,0,0,0.3))" }}>
    <div style={{ position: "absolute", inset: 0, background: "#f5f0e4", clipPath: torn(seed, 30, 0.8), overflow: "hidden" }}>
      <Img src={M("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.45, mixBlendMode: "multiply" }} />
      <div style={{ position: "absolute", inset: 0 }}>{children}</div>
    </div>
    <Tape w={190} rot={-9} style={{ left: 70, top: 8 }} />
    <Tape w={190} rot={8} style={{ left: w - 70, top: 8 }} />
  </div>
);

/** Small torn paper tag. */
const PaperTag: React.FC<{ x: number; y: number; text: string; rot?: number; k: number; size?: number; dark?: boolean }> = ({ x, y, text, rot = -3, k, size = 30, dark }) =>
  k <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.8 + 0.2 * k})`, opacity: Math.min(1, k * 2.5),
      filter: "drop-shadow(0 6px 6px rgba(0,0,0,0.45))" }}>
      <div style={{ position: "relative", padding: "12px 24px 10px", clipPath: torn(x + y, 12, 6), background: dark ? INK : "#f6f0e1" }}>
        {!dark && <Img src={M("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        <div style={{ position: "relative", fontFamily: BODY, fontWeight: 900, fontSize: size, letterSpacing: 2.5, color: dark ? YELLOW : INK, whiteSpace: "nowrap", textTransform: "uppercase" }}>{text}</div>
      </div>
    </div>
  );

/** Highlighter pass. */
const Hl: React.FC<{ x: number; y: number; w: number; h: number; k: number }> = ({ x, y, w, h, k }) =>
  k <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w * Math.min(1, k), height: h, background: "rgba(255,210,63,0.85)", mixBlendMode: "multiply",
      borderRadius: 4, transform: "skewX(-6deg)" }} />
  );

const fmt = (n: number) => n.toLocaleString("en-US");

/* ───────────────────────── cut 1: the model ─────────────────────────
   Net per month, pitch scenario (shared/data/pitch_scenario.json → timeline[].net_month). */
export const NET: [number, number][] = [[2026, 31799], [2027, 39634], [2028, 52029], [2029, 72359], [2030, 94267]];
// New Capital residents, base scenario (shared/data/population_futures.json → new_capital_logistic.base.series)
export const POP: [number, number][] = [[2026, 37619], [2027, 79039], [2028, 151158], [2029, 250000], [2030, 348842], [2031, 420961]];

const NetChart: React.FC<{ grow: number[]; hiFirst: number; hiLast: number; tagK: number }> = ({ grow, hiFirst, hiLast, tagK }) => {
  const X0 = 110, X1 = 860, Y0 = 250, Y1 = 690, MAX = 100000;
  const bw = 96, step = (X1 - X0) / NET.length;
  const yOf = (v: number) => Y1 - (v / MAX) * (Y1 - Y0);
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 70, fontFamily: BODY, fontWeight: 800, fontSize: 22, letterSpacing: 4, color: "rgba(11,11,15,0.58)" }}>
        RAILHOP MODEL · PITCH SCENARIO
      </div>
      <div style={{ position: "absolute", left: 58, top: 104, fontFamily: HEAD, fontSize: 66, color: INK, textTransform: "uppercase", lineHeight: 1 }}>
        Net per month, EGP
      </div>
      <svg width={920} height={820} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[25000, 50000, 75000, 100000].map((g) => (
          <g key={g}>
            <line x1={X0} x2={X1} y1={yOf(g)} y2={yOf(g)} stroke="rgba(11,11,15,0.13)" strokeWidth={2} />
            <text x={X0 - 14} y={yOf(g) + 8} textAnchor="end" fontFamily="Montserrat" fontWeight={600} fontSize={22} fill="rgba(11,11,15,0.5)">{g / 1000}k</text>
          </g>
        ))}
        <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke={INK} strokeWidth={3} />
        {NET.map(([yr, v], i) => {
          const g = grow[i];
          const h = (Y1 - yOf(v)) * g;
          const x = X0 + step * i + (step - bw) / 2;
          const last = i === NET.length - 1;
          return (
            <g key={yr}>
              {h > 0 && <path d={`M${x},${Y1} V${Y1 - h + 4} q0,-4 4,-4 H${x + bw - 4} q4,0 4,4 V${Y1} Z`} fill={last && hiLast > 0 ? "#E8B400" : INK} />}
              <text x={x + bw / 2} y={Y1 + 40} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={27} fill={INK}>{yr}</text>
            </g>
          );
        })}
      </svg>
      {/* direct labels on the two values the voice names */}
      {[{ i: 0, k: hiFirst }, { i: NET.length - 1, k: hiLast }].map(({ i, k }) => {
        if (k <= 0) return null;
        const x = X0 + step * i + step / 2;
        const y = yOf(NET[i][1] * grow[i]) - 46;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.7 + 0.3 * k})`, opacity: Math.min(1, k * 2) }}>
            <div style={{ position: "relative", fontFamily: HEAD, fontSize: i === 0 ? 46 : 60, color: INK, whiteSpace: "nowrap", padding: "0 8px" }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: "22%", bottom: "8%", background: "rgba(255,210,63,0.85)", mixBlendMode: "multiply", transform: "skewX(-6deg)",
                width: `${100 * k}%` }} />
              <span style={{ position: "relative" }}>{fmt(NET[i][1])}</span>
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 60, top: 752, width: 800, fontFamily: BODY, fontWeight: 600, fontSize: 19, lineHeight: 1.35, color: "rgba(11,11,15,0.66)" }}>
        Model output after 50,000 EGP monthly overhead. Assumes 6% capture and 100 student passes (illustrative). At 5% capture, 2026 falls to 13,291.
      </div>
      <PaperTag x={800} y={92} text="Model" rot={6} k={tagK} size={30} dark />
    </>
  );
};

const PopChart: React.FC<{ draw: number; lab: number }> = ({ draw, lab }) => {
  const X0 = 110, X1 = 830, Y0 = 250, Y1 = 600, MAX = 500000;
  const xOf = (yr: number) => X0 + ((yr - 2026) / 5) * (X1 - X0);
  const yOf = (v: number) => Y1 - (v / MAX) * (Y1 - Y0);
  const pts = POP.map(([yr, v]) => [xOf(yr), yOf(v)] as Pt);
  const d = "M" + pts.map((p) => p.join(",")).join(" L");
  const area = d + ` L${X1},${Y1} L${X0},${Y1} Z`;
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 70, fontFamily: BODY, fontWeight: 800, fontSize: 22, letterSpacing: 4, color: "rgba(11,11,15,0.58)" }}>
        POPULATION FUTURES · BASE SCENARIO
      </div>
      <div style={{ position: "absolute", left: 58, top: 104, fontFamily: HEAD, fontSize: 62, color: INK, textTransform: "uppercase", lineHeight: 1 }}>
        New Capital residents
      </div>
      <svg width={900} height={720} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs>
          <clipPath id="b14popclip"><rect x={0} y={0} width={X0 + (X1 - X0) * draw + 2} height={720} /></clipPath>
        </defs>
        <line x1={X0} x2={X1} y1={yOf(500000)} y2={yOf(500000)} stroke="rgba(11,11,15,0.45)" strokeWidth={2.5} strokeDasharray="10 8" />
        <text x={X1} y={yOf(500000) - 12} textAnchor="end" fontFamily="Montserrat" fontWeight={700} fontSize={21} fill="rgba(11,11,15,0.6)">Phase 1 target, about 500,000</text>
        <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke={INK} strokeWidth={3} />
        {POP.map(([yr]) => (
          <text key={yr} x={xOf(yr)} y={Y1 + 38} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={25} fill={INK}>{yr}</text>
        ))}
        <g clipPath="url(#b14popclip)">
          <path d={area} fill="rgba(255,210,63,0.45)" />
          <path d={d} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
        </g>
        {draw > 0 && <circle cx={pts[0][0]} cy={pts[0][1]} r={10} fill={INK} stroke="#f5f0e4" strokeWidth={3} />}
        {draw >= 0.8 && <circle cx={pts[4][0]} cy={pts[4][1]} r={12} fill={YELLOW} stroke={INK} strokeWidth={4} />}
      </svg>
      {draw > 0.05 && (
        <div style={{ position: "absolute", left: xOf(2026) + 10, top: yOf(37619) - 62, fontFamily: HEAD, fontSize: 38, color: INK, opacity: Math.min(1, draw * 6) }}>37,619</div>
      )}
      {lab > 0 && (
        <div style={{ position: "absolute", left: xOf(2030), top: yOf(348842) - 74, transform: `translate(-90%,0) scale(${0.7 + 0.3 * lab})`, opacity: Math.min(1, lab * 2),
          fontFamily: HEAD, fontSize: 52, color: INK, whiteSpace: "nowrap", padding: "0 8px" }}>
          <div style={{ position: "absolute", left: 0, top: "22%", bottom: "8%", width: `${100 * lab}%`, background: "rgba(255,210,63,0.85)", mixBlendMode: "multiply", transform: "skewX(-6deg)" }} />
          <span style={{ position: "relative" }}>348,842</span>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 668, width: 790, fontFamily: BODY, fontWeight: 600, fontSize: 19, lineHeight: 1.35, color: "rgba(11,11,15,0.66)" }}>
        Scenario, mid-year. Logistic growth anchored on ACUD figures (Asharq Al-Awsat, 16 Jul 2026).
      </div>
    </>
  );
};

/** Pop-in for wall items (drop + settle). */
const Drop: React.FC<{ at: number; x: number; y: number; rot: number; children: React.ReactNode }> = ({ at, x, y, rot, children }) => {
  const f = useCurrentFrame();
  const k = prog(f, at, at + 10, Easing.out(Easing.back(1.4)));
  if (f < at) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot + (1 - k) * 6}deg) translateY(${(1 - k) * -80}px) scale(${1.08 - 0.08 * k})`, opacity: Math.min(1, k * 3) }}>
      {children}
    </div>
  );
};

const SCROLL_A = 284, SCROLL_B = 389; // 3.5 s scan; BlockB14 inserts a 36-frame pause after 'real data.' so the wall holds to 395
const CARD_X = [220, 680, 1140];
const CARD_Z = 1.9;
export const MODEL_KEYS: Key[] = [
  [128, 470, 430, 1.08], [150, 480, 420, 1.12], [196, 560, 400, 1.18], [222, 590, 400, 1.2],
  [244, 500, 1280, 1.12], [266, 540, 1280, 1.17],
  [SCROLL_A, CARD_X[0], 2050, CARD_Z], // dives onto the leftmost QR card
];

/* the three QR cards: the camera scrolls left → right along them (SCROLL_A → SCROLL_B, 3.5 s),
   slowing at each card so every QR sits still enough to read, then holds on the last one. */
const modelCam = (f: number): Key => {
  if (f <= SCROLL_A) return camAt(MODEL_KEYS, f);
  const u = Math.min(1, (f - SCROLL_A) / (SCROLL_B - SCROLL_A));
  const a = 0.78; // velocity = 1 - a·cos(4πu): slow on each card, faster between them
  const s = u - (a * Math.sin(4 * Math.PI * u)) / (4 * Math.PI);
  const x = CARD_X[0] + (CARD_X[2] - CARD_X[0]) * s + 6 * Math.max(0, f - SCROLL_B) / 4;
  const y = 2050 + 14 * Math.sin(Math.PI * s); // the middle card hangs a little lower
  return [f, x, y, CARD_Z];
};

export const ModelWall: React.FC = () => {
  const f = useCurrentFrame();
  const grow = NET.map((_, i) => prog(f, 136 + i * 7, 156 + i * 7, Easing.out(Easing.cubic)));
  const hiFirst = prog(f, 142, 152);
  const hiLast = prog(f, 160, 172);
  const draw = prog(f, 226, 262, Easing.inOut(Easing.quad));
  const lab = prog(f, 254, 264);
  return (
    <Board keys={MODEL_KEYS} cam={modelCam}>
      <Card x={0} y={0} w={920} h={860} rot={-1.2} seed={21}>
        <NetChart grow={grow} hiFirst={hiFirst} hiLast={hiLast} tagK={prog(f, 132, 140)} />
      </Card>
      <Card x={60} y={960} w={900} h={740} rot={1.4} seed={22}>
        <PopChart draw={draw} lab={lab} />
      </Card>
      {/* the real inputs behind the model */}
      <Drop at={274} x={20} y={1780} rot={-2.5}>
        <QRCard qr="worldpop" img="src/worldpop.png" imgH={260} title="People, 100 m grid" source="WorldPop · CAPMAS census" w={400} seed={31} pin />
      </Drop>
      <Drop at={280} x={480} y={1800} rot={1.8}>
        <QRCard qr="geofabrik" img="src/geofabrik.png" imgH={260} title="Streets and routes" source="OpenStreetMap · Geofabrik" w={400} seed={32} pin />
      </Drop>
      <Drop at={286} x={940} y={1780} rot={-1.6}>
        <QRCard qr="masry_8000" img="src/masry_8000.png" imgH={260} title="8,000 riders a day" source="Al-Masry Al-Youm, 24 Aug 2026" w={400} seed={33} pin />
      </Drop>
    </Board>
  );
};

/* ───────────────────────── cut 3: the pilot on the corridor ───────────────────────── */
type Corr = {
  W: number; H: number;
  fences: { id: string; d: string }[];
  hubs: { id: string; name: string; xy: Pt }[];
  spots: { id: string; st: string; xy: Pt; bikes: number }[];
  mono: Pt[][];
  stations: { id: string; name: string; xy: Pt }[];
};
export const useCorridor = () => {
  const [data, setData] = useState<Corr | null>(null);
  const [handle] = useState(() => delayRender("b14 corridor"));
  useEffect(() => {
    fetch(M("corridor.json")).then((r) => r.json()).then((d) => { setData(d); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);
  return data;
};

const MB = 0.55; // map px → world px
const dOf = (pts: Pt[]) => "M" + pts.map(([x, y]) => `${x},${y}`).join(" L");

export const PILOT_KEYS: Key[] = [
  [516, 470, 250, 1.22], [534, 500, 260, 1.3], [556, 2470, 420, 1.4], [566, 2480, 430, 1.42],
  [580, 2478, 860, 0.91], [664, 2478, 870, 0.92],
];

export const PilotWall: React.FC = () => {
  const f = useCurrentFrame();
  const c = useCorridor();
  if (!c) return null;
  const w = c.W * MB, h = c.H * MB;
  // west stations appear first, CBD when the camera arrives
  const isCbd = (id: string) => id === "S132";
  const fenceK = (id: string) => (isCbd(id) ? prog(f, 548, 562) : prog(f, 516, 532));
  const spotK = (st: string, i: number) => (isCbd(st) ? prog(f, 552 + (i % 9), 558 + (i % 9)) : prog(f, 522 + (i % 14), 528 + (i % 14)));
  const monoK = prog(f, 534, 556, Easing.inOut(Easing.cubic));
  // speed blur during the glide east
  const vel = Math.abs(camAt(PILOT_KEYS, f)[1] - camAt(PILOT_KEYS, f - 1)[1]);
  return (
    <Board keys={PILOT_KEYS} blur={Math.min(6, vel / 30)}>
      <div style={{ position: "absolute", left: -22, top: -22, width: w + 44, height: h + 44, transform: "rotate(-0.6deg)", background: "#f3efe6",
        boxShadow: "0 40px 60px rgba(0,0,0,0.45), 0 6px 10px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "absolute", left: 22, top: 22, width: w, height: h, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: c.W, height: c.H, transform: `scale(${MB})`, transformOrigin: "0 0" }}>
            <Img src={M("sat_corridor.jpg")} style={{ position: "absolute", left: 0, top: 0, width: c.W, height: c.H, filter: "saturate(0.8) contrast(1.08) brightness(0.72)" }} />
            <svg width={c.W} height={c.H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              <defs>
                <filter id="b14glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="6" result="b" />
                  <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
              </defs>
              {c.mono.map((m, i) => (
                <g key={i}>
                  <path d={dOf(m)} fill="none" stroke="rgba(10,10,14,0.85)" strokeWidth={10} strokeLinecap="round" />
                  <path d={dOf(m)} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
                  <path d={dOf(m)} fill="none" stroke={YELLOW} strokeWidth={6} strokeLinecap="round" filter="url(#b14glow)" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - monoK} />
                </g>
              ))}
              {c.fences.map((fe) => {
                const k = fenceK(fe.id);
                return k > 0 ? (
                  <g key={fe.id}>
                    <path d={fe.d} fill={`rgba(255,210,63,${0.16 * k})`} />
                    <path d={fe.d} fill="none" stroke="rgba(0,0,0,0.6)" strokeWidth={9} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
                    <path d={fe.d} fill="none" stroke={YELLOW} strokeWidth={4.5} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
                  </g>
                ) : null;
              })}
              {c.stations.filter((s) => !c.hubs.some((hb) => hb.id === s.id)).map((s) => (
                <circle key={s.id} cx={s.xy[0]} cy={s.xy[1]} r={8} fill="#fff" stroke={INK} strokeWidth={4} opacity={0.75} />
              ))}
              {c.spots.map((s, i) => {
                const k = spotK(s.st, i);
                return k > 0 ? <circle key={s.id} cx={s.xy[0]} cy={s.xy[1]} r={9 * Math.min(1.25, k * 1.25)} fill="#fff" stroke={INK} strokeWidth={3.5} /> : null;
              })}
              {c.hubs.map((hb) => {
                const k = fenceK(hb.id);
                return k > 0 ? (
                  <g key={hb.id} transform={`translate(${hb.xy[0]} ${hb.xy[1]}) scale(${Math.min(1, k * 1.4)})`}>
                    <circle r={17} fill={INK} stroke="#fff" strokeWidth={5} />
                    <circle r={7} fill={YELLOW} />
                  </g>
                ) : null;
              })}
            </svg>
          </div>
        </div>
        <div style={{ position: "absolute", right: 30, bottom: 2, fontFamily: BODY, fontWeight: 600, fontSize: 12, color: "rgba(30,30,30,0.7)", letterSpacing: 1 }}>
          Imagery: Esri, Maxar, Earthstar Geographics · Data: OpenStreetMap, RAILHOP analysis
        </div>
        <Tape w={200} rot={-12} style={{ left: 110, top: 10 }} />
        <Tape w={200} rot={10} style={{ left: w - 60, top: 14 }} />
        <Tape w={200} rot={-4} style={{ left: w * 0.52, top: h + 40 }} />
      </div>
      <PaperTag x={2300} y={-60} text="Pilot plan · 7 stations · 123 bikes" rot={-2.5} k={prog(f, 554, 562)} size={30} />
      <PaperTag x={2610} y={560} text="CBD" rot={3} k={prog(f, 556, 562)} size={28} dark />

      {/* two strips cut from the business case, page 4 */}
      <Strip src="bc_risk.png" sw={1383} sh={109} scale={0.8} x={1920} y={740} rot={-1.4} seed={51} hl={[697, 9, 450, 40]} k={prog(f, 566, 576)} />
      <Strip src="bc_measures.png" sw={1124} sh={76} scale={0.98} x={1930} y={920} rot={1.1} seed={52} hl={[672, 16, 446, 44]} k={prog(f, 580, 590)} />
      <div style={{ position: "absolute", left: 1950, top: 1040, fontFamily: BODY, fontWeight: 800, fontSize: 22, letterSpacing: 3, color: "rgba(20,20,24,0.72)",
        textTransform: "uppercase", transform: "rotate(-0.8deg)", whiteSpace: "nowrap" }}>
        GIW26 Business Case, Team 10, 2 Dec 2026
      </div>
      <Pin style={{ left: 2380, top: 742 }} />
      <Pin color="#1f1f24" style={{ left: 2500, top: 922 }} />

      {/* the business plan (BP) folder, as a QR card taped beside the map; lands once the camera has settled */}
      {(() => {
        const k = prog(f, 584, 594, Easing.out(Easing.back(1.6)));
        if (k <= 0) return null;
        return (
          <div style={{ position: "absolute", left: 2899 - 150, top: 20, width: 300, padding: "16px 16px 10px", background: "#fbf8f1", transform: `rotate(2deg) scale(${0.7 + 0.3 * k})`,
            opacity: Math.min(1, k * 2), boxShadow: "0 26px 40px rgba(0,0,0,0.4), 0 4px 8px rgba(0,0,0,0.3)", textAlign: "center" }}>
            <Img src={staticFile("blocks/b14/qr_bp.png")} style={{ width: 268, height: 268, display: "block" }} />
            <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 64, lineHeight: 1.1, color: INK, letterSpacing: 4, marginTop: 4 }}>BP</div>
            <Tape w={130} rot={-8} style={{ left: 85, top: -18 }} />
          </div>
        );
      })()}
    </Board>
  );
};

const Strip: React.FC<{ src: string; sw: number; sh: number; scale: number; x: number; y: number; rot: number; seed: number; hl: [number, number, number, number]; k: number }> = ({
  src, sw, sh, scale, x, y, rot, seed, hl, k,
}) => {
  const w = sw * scale, h = sh * scale;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 20px 16px rgba(0,0,0,0.42)) drop-shadow(0 3px 3px rgba(0,0,0,0.3))" }}>
      <div style={{ position: "absolute", left: -30, right: -30, top: -24, bottom: -24, clipPath: torn(seed, 30, 6), background: "#fbf8f1" }} />
      <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
        <Img src={M(src)} style={{ position: "absolute", inset: 0, width: w, height: h, mixBlendMode: "multiply" }} />
        <Hl x={(hl[0] - 10) * scale} y={(hl[1] - 6) * scale} w={(hl[2] + 20) * scale} h={(hl[3] + 12) * scale} k={k} />
      </div>
      <Tape w={130} rot={-16} style={{ left: 30, top: -6 }} />
      <Tape w={130} rot={14} style={{ left: w - 30, top: -6 }} />
    </div>
  );
};
