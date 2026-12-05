import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Station } from "./Station";
import { BODY, HEAD, INK, RED, Sfx, YELLOW, clamp, prog, useFonts } from "../kit";
import RES from "../../public/film/intro/resources.json";

/**
 * The film's opening (before the trailer):
 * 1. the drawn monorail station with the team stickers (Station.tsx, as in the old team outro),
 * 2. a paper wall slides up: "Every source · data · algorithm · paper has a QR code in this film",
 * 3. a fast camera glance across every reference used in the film: torn index cards in columns of 8, each with its QR.
 * Music: a calm stretch of deep_urban_vocalgap.mp3, low, fading to silence before the trailer's own music starts.
 */
type Res = { id: string; k: string; t: string; s: string; u: string };
// only references with a working public link are on the wall
const ALL = (RES as Res[]).filter((r) => r.u);
/** The three key references, featured big and one at a time before the fast scan. */
type Feat = { u: string; head: string; title: string; cite: string; link: string };
const FEATS: Feat[] = [
  { u: "https://doi.org/10.1287/opre.12.3.450", head: "p-median", title: "Hakimi 1964",
    cite: "S. L. Hakimi · Optimum Locations of Switching Centers and the Absolute Centers and Medians of a Graph · Operations Research 12(3):450-459", link: "doi.org/10.1287/opre.12.3.450" },
  { u: "https://doi.org/10.4153/CJM-1957-024-0", head: "Min-cost flow", title: "Ford & Fulkerson 1957",
    cite: "L. R. Ford Jr. & D. R. Fulkerson · A Simple Algorithm for Finding Maximal Network Flows and an Application to the Hitchcock Problem · Canadian Journal of Mathematics 9:210-218", link: "doi.org/10.4153/CJM-1957-024-0" },
  { u: "https://data.transportforcairo.com/catalogue/#/dataset/178", head: "22,220 trips", title: "Transport for Cairo OD survey",
    cite: "Origin-destination intercept survey · 22,220 interviews, Feb 2021 - Nov 2024 · Transport for Cairo · CC BY-NC 4.0", link: "data.transportforcairo.com/catalogue/#/dataset/178" },
];
const FEAT_RES = FEATS.map((ft) => ALL.find((r) => r.u === ft.u) as Res);
// the rest go into the columns of 8
const LIST = ALL.filter((r) => !FEATS.some((ft) => ft.u === r.u));

const M = (p: string) => staticFile(`film/intro/${p}`);
const TEAL = "#16B8A6";

// timeline (frames @30 fps)
const ST_END = 112; // station scene
const WALL_A = 94; // the paper wall slides up over the station
const WALL_B = 114;
const ROW = [118, 134, 152, 168, 186]; // statement strips (slower; full statement holds ~1 s)
const STICK = 198; // the real QR sticker
const FEAT_A = 236; // three key references, one at a time: 14-frame move + 40-frame slow drift each
const FEAT_MOVE = 14;
const FEAT_HOLD = 40;
const featAt = (k: number) => FEAT_A + k * (FEAT_MOVE + FEAT_HOLD);
const PAN_A = featAt(3); // camera glance across the rest of the cards
const PAN_B = PAN_A + 118;
export const INTRO_FRAMES = PAN_B + 10;
const MUSIC_FROM = 76; // s into the track: the quiet breakdown

// resource wall geometry (wall coordinates)
const FEAT_X = [1620, 2700, 3780]; // centres of the featured cards (wall x)
const COL0 = 4400;
const PITCH_X = 480;
const CARD_W = 440;
const CARD_H = 212;
const PITCH_Y = 236;
const TOP = 70;
const PER_COL = 8;
const NCOL = Math.ceil(LIST.length / PER_COL);
const WALL_R = COL0 + (NCOL - 1) * PITCH_X + CARD_W + 70;
const Z_END = 0.92;
const CX_END = WALL_R - 540 / Z_END;

const rnd = (i: number) => {
  const x = Math.sin(i * 91.17 + 7.3) * 43758.5453;
  return x - Math.floor(x);
};

/** Deterministic jagged edge as a CSS polygon (torn paper on all four sides). */
const torn = (seed: number, teeth = 26, depth = 1.6) => {
  const r = (i: number) => {
    const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const top: string[] = [];
  const right: string[] = [];
  const bot: string[] = [];
  const left: string[] = [];
  for (let i = 0; i <= teeth; i++) {
    const x = (i / teeth) * 100;
    top.push(`${x.toFixed(2)}% ${(r(i) * depth).toFixed(2)}%`);
    bot.push(`${(100 - x).toFixed(2)}% ${(100 - r(i + 50) * depth).toFixed(2)}%`);
  }
  for (let i = 1; i < 10; i++) {
    right.push(`${(100 - r(i + 90) * depth * 0.5).toFixed(2)}% ${i * 10}%`);
    left.push(`${(r(i + 130) * depth * 0.5).toFixed(2)}% ${100 - i * 10}%`);
  }
  return `polygon(${[...top, ...right, ...bot, ...left].join(",")})`;
};

const Tape: React.FC<{ w?: number; rot?: number; style?: React.CSSProperties }> = ({ w = 120, rot = -4, style }) => (
  <div
    style={{
      position: "absolute",
      width: w,
      height: 36,
      background: "linear-gradient(180deg, rgba(244,236,210,0.86), rgba(226,214,182,0.8))",
      boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
      transform: `translate(-50%,-50%) rotate(${rot}deg)`,
      clipPath:
        "polygon(2% 8%,6% 0,12% 6%,20% 1%,30% 5%,42% 0,55% 4%,68% 0,80% 5%,90% 1%,98% 6%,100% 50%,97% 94%,90% 100%,78% 95%,66% 100%,52% 96%,40% 100%,28% 95%,16% 100%,6% 95%,0 90%,1% 50%)",
      ...style,
    }}
  />
);

const Pin: React.FC<{ color?: string; size?: number; style?: React.CSSProperties }> = ({ color = "#c8261e", size = 30, style }) => (
  <div style={{ position: "absolute", width: size, height: size, transform: "translate(-50%,-50%)", ...style }}>
    <div style={{ position: "absolute", left: size * 0.3, top: size * 0.42, width: size * 0.9, height: size * 0.9, borderRadius: "50%", background: "rgba(0,0,0,0.3)", filter: "blur(4px)" }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: `radial-gradient(circle at 35% 30%, #ffffffaa 0 12%, ${color} 36%, #5a0d08 100%)`, boxShadow: "inset -3px -4px 6px rgba(0,0,0,0.35)" }} />
  </div>
);

const KIND: Record<string, { bg: string; fg: string; label: string }> = {
  NEWS: { bg: RED, fg: "#fff", label: "News" },
  DATA: { bg: TEAL, fg: "#fff", label: "Data" },
  PAPER: { bg: YELLOW, fg: INK, label: "Paper" },
  METHOD: { bg: INK, fg: YELLOW, label: "Algorithm" },
  MODEL: { bg: "#4C85E8", fg: "#fff", label: "Model · business" },
};

/** One reference: a torn index card with its QR, a short title and the source. */
const ResCard: React.FC<{ r: Res; i: number }> = ({ r, i }) => {
  const kd = KIND[r.k] ?? KIND.DATA;
  const QR = 172;
  return (
    <div style={{ position: "relative", width: CARD_W, height: CARD_H, filter: "drop-shadow(0 14px 16px rgba(0,0,0,0.36)) drop-shadow(0 2px 3px rgba(0,0,0,0.25))" }}>
      <div style={{ position: "absolute", inset: 0, background: i % 3 === 1 ? "#efe6d2" : "#f5efe2", clipPath: torn(i + 3, 20, 1.4), overflow: "hidden" }}>
        <Img src={M(i % 2 ? "paper_old.png" : "paper_kraft.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: i % 2 ? 0.45 : 0.22, mixBlendMode: "multiply" }} />
        <div style={{ position: "absolute", left: 16, top: 20, width: QR, height: QR, background: "#fbf8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.18)" }}>
          {r.u ? (
            <Img src={M(`qr/${r.id}.png`)} style={{ width: QR, height: QR, display: "block" }} />
          ) : (
            <div style={{ position: "absolute", inset: 12, border: "3px dashed #a8987c", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
              fontFamily: BODY, fontWeight: 900, fontSize: 18, letterSpacing: 1.5, color: "#8a7a60", textTransform: "uppercase", lineHeight: 1.25 }}>
              No public link
            </div>
          )}
        </div>
        <div style={{ position: "absolute", left: 16 + QR + 16, right: 14, top: 22 }}>
          <div style={{ display: "inline-block", background: kd.bg, color: kd.fg, fontFamily: BODY, fontWeight: 900, fontSize: 14, letterSpacing: 2, padding: "4px 9px 3px", textTransform: "uppercase" }}>
            {kd.label}
          </div>
          <div style={{ fontFamily: HEAD, fontSize: r.t.length > 24 ? 29 : 33, lineHeight: 1.02, color: INK, textTransform: "uppercase", marginTop: 9 }}>{r.t}</div>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 15, letterSpacing: 0.8, marginTop: 8, color: "#6b5d48", textTransform: "uppercase", lineHeight: 1.25 }}>{r.s}</div>
        </div>
      </div>
      {i % 3 === 0 ? <Pin style={{ left: CARD_W - 34 - 20 * rnd(i + 9), top: 16 }} color={i % 2 ? "#2a62c9" : "#c8261e"} /> : <Tape w={110} rot={i % 2 ? 5 : -6} style={{ left: CARD_W * (0.3 + 0.4 * rnd(i)), top: 4 }} />}
    </div>
  );
};

/** Letters slam in one by one (the trailer's big-word treatment), printed on a torn paper strip. */
const Strip: React.FC<{ text: string; at: number; size: number; bg: string; fg: string; rot?: number; seed?: number; pad?: number }> = ({ text, at, size, bg, fg, rot = 0, seed = 1, pad }) => {
  const f = useCurrentFrame();
  const p = prog(f, at - 2, at + 8, Easing.out(Easing.back(1.6)));
  if (f < at - 2) return null;
  const px = pad ?? size * 0.28;
  return (
    <div style={{ position: "relative", display: "inline-block", transform: `rotate(${rot + (1 - p) * -8}deg) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 2.5),
      filter: "drop-shadow(0 16px 18px rgba(0,0,0,0.38)) drop-shadow(0 2px 3px rgba(0,0,0,0.25))" }}>
      <div style={{ position: "relative", background: bg, clipPath: torn(seed, 30, 4), padding: `${size * 0.16}px ${px}px ${size * 0.1}px`, overflow: "hidden" }}>
        <Img src={M("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: bg === INK ? 0.12 : 0.4, mixBlendMode: bg === INK ? "screen" : "multiply" }} />
        <div style={{ position: "relative", display: "flex", whiteSpace: "nowrap" }}>
          {text.split("").map((ch, i) => {
            const q = prog(f, at + i, at + i + 7, Easing.out(Easing.back(1.8)));
            return (
              <span key={i} style={{ fontFamily: HEAD, fontSize: size, lineHeight: 0.92, textTransform: "uppercase", color: fg, display: "inline-block",
                opacity: q > 0 ? 1 : 0, transform: `translateY(${(1 - q) * size * 0.45}px) scale(${1.4 - 0.4 * q})` }}>
                {ch === " " ? " " : ch}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** A key reference, big: header strip, citation and a large QR. */
const FeatureCard: React.FC<{ ft: Feat; r: Res; k: number; x: number }> = ({ ft, r, k, x }) => {
  const kd = KIND[r.k] ?? KIND.DATA;
  const W = 860;
  const QR = 440;
  const at = featAt(k) + FEAT_MOVE - 4;
  return (
    <>
      <div style={{ position: "absolute", left: x - W / 2, top: 470, width: W, transform: `rotate(${k === 1 ? 1.2 : -1.2}deg)`,
        filter: "drop-shadow(0 26px 30px rgba(0,0,0,0.42)) drop-shadow(0 4px 5px rgba(0,0,0,0.28))" }}>
        <div style={{ position: "relative", background: "#f5efe2", clipPath: torn(200 + k, 30, 1.0), padding: "70px 56px 48px", overflow: "hidden" }}>
          <Img src={M("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.45, mixBlendMode: "multiply" }} />
          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{ background: kd.bg, color: kd.fg, fontFamily: BODY, fontWeight: 900, fontSize: 24, letterSpacing: 3, padding: "6px 14px 5px", textTransform: "uppercase" }}>{kd.label}</div>
              <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 24, letterSpacing: 3, color: "#6b5d48", textTransform: "uppercase" }}>Key reference {k + 1} / 3</div>
            </div>
            <div style={{ fontFamily: HEAD, fontSize: ft.title.length > 22 ? 76 : 92, lineHeight: 1, color: INK, textTransform: "uppercase", marginTop: 22 }}>{ft.title}</div>
            <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 30, lineHeight: 1.32, color: "#3b3226", marginTop: 18 }}>{ft.cite}</div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 34 }}>
              <div style={{ background: "#fbf8f0", padding: 14, boxShadow: "0 2px 6px rgba(0,0,0,0.2)" }}>
                <Img src={M(`qr/${r.id}.png`)} style={{ width: QR, height: QR, display: "block" }} />
              </div>
            </div>
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 26, letterSpacing: 0.5, color: "#6b5d48", textAlign: "center", marginTop: 18 }}>{ft.link}</div>
          </div>
        </div>
        <Tape w={170} rot={-5} style={{ left: 120, top: 10 }} />
        <Tape w={170} rot={6} style={{ left: W - 120, top: 10 }} />
      </div>
      <Center x={x} y={400}><Strip text={ft.head} at={at} size={150} bg={YELLOW} fg={INK} rot={k === 1 ? -2 : 2} seed={300 + k} /></Center>
    </>
  );
};

const Center: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)" }}>{children}</div>
);

/** Camera on the wall: [center x, zoom]. */
const ease = Easing.inOut(Easing.cubic);
const cam = (f: number): [number, number] => {
  if (f < FEAT_A) return [540 + 40 * prog(f, WALL_B, FEAT_A, (x) => x), 1];
  if (f < PAN_A) {
    const k = Math.min(2, Math.floor((f - FEAT_A) / (FEAT_MOVE + FEAT_HOLD)));
    const a = featAt(k);
    const prevX = k === 0 ? 580 : FEAT_X[k - 1] + 40;
    const prevZ = k === 0 ? 1 : 1.05;
    if (f < a + FEAT_MOVE) {
      const t = prog(f, a, a + FEAT_MOVE, ease);
      return [prevX + (FEAT_X[k] - 40 - prevX) * t, prevZ + (1 - prevZ) * t];
    }
    const t = prog(f, a + FEAT_MOVE, a + FEAT_MOVE + FEAT_HOLD, (x) => x);
    return [FEAT_X[k] - 40 + 80 * t, 1 + 0.05 * t];
  }
  const x0 = FEAT_X[2] + 40;
  const t = prog(f, PAN_A, PAN_B, Easing.bezier(0.42, 0, 0.5, 1));
  const cx = x0 + (CX_END - x0) * t;
  const z = 1.05 - (1.05 - Z_END) * prog(f, PAN_A, PAN_A + 30, ease) - 0.05 * Math.sin(Math.PI * t);
  return [cx, z];
};
const layer = (cx: number, z: number, k: number) => `translate(540px,960px) scale(${z}) translate(${-(540 + (cx - 540) * k)}px,-960px)`;

const Wall: React.FC = () => {
  const f = useCurrentFrame();
  const [cx, z] = cam(f);
  const [cxp] = cam(f - 1);
  const vel = Math.abs(cx - cxp) * z;
  const blur = 0; // no motion blur: every card stays crisp (scannable) on a paused frame
  const t = prog(f, PAN_A, PAN_B, Easing.bezier(0.42, 0, 0.5, 1));
  const tilt = -5 * Math.sin(Math.PI * t);
  return (
    <AbsoluteFill style={{ background: "#cdbfa6", overflow: "hidden", perspective: 2200 }}>
      <AbsoluteFill style={{ transform: `rotateY(${tilt}deg)`, transformStyle: "preserve-3d" }}>
        {/* back: the board texture and old sheets, slower (parallax) */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: layer(cx, z, 0.82) }}>
          <div style={{ position: "absolute", left: -1400, top: -900, width: 10400, height: 3800, background: "#d6c8ae" }} />
          <div style={{ position: "absolute", left: -1400, top: -900, width: 10400, height: 3800, backgroundImage: `url(${M("crumple_gray.png")})`, backgroundSize: "1400px 933px", backgroundPosition: "1400px 900px", mixBlendMode: "soft-light", opacity: 1 }} />
          <div style={{ position: "absolute", left: -1400, top: -900, width: 10400, height: 3800, backgroundImage: `url(${M("crumple_gray.png")})`, backgroundSize: "2300px 1533px", backgroundPosition: "400px 300px", mixBlendMode: "multiply", opacity: 0.18 }} />
          {[[120, 300, -8], [880, 1650, 6], [1700, 300, -5], [2500, 1650, 7], [3200, 250, -6], [3900, 1700, 5], [4700, 300, -7], [5600, 1500, 6], [6500, 400, -5], [7300, 1600, 7]].map(([x, y, r], i) => (
            <Img key={i} src={M(i % 2 ? "paper_kraft.png" : "paper_old.png")} style={{ position: "absolute", left: x - 400, top: y - 260, width: 800, transform: `rotate(${r}deg)`, opacity: 0.4, filter: "drop-shadow(0 10px 12px rgba(0,0,0,.2))" }} />
          ))}
        </div>

        {/* main layer: the statement, then the reference cards */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: layer(cx, z, 1), filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
          <Center x={540} y={560}><Strip text="Every source" at={ROW[0]} size={132} bg="#f7f2e6" fg={INK} rot={-3} seed={11} /></Center>
          <Center x={540} y={760}>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <Strip text="Data" at={ROW[1]} size={84} bg={YELLOW} fg={INK} rot={2} seed={21} />
              <Strip text="Algorithm" at={ROW[1] + 5} size={84} bg={YELLOW} fg={INK} rot={-2} seed={22} />
              <Strip text="Paper" at={ROW[1] + 10} size={84} bg={YELLOW} fg={INK} rot={3} seed={23} />
            </div>
          </Center>
          <Center x={360} y={935}><Strip text="has a" at={ROW[2]} size={104} bg={INK} fg="#fff" rot={2} seed={31} /></Center>
          <Center x={520} y={1130}><Strip text="QR code" at={ROW[3]} size={236} bg={YELLOW} fg={INK} rot={-2.5} seed={41} /></Center>
          <Center x={560} y={1345}><Strip text="in this film" at={ROW[4]} size={106} bg="#f7f2e6" fg={INK} rot={1.5} seed={51} /></Center>
          {/* a real QR (the RAILHOP code) taped on like a sticker */}
          {f >= STICK && (
            <div style={{ position: "absolute", left: 745, top: 925, transform: `translate(-50%,-50%) rotate(${9 - 6 * (1 - prog(f, STICK, STICK + 8, Easing.out(Easing.back(2))))}deg) scale(${0.5 + 0.5 * prog(f, STICK, STICK + 8, Easing.out(Easing.back(2)))})`,
              filter: "drop-shadow(0 14px 16px rgba(0,0,0,0.4))" }}>
              <div style={{ background: "#fff", padding: 14, clipPath: torn(61, 16, 1.2) }}>
                <Img src={M("qr_repo.png")} style={{ width: 160, height: 160, display: "block" }} />
              </div>
              <Tape w={110} rot={-12} style={{ left: 94, top: 4 }} />
            </div>
          )}

          {FEATS.map((ft, k) => <FeatureCard key={ft.u} ft={ft} r={FEAT_RES[k]} k={k} x={FEAT_X[k]} />)}

          {LIST.map((r, i) => {
            const c = Math.floor(i / PER_COL);
            const row = i % PER_COL;
            const x = COL0 + c * PITCH_X + (rnd(i * 3) - 0.5) * 18;
            const y = TOP + row * PITCH_Y + (rnd(i * 5 + 1) - 0.5) * 12 + (c % 2 ? 14 : 0);
            // paper flutters a little as the camera rushes past
            const sx = (x + CARD_W / 2 - cx) * z;
            const flutter = Math.min(1, vel / 30) * Math.sin(f * 0.9 + i) * 1.2 * Math.exp(-Math.abs(sx) / 900);
            const rot = (rnd(i * 7 + 2) - 0.5) * 3.2 + flutter;
            return (
              <div key={r.id} style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg)` }}>
                <ResCard r={r} i={i} />
              </div>
            );
          })}
        </div>

        {/* foreground: out-of-focus scraps, faster (parallax) */}
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: layer(cx, z, 1.3), filter: "blur(5px)", opacity: 0.9 }}>
          {[[1150, -40, 14], [2150, 1990, -10], [3250, -70, 8], [4300, 1990, -12], [5100, -30, 10], [5900, 1960, -8], [6800, -50, 12], [7600, 1980, -10]].map(([x, y, r], i) => (
            <div key={i} style={{ position: "absolute", left: x - 230, top: y - 110, width: 460, height: 220, transform: `rotate(${r}deg)`, filter: "drop-shadow(0 20px 20px rgba(0,0,0,0.35))" }}>
              <div style={{ position: "absolute", inset: 0, background: i % 2 ? "#b9a27a" : "#e9dfc9", clipPath: torn(80 + i, 18, 6) }} />
            </div>
          ))}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(255,240,215,0.10) 0%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.34) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

const musicVol = (f: number) => 0.2 * interpolate(f, [0, 20], [0, 1], clamp) * interpolate(f, [INTRO_FRAMES - 16, INTRO_FRAMES - 1], [1, 0], clamp);

export const Intro: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const fadeIn = interpolate(f, [0, 8], [1, 0], clamp);
  const fadeOut = interpolate(f, [INTRO_FRAMES - 8, INTRO_FRAMES - 1], [0, 1], clamp);
  const wp = prog(f, WALL_A, WALL_B, Easing.bezier(0.6, 0, 0.2, 1));
  const wallTop = 1990 * (1 - wp) - 70;
  // jagged top edge of the wall sheet as it slides up over the station
  const edge = Array.from({ length: 41 }, (_, i) => `${(i / 40) * 100}% ${(20 + rnd(i + 300) * 50).toFixed(1)}px`).join(",");
  return (
    <AbsoluteFill style={{ background: "#0a0d12" }}>
      {f < WALL_B + 1 && (
        <AbsoluteFill style={{ transform: `translateY(${-260 * wp}px)` }}>
          <Sequence durationInFrames={ST_END} layout="none">
            <Station />
          </Sequence>
          <AbsoluteFill style={{ background: "#000", opacity: 0.45 * wp }} />
        </AbsoluteFill>
      )}
      {f >= WALL_A && (
        <div style={{ position: "absolute", left: 0, top: wallTop, width: 1080, height: 1920 + 70, clipPath: `polygon(${edge},100% 100%,0 100%)`,
          filter: wp < 1 ? "drop-shadow(0 -18px 22px rgba(0,0,0,0.45))" : undefined }}>
          <div style={{ position: "absolute", left: 0, top: 70, width: 1080, height: 1920 }}>
            <Wall />
          </div>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 70, background: "#d6c8ae" }} />
        </div>
      )}
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(fadeIn, fadeOut), pointerEvents: "none" }} />

      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={MUSIC_FROM * 30} volume={musicVol} />
      <Sfx at={WALL_A - 2} src="whoosh_fast" vol={0.5} />
      <Sfx at={WALL_B - 2} src="bass_hit" vol={0.35} />
      <Sfx at={ROW[0]} src="hard_pop" vol={0.3} />
      <Sfx at={ROW[1]} src="tick_single" vol={0.35} />
      <Sfx at={ROW[1] + 5} src="tick_single" vol={0.3} />
      <Sfx at={ROW[1] + 10} src="tick_single" vol={0.3} />
      <Sfx at={ROW[2]} src="hard_pop" vol={0.28} />
      <Sfx at={ROW[3] - 1} src="zoom_impact" vol={0.45} />
      <Sfx at={ROW[4]} src="hard_pop" vol={0.28} />
      <Sfx at={STICK} src="shutter" vol={0.4} />
      {FEATS.map((ft, k) => (
        <React.Fragment key={ft.u}>
          <Sfx at={featAt(k) - 2} src="whoosh_fast" vol={0.4} />
          <Sfx at={featAt(k) + FEAT_MOVE - 2} src="shutter" vol={0.35} />
          <Sfx at={featAt(k) + FEAT_MOVE + 2} src="hard_pop" vol={0.25} />
        </React.Fragment>
      ))}
      <Sfx at={PAN_A - 4} src="whoosh_cine" vol={0.5} />
      <Sfx at={PAN_A + 6} src="swipe_zoom" vol={0.3} />
      <Sfx at={PAN_A + 18} src="tick_fast" vol={0.18} dur={PAN_B - PAN_A - 30} />
      <Sfx at={PAN_B - 14} src="sweep" vol={0.25} />
      <Sfx at={PAN_B - 2} src="tick_single" vol={0.3} />
    </AbsoluteFill>
  );
};
