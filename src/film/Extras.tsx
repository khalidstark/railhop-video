import React from "react";
import { AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, RED, Sfx, YELLOW, clamp, prog, useFonts } from "../kit";
import words from "../../public/film/extra/words.json";
import { ClosingCard } from "./closing/Card";

/**
 * The three voiceovers recorded last (ride prices, the app, the ending), in the film's style:
 * real app screens as glowing phones/holograms over the graded bike footage, big slammed words, one-word captions.
 * No music here; the film adds the continuous bed.
 */

const TEAL = "#2EE6D6";
type W = [number, number, string];
const WORDS = words as unknown as Record<"prices" | "app" | "close", W[]>;
const f30 = (t: number) => Math.round(t * 30);
const at = (key: "prices" | "app" | "close", word: string, nth = 0) => {
  const hits = WORDS[key].filter((w) => w[2].toLowerCase().replace(/[^a-z0-9.]/g, "").startsWith(word.toLowerCase()));
  return f30((hits[nth] ?? hits[0] ?? [0])[0]);
};

export const PRICES_FRAMES = f30(12.69) + 18;
export const APP_FRAMES = f30(15.21) + 12;
export const CLOSE_FRAMES = f30(16.68) + 60; // logo card held 0.5 s less (user) so the team arrives sooner

/* ---------- shared bits ---------- */
const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

const Slam: React.FC<{ text: string; at: number; size: number; color?: string; step?: number; out?: number; stroke?: number }> = ({ text, at: a, size, color = "#fff", step = 2, out, stroke = 0 }) => {
  const f = useCurrentFrame();
  if (f < a) return null;
  const o = out !== undefined ? 1 - prog(f, out, out + 6) : 1;
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", opacity: o }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, a + i * step, a + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: size, lineHeight: 0.88, textTransform: "uppercase", color,
            display: "inline-block", opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`,
            textShadow: "0 18px 40px rgba(0,0,0,0.45)" }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};

/* Caption dedupe (director rule): while a word or number is slammed big on screen, the one-word caption never repeats it.
   Case and punctuation are ignored; numbers match their big versions (17 ≈17, 32,000 31,799, 4 / .5 +4.5); abbreviations cover the spoken word (KM, MIN, EGP). */
const normW = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "").replace(/^\.+|\.+$/g, "");
// a slammed abbreviation stands for the spoken word (KM = kilometer, MIN = minutes, EGP = pounds)
const ABBR: Record<string, RegExp> = { km: /^kilomet(er|re)s?$/, min: /^minutes?$/, egp: /^pounds?$/ };
const isNum = (s: string) => /^\d+(\.\d+)?$/.test(s);
export const echoesBig = (word: string, bigs: string[]) => {
  const c = normW(word);
  if (!c) return false;
  return bigs.some((b) =>
    b.split(/\s+/).map(normW).filter(Boolean).some((t) => {
      if (c === t || ABBR[t]?.test(c)) return true;
      if (isNum(c) && isNum(t)) {
        const cv = +c, tv = +t;
        return Math.abs(cv - tv) <= 0.05 * tv || (t.includes(".") && t.split(".").includes(c));
      }
      return false;
    }),
  );
};

const Captions: React.FC<{ k: "prices" | "app" | "close"; keys?: string[]; big?: (f: number) => string[] }> = ({ k, keys = [], big = () => [] }) => {
  const f = useCurrentFrame();
  const ws = WORDS[k];
  let cur = -1;
  for (let i = 0; i < ws.length; i++) if (f >= f30(ws[i][0])) cur = i;
  if (cur < 0) return null;
  const [a, b, w] = ws[cur];
  const next = ws[cur + 1];
  if (f > f30(b) + 8 && (!next || f < f30(next[0]))) return null;
  const p = prog(f, f30(a), f30(a) + 4, Easing.out(Easing.back(3)));
  const clean = w.replace(/[,.:]$/, "").replace(/^write$/i, "ride");
  // checked over the whole word so a caption never flickers on and off when a big word lands mid-word
  for (let fr = f30(a); fr <= Math.max(f30(a), f30(b)); fr++) if (echoesBig(clean, big(fr))) return null;
  const key = /\d/.test(clean) || keys.includes(clean.toLowerCase());
  return (
    <At x={540} y={1640}>
      <div style={{ transform: `scale(${0.75 + 0.25 * p})`, fontFamily: BODY, fontWeight: 900, fontSize: 72, color: key ? YELLOW : "#fff",
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap", textTransform: "uppercase" }}>
        {clean}
      </div>
    </At>
  );
};

/** Real screen recording of the app (new "line & ticket" UI, demo mode) on a glowing phone, tilted in 3D.
    `punch` scales the phone about a point of its screen (fx, fy as fractions) and carries that point to (tx, ty). */
type Pose = { x: number; y: number; w: number; rotY: number };
type Punch = { k: number; s: number; fx: number; fy: number; tx: number; ty: number };
const ScreenPhone: React.FC<{ src: string; pose: Pose; punch?: Punch; highlight?: { top: number; h: number; p: number } }> = ({ src, pose, punch, highlight }) => {
  const f = useCurrentFrame();
  const appear = prog(f, 0, 12, Easing.out(Easing.cubic));
  const { x, y, w, rotY } = pose;
  const h = w * (2340 / 1080);
  const bob = Math.sin(f / 12) * 8 * (1 - (punch?.k ?? 0));
  const k = punch?.k ?? 0;
  const sc = 1 + ((punch?.s ?? 1) - 1) * k;
  const px = x - w / 2 + (punch?.fx ?? 0.5) * w;
  const py = y - h / 2 + (punch?.fy ?? 0.5) * h + bob;
  const dx = punch ? (punch.tx - px) * k : 0;
  const dy = punch ? (punch.ty - py) * k : 0;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2 + bob, width: w, height: h, perspective: 1400, opacity: appear,
      transform: `translate(${dx}px, ${dy}px) scale(${sc})`, transformOrigin: `${(punch?.fx ?? 0.5) * 100}% ${(punch?.fy ?? 0.5) * 100}%` }}>
      <div style={{ width: "100%", height: "100%", transform: `rotateY(${rotY * (1 - k)}deg) scale(${0.88 + 0.12 * appear})`, borderRadius: 54, overflow: "hidden",
        border: `4px solid ${TEAL}`, boxShadow: `0 0 34px ${TEAL}, 0 0 110px rgba(46,230,214,0.4), 0 40px 80px rgba(0,0,0,0.6)`, position: "relative", background: "#0b1d2a" }}>
        <OffthreadVideo src={staticFile(src)} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, opacity: 1 - k, background: `linear-gradient(${110 + f * 2}deg, transparent 42%, rgba(255,255,255,0.13) 50%, transparent 58%)` }} />
        {highlight && (
          <div style={{ position: "absolute", left: "11%", width: `${78 * highlight.p}%`, top: `${highlight.top * 100}%`, height: `${highlight.h * 100}%`, borderRadius: 14,
            border: `4px solid ${YELLOW}`, boxShadow: `0 0 24px ${YELLOW}`, background: "rgba(255,210,63,0.12)" }} />
        )}
      </div>
    </div>
  );
};

/** The graded bike-ride render as a backdrop (silent), dimmed and optionally blurred. */
const BikeBG: React.FC<{ start: number; rate?: number; dim?: number; blur?: number }> = ({ start, rate = 1, dim = 0.45, blur = 0 }) => (
  <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(${1 - dim}) saturate(1.1)`, transform: blur ? "scale(1.06)" : undefined }}>
    <OffthreadVideo src={staticFile("film/bike_silent.mp4")} startFrom={f30(start)} playbackRate={rate} muted style={{ width: 1080, height: 1920 }} />
  </AbsoluteFill>
);

const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)", pointerEvents: "none" }} />
);

/* ---------- 1. Ride prices ---------- */
export const PricesVO: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const t10 = at("prices", "10");
  const t45 = at("prices", "4");
  const tFrom = at("prices", "from");
  const t17 = at("prices", "17");
  // fare meter: shows 10 on the first km, then climbs to the 17 he says
  const meter = f < tFrom ? (f >= t10 ? 10 : 0) : 10 + 7 * prog(f, tFrom + 6, t17, Easing.inOut(Easing.quad));
  const route = prog(f, tFrom, t17, Easing.inOut(Easing.cubic));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BikeBG start={7.5} rate={0.6} dim={0.5} />
      <Vignette />
      {/* first km */}
      <At x={540} y={560}>
        {f >= t10 && f < tFrom && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 20 }}>
            <Slam text="10" at={t10} size={330} color={YELLOW} />
            <div style={{ marginBottom: 40 }}>
              <Slam text="EGP" at={t10 + 6} size={110} />
            </div>
          </div>
        )}
      </At>
      {f >= t10 + 8 && f < tFrom && (
        <At x={540} y={790}>
          <Slam text="first km" at={t10 + 8} size={96} color="#fff" step={1} />
        </At>
      )}
      {f >= t45 && f < tFrom && (
        <At x={540} y={1080}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
            <Slam text="+4.5" at={t45} size={230} color={TEAL} />
            <div style={{ marginBottom: 28 }}>
              <Slam text="/ km" at={t45 + 8} size={100} />
            </div>
          </div>
        </At>
      )}
      {/* station → university gate */}
      {f >= tFrom && (
        <>
          <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
            <path d="M200 1260 C 380 1180, 460 1000, 600 940 S 860 760, 880 620" stroke="rgba(255,255,255,0.25)" strokeWidth={10} fill="none" strokeLinecap="round" />
            <path d="M200 1260 C 380 1180, 460 1000, 600 940 S 860 760, 880 620" stroke={YELLOW} strokeWidth={12} fill="none" strokeLinecap="round"
              strokeDasharray={1200} strokeDashoffset={1200 * (1 - route)} style={{ filter: `drop-shadow(0 0 14px ${YELLOW})` }} />
            <circle cx={200} cy={1260} r={22} fill="#fff" stroke={INK} strokeWidth={6} />
            <circle cx={880} cy={620} r={22} fill={route > 0.98 ? YELLOW : "#fff"} stroke={INK} strokeWidth={6} />
          </svg>
          <At x={230} y={1335}>
            <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 34, letterSpacing: 4, color: "#fff" }}>STATION</div>
          </At>
          <At x={860} y={545}>
            <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 34, letterSpacing: 4, color: "#fff" }}>UNIVERSITY GATE</div>
          </At>
          <At x={540} y={360}>
            <div style={{ textAlign: "center", opacity: prog(f, tFrom, tFrom + 8) }}>
              <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 300, lineHeight: 0.9, color: f >= t17 ? YELLOW : "#fff",
                textShadow: "0 18px 40px rgba(0,0,0,0.45)" }}>{f >= t17 ? "≈17" : Math.floor(meter)}</div>
              <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 100, color: "#fff", letterSpacing: 6 }}>EGP</div>
            </div>
          </At>
        </>
      )}
      <Captions k="prices" keys={["pounds", "kilometer", "first"]}
        big={(fr) => [
          ...(fr >= t10 && fr < tFrom ? ["10 EGP"] : []),
          ...(fr >= t10 + 8 && fr < tFrom ? ["first km"] : []),
          ...(fr >= t45 && fr < tFrom ? ["+4.5 / km"] : []),
          ...(fr >= tFrom ? [fr >= t17 ? "≈17 EGP" : `${Math.floor(10 + 7 * prog(fr, tFrom + 6, t17, Easing.inOut(Easing.quad)))} EGP`] : []),
        ]} />
      <Audio src={staticFile("film/extra/vo_prices.wav")} />
      <Sfx at={t10} src="hard_pop" vol={0.22} />
      <Sfx at={t45} src="sweep" vol={0.22} />
      {[0, 6, 12, 18, 24, 30].map((k) => (
        <Sfx key={k} at={tFrom + 8 + k} src="atm_key" vol={0.12} dur={8} />
      ))}
      <Sfx at={t17} src="coins" vol={0.3} />
    </AbsoluteFill>
  );
};

/* ---------- 2. The app ---------- */
/* The phone plays film/extra/app2/appvo_screen.mp4: one cut of real Playwright recordings of the redesigned app (railhop b87b0d0,
   430x932 @3x, ?video=1 demo mode), timed to the voice frame by frame (see the cut list in out/extra/NOTES_app2.md):
   0 home → 20 "Ride to GIU Campus" turns into the monorail → 52 routes (walk 36 / bike 12 / car 12) → 121 "Book bike" turns into
   the monorail (punch-in) → 152 scan, unlock → 186 ride → 212 park & lock → 233 receipt → 306 owner mode. */
const T_HOME_TRAIN = 20;
const T_BOOK_TRAIN = 121;
const OPS_CHANGE = 251; // the ops recording updates 34 frames after the panel's clip starts (tRet + 14)
export const AppVO: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const tCmp = at("app", "compares");
  const tBook = at("app", "book");
  const tScan = at("app", "scan");
  const tRide = at("app", "write");
  const tRet = at("app", "return");
  const tOwn = at("app", "owners");
  const tNever = at("app", "never");
  const tEarn = at("app", "earning");
  const ease = Easing.inOut(Easing.cubic);
  // phone pose: centre, then aside for the ops dashboard after the return, then centre again for the owner
  const aside = prog(f, tRet + 8, tRet + 22, ease) - prog(f, tOwn - 14, tOwn, ease);
  const pose = { x: 540 - 240 * aside, y: 1060, w: 470 - 110 * aside, rotY: -8 + 24 * aside };
  // punch-ins on the two monorail buttons: "Ride to GIU Campus" (home) and, on "Book", "Book bike · 18.55 EGP" (routes)
  const k1 = prog(f, T_HOME_TRAIN - 8, T_HOME_TRAIN + 4, ease) - prog(f, 48, 58, ease);
  const k2 = prog(f, 104, T_BOOK_TRAIN - 2, ease) - prog(f, 150, 164, ease);
  const punch: Punch | undefined =
    k1 > 0 ? { k: k1, s: 1.7, fx: 0.5, fy: 0.78, tx: 540, ty: 1180 }
    : k2 > 0 ? { k: k2, s: 2.35, fx: 0.5, fy: 0.94, tx: 540, ty: 1080 }
    : undefined;
  // "BOOK." lands under the punched-in button, then lifts into the BOOK. SCAN. RIDE. stack
  const lift = prog(f, 150, 166, ease);
  const stack: [number, string, number, number, string][] = [
    [tBook, "Book.", 320, 225, "#fff"],
    [tScan, "Scan.", 760, 350, "#fff"],
    [tRide, "Ride.", 320, 475, YELLOW],
  ];
  const opsIn = prog(f, tRet + 14, tRet + 26, Easing.out(Easing.cubic));
  const opsOut = 1 - prog(f, tOwn - 10, tOwn - 2);
  const bigs = (fr: number) => [
    ...(fr >= tCmp && fr < tBook - 2 ? ["compares"] : []),
    ...stack.filter(([a]) => fr >= a && fr < tRet).map(([, w]) => w),
    ...(fr >= tRet + 22 && fr < tOwn - 2 ? ["live"] : []),
    ...(fr >= tEarn ? ["earning"] : []),
  ];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BikeBG start={6.2} rate={0.5} dim={0.55} blur={14} />
      <Vignette />
      {/* big words behind the phone */}
      {f >= tCmp && f < tBook - 2 && (
        <At x={540} y={330}>
          <Slam text="compares" at={tCmp} size={170} color="#fff" step={1} out={tBook - 8} />
        </At>
      )}
      {f >= tEarn && (
        <At x={540} y={300}>
          <Slam text="earning" at={tEarn} size={170} color={YELLOW} step={1} />
        </At>
      )}
      <ScreenPhone src="film/extra/app2/appvo_screen.mp4" pose={pose} punch={punch}
        highlight={f >= tNever ? { top: 0.545, h: 0.047, p: prog(f, tNever, tNever + 8) } : undefined} />
      {/* BOOK. SCAN. RIDE. in front of the phone */}
      {stack.map(([a, w, x, y, c], i) => {
        if (f < a || f >= tRet) return null;
        const first = i === 0;
        const X = first ? 540 + (x - 540) * lift : x;
        const Y = first ? 1400 + (y - 1400) * lift : y;
        return (
          <At key={w} x={X} y={Y} style={{ transform: `translate(-50%,-50%) scale(${first ? 1.25 - 0.25 * lift : 1})` }}>
            <Slam text={w} at={a} size={150} color={c} step={1} stroke={8} />
          </At>
        );
      })}
      {/* return → the operations dashboard updates live (real recording of the ops view, same demo session) */}
      {opsIn > 0 && opsOut > 0 && (
        <div style={{ position: "absolute", left: 470, top: 640, width: 580, perspective: 1400, opacity: opsIn * opsOut }}>
          <div style={{ transform: `rotateY(-18deg) translateX(${(1 - opsIn) * 80}px)`, borderRadius: 18, overflow: "hidden", border: `3px solid ${TEAL}`,
            boxShadow: `0 0 30px ${TEAL}, 0 30px 70px rgba(0,0,0,0.6)`, aspectRatio: "1186 / 706", position: "relative", background: "#0b1d2a" }}>
            <Sequence from={tRet + 14} layout="none">
              <OffthreadVideo src={staticFile("film/extra/app2/ops_live.mp4")} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
            </Sequence>
            {/* the two counters that just changed in the recording (docked 41 → 42, on a ride 2 → 1) */}
            {f >= OPS_CHANGE &&
              [[0.262, 0.245], [0.785, 0.215]].map(([l, w]) => (
                <div key={l} style={{ position: "absolute", left: `${l * 100}%`, width: `${w * 100}%`, top: "17%", height: "22%", borderRadius: 12,
                  border: `4px solid ${YELLOW}`, boxShadow: `0 0 18px ${YELLOW}`, opacity: prog(f, OPS_CHANGE, OPS_CHANGE + 6),
                  transform: `scale(${1.25 - 0.25 * prog(f, OPS_CHANGE, OPS_CHANGE + 8, Easing.out(Easing.back(2)))})` }} />
              ))}
          </div>
          <div style={{ marginTop: 22, textAlign: "center" }}>
            <Slam text="live" at={tRet + 22} size={120} color={TEAL} step={2} />
          </div>
        </div>
      )}
      <Captions k="app" keys={["book", "scan", "ride", "immediately", "never"]} big={bigs} />
      <Audio src={staticFile("film/extra/vo_app.wav")} />
      <Sfx at={0} src="msg_pop" vol={0.2} />
      <Sfx at={T_HOME_TRAIN + 2} src="whoosh_fast" vol={0.1} dur={24} />
      <Sfx at={T_BOOK_TRAIN + 4} src="whoosh_fast" vol={0.16} dur={30} />
      <Sfx at={tBook - 2} src="sweep" vol={0.16} />
      <Sfx at={tScan - 2} src="scanner" vol={0.18} />
      <Sfx at={tRide - 2} src="lock_success" vol={0.22} />
      <Sfx at={tRet + 14} src="tech_slide" vol={0.25} />
      <Sfx at={tOwn - 4} src="sweep" vol={0.2} />
    </AbsoluteFill>
  );
};

/* ---------- 3. The ending ---------- */
// the RAILHOP mark (Logo) and the collage card live in ./closing/Card.tsx
export const ClosingVO: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const t12 = at("close", "12");
  const t18 = at("close", "18");
  const tToday = at("close", "today");
  const tRail = at("close", "railhop");
  const tThird = at("close", "third");
  const tClose = at("close", "close");
  const tComplete = at("close", "complete");
  const card = prog(f, tRail - 6, tRail + 14);
  const end = CLOSE_FRAMES;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* the whole cinematic ride under the line, held on the last frame */}
      <AbsoluteFill style={{ filter: `brightness(${1 - 0.25 * card})` }}>
        <OffthreadVideo src={staticFile("film/bike_silent.mp4")} startFrom={f30(5.4)} playbackRate={0.62} muted style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
      <Vignette />
      {f >= t12 && f < tToday && (
        <At x={540} y={420}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 22 }}>
            <Slam text="12" at={t12} size={300} color={YELLOW} />
            <div style={{ marginBottom: 34 }}>
              <Slam text="min" at={t12 + 6} size={120} />
            </div>
          </div>
          {f >= t18 && (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 22, marginTop: 10 }}>
              <Slam text="≈18" at={t18} size={230} color="#fff" />
              <div style={{ marginBottom: 26 }}>
                <Slam text="EGP" at={t18 + 6} size={110} />
              </div>
            </div>
          )}
        </At>
      )}
      {/* RAILHOP gives them a third way → close the gap, complete the journey: the paper-collage wall rips up over the ride */}
      <ClosingCard t={{ rail: tRail, third: tThird, way: at("close", "way"), close: tClose, gap: at("close", "gap"), complete: tComplete,
        the2: at("close", "the", 3), journey: at("close", "journey"), end }} />
      {f < tRail - 6 && (
        <Captions k="close" keys={["12", "18", "time", "money"]}
          big={(fr) => (fr >= t12 && fr < tToday ? ["12 min", ...(fr >= t18 ? ["≈18 EGP"] : [])] : [])} />
      )}
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(f, [end - 16, end - 1], [0, 1], clamp) }} />
      <Audio src={staticFile("film/extra/vo_close.wav")} />
      <Sfx at={t12} src="hard_pop" vol={0.2} />
      <Sfx at={tRail - 9} src="whoosh_fast" vol={0.16} dur={20} />
      <Sfx at={tRail} src="deep_impact" vol={0.35} dur={90} />
      <Sfx at={at("close", "gap") + 12} src="hard_pop" vol={0.14} dur={15} />
      <Sfx at={at("close", "journey") + 12} src="swipe_zoom" vol={0.12} dur={40} />
      <Sfx at={tComplete + 10} src="shockwave" vol={0.2} dur={60} />
    </AbsoluteFill>
  );
};

export const ExtrasNote = RED; // keep the colour import used for future tweaks
