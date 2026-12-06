import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Freeze,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  getInputProps,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { BODY, setSfxDuck, Finish, Headline, INK, Neon, RED, RedX, Sfx, YELLOW, clamp, prog, s, useFonts, usePop } from "./kit";

/* ───────────────────────── timing (frames @30fps) ───────────────────────── */
const TILT = 73; // tilt up to the Al-Lotus sign
const SIGN = 131; // sign lands
const RIDE = 145; // monorail ride
// The ride is held D frames longer than the first cut (user: "make this one a little longer").
// Everything after the ride is shifted by D: Act 1 uses the shifted constants below, Act 2 and the
// captions run inside <Sequence from={D}> on the original (core) timeline, and the sound adds D by hand.
export const D = 24;
const DOORS_CLOSE = 181 + D; // doors slide shut over the ride
const DOORS_OPEN = 197 + D; // doors slide open onto Central Business District
const CBD = 193 + D;
const SPLIT = 300; // music drop + split screen (core timeline)
const SPLIT_A = SPLIT + D; // the same moment on the absolute timeline
const END_FREEZE = 900;
export const TRAILER_FRAMES = 960 + D;

// Voiceover: Mena's re-recorded narration (2026-12-06), cleaned (highpass, light FFT denoise, EQ, de-ess,
// 3:1 compression) and mastered to −16 LUFS: public/trailer2/vo_trailer.wav.
// Phrases are cut in the silences of the recording: [file start, file end, trailer start (s, core timeline), key].
// Each phrase is placed so its key word lands where the picture expects it ("Two" just after the drop,
// "Walk" on the heat-panel push, "36" on the timer, "or" on the car-panel push, ...).
const VO_SRC = "trailer2/vo_trailer.wav";
const VO: [number, number, number, string][] = [
  [0.62, 3.42, 7.07, "U"], // My university is three kilometers away.
  [3.42, 4.38, 10.1, "A"], // Two options.
  [4.38, 6.0, 11.6, "B"], // Walk in this heat,
  [6.0, 7.65, 13.37, "C"], // 36 minutes,
  [7.65, 10.95, 16.02, "D"], // or order a car in a district with almost no cars.
  [10.95, 11.95, 19.52, "E"], // You wait,
  [11.95, 15.75, 20.97, "F"], // and then you pay about 50 pounds for three kilometers.
  [15.75, 17.72, 25.16, "G"], // Either way, you lose
  [17.72, 18.38, 27.49, "H"], // time,
  [18.38, 19.3, 28.43, "I"], // or money.
];
// word starts in the voice file (mlx-whisper large-v3-turbo word timestamps, nudged to the audible onsets
// from the energy envelope)
const WORDS: [number, string][] = [
  [3.56, "Two"], [3.7, "options."], [4.5, "Walk,"], [5.17, "in"], [5.29, "this"], [5.48, "heat:"],
  [6.26, "36"], [6.78, "minutes."], [7.74, "or"], [7.86, "order"], [8.04, "a"], [8.24, "car,"],
  [8.5, "in"], [8.68, "a"], [8.76, "district"], [9.06, "with"], [9.26, "almost"], [9.97, "no"],
  [10.28, "cars."], [11.24, "You"], [11.4, "wait,"], [12.0, "and"], [12.14, "then"], [12.28, "you"],
  [12.5, "pay"], [12.68, "about"], [13.55, "50"], [13.78, "pounds"], [14.26, "for"], [14.48, "3"],
  [14.74, "kilometers."], [16.03, "Either"], [16.3, "way,"], [16.92, "you"], [17.08, "lose."],
  [17.85, "Time,"], [18.42, "or"], [18.56, "money."],
];
const voT = (fileT: number) => {
  const p = VO.find(([a, b]) => fileT >= a - 0.01 && fileT < b) ?? VO[VO.length - 1];
  return s(p[2] + (fileT - p[0]));
};
const U_KM = voT(1.7) + D; // absolute (Act 1): "three"
const U_AWAY = voT(2.64) + D; // "away"

// voice-synced moments of Act 2 (core timeline)
const T_TWO = voT(3.56);
const T_OPT = voT(3.7);
const T_HEAT = voT(5.48);
const T_36 = voT(6.26);
const T_36_DONE = voT(7.58) + 1; // the counter hits 36 in the gap after "minutes"
const T_ORDER = voT(7.86);
const T_NONE = voT(9.97); // "no (cars)"
const T_WAIT = voT(11.4);
const T_50 = voT(13.55);
const T_LOSE = voT(17.08);
const T_TIME = voT(17.85);
const T_MONEY = voT(18.56);

/* ───────────────────────── helpers ───────────────────────── */
const Clip: React.FC<{ src: string; start: number; rate?: number; zoom?: (f: number) => number; filter?: string; transparent?: boolean; origin?: string }> = ({
  src,
  start,
  rate = 1,
  zoom,
  filter,
  transparent,
  origin,
}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom ? zoom(f) : 1})`, transformOrigin: origin, filter }}>
      <OffthreadVideo src={staticFile(`media/${src}`)} startFrom={s(start)} playbackRate={rate} muted transparent={transparent}
        style={{ width: 1080, height: 1920, objectFit: "cover" }} />
    </AbsoluteFill>
  );
};

const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

const Pop: React.FC<{ at: number; children: React.ReactNode; from?: number; rot?: number; out?: number }> = ({ at, children, from = 0.3, rot = 0, out }) => {
  const f = useCurrentFrame();
  const p = usePop(at);
  if (f < at) return null;
  const o = out !== undefined ? 1 - prog(f, out, out + 6) : 1;
  return <div style={{ transform: `scale(${from + (1 - from) * p}) rotate(${rot * (1 - p)}deg)`, opacity: Math.min(1, p * 3) * o }}>{children}</div>;
};

/** Letters slam in one by one — the "big word" treatment. */
const Slam: React.FC<{ text: string; at: number; size: number; color?: string; stroke?: number; step?: number; style?: React.CSSProperties }> = ({
  text,
  at,
  size,
  color = "#fff",
  stroke = 0,
  step = 2,
  style,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", ...style }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, lineHeight: 0.86, textTransform: "uppercase",
            color, WebkitTextStroke: stroke ? `${stroke}px ${INK}` : undefined, paintOrder: "stroke fill", display: "inline-block",
            opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`,
            textShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};

const Flash: React.FC<{ at: number; dur?: number; color?: string }> = ({ at, dur = 6, color = "#fff" }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 1, at + dur], [0, 0.85, 0], clamp);
  return <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} />;
};

/* ───────────────────────── Act 1 ───────────────────────── */
const RouteLine: React.FC = () => {
  const f = useCurrentFrame();
  const inP = prog(f, RIDE - 2, RIDE + 8);
  const p = prog(f, RIDE + 4, DOORS_CLOSE - 2, Easing.inOut(Easing.cubic));
  const W = 820;
  return (
    <div style={{ position: "relative", width: W, height: 120, opacity: inP, transform: `translateY(${(1 - inP) * 40}px)` }}>
      <div style={{ position: "absolute", left: 20, right: 20, top: 48, height: 4, background: "rgba(255,255,255,0.4)" }} />
      <div style={{ position: "absolute", left: 20, width: (W - 40) * p, top: 46, height: 8, borderRadius: 4, background: YELLOW, boxShadow: `0 0 16px ${YELLOW}, 0 0 40px ${YELLOW}` }} />
      {[0, 1].map((i) => (
        <div key={i} style={{ position: "absolute", left: i ? W - 38 : 2, top: 32, width: 36, height: 36, borderRadius: 18,
          border: `5px solid ${i === 0 || p >= 0.99 ? YELLOW : "#fff"}`, background: "#000" }} />
      ))}
      <div style={{ position: "absolute", left: 20 + (W - 40) * p - 34, top: 38, width: 68, height: 24, borderRadius: 12, background: "#fff",
        boxShadow: `0 0 20px #fff, 0 0 44px ${YELLOW}` }} />
      <div style={{ position: "absolute", left: 0, top: 86, fontFamily: BODY, fontWeight: 800, fontSize: 26, letterSpacing: 4, color: "#fff" }}>AL-LOTUS</div>
      <div style={{ position: "absolute", right: 0, top: 86, fontFamily: BODY, fontWeight: 800, fontSize: 26, letterSpacing: 4, color: "#fff" }}>CENTRAL BUSINESS DISTRICT</div>
    </div>
  );
};

/** Two door panels close over the ride, then slide open onto the new station. */
const Doors: React.FC = () => {
  const f = useCurrentFrame();
  const close = prog(f, DOORS_CLOSE, DOORS_CLOSE + 8, Easing.out(Easing.cubic));
  const open = prog(f, DOORS_OPEN, DOORS_OPEN + 14, Easing.inOut(Easing.cubic));
  const shut = close * (1 - open);
  if (shut <= 0.001) return null;
  const door = (side: 0 | 1) => (
    <div style={{ position: "absolute", top: 0, height: 1920, width: 540, left: side ? 540 + 540 * (1 - shut) : -540 * (1 - shut),
      background: "linear-gradient(180deg,#1b1b20,#0b0b0e)", borderRight: side ? undefined : `4px solid ${YELLOW}`, borderLeft: side ? `4px solid ${YELLOW}` : undefined,
      display: "flex", alignItems: "center", justifyContent: side ? "flex-start" : "flex-end", overflow: "hidden", boxShadow: "0 0 60px rgba(0,0,0,.6)" }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 210, color: side ? YELLOW : "#fff", lineHeight: 0.9,
        padding: side ? "0 0 0 26px" : "0 26px 0 0", textAlign: side ? "left" : "right", textTransform: "uppercase" }}>
        {side ? <>Open.</> : <>The<br />doors</>}
      </div>
    </div>
  );
  return (
    <AbsoluteFill>
      {door(0)}
      {door(1)}
    </AbsoluteFill>
  );
};

const Act1: React.FC = () => {
  const f = useCurrentFrame();
  const kmIn = f >= U_KM - 5 && f < SPLIT_A;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence from={0} durationInFrames={TILT}>
        <Clip src="lotus.mp4" start={0.5} rate={1.6} origin="50% 0%" zoom={(lf) => 1.24 + lf * 0.0012} />
      </Sequence>
      <Sequence from={TILT} durationInFrames={RIDE - TILT}>
        <Clip src="lotus.mp4" start={4.4} rate={1.5} origin="50% 0%" zoom={(lf) => 1.22 + 0.1 * prog(lf + TILT, SIGN, SIGN + 6, Easing.out(Easing.back(2)))} />
      </Sequence>
      <Sequence from={RIDE} durationInFrames={CBD + 14 - RIDE}>
        <Clip src="train.mp4" start={0.9} rate={1.75} zoom={(lf) => 1.12 - lf * 0.0012} filter="brightness(0.75)" />
      </Sequence>
      <Sequence from={CBD} durationInFrames={SPLIT_A - CBD}>
        <Clip src="cbd.mp4" start={1.2} rate={1.5} zoom={(lf) => 1.0 + lf * 0.0006} />
      </Sequence>
      {/* big words BEHIND him */}
      {kmIn && (
        <AbsoluteFill style={{ perspective: 1400 }}>
          <At x={540} y={820}>
            <Slam text="My university is" at={U_KM - 5} size={92} step={1} />
          </At>
          {f >= U_KM && (
            <At x={540} y={1100} style={{ transform: "translate(-50%,-50%) rotateX(14deg)" }}>
              <Slam text="3 km" at={U_KM} size={520} color={YELLOW} step={2} />
            </At>
          )}
        </AbsoluteFill>
      )}
      <Sequence from={CBD} durationInFrames={SPLIT_A - CBD}>
        <AbsoluteFill style={{ transform: `scale(${1.0 + (f - CBD) * 0.0006})` }}>
          <OffthreadVideo src={staticFile("media/cbd_person.webm")} startFrom={s(1.2)} playbackRate={1.5} muted transparent style={{ width: 1080, height: 1920 }} />
        </AbsoluteFill>
      </Sequence>
      {f >= U_AWAY && f < SPLIT_A && (
        <At x={540} y={1420}>
          <Slam text="away." at={U_AWAY} size={150} step={2} stroke={8} />
        </At>
      )}

      {f < SIGN && (
        <At x={540} y={250} style={{ opacity: 1 - prog(f, SIGN - 22, SIGN - 12) }}>
          <Pop at={6}>
            <Neon size={96}>East Nile Monorail</Neon>
          </Pop>
        </At>
      )}
      {f >= RIDE - 2 && f < DOORS_CLOSE + 8 && (
        <At x={540} y={960}>
          <RouteLine />
        </At>
      )}
      <Doors />
      <Flash at={SIGN} dur={5} />
      <Flash at={SPLIT_A - 1} dur={7} />
    </AbsoluteFill>
  );
};

/** Short horizontal jitter right after a word lands. */
const glitch = (f: number, at: number) => (f >= at && f < at + 8 ? ((f * 37) % 7) - 3 : 0) * 4;

/* ───────────────────────── Act 2: split screen ───────────────────────── */
type Seg = { from: number; to: number; start: number; rate: number; cx: number };

const WALK: Seg[] = [
  { from: SPLIT, to: 351, start: 0.0, rate: 1.0, cx: 0.4 },
  { from: 351, to: 409, start: 6.0, rate: 1.0, cx: 0.55 },
  { from: 409, to: 480, start: 9.0, rate: 1.0, cx: 0.5 },
  { from: 480, to: 636, start: 3.0, rate: 0.5, cx: 0.42 },
  { from: 636, to: 762, start: 6.0, rate: 0.6, cx: 0.55 },
  { from: 762, to: 830, start: 11.0, rate: 0.9, cx: 0.5 },
  { from: 830, to: 960, start: 13.0, rate: 0.8, cx: 0.5 },
];
const CAR: Seg[] = [
  { from: SPLIT, to: 480, start: 1.0, rate: 0.6, cx: 0.33 },
  { from: 480, to: 588, start: 0.0, rate: 0.8, cx: 0.33 },
  { from: 588, to: 630, start: 3.0, rate: 1.2, cx: 0.33 },
  { from: 630, to: 762, start: 4.8, rate: 1.7, cx: 0.5 },
  { from: 762, to: 856, start: 14.5, rate: 1.33, cx: 0.5 },
  { from: 856, to: 960, start: 18.4, rate: 0.4, cx: 0.5 },
];

const leftW = (f: number) =>
  interpolate(f, [SPLIT, 351, 361, 480, 491, 762, 773], [540, 540, 700, 700, 370, 370, 535], { ...clamp, easing: Easing.inOut(Easing.cubic) });
const DIV = 8;

/** One half of the split: video → big words (behind) → cut-out person on top. */
const Panel: React.FC<{
  x: number; w: number; segs: Seg[]; clip: string; slide: number; dim: number; gray: number; tint?: number;
  behind?: React.ReactNode; fill?: number;
}> = ({ x, w, segs, clip, slide, dim, gray, tint = 0, behind, fill = 0 }) => {
  const layer = (src: string, transparent: boolean, extra?: string) =>
    segs.map((g, i) => {
      const tx = Math.min(0, Math.max(w - 1080, w / 2 - g.cx * 1080));
      return (
        <Sequence key={src + (extra ? "f" : "") + i} from={g.from} durationInFrames={g.to - g.from} layout="none">
          <div style={{ position: "absolute", left: tx, top: 0, width: 1080, height: 1920, filter: extra ?? `grayscale(${gray}) contrast(${1 + gray * 0.15})` }}>
            <OffthreadVideo src={staticFile(`media/${src}`)} startFrom={s(g.start)} playbackRate={g.rate} muted transparent={transparent}
              style={{ width: 1080, height: 1920 }} />
          </div>
        </Sequence>
      );
    });
  return (
    <div style={{ position: "absolute", left: x, top: 0, width: w, height: 1920, overflow: "hidden", transform: `translateY(${slide}px)` }}>
      {layer(`${clip}.mp4`, false)}
      {tint > 0 && (
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(255,120,0,0.6), rgba(255,60,0,0.28))", mixBlendMode: "soft-light", opacity: tint }} />
      )}
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: dim }} />
      <div style={{ position: "absolute", inset: 0, perspective: 1200 }}>{behind}</div>
      {layer(`${clip}_person.webm`, true)}
      {fill > 0 && (
        <div style={{ position: "absolute", inset: 0, opacity: fill }}>
          {layer(`${clip}_person.webm`, true, "brightness(0) saturate(100%) invert(27%) sepia(96%) saturate(5000%) hue-rotate(352deg)")}
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, background: "#000", opacity: dim * 0.8, pointerEvents: "none" }} />
    </div>
  );
};

const Split: React.FC = () => {
  const f = useCurrentFrame();
  const wL = leftW(f);
  const xR = wL + DIV;
  const wR = 1080 - xR;
  const cL = wL / 2;
  const cR = xR + wR / 2;
  const slide = interpolate(f, [SPLIT, SPLIT + 14], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const gray = prog(f, 766, 790) * 0.9;
  const dimL = interpolate(f, [480, 491, 762, 773], [0, 0.45, 0.45, 0], clamp);
  const dimR = interpolate(f, [351, 361, 480, 491], [0, 0.45, 0.45, 0], clamp);
  const heat = interpolate(f, [351, 365, 470, 482], [0, 1, 1, 0], clamp) * (0.85 + 0.15 * Math.sin(f / 5));
  const lose = T_LOSE;
  const fill = interpolate(f, [lose, lose + 2, lose + 20, lose + 30], [0, 1, 1, 0], clamp);
  const zoomOut = interpolate(f, [END_FREEZE, END_FREEZE + 20], [1, 0.93], { ...clamp, easing: Easing.out(Easing.cubic) });
  const twoAt = T_TWO;
  const optAt = T_OPT;
  const t36 = T_36;
  const tDone = T_36_DONE;
  const tWait = T_WAIT;
  const t50 = T_50;
  const tTime = T_TIME;
  const tMoney = T_MONEY;

  const leftBehind = (
    <>
      {f >= twoAt && f < 351 && (
        <At x={wL / 2} y={760} style={{ transform: "translate(-50%,-50%) rotateY(24deg)" }}>
          <Slam text="Two" at={twoAt} size={330} color={YELLOW} />
        </At>
      )}
      {f >= t36 - 2 && f < 478 && <Timer x={wL / 2} y={700} a={t36} b={tDone} />}
      {f >= lose - 1 && f < tTime - 2 && (
        <At x={wL / 2} y={400} style={{ transform: `translate(-50%,-50%) rotateY(18deg) translateX(${glitch(f, lose)}px)`, opacity: 1 - prog(f, tTime - 6, tTime - 2) }}>
          <Slam text="You" at={lose - 1} size={300} color="#fff" />
        </At>
      )}
      {f >= tTime - 2 && (
        <At x={wL / 2} y={760} style={{ transform: "translate(-50%,-50%) rotateY(18deg)" }}>
          <Slam text="Time" at={tTime - 2} size={270} color="#fff" />
        </At>
      )}
    </>
  );
  const rightBehind = (
    <>
      {f >= optAt && f < 351 && (
        <At x={wR / 2} y={900} style={{ transform: "translate(-50%,-50%) rotate(90deg)" }}>
          <Slam text="options" at={optAt} size={250} color="#fff" step={1} />
        </At>
      )}
      {f >= tWait - 2 && f < 632 && (
        <At x={wR / 2} y={900} style={{ transform: "translate(-50%,-50%) rotate(-90deg)", opacity: 1 - prog(f, 626, 632) }}>
          <Slam text={`Waiting${".".repeat(1 + (Math.floor((f - tWait) / 6) % 3))}`} at={tWait - 2} size={230} color={YELLOW} step={1} />
        </At>
      )}
      {f >= t50 - 2 && f < 762 && <Money x={wR / 2} y={760} at={t50} out={756} />}
      {f >= lose + 3 && f < tTime - 2 && (
        <At x={wR / 2} y={400} style={{ transform: `translate(-50%,-50%) rotateY(-18deg) translateX(${-glitch(f, lose + 3)}px)`, opacity: 1 - prog(f, tTime - 6, tTime - 2) }}>
          <Slam text="Lose." at={lose + 3} size={250} color={RED} step={1} />
        </At>
      )}
      {f >= tMoney - 2 && (
        <At x={wR / 2} y={760} style={{ transform: "translate(-50%,-50%) rotateY(-18deg)" }}>
          <Slam text="Money" at={tMoney - 2} size={200} color="#fff" step={1} />
        </At>
      )}
    </>
  );

  const panels = (
    <>
      <Panel x={0} w={wL} segs={WALK} clip="walk" slide={-1920 * slide} dim={dimL} gray={gray} tint={heat} behind={leftBehind} fill={fill} />
      <Panel x={xR} w={wR} segs={CAR} clip="car" slide={1920 * slide} dim={dimR} gray={gray} behind={rightBehind} fill={fill} />
    </>
  );

  return (
    <AbsoluteFill style={{ background: "#0b0b0e", transform: `scale(${zoomOut})` }}>
      {f >= END_FREEZE ? <Freeze frame={END_FREEZE}>{panels}</Freeze> : panels}
      <div style={{ position: "absolute", left: wL, top: 0, width: DIV, height: 1920 * (1 - slide) + 1, background: "#fff", boxShadow: `0 0 24px ${YELLOW}, 0 0 50px ${YELLOW}` }} />

      {/* "In this heat" — kept exactly as approved */}
      {f >= 380 && f < 482 && (
        <>
          <At x={wL - 120} y={470} style={{ opacity: 1 - prog(f, 474, 482) }}>
            <Pop at={380}>
              <Img src={staticFile("icons/sun.svg")} style={{ width: 190, height: 190, transform: `rotate(${f * 2}deg)`, filter: "drop-shadow(0 0 30px #ffb000)" }} />
            </Pop>
          </At>
          <At x={cL} y={640} style={{ opacity: 1 - prog(f, 405, 412) }}>
            <Pop at={T_HEAT - 2} rot={-8}>
              <Headline size={104} color={YELLOW}>In this heat</Headline>
            </Pop>
          </At>
        </>
      )}
      {f >= 490 && f < 594 && <RideCard x={cR} y={1000} at={T_ORDER} none={T_NONE} out={588} w={Math.min(600, wR - 60)} />}

      <Flash at={END_FREEZE} dur={8} />
    </AbsoluteFill>
  );
};

const Timer: React.FC<{ x: number; y: number; a: number; b: number }> = ({ x, y, a, b }) => {
  const f = useCurrentFrame();
  const m = Math.round(36 * prog(f, a, b, Easing.in(Easing.quad)));
  const done = f >= b;
  const shake = done ? Math.sin((f - b) * 2.2) * Math.max(0, 8 - (f - b)) : 0;
  const p = usePop(a - 2);
  return (
    <At x={x} y={y} style={{ transform: `translate(-50%,-50%) translateX(${shake}px) rotateY(-14deg) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 3) }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 250, lineHeight: 0.9, color: done ? RED : YELLOW, textShadow: "0 18px 40px rgba(0,0,0,.4)" }}>
        {String(m).padStart(2, "0")}:00
      </div>
    </At>
  );
};

const RideCard: React.FC<{ x: number; y: number; at: number; none: number; out: number; w: number }> = ({ x, y, at, none, out, w }) => {
  const f = useCurrentFrame();
  const failed = f >= none;
  const pulse = (k: number) => ((f - at + k * 12) % 36) / 36;
  return (
    <At x={x} y={y} style={{ opacity: 1 - prog(f, out, out + 6) }}>
      <Pop at={at}>
        <div style={{ width: w, borderRadius: 36, background: "rgba(12,12,16,0.78)", border: "1px solid rgba(255,255,255,0.18)", backdropFilter: "blur(18px)",
          padding: "34px 30px", boxShadow: "0 20px 60px rgba(0,0,0,0.5)", textAlign: "center", fontFamily: BODY, color: "#fff",
          transform: failed ? `translateX(${Math.sin((f - none) * 2) * Math.max(0, 10 - (f - none))}px)` : undefined }}>
          <div style={{ position: "relative", height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {!failed &&
              [0, 1, 2].map((k) => (
                <div key={k} style={{ position: "absolute", width: 40 + 200 * pulse(k), height: 40 + 200 * pulse(k), borderRadius: "50%", border: `4px solid ${YELLOW}`, opacity: 1 - pulse(k) }} />
              ))}
            {!failed && <div style={{ width: 26, height: 26, borderRadius: 13, background: YELLOW, boxShadow: `0 0 20px ${YELLOW}` }} />}
            {failed && <RedX at={none} size={150} />}
          </div>
          <div style={{ fontWeight: 900, fontSize: failed ? 44 : 38, letterSpacing: 2, color: failed ? RED : "#fff", textTransform: "uppercase" }}>
            {failed ? "No cars nearby" : `Finding a ride${".".repeat(1 + (Math.floor(f / 6) % 3))}`}
          </div>
        </div>
      </Pop>
    </At>
  );
};

const Money: React.FC<{ x: number; y: number; at: number; out: number }> = ({ x, y, at, out }) => {
  const f = useCurrentFrame();
  const v = Math.round(50 * prog(f, at, at + 26, Easing.out(Easing.quad)));
  const done = f >= at + 26;
  const p = usePop(at - 2);
  return (
    <At x={x} y={y} style={{ transform: `translate(-50%,-50%) rotateY(-16deg) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 3) * (1 - prog(f, out, out + 6)), textAlign: "center" }}>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 420, lineHeight: 0.85, color: done ? RED : YELLOW, textShadow: "0 18px 40px rgba(0,0,0,.4)" }}>{v}</div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 120, lineHeight: 1, color: "#fff", letterSpacing: 6 }}>EGP</div>
    </At>
  );
};

/* ───────────────────────── captions (act 2) ───────────────────────── */
/**
 * Every big on-screen word (Anton slams, the counters, the ride card), on the core timeline, with the
 * frames it is visible. Director's rule: the one-word caption never repeats a big word that is on screen.
 * Keep these spans in step with the render code above when you move anything.
 */
const BIG: { text: string; from: number; to: number }[] = [
  { text: "My university is", from: U_KM - 5 - D, to: SPLIT },
  { text: "3 km", from: U_KM - D, to: SPLIT },
  { text: "away", from: U_AWAY - D, to: SPLIT },
  { text: "Two", from: T_TWO, to: 351 },
  { text: "options", from: T_OPT, to: 351 },
  { text: "In this heat", from: T_HEAT - 2, to: 412 },
  { text: "36:00", from: T_36 - 2, to: 478 },
  { text: "Finding a ride", from: T_ORDER, to: T_NONE },
  { text: "No cars nearby", from: T_NONE, to: 594 },
  { text: "Waiting", from: T_WAIT - 2, to: 632 },
  { text: "50 EGP", from: T_50 - 2, to: 762 },
  { text: "You", from: T_LOSE - 1, to: T_TIME - 2 },
  { text: "Lose", from: T_LOSE + 3, to: T_TIME - 2 },
  { text: "Time", from: T_TIME - 2, to: TRAILER_FRAMES },
  { text: "Money", from: T_MONEY - 2, to: TRAILER_FRAMES },
];
const NUM_WORDS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  thirtysix: "36", fifty: "50",
};
const WORD_ALIAS: Record<string, string> = {
  kilometers: "km", kilometres: "km", kilometer: "km", kilometre: "km", waiting: "wait",
};
/** case-insensitive, punctuation-free, number words → digits, km ↔ kilometers */
const normWord = (w: string) => {
  const x = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  return WORD_ALIAS[x] ?? NUM_WORDS[x] ?? x;
};
const bigTokens = BIG.map((b) => ({ ...b, tokens: b.text.split(/[^A-Za-z0-9]+/).filter(Boolean).map(normWord) }));
/** true if a caption word shown on [from, to) would repeat a big word visible at any moment of that span */
const repeatsBigWord = (w: string, from: number, to: number) => {
  const n = normWord(w);
  return bigTokens.some((b) => b.from < to && from < b.to && b.tokens.includes(n));
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const items = WORDS.map(([t, w]) => ({ at: voT(t), w, t }));
  let cur = -1;
  for (let i = 0; i < items.length; i++) if (f >= items[i].at) cur = i;
  if (cur < 0) return null;
  const it = items[cur];
  const next = items[cur + 1];
  const p0 = VO.find(([a, b]) => it.t >= a - 0.01 && it.t < b)!;
  const phraseEnd = s(p0[2] + (p0[1] - p0[0])) + 3;
  if (f > phraseEnd && (!next || f < next.at)) return null;
  const shownUntil = next && next.at <= phraseEnd + 1 ? next.at : phraseEnd + 1;
  if (repeatsBigWord(it.w, it.at, shownUntil)) return null;
  const p = prog(f, it.at, it.at + 4, Easing.out(Easing.back(3)));
  const key = /\d/.test(it.w) || ["heat:", "wait,", "lose.", "money.", "Time,", "cars."].includes(it.w);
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
export const TRAILER_MUSIC_START = 5.49 - D / 30; // "Deep Urban": first kick of the drop at 15.49 s lands on the split
const MUSIC_START = TRAILER_MUSIC_START;
const voSpans = VO.map(([a, b, t]) => [s(t) + D, s(t) + D + s(b - a)] as const); // absolute
setSfxDuck((f) => (voSpans.some(([a, b]) => f >= a - 2 && f <= b + 2) ? 0.3 : 1), "Trailer");
export const trailerMusicVol = (f: number) => {
  return musicVol(f);
};
const musicVol = (f: number) => {
  const inVo = voSpans.some(([a, b]) => f >= a - 8 && f <= b + 6);
  const base = f < SPLIT_A ? (inVo ? 0.15 : 0.7) : inVo ? 0.085 : 0.38;
  const fadeIn = interpolate(f, [0, 10], [0, 1], clamp);
  const fadeOut = interpolate(f, [925 + D, TRAILER_FRAMES - 1], [1, 0], clamp);
  return base * fadeIn * fadeOut;
};

const Sound: React.FC = () => (
  <>
    {!getInputProps().noMusic && <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={s(MUSIC_START)} volume={musicVol} />}
    {VO.map(([a, b, t], i) => (
      <Sequence key={i} from={s(t) + D} durationInFrames={s(b - a) + 2} layout="none">
        <Audio src={staticFile(VO_SRC)} startFrom={s(a)} endAt={s(b)}
          volume={(lf) => (getInputProps().muteVo ? 0 : 1.15) * interpolate(lf, [0, 2, s(b - a) - 2, s(b - a)], [0, 1, 1, 0], clamp)} />
      </Sequence>
    ))}
    {/* Act 1 */}
    <Sfx at={0} src="city_traffic" vol={0.14} dur={SPLIT_A} />
    <Sfx at={0} src="whoosh_cine" vol={0.55} />
    <Sfx at={6} src="glitch_text" vol={0.22} dur={30} />
    <Sfx at={TILT - 2} src="swipe_zoom" vol={0.55} />
    <Sfx at={SIGN} src="shutter" vol={0.65} />
    <Sfx at={RIDE - 3} src="whoosh_fast" vol={0.65} />
    <Sfx at={RIDE} src="wind_swoosh" vol={0.4} />
    <Sfx at={RIDE + 6} src="tech_slide" vol={0.45} />
    <Sfx at={DOORS_CLOSE} src="car_door" vol={0.6} />
    <Sfx at={DOORS_OPEN} src="vacuum" vol={0.6} />
    <Sfx at={U_KM} src="bass_hit" vol={0.55} />
    <Sfx at={U_KM} src="zoom_impact" vol={0.2} />
    <Sfx at={SPLIT_A - 32} src="riser" vol={0.5} />
    {/* Act 2 */}
    <Sfx at={SPLIT - 2 + D} src="trailer_whoosh_impact" vol={0.5} dur={90} />
    <Sfx at={T_TWO + D} src="hard_pop" vol={0.25} />
    <Sfx at={T_OPT + D} src="sweep" vol={0.3} />
    <Sfx at={351 + D} src="whoosh_fast" vol={0.5} />
    <Sfx at={T_HEAT + D} src="heartbeat" vol={0.35} />
    <Sfx at={T_36 + D} src="tick_fast" vol={0.28} dur={T_36_DONE - T_36} />
    <Sfx at={T_36_DONE + D} src="bass_hit" vol={0.4} />
    <Sfx at={480 + D} src="whoosh_fast" vol={0.5} />
    <Sfx at={T_ORDER + D} src="phone_typing" vol={0.2} dur={45} />
    <Sfx at={T_NONE + D} src="glitch_break" vol={0.4} />
    <Sfx at={T_WAIT - 2 + D} src="ticktock" vol={0.25} dur={38} />
    {[0, 5, 10, 15, 20].map((k) => (
      <Sfx key={k} at={T_50 + k + D} src="atm_key" vol={0.2} dur={8} />
    ))}
    <Sfx at={T_50 + 26 + D} src="coins" vol={0.65} />
    <Sfx at={762 + D} src="whoosh_cine" vol={0.45} />
    <Sfx at={T_LOSE + D} src="deep_impact" vol={0.55} />
    <Sfx at={T_LOSE + D} src="zoom_impact" vol={0.7} />
    <Sfx at={T_TIME - 2 + D} src="bass_hit" vol={0.2} />
    <Sfx at={T_MONEY - 2 + D} src="bass_hit" vol={0.2} />
    <Sfx at={T_MONEY + 4 + D} src="coins" vol={0.25} />
    <Sfx at={END_FREEZE + D} src="shutter" vol={0.65} />
    <Sfx at={END_FREEZE + D} src="deep_impact" vol={0.55} />
  </>
);

/* ───────────────────────── composition ───────────────────────── */
export const Trailer: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const fadeOut = interpolate(f, [930 + D, TRAILER_FRAMES - 1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={SPLIT_A}>
        <Act1 />
      </Sequence>
      {f >= SPLIT_A - 1 && (
        <Sequence from={D}>
          <Split />
        </Sequence>
      )}
      <Sequence from={D}>
        <Captions />
      </Sequence>
      <Finish />
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      <Sound />
    </AbsoluteFill>
  );
};
