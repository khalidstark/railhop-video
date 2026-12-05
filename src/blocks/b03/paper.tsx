import React from "react";
import { Img, staticFile } from "remotion";
import { BODY, HEAD, INK } from "../../kit";

const M = (p: string) => staticFile(`blocks/b03/${p}`);

/** Deterministic jagged edge, as a CSS polygon (torn paper on top and bottom). */
export const torn = (seed: number, teeth = 26, depth = 1.6) => {
  const r = (i: number) => {
    const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= teeth; i++) {
    const x = (i / teeth) * 100;
    top.push(`${x}% ${r(i) * depth}%`);
    bot.push(`${100 - x}% ${100 - r(i + 50) * depth}%`);
  }
  return `polygon(${[...top, ...bot].join(",")})`;
};

/** A strip of semi-transparent masking tape. */
export const Tape: React.FC<{ w?: number; rot?: number; style?: React.CSSProperties }> = ({ w = 150, rot = -4, style }) => (
  <div
    style={{
      position: "absolute",
      width: w,
      height: 44,
      background: "linear-gradient(180deg, rgba(240,230,200,0.82), rgba(225,212,178,0.78))",
      boxShadow: "0 2px 4px rgba(0,0,0,0.18)",
      transform: `translate(-50%,-50%) rotate(${rot}deg)`,
      clipPath: "polygon(2% 8%,6% 0,12% 6%,20% 1%,30% 5%,42% 0,55% 4%,68% 0,80% 5%,90% 1%,98% 6%,100% 50%,97% 94%,90% 100%,78% 95%,66% 100%,52% 96%,40% 100%,28% 95%,16% 100%,6% 95%,0 90%,1% 50%)",
      ...style,
    }}
  />
);

/** A push pin, seen from above. */
export const Pin: React.FC<{ color?: string; style?: React.CSSProperties }> = ({ color = "#c8261e", style }) => (
  <div style={{ position: "absolute", width: 34, height: 34, transform: "translate(-50%,-50%)", ...style }}>
    <div style={{ position: "absolute", left: 10, top: 14, width: 30, height: 30, borderRadius: "50%", background: "rgba(0,0,0,0.28)", filter: "blur(4px)" }} />
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "50%",
        background: `radial-gradient(circle at 35% 30%, #fff8 0 12%, ${color} 34%, #5a0d08 100%)`,
        boxShadow: "inset -3px -4px 6px rgba(0,0,0,0.35)",
      }}
    />
  </div>
);

/** Index card with a QR code, a short title and the source name. */
export const QRCard: React.FC<{
  qr: string;
  title: string;
  source: string;
  w?: number;
  img?: string;
  imgH?: number;
  seed?: number;
  pin?: boolean;
}> = ({ qr, title, source, w = 360, img, imgH, seed = 1, pin }) => (
  <div style={{ position: "relative", width: w, filter: "drop-shadow(0 18px 22px rgba(0,0,0,0.38)) drop-shadow(0 3px 4px rgba(0,0,0,0.25))" }}>
    <div
      style={{
        position: "relative",
        width: w,
        background: "#f4eee0",
        clipPath: torn(seed, 18, 1.0),
        padding: "26px 24px 22px",
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      <Img src={M("collage/paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.55, mixBlendMode: "multiply" }} />
      {img && (
        <div style={{ position: "relative", background: "#fff", padding: 8, marginBottom: 16, boxShadow: "0 2px 4px rgba(0,0,0,0.15)" }}>
          <Img src={M(img)} style={{ width: "100%", height: imgH, objectFit: "cover", objectPosition: "top", display: "block" }} />
        </div>
      )}
      <div style={{ position: "relative", display: "flex", gap: 18, alignItems: "center" }}>
        <div style={{ background: "#fff", padding: 10, flex: "none" }}>
          <Img src={M(`qr/${qr}.svg`)} style={{ width: img ? 150 : 170, height: img ? 150 : 170, display: "block" }} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: HEAD, fontSize: title.length > 16 ? 31 : 36, lineHeight: 1.0, color: INK, textTransform: "uppercase" }}>{title}</div>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 17, letterSpacing: 1.4, marginTop: 10, color: "#6b5d48", textTransform: "uppercase", lineHeight: 1.3 }}>
            {source}
          </div>
        </div>
      </div>
    </div>
    <Tape w={130} rot={-6} style={{ left: w / 2, top: 6 }} />
    {pin && <Pin style={{ left: w / 2, top: 18 }} />}
  </div>
);

/** A newspaper / web clipping: a real screenshot on white paper with torn edges. */
export const Clipping: React.FC<{ img: string; w: number; h?: number; seed?: number; pos?: string; tape?: boolean }> = ({ img, w, h, seed = 3, pos = "top", tape = true }) => (
  <div style={{ position: "relative", width: w, filter: "drop-shadow(0 16px 20px rgba(0,0,0,0.35)) drop-shadow(0 2px 3px rgba(0,0,0,0.25))" }}>
    <div style={{ background: "#fbf8f1", padding: "18px 14px", clipPath: torn(seed, 30, 1.3) }}>
      <Img src={M(img)} style={{ width: "100%", height: h, objectFit: "cover", objectPosition: pos, display: "block", filter: "grayscale(0.25) contrast(1.05) sepia(0.12)" }} />
    </div>
    {tape && <Tape w={140} rot={5} style={{ left: w * 0.5, top: 4 }} />}
  </div>
);

/** A small paper label tag. */
export const Tag: React.FC<{ children: React.ReactNode; rot?: number; bg?: string }> = ({ children, rot = -2, bg = "#f6f0e1" }) => (
  <div
    style={{
      display: "inline-block",
      padding: "10px 18px 8px",
      background: bg,
      fontFamily: BODY,
      fontWeight: 900,
      fontSize: 26,
      letterSpacing: 2,
      color: INK,
      textTransform: "uppercase",
      transform: `rotate(${rot}deg)`,
      boxShadow: "0 6px 12px rgba(0,0,0,0.3)",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);
