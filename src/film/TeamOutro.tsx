import React from "react";
import { AbsoluteFill, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Station } from "./Station";
import { BODY, INK, Sfx, YELLOW, clamp, prog, useFonts } from "../kit";

/**
 * Team outro: the four CS members in a split screen (silent talking clips + their sticker sprites),
 * then Ahmed (business) squeezes in from the middle and makes himself a space. Ends on the QR note.
 */
// station scene (0–STATION_END), scroll down (G0 → G0+30), then the team grid + end card on its own timeline
const G0 = 90;
const STATION_END = 120;
const GRID_FRAMES = 325;
export const TEAM_FRAMES = G0 + GRID_FRAMES;
// end-card links (real QR images in public/team/). Add the live site here once known: { label, text, qr }
const LINKS: { label: string; text: string; qr: string }[] = [
  { label: "The code", text: "github.com/khalidstark/railhop", qr: "team/qr_repo.png" },
];
const TEAL = "#16B8A6";

type Member = { id: string; name: string; role: string; sprite: string; spriteFrames: number; spriteH: number };
const CS: Member[] = [
  { id: "rushdy", name: "Rushdy", role: "CS", sprite: "Rushdy", spriteFrames: 52, spriteH: 330 },
  { id: "lamar", name: "Lamar", role: "CS", sprite: "Lamar", spriteFrames: 50, spriteH: 380 },
  { id: "khalid", name: "Khalid", role: "CS", sprite: "Khalid", spriteFrames: 100, spriteH: 380 },
  { id: "mena", name: "Mena", role: "CS", sprite: "Mena", spriteFrames: 98, spriteH: 380 },
];
const AHMED: Member = { id: "ahmed", name: "Ahmed", role: "Business", sprite: "Ahmed", spriteFrames: 73, spriteH: 400 };

const AHMED_IN = 64; // he starts squeezing in (grid timeline)
const NOTE_IN = 175; // the QR note card (grid timeline)

type Rect = { x: number; y: number; w: number; h: number; r: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lr = (A: Rect, B: Rect, t: number): Rect => ({ x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), w: lerp(A.w, B.w, t), h: lerp(A.h, B.h, t), r: lerp(A.r, B.r, t) });

// 2×2 grid under the title, then pushed out to the corners to open the middle
const TOP = 250;
const GAP = 12;
const PW = (1080 - 3 * GAP) / 2;
const PH = 680;
const GRID: Rect[] = [
  { x: GAP, y: TOP, w: PW, h: PH, r: 0 },
  { x: GAP * 2 + PW, y: TOP, w: PW, h: PH, r: 0 },
  { x: GAP, y: TOP + PH + GAP, w: PW, h: PH, r: 0 },
  { x: GAP * 2 + PW, y: TOP + PH + GAP, w: PW, h: PH, r: 0 },
];
const PUSHED: Rect[] = [
  { x: 14, y: TOP - 40, w: 420, h: 600, r: -4 },
  { x: 646, y: TOP - 40, w: 420, h: 600, r: 4 },
  { x: 14, y: TOP + 830, w: 420, h: 600, r: 3 },
  { x: 646, y: TOP + 830, w: 420, h: 600, r: -3 },
];
const CENTER: Rect = { x: 270, y: TOP + 250, w: 540, h: 860, r: -1.5 };

const Panel: React.FC<{ m: Member; R: Rect; dx?: number; dy?: number; border?: string; z?: number; squeezeX?: number }> = ({ m, R, dx = 0, dy = 0, border = "#fff", z = 1, squeezeX = 1 }) => (
  <div style={{ position: "absolute", left: R.x + dx, top: R.y + dy, width: R.w, height: R.h, zIndex: z, transform: `rotate(${R.r}deg) scaleX(${squeezeX})`,
    borderRadius: 26, overflow: "hidden", border: `6px solid ${border}`, boxShadow: "0 22px 50px rgba(0,0,0,0.55)", background: "#111" }}>
    <Loop durationInFrames={220} layout="none">
    <OffthreadVideo src={staticFile(`team/v_${m.id}.mp4`)} muted
      style={{ position: "absolute", left: "50%", top: 0, height: "100%", width: "auto", minWidth: "100%", transform: "translateX(-50%) scale(1.25)", transformOrigin: "50% 18%", objectFit: "cover" }} />
    </Loop>
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)" }} />
  </div>
);

const Sprite: React.FC<{ m: Member; x: number; y: number; h: number; pop: number; z?: number; flip?: boolean }> = ({ m, x, y, h, pop, z = 5, flip }) => {
  const loop = Math.round((m.spriteFrames / 25) * 30);
  return (
    <div style={{ position: "absolute", left: x, top: y, height: h, transform: `translate(-50%,-100%) scale(${pop}) ${flip ? "scaleX(-1)" : ""}`, transformOrigin: "50% 100%", zIndex: z,
      filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.45))" }}>
      <Loop durationInFrames={loop} layout="none">
        <OffthreadVideo src={staticFile(`team/${m.sprite}.webm`)} transparent muted style={{ height: h, width: "auto" }} />
      </Loop>
    </div>
  );
};

const Chip: React.FC<{ m: Member; x: number; y: number; pop: number; hi?: boolean; z?: number }> = ({ m, x, y, pop, hi, z = 8 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${pop})`, zIndex: z, display: "flex", alignItems: "center", gap: 10,
    padding: "10px 22px", borderRadius: 999, background: hi ? YELLOW : "#fff", color: INK, border: `4px solid ${INK}`, fontFamily: BODY, fontWeight: 900,
    fontSize: 30, letterSpacing: 2, textTransform: "uppercase", whiteSpace: "nowrap", boxShadow: "0 8px 18px rgba(0,0,0,0.4)" }}>
    {m.name} <span style={{ opacity: 0.55 }}>·</span> {m.role}
  </div>
);

const Logo: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <path d="M9 26V12C9 9.8 11.7 8.8 13.1 10.5L22.9 25.5C24.3 27.2 27 26.2 27 24V10" stroke={TEAL} strokeWidth={3.2} strokeLinecap="round" />
    <circle cx="9" cy="26" r="3.5" fill="#FFFFFF" />
    <circle cx="27" cy="10" r="3.5" fill="#4C85E8" />
  </svg>
);

/** A small drawn QR glyph (not a real code) used as an icon on the note card. */
const QrGlyph: React.FC<{ s: number }> = ({ s }) => {
  const cells = [
    "1110101", "1010010", "1110111", "0001000", "1101011", "0100110", "1011101",
  ];
  const c = s / 9;
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      <rect width={s} height={s} rx={c} fill="#fff" />
      {cells.map((row, y) => row.split("").map((v, x) => (v === "1" ? <rect key={`${x}-${y}`} x={c + x * c} y={c + y * c} width={c * 0.92} height={c * 0.92} fill={INK} /> : null)))}
    </svg>
  );
};

const TeamGrid: React.FC = () => {
  const f = useCurrentFrame();
  const push = prog(f, AHMED_IN, AHMED_IN + 16, Easing.out(Easing.back(1.4)));
  const squeeze = prog(f, AHMED_IN + 4, AHMED_IN + 22, Easing.out(Easing.back(1.8)));
  const noteIn = prog(f, NOTE_IN, NOTE_IN + 16, Easing.inOut(Easing.cubic));
  const title = 1; // the grid arrives with the camera scroll
  const fadeEnd = interpolate(f, [GRID_FRAMES - 16, GRID_FRAMES - 1], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1b2430 0%, #0a0d12 70%)" }}>
      {/* the station floor runs into the dark of the grid */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 120, background: "linear-gradient(180deg, #0a0d12, rgba(10,13,18,0))" }} />
      {/* title */}
      <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center", opacity: title * (1 - noteIn), transform: `translateY(${(1 - title) * -30}px)` }}>
        <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 112, color: "#fff", letterSpacing: 6, lineHeight: 1 }}>THE TEAM</div>
      </div>

      {noteIn < 1 && (
      <AbsoluteFill style={{ opacity: 1 - noteIn, transform: `scale(${1 - 0.08 * noteIn})` }}>
        {CS.map((m, i) => {
          const R = lr(GRID[i], PUSHED[i], push);
          return <Panel key={m.id} m={m} R={R} />;
        })}
        {/* Ahmed forces the middle open: a thin sliver that pries the grid apart, then pops to full size */}
        {f >= AHMED_IN && <Panel m={AHMED} R={CENTER} border={YELLOW} z={10} squeezeX={0.04 + 0.96 * squeeze} />}

        {/* sprites + names: each sticker stands inside its own panel, in the corner facing the middle */}
        {CS.map((m, i) => {
          const R = lr(GRID[i], PUSHED[i], push);
          const pop = prog(f, 30 + i * 6, 40 + i * 6, Easing.out(Easing.back(2)));
          const right = i % 2 === 1;
          const sh = R.h * lerp(0.42, 0.34, push);
          // stickers start in the corner facing the middle, then step to the outer corner when Ahmed pushes in
          const sx = lerp(right ? R.x + 95 : R.x + R.w - 95, right ? R.x + R.w - 66 : R.x + 66, push);
          const sy = R.y + R.h - 14;
          return (
            <React.Fragment key={m.id}>
              <Sprite m={m} x={sx} y={sy} h={sh} pop={pop} />
              <Chip m={m} x={lerp(R.x + R.w / 2, right ? R.x + R.w - 150 : R.x + 150, push)} y={R.y + 44} pop={pop} />
            </React.Fragment>
          );
        })}
        {f >= AHMED_IN + 10 && (
          <>
            <Sprite m={AHMED} x={CENTER.x + 110} y={CENTER.y + CENTER.h - 16} h={CENTER.h * 0.38} pop={prog(f, AHMED_IN + 14, AHMED_IN + 26, Easing.out(Easing.back(2.2)))} z={11} />
            <Chip m={AHMED} x={CENTER.x + CENTER.w / 2} y={CENTER.y + 50} pop={prog(f, AHMED_IN + 18, AHMED_IN + 28, Easing.out(Easing.back(2)))} hi z={12} />
          </>
        )}
      </AbsoluteFill>
      )}

      {/* end card: logo, the QR note, and the real link codes */}
      {f >= NOTE_IN && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: noteIn }}>
          <Logo size={130} />
          <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 88, color: "#fff", letterSpacing: 6, marginTop: 4 }}>RAILHOP</div>
          <div style={{ marginTop: 44, display: "flex", alignItems: "center", gap: 30, padding: "28px 36px", borderRadius: 30, background: "rgba(255,255,255,0.06)",
            border: "2px solid rgba(255,255,255,0.18)", width: 920, transform: `translateY(${(1 - noteIn) * 40}px)` }}>
            <QrGlyph s={120} />
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 36, lineHeight: 1.3, color: "#fff" }}>
              Every resource, paper and dataset in this film comes with a <span style={{ color: YELLOW }}>QR code</span>.
              <div style={{ fontWeight: 900, color: YELLOW, marginTop: 10, textTransform: "uppercase", letterSpacing: 2 }}>Scan it to check our work.</div>
            </div>
          </div>
          <div style={{ marginTop: 56, display: "flex", gap: 50, justifyContent: "center" }}>
            {LINKS.map((l, i) => {
              const p = prog(f, NOTE_IN + 22 + i * 8, NOTE_IN + 36 + i * 8, Easing.out(Easing.back(1.6)));
              return (
                <div key={l.qr} style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${0.7 + 0.3 * p})`, opacity: p }}>
                  <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 32, letterSpacing: 4, color: YELLOW, textTransform: "uppercase", marginBottom: 16 }}>{l.label}</div>
                  <div style={{ background: "#fff", padding: 18, borderRadius: 24, boxShadow: "0 18px 40px rgba(0,0,0,0.5)" }}>
                    <Img src={staticFile(l.qr)} style={{ width: LINKS.length > 1 ? 360 : 420, height: LINKS.length > 1 ? 360 : 420, display: "block" }} />
                  </div>
                  <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 30, color: "#fff", marginTop: 16 }}>{l.text}</div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: "#000", opacity: fadeEnd }} />

      {CS.map((m, i) => <Sfx key={m.id + "p"} at={30 + i * 6} src="bubble_pop" vol={0.25} />)}
      <Sfx at={AHMED_IN} src="vacuum" vol={0.45} />
      <Sfx at={AHMED_IN + 14} src="bass_hit" vol={0.55} />
      <Sfx at={AHMED_IN + 18} src="hard_pop" vol={0.35} />
      <Sfx at={NOTE_IN} src="whoosh_cine" vol={0.35} />
      <Sfx at={NOTE_IN + 14} src="confirm" vol={0.3} />
      {LINKS.map((l, i) => <Sfx key={l.qr} at={NOTE_IN + 22 + i * 8} src="bubble_pop" vol={0.3} />)}
    </AbsoluteFill>
  );
};

/** The team outro: our characters in the monorail station, the camera scrolls down into the team grid, then the QR end card. */
export const TeamOutro: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const sc = prog(f, G0, G0 + 30, Easing.inOut(Easing.cubic));
  const vel = Math.abs(prog(f, G0, G0 + 30, Easing.inOut(Easing.cubic)) - prog(f - 1, G0, G0 + 30, Easing.inOut(Easing.cubic))) * 1920;
  const blur = Math.min(10, vel / 14);
  const fadeIn = interpolate(f, [0, 8], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#0a0d12" }}>
      {f < STATION_END && (
        <AbsoluteFill style={{ transform: `translateY(${-1920 * sc}px)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
          <Station />
        </AbsoluteFill>
      )}
      <Sequence from={G0}>
        <AbsoluteFill style={{ transform: `translateY(${1920 * (1 - sc)}px)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
          <TeamGrid />
        </AbsoluteFill>
      </Sequence>
      <AbsoluteFill style={{ background: "#000", opacity: fadeIn, pointerEvents: "none" }} />
      <Sfx at={G0 - 4} src="whoosh_cine" vol={0.45} />
      <Sfx at={G0 + 28} src="bass_hit" vol={0.35} />
    </AbsoluteFill>
  );
};

export { Sprite as TeamSprite, CS as TEAM_CS, AHMED as TEAM_AHMED };
export type { Member as TeamMember };
