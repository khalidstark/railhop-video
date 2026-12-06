import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, Finish, INK, Sfx, YELLOW, clamp, prog, setSfxDuck, useFonts } from "../../kit";
import { At, Broll, Flash, Holo, OnCam, Slam, SmallLabel } from "./parts";
import { Key, Wall10, WallState } from "./Wall10";
import { Big, bigHides } from "../bvo/dedupe";

/* ───────── timing ─────────
   Two consecutive cuts by the same presenter, audio kept whole and back to back:
   10_ONCAM_business-key-move (18.63 s) at frame 0, 11_ONCAM_why-this-can-work (10.80 s) at frame 559. */
const C2 = 559;
export const B10_FRAMES = C2 + 324;
const t1 = (sec: number) => Math.round(sec * 30);
const t2 = (sec: number) => C2 + Math.round(sec * 30);

// word starts (mlx-whisper large-v3-turbo on the source mp4s), seconds inside each clip
const W1: [number, string][] = [
  [0, "Now"], [0.26, "the"], [0.5, "business."], [1.28, "Our"], [1.36, "key"], [1.54, "move"], [1.92, "is"], [2.2, "that"], [2.34, "people"], [2.58, "who"],
  [2.78, "own"], [3.04, "bikes"], [3.36, "can"], [3.6, "add"], [3.8, "them"], [4.0, "and"], [4.52, "earn"], [4.88, "25%"], [6.06, "of"], [6.38, "the"],
  [6.54, "revenue."], [7.04, "That"], [7.16, "keeps"], [7.48, "us"], [7.8, "light"], [8.1, "and"], [8.46, "profitable"], [8.9, "and"], [9.56, "gets"],
  [9.92, "people"], [10.28, "more"], [10.54, "engaged."], [11.24, "Because"], [11.62, "they"], [11.82, "have"], [12.0, "a"], [12.1, "stake"], [12.3, "in"],
  [12.52, "the"], [12.64, "system."], [13.24, "Owners"], [13.64, "earn,"], [13.98, "more"], [14.4, "people"], [14.74, "ride"], [15.16, "instead"],
  [15.72, "of"], [15.96, "drive."], [16.66, "And"], [16.76, "that's"], [17.16, "better"], [17.46, "for"], [17.7, "the"], [17.84, "environment"], [18.28, "too."],
];
const W1_END = 18.54;
const W2: [number, string][] = [
  [0, "Here"], [0.26, "is"], [0.42, "why"], [0.68, "this"], [1.14, "can"], [1.34, "work."], [1.86, "We"], [2.12, "launched"], [2.5, "at"], [2.8, "seven"],
  [3.2, "monorail"], [3.7, "stations,"], [4.44, "with"], [4.7, "123"], [6.04, "bikes"], [6.82, "with"], [7.26, "their"], [7.38, "parking"], [7.66, "spots."],
  [8.42, "It"], [8.66, "will"], [8.8, "cost"], [9.12, "us"], [9.42, "about"], [9.8, "1"], [10.12, "million"], [10.34, "pounds."],
];
const W2_END = 10.62;
const WORDS = [
  ...W1.map(([t, w], i) => ({ at: t1(t), end: t1(i + 1 < W1.length ? W1[i + 1][0] : W1_END), w })),
  ...W2.map(([t, w], i) => ({ at: t2(t), end: t2(i + 1 < W2.length ? W2[i + 1][0] : W2_END), w })),
];
const KEY = new Set(["business.", "25%", "light", "profitable", "engaged.", "stake", "Owners", "ride", "environment", "work.", "seven", "123", "bikes", "1", "million"]);

/* voice spans (SFX ducking + music preview) */
const SPANS: [number, number][] = [];
for (const wd of WORDS) {
  const last = SPANS[SPANS.length - 1];
  if (last && wd.at - last[1] <= 6) last[1] = Math.max(last[1], Math.min(wd.end, wd.at + 18));
  else SPANS.push([wd.at, Math.min(wd.end, wd.at + 18)]);
}
const inVoice = (f: number, pre = 2, post = 2) => SPANS.some(([a, b]) => f >= a - pre && f <= b + post);
setSfxDuck((f) => (inVoice(f) ? 0.3 : 1), "BlockB10");

/* ───────── windows ───────── */
const A_END = 38; // "Now the business." on him
const B_END = 136; // wall: owners illustration
const C_END = 211; // on him: 25% + owner app hologram
const D_END = 330; // wall: business case strips
const E_END = 397; // on him: stake
const F_END = 490; // B-roll: riders
// G: 490 → C2, AI illustration of the station bike point
const H_END = C2 + 52; // on him: why
const I_END = C2 + 138; // GIS map: the 7 pilot stations
const J_END = C2 + 249; // on him: 123 + point hologram
const K_END = C2 + 292; // wall: model printout
// L: → end on him: 1 million

/* big headline words on screen [from, to) — the caption never repeats them at the same time */
const BIGS: Big[] = [
  [t1(0.42), A_END, "Business"],
  [t1(4.84), C_END, "25%"],
  [t1(12.06), E_END, "Stake"],
  [t2(0.38), H_END, "Why"],
  [t2(4.66), J_END, "123"],
  [t2(9.76), B10_FRAMES, "1 Million"],
];
const hidden = bigHides(BIGS);

/* ───────── captions ───────── */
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

/* ───────── wall ───────── */
const KEYS: Key[] = [
  [A_END, 0, 30, 0.8], [B_END, 130, 70, 1.16],
  [C_END, 60, 700, 1.9], [222, 80, 704, 2.0], [236, 330, 893, 2.0], [254, 230, 1100, 2.0], [286, 400, 667, 1.9], [D_END, 420, 672, 2.05],
  [K_END - 43, 0, 1770, 1.0], [K_END, 40, 1810, 1.14],
];
const WallScene: React.FC = () => {
  const f = useCurrentFrame();
  const st: WallState = {
    terms25: prog(f, 212, 224), light: prog(f, 234, 243), capex: prog(f, 254, 270), reward: prog(f, 288, 302),
    json: { st: prog(f, K_END - 41, K_END - 35), bk: prog(f, K_END - 34, K_END - 28), cx: prog(f, K_END - 26, K_END - 14) },
  };
  return <Wall10 keys={KEYS} st={st} />;
};

/* ───────── sound ───────── */
const Sound: React.FC<{ withMusic: boolean; muteVo: boolean }> = ({ withMusic, muteVo }) => (
  <>
    <Audio src={staticFile("blocks/b10/c10_voice.wav")} volume={muteVo ? 0 : 1} />
    <Sequence from={C2} layout="none">
      <Audio src={staticFile("blocks/b10/c11_voice.wav")} volume={muteVo ? 0 : 1} />
    </Sequence>
    {withMusic && (
      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={30 * 70}
        volume={(f) => (inVoice(f, 12, 10) ? 0.085 : 0.38) * interpolate(f, [0, 10, B10_FRAMES - 15, B10_FRAMES - 1], [0, 1, 1, 0], clamp)} />
    )}
    {/* clip 1 */}
    <Sfx at={t1(0.86)} src="bass_hit" vol={0.5} />
    <Sfx at={A_END - 4} src="whoosh_cine" vol={0.45} />
    <Sfx at={A_END + 2} src="shutter" vol={0.35} />
    <Sfx at={B_END - 4} src="whoosh_fast" vol={0.4} />
    <Sfx at={t1(4.84)} src="hard_pop" vol={0.4} />
    <Sfx at={t1(4.66)} src="electric_hum" vol={0.25} dur={70} />
    <Sfx at={C_END - 5} src="whoosh_cine" vol={0.45} />
    <Sfx at={232} src="sweep" vol={0.25} />
    <Sfx at={252} src="sweep" vol={0.25} />
    <Sfx at={290} src="sweep" vol={0.25} />
    <Sfx at={D_END - 4} src="whoosh_fast" vol={0.4} />
    <Sfx at={t1(11.02)} src="bass_hit" vol={0.35} />
    <Sfx at={E_END - 4} src="whoosh_impact" vol={0.3} />
    <Sfx at={E_END} src="bike_passing" vol={0.5} />
    <Sfx at={F_END - 4} src="wind_swoosh" vol={0.35} />
    <Sfx at={F_END} src="bike_bell_small" vol={0.35} />
    <Sfx at={C2 - 4} src="whoosh_fast" vol={0.35} />
    {/* clip 2 */}
    <Sfx at={H_END - 4} src="whoosh_cine" vol={0.45} />
    <Sfx at={t2(2.6)} src="tick_single" vol={0.4} />
    <Sfx at={t2(3.0)} src="tick_single" vol={0.35} />
    <Sfx at={t2(3.4)} src="tick_single" vol={0.35} />
    <Sfx at={t2(3.95)} src="confirm" vol={0.3} />
    <Sfx at={I_END - 4} src="whoosh_fast" vol={0.4} />
    <Sfx at={t2(4.66)} src="hard_pop" vol={0.4} />
    <Sfx at={t2(6.0)} src="electric_hum" vol={0.22} dur={60} />
    <Sfx at={J_END - 4} src="whoosh_cine" vol={0.4} />
    <Sfx at={K_END - 28} src="sweep" vol={0.25} />
    <Sfx at={K_END - 4} src="whoosh_fast" vol={0.35} />
    <Sfx at={t2(9.76)} src="cash_register_alt" vol={0.4} />
    <Sfx at={B10_FRAMES - 10} src="trailer_impact" vol={0.3} />
  </>
);

/* ───────── composition ───────── */
export const BlockB10: React.FC<{ withMusic?: boolean; muteVo?: boolean }> = ({ withMusic = false, muteVo = false }) => {
  useFonts();
  const f = useCurrentFrame();
  const punch = (fr: number, at: number) => 0.03 * Math.max(0, 1 - Math.abs(fr - at - 2) / 7);
  const zA = (fr: number) => 1.02 + 0.05 * prog(fr, 0, A_END) + punch(fr, t1(0.5));
  const zC = (fr: number) => 1.06 + 0.04 * prog(fr, B_END, C_END, (x) => x) + punch(fr, t1(4.88));
  const zE = (fr: number) => 1.1 + 0.04 * prog(fr, D_END, E_END, (x) => x) + punch(fr, t1(12.1));
  const zH = (fr: number) => 1.02 + 0.05 * prog(fr, C2, H_END) + punch(fr, t2(0.42));
  const zJ = (fr: number) => 1.04 + 0.05 * prog(fr, I_END, J_END, (x) => x) + punch(fr, t2(4.7));
  const zL = (fr: number) => 1.1 + 0.05 * prog(fr, K_END, B10_FRAMES) + punch(fr, t2(9.8));
  const warm = "saturate(1.08) contrast(1.06) brightness(0.98)";
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* "Now the business." */}
      <OnCam clip="c10" from={0} to={A_END} offset={0} zoom={zA}
        behind={f >= t1(0.42) && (
          <At x={540} y={470} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
            <Slam text="Business" at={t1(0.42)} size={250} color={YELLOW} step={1} />
          </At>
        )} />
      {f >= A_END && f < B_END && <WallScene />}

      {/* "and earn 25% of the revenue." */}
      <OnCam clip="c10" from={B_END} to={C_END} offset={0} zoom={zC}
        behind={f >= t1(4.84) && (
          <At x={420} y={500} style={{ transform: "translate(-50%,-50%) rotateY(18deg)" }}>
            <Slam text="25%" at={t1(4.84)} size={410} color={YELLOW} step={2} />
          </At>
        )}
        front={<Holo src="owner.mp4" video from={B_END + 6} to={C_END} x={870} y={560} w={290} rotY={-22} hand={[770, 1560]} />} />
      {f >= C_END && f < D_END && <WallScene />}

      {/* "Because they have a stake in the system." */}
      <OnCam clip="c10" from={D_END} to={E_END} offset={0} zoom={zE}
        behind={f >= t1(12.06) && (
          <At x={540} y={450} style={{ transform: "translate(-50%,-50%) rotateY(-14deg)" }}>
            <Slam text="Stake" at={t1(12.06)} size={400} color="#fff" step={2} />
          </At>
        )} />

      {/* "Owners earn, more people ride instead of drive. And that's better for the environment too." — real rider footage */}
      <Broll src="ride.mp4" from={E_END} to={C2} startSec={0} grade={warm} zoom={[1.0, 1.08]} />

      {/* "Here is why this can work." */}
      <OnCam clip="c11" from={C2} to={H_END} offset={C2} zoom={zH}
        behind={f >= t2(0.38) && (
          <At x={540} y={460} style={{ transform: "translate(-50%,-50%) rotateY(16deg)" }}>
            <Slam text="Why" at={t2(0.38)} size={480} color={YELLOW} step={2} />
          </At>
        )} />

      {/* "We launched at seven monorail stations," */}
      <Broll src="map_pilot.mp4" from={H_END} to={I_END} startSec={0} zoom={[1.0, 1.04]}>
        <SmallLabel text="RAILHOP GIS map · OpenStreetMap" bottom={60} />
      </Broll>

      {/* "with 123 bikes with their parking spots." */}
      <OnCam clip="c11" from={I_END} to={J_END} offset={C2} zoom={zJ}
        behind={f >= t2(4.66) && (
          <At x={540} y={470} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
            <Slam text="123" at={t2(4.66)} size={500} color={YELLOW} step={3} />
          </At>
        )}
        front={<Holo src="point.mp4" video from={t2(5.9)} to={J_END} x={215} y={600} w={290} rotY={22} hand={[330, 1560]} />} />
      {f >= J_END && f < K_END && <WallScene />}

      {/* "about 1 million pounds." */}
      <OnCam clip="c11" from={K_END} to={B10_FRAMES} offset={C2} zoom={zL}
        behind={f >= t2(9.76) && (
          <At x={540} y={330} style={{ transform: "translate(-50%,-50%) rotateY(14deg)" }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
              <Slam text="1" at={t2(9.76)} size={300} color={YELLOW} step={1} />
              <Slam text="Million" at={t2(10.08)} size={190} color="#fff" step={1} style={{ marginBottom: 18 }} />
            </div>
          </At>
        )} />

      <Flash at={A_END} dur={5} peak={0.45} />
      <Flash at={B_END} dur={4} peak={0.3} />
      <Flash at={D_END} dur={4} peak={0.3} />
      <Flash at={C2} dur={5} peak={0.35} />
      <Flash at={H_END} dur={5} peak={0.4} />
      <Flash at={K_END} dur={4} peak={0.3} />
      <Captions />
      <Finish />
      <Sound withMusic={withMusic} muteVo={muteVo} />
    </AbsoluteFill>
  );
};
