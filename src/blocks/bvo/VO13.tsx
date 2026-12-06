import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, Finish, INK, Sfx, YELLOW, clamp, prog, setSfxDuck, useFonts } from "../../kit";
import { Big, bigHides } from "./dedupe";
import opsTrack from "../../../public/blocks/bvo/ops_map_track.json";
import { At, BRAND_BLUE, Captions, Flash, Holo, OnCam, Slam, TEAL, media, spansOf, words } from "./common";

/* 13_VO_ops-rebalancing (22.7 s). Audio from frame 0, untouched. */
export const VO13_FRAMES = 681;

const W: [number, string][] = [
  [0.0, "Bikes"], [0.58, "do"], [0.82, "not"], [1.0, "spread"], [1.36, "evenly"], [2.12, "Some"], [2.4, "points"], [2.76, "run"], [3.1, "empty"],
  [3.56, "while"], [4.08, "others"], [4.64, "overflow"], [5.86, "So"], [6.16, "the"], [6.32, "system"], [6.74, "finds"], [7.2, "the"],
  [7.46, "cheapest"], [7.88, "way"], [8.34, "to"], [8.84, "move"], [9.1, "a"], [9.24, "bike"], [9.5, "from"], [9.72, "a"], [9.88, "full"],
  [10.1, "spot"], [10.48, "to"], [10.7, "an"], [10.86, "empty"], [11.12, "spot"], [11.78, "Each"], [12.34, "move"], [12.68, "becomes"],
  [13.02, "a"], [13.18, "small"], [13.46, "mission"], [13.84, "and"], [14.2, "any"], [14.42, "rider"], [14.68, "can"], [14.9, "take"], [15.12, "it"],
  [15.46, "Move"], [15.66, "a"], [15.78, "bike"], [16.06, "to"], [16.28, "where"], [16.48, "it"], [16.64, "needs"], [17.02, "and"], [17.46, "you"],
  [17.56, "will"], [17.64, "get"], [17.8, "points"], [18.32, "Without"], [18.66, "any"], [18.92, "van"], [19.24, "driving"], [19.6, "around"],
  [19.9, "the"], [20.06, "city"], [20.64, "all"], [20.92, "bikes"], [21.32, "are"], [21.68, "in"], [21.76, "their"], [21.96, "places"],
];
const WORDS = words(W, 22.34, new Set(["evenly", "empty", "overflow", "cheapest", "full", "mission", "rider", "points", "van", "places"]));
const SPANS = spansOf(WORDS);
const inVoice = (f: number, pre = 2, post = 2) => SPANS.some(([a, b]) => f >= a - pre && f <= b + post);
setSfxDuck((f) => (inVoice(f, 4, 6) ? 0.16 : 1), "BlockVO13");

const A_END = 64; // on him: "Bikes do not spread evenly."
const B_END = 176; // ops map: empty / overflow
const C1_END = 272; // ops page -> rebalancing proposal, min-cost card
const C2_END = 346; // ops map: one bike from a full point to an empty one
const E_END = 550; // rider + hologram of the mission flow
const F_END = 619; // on him: "without any van driving around the city"
// G: ops map, the moves land

/* big headline words on screen [from, to) — the caption never repeats them at the same time */
const BIGS: Big[] = [
  [36, A_END, "Evenly"],
  [90, 140, "Empty"],
  [136, B_END, "Overflow"],
  [220, C1_END, "Cheapest"],
  [529, E_END, "+150"],
  [562, F_END + 4, "No vans"],
  [F_END + 4, VO13_FRAMES, "In place"],
];
const hidden = bigHides(BIGS);

/* ───────── ops map panel (CSS px of the 956x594 map clip, recorded at 3x) ───────── */
const PW = 2900;
const K = PW / 956;
const PH = 594 * K;
const FOCUS: [number, number] = [420, 285];
type P2 = [number, number];
// pin centres from ops_map_markers.json (new "line & ticket" ops map, re-recorded 6 Dec)
const M = {
  d7A: [377, 387] as P2, // 7th District A, FULL 6/6 (simulated)
  d7B: [411, 430] as P2,
  azA: [316, 276] as P2, // Al-Azhar University A
  azB: [358, 247] as P2,
  msA: [528, 371] as P2, // El Musheer Ahmed Ismail A
};
/* the same pins, per frame of ops_map.mp4 (the scripted zoom), so the rings stay on them while the map zooms */
const TRACK = opsTrack as unknown as Record<string, P2>[];
const NAMES: Record<keyof typeof M, string> = { d7A: "7th District · A", d7B: "7th District · B", azA: "Al-Azhar University · A", azB: "Al-Azhar University · B", msA: "El Musheer Ahmed Ismail · A" };
const OPS_RATE = 1.5;
const onZoom = (k: keyof typeof M, f: number): P2 => TRACK[Math.max(0, Math.min(TRACK.length - 1, Math.floor((f - 64) * OPS_RATE)))][NAMES[k]] ?? M[k];
const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const px = (p: P2): P2 => [p[0] * K, p[1] * K];

const Ring: React.FC<{ p: P2; at: number; color: string; f: number; dur?: number }> = ({ p, at, color, f, dur = 36 }) => {
  if (f < at) return null;
  const out: React.ReactNode[] = [];
  for (let k = 0; k < 3; k++) {
    const t = ((f - at + k * 12) % dur) / dur;
    const fade = interpolate(f, [at, at + 6], [0, 1], clamp);
    out.push(<circle key={k} cx={px(p)[0]} cy={px(p)[1]} r={30 + t * 120} fill="none" stroke={color} strokeWidth={7 * (1 - t)} opacity={(1 - t) * fade} />);
  }
  return <>{out}</>;
};

const BikeDot: React.FC<{ a: P2; b: P2; t0: number; t1: number; f: number }> = ({ a, b, t0, t1, f }) => {
  if (f < t0) return null;
  const t = prog(f, t0, t1, Easing.inOut(Easing.cubic));
  const A = px(a), B = px(b);
  const c = lerp(A, B, t);
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const done = f >= t1;
  return (
    <g>
      <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={YELLOW} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${L * t} ${L}`} opacity={0.9} />
      <circle cx={c[0]} cy={c[1]} r={done ? 0 : 20} fill={YELLOW} stroke={INK} strokeWidth={5} style={{ filter: `drop-shadow(0 0 14px ${YELLOW})` }} />
      {done && <circle cx={B[0]} cy={B[1]} r={36 * (1 - prog(f, t1, t1 + 10))} fill="none" stroke={TEAL} strokeWidth={10} />}
    </g>
  );
};

/** The real Ops Control Center map (recording, then its last frame), as a tilted 3D panel. */
const OpsPanel: React.FC<{ from: number; to: number; video?: { rate: number }; tilt?: number; zoom?: (f: number) => number; children?: React.ReactNode }> = ({
  from, to, video, tilt = 16, zoom = () => 1, children,
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const z = zoom(f);
  const left = 540 - FOCUS[0] * K;
  const top = 860 - FOCUS[1] * K;
  const vidDone = video ? (f - from) * video.rate >= 118 : true;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #18242e 0%, #07090c 70%)" }}>
      <AbsoluteFill style={{ perspective: 1700, perspectiveOrigin: "50% 40%" }}>
        <div style={{ position: "absolute", left, top, width: PW, height: PH, transformOrigin: `${FOCUS[0] * K}px ${FOCUS[1] * K}px`,
          transform: `rotateX(${tilt}deg) rotateZ(-4deg) scale(${z})`, borderRadius: 26, overflow: "hidden",
          boxShadow: "0 60px 120px rgba(0,0,0,0.65), 0 0 0 3px rgba(255,255,255,0.08)" }}>
          {video && !vidDone ? (
            <Sequence from={from} layout="none">
              <OffthreadVideo src={media("ops_map.mp4")} playbackRate={video.rate} muted style={{ width: PW, height: PH }} />
            </Sequence>
          ) : (
            <Img src={media("ops_zoom.png")} style={{ width: PW, height: PH }} />
          )}
          <svg width={PW} height={PH} style={{ position: "absolute", inset: 0 }}>{children}</svg>
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(0,0,0,0.25))" }} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,10,0.85) 0%, rgba(5,7,10,0) 22%, rgba(5,7,10,0) 72%, rgba(5,7,10,0.8) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontFamily: BODY, fontWeight: 600, fontSize: 20, color: "rgba(255,255,255,0.6)" }}>
        RAILHOP Ops Control Center · demo data, simulated counts · © OpenStreetMap, OpenFreeMap
      </div>
    </AbsoluteFill>
  );
};

/* ───────── the whole Ops page, gliding to the rebalancing proposal ───────── */
const PW2 = 2700;
const K2 = PW2 / 1440;
const ROWS = [407, 439, 472, 504]; // community moves in the proposal (CSS y)
const OpsPage: React.FC = () => {
  const f = useCurrentFrame();
  if (f < B_END || f >= C1_END) return null;
  const t = prog(f, B_END, B_END + 44, Easing.inOut(Easing.cubic));
  const fx = 520 + (1206 - 520) * t;
  const fy = 520 + (468 - 520) * t;
  const z = 0.9 + 0.22 * t;
  const sx = 540, sy = 700;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1a2630 0%, #06080b 75%)" }}>
      <AbsoluteFill style={{ perspective: 1800 }}>
        <div style={{ position: "absolute", left: sx - fx * K2, top: sy - fy * K2, width: PW2, height: 900 * K2, transformOrigin: `${fx * K2}px ${fy * K2}px`,
          transform: `rotateY(${-12 + 6 * t}deg) rotateX(${10 - 4 * t}deg) scale(${z})`, borderRadius: 30, overflow: "hidden", boxShadow: "0 60px 140px rgba(0,0,0,0.7)" }}>
          <Img src={media("ops_full_before.png")} style={{ width: PW2, height: 900 * K2 }} />
          {ROWS.map((y, i) => {
            const p = prog(f, 226 + i * 4, 236 + i * 4, Easing.out(Easing.cubic));
            return <div key={i} style={{ position: "absolute", left: 1008 * K2, top: (y - 12) * K2, height: 24 * K2, width: 392 * K2 * p, background: YELLOW, mixBlendMode: "multiply", opacity: 0.85, borderRadius: 6 }} />;
          })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,10,0.8) 0%, rgba(5,7,10,0) 18%, rgba(5,7,10,0) 75%, rgba(5,7,10,0.85) 100%)" }} />
      {f >= 220 && (
        <At x={540} y={300} style={{ perspective: 1200 }}>
          <div style={{ transform: "rotateY(-14deg) rotateX(8deg)" }}>
            <Slam text="Cheapest" at={220} size={230} color={YELLOW} step={1} stroke={0} />
          </div>
        </At>
      )}
      <McfCard at={222} />
    </AbsoluteFill>
  );
};

/** Paper card: the real rebalancing model in the app, with a QR to the method. */
const McfCard: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const p = prog(f, at, at + 10, Easing.out(Easing.back(1.6)));
  const mono: React.CSSProperties = { fontFamily: "Menlo, monospace", fontSize: 25, color: INK, lineHeight: 1.45 };
  return (
    <div style={{ position: "absolute", left: 70, top: 1030, width: 600, transform: `translateY(${(1 - p) * 260}px) rotate(${-4 + (1 - p) * 8}deg)`, opacity: Math.min(1, p * 2) }}>
      <div style={{ position: "relative", padding: "34px 34px 30px", backgroundImage: `url(${media("paper_old.png")})`, backgroundSize: "cover", backgroundColor: "#efe6d2",
        boxShadow: "0 30px 50px rgba(0,0,0,0.55)", display: "flex", gap: 24 }}>
        <div style={{ position: "absolute", top: -18, left: 220, width: 160, height: 40, background: "rgba(240,230,200,0.75)", transform: "rotate(3deg)", boxShadow: "0 2px 6px rgba(0,0,0,0.2)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "Anton, Impact", fontSize: 50, color: INK, letterSpacing: 1, lineHeight: 1 }}>MIN-COST FLOW</div>
          <div style={{ ...mono, marginTop: 14 }}>min Σ c<sub>ij</sub>·x<sub>ij</sub></div>
          <div style={{ ...mono, fontSize: 21 }}>i = full point · j = empty point</div>
          <div style={{ ...mono, fontSize: 21 }}>c = road metres (est.)</div>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 17, color: "#5a5040", marginTop: 12 }}>RAILHOP app · src/sim/rebalance.ts</div>
        </div>
        <div style={{ width: 150, textAlign: "center" }}>
          <Img src={media("qr_mcf.png")} style={{ width: 150, height: 150, display: "block" }} />
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 14, color: INK, marginTop: 6, lineHeight: 1.2 }}>Minimum-cost flow problem · Wikipedia</div>
        </div>
      </div>
    </div>
  );
};

/* ───────── sound ───────── */
const Sound: React.FC<{ withMusic: boolean; muteVo: boolean }> = ({ withMusic, muteVo }) => (
  <>
    <Audio src={staticFile("blocks/bvo/c13_voice.wav")} volume={muteVo ? 0 : 1} />
    {withMusic && (
      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={30 * 70}
        volume={(f) => (inVoice(f, 12, 10) ? 0.085 : 0.38) * interpolate(f, [0, 10, VO13_FRAMES - 12, VO13_FRAMES - 1], [0, 1, 1, 0], clamp)} />
    )}
    <Sfx at={38} src="bass_hit" vol={0.45} />
    <Sfx at={A_END - 4} src="whoosh_cine" vol={0.45} />
    <Sfx at={66} src="tech_slide" vol={0.3} />
    <Sfx at={92} src="glitch_text" vol={0.3} />
    <Sfx at={139} src="hard_pop" vol={0.35} />
    <Sfx at={B_END - 4} src="swipe_zoom" vol={0.45} />
    <Sfx at={220} src="sweep" vol={0.3} />
    <Sfx at={222} src="shutter" vol={0.4} />
    <Sfx at={C1_END - 3} src="whoosh_fast" vol={0.35} />
    <Sfx at={290} src="bike_bell_small" vol={0.35} />
    <Sfx at={330} src="confirm" vol={0.3} />
    <Sfx at={C2_END - 2} src="whoosh_cine" vol={0.45} />
    <Sfx at={348} src="electric_hum" vol={0.2} dur={60} />
    <Sfx at={349} src="msg_pop" vol={0.35} />
    <Sfx at={449} src="confirm" vol={0.3} />
    <Sfx at={470} src="scanner" vol={0.3} />
    <Sfx at={512} src="lock_success" vol={0.3} />
    <Sfx at={529} src="coins" vol={0.45} />
    <Sfx at={E_END - 4} src="whoosh_fast" vol={0.4} />
    <Sfx at={566} src="trailer_impact" vol={0.35} />
    <Sfx at={F_END + 2} src="hard_pop" vol={0.25} />
    <Sfx at={640} src="tick_single" vol={0.4} />
    <Sfx at={652} src="tick_single" vol={0.4} />
    <Sfx at={664} src="lock_success" vol={0.35} />
  </>
);

/* ───────── composition ───────── */
export const BlockVO13: React.FC<{ withMusic?: boolean; muteVo?: boolean }> = ({ withMusic = false, muteVo = false }) => {
  useFonts();
  const f = useCurrentFrame();
  const zA = (fr: number) => 1.0 + 0.06 * prog(fr, 0, A_END, (x) => x);
  const zF = (fr: number) => 1.08 + 0.07 * prog(fr, E_END, VO13_FRAMES, (x) => x);
  const jit = [[-70, -9], [50, 7], [-25, -4], [80, 11], [-55, -7], [35, 6]];
  const evenO = 1;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* "Bikes do not spread evenly." */}
      <OnCam clip="c13" from={0} to={A_END} zoom={zA}
        behind={f >= 36 && (
          <At x={540} y={560} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)", opacity: evenO }}>
            <Slam text="Evenly" at={36} size={300} color={YELLOW} step={2} jitter={jit} />
          </At>
        )} />

      {/* ops map: empty points, overflowing points */}
      <OpsPanel from={A_END} to={B_END} video={{ rate: OPS_RATE }} tilt={14} zoom={(fr) => 0.9 + 0.12 * prog(fr, A_END, B_END, (x) => x)}>
        <Ring p={onZoom("d7A", f)} at={139} color={BRAND_BLUE} f={f} />
        <Ring p={onZoom("azA", f)} at={96} color="#E59A2F" f={f} />
        <Ring p={onZoom("azB", f)} at={100} color="#E59A2F" f={f} />
        <Ring p={onZoom("d7B", f)} at={104} color="#E59A2F" f={f} />
      </OpsPanel>
      {f >= A_END && f < B_END && (
        <>
          {f >= 90 && f < 140 && (
            <At x={540} y={330} style={{ perspective: 1200, opacity: 1 - prog(f, 134, 140) }}>
              <div style={{ transform: "rotateX(22deg) rotateY(10deg)" }}><Slam text="Empty" at={90} size={250} color="#fff" step={2} /></div>
            </At>
          )}
          {f >= 136 && (
            <At x={540} y={330} style={{ perspective: 1200 }}>
              <div style={{ transform: "rotateX(22deg) rotateY(-10deg)" }}><Slam text="Overflow" at={136} size={230} color={YELLOW} step={1} /></div>
            </At>
          )}
        </>
      )}

      {/* the system: the rebalancing proposal, min-cost flow */}
      <OpsPage />

      {/* one bike from a full point to an empty one */}
      <OpsPanel from={C1_END} to={C2_END} tilt={16} zoom={(fr) => 0.95 + 0.08 * prog(fr, C1_END, C2_END, (x) => x)}>
        <Ring p={M.d7A} at={294} color={BRAND_BLUE} f={f} />
        <BikeDot a={M.d7A} b={M.azA} t0={296} t1={326} f={f} />
        <Ring p={M.azA} at={326} color={TEAL} f={f} />
      </OpsPanel>

      {/* a rider takes the mission: real app screens as a hologram beside the rider */}
      {f >= C2_END && f < E_END && (
        <Sequence from={C2_END} durationInFrames={E_END - C2_END} layout="none">
          <AbsoluteFill style={{ filter: "saturate(1.08) contrast(1.04)" }}>
            <OffthreadVideo src={media("bike_ride.mp4")} startFrom={268} playbackRate={0.86} muted style={{ width: 1080, height: 1920 }} />
          </AbsoluteFill>
        </Sequence>
      )}
      {/* new "line & ticket" app (b87b0d0), recorded and retimed: claim 447, scan 466, unlocked → deliver 488, verifying 498, posted 522 */}
      <Holo from={C2_END} to={E_END} x={300} y={800} w={380} rotY={20} video="mission.mp4" screens={[[C2_END, "ph_1_open.png"]]} />
      {f >= 529 && f < E_END && (
        <At x={760} y={520} style={{ perspective: 1200 }}>
          <div style={{ transform: "rotateY(-18deg)" }}><Slam text="+150" at={529} size={240} color={YELLOW} step={2} stroke={0} /></div>
        </At>
      )}

      {/* "Without any van driving around the city" */}
      <OnCam clip="c13" from={E_END} to={VO13_FRAMES} zoom={zF}
        behind={f >= 562 && (
          <At x={540} y={540} style={{ transform: "translate(-50%,-50%) rotateY(14deg)" }}>
            {f < F_END + 4 ? (
              <Slam text="No vans" at={562} size={270} color="#fff" step={2} />
            ) : (
              <Slam text="In place" at={F_END + 4} size={250} color={YELLOW} step={2} />
            )}
          </At>
        )} />

      <Flash at={A_END} dur={5} peak={0.4} />
      <Flash at={B_END} dur={5} peak={0.3} />
      <Flash at={C1_END} dur={5} peak={0.3} />
      <Flash at={C2_END} dur={5} color={TEAL} peak={0.3} />
      <Flash at={E_END} dur={5} peak={0.35} />
      <Captions words={WORDS} hide={hidden} />
      <Finish />
      <Sound withMusic={withMusic} muteVo={muteVo} />
    </AbsoluteFill>
  );
};
