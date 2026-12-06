import React from "react";
import { AbsoluteFill, Audio, Easing, Freeze, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, HEAD, INK, RED, YELLOW, clamp, prog, s } from "../../kit";

/* Student-interview montage: ~3.4 s of overlapping answers, then one clear line ("if not my time, then my money"). */
const M = (p: string) => staticFile(`blocks/b03/stud/${p}`);
const GRADE = "contrast(1.12) saturate(1.06) brightness(0.95) sepia(0.08)";

// voices laid over each other: [file, file start s, file end s, local frame, volume]
export const VOICES: [string, number, number, number, number][] = [
  ["s2_2aff.mp4", 0.0, 2.7, 0, 0.8], // "this wastes so much of my time" (7c26 time-or-money moved out: the clear line now says it)
  ["s1_be2f.mp4", 2.9, 5.1, 12, 0.5], // "I already walk a lot"
  ["s3_528d.mp4", 0.0, 1.95, 30, 0.5], // "... money"
  ["s5_0d25.mp4", 0.0, 1.75, 50, 0.45], // "station ... close to the university"
];
const KEY_AT = 104; // the clear line starts (local frame)
const KEY_SRC = "s6_1900.mp4"; // student in grey jacket (director's clip VIDEO-2026-12-04-19-00-32): "if it's not my time, it's my money"
const KEY_PERSON = "k_1900_person.webm";
const KEY_FROM = 0.0; // file time where it starts
const KEY_END = 2.7; // speech ends ~1.8, file ends 3.10 (same freeze point keeps the block at 1314 frames)
const FREEZE = KEY_AT + s(KEY_END - KEY_FROM) - 1;
export const MONTAGE_FRAMES = FREEZE + 32; // = 216 -> block stays 1314 frames
const keyT = (fileT: number) => KEY_AT + s(fileT - KEY_FROM);

// card slams during the chaos: [local frame, voice index, x, y, rot, scale]
const CARDS: [number, number, number, number, number, number][] = [
  [0, 0, 540, 900, -3, 0.74],
  [12, 1, 330, 760, 6, 0.56],
  [22, 0, 760, 1080, -8, 0.5],
  [30, 2, 720, 700, 4, 0.6],
  [40, 1, 300, 1180, -6, 0.52],
  [50, 3, 560, 860, 2, 0.66],
  [60, 2, 260, 640, -9, 0.5],
  [68, 0, 800, 1260, 7, 0.48],
  [76, 3, 330, 1050, -4, 0.58],
  [84, 1, 760, 820, 5, 0.6],
  [92, 2, 540, 980, -2, 0.7],
];
// what file time each voice's video shows at local frame lf (synced with its audio; holds the edge frames outside)
const vidT = (i: number, lf: number) => {
  const [, a, b, at] = VOICES[i];
  return Math.min(b, Math.max(a, a + (lf - at) / 30));
};

const Card: React.FC<{ lf: number; k: number }> = ({ lf, k }) => {
  const [at, vi, x, y, rot, sc] = CARDS[k];
  const p = prog(lf, at, at + 6, Easing.out(Easing.back(1.6)));
  const dir = k % 4;
  const dx = [-900, 900, 0, 0][dir] * (1 - p);
  const dy = [0, 0, -1300, 1300][dir] * (1 - p);
  const t0 = vidT(vi, at); // start the clip at the right moment, it then runs in real time
  return (
    <div style={{ position: "absolute", left: x - 540 * sc, top: y - 960 * sc, width: 1080 * sc, height: 1920 * sc,
      transform: `translate(${dx}px, ${dy}px) rotate(${rot * (0.6 + 0.4 * p)}deg)`,
      boxShadow: "0 30px 60px rgba(0,0,0,0.65)", border: "10px solid #f4efe4", overflow: "hidden", background: "#111" }}>
      <Sequence from={at} layout="none">
        <OffthreadVideo src={M(VOICES[vi][0])} startFrom={Math.round(t0 * 30)} muted
          style={{ width: 1080 * sc - 0, height: 1920 * sc, objectFit: "cover", filter: GRADE }} />
      </Sequence>
    </div>
  );
};

const Slam: React.FC<{ f: number; text: string; at: number; size: number; color?: string; step?: number }> = ({ f, text, at, size, color = "#fff", step = 2 }) => (
  <div style={{ display: "flex", whiteSpace: "nowrap" }}>
    {text.split("").map((ch, i) => {
      const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
      return (
        <span key={i} style={{ fontFamily: HEAD, fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color, display: "inline-block",
          opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`, textShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
          {ch === " " ? <span style={{ display: "inline-block", width: size * 0.22 }} /> : ch}
        </span>
      );
    })}
  </div>
);

const Leak: React.FC<{ at: number; src?: string; from?: number; dur?: number; o?: number }> = ({ at, src = "leak_amber.mp4", from = 0, dur = 16, o = 0.85 }) => {
  const lf = useCurrentFrame();
  const v = interpolate(lf, [at, at + 3, at + dur], [0, o, 0], clamp);
  if (lf < at || lf > at + dur) return null;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: v, pointerEvents: "none" }}>
      <Sequence from={at} layout="none">
        <OffthreadVideo src={staticFile(`bike/${src}`)} startFrom={from} muted style={{ width: 1080, height: 1920 }} />
      </Sequence>
    </AbsoluteFill>
  );
};

// English words for the clear line, timed to the Arabic (whisper large-v3 word starts: 0.00, 0.26, 0.54, وقت@0.86, 1.16, 1.50; meaning confirmed by the director)
const SUBS: [number, string, boolean][] = [
  [0.0, "If", false], [0.26, "not", false], [0.54, "my", false], [0.86, "time", true], [1.16, "then", false], [1.46, "money", true],
];
const T_WASTE = 0.86; // TIME slam
const T_TIME = 1.46; // MONEY slam

const Subs: React.FC<{ lf: number }> = ({ lf }) => {
  let cur = -1;
  for (let i = 0; i < SUBS.length; i++) if (lf >= keyT(SUBS[i][0])) cur = i;
  if (cur < 0 || lf > FREEZE + 14) return null;
  const [t, w, key] = SUBS[cur];
  const p = prog(lf, keyT(t), keyT(t) + 4, Easing.out(Easing.back(3)));
  return (
    <div style={{ position: "absolute", left: 540, top: 1640, transform: `translate(-50%,-50%) scale(${0.75 + 0.25 * p})`, fontFamily: BODY, fontWeight: 900, fontSize: 72,
      color: key ? YELLOW : "#fff", WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap", textTransform: "uppercase" }}>
      {w}
    </div>
  );
};

export const Montage: React.FC = () => {
  const lf = useCurrentFrame();
  const chaos = lf < KEY_AT;
  // background during the chaos: the newest card's clip, blurred and dark
  let top = 0;
  for (let k = 0; k < CARDS.length; k++) if (lf >= CARDS[k][0]) top = k;
  const shake = chaos ? Math.sin(lf * 1.7) * 3 : 0;
  const keyZoom = interpolate(lf, [KEY_AT, FREEZE], [1.05, 1.11], clamp);
  const freezeZoom = 0;
  const gray = 0;
  const keyLayer = (person: boolean) => (
    <Freeze frame={FREEZE} active={lf >= FREEZE}>
    <AbsoluteFill style={{ transform: `scale(${keyZoom + freezeZoom})`, transformOrigin: "50% 45%", filter: `${GRADE} grayscale(${gray * 0.85})` }}>
      {/* the clip starts when the key line starts (not at montage frame 0), so it plays live instead of holding its last frame */}
      <Sequence from={KEY_AT} layout="none">
        <OffthreadVideo src={M(person ? KEY_PERSON : KEY_SRC)} startFrom={s(KEY_FROM)} muted transparent={person} style={{ width: 1080, height: 1920 }} />
      </Sequence>
    </AbsoluteFill>
    </Freeze>
  );
  const keyScene = (
    <>
      {keyLayer(false)}
      <AbsoluteFill style={{ perspective: 1400 }}>
        {lf >= keyT(T_WASTE) - 2 && (
          <div style={{ position: "absolute", left: 540, top: 215, transform: "translate(-50%,-50%) rotateY(18deg)" }}>
            <Slam f={lf} text="Time" at={keyT(T_WASTE) - 2} size={300} color="#fff" step={1} />
          </div>
        )}
        {lf >= keyT(T_TIME) - 2 && (
          <div style={{ position: "absolute", left: 540, top: 455, transform: "translate(-50%,-50%) rotateY(-18deg)" }}>
            <Slam f={lf} text="Money" at={keyT(T_TIME) - 2} size={330} color={lf >= FREEZE ? RED : YELLOW} step={1} />
          </div>
        )}
      </AbsoluteFill>
      {keyLayer(true)}
    </>
  );
  return (
    <AbsoluteFill style={{ background: "#0b0b0e", overflow: "hidden" }}>
      {chaos && (
        <AbsoluteFill style={{ transform: `translateX(${shake}px)` }}>
          <AbsoluteFill style={{ filter: "blur(28px) brightness(0.45) saturate(1.2)", transform: "scale(1.2)" }}>
            <Sequence from={CARDS[top][0]} layout="none">
              <OffthreadVideo src={M(VOICES[CARDS[top][1]][0])} startFrom={Math.round(vidT(CARDS[top][1], CARDS[top][0]) * 30)} muted style={{ width: 1080, height: 1920, objectFit: "cover" }} />
            </Sequence>
          </AbsoluteFill>
          {CARDS.map((c, k) => (lf >= c[0] && k >= top - 4 ? <Card key={k} lf={lf} k={k} /> : null))}
        </AbsoluteFill>
      )}
      {!chaos && keyScene}

      {[0, 30, 60, 84].map((a, i) => <Leak key={a} at={a} src={i % 2 ? "leak_burn.mp4" : "leak_amber.mp4"} from={i * 20} dur={14} o={0.55} />)}
      <Leak at={KEY_AT - 4} src="leak_burn.mp4" from={30} dur={22} o={0.9} />
      <Leak at={FREEZE} src="leak_amber.mp4" from={120} dur={22} o={0.7} />
      <AbsoluteFill style={{ background: "#fff", opacity: interpolate(lf, [KEY_AT - 1, KEY_AT, KEY_AT + 6], [0, 0.85, 0], clamp) }} />
      <AbsoluteFill style={{ background: "#fff", opacity: interpolate(lf, [FREEZE, FREEZE + 1, FREEZE + 7], [0, 0.7, 0], clamp) }} />
      <Subs lf={lf} />
    </AbsoluteFill>
  );
};

/** Montage audio: overlapped answers (chaos), then the clear line on its own. */
export const MontageSound: React.FC = () => (
  <>
    {VOICES.map(([src, a, b, at, vol], i) => (
      <Sequence key={i} from={at} durationInFrames={s(b - a) + 1} layout="none">
        <Audio src={M(src)} startFrom={s(a)} endAt={s(b)}
          volume={(f) => vol * interpolate(f, [0, 3, s(b - a) - 4, s(b - a)], [0, 1, 1, 0], clamp)} />
      </Sequence>
    ))}
    <Sequence from={KEY_AT} durationInFrames={s(KEY_END - KEY_FROM) + 2} layout="none">
      <Audio src={M(KEY_SRC)} startFrom={s(KEY_FROM)} endAt={s(KEY_END)} volume={(f) => 1.0 * interpolate(f, [0, 2], [0.4, 1], clamp)} />
    </Sequence>
  </>
);
export const MONTAGE_KEY_AT = KEY_AT;
export const MONTAGE_FREEZE = FREEZE;
