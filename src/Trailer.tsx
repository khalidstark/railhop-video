import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Freeze,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  BODY,
  Chip,
  Finish,
  Headline,
  Icon,
  INK,
  Neon,
  RED,
  RedX,
  Sfx,
  YELLOW,
  clamp,
  prog,
  s,
  useFonts,
  usePop,
} from "./kit";

/* ───────────────────────── timing (frames @30fps) ───────────────────────── */
// Act 1 — Lotus station in, Central Business District out
const ESC = 0; // escalator up
const TILT = 73; // tilt up to the Al-Lotus sign
const SIGN = 131; // sign settles
const RIDE = 145; // monorail ride (train passing + route bar)
const CBD = 193; // exit at Central Business District
const KM = 236; // "3 KM" behind him
// Act 2 — split screen over the "Two options" voiceover
const SPLIT = 300;
const END_FREEZE = 900;
export const TRAILER_FRAMES = 960;

// Voiceover phrases: [file start, file end, trailer start (s)]
const VO: [number, number, number, string][] = [
  [0.0, 1.24, 10.15, "A"], // Two options,
  [1.24, 3.08, 11.7, "B"], // walk, in this heat:
  [3.08, 4.72, 13.7, "C"], // thirty-six minutes.
  [4.72, 8.05, 16.0, "D"], // Or order a car, in a district with almost no cars.
  [8.05, 9.18, 19.8, "E"], // You wait,
  [9.18, 12.75, 21.3, "F"], // and then you pay about fifty pounds for three kilometres.
  [12.75, 14.88, 25.6, "G"], // Either way, you lose.
  [14.88, 15.64, 28.0, "H"], // Time,
  [15.64, 16.86, 28.9, "I"], // or money.
];

// Word timings of the voice file (whisper), mapped onto the trailer timeline for captions.
const WORDS: [number, string][] = [
  [0.0, "Two"], [0.52, "options,"], [1.3, "walk,"], [2.25, "in"], [2.3, "this"], [2.46, "heat:"],
  [3.24, "36"], [3.62, "minutes."], [4.86, "or"], [5.12, "order"], [5.38, "a"], [5.52, "car,"],
  [5.8, "in"], [6.0, "a"], [6.04, "district"], [6.32, "with"], [6.54, "almost"], [6.98, "no"],
  [7.44, "cars."], [8.1, "You"], [8.5, "wait,"], [9.34, "and"], [9.44, "then"], [9.58, "you"],
  [9.72, "pay"], [9.98, "about"], [10.28, "50"], [10.8, "pounds"], [11.3, "for"], [11.72, "3"],
  [11.96, "kilometres."], [13.22, "Either"], [13.36, "way,"], [14.12, "you"], [14.18, "lose."],
  [14.97, "Time,"], [15.79, "or"], [15.96, "money."],
];
const voT = (fileT: number) => {
  const p = VO.find(([a, b]) => fileT >= a - 0.01 && fileT < b) ?? VO[VO.length - 1];
  return s(p[2] + (fileT - p[0]));
};
const voF = (key: string) => s(VO.find((v) => v[3] === key)![2]);

/* ───────────────────────── helpers ───────────────────────── */
const Clip: React.FC<{
  src: string;
  start: number;
  rate?: number;
  zoom?: (f: number) => number;
  filter?: string;
  transparent?: boolean;
}> = ({ src, start, rate = 1, zoom, filter, transparent }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom ? zoom(f) : 1})`, filter }}>
      <OffthreadVideo
        src={staticFile(`media/${src}`)}
        startFrom={s(start)}
        playbackRate={rate}
        muted
        transparent={transparent}
        style={{ width: 1080, height: 1920, objectFit: "cover" }}
      />
    </AbsoluteFill>
  );
};

/** Absolute-positioned overlay centred on (x, y). */
const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

const Pop: React.FC<{ at: number; children: React.ReactNode; from?: number; rot?: number; out?: number }> = ({ at, children, from = 0.3, rot = 0, out }) => {
  const f = useCurrentFrame();
  const p = usePop(at);
  if (f < at) return null;
  const o = out !== undefined ? 1 - prog(f, out, out + 6) : 1;
  return (
    <div style={{ transform: `scale(${from + (1 - from) * p}) rotate(${rot * (1 - p)}deg)`, opacity: Math.min(1, p * 3) * o }}>{children}</div>
  );
};

const Flash: React.FC<{ at: number; dur?: number; color?: string }> = ({ at, dur = 6, color = "#fff" }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 1, at + dur], [0, 0.85, 0], clamp);
  return <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} />;
};

/* ───────────────────────── Act 1 ───────────────────────── */
const RouteBar: React.FC<{ a: number; b: number; done: number }> = ({ a, b, done }) => {
  const f = useCurrentFrame();
  const p = prog(f, a, b, Easing.inOut(Easing.cubic));
  const inP = usePop(a - 4);
  const W = 760;
  return (
    <div style={{ transform: `scale(${0.6 + 0.4 * inP})`, opacity: Math.min(1, inP * 2) }}>
      <div style={{ position: "relative", width: W, height: 150 }}>
        <div style={{ position: "absolute", left: 30, right: 30, top: 54, height: 12, borderRadius: 6, background: "rgba(255,255,255,0.35)" }} />
        <div style={{ position: "absolute", left: 30, width: (W - 60) * p, top: 54, height: 12, borderRadius: 6, background: YELLOW, boxShadow: `0 0 18px ${YELLOW}` }} />
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: i ? W - 54 : 6, top: 36, width: 48, height: 48, borderRadius: 24,
            background: i === 0 || p >= 1 ? YELLOW : "#fff", border: `6px solid ${INK}` }} />
        ))}
        <div style={{ position: "absolute", left: 30 + (W - 60) * p - 42, top: -34, transform: `translateY(${Math.sin(f / 3) * 3}px)` }}>
          <Icon name="train" size={84} />
        </div>
        <div style={{ position: "absolute", left: 0, top: 96, fontFamily: BODY, fontWeight: 900, fontSize: 30, color: "#fff", textShadow: "0 3px 8px #000" }}>AL-LOTUS</div>
        <div style={{ position: "absolute", right: 0, top: 96, fontFamily: BODY, fontWeight: 900, fontSize: 30, color: "#fff", textShadow: "0 3px 8px #000" }}>
          CENTRAL BUSINESS DISTRICT
        </div>
      </div>
      {f >= done && (
        <div style={{ textAlign: "center", marginTop: 26 }}>
          <Pop at={done}>
            <Chip bg={YELLOW}>✓ Arrived</Chip>
          </Pop>
        </div>
      )}
    </div>
  );
};

const Act1: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* escalator up — sped up */}
      <Sequence from={ESC} durationInFrames={TILT - ESC}>
        <Clip src="lotus.mp4" start={0.5} rate={1.6} zoom={(lf) => 1.06 + lf * 0.0012} />
      </Sequence>
      {/* tilt up to the sign, punch-in when it lands */}
      <Sequence from={TILT} durationInFrames={RIDE - TILT}>
        <Clip
          src="lotus.mp4"
          start={4.4}
          rate={1.5}
          zoom={(lf) => 1.02 + 0.12 * prog(lf + TILT, SIGN, SIGN + 6, Easing.out(Easing.back(2)))}
        />
      </Sequence>
      {/* the ride */}
      <Sequence from={RIDE} durationInFrames={CBD - RIDE}>
        <Clip src="train.mp4" start={1.5} rate={2.2} zoom={(lf) => 1.12 - lf * 0.0015} filter="brightness(0.8) saturate(1.1)" />
      </Sequence>
      {/* out at Central Business District: video, big words BEHIND him, cut-out on top */}
      <Sequence from={CBD} durationInFrames={SPLIT - CBD}>
        <Clip src="cbd.mp4" start={0.6} rate={1.65} zoom={(lf) => 1.0 + lf * 0.0006} />
      </Sequence>
      {f >= KM && f < SPLIT && (
        <AbsoluteFill>
          <At x={540} y={650}>
            <Pop at={KM - 4}>
              <Headline size={74}>My university is</Headline>
            </Pop>
          </At>
          <At x={540} y={960}>
            <Pop at={KM} from={1.8}>
              <Headline size={470} color={YELLOW} stroke={14}>3 KM</Headline>
            </Pop>
          </At>
        </AbsoluteFill>
      )}
      <Sequence from={CBD} durationInFrames={SPLIT - CBD}>
        <AbsoluteFill style={{ transform: `scale(${1.0 + (f - CBD) * 0.0006})` }}>
          <OffthreadVideo src={staticFile("media/cbd_person.webm")} startFrom={s(0.6)} playbackRate={1.65} muted transparent
            style={{ width: 1080, height: 1920 }} />
        </AbsoluteFill>
      </Sequence>

      {f >= KM + 6 && f < SPLIT && (
        <At x={540} y={1250}>
          <Pop at={KM + 6}>
            <Headline size={130} color="#fff">away.</Headline>
          </Pop>
        </At>
      )}
      {/* overlays */}
      {f < RIDE && (
        <>
          <At x={540} y={250} style={{ opacity: 1 - prog(f, SIGN - 22, SIGN - 12) }}>
            <Pop at={6}>
              <Neon size={96}>East Nile Monorail</Neon>
            </Pop>
          </At>
          {f >= SIGN && (
            <At x={540} y={1460}>
              <Pop at={SIGN + 2}>
                <Chip size={44} bg={YELLOW}>
                  <Icon name="pin" size={48} /> Start · Al-Lotus
                </Chip>
              </Pop>
            </At>
          )}
        </>
      )}
      {f >= RIDE - 4 && f < CBD + 40 && (
        <At x={540} y={f < CBD ? 960 : 1500}>
          <RouteBar a={RIDE} b={CBD - 6} done={CBD + 2} />
        </At>
      )}
      {f >= CBD && f < KM && (
        <At x={540} y={330}>
          <div style={{ display: "flex", gap: 22 }}>
            {["The", "doors", "open."].map((w, i) => (
              <Pop key={w} at={CBD + 3 + i * 5}>
                <Headline size={130}>{w}</Headline>
              </Pop>
            ))}
          </div>
        </At>
      )}
      <Flash at={SIGN} dur={5} />
      <Flash at={SPLIT - 1} dur={7} />
    </AbsoluteFill>
  );
};

/* ───────────────────────── Act 2: split screen ───────────────────────── */
type Seg = { from: number; to: number; start: number; rate: number; cx: number; src?: string };

// walk.mp4 = the user's walk edit; car.mp4 = the user's car edit (seconds in those files)
const WALK: Seg[] = [
  { from: SPLIT, to: 351, start: 0.0, rate: 1.0, cx: 0.4 }, // checks watch, sets off
  { from: 351, to: 411, start: 6.0, rate: 1.0, cx: 0.55 }, // heat, sun flare
  { from: 411, to: 480, start: 9.0, rate: 1.0, cx: 0.5 }, // across the empty lot, tired
  { from: 480, to: 636, start: 3.0, rate: 0.5, cx: 0.42 }, // long walk under the monorail
  { from: 636, to: 768, start: 6.0, rate: 0.6, cx: 0.55 },
  { from: 768, to: 845, start: 11.0, rate: 0.9, cx: 0.5 }, // collapses
  { from: 845, to: 960, start: 13.4, rate: 0.8, cx: 0.5 }, // sits, exhausted
];
const CAR: Seg[] = [
  { from: SPLIT, to: 480, start: 1.0, rate: 0.6, cx: 0.33 }, // on the phone
  { from: 480, to: 594, start: 0.0, rate: 0.8, cx: 0.33 }, // ordering
  { from: 594, to: 639, start: 3.0, rate: 1.2, cx: 0.33 }, // waiting
  { from: 639, to: 768, start: 4.8, rate: 1.7, cx: 0.5 }, // car finally arrives
  { from: 768, to: 860, start: 14.5, rate: 1.33, cx: 0.5 }, // drives off
  { from: 860, to: 960, start: 18.4, rate: 0.4, cx: 0.5 },
];

const leftW = (f: number) =>
  interpolate(f, [SPLIT, 351, 361, 480, 491, 768, 779], [540, 540, 700, 700, 370, 370, 535], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
const DIV = 10;

const Panel: React.FC<{ x: number; w: number; segs: Seg[]; slide: number; dim: number; gray: number; tint?: number }> = ({
  x,
  w,
  segs,
  slide,
  dim,
  gray,
  tint = 0,
}) => (
  <div style={{ position: "absolute", left: x, top: 0, width: w, height: 1920, overflow: "hidden", transform: `translateY(${slide}px)` }}>
    {segs.map((g, i) => {
      const tx = Math.min(0, Math.max(w - 1080, w / 2 - g.cx * 1080));
      return (
        <Sequence key={i} from={g.from} durationInFrames={g.to - g.from} layout="none">
          <div style={{ position: "absolute", left: tx, top: 0, width: 1080, height: 1920, filter: `grayscale(${gray}) contrast(${1 + gray * 0.15})` }}>
            <OffthreadVideo src={staticFile(`media/${g.src ?? ""}`)} startFrom={s(g.start)} playbackRate={g.rate} muted
              style={{ width: 1080, height: 1920 }} />
          </div>
        </Sequence>
      );
    })}
    {tint > 0 && (
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(255,120,0,0.55), rgba(255,60,0,0.25))",
        mixBlendMode: "soft-light", opacity: tint }} />
    )}
    <div style={{ position: "absolute", inset: 0, background: "#000", opacity: dim }} />
  </div>
);

const Split: React.FC = () => {
  const f = useCurrentFrame();
  const wL = leftW(f);
  const xR = wL + DIV;
  const wR = 1080 - xR;
  const cL = wL / 2;
  const cR = xR + wR / 2;
  const slide = interpolate(f, [SPLIT, SPLIT + 14], [1, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const gray = prog(f, 772, 800) * 0.9;
  const dimL = interpolate(f, [480, 491, 768, 779], [0, 0.5, 0.5, 0], clamp);
  const dimR = interpolate(f, [351, 361, 480, 491], [0, 0.5, 0.5, 0], clamp);
  const heat = interpolate(f, [351, 365, 470, 482], [0, 1, 1, 0], clamp) * (0.85 + 0.15 * Math.sin(f / 5));
  const zoomOut = interpolate(f, [END_FREEZE, END_FREEZE + 20], [1, 0.93], { ...clamp, easing: Easing.out(Easing.cubic) });

  const panels = (
    <>
      <Panel x={0} w={wL} segs={WALK.map((g) => ({ ...g, src: "walk.mp4" }))} slide={-1920 * slide} dim={dimL} gray={gray} tint={heat} />
      <Panel x={xR} w={wR} segs={CAR.map((g) => ({ ...g, src: "car.mp4" }))} slide={1920 * slide} dim={dimR} gray={gray} />
    </>
  );

  // label positions; labels shrink with their panel
  const labelOut = 1 - prog(f, 803, 809);
  const kL = Math.min(1, (wL - 40) / 470);
  const kR = Math.min(1, (wR - 40) / 470);
  return (
    <AbsoluteFill style={{ background: "#111", transform: `scale(${zoomOut})` }}>
      {f >= END_FREEZE ? <Freeze frame={END_FREEZE}>{panels}</Freeze> : panels}
      {/* glowing divider */}
      <div style={{ position: "absolute", left: wL, top: 0, width: DIV, height: 1920 * (1 - slide) + 1, background: "#fff",
        boxShadow: `0 0 24px ${YELLOW}, 0 0 50px ${YELLOW}` }} />

      {/* OPTION labels */}
      {labelOut > 0 && (
        <>
          <At x={cL} y={150} style={{ opacity: labelOut }}>
            <Pop at={SPLIT + 10}>
              <Chip size={26} bg={YELLOW}>Option 1</Chip>
            </Pop>
          </At>
          <At x={cR} y={150} style={{ opacity: labelOut }}>
            <Pop at={SPLIT + 16}>
              <Chip size={26}>Option 2</Chip>
            </Pop>
          </At>
          <At x={cL} y={262} style={{ opacity: labelOut, transform: `translate(-50%,-50%) scale(${kL})` }}>
            <Pop at={SPLIT + 12}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Icon name="walk" size={92} />
                <Headline size={118}>Walk</Headline>
              </div>
            </Pop>
          </At>
          <At x={cR} y={262} style={{ opacity: labelOut, transform: `translate(-50%,-50%) scale(${kR})` }}>
            <Pop at={SPLIT + 18}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Icon name="car" size={92} />
                <Headline size={118}>Car</Headline>
              </div>
            </Pop>
          </At>
        </>
      )}

      {/* B: in this heat */}
      {f >= 380 && f < 482 && (
        <>
          <At x={wL - 120} y={470} style={{ opacity: 1 - prog(f, 474, 482) }}>
            <Pop at={380}>
              <Icon name="sun" size={190} style={{ transform: `rotate(${f * 2}deg)`, filter: "drop-shadow(0 0 30px #ffb000)" }} />
            </Pop>
          </At>
          <At x={cL} y={640} style={{ opacity: 1 - prog(f, 405, 412) }}>
            <Pop at={386} rot={-8}>
              <Headline size={104} color={YELLOW}>In this heat</Headline>
            </Pop>
          </At>
        </>
      )}

      {/* C: 36 minutes */}
      {f >= 414 && f < 482 && <Timer x={cL} y={860} a={416} b={452} out={474} />}

      {/* D: ordering a car / no cars */}
      {f >= 490 && f < 600 && <RideCard x={cR} y={880} at={492} none={voT(6.98)} out={592} w={Math.min(600, wR - 50)} />}

      {/* E: you wait */}
      {f >= 596 && f < 642 && (
        <At x={cR} y={880} style={{ opacity: 1 - prog(f, 636, 642) }}>
          <Pop at={597}>
            <div style={{ textAlign: "center" }}>
              <Icon name="hourglass" size={150} style={{ transform: `rotate(${Math.floor((f - 597) / 15) * 180 + prog((f - 597) % 15, 10, 15) * 180}deg)` }} />
              <Headline size={110}>Waiting{".".repeat(1 + (Math.floor((f - 597) / 6) % 3))}</Headline>
            </div>
          </Pop>
        </At>
      )}

      {/* F: pay 50 for 3 km */}
      {f >= voT(10.28) - 2 && f < 770 && <Money x={cR} y={860} at={voT(10.28)} km={voT(11.72)} out={762} />}

      {/* G: either way, you lose */}
      {f >= voT(14.18) && f < 846 && (
        <At x={540} y={900} style={{ opacity: 1 - prog(f, 838, 846) }}>
          <Pop at={voT(14.18)} from={2.4} rot={-14}>
            <div style={{ transform: "rotate(-8deg)", border: `12px solid ${RED}`, borderRadius: 26, padding: "8px 40px", background: "rgba(0,0,0,0.25)" }}>
              <Headline size={200} color={RED} stroke={8}>You lose.</Headline>
            </div>
          </Pop>
        </At>
      )}

      {/* H / I: TIME ✕  MONEY ✕ */}
      {f >= voT(14.97) - 2 && (
        <At x={cL} y={860}>
          <Pop at={voT(14.97) - 2} from={1.6}>
            <div style={{ position: "relative", textAlign: "center" }}>
              <Icon name="stopwatch" size={130} />
              <Headline size={150}>Time</Headline>
              <RedX at={voT(14.97) + 6} size={300} style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
            </div>
          </Pop>
        </At>
      )}
      {f >= voT(15.96) - 2 && (
        <At x={cR} y={860}>
          <Pop at={voT(15.96) - 2} from={1.6}>
            <div style={{ position: "relative", textAlign: "center" }}>
              <Icon name="money" size={130} />
              <Headline size={150}>Money</Headline>
              <RedX at={voT(15.96) + 6} size={300} style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)" }} />
            </div>
          </Pop>
        </At>
      )}
      <Flash at={END_FREEZE} dur={8} />
    </AbsoluteFill>
  );
};

const Timer: React.FC<{ x: number; y: number; a: number; b: number; out: number }> = ({ x, y, a, b, out }) => {
  const f = useCurrentFrame();
  const m = Math.round(36 * prog(f, a, b, Easing.in(Easing.quad)));
  const done = f >= b;
  const shake = done ? Math.sin((f - b) * 2.2) * Math.max(0, 8 - (f - b)) : 0;
  return (
    <At x={x} y={y} style={{ opacity: 1 - prog(f, out, out + 6) }}>
      <Pop at={a - 2}>
        <div style={{ textAlign: "center", transform: `translateX(${shake}px)` }}>
          <Icon name="stopwatch" size={120} />
          <Headline size={done ? 210 : 190} color={done ? RED : YELLOW} stroke={12}>
            {String(m).padStart(2, "0")}:00
          </Headline>
          {done && (
            <Pop at={b}>
              <Chip bg={RED} color="#fff" size={40}>36 min on foot</Chip>
            </Pop>
          )}
        </div>
      </Pop>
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
        <div style={{ width: w, borderRadius: 40, background: "rgba(255,255,255,0.96)", padding: "34px 30px", boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
          textAlign: "center", fontFamily: BODY, color: INK, transform: failed ? `translateX(${Math.sin((f - none) * 2) * Math.max(0, 10 - (f - none))}px)` : undefined }}>
          <div style={{ position: "relative", height: 210, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {!failed &&
              [0, 1, 2].map((k) => (
                <div key={k} style={{ position: "absolute", width: 70 + 220 * pulse(k), height: 70 + 220 * pulse(k), borderRadius: "50%",
                  border: `5px solid ${YELLOW}`, opacity: 1 - pulse(k) }} />
              ))}
            <Icon name={failed ? "cross" : "car"} size={110} />
          </div>
          <div style={{ fontWeight: 900, fontSize: failed ? 46 : 40, color: failed ? RED : INK, textTransform: "uppercase" }}>
            {failed ? "No cars nearby" : `Finding a ride${".".repeat(1 + (Math.floor(f / 6) % 3))}`}
          </div>
          <div style={{ fontWeight: 600, fontSize: 26, opacity: 0.6, marginTop: 8 }}>{failed ? "Try again later" : "Searching drivers near you"}</div>
        </div>
      </Pop>
    </At>
  );
};

const Money: React.FC<{ x: number; y: number; at: number; km: number; out: number }> = ({ x, y, at, km, out }) => {
  const f = useCurrentFrame();
  const v = Math.round(50 * prog(f, at, at + 26, Easing.out(Easing.quad)));
  const done = f >= at + 26;
  return (
    <At x={x} y={y} style={{ opacity: 1 - prog(f, out, out + 6) }}>
      <Pop at={at}>
        <div style={{ textAlign: "center" }}>
          <Icon name="money" size={120} style={{ transform: `translateY(${Math.sin(f / 4) * 6}px)` }} />
          <Headline size={done ? 230 : 210} color={done ? RED : YELLOW} stroke={12}>{v}</Headline>
          <Headline size={92}>EGP</Headline>
          {f >= km && (
            <div style={{ marginTop: 20 }}>
              <Pop at={km}>
                <Chip size={38} bg="#fff">for just 3 km</Chip>
              </Pop>
            </div>
          )}
        </div>
      </Pop>
    </At>
  );
};

/* ───────────────────────── captions ───────────────────────── */
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const items = WORDS.map(([t, w]) => ({ at: voT(t), w }));
  let cur = -1;
  for (let i = 0; i < items.length; i++) if (f >= items[i].at) cur = i;
  if (cur < 0) return null;
  const it = items[cur];
  const next = items[cur + 1];
  const phraseEnd = (() => {
    const p = VO.find(([a, b]) => WORDS[cur][0] >= a - 0.01 && WORDS[cur][0] < b)!;
    return s(p[2] + (p[1] - p[0])) + 4;
  })();
  if (f > phraseEnd && (!next || f < next.at)) return null;
  const p = prog(f, it.at, it.at + 4, Easing.out(Easing.back(3)));
  const key = /\d/.test(it.w) || ["heat:", "wait,", "lose.", "money.", "Time,", "cars."].includes(it.w);
  return (
    <At x={540} y={1610}>
      <div style={{ transform: `scale(${0.7 + 0.3 * p})` }}>
        <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 86, color: key ? YELLOW : "#fff", WebkitTextStroke: `9px ${INK}`,
          paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap" }}>
          {it.w.replace(/[,.:]$/, "")}
        </div>
      </div>
    </At>
  );
};

/* ───────────────────────── sound ───────────────────────── */
const vo = VO.map(([a, b, t]) => [s(t), s(t) + s(b - a)] as const);
const musicVol = (f: number) => {
  const inVo = vo.some(([a, b]) => f >= a - 5 && f <= b + 3);
  const base = f < SPLIT ? 0.55 : inVo ? 0.17 : 0.42;
  const fadeIn = interpolate(f, [0, 12], [0, 1], clamp);
  const fadeOut = interpolate(f, [925, TRAILER_FRAMES - 1], [1, 0], clamp);
  return base * fadeIn * fadeOut;
};

const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("music/atoms_in_peace.mp3")} volume={musicVol} />
    {VO.map(([a, b, t], i) => (
      <Sequence key={i} from={s(t)} durationInFrames={s(b - a) + 2} layout="none">
        <Audio src={staticFile("media/vo_two_options.wav")} startFrom={s(a)} endAt={s(b)} volume={1} />
      </Sequence>
    ))}
    {/* Act 1 */}
    <Sfx at={0} src="city_traffic" vol={0.16} dur={SPLIT} />
    <Sfx at={0} src="whoosh_cine" vol={0.6} />
    <Sfx at={6} src="glitch_text" vol={0.25} dur={30} />
    <Sfx at={TILT - 2} src="swipe_zoom" vol={0.6} />
    <Sfx at={SIGN} src="shutter" vol={0.7} />
    <Sfx at={SIGN + 2} src="hard_pop" vol={0.5} />
    <Sfx at={RIDE - 3} src="whoosh_fast" vol={0.7} />
    <Sfx at={RIDE} src="wind_swoosh" vol={0.45} />
    <Sfx at={RIDE + 8} src="tech_slide" vol={0.5} />
    <Sfx at={CBD} src="vacuum" vol={0.6} />
    <Sfx at={CBD + 2} src="confirm" vol={0.5} />
    <Sfx at={KM} src="bass_hit" vol={0.9} />
    <Sfx at={KM} src="zoom_impact" vol={0.5} />
    <Sfx at={SPLIT - 32} src="riser" vol={0.55} />
    {/* Act 2 */}
    <Sfx at={SPLIT - 2} src="trailer_whoosh_impact" vol={0.55} dur={90} />
    <Sfx at={SPLIT + 10} src="bubble_pop" vol={0.5} />
    <Sfx at={SPLIT + 16} src="bubble_pop" vol={0.5} />
    <Sfx at={351} src="whoosh_fast" vol={0.55} />
    <Sfx at={380} src="heartbeat" vol={0.6} />
    <Sfx at={416} src="tick_fast" vol={0.55} dur={36} />
    <Sfx at={452} src="bass_hit" vol={0.9} />
    <Sfx at={480} src="whoosh_fast" vol={0.55} />
    <Sfx at={492} src="phone_typing" vol={0.45} dur={50} />
    <Sfx at={520} src="msg_pop" vol={0.45} />
    <Sfx at={voT(6.98)} src="glitch_break" vol={0.6} />
    <Sfx at={597} src="ticktock" vol={0.5} dur={44} />
    {[0, 5, 10, 15, 20].map((k) => (
      <Sfx key={k} at={voT(10.28) + k} src="atm_key" vol={0.35} dur={8} />
    ))}
    <Sfx at={voT(10.28) + 26} src="coins" vol={0.7} />
    <Sfx at={voT(11.72)} src="tech_slide" vol={0.45} />
    <Sfx at={768} src="whoosh_cine" vol={0.5} />
    <Sfx at={voT(14.18)} src="buzzer" vol={0.45} dur={40} />
    <Sfx at={voT(14.18)} src="zoom_impact" vol={0.7} />
    <Sfx at={voT(14.97) - 2} src="bass_hit" vol={0.8} />
    <Sfx at={voT(14.97) + 6} src="tick_single" vol={0.6} />
    <Sfx at={voT(15.96) - 2} src="bass_hit" vol={0.8} />
    <Sfx at={voT(15.96) + 4} src="money_drop" vol={0.7} />
    <Sfx at={END_FREEZE} src="shutter" vol={0.7} />
    <Sfx at={END_FREEZE} src="deep_impact" vol={0.6} />
  </>
);

/* ───────────────────────── composition ───────────────────────── */
export const Trailer: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const fadeOut = interpolate(f, [930, TRAILER_FRAMES - 1], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={SPLIT}>
        <Act1 />
      </Sequence>
      {f >= SPLIT - 1 && <Split />}
      <Captions />
      <Finish />
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      <Sound />
    </AbsoluteFill>
  );
};
