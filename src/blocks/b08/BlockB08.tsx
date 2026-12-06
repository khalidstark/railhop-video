import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, Finish, INK, RED, RedX, Sfx, YELLOW, clamp, prog, setSfxDuck, useFonts, usePop } from "../../kit";
import { Key, MapState, Wall, along, camAt, lerpPt, useMapData } from "./Wall";
import { Big, bigHides } from "../bvo/dedupe";

/* ───────────────────────── timing ─────────────────────────
   Two consecutive cuts, audio kept intact and back to back:
   08_VO_there-are-rules (11.06 s) at frame 0, 09_ONCAM_gps-lock-qr (17.85 s) at frame 332. */
const C2 = 332;
export const B08_FRAMES = C2 + 536;
const t1 = (sec: number) => Math.round(sec * 30);
const t2 = (sec: number) => C2 + Math.round(sec * 30);

// word starts (mlx-whisper large-v3-turbo on the source mp4s), seconds inside each clip
const W1: [number, string][] = [
  [0.0, "And"], [0.44, "there"], [0.82, "are"], [0.94, "rules."], [2.06, "A"], [2.16, "rider"], [2.36, "can"], [2.6, "only"], [2.88, "ride"],
  [3.26, "within"], [3.72, "his"], [4.06, "permitted"], [4.46, "area."], [5.06, "The"], [5.62, "neighbourhood"], [5.9, "itself"], [6.38, "and"],
  [6.74, "the"], [6.84, "way"], [6.98, "between"], [7.22, "the"], [7.4, "monorail"], [7.84, "and"], [8.08, "the"], [8.24, "neighbourhood."],
  [8.74, "Back"], [9.08, "and"], [9.44, "forth,"], [9.96, "not"], [10.14, "anywhere"], [10.74, "else."],
];
const W1_END = 11.02;
const W2: [number, string][] = [
  [0.0, "To"], [0.22, "keep"], [0.4, "that"], [0.6, "rule,"], [1.08, "every"], [1.42, "bike"], [1.66, "has"], [1.96, "a"], [2.12, "GPS"],
  [2.42, "tracker,"], [3.26, "a"], [3.34, "smart"], [3.58, "lock"], [3.86, "and"], [4.36, "a"], [4.46, "QR"], [4.68, "code."], [5.22, "The"],
  [5.52, "GPS"], [5.82, "tells"], [6.12, "us"], [6.46, "if"], [7.16, "the"], [7.34, "bike"], [7.62, "leaves"], [8.02, "the"], [8.2, "allowed"],
  [8.4, "zone."], [8.96, "The"], [9.34, "smart"], [9.6, "lock"], [9.94, "and"], [10.32, "the"], [10.44, "QR"], [10.64, "code"], [11.0, "lets"],
  [11.66, "you"], [11.86, "unlock"], [12.26, "it"], [12.48, "in"], [12.76, "seconds."], [13.3, "And"], [13.34, "the"], [13.48, "cost"],
  [13.68, "of"], [13.82, "the"], [13.94, "lock"], [14.18, "and"], [14.54, "the"], [14.7, "GPS"], [15.02, "tracker"], [15.42, "is"],
  [15.98, "already"], [16.32, "included"], [16.7, "in"], [16.86, "our"], [17.0, "business"], [17.22, "plan."],
];
const W2_END = 17.52;
const WORDS = [
  ...W1.map(([t, w], i) => ({ at: t1(t), end: t1(i + 1 < W1.length ? W1[i + 1][0] : W1_END), w })),
  ...W2.map(([t, w], i) => ({ at: t2(t), end: t2(i + 1 < W2.length ? W2[i + 1][0] : W2_END), w })),
];
const KEY = new Set(["rules.", "permitted", "monorail", "else.", "GPS", "lock", "QR", "zone.", "seconds.", "plan.", "forth,"]);

/* voice spans (for SFX ducking and the music preview): words merged across gaps < 0.2 s */
const SPANS: [number, number][] = [];
for (const wd of WORDS) {
  const last = SPANS[SPANS.length - 1];
  if (last && wd.at - last[1] <= 6) last[1] = Math.max(last[1], Math.min(wd.end, wd.at + 18));
  else SPANS.push([wd.at, Math.min(wd.end, wd.at + 18)]);
}
const inVoice = (f: number, pre = 2, post = 2) => SPANS.some(([a, b]) => f >= a - pre && f <= b + post);
setSfxDuck((f) => (inVoice(f) ? 0.3 : 1));

/* windows */
const A_END = 52; // "And there are rules." on her — cut at 52: c08.mp4 has a jump cut at its frame 52, never shown
const W1_END_F = C2; // wall: map
const B_END = 489; // clip 2 on camera until the cut to the map
const W2_END_F = 708; // map alert, then the app
const C_END = 731; // "seconds" on her
const W3_END_F = 820; // business case clipping
// D: 820 → end on her

/* big headline words on screen [from, to) — the caption never repeats them at the same time */
const BIGS: Big[] = [
  [t1(0.86), A_END, "Rules"],
  [t2(2.12) - 2, t2(3.34) - 1, "GPS"],
  [t2(3.34) - 2, t2(4.46) - 1, "Smart Lock"],
  [t2(4.46) - 2, B_END, "QR"],
  [t2(12.7), C_END, "Seconds"],
  [t2(16.28), B08_FRAMES, "Included"],
];
const hidden = bigHides(BIGS);

/* ───────────────────────── helpers ───────────────────────── */
const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

/** Letters slam in one by one (same as the trailer). */
const Slam: React.FC<{ text: string; at: number; size: number; color?: string; stroke?: number; step?: number; style?: React.CSSProperties }> = ({
  text, at, size, color = "#fff", stroke = 0, step = 2, style,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", justifyContent: "center", ...style }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color,
            WebkitTextStroke: stroke ? `${stroke}px ${INK}` : undefined, paintOrder: "stroke fill", display: "inline-block",
            opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`, textShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};

const Flash: React.FC<{ at: number; dur?: number; color?: string; peak?: number }> = ({ at, dur = 6, color = "#fff", peak = 0.6 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 1, at + dur], [0, peak, 0], clamp);
  return o > 0 ? <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} /> : null;
};

/** Presenter on camera: plate → words behind → cut-out person → front layer. Same punch-zoom on plate and person. */
const OnCam: React.FC<{ clip: "c08" | "c09"; from: number; to: number; offset: number; zoom: (f: number) => number; behind?: React.ReactNode; front?: React.ReactNode }> = ({
  clip, from, to, offset, zoom, behind, front,
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const z = zoom(f);
  const layer = (src: string, transparent: boolean) => (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: "50% 40%" }}>
      <Sequence from={from} durationInFrames={to - from} layout="none">
        <OffthreadVideo src={staticFile(`blocks/b08/${src}`)} startFrom={from - offset} muted transparent={transparent} style={{ width: 1080, height: 1920 }} />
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

/** Product shot floating beside her, in 3D. */
const Product: React.FC<{ at: number; out: number; x: number; y: number; children: React.ReactNode; rotY?: number }> = ({ at, out, x, y, children, rotY = -18 }) => {
  const f = useCurrentFrame();
  const p = usePop(at, 12, 160);
  if (f < at || f >= out + 6) return null;
  const o = 1 - prog(f, out, out + 6);
  const bob = Math.sin((f - at) / 9) * 8;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) perspective(1200px) rotateY(${rotY + (1 - p) * 30}deg) translateX(${(1 - p) * 220 - (1 - o) * -200}px) translateY(${bob}px) scale(${0.7 + 0.3 * p})`,
      opacity: Math.min(1, p * 3) * o }}>
      {children}
    </div>
  );
};

/* ───────────────────────── captions ───────────────────────── */
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  let cur = -1;
  for (let i = 0; i < WORDS.length; i++) if (f >= WORDS[i].at) cur = i;
  if (cur < 0) return null;
  const it = WORDS[cur];
  if (f > it.end + 4 && (cur + 1 >= WORDS.length || f < WORDS[cur + 1].at)) return null;
  if (hidden(f, it.w)) return null;
  const p = prog(f, it.at, it.at + 4, Easing.out(Easing.back(3)));
  const key = KEY.has(it.w);
  return (
    <At x={540} y={1640}>
      <div style={{ transform: `scale(${0.75 + 0.25 * p})`, fontFamily: BODY, fontWeight: 900, fontSize: 72, letterSpacing: 1, color: key ? YELLOW : "#fff",
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap", textTransform: "uppercase" }}>
        {it.w.replace(/[,.:]$/, "")}
      </div>
    </At>
  );
};

/* ───────────────────────── the wall (map, app, business case) ───────────────────────── */
type Pt = [number, number];
const REJECT: Pt[] = [[822, 1246], [840, 1400], [760, 1522], [420, 1526], [60, 1532]]; // a trip that leaves the allowed area (map px), drawn on the road west of R2
const KEYS: Key[] = [
  // W1 — rules on the map
  [A_END, 880, 760, 0.6], [150, 900, 730, 0.68], [158, 920, 700, 0.7], [182, 1040, 520, 0.8], [204, 1060, 545, 0.84],
  [226, 1190, 830, 1.12], [252, 1215, 805, 1.18], [270, 1260, 720, 1.04], [296, 1100, 720, 0.88], [W1_END_F, 760, 720, 0.98],
  // W2 — the GPS alert, then the phone
  [B_END, 1360, 900, 1.45], [560, 1430, 905, 1.6], [590, 1450, 905, 1.64], [622, 2580, 760, 1.12], [W2_END_F, 2580, 740, 1.2],
  // W3 — opens on the whole phone alone, then tilts down to the cost strips under it
  [C_END, 2580, 730, 1.2], [741, 2585, 745, 1.2], [768, 2675, 1830, 1.05], [790, 2680, 1860, 1.08], [806, 2690, 2050, 0.92], [W3_END_F, 2690, 2110, 0.88],
];

const WallScene: React.FC = () => {
  const f = useCurrentFrame();
  const d = useMapData();
  if (!d) return null;
  const r3 = d.routes.find((r) => r.id === "S132-H--NAC-R3-S2")!;
  // east exit along the monorail, from the station
  const east: Pt[] = d.mono[0].filter((p) => p[0] >= 2520 && p[0] <= 3260).sort((a, b) => a[0] - b[0]).map((p) => [p[0], p[1] + 16] as Pt);
  const st: MapState = { fence: 0, fenceFill: 0, dimOut: 0, zones: 0, routes: 0, mono: 0, red: 0 };
  let tags = { r2: 0, r3: 0, cbd: 0, giu: 0 };
  if (f < W1_END_F) {
    st.fence = prog(f, 56, 132, Easing.inOut(Easing.cubic));
    st.fenceFill = prog(f, 118, 140);
    st.dimOut = 0.8 * prog(f, 118, 146) + 0.2 * prog(f, 300, 318);
    st.zones = prog(f, 166, 186);
    st.routes = prog(f, 204, 252);
    st.mono = prog(f, 220, 232);
    tags = { r2: prog(f, 170, 178), r3: prog(f, 174, 182), cbd: prog(f, 222, 230), giu: prog(f, 238, 246) };
    if (f >= 254 && f < 300) {
      const u = f < 277 ? prog(f, 254, 277, Easing.inOut(Easing.quad)) : 1 - prog(f, 277, 299, Easing.inOut(Easing.quad));
      st.dot = { xy: along(r3.pts, u), col: YELLOW };
      st.trail = { pts: r3.pts, k: prog(f, 254, 277, Easing.inOut(Easing.quad)) };
    }
    if (f >= 300) {
      const k = prog(f, 300, 326, Easing.inOut(Easing.quad));
      st.reject = { pts: REJECT, k, x: 0, xAt: [0, 0] };
      const out = k > 0.36;
      st.dot = { xy: along(REJECT, k), col: out ? RED : YELLOW, ring: out ? 1 : 0 };
      st.red = f >= 316 ? 0.65 + 0.35 * Math.sin((f - 316) * 0.9) : 0;
    }
  } else {
    st.fence = 1; st.fenceFill = 1; st.dimOut = 0.8; st.zones = 0.7; st.routes = 1; st.mono = 0.35;
    tags = { r2: 1, r3: 1, cbd: 1, giu: 1 };
    if (f < W2_END_F) {
      const u = prog(f, 497, 597, (x) => x);
      const x = 2540 + (3200 - 2540) * u;
      // position on the east polyline at that x
      let xy: Pt = east[0];
      for (let i = 1; i < east.length; i++) if (east[i][0] >= x) { const a = east[i - 1], b = east[i]; xy = lerpPt(a, b, (x - a[0]) / Math.max(1e-6, b[0] - a[0])); break; }
      const out = x > 2958;
      st.dot = { xy, col: out ? RED : YELLOW, ring: out ? 1 : 0 };
      st.red = out ? 0.7 + 0.3 * Math.sin(f * 0.9) : 0;
    }
  }
  // new "line & ticket" app (b87b0d0), recorded 430x932 @2x and retimed to this block (app_unlock.mp4 frame 0 = block 597):
  // quote ticket → "Reserve bike" runs off as a monorail → reservation ticket → Scan to unlock → Scan bike → Unlocking → Unlocked → ride
  const app = { start: 0, rate: 1, from: 597, taps: [{ at: 611, x: 215, y: 876 }, { at: 643, x: 215, y: 828 }, { at: 659, x: 215, y: 828 }] };
  // highlights once the strips are in frame (camera glides down 741→768)
  const marks = { veh: prog(f, 755, 769), row: prog(f, 775, 789) };
  const pins = { lock: prog(f, 768, 776), gps: prog(f, 780, 788) };

  // RedX over the rejected trip (screen space)
  const [, cx, cy, z] = camAt(KEYS, f);
  const sx = (400 - cx) * z + 540, sy = (748 - cy) * z + 960;
  return (
    <AbsoluteFill>
      <Wall d={d} keys={KEYS} st={st} tags={tags} app={app} marks={marks} pins={pins} />
      {f >= 314 && f < W1_END_F && <RedX at={314} size={190} style={{ position: "absolute", left: sx - 95, top: sy - 95 }} />}
    </AbsoluteFill>
  );
};

/* ───────────────────────── sound ───────────────────────── */
const Sound: React.FC<{ withMusic: boolean; muteVo: boolean }> = ({ withMusic, muteVo }) => (
  <>
    <Audio src={staticFile("blocks/b08/c08_voice.wav")} volume={muteVo ? 0 : 1} />
    <Sequence from={C2} layout="none">
      <Audio src={staticFile("blocks/b08/c09_voice.wav")} volume={muteVo ? 0 : 1} />
    </Sequence>
    {withMusic && (
      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={30 * 40}
        volume={(f) => (inVoice(f, 12, 10) ? 0.085 : 0.38) * interpolate(f, [0, 10, B08_FRAMES - 15, B08_FRAMES - 1], [0, 1, 1, 0], clamp)} />
    )}
    {/* clip 1 */}
    <Sfx at={t1(1.33)} src="bass_hit" vol={0.55} />
    <Sfx at={A_END - 3} src="whoosh_cine" vol={0.45} />
    <Sfx at={58} src="tech_slide" vol={0.35} />
    <Sfx at={t1(4.88)} src="swipe_zoom" vol={0.4} />
    <Sfx at={204} src="sweep" vol={0.3} />
    <Sfx at={t1(8.55)} src="bike_bell_small" vol={0.45} />
    <Sfx at={t1(9.74)} src="whoosh_fast" vol={0.22} />
    <Sfx at={314} src="glitch_break" vol={0.45} />
    <Sfx at={C2 - 3} src="whoosh_impact" vol={0.2} />
    {/* clip 2 */}
    <Sfx at={t2(2.84)} src="bass_hit" vol={0.45} />
    <Sfx at={t2(3.32)} src="lock_gear" vol={0.5} />
    <Sfx at={t2(4.44)} src="scanner" vol={0.2} />
    <Sfx at={B_END - 6} src="whoosh_cine" vol={0.5} />
    <Sfx at={561} src="buzzer" vol={0.12} dur={20} />
    <Sfx at={t2(8.7)} src="whoosh_fast" vol={0.3} />
    <Sfx at={611} src="tick_single" vol={0.5} />
    <Sfx at={613} src="electric_whoosh" vol={0.25} />
    <Sfx at={643} src="tick_single" vol={0.45} />
    <Sfx at={659} src="tick_single" vol={0.5} />
    <Sfx at={684} src="lock_success" vol={0.3} />
    <Sfx at={t2(13.08)} src="trailer_impact" vol={0.35} />
    <Sfx at={C_END - 3} src="whoosh_fast" vol={0.4} />
    <Sfx at={755} src="sweep" vol={0.3} />
    <Sfx at={768} src="shutter" vol={0.45} />
    <Sfx at={780} src="hard_pop" vol={0.35} />
    <Sfx at={W3_END_F - 3} src="whoosh_fast" vol={0.35} />
    <Sfx at={t2(17.56)} src="cash_register_alt" vol={0.5} />
  </>
);

/* ───────────────────────── composition ───────────────────────── */
export const BlockB08: React.FC<{ withMusic?: boolean; muteVo?: boolean }> = ({ withMusic = false, muteVo = false }) => {
  useFonts();
  const f = useCurrentFrame();
  const zA = (fr: number) => 1.02 + 0.05 * prog(fr, 0, A_END) + 0.03 * prog(fr, t1(0.94), t1(0.94) + 4) * (1 - prog(fr, t1(0.94) + 4, t1(0.94) + 16));
  const zB = (fr: number) => 1.0 + 0.06 * prog(fr, C2, B_END, (x) => x) + 0.025 * Math.max(0, 1 - Math.abs(fr - t2(2.12) - 2) / 6) + 0.025 * Math.max(0, 1 - Math.abs(fr - t2(4.46) - 2) / 6);
  const zC = (fr: number) => 1.08 + 0.04 * prog(fr, W2_END_F, C_END);
  const zD = (fr: number) => 1.04 + 0.04 * prog(fr, W3_END_F, B08_FRAMES);
  const gps = t2(2.12), lock = t2(3.34), qr = t2(4.46);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* "And there are rules." */}
      <OnCam clip="c08" from={0} to={A_END} offset={0} zoom={zA}
        behind={f >= t1(0.86) && (
          <At x={545} y={830} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
            <Slam text="Rules" at={t1(0.86)} size={400} color={YELLOW} />
          </At>
        )} />
      {f >= A_END && f < W1_END_F && <WallScene />}

      {/* GPS · smart lock · QR */}
      <OnCam clip="c09" from={C2} to={B_END} offset={C2} zoom={zB}
        behind={
          <>
            {f >= gps - 2 && f < lock - 1 && (
              <At x={560} y={560} style={{ transform: "translate(-50%,-50%) rotateY(18deg)" }}>
                <Slam text="GPS" at={gps - 2} size={460} color={YELLOW} />
              </At>
            )}
            {f >= lock - 2 && f < qr - 1 && (
              <At x={560} y={540} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
                <Slam text="Smart" at={lock - 2} size={250} color="#fff" step={1} />
                <Slam text="Lock" at={lock + 2} size={300} color={YELLOW} step={1} />
              </At>
            )}
            {f >= qr - 2 && (
              <At x={560} y={600} style={{ transform: "translate(-50%,-50%) rotateY(18deg)" }}>
                <Slam text="QR" at={qr - 2} size={560} color={YELLOW} step={3} />
              </At>
            )}
          </>
        }
        front={
          <>
            <Product at={gps} out={lock - 4} x={880} y={1080}>
              <Img src={staticFile("blocks/b08/gps_tracker.png")} style={{ width: 340, filter: "drop-shadow(0 30px 30px rgba(0,0,0,0.55))" }} />
            </Product>
            <Product at={lock} out={qr - 4} x={870} y={1120} rotY={-14}>
              <div style={{ background: "#f6f3ec", padding: "14px 14px 54px", boxShadow: "0 30px 40px rgba(0,0,0,0.55)", transform: "rotate(4deg)" }}>
                <Img src={staticFile("blocks/b08/lock_photo.jpg")} style={{ width: 330, height: 250, objectFit: "cover", display: "block" }} />
              </div>
            </Product>
            <Product at={qr} out={B_END} x={900} y={1150} rotY={-12}>
              <Img src={staticFile("blocks/b08/qr_lock.png")} style={{ height: 560, filter: "drop-shadow(0 30px 30px rgba(0,0,0,0.55))" }} />
            </Product>
          </>
        } />
      {f >= B_END && f < W2_END_F && <WallScene />}

      {/* "in seconds." */}
      <OnCam clip="c09" from={W2_END_F} to={C_END} offset={C2} zoom={zC}
        behind={f >= t2(12.7) && (
          <At x={545} y={600} style={{ transform: "translate(-50%,-50%) rotateY(-14deg)" }}>
            <Slam text="Seconds" at={t2(12.7)} size={240} color={YELLOW} step={1} />
          </At>
        )} />
      {f >= C_END && f < W3_END_F && <WallScene />}

      {/* "already included in our business plan." */}
      <OnCam clip="c09" from={W3_END_F} to={B08_FRAMES} offset={C2} zoom={zD}
        behind={f >= t2(16.28) && (
          <At x={545} y={560} style={{ transform: "translate(-50%,-50%) rotateY(16deg)" }}>
            <Slam text="Included" at={t2(16.28)} size={220} color="#fff" step={1} />
          </At>
        )} />

      <Flash at={A_END} dur={5} peak={0.5} />
      <Flash at={C2} dur={5} peak={0.4} />
      <Flash at={W2_END_F} dur={4} peak={0.35} />
      <Captions />
      <Finish />
      <Sound withMusic={withMusic} muteVo={muteVo} />
    </AbsoluteFill>
  );
};
