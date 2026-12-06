import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, YELLOW, Finish, Sfx, clamp, prog, setSfxDuck, useFonts } from "../../kit";
import { ModelWall, PilotWall } from "./Wall14";

/* ───────────────────────── timing ─────────────────────────
   Three cuts, audio intact and back to back:
   14_ONCAM_honest-part (11.7 s) at 0, 15_ONCAM_this-is-the-app (3.67 s) at 351, 17_ONCAM_test-first (5.6 s) at 461. */
const C2 = 351;
const C3 = 461;
/* A silent narrator pause inserted at the clip 14 → 15 boundary (after "…based on real data.", before "So this is the app"),
   so the camera can scan the three QR cards slowly. Everything from cut 15 on is written in the ORIGINAL frame numbers
   below and played inside <Sequence from={PAUSE}>: on the block timeline it all lands PAUSE frames later
   (old frame 461 = new frame 497). */
export const PAUSE = 36;
export const B14_FRAMES = C3 + 168 + 35 + PAUSE; // +35 silent frames hold the pilot strips
const t1 = (sec: number) => Math.round(sec * 30);
const t2 = (sec: number) => C2 + Math.round(sec * 30);
const t3 = (sec: number) => C3 + Math.round(sec * 30);

// word starts (mlx-whisper large-v3-turbo on the source mp4s), seconds inside each clip
const W1: [number, string][] = [
  [0.0, "Our"], [0.38, "model"], [0.64, "says"], [0.98, "that"], [1.22, "we"], [1.4, "earn"], [1.66, "about"], [2.0, "32,000"], [3.36, "pounds"],
  [3.7, "a"], [3.94, "month,"], [4.34, "growing"], [4.64, "to"], [4.9, "over"], [5.2, "90,000"], [6.18, "by"], [6.86, "2030"], [7.48, "when"],
  [7.86, "the"], [8.0, "capital"], [8.36, "builds"], [8.82, "up."], [9.22, "The"], [9.36, "modeling"], [9.7, "is"], [10.16, "based"], [10.42, "on"],
  [10.74, "real"], [11.12, "data."],
];
const W1_END = 11.42;
const W2: [number, string][] = [
  [0.0, "So"], [0.48, "this"], [0.72, "is"], [0.86, "the"], [0.98, "app,"], [1.32, "same"], [1.58, "students"], [1.96, "and"], [2.62, "the"],
  [2.82, "same"], [3.02, "station."],
];
const W2_END = 3.38;
const W3: [number, string][] = [
  [0.0, "So"], [0.38, "we"], [0.8, "test"], [1.06, "first."], [1.78, "We"], [2.12, "start"], [2.48, "with"], [2.96, "a"], [3.06, "pilot"],
  [3.38, "and"], [3.88, "we"], [4.06, "measure"], [4.5, "real"], [5.08, "rides."],
];
const W3_END = 5.38;
const mk = (W: [number, string][], end: number, t: (s: number) => number) =>
  W.map(([s, w], i) => ({ at: t(s), end: t(i + 1 < W.length ? W[i + 1][0] : end), w }));
const WORDS = [...mk(W1, W1_END, t1), ...mk(W2, W2_END, t2), ...mk(W3, W3_END, t3)];
const KEY = new Set(["model", "32,000", "90,000", "2030", "capital", "app,", "students", "station.", "test", "first.", "pilot", "measure", "rides."]);

/* voice spans (SFX ducking and the music preview) */
const SPANS: [number, number][] = [];
for (const wd of WORDS) {
  const last = SPANS[SPANS.length - 1];
  if (last && wd.at - last[1] <= 6) last[1] = Math.max(last[1], Math.min(wd.end, wd.at + 18));
  else SPANS.push([wd.at, Math.min(wd.end, wd.at + 18)]);
}
const inVoice = (f: number, pre = 2, post = 2) => SPANS.some(([a, b]) => f >= a - pre && f <= b + post);
setSfxDuck((f) => (inVoice(f) ? 0.3 : 1), "BlockB14");

/* windows */
const A_END = 128; // clip 14 on camera (its own jump cut is at 4.27 s)
const C15_CUT = 8; // c15.mp4 opens with 8 frames of a stray take: the wall holds over them ("So" is heard as a J-cut)
const WALL1_END = C2 + C15_CUT + PAUSE; // model wall (block timeline), holds through the pause
const B_END = C3; // clip 15: hologram, then into the app
const C_END = 516; // "So we test first." (clip 17 jump cut at 1.83 s)
const WALL3_END = B14_FRAMES; // pilot on the corridor + business case strips, to the end
const RR = 596; // "real rides." slams over the wall
// D: 596 → end on him, "real rides"

/* ───────────────────────── helpers ───────────────────────── */
const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: "max-content", transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

const Slam: React.FC<{ text: string; at: number; size: number; color?: string; step?: number; stroke?: number; style?: React.CSSProperties }> = ({ text, at, size, color = "#fff", step = 2, stroke = 0, style }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", justifyContent: "center", ...style }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color, display: "inline-block",
            opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`, textShadow: "0 18px 40px rgba(0,0,0,0.35)",
            WebkitTextStroke: stroke ? `${stroke}px ${INK}` : undefined, paintOrder: "stroke fill" }}>
            {ch === " " ? "\u00a0" : ch}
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

/** Presenter: plate → words behind → cut-out person → front layer. */
const OnCam: React.FC<{ clip: "c14" | "c15" | "c17"; from: number; to: number; offset: number; zoom: (f: number) => number; origin?: string; behind?: React.ReactNode; front?: React.ReactNode }> = ({
  clip, from, to, offset, zoom, origin = "50% 40%", behind, front,
}) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  const z = zoom(f);
  const layer = (src: string, transparent: boolean) => (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: origin }}>
      <Sequence from={from} durationInFrames={to - from} layout="none">
        <OffthreadVideo src={staticFile(`blocks/b14/${src}`)} startFrom={from - offset} muted transparent={transparent} style={{ width: 1080, height: 1920 }} />
      </Sequence>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      {layer(`${clip}.mp4`, false)}
      <AbsoluteFill style={{ perspective: 1400, transform: `scale(${z})`, transformOrigin: origin }}>{behind}</AbsoluteFill>
      {layer(`${clip}_person.webm`, true)}
      {front}
    </AbsoluteFill>
  );
};

/* ───────────────────────── the app hologram (clip 15) ─────────────────────────
   Camera pan in the source, measured with phase correlation (px per frame, from local frame 70). */
const PAN = [-4, -4, -4, -4, -4, -4, -8, -8, -12, -8, -16, -16, -20, -20, -28, -32, -36, -36, -40, -40, -44, -44, -48, -52, -52, -52, -52, -52, -52, -52, -52, -52, -52, -48, -48, -48, -48, -44, -44, -40];
const panAt = (l: number) => {
  let s = 0;
  for (let i = 0; i < PAN.length && 70 + i + 1 <= l; i++) s += PAN[i];
  return s;
};
const TEAL = "#2EE6D6";
/* the new app UI (railhop b87b0d0): a real Playwright recording, 430x932 @3x, ?video=1 demo mode. Home ("You're at CBD Station")
   → tap the station card → the CBD Station point (same students, same station). Starts at hologram frame 10. */
const SCREEN = "blocks/b14/app2_home_station.mp4";
const Hologram: React.FC = () => {
  const f = useCurrentFrame();
  const l = f - C2;
  if (l < 10 || l >= 110) return null;
  const appear = prog(l, 10, 20);
  const flicker = l < 17 ? (l % 2 ? 0.55 : 1) : 1;
  // pose: beside him → centre during the pan → fills the frame (into the app)
  const mid = prog(l, 80, 98, Easing.inOut(Easing.cubic));
  const fill = prog(l, 98, 110, Easing.in(Easing.cubic));
  const w0 = 340, w1 = 420, w2 = 1180;
  const w = w0 + (w1 - w0) * mid + (w2 - w1) * fill;
  const H = w * (2340 / 1080);
  const bob = Math.sin(l / 10) * 8 * (1 - fill);
  const cx = 840 + (540 - 840) * mid;
  const cy = 840 + (930 - 840) * mid + (960 - 930) * fill + bob;
  const rotY = -22 * (1 - mid);
  const beam = (1 - prog(l, 72, 80)) * appear;
  const hand: [number, number] = [470, 1300];
  const by = cy + H / 2 - 14;
  const holo = 1 - fill; // the hologram look fades as it becomes the real screen
  return (
    <AbsoluteFill style={{ opacity: flicker }}>
      {beam > 0 && (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen", opacity: beam }}>
          <defs>
            <linearGradient id="b14beam" x1={hand[0]} y1={hand[1]} x2={cx} y2={by} gradientUnits="userSpaceOnUse">
              <stop offset={0} stopColor={TEAL} stopOpacity={0.6} />
              <stop offset={1} stopColor={TEAL} stopOpacity={0.06} />
            </linearGradient>
          </defs>
          <polygon points={`${hand[0] - 12},${hand[1]} ${hand[0] + 12},${hand[1]} ${cx + w * 0.42},${by} ${cx - w * 0.42},${by}`} fill="url(#b14beam)" style={{ filter: "blur(6px)" }} />
          <circle cx={hand[0]} cy={hand[1]} r={13} fill="#bffcf6" style={{ filter: `drop-shadow(0 0 16px ${TEAL})` }} />
        </svg>
      )}
      <div style={{ position: "absolute", left: cx - w / 2, top: cy - H / 2, width: w, height: H, perspective: 1200, opacity: appear }}>
        <div style={{ width: "100%", height: "100%", transform: `rotateY(${rotY}deg) scale(${0.85 + 0.15 * appear})`, transformOrigin: "50% 100%",
          borderRadius: 44 * (1 - fill), overflow: "hidden", border: `${3 * holo}px solid ${TEAL}`, boxShadow: `0 0 ${30 * holo}px ${TEAL}, 0 0 ${90 * holo}px rgba(46,230,214,0.45)`,
          position: "relative", background: "#0b1d2a" }}>
          <Sequence from={C2 + 10} layout="none">
            <OffthreadVideo src={staticFile(SCREEN)} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.93 + 0.07 * fill }} />
          </Sequence>
          <div style={{ position: "absolute", inset: 0, opacity: holo, background: "repeating-linear-gradient(0deg, rgba(46,230,214,0.10) 0px, rgba(46,230,214,0.10) 2px, transparent 2px, transparent 6px)", mixBlendMode: "screen" }} />
          <div style={{ position: "absolute", inset: 0, opacity: holo, background: `linear-gradient(${110 + l * 2}deg, transparent 40%, rgba(255,255,255,0.18) 50%, transparent 60%)` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────── captions ───────────────────────── */
/* Caption dedupe (director rule): while a word or number is slammed big on screen, the one-word caption never repeats it.
   Case and punctuation are ignored; numbers match their big versions (32,000 ↔ 31,799). */
const normW = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "").replace(/^\.+|\.+$/g, "");
// a slammed abbreviation stands for the spoken word (KM = kilometer, MIN = minutes, EGP = pounds)
const ABBR: Record<string, RegExp> = { km: /^kilomet(er|re)s?$/, min: /^minutes?$/, egp: /^pounds?$/ };
const isNum = (s: string) => /^\d+(\.\d+)?$/.test(s);
const echoesBig = (word: string, bigs: string[]) => {
  const c = normW(word);
  if (!c) return false;
  return bigs.some((b) =>
    b.split(/\s+/).map(normW).filter(Boolean).some((t) => {
      if (c === t || ABBR[t]?.test(c)) return true;
      if (isNum(c) && isNum(t)) return Math.abs(+c - +t) <= 0.05 * +t || (t.includes(".") && t.split(".").includes(c));
      return false;
    }),
  );
};
/** Big words on screen at frame f (block timeline before cut 15, original frames inside PartB). */
const bigsA = (f: number) => [
  ...(f >= t1(0.34) && f < t1(1.96) ? ["Model"] : []),
  ...(f >= t1(1.96) && f < A_END ? ["31,799"] : []),
  // the model wall's highlighted Anton labels (Wall14 NetChart: hiFirst from 142, hiLast from 160)
  ...(f >= 142 && f < WALL1_END ? ["31,799"] : []),
  ...(f >= 160 && f < WALL1_END ? ["94,267"] : []),
];
const bigsB = (f: number) => [
  ...(f >= t2(0.84) && f < C2 + 100 ? ["The app"] : []),
  ...(f >= t3(0.76) && f < C_END ? ["Test"] : []),
  ...(f >= t3(1.02) && f < C_END ? ["First"] : []),
  ...(f >= RR ? ["Real"] : []),
  ...(f >= t3(5.0) ? ["Rides"] : []),
];

const Captions: React.FC<{ words: typeof WORDS; bigs: (f: number) => string[] }> = ({ words: WORDS, bigs }) => {
  const f = useCurrentFrame();
  let cur = -1;
  for (let i = 0; i < WORDS.length; i++) if (f >= WORDS[i].at) cur = i;
  if (cur < 0) return null;
  const it = WORDS[cur];
  if (f > it.end + 4 && (cur + 1 >= WORDS.length || f < WORDS[cur + 1].at)) return null;
  if (f >= C2 + 100 && f < C3) return null; // the app fills the frame
  if (f >= RR) return null; // the slammed words carry "real rides"
  // checked over the whole word so a caption never flickers on and off when a big word lands mid-word
  for (let k = it.at; k <= Math.max(it.at, it.end); k++) if (echoesBig(it.w, bigs(k))) return null;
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

/* ───────────────────────── sound ───────────────────────── */
/* voice spans are in original frames: map the block timeline back for the music preview */
const inVoiceBlock = (f: number, pre: number, post: number) => (f < C2 ? inVoice(f, pre, post) : f < C2 + PAUSE ? false : inVoice(f - PAUSE, pre, post));

/** Cut 14 sound, block timeline (+ the music preview over the whole block). */
const SoundA: React.FC<{ withMusic: boolean; muteVo: boolean }> = ({ withMusic, muteVo }) => (
  <>
    <Audio src={staticFile("blocks/b14/c14_voice.wav")} volume={muteVo ? 0 : 1} />
    {withMusic && (
      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={30 * 70}
        volume={(f) => (inVoiceBlock(f, 12, 10) ? 0.085 : 0.38) * interpolate(f, [0, 10, B14_FRAMES - 15, B14_FRAMES - 1], [0, 1, 1, 0], clamp)} />
    )}
    {/* clip 14: the model */}
    <Sfx at={t1(0.34)} src="hard_pop" vol={0.3} />
    <Sfx at={t1(1.96)} src="bass_hit" vol={0.22} />
    <Sfx at={A_END - 4} src="whoosh_cine" vol={0.45} />
    <Sfx at={136} src="tech_slide" vol={0.35} />
    <Sfx at={168} src="tick_single" vol={0.45} />
    <Sfx at={224} src="sweep" vol={0.35} />
    <Sfx at={t1(9.12)} src="swipe_zoom" vol={0.45} />
    <Sfx at={274} src="shutter" vol={0.35} />
    <Sfx at={280} src="shutter" vol={0.3} />
    <Sfx at={286} src="shutter" vol={0.3} />
  </>
);

/** Cut 15 onward, original frame numbers (played inside <Sequence from={PAUSE}>). */
const SoundB: React.FC<{ muteVo: boolean }> = ({ muteVo }) => (
  <>
    <Sequence from={C2} layout="none">
      <Audio src={staticFile("blocks/b14/c15_voice.wav")} volume={muteVo ? 0 : 1} />
    </Sequence>
    <Sequence from={C3} layout="none">
      <Audio src={staticFile("blocks/b14/c17_voice.wav")} volume={muteVo ? 0 : 1} />
    </Sequence>
    {/* clip 15: the app */}
    <Sfx at={C2 + 10} src="msg_pop" vol={0.45} />
    <Sfx at={C2 + 11} src="electric_hum" vol={0.3} dur={70} />
    <Sfx at={C2 + 40} src="tech_slide" vol={0.35} />
    <Sfx at={C2 + 78} src="whoosh_cine" vol={0.45} />
    <Sfx at={C2 + 98} src="swipe_zoom" vol={0.55} />
    {/* clip 17: the pilot */}
    <Sfx at={C3 - 6} src="bass_hit" vol={0.4} dur={8} />
    <Sfx at={t3(0.76)} src="hard_pop" vol={0.35} />
    <Sfx at={t3(1.42)} src="trailer_impact" vol={0.35} dur={14} />
    <Sfx at={C_END - 3} src="whoosh_impact" vol={0.18} dur={12} />
    <Sfx at={562} src="sweep" vol={0.35} />
    <Sfx at={566} src="shutter" vol={0.3} />
    <Sfx at={t3(5.4)} src="deep_impact" vol={0.45} />
  </>
);

/* ───────────────────────── composition ───────────────────────── */
const W_A = mk(W1, W1_END, t1);
const W_B = [...mk(W2, W2_END, t2), ...mk(W3, W3_END, t3)];

/** Cut 14 + the model wall, block timeline (the wall holds through the pause). */
const PartA: React.FC = () => {
  const f = useCurrentFrame();
  const zA = (fr: number) => 1.03 + 0.05 * prog(fr, 0, A_END, (x) => x) + 0.03 * Math.max(0, 1 - Math.abs(fr - t1(2.0) - 2) / 6);
  const swapNum = t1(1.96);
  return (
    <AbsoluteFill>
      {/* "Our model says that we earn about 32,000 pounds a month," */}
      <OnCam clip="c14" from={0} to={A_END} offset={0} zoom={zA}
        behind={
          <>
            {f >= t1(0.34) && f < swapNum && (
              <At x={540} y={560} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
                <Slam text="Model" at={t1(0.34)} size={380} color={YELLOW} />
              </At>
            )}
            {f >= swapNum && (
              <At x={540} y={400} style={{ transform: "translate(-50%,-50%) rotateY(14deg)" }}>
                <Slam text="31,799" at={swapNum} size={330} color="#fff" step={2} />
                <div style={{ textAlign: "center", marginTop: 14, fontFamily: BODY, fontWeight: 900, fontSize: 40, letterSpacing: 6, color: YELLOW, textTransform: "uppercase",
                  opacity: prog(f, swapNum + 12, swapNum + 18), textShadow: "0 6px 18px rgba(0,0,0,0.5)" }}>
                  EGP a month · model
                </div>
              </At>
            )}
          </>
        } />
      {f >= A_END && f < WALL1_END && <ModelWall />}
      <Flash at={A_END} dur={5} peak={0.45} />
      <Captions words={W_A} bigs={bigsA} />
    </AbsoluteFill>
  );
};

/** Cut 15 onward, ORIGINAL frame numbers (rendered inside <Sequence from={PAUSE}>). */
const PartB: React.FC = () => {
  const f = useCurrentFrame();
  const l2 = f - C2;
  const pan = panAt(l2);
  const zB = (fr: number) => 1.0 + 0.04 * prog(fr, C2, C2 + 80, (x) => x);
  const zC = (fr: number) => 1.04 + 0.04 * prog(fr, C3, C_END, (x) => x) + 0.03 * Math.max(0, 1 - Math.abs(fr - t3(0.8) - 2) / 6);
  return (
    <AbsoluteFill>
      {/* "So this is the app, same students and the same station." */}
      <OnCam clip="c15" from={C2 + C15_CUT} to={B_END} offset={C2} zoom={zB}
        behind={f >= t2(0.84) && l2 < 100 && (
          <At x={375 + pan} y={600} style={{ transform: "translate(-50%,-50%) rotateY(16deg)", opacity: 1 - prog(l2, 90, 100) }}>
            <Slam text="The app" at={t2(0.84)} size={215} color="#fff" step={1} />
          </At>
        )}
        front={<Hologram />} />

      {/* "So we test first." */}
      <OnCam clip="c17" from={C3} to={C_END} offset={C3} zoom={zC}
        behind={
          <>
            {f >= t3(0.76) && (
              <At x={540} y={500} style={{ transform: "translate(-50%,-50%) rotateY(-14deg)" }}>
                <Slam text="Test" at={t3(0.76)} size={360} color={YELLOW} step={2} />
              </At>
            )}
            {f >= t3(1.02) && (
              <At x={540} y={800} style={{ transform: "translate(-50%,-50%) rotateY(-14deg)" }}>
                <Slam text="First" at={t3(1.02)} size={250} color="#fff" step={1} />
              </At>
            )}
          </>
        } />
      {f >= C_END && f < WALL3_END - PAUSE && <PilotWall />}

      {/* "real rides." over the wall, under the strips */}
      {f >= RR && (
        <AbsoluteFill style={{ perspective: 1400 }}>
          <At x={540} y={1300} style={{ transform: "translate(-50%,-50%) rotateY(14deg) rotateX(6deg)" }}>
            <div style={{ display: "flex", gap: 40, alignItems: "flex-end" }}>
              <Slam text="Real" at={RR} size={230} color={INK} step={2} />
              {f >= t3(5.0) && <Slam text="Rides" at={t3(5.0)} size={230} color={YELLOW} step={2} stroke={8} />}
            </div>
          </At>
        </AbsoluteFill>
      )}

      <Flash at={C2 + C15_CUT} dur={5} peak={0.4} />
      <Flash at={C3} dur={6} color={TEAL} peak={0.35} />
      <Flash at={C_END} dur={4} peak={0.35} />
      <Captions words={W_B} bigs={bigsB} />
    </AbsoluteFill>
  );
};

export const BlockB14: React.FC<{ withMusic?: boolean; muteVo?: boolean }> = ({ withMusic = false, muteVo = false }) => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <PartA />
      <Sequence from={PAUSE}>
        <PartB />
        <SoundB muteVo={muteVo} />
      </Sequence>
      <Finish />
      <SoundA withMusic={withMusic} muteVo={muteVo} />
    </AbsoluteFill>
  );
};
