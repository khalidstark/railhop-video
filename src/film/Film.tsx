import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, Sfx, YELLOW, clamp, prog, useFonts } from "../kit";
import { TRAILER_MUSIC_START, trailerMusicVol } from "../Trailer";
import cfg from "../../public/film/segments.json";
import spritesCfg from "../../public/film/sprites.json";

/**
 * The whole RAILHOP film: every block render in script order, one continuous music bed,
 * a transition at each join (flash + whoosh, light leak on the bigger scene changes), and the logo outro.
 */
function SEGS_HAS_OUTRO() {
  return ((cfg as unknown as { segments: { kind: string }[] }).segments).some((s) => s.kind === "outro");
}
type Seg = { id: string; src: string; startFrom: number; from: number; dur: number; kind: "trailer" | "talk" | "outro" | "closing" | "insert" };
const SEGS = (cfg as unknown as { segments: Seg[]; total: number }).segments;
// the opening (station scene, QR statement, resource wall) plays before the trailer; everything else is offset by it
const INTRO = (cfg as unknown as { intro?: { src: string; dur: number } }).intro ?? null;
const INTRO_DUR = INTRO?.dur ?? 0;
const BODY_FRAMES = (cfg as unknown as { total: number }).total;
const OUTRO_CARD = SEGS_HAS_OUTRO() ? 75 : 0; // logo card after the last shot (the recorded ending carries its own)
const BODY_END = BODY_FRAMES + OUTRO_CARD;
export const FILM_FRAMES = INTRO_DUR + BODY_END;
const MUSIC_START = TRAILER_MUSIC_START; // same offset as the trailer, so the drop still lands on its split
const TRAILER_END = SEGS[0]?.kind === "trailer" ? SEGS[0].dur : 0;
// paper inserts cut in and out seamlessly (they start/end on the frame where the narration pauses): no flash there
const isIns = (s?: Seg) => s?.kind === "insert";
const JOINS = SEGS.slice(1).filter((s, i) => !isIns(s) && !isIns(SEGS[i])).map((s) => s.from);
const INSERTS = SEGS.filter(isIns);
// joins that change world (on-camera ↔ collage/outro) get a light leak as well as the flash
const LEAK_AT = new Set(SEGS.filter((s) => ["b03", "vo06", "vo12", "vo13a", "vo16", "vo18", "team"].includes(s.id) || s.kind === "outro").map((s) => s.from));

// stray off-camera voice to silence inside a block: [block id, from s, to s]
const MUTES: [string, number, number][] = [
  ["b08", 1.36, 1.95], // the prompter's "a ride" between "And there are rules" and "A rider…"
];
const muteGain = (id: string, lf: number) => {
  const t = lf / 30;
  let g = 1;
  for (const [mid, a, b] of MUTES) if (mid === id) g *= interpolate(t, [a - 0.03, a, b, b + 0.03], [1, 0, 0, 1], clamp);
  return g;
};

const musicVol = (f: number) => {
  if (f < TRAILER_END) return trailerMusicVol(f);
  const nearJoin = JOINS.some((j) => f > j - 14 && f < j + 16);
  const swell = JOINS.reduce((m, j) => Math.max(m, interpolate(f, [j - 14, j - 2, j + 6, j + 16], [0, 1, 1, 0], clamp)), 0);
  const outro = SEGS.find((s) => s.kind === "outro");
  if (outro && f >= outro.from) {
    const end = BODY_END;
    return interpolate(f, [outro.from, outro.from + 12, end - 40, end - 1], [0.12, 0.5, 0.5, 0], clamp);
  }
  const closing = SEGS.find((s) => s.kind === "closing");
  if (closing && f >= closing.from) {
    const voEnd = closing.from + Math.round(15.9 * 30);
    return interpolate(f, [closing.from, voEnd, voEnd + 10, BODY_END - 30, BODY_END - 1], [0.12, 0.12, 0.5, 0.5, 0], clamp);
  }
  const base = 0.1;
  // no voice during a paper insert: lift the bed a little
  const ins = INSERTS.reduce((m, s) => Math.max(m, interpolate(f, [s.from - 4, s.from + 10, s.from + s.dur - 10, s.from + s.dur + 2], [0, 1, 1, 0], clamp)), 0);
  const v = nearJoin ? base + (0.38 - base) * swell : base;
  return Math.max(v, base + (0.3 - base) * ins);
};

const Flash: React.FC<{ at: number; dur?: number; color?: string; peak?: number }> = ({ at, dur = 7, color = "#fff", peak = 0.75 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at - 2, at, at + dur], [0, peak, 0], clamp);
  return <AbsoluteFill style={{ background: color, opacity: o, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

const Leak: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at - 8, at, at + 14], [0, 0.9, 0], clamp);
  return (
    <Sequence from={at - 8} durationInFrames={24} layout="none">
      <AbsoluteFill style={{ mixBlendMode: "screen", opacity: o }}>
        <OffthreadVideo src={staticFile("bike/leak_amber.mp4")} startFrom={120} muted style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
    </Sequence>
  );
};

const Logo: React.FC<{ size: number }> = ({ size }) => (
  // RAILHOP mark, copied from the team prototype (Railhop_RealMap_IdentityFlow_Prototype.html header)
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <path d="M9 26V12C9 9.8 11.7 8.8 13.1 10.5L22.9 25.5C24.3 27.2 27 26.2 27 24V10" stroke="#16B8A6" strokeWidth={3.2} strokeLinecap="round" />
    <circle cx="9" cy="26" r="3.5" fill="#FFFFFF" />
    <circle cx="27" cy="10" r="3.5" fill="#4C85E8" />
  </svg>
);

const OutroCard: React.FC<{ from: number }> = ({ from }) => {
  const f = useCurrentFrame();
  const t = f - from;
  if (t < 0) return null;
  const dark = prog(t, 0, 20);
  const mark = prog(t, 8, 26, Easing.out(Easing.back(1.6)));
  const word = prog(t, 18, 34, Easing.out(Easing.cubic));
  const tag1 = prog(t, 36, 48);
  const tag2 = prog(t, 46, 58);
  return (
    <AbsoluteFill style={{ background: `rgba(8,14,22,${0.82 * dark})`, alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: `scale(${0.6 + 0.4 * mark})`, opacity: mark }}>
        <Logo size={260} />
      </div>
      <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 190, color: "#fff", letterSpacing: 10, marginTop: 10,
        opacity: word, transform: `translateY(${(1 - word) * 40}px)` }}>
        RAILHOP
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 44, letterSpacing: 6, color: "#fff", marginTop: 18, opacity: tag1, textTransform: "uppercase" }}>
        Close the gap.
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 44, letterSpacing: 6, color: YELLOW, marginTop: 6, opacity: tag2, textTransform: "uppercase" }}>
        Complete the journey.
      </div>
    </AbsoluteFill>
  );
};


/* ── narrator sticker: when the voice explains over a cutaway (speaker off screen), their team sprite pops up in the corner ──
   intervals (body frames) come from public/film/sprites.json: speaker per block × person detection on the cut (presenter not in frame). */
// stored per segment ([segment id, local from, local to, who]) so they survive re-timed segments; pieces of one interval
// that continue across a segment join are merged back so the sticker doesn't pop out and in at the cut
const SPRITES = (() => {
  const raw = (spritesCfg as unknown as { intervals: [string, number, number, string][] }).intervals;
  const abs: [number, number, string][] = [];
  for (const [id, a, b, who] of raw) {
    const s = SEGS.find((x) => x.id === id);
    if (!s) continue;
    const A = s.from + Math.min(a, s.dur), B = s.from + Math.min(b, s.dur);
    const last = abs[abs.length - 1];
    if (last && last[2] === who && A - last[1] <= 2) last[1] = B;
    else abs.push([A, B, who]);
  }
  return abs;
})();
const SPRITE_FRAMES: Record<string, number> = { Khalid: 100, Lamar: 50, Rushdy: 52, Mena: 98, Ahmed: 73 }; // 25 fps loops
const Narrator: React.FC<{ from: number; to: number; who: string; seed: number }> = ({ from, to, who, seed }) => {
  const f = useCurrentFrame();
  if (f < from - 2 || f > to) return null;
  const pin = prog(f, from, from + 12, Easing.out(Easing.back(2.2)));
  const pout = prog(f, to - 8, to, Easing.in(Easing.back(1.6))); // gone by the cut back to the speaker
  const p = pin * (1 - pout);
  if (p <= 0.001) return null;
  const tag = prog(f, from + 6, from + 16, Easing.out(Easing.back(2.6))) * (1 - pout);
  const bob = Math.sin((f - from) / 11 + seed) * 5;
  const H = 215; // smaller (director, v12)
  const loop = Math.round(((SPRITE_FRAMES[who] ?? 60) / 25) * 30);
  return (
    <div style={{ position: "absolute", left: 978, top: 1892 + bob, transform: `translate(-50%,-100%) translateY(${(1 - pin) * 160}px) scale(${0.35 + 0.65 * p}) rotate(${(1 - p) * 14}deg)`,
      transformOrigin: "50% 100%", opacity: Math.min(1, p * 1.6) }}>
      {/* soft paper shadow puddle */}
      <div style={{ position: "absolute", left: "50%", bottom: -8, width: H * 0.5, height: 26, transform: "translateX(-50%)", borderRadius: "50%",
        background: "radial-gradient(ellipse, rgba(0,0,0,0.45), rgba(0,0,0,0) 70%)" }} />
      <div style={{ height: H, filter: "drop-shadow(0 0 0 #fff) drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 12px 14px rgba(0,0,0,0.5))" }}>
        <Sequence from={from - 2} layout="none">
          <Loop durationInFrames={loop} layout="none">
            <OffthreadVideo src={staticFile(`team/${who}.webm`)} transparent muted style={{ height: H, width: "auto" }} />
          </Loop>
        </Sequence>
      </div>
      {/* torn name tag */}
      <div style={{ position: "absolute", left: "50%", top: -20, transform: `translateX(-50%) rotate(-5deg) scale(${tag})`, background: YELLOW, color: "#0B0B0F",
        fontFamily: "Anton, Impact, sans-serif", fontSize: 26, letterSpacing: 2, padding: "1px 12px 0", textTransform: "uppercase", whiteSpace: "nowrap",
        clipPath: "polygon(0 8%, 6% 0, 18% 10%, 33% 2%, 47% 9%, 62% 0, 78% 8%, 92% 1%, 100% 10%, 98% 92%, 86% 100%, 70% 91%, 54% 100%, 38% 92%, 22% 100%, 8% 91%, 1% 100%)",
        boxShadow: "0 6px 12px rgba(0,0,0,0.35)" }}>
        {who}
      </div>
    </div>
  );
};

export const Film: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {INTRO && (
        <Sequence durationInFrames={INTRO_DUR}>
          <OffthreadVideo src={staticFile(INTRO.src)} style={{ width: 1080, height: 1920 }} />
        </Sequence>
      )}
      <Sequence from={INTRO_DUR}>
        <Body />
      </Sequence>
    </AbsoluteFill>
  );
};

const Body: React.FC = () => {
  const f = useCurrentFrame();
  const outro = SEGS.find((s) => s.kind === "outro");
  const outroEnd = outro ? outro.from + outro.dur : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur}>
          {s.kind === "outro" ? (
            // last bike shot: slowed, then held under the logo card
            <AbsoluteFill style={{ filter: "saturate(1.1)" }}>
              <OffthreadVideo src={staticFile(s.src)} startFrom={s.startFrom} playbackRate={0.6} muted style={{ width: 1080, height: 1920 }} />
            </AbsoluteFill>
          ) : (
            <OffthreadVideo src={staticFile(s.src)} startFrom={s.startFrom}
              volume={(lf) => interpolate(lf, [0, 3, s.dur - 4, s.dur], [0, 1, 1, 0], clamp) * muteGain(s.id, lf)}
              style={{ width: 1080, height: 1920 }} />
          )}
        </Sequence>
      ))}

      {SPRITES.map(([a, b, who], i) => <Narrator key={i} from={a} to={b} who={who} seed={i} />)}

      {JOINS.map((j) => (
        <React.Fragment key={j}>
          {LEAK_AT.has(j) && <Leak at={j} />}
          <Flash at={j} dur={LEAK_AT.has(j) ? 9 : 6} peak={LEAK_AT.has(j) ? 0.55 : 0.4} />
        </React.Fragment>
      ))}
      {outro && <OutroCard from={outroEnd - 50} />}
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(f, [BODY_END - 18, BODY_END - 1], [0, 1], clamp) }} />

      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={Math.round(MUSIC_START * 30)} volume={musicVol} />
      {JOINS.map((j) => (
        <Sfx key={j} at={j - 5} src={LEAK_AT.has(j) ? "whoosh_cine" : "whoosh_fast"} vol={0.4} dur={30} />
      ))}
      {outro && <Sfx at={outroEnd - 12} src="deep_impact" vol={0.45} dur={90} />}
    </AbsoluteFill>
  );
};
