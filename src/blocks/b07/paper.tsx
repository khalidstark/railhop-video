import React from "react";
import { Img, staticFile } from "remotion";
import { BODY, HEAD, INK } from "../../kit";

/* Collage pieces (adapted from blocks/b03/paper.tsx and the collage kit). Real paper textures: Pexels licence. */
export const M = (p: string) => staticFile(`blocks/b07/${p}`);

/** Deterministic jagged edge as a CSS polygon (torn paper on all four sides). */
export const torn = (seed: number, teeth = 26, depth = 1.6) => {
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

export const Tape: React.FC<{ w?: number; rot?: number; style?: React.CSSProperties }> = ({ w = 150, rot = -4, style }) => (
  <div
    style={{
      position: "absolute",
      width: w,
      height: 46,
      background: "linear-gradient(180deg, rgba(244,236,210,0.86), rgba(226,214,182,0.8))",
      boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
      transform: `translate(-50%,-50%) rotate(${rot}deg)`,
      clipPath:
        "polygon(2% 8%,6% 0,12% 6%,20% 1%,30% 5%,42% 0,55% 4%,68% 0,80% 5%,90% 1%,98% 6%,100% 50%,97% 94%,90% 100%,78% 95%,66% 100%,52% 96%,40% 100%,28% 95%,16% 100%,6% 95%,0 90%,1% 50%)",
      ...style,
    }}
  />
);

export const Pin: React.FC<{ color?: string; size?: number; style?: React.CSSProperties }> = ({ color = "#c8261e", size = 38, style }) => (
  <div style={{ position: "absolute", width: size, height: size, transform: "translate(-50%,-50%)", ...style }}>
    <div style={{ position: "absolute", left: size * 0.3, top: size * 0.42, width: size * 0.9, height: size * 0.9, borderRadius: "50%", background: "rgba(0,0,0,0.3)", filter: "blur(5px)" }} />
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "50%",
        background: `radial-gradient(circle at 35% 30%, #ffffffaa 0 12%, ${color} 36%, #5a0d08 100%)`,
        boxShadow: "inset -3px -4px 6px rgba(0,0,0,0.35)",
      }}
    />
  </div>
);

/** Small paper label. */
export const Tag: React.FC<{ children: React.ReactNode; rot?: number; size?: number; bg?: string; color?: string }> = ({
  children,
  rot = -2,
  size = 26,
  bg = "#f6f0e1",
  color = INK,
}) => (
  <div
    style={{
      display: "inline-block",
      padding: `${size * 0.4}px ${size * 0.7}px ${size * 0.3}px`,
      background: bg,
      fontFamily: BODY,
      fontWeight: 900,
      fontSize: size,
      letterSpacing: 2,
      color,
      textTransform: "uppercase",
      transform: `rotate(${rot}deg)`,
      boxShadow: "0 6px 12px rgba(0,0,0,0.3)",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

/** Index card: QR + short title + source. */
export const QRCard: React.FC<{ qr: string; title: string; source: string; w?: number; seed?: number; qrSize?: number; titleSize?: number }> = ({
  qr,
  title,
  source,
  w = 400,
  seed = 1,
  qrSize = 170,
  titleSize = 38,
}) => (
  <div style={{ position: "relative", width: w, filter: "drop-shadow(0 18px 22px rgba(0,0,0,0.4)) drop-shadow(0 3px 4px rgba(0,0,0,0.25))" }}>
    <div style={{ position: "relative", width: w, background: "#f4eee0", clipPath: torn(seed, 18, 1.0), padding: "28px 24px 24px", boxSizing: "border-box", overflow: "hidden" }}>
      <Img src={M("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.55, mixBlendMode: "multiply" }} />
      <div style={{ position: "relative", display: "flex", gap: 18, alignItems: "center" }}>
        <div style={{ background: "#fbf8f0", padding: 8, flex: "none", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }}>
          <Img src={M(`qr_${qr}.png`)} style={{ width: qrSize, height: qrSize, display: "block" }} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: HEAD, fontSize: titleSize, lineHeight: 1.0, color: INK, textTransform: "uppercase" }}>{title}</div>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 17, letterSpacing: 1.3, marginTop: 10, color: "#6b5d48", textTransform: "uppercase", lineHeight: 1.3 }}>{source}</div>
        </div>
      </div>
    </div>
    <Tape w={130} rot={-6} style={{ left: w / 2, top: 6 }} />
  </div>
);

/** A real screenshot on white paper with torn edges. */
export const Clipping: React.FC<{ img: string; w: number; h?: number; seed?: number; pos?: string; tape?: boolean; filter?: string }> = ({
  img,
  w,
  h,
  seed = 3,
  pos = "top",
  tape = true,
  filter = "grayscale(0.2) contrast(1.05) sepia(0.12)",
}) => (
  <div style={{ position: "relative", width: w, filter: "drop-shadow(0 16px 20px rgba(0,0,0,0.38)) drop-shadow(0 2px 3px rgba(0,0,0,0.25))" }}>
    <div style={{ background: "#fbf8f1", padding: "18px 14px", clipPath: torn(seed, 30, 1.3) }}>
      <Img src={M(img)} style={{ width: "100%", height: h, objectFit: "cover", objectPosition: pos, display: "block", filter }} />
    </div>
    {tape && <Tape w={150} rot={5} style={{ left: w * 0.5, top: 4 }} />}
  </div>
);

/** Plain paper sheet (real paper photo as texture) that children are printed on. */
export const Sheet: React.FC<{ w: number; h: number; seed?: number; tint?: string; children?: React.ReactNode; style?: React.CSSProperties }> = ({
  w,
  h,
  seed = 5,
  tint = "#efe7d4",
  children,
  style,
}) => (
  <div style={{ position: "relative", width: w, height: h, filter: "drop-shadow(0 20px 24px rgba(0,0,0,0.4)) drop-shadow(0 3px 4px rgba(0,0,0,0.25))", ...style }}>
    <div style={{ position: "absolute", inset: 0, background: tint, clipPath: torn(seed, 34, 0.9), overflow: "hidden" }}>
      <Img src={M("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.5, mixBlendMode: "multiply" }} />
      {children}
    </div>
  </div>
);
