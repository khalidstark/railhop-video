import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, INK, RED, Sfx, YELLOW, clamp, prog, useFonts } from "../kit";
import words from "../../public/film/extra/words.json";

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

const Slam: React.FC<{ text: string; at: number; size: number; color?: string; step?: number; out?: number }> = ({ text, at: a, size, color = "#fff", step = 2, out }) => {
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

const Captions: React.FC<{ k: "prices" | "app" | "close"; keys?: string[] }> = ({ k, keys = [] }) => {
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

/** A real app screen on a glowing phone, tilted in 3D, cross-fading between screens. */
const Phone: React.FC<{ screens: [number, string][]; x: number; y: number; w: number; rotY: number; inAt?: number; outAt?: number; highlight?: { top: number; h: number; p: number } }> = ({ screens, x, y, w, rotY, inAt = 0, outAt, highlight }) => {
  const f = useCurrentFrame();
  if (f < inAt || (outAt !== undefined && f > outAt + 8)) return null;
  const appear = prog(f, inAt, inAt + 12, Easing.out(Easing.cubic));
  const leave = outAt !== undefined ? 1 - prog(f, outAt, outAt + 8) : 1;
  let ci = 0;
  for (let k = 0; k < screens.length; k++) if (f >= screens[k][0]) ci = k;
  const swap = ci === 0 ? 1 : prog(f, screens[ci][0], screens[ci][0] + 8, Easing.inOut(Easing.cubic));
  const prev = screens[Math.max(0, ci - 1)][1];
  const cur = screens[ci][1];
  const h = w * (1688 / 780);
  const bob = Math.sin(f / 12) * 8;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2 + bob, width: w, height: h, perspective: 1400, opacity: appear * leave }}>
      <div style={{ width: "100%", height: "100%", transform: `rotateY(${rotY}deg) scale(${0.88 + 0.12 * appear})`, borderRadius: 54, overflow: "hidden",
        border: `4px solid ${TEAL}`, boxShadow: `0 0 34px ${TEAL}, 0 0 110px rgba(46,230,214,0.4), 0 40px 80px rgba(0,0,0,0.6)`, position: "relative", background: "#0b1d2a" }}>
        {swap < 1 && (
          <Img src={staticFile(`bike/app/${prev}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 1 - swap }} />
        )}
        <Img src={staticFile(`bike/app/${cur}.webp`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: swap,
          transform: `translateX(${(1 - swap) * 50}px)` }} />
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${110 + f * 2}deg, transparent 42%, rgba(255,255,255,0.16) 50%, transparent 58%)` }} />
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
      <Captions k="prices" keys={["pounds", "kilometer", "first"]} />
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
  const screens: [number, string][] = [
    [0, "08-routes"], [tBook - 2, "14-reservation"], [tScan - 2, "15-scan"], [tRide - 2, "17-ride"], [tRet, "19-receipt"], [tOwn - 4, "25-owner"],
  ];
  const opsIn = prog(f, tRet + 14, tRet + 26, Easing.out(Easing.cubic));
  const opsOut = 1 - prog(f, tOwn - 10, tOwn - 2);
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
      {[
        [tBook, "Book.", 300],
        [tScan, "Scan.", 300],
        [tRide, "Ride.", 300],
      ].map(([a, w, y], i) => (
        <At key={i} x={i === 1 ? 760 : 320} y={(y as number) + i * 120}>
          {f >= (a as number) && f < tRet && <Slam text={w as string} at={a as number} size={190} color={i === 2 ? YELLOW : "#fff"} step={1} />}
        </At>
      ))}
      {f >= tEarn && (
        <At x={540} y={300}>
          <Slam text="earning" at={tEarn} size={170} color={YELLOW} step={1} />
        </At>
      )}
      <Phone screens={screens} x={f < tRet + 12 || f >= tOwn - 6 ? 540 : 300} y={1010} w={f < tRet + 12 || f >= tOwn - 6 ? 470 : 360}
        rotY={f < tRet + 12 || f >= tOwn - 6 ? -8 : 16} inAt={0} highlight={f >= tNever ? { top: 0.424, h: 0.083, p: prog(f, tNever, tNever + 8) } : undefined} />
      {/* return → the operations dashboard updates */}
      {opsIn > 0 && opsOut > 0 && (
        <div style={{ position: "absolute", left: 470, top: 620, width: 580, perspective: 1400, opacity: opsIn * opsOut }}>
          <div style={{ transform: `rotateY(-18deg) translateX(${(1 - opsIn) * 80}px)`, borderRadius: 18, overflow: "hidden", border: `3px solid ${TEAL}`,
            boxShadow: `0 0 30px ${TEAL}, 0 30px 70px rgba(0,0,0,0.6)` }}>
            <Img src={staticFile("film/extra/ops-after-return.webp")} style={{ width: "100%", display: "block" }} />
          </div>
          <div style={{ marginTop: 22, textAlign: "center" }}>
            <Slam text="live" at={tRet + 22} size={120} color={TEAL} step={2} />
          </div>
        </div>
      )}
      <Captions k="app" keys={["book", "scan", "ride", "immediately", "never"]} />
      <Audio src={staticFile("film/extra/vo_app.wav")} />
      <Sfx at={0} src="msg_pop" vol={0.2} />
      <Sfx at={tBook - 2} src="sweep" vol={0.2} />
      <Sfx at={tScan - 2} src="scanner" vol={0.18} />
      <Sfx at={tRide - 2} src="lock_success" vol={0.22} />
      <Sfx at={tRet + 14} src="tech_slide" vol={0.25} />
      <Sfx at={tOwn - 4} src="sweep" vol={0.2} />
    </AbsoluteFill>
  );
};

/* ---------- 3. The ending ---------- */
const Logo: React.FC<{ size: number; draw: number }> = ({ size, draw }) => (
  // RAILHOP mark from the team prototype (Railhop_RealMap_IdentityFlow_Prototype.html header)
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <path d="M9 26V12C9 9.8 11.7 8.8 13.1 10.5L22.9 25.5C24.3 27.2 27 26.2 27 24V10" stroke="#16B8A6" strokeWidth={3.2} strokeLinecap="round"
      strokeDasharray={60} strokeDashoffset={60 * (1 - draw)} />
    <circle cx="9" cy="26" r={3.5 * Math.min(1, draw * 3)} fill="#FFFFFF" />
    <circle cx="27" cy="10" r={3.5 * prog(draw, 0.7, 1)} fill="#4C85E8" />
  </svg>
);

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
  const draw = prog(f, tRail, tRail + 22, Easing.inOut(Easing.cubic));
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
      {/* RAILHOP gives them a third way → close the gap, complete the journey */}
      {f >= tRail - 6 && (
        <AbsoluteFill style={{ background: `rgba(8,14,22,${0.78 * card})`, alignItems: "center", justifyContent: "center" }}>
          <Logo size={250} draw={draw} />
          <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 190, color: "#fff", letterSpacing: 10, marginTop: 6,
            opacity: prog(f, tRail + 4, tRail + 16), transform: `translateY(${(1 - prog(f, tRail + 4, tRail + 16)) * 40}px)` }}>RAILHOP</div>
          <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 40, letterSpacing: 6, color: "#cfe9ff", marginTop: 4, opacity: prog(f, tThird, tThird + 8) * (1 - prog(f, tClose - 4, tClose + 2)),
            textTransform: "uppercase", position: "absolute", top: 1240 }}>A third way</div>
          <div style={{ position: "absolute", top: 1240, textAlign: "center" }}>
            <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 46, letterSpacing: 6, color: "#fff", opacity: prog(f, tClose, tClose + 8), textTransform: "uppercase" }}>Close the gap.</div>
            <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 46, letterSpacing: 6, color: YELLOW, marginTop: 8, opacity: prog(f, tComplete, tComplete + 8), textTransform: "uppercase" }}>
              Complete the journey.
            </div>
          </div>
        </AbsoluteFill>
      )}
      {f < tRail - 6 && <Captions k="close" keys={["12", "18", "time", "money"]} />}
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(f, [end - 16, end - 1], [0, 1], clamp) }} />
      <Audio src={staticFile("film/extra/vo_close.wav")} />
      <Sfx at={t12} src="hard_pop" vol={0.2} />
      <Sfx at={tRail} src="deep_impact" vol={0.35} dur={90} />
      <Sfx at={tComplete + 10} src="shockwave" vol={0.2} dur={60} />
    </AbsoluteFill>
  );
};

export const ExtrasNote = RED; // keep the colour import used for future tweaks
