import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { BODY, Finish, HEAD, INK, RED, Sfx, YELLOW, clamp, prog, s, setSfxDuck, useFonts } from "../../kit";
import { Clipping, Pin, QRCard, Tag, Tape, torn } from "./paper";
import { MONTAGE_FRAMES, MONTAGE_FREEZE, MONTAGE_KEY_AT, Montage, MontageSound } from "./Montage";
import { dupOfBig } from "./dedupe";

/* ─────────────────────────── timing ───────────────────────────
   Block = clip 03 (26.1 s, frames 0-782) then clip 04 (10.5 s, frames 783-1097).
   Audio of both clips plays untouched; everything below is picture. */
const B = 783; // clip 04 starts
const MON = B + 315; // student montage starts
export const B03_FRAMES = MON + MONTAGE_FRAMES;
const M = (p: string) => staticFile(`blocks/b03/${p}`);

// words (whisper large-v3-turbo on the source mp4s), [start s, text] — clip 04 times are offset by 26.1 s
const W03: [number, string][] = [
  [0.0, "We"], [0.2, "looked"], [0.42, "at"], [0.66, "the"], [0.8, "data,"], [1.26, "where"], [1.44, "people"], [1.74, "concentrate,"],
  [2.72, "and"], [3.1, "where"], [3.46, "they"], [3.76, "actually"], [4.12, "walk."], [4.98, "The"], [5.58, "East"], [5.84, "Nile"],
  [6.18, "Monorail"], [6.6, "has"], [7.08, "22"], [7.66, "stations"], [8.32, "and"], [8.72, "room"], [9.16, "for"], [9.46, "half"],
  [9.84, "a"], [10.12, "million"], [10.44, "riders"], [10.92, "a"], [11.32, "day."], [11.74, "It"], [11.98, "carries"], [12.36, "about"],
  [12.64, "8,000."], [13.56, "Many"], [13.94, "stations"], [14.56, "sit"], [14.96, "2"], [15.2, "to"], [15.4, "4"], [15.76, "kilometres"],
  [16.36, "from"], [16.84, "the"], [17.0, "places"], [17.4, "people"], [17.78, "need"], [18.08, "most,"], [18.84, "like"],
  [19.14, "universities"], [19.92, "or"], [20.6, "neighbourhoods"], [21.04, "where"], [21.32, "people"], [21.54, "live."], [22.02, "The"],
  [22.28, "distance"], [22.66, "is"], [22.98, "too"], [23.22, "long"], [23.42, "to"], [23.6, "walk,"], [24.16, "and"], [24.46, "too"],
  [24.6, "short"], [24.88, "to"], [25.04, "justify"], [25.42, "a"], [25.64, "car."],
];
const W04: [number, string][] = [
  [0.0, "We"], [0.36, "didn't"], [0.76, "want"], [0.98, "to"], [1.18, "assume"], [1.5, "this,"], [1.94, "so"], [2.22, "we"], [2.44, "asked"],
  [2.82, "students"], [3.38, "at"], [3.84, "our"], [4.02, "university."], [4.82, "So"], [5.06, "the"], [5.24, "students"], [5.66, "we"],
  [5.84, "asked"], [6.28, "either"], [7.04, "live"], [7.6, "in"], [7.68, "these"], [7.94, "areas"], [8.4, "or"], [8.74, "have"],
  [9.14, "the"], [9.36, "problem"], [9.76, "every"], [10.08, "day."],
];
// voice phrases (s, block time) — used for SFX ducking, music ducking and caption hold
const PHRASES: [number, number][] = [
  [0, 1.1], [1.26, 2.38], [2.72, 4.48], [4.98, 11.54], [11.74, 13.34], [13.56, 18.52], [18.84, 21.84], [22.02, 23.96], [24.16, 25.9],
  [26.1, 27.84], [28.04, 30.76], [30.92, 36.4],
];
const WORDS = [...W03.map(([t, w]) => [t, w] as const), ...W04.map(([t, w]) => [t + 26.1, w] as const)];
const at = (word: string, n = 0) => s(WORDS.filter(([, w]) => w.replace(/[,.:]$/, "") === word)[n][0]);

const T = {
  data: at("data"),
  where1: at("where"),
  walkCut: s(2.66),
  wall: s(4.6),
  n22: at("22"),
  half: at("half"),
  about: at("about"),
  k8: at("8,000"),
  many: at("Many"),
  two: at("2"),
  from: at("from"),
  like: at("like"),
  neigh: at("neighbourhoods"),
  distance: s(21.95),
  too1: at("too"),
  walk2: at("walk", 1),
  and2: s(24.06),
  short: at("short"),
  car: at("car"),
  assume: at("assume"),
  so: at("so"),
  students: at("students"),
  univ: at("university"),
  So2: at("So"),
  areas: at("areas"),
  these: at("these"),
  or2: s(26.1 + 8.32),
  every: at("every"),
};

/* ─────────────────────────── helpers ─────────────────────────── */
const GRADE = "contrast(1.1) saturate(1.08) brightness(0.96)";

const At: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

const pop = (f: number, a: number, damping = 12) => spring({ frame: f - a, fps: 30, config: { damping, stiffness: 170, mass: 0.6 } });

/** Letters slam in one by one (Trailer style), driven by an explicit frame. */
const Slam: React.FC<{ f: number; text: string; at: number; size: number; color?: string; stroke?: number; step?: number; style?: React.CSSProperties }> = ({
  f, text, at, size, color = "#fff", stroke = 0, step = 2, style,
}) => (
  <div style={{ display: "flex", whiteSpace: "nowrap", ...style }}>
    {text.split("").map((ch, i) => {
      const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
      return (
        <span key={i} style={{ fontFamily: HEAD, fontSize: size, lineHeight: 0.86, textTransform: "uppercase", color,
          WebkitTextStroke: stroke ? `${stroke}px ${INK}` : undefined, paintOrder: "stroke fill", display: "inline-block",
          opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`,
          textShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
          {ch === " " ? <span style={{ display: "inline-block", width: size * 0.22 }} /> : ch}
        </span>
      );
    })}
  </div>
);

const Flash: React.FC<{ f: number; at: number; dur?: number; o?: number }> = ({ f, at, dur = 6, o = 0.8 }) => {
  const v = interpolate(f, [at, at + 1, at + dur], [0, o, 0], clamp);
  return v > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: v, pointerEvents: "none" }} /> : null;
};

/** Camera layer: the source clip (or its person cut-out) with a punch zoom around his face. */
const Cam: React.FC<{ src: string; zoom: number; ox?: number; oy?: number; person?: boolean }> = ({ src, zoom, ox = 560, oy = 1000, person }) => (
  <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${ox}px ${oy}px`, filter: GRADE }}>
    <OffthreadVideo src={M(src)} muted transparent={person} style={{ width: 1080, height: 1920 }} />
  </AbsoluteFill>
);

/** Screen recording (GIS map / 3D site), full frame with a slow push. */
const Rec: React.FC<{ src: string; from?: number; rate?: number; z0?: number; z1?: number; dur: number; filter?: string }> = ({
  src, from = 0, rate = 1, z0 = 1.0, z1 = 1.06, dur, filter,
}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, dur], [z0, z1], clamp);
  return (
    <AbsoluteFill style={{ background: "#000", transform: `scale(${z})`, filter }}>
      <OffthreadVideo src={M(`rec/${src}`)} startFrom={from} playbackRate={rate} muted style={{ width: 1080, height: 1920, objectFit: "cover" }} />
    </AbsoluteFill>
  );
};

/** A card that drops in (slight rotation settle) and leaves. */
const Drop: React.FC<{ f: number; at: number; out?: number; x: number; y: number; rot?: number; children: React.ReactNode; from?: "left" | "right" | "top" }> = ({
  f, at, out, x, y, rot = 0, children, from = "top",
}) => {
  if (f < at) return null;
  const p = pop(f, at, 13);
  const o = out !== undefined ? prog(f, out, out + 7, Easing.in(Easing.cubic)) : 0;
  if (o >= 1) return null;
  const dx = from === "left" ? -700 : from === "right" ? 700 : 0;
  const dy = from === "top" ? -900 : 0;
  return (
    <At x={x + dx * (1 - p) + dx * o} y={y + dy * (1 - p) + (from === "top" ? 900 * o : 0)}
      style={{ transform: `translate(-50%,-50%) rotate(${rot + (1 - p) * 14}deg) scale(${1.15 - 0.15 * p})` }}>
      {children}
    </At>
  );
};

/* ─────────────────────────── collage wall (no person) ─────────────────────────── */
const WALL_A = T.wall;
const WALL_B = T.n22;
const Wall: React.FC = () => {
  const lf = useCurrentFrame();
  const dur = WALL_B - WALL_A;
  const t = interpolate(lf, [0, dur], [0, 1], clamp);
  const e = t * t * t * (t * (6 * t - 15) + 10); // quintic smooth
  const camY = 0 + 760 * e;
  const camX = -40 + 60 * e;
  const zoom = 1.08 - 0.06 * e;
  const layer = (k: number, children: React.ReactNode) => (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 3300, transform: `translate(${-camX * k}px, ${-camY * k}px)` }}>{children}</div>
  );
  const drop = (a: number, rot = 0) => {
    const p = spring({ frame: lf - a, fps: 30, config: { damping: 13, stiffness: 190, mass: 0.6 } });
    return { opacity: lf < a ? 0 : 1, transform: `rotate(${rot}deg) scale(${1.25 - 0.25 * p})` };
  };
  return (
    <AbsoluteFill style={{ background: "#cfc2a6", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom})` }}>
        {/* far: board texture */}
        {layer(0.6, (
          <>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#d8ccb2,#cbbd9f 50%,#d4c7ab)" }} />
            <Img src={M("collage/crumple_gray.png")} style={{ position: "absolute", left: -200, top: 0, width: 1500, height: 3300, objectFit: "cover", mixBlendMode: "multiply", opacity: 0.38 }} />
            <Img src={M("collage/paper_kraft.png")} style={{ position: "absolute", left: 620, top: 1500, width: 700, transform: "rotate(8deg)", opacity: 0.55 }} />
            <Img src={M("collage/paper_old.png")} style={{ position: "absolute", left: -260, top: 380, width: 760, transform: "rotate(-6deg)", opacity: 0.5 }} />
          </>
        ))}
        {/* mid: pinned items */}
        {layer(1, (
          <>
            {/* GIS print of the line */}
            <div style={{ position: "absolute", left: 70, top: 160, ...drop(0, -2.5) }}>
              <div style={{ background: "#fbf8f1", padding: 16, paddingBottom: 60, boxShadow: "0 22px 30px rgba(0,0,0,0.35), 0 3px 5px rgba(0,0,0,0.25)" }}>
                <Img src={M("rec/map_line_still.png")} style={{ width: 600, height: 960, objectFit: "cover", display: "block" }} />
              </div>
              <Pin style={{ left: 316, top: 26 }} />
            </div>
            <div style={{ position: "absolute", left: 120, top: 1150, ...drop(6) }}>
              <Tag rot={-3}>Cairo Stadium to Justice City</Tag>
            </div>
            {/* 3D monorail polaroid */}
            <div style={{ position: "absolute", left: 640, top: 210, ...drop(4, 5) }}>
              <div style={{ background: "#fbf8f1", padding: 14, paddingBottom: 54, boxShadow: "0 22px 30px rgba(0,0,0,0.35)" }}>
                <Img src={M("rec/monorail_still.png")} style={{ width: 360, height: 440, objectFit: "cover", display: "block" }} />
              </div>
              <Tape w={150} rot={-8} style={{ left: 194, top: 6 }} />
            </div>
            <div style={{ position: "absolute", left: 700, top: 760, ...drop(10) }}>
              <Tag rot={4}>56.5 km</Tag>
            </div>
            {/* Ahram clipping */}
            <div style={{ position: "absolute", left: 470, top: 940, ...drop(12, 3) }}>
              <Clipping img="shots/ahram_22.png" w={560} h={560} seed={7} />
            </div>
            {/* the sentence itself */}
            <div style={{ position: "absolute", left: 50, top: 1560, ...drop(18, -2) }}>
              <Clipping img="shots/ahram_22_quote.png" w={640} seed={12} />
            </div>
            {/* Wikipedia */}
            <div style={{ position: "absolute", left: 60, top: 1960, ...drop(32, -3) }}>
              <Clipping img="shots/wiki_22_quote.png" w={500} seed={11} tape={false} />
              <Pin style={{ left: 250, top: 14 }} color="#e0a800" />
            </div>
            {/* red string */}
            <svg width={1080} height={3300} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
              {(() => {
                const d = "M386 186 C 520 520, 760 700, 750 960 S 420 1500, 360 1580 S 700 1700, 790 1850";
                const L = 1900;
                const p = prog(lf, 8, dur, Easing.inOut(Easing.cubic));
                return (
                  <path d={d} stroke="#b3201a" strokeWidth={4} fill="none" strokeDasharray={L} strokeDashoffset={L * (1 - p)}
                    style={{ filter: "drop-shadow(0 6px 4px rgba(0,0,0,0.3))" }} />
                );
              })()}
            </svg>
            <Pin style={{ left: 750, top: 960 }} />
            <Pin style={{ left: 360, top: 1580 }} color="#1d5bbf" />
          </>
        ))}
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(40,25,5,0.45) 100%)" }} />
    </AbsoluteFill>
  );
};

/* ─────────────────────────── captions ─────────────────────────── */
const KEY = new Set(["data", "concentrate", "walk", "22", "half", "million", "8,000", "2", "4", "kilometres", "universities", "neighbourhoods",
  "long", "short", "car", "assume", "students", "university", "areas", "problem", "every", "day"]);
const Captions: React.FC<{ f: number }> = ({ f }) => {
  let cur = -1;
  for (let i = 0; i < WORDS.length; i++) if (f >= s(WORDS[i][0])) cur = i;
  if (cur < 0) return null;
  const [t, w] = WORDS[cur];
  const ph = PHRASES.find(([a, b]) => t >= a - 0.01 && t < b + 0.01);
  if (ph && f > s(ph[1]) + 3) return null;
  const a = s(t);
  const p = prog(f, a, a + 4, Easing.out(Easing.back(3)));
  const clean = w.replace(/[,.:]$/, "");
  if (dupOfBig(clean, bigText(f))) return null; // the big word already says it
  const key = KEY.has(clean.toLowerCase()) || KEY.has(clean);
  return (
    <At x={540} y={1640}>
      <div style={{ transform: `scale(${0.75 + 0.25 * p})`, fontFamily: BODY, fontWeight: 900, fontSize: 72, letterSpacing: 1, color: key ? YELLOW : "#fff",
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 8px 24px rgba(0,0,0,0.6)", whiteSpace: "nowrap", textTransform: "uppercase" }}>
        {clean}
      </div>
    </At>
  );
};

/* ─────────────────────────── shots ─────────────────────────── */
type Shot = { a: number; b: number; kind: "cam" | "rec" | "wall"; src?: string; from?: number; z0?: number; z1?: number; rate?: number };
const SHOTS: Shot[] = [
  { a: 0, b: T.where1, kind: "cam" },
  { a: T.where1, b: T.walkCut, kind: "rec", src: "map_demand.mp4", from: 0, z0: 1.0, z1: 1.05 },
  { a: T.walkCut, b: WALL_A, kind: "rec", src: "map_walk.mp4", from: 0, z0: 1.0, z1: 1.04 },
  { a: WALL_A, b: WALL_B, kind: "wall" },
  { a: WALL_B, b: T.from + 6, kind: "cam" },
  { a: T.from + 6, b: T.like, kind: "rec", src: "site_monorail.mp4", from: 0, z0: 1.0, z1: 1.05 },
  { a: T.like, b: T.distance, kind: "rec", src: "map_walk.mp4", from: 66, z0: 1.0, z1: 1.08 },
  { a: T.distance, b: T.and2, kind: "rec", src: "site_walker.mp4", from: 36, rate: 2.6, z0: 1.04, z1: 1.0 },
  { a: T.and2, b: T.So2, kind: "cam" },
  { a: T.So2, b: T.or2, kind: "rec", src: "map_demand.mp4", from: 45, z0: 1.02, z1: 1.1 },
  { a: T.or2, b: MON, kind: "cam" },
];
const camOn = (f: number) => SHOTS.some((x) => x.kind === "cam" && f >= x.a && f < x.b);

/** Punch zoom for the presenter shots. */
const camZoom = (f: number) => {
  if (f < B) {
    if (f < T.where1) return 1.14 + 0.06 * prog(f, 0, T.where1, Easing.linear);
    if (f < T.half) return 1.28 + 0.03 * prog(f, T.n22, T.half);
    if (f < T.about) return 1.4 + 0.03 * prog(f, T.half, T.about);
    if (f < T.two) return 1.55 + 0.04 * prog(f, T.about, T.two);
    if (f < T.from + 6) return 1.3 + 0.04 * prog(f, T.two, T.from + 6);
    return 1.22 + 0.08 * prog(f, T.and2, B, Easing.linear);
  }
  if (f < T.so) return 1.18 + 0.04 * prog(f, B, T.so);
  if (f < T.So2) return 1.38 + 0.04 * prog(f, T.so, T.So2);
  return 1.48 + 0.05 * prog(f, T.or2, MON, Easing.linear);
};

/** The big slammed text on screen at frame f (mirrors Behind and WalkerWords below), for caption dedupe. */
const bigText = (f: number): string[] => {
  const out: string[] = [];
  if (camOn(f)) {
    if (f < T.where1 && f >= T.data - 2) out.push("Data");
    if (f >= T.n22 - 2 && f < T.half) out.push("22 Stations");
    if (f >= T.half - 2 && f < T.two - 2) out.push("500,000");
    if (f >= T.about - 4 && f < T.two - 2 && f >= T.k8 - 2) out.push("8,000");
    if (f >= T.two - 2 && f < T.from + 6) out.push("2–4 km");
    if (f >= T.and2 && f < B && f >= T.short - 4) out.push("Too short");
    if (f >= T.and2 && f < B && f >= T.car - 8) out.push("for a car");
    if (f >= B && f < T.so && f >= T.assume - 3) out.push("Assume");
    if (f >= T.students - 2 && f < T.So2) out.push("Students");
    if (f >= T.every - 3 && f < MON) out.push("Every day");
  }
  if (f >= T.too1 - 3 && f < T.and2) out.push("Too long to walk");
  return out;
};

/* ─────────────────────────── big words behind him ─────────────────────────── */
const Behind: React.FC<{ f: number }> = ({ f }) => {
  const showK = f >= T.about - 4 && f < T.two - 2;
  const shrink = prog(f, T.about - 4, T.k8, Easing.inOut(Easing.cubic));
  return (
    <AbsoluteFill style={{ perspective: 1400 }}>
      {f < T.where1 && f >= T.data - 2 && (
        <At x={540} y={520} style={{ transform: "translate(-50%,-50%) rotateY(-18deg)" }}>
          <Slam f={f} text="Data" at={T.data - 2} size={470} color={YELLOW} step={2} />
        </At>
      )}
      {f >= T.n22 - 2 && f < T.half && (
        <>
          <At x={540} y={560} style={{ transform: "translate(-50%,-50%) rotateX(12deg)" }}>
            <Slam f={f} text="22" at={T.n22 - 2} size={860} color={YELLOW} step={3} />
          </At>
          <At x={540} y={140}>
            <Slam f={f} text="Stations" at={at("stations") - 2} size={150} color="#fff" step={1} />
          </At>
        </>
      )}
      {f >= T.half - 2 && f < T.two - 2 && (
        <At x={540} y={interpolate(shrink, [0, 1], [470, 170])}
          style={{ transform: `translate(-50%,-50%) rotateY(${16 * (1 - shrink)}deg) scale(${1 - 0.55 * shrink})`, opacity: 1 - 0.45 * shrink }}>
          <Slam f={f} text="500,000" at={T.half - 2} size={300} color="#fff" step={1} />
        </At>
      )}
      {showK && f >= T.k8 - 2 && (
        <At x={540} y={560} style={{ transform: `translate(-50%,-50%) rotateY(-14deg) translateX(${f < T.k8 + 8 ? (((f * 37) % 7) - 3) * 4 : 0}px)` }}>
          <Slam f={f} text="8,000" at={T.k8 - 2} size={430} color={RED} step={2} />
        </At>
      )}
      {f >= T.two - 2 && f < T.from + 6 && (
        <At x={540} y={330} style={{ transform: "translate(-50%,-50%) rotateX(16deg)" }}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 30 }}>
            <Slam f={f} text="2–4" at={T.two - 2} size={330} color={YELLOW} step={4} />
            <Slam f={f} text="km" at={at("kilometres") - 2} size={330} color="#fff" step={2} />
          </div>
        </At>
      )}
      {f >= T.and2 && f < B && (
        <>
          <At x={540} y={190} style={{ transform: "translate(-50%,-50%) rotateY(18deg)" }}>
            <Slam f={f} text="Too short" at={T.short - 4} size={250} color="#fff" step={1} />
          </At>
          <At x={540} y={420} style={{ transform: "translate(-50%,-50%) rotateY(-18deg)" }}>
            <Slam f={f} text="for a car" at={T.car - 8} size={210} color={YELLOW} step={1} />
          </At>
        </>
      )}
      {f >= B && f < T.so && f >= T.assume - 3 && (
        <At x={540} y={500} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
          <div style={{ position: "relative" }}>
            <Slam f={f} text="Assume" at={T.assume - 3} size={330} color="#fff" step={1} />
            <svg width={1000} height={120} viewBox="0 0 1000 120" style={{ position: "absolute", left: -40, top: 90, overflow: "visible" }}>
              <path d="M10 70 Q 500 40 990 64" stroke={RED} strokeWidth={26} strokeLinecap="round" fill="none"
                strokeDasharray={1000} strokeDashoffset={1000 * (1 - prog(f, T.assume + 8, T.assume + 14))} />
            </svg>
          </div>
        </At>
      )}
      {f >= T.students - 2 && f < T.So2 && (
        <At x={540} y={460} style={{ transform: "translate(-50%,-50%) rotateY(16deg)" }}>
          <Slam f={f} text="Students" at={T.students - 2} size={290} color={YELLOW} step={1} />
        </At>
      )}
      {f >= T.every - 3 && f < MON && (
        <>
          <At x={540} y={250} style={{ transform: "translate(-50%,-50%) rotateX(10deg)" }}>
            <Slam f={f} text="Every" at={T.every - 3} size={330} color="#fff" step={1} />
          </At>
          <At x={540} y={560} style={{ transform: "translate(-50%,-50%) rotateX(10deg)" }}>
            <Slam f={f} text="day" at={at("day", 1) - 2} size={400} color={YELLOW} step={2} />
          </At>
        </>
      )}
    </AbsoluteFill>
  );
};

/** Small data credit on the recordings (ODbL / Esri attribution). */
const Credit: React.FC<{ f: number }> = ({ f }) => {
  const sh = SHOTS.find((x) => x.kind === "rec" && f >= x.a && f < x.b);
  if (!sh) return null;
  const site = sh.src!.startsWith("site_");
  return (
    <div style={{ position: "absolute", right: 28, bottom: 26, fontFamily: BODY, fontWeight: 700, fontSize: 17, letterSpacing: 0.6,
      color: "rgba(255,255,255,0.62)", textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
      {site ? "Imagery Esri World Imagery · Buildings GlobalBuildingAtlas · Track © OpenStreetMap" : "Map data © OpenStreetMap contributors · RAILHOP GIS map"}
    </div>
  );
};

/** Big words on top of the 3D walker (no person to hide behind). */
const WalkerWords: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.too1 - 3 || f >= T.and2) return null;
  return (
    <AbsoluteFill style={{ perspective: 1400 }}>
      <At x={540} y={560} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
        <Slam f={f} text="Too long" at={T.too1 - 3} size={250} color={RED} stroke={0} step={1} />
      </At>
      <At x={540} y={820} style={{ transform: "translate(-50%,-50%) rotateY(-16deg)" }}>
        <Slam f={f} text="to walk" at={T.walk2 - 6} size={210} color="#fff" step={1} />
      </At>
    </AbsoluteFill>
  );
};

/* ─────────────────────────── overlays: source cards ─────────────────────────── */
const Cards: React.FC<{ f: number }> = ({ f }) => (
  <>
    {/* where people concentrate */}
    <Drop f={f} at={T.where1} out={100} x={290} y={1200} rot={-5} from="left">
      <QRCard qr="worldpop" title="People, 100 m grid" source="WorldPop 2020 · CAPMAS census 2018" seed={2} />
    </Drop>
    {/* where they actually walk */}
    <Drop f={f} at={T.walkCut} out={WALL_A + 12} x={790} y={1200} rot={4} from="right">
      <QRCard qr="geofabrik" title="Street network" source="OpenStreetMap · Geofabrik, Egypt" seed={5} />
    </Drop>
    <Drop f={f} at={106} out={WALL_A + 12} x={290} y={1220} rot={-4} from="left">
      <QRCard qr="tfc" title="22,220 interviews" source="Transport for Cairo OD survey" w={390} seed={6} />
    </Drop>
    {/* the wall's source card, in front of the gliding wall */}
    {f < WALL_B && (
      <Drop f={f} at={WALL_A + 24} x={760} y={1250} rot={4} from="top">
        <QRCard qr="ahram_22" title="22 stations, full line" source="Ahram Online, 26 Jun 2026" w={380} seed={4} />
      </Drop>
    )}
    {/* half a million */}
    <Drop f={f} at={T.half + 10} out={T.two - 9} x={830} y={1080} rot={5} from="right">
      <QRCard qr="ahram_500k" title="500,000 a day" source="Al-Ahram Weekly, 26 Mar 2026" w={320} seed={8}
        img="shots/ahram_500k.png" imgH={120} />
    </Drop>
    <Drop f={f} at={T.half + 18} out={T.about - 2} x={540} y={1400} rot={-2} from="left">
      <Strip f={f} at={T.half + 26} img="shots/ahram_500k_quote.png" w={940} iw={927} ih={106} hl={[520, 30, 830, 76]} />
    </Drop>
    {/* 8,000 */}
    <Drop f={f} at={T.k8 + 4} out={T.two - 9} x={250} y={1080} rot={-5} from="left">
      <QRCard qr="masry_8000" title="8,000 a day" source="Al-Masry Al-Youm, 24 Aug 2026" w={320} seed={9}
        img="shots/masry_8000.png" imgH={120} />
    </Drop>
  </>
);

/** A strip of the real article sentence with a highlighter stroke over the key words (hl in image px). */
const Strip: React.FC<{ f: number; at: number; img: string; w: number; iw: number; ih: number; hl: [number, number, number, number] }> = ({ f, at, img, w, iw, ih, hl }) => {
  const k = (w - 28) / iw;
  const p = prog(f, at, at + 10, Easing.inOut(Easing.cubic));
  return (
    <div style={{ position: "relative", width: w, filter: "drop-shadow(0 14px 18px rgba(0,0,0,0.4))" }}>
      <div style={{ position: "relative", background: "#fbf8f1", padding: "16px 14px", clipPath: torn(13, 34, 4) }}>
        <div style={{ position: "relative", width: iw * k, height: ih * k }}>
          <Img src={M(img)} style={{ width: iw * k, height: ih * k, display: "block" }} />
          <div style={{ position: "absolute", left: hl[0] * k, top: hl[1] * k, height: (hl[3] - hl[1]) * k, width: (hl[2] - hl[0]) * k * p,
            background: "rgba(255,210,63,0.75)", mixBlendMode: "multiply", borderRadius: 4 }} />
        </div>
      </div>
      <Tape w={120} rot={-5} style={{ left: 40, top: 10 }} />
    </div>
  );
};

/** Capacity vs riders: a full bar and a red sliver (8,000 / 500,000 = 1.6 %). */
const UseBar: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.k8 + 2 || f >= T.two - 2) return null;
  const p = prog(f, T.k8 + 2, T.k8 + 14);
  const r = prog(f, T.k8 + 10, T.k8 + 20);
  const W = 880;
  return (
    <At x={540} y={1490} style={{ opacity: 1 - prog(f, T.two - 8, T.two - 2) }}>
      <div style={{ position: "relative", width: W, height: 40 }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: 40, width: W * p, border: "4px solid rgba(255,255,255,0.9)", borderRadius: 6, boxSizing: "border-box", boxShadow: "0 8px 24px rgba(0,0,0,0.45)", background: "rgba(10,10,14,0.35)" }} />
        <div style={{ position: "absolute", left: 4, top: 4, height: 32, width: Math.max(0, (W - 8) * 0.016 * r), background: RED, boxShadow: `0 0 18px ${RED}` }} />
        <div style={{ position: "absolute", left: 30, top: -2, height: 44, display: "flex", alignItems: "center", opacity: r, fontFamily: BODY, fontWeight: 900, fontSize: 28, letterSpacing: 2, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,.8)" }}>
          1.6% USED
        </div>
      </div>
    </At>
  );
};

/* ─────────────────────────── sound ─────────────────────────── */
const voSpans = [...PHRASES.map(([a, b]) => [s(a), s(b)] as const), [MON, MON + MONTAGE_FREEZE] as const];
const inVo = (f: number, pre = 2, post = 2) => voSpans.some(([a, b]) => f >= a - pre && f <= b + post);
setSfxDuck((f) => (inVo(f) ? 0.3 : 1));
const MUSIC_START = 37.5; // where the trailer's bed leaves off (preview only; the film bed is laid at merge)
const musicVol = (f: number) => {
  const base = inVo(f, 8, 6) ? 0.085 : 0.38;
  return base * interpolate(f, [0, 8], [0, 1], clamp) * interpolate(f, [B03_FRAMES - 12, B03_FRAMES - 1], [1, 0], clamp);
};

const Sound: React.FC<{ withMusic: boolean; mute: boolean }> = ({ withMusic, mute }) => (
  <>
    {withMusic && <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={s(MUSIC_START)} volume={musicVol} />}
    {!mute && <Audio src={M("oncam03.mp4")} volume={1} />}
    {!mute && (
      <Sequence from={B} layout="none">
        <Audio src={M("oncam04.mp4")} volume={1} />
      </Sequence>
    )}
    {/* transitions sit in the gaps between phrases */}
    <Sfx at={T.data - 4} src="glitch_text" vol={0.35} dur={20} />
    <Sfx at={T.where1 - 4} src="whoosh_fast" vol={0.42} />
    <Sfx at={T.where1 + 1} src="shutter" vol={0.6} />
    <Sfx at={T.walkCut - 3} src="swipe_zoom" vol={0.52} />
    <Sfx at={T.walkCut + 1} src="shutter" vol={0.6} />
    <Sfx at={107} src="shutter" vol={0.6} />
    <Sfx at={WALL_A - 3} src="whoosh_cine" vol={0.5} />
    <Sfx at={WALL_A} src="shutter" vol={0.8} />
    <Sfx at={WALL_A + 12} src="shutter" vol={0.6} />
    <Sfx at={WALL_A + 25} src="shutter" vol={0.6} />
    <Sfx at={T.n22 - 2} src="hard_pop" vol={0.3} />
    <Sfx at={T.half - 2} src="whoosh_fast" vol={0.42} />
    <Sfx at={T.half + 12} src="shutter" vol={0.6} />
    <Sfx at={s(11.56)} src="deep_impact" vol={0.45} />
    <Sfx at={T.k8 - 2} src="glitch_break" vol={0.3} />
    <Sfx at={T.k8 + 6} src="shutter" vol={0.6} />
    <Sfx at={s(13.36)} src="whoosh_fast" vol={0.54} />
    <Sfx at={T.two - 2} src="hard_pop" vol={0.3} />
    <Sfx at={T.from + 4} src="tech_slide" vol={0.48} />
    <Sfx at={s(18.55)} src="sweep" vol={0.5} />
    <Sfx at={T.distance - 3} src="whoosh_cine" vol={0.5} />
    <Sfx at={T.distance} src="heartbeat" vol={0.36} dur={50} />
    <Sfx at={s(23.97)} src="whoosh_fast" vol={0.54} />
    <Sfx at={T.car - 6} src="car_horn" vol={0.21} dur={25} />
    <Sfx at={s(25.92)} src="zoom_impact" vol={0.48} />
    <Sfx at={s(27.86)} src="glitch_break" vol={0.45} />
    <Sfx at={T.students - 2} src="hard_pop" vol={0.3} />
    <Sfx at={s(30.78)} src="whoosh_cine" vol={0.5} />
    <Sfx at={T.or2 - 2} src="whoosh_fast" vol={0.42} />
    <Sfx at={T.every - 3} src="hard_pop" vol={0.3} />
    {!mute && (
      <Sequence from={MON} layout="none">
        <MontageSound />
      </Sequence>
    )}
    <Sfx at={MON - 4} src="trailer_whoosh_impact" vol={0.48} dur={60} />
    {[12, 22, 30, 40, 50, 60, 68, 76, 84, 92].map((k) => (
      <Sfx key={k} at={MON + k} src="shutter" vol={0.5} dur={12} />
    ))}
    <Sfx at={MON + MONTAGE_KEY_AT - 6} src="whoosh_cine" vol={0.5} />
    <Sfx at={MON + MONTAGE_FREEZE} src="shutter" vol={0.9} />
    <Sfx at={MON + MONTAGE_FREEZE} src="deep_impact" vol={0.4} />
  </>
);

/* ─────────────────────────── composition ─────────────────────────── */
export const BlockB03: React.FC<{ withMusic?: boolean; bedOnly?: boolean }> = ({ withMusic = false, bedOnly = false }) => {
  useFonts();
  const f = useCurrentFrame();
  const z = camZoom(f);
  const cam = camOn(f);
  const in03 = cam && f < B;
  const in04 = cam && f >= B;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* presenter: plate, words behind, cut-out on top */}
      {in03 && <Cam src="oncam03.mp4" zoom={z} />}
      <Sequence from={B} layout="none">{in04 && <Cam src="oncam04.mp4" zoom={z} />}</Sequence>
      {cam && <Behind f={f} />}
      {in03 && <Cam src="oncam03_person.webm" zoom={z} person />}
      <Sequence from={B} layout="none">{in04 && <Cam src="oncam04_person.webm" zoom={z} person />}</Sequence>

      {/* B-roll: recordings and the collage wall */}
      {SHOTS.filter((x) => x.kind !== "cam").map((x, i) => (
        <Sequence key={i} from={x.a} durationInFrames={x.b - x.a}>
          {x.kind === "wall" ? <Wall /> : <Rec src={x.src!} from={x.from} rate={x.rate} z0={x.z0} z1={x.z1} dur={x.b - x.a} />}
        </Sequence>
      ))}
      <Credit f={f} />
      <WalkerWords f={f} />
      <Cards f={f} />
      <UseBar f={f} />

      <Flash f={f} at={T.n22 - 1} dur={6} o={0.7} />
      <Flash f={f} at={WALL_A} dur={5} o={0.5} />
      <Flash f={f} at={T.distance} dur={5} o={0.5} />
      <Flash f={f} at={B} dur={6} o={0.4} />

      <Sequence from={MON}>
        <Montage />
      </Sequence>
      <Flash f={f} at={MON} dur={6} o={0.6} />

      {f < MON && <Captions f={f} />}
      <Finish />
      <Sound withMusic={withMusic} mute={bedOnly} />
    </AbsoluteFill>
  );
};
