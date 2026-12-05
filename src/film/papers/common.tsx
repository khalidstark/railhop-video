import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BODY, HEAD, INK, YELLOW, clamp, prog } from "../../kit";

/* Shared pieces for the paper inserts (InsPMedian, InsMCF). Look follows blocks/b10/Wall10.tsx (Strip). */
export const P = (f: string) => staticFile(`film/papers/${f}`);

const rng = (s: number) => {
  const x = Math.sin(s * 9301.7 + 49297.3) * 233280;
  return x - Math.floor(x);
};
export const torn = (seed: number, j = 1.6) => {
  const pts: string[] = [];
  const n = 18;
  for (let i = 0; i <= n; i++) pts.push(`${((i / n) * 100).toFixed(1)}% ${(rng(seed + i) * j).toFixed(2)}%`);
  for (let i = 1; i <= n; i++) pts.push(`${(100 - rng(seed + 40 + i) * j * 0.6).toFixed(2)}% ${((i / n) * 100).toFixed(1)}%`);
  for (let i = n - 1; i >= 0; i--) pts.push(`${((i / n) * 100).toFixed(1)}% ${(100 - rng(seed + 80 + i) * j).toFixed(2)}%`);
  for (let i = n - 1; i >= 1; i--) pts.push(`${(rng(seed + 120 + i) * j * 0.6).toFixed(2)}% ${((i / n) * 100).toFixed(1)}%`);
  return `polygon(${pts.join(",")})`;
};

/** Camera keys: [frame, x, y, zoom]; eased in/out, zoom interpolated in log space. */
export type Key = [number, number, number, number];
export const camAt = (keys: Key[], f: number, ease = Easing.inOut(Easing.cubic)): Key => {
  if (f <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const [f1, x1, y1, z1] = keys[i];
    const [f0, x0, y0, z0] = keys[i - 1];
    if (f <= f1) {
      const u = ease((f - f0) / Math.max(1, f1 - f0));
      return [f, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, Math.exp(Math.log(z0) + (Math.log(z1) - Math.log(z0)) * u)];
    }
  }
  return keys[keys.length - 1];
};
/** zoom speed (|d log z| per frame), used for a little motion blur on fast moves */
export const zoomSpeed = (keys: Key[], f: number) => Math.abs(Math.log(camAt(keys, f + 1)[3]) - Math.log(camAt(keys, f)[3]));

export const Tape: React.FC<{ x: number; y: number; w?: number; rot?: number }> = ({ x, y, w = 170, rot = -8 }) => (
  <div
    style={{
      position: "absolute", left: x - w / 2, top: y - 22, width: w, height: 44, transform: `rotate(${rot}deg)`,
      background: "linear-gradient(180deg, rgba(250,246,236,0.7), rgba(236,230,216,0.62))", clipPath: torn(x + y, 6),
      boxShadow: "0 2px 4px rgba(0,0,0,0.25)",
    }}
  />
);

export const Pin: React.FC<{ x: number; y: number; col?: string }> = ({ x, y, col = "#C9302C" }) => (
  <svg width={80} height={80} viewBox="-40 -40 80 80" style={{ position: "absolute", left: x - 40, top: y - 40, overflow: "visible" }}>
    <ellipse cx={12} cy={18} rx={22} ry={9} fill="rgba(0,0,0,0.45)" style={{ filter: "blur(3px)" }} />
    <ellipse cx={0} cy={6} rx={12} ry={5} fill="#6d1210" />
    <circle cx={0} cy={0} r={19} fill={col} />
    <circle cx={0} cy={0} r={19} fill="url(#papersPin)" />
    <ellipse cx={-7} cy={-8} rx={7} ry={4.5} fill="rgba(255,255,255,0.75)" />
    <defs>
      <radialGradient id="papersPin" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="rgba(255,255,255,0.3)" />
        <stop offset="55%" stopColor="rgba(255,255,255,0)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0.38)" />
      </radialGradient>
    </defs>
  </svg>
);

const HL_BG = "linear-gradient(90deg, rgba(255,214,58,0.80), rgba(255,204,46,0.92) 45%, rgba(255,214,58,0.84))";

export type HL = { r: [number, number, number, number]; k: number };
/** A real scanned page printed on paper: torn edge, tape, shadow, highlighter passes over [x,y,w,h] in source px. */
export const ScanPrint: React.FC<{
  src: string; sw: number; sh: number; s: number; x: number; y: number; rot: number; seed: number; hl?: HL[]; label?: string;
}> = ({ src, sw, sh, s, x, y, rot, seed, hl = [], label }) => {
  const w = sw * s;
  const h = sh * s;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot}deg)`,
      filter: "drop-shadow(0 30px 26px rgba(0,0,0,0.42)) drop-shadow(0 4px 4px rgba(0,0,0,0.3))" }}>
      <div style={{ position: "absolute", left: -8, right: -8, top: -8, bottom: -8, clipPath: torn(seed, 1.1), background: "#f7f3ea", overflow: "hidden" }}>
        <Img src={P("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.35, mixBlendMode: "multiply" }} />
      </div>
      <div style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
        <Img src={P(src)} style={{ position: "absolute", inset: 0, width: w, height: h, mixBlendMode: "multiply", filter: "contrast(1.08)" }} />
        {hl.map(({ r, k }, i) =>
          k > 0 ? (
            <div key={i} style={{ position: "absolute", left: (r[0] - 8) * s, top: (r[1] - 5) * s, width: (r[2] + 16) * s * Math.min(1, k), height: (r[3] + 10) * s,
              background: HL_BG, mixBlendMode: "multiply", borderRadius: 5 * s, transform: "skewX(-5deg)" }} />
          ) : null,
        )}
      </div>
      <Tape x={w * 0.18} y={-6} rot={-12} w={170} />
      <Tape x={w * 0.82} y={-4} rot={9} w={170} />
      {label && (
        <div style={{ position: "absolute", left: 24, bottom: -46, fontFamily: BODY, fontWeight: 800, fontSize: 19, letterSpacing: 2.5, color: "rgba(20,20,24,0.72)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
          {label}
        </div>
      )}
    </div>
  );
};

/** Inline highlighter that sweeps through a multi-line phrase in reading order (background slices across line fragments). */
export const Mark: React.FC<{ k: number; children: React.ReactNode }> = ({ k, children }) => (
  <span style={{ backgroundImage: HL_BG, backgroundRepeat: "no-repeat", backgroundSize: `${Math.max(0, Math.min(1, k)) * 100}% 88%`, backgroundPosition: "0 70%",
    padding: "0 2px" }}>
    {children}
  </span>
);

/** Index card with a QR to the paper's real URL. */
export const QRCard: React.FC<{ qr: string; title: string; lines: string[]; x: number; y: number; rot?: number; seed?: number; w?: number }> = ({
  qr, title, lines, x, y, rot = 2, seed = 3, w = 560,
}) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, transform: `rotate(${rot}deg)`,
    filter: "drop-shadow(0 22px 20px rgba(0,0,0,0.42)) drop-shadow(0 3px 3px rgba(0,0,0,0.3))" }}>
    <div style={{ position: "relative", background: "#f1e9d6", clipPath: torn(seed, 1.4), padding: "30px 28px 26px", boxSizing: "border-box", overflow: "hidden" }}>
      <Img src={P("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.6, mixBlendMode: "multiply" }} />
      <div style={{ position: "relative", display: "flex", gap: 22, alignItems: "center" }}>
        <div style={{ background: "#fbf8f0", padding: 8, flex: "none", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }}>
          <Img src={P(qr)} style={{ width: 176, height: 176, display: "block" }} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: HEAD, fontSize: 40, lineHeight: 1.0, color: INK, textTransform: "uppercase" }}>{title}</div>
          {lines.map((l, i) => (
            <div key={i} style={{ fontFamily: BODY, fontWeight: 800, fontSize: 17, letterSpacing: 1.1, marginTop: i ? 4 : 10, color: "#5f513d", textTransform: "uppercase", lineHeight: 1.3 }}>{l}</div>
          ))}
        </div>
      </div>
    </div>
    <Tape x={w / 2} y={4} rot={-5} w={150} />
  </div>
);

/** Small paper tag (project annotation, not paper text). */
export const Tag: React.FC<{ x: number; y: number; rot?: number; at: number; children: React.ReactNode; size?: number }> = ({ x, y, rot = -2, at, children, size = 26 }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 9, Easing.out(Easing.back(2)));
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 1.5), transformOrigin: "0 50%",
      padding: `${size * 0.45}px ${size * 0.7}px ${size * 0.35}px`, background: INK, color: "#fff", fontFamily: BODY, fontWeight: 900, fontSize: size,
      letterSpacing: 2, textTransform: "uppercase", whiteSpace: "nowrap", boxShadow: "0 10px 18px rgba(0,0,0,0.35)" }}>
      {children}
    </div>
  );
};

/** Big Anton word, letters slam in (as Trailer.tsx), fades out at `out`. */
export const Slam: React.FC<{ text: string; at: number; out: number; size: number; color?: string; step?: number; style?: React.CSSProperties }> = ({
  text, at, out, size, color = YELLOW, step = 1, style,
}) => {
  const f = useCurrentFrame();
  const fade = interpolate(f, [out, out + 8], [1, 0], clamp);
  if (fade <= 0 || f < at) return null;
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap", justifyContent: "center", opacity: fade, ...style }}>
      {text.split("").map((ch, i) => {
        const p = prog(f, at + i * step, at + i * step + 7, Easing.out(Easing.back(1.8)));
        return (
          <span key={i} style={{ fontFamily: HEAD, fontSize: size, lineHeight: 0.9, textTransform: "uppercase", color, WebkitTextStroke: `10px ${INK}`,
            paintOrder: "stroke fill", display: "inline-block", opacity: f >= at + i * step ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.5}px) scale(${1.4 - 0.4 * p})`,
            textShadow: "0 18px 40px rgba(0,0,0,0.45)", marginRight: size * 0.03 }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};

/** A full-frame still of the film, moved by its own camera keys (x, y = still pixel at screen centre). */
export const Still: React.FC<{ src: string; keys: Key[]; opacity?: number; blur?: number }> = ({ src, keys, opacity = 1, blur = 0 }) => {
  const f = useCurrentFrame();
  const [, cx, cy, z] = camAt(keys, f);
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity, overflow: "hidden" }}>
      <Img src={P(src)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0",
        transform: `translate(540px,960px) scale(${z}) translate(${-cx}px,${-cy}px)`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined }} />
    </AbsoluteFill>
  );
};

/** Paper wall background (world space). */
export const WallBg: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: -4000, top: -4000, width: 8000, height: 8000, background: "#d3c4a8" }} />
    <div style={{ position: "absolute", left: -4000, top: -4000, width: 8000, height: 8000, backgroundImage: `url(${P("crumple_gray.png")})`, backgroundSize: "1080px 1920px", mixBlendMode: "multiply", opacity: 0.55 }} />
    <div style={{ position: "absolute", left: -1500, top: -1900, width: 1100, height: 900, transform: "rotate(5deg)", backgroundImage: `url(${P("paper_kraft.png")})`, backgroundSize: "cover", opacity: 0.6, clipPath: torn(5, 3) }} />
    <div style={{ position: "absolute", left: 600, top: 900, width: 1000, height: 1200, transform: "rotate(-4deg)", backgroundImage: `url(${P("paper_kraft.png")})`, backgroundSize: "cover", opacity: 0.5, clipPath: torn(9, 3) }} />
  </>
);

export const World: React.FC<{ keys: Key[]; children: React.ReactNode; opacity?: number; blur?: number }> = ({ keys, children, opacity = 1, blur = 0 }) => {
  const f = useCurrentFrame();
  const [, cx, cy, z] = camAt(keys, f);
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill style={{ background: "#cdbfa6", overflow: "hidden", opacity }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", transform: `translate(540px,960px) scale(${z}) translate(${-cx}px,${-cy}px)`,
        filter: blur > 0.2 ? `blur(${blur}px)` : undefined }}>
        <WallBg />
        {children}
      </div>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(255,240,215,0.10) 0%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.38) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

/** One SFX (shared /sfx or this insert's own media). */
export const Fx: React.FC<{ at: number; src: string; vol?: number; own?: boolean }> = ({ at, src, vol = 0.5, own }) => (
  <Sequence from={Math.max(0, at)} durationInFrames={150} layout="none">
    <Audio src={own ? P(`${src}.mp3`) : staticFile(`sfx/${src}.mp3`)} volume={vol} />
  </Sequence>
);

export { prog, clamp };
