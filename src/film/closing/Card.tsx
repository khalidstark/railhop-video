import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { HEAD, INK, RED, YELLOW, clamp, prog } from "../../kit";

/**
 * The closing logo card as a paper-collage wall (same theme as the wall blocks):
 * the RAILHOP mark on a pinned ink cut-out, the name slammed in letter by letter as torn paper scraps,
 * then one torn strip per phrase of the voice, the camera gliding down the wall and pulling back at the end.
 * Paper textures: Pexels licence (copied from public/blocks/b08).
 */

const T = (p: string) => staticFile(`film/extra/${p}`);

/** Deterministic jagged edge as a CSS polygon (torn paper on all four sides). */
const torn = (seed: number, teeth = 22, depth = 2.2) => {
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
    right.push(`${(100 - r(i + 90) * depth * 0.6).toFixed(2)}% ${i * 10}%`);
    left.push(`${(r(i + 130) * depth * 0.6).toFixed(2)}% ${100 - i * 10}%`);
  }
  return `polygon(${[...top, ...right, ...bot, ...left].join(",")})`;
};

/** Torn top edge only (the wall sheet that rips up over the footage). */
const tornTop = (seed: number, teeth = 40) => {
  const r = (i: number) => {
    const x = Math.sin(i * 7.31 + seed * 31.7) * 9631.17;
    return x - Math.floor(x);
  };
  const pts: string[] = [];
  for (let i = 0; i <= teeth; i++) pts.push(`${((i / teeth) * 100).toFixed(2)}% ${(r(i) * 1.1).toFixed(2)}%`);
  return `polygon(${pts.join(",")},100% 100%,0 100%)`;
};

const Tape: React.FC<{ x: number; y: number; w?: number; rot?: number; s?: number }> = ({ x, y, w = 170, rot = -4, s = 1 }) => (
  <div
    style={{
      position: "absolute", left: x, top: y, width: w, height: 50,
      background: "linear-gradient(180deg, rgba(244,236,210,0.88), rgba(226,214,182,0.82))",
      boxShadow: "0 2px 5px rgba(0,0,0,0.22)",
      transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`,
      opacity: s > 0 ? 1 : 0,
      clipPath: "polygon(2% 8%,6% 0,12% 6%,20% 1%,30% 5%,42% 0,55% 4%,68% 0,80% 5%,90% 1%,98% 6%,100% 50%,97% 94%,90% 100%,78% 95%,66% 100%,52% 96%,40% 100%,28% 95%,16% 100%,6% 95%,0 90%,1% 50%)",
    }}
  />
);

const Pin: React.FC<{ x: number; y: number; size?: number; color?: string }> = ({ x, y, size = 44, color = "#c8261e" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: size, height: size, transform: "translate(-50%,-50%)" }}>
    <div style={{ position: "absolute", left: size * 0.3, top: size * 0.42, width: size * 0.9, height: size * 0.9, borderRadius: "50%", background: "rgba(0,0,0,0.32)", filter: "blur(5px)" }} />
    <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: `radial-gradient(circle at 35% 30%, #ffffffaa 0 12%, ${color} 36%, #5a0d08 100%)`,
      boxShadow: "inset -3px -4px 6px rgba(0,0,0,0.35)" }} />
  </div>
);

/** A torn paper scrap with real paper texture; children sit on it. */
const Scrap: React.FC<{ w?: number; h?: number; bg: string; seed: number; tex?: number; teeth?: number; depth?: number; pad?: string; children?: React.ReactNode; lift?: number }> = ({
  w, h, bg, seed, tex = 0.5, teeth = 22, depth = 2.2, pad, children, lift = 1,
}) => (
  <div style={{ position: "relative", width: w, height: h, filter: `drop-shadow(0 ${10 + 26 * lift}px ${14 + 18 * lift}px rgba(0,0,0,${0.32 + 0.1 * lift})) drop-shadow(0 3px 4px rgba(0,0,0,0.25))` }}>
    <div style={{ position: "relative", width: "100%", height: "100%", background: bg, clipPath: torn(seed, teeth, depth), overflow: "hidden", padding: pad, boxSizing: "border-box",
      display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Img src={T("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: tex, mixBlendMode: "multiply" }} />
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  </div>
);

/** Slam progress for a piece landing at frame `a` (overshoot, like the trailer's letters). */
const land = (f: number, a: number, d = 7) => (f < a ? 0 : Math.max(0.001, prog(f, a, a + d, Easing.out(Easing.back(1.8)))));

/** Letters slamming in one by one (Anton, uppercase), drawn in ink on the paper. */
const InkSlam: React.FC<{ text: string; at: number; size: number; color?: string; step?: number }> = ({ text, at: a, size, color = INK, step = 1 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: "flex", whiteSpace: "nowrap" }}>
      {text.split("").map((ch, i) => {
        const p = land(f, a + i * step);
        return (
          <span key={i} style={{ fontFamily: HEAD, fontSize: size, lineHeight: 1.02, textTransform: "uppercase", color, display: "inline-block",
            opacity: p > 0 ? 1 : 0, transform: `translateY(${(1 - p) * size * 0.45}px) scale(${1.45 - 0.45 * p})` }}>
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </div>
  );
};

/** Yellow highlighter pass drawn left to right behind a word. */
const Highlighter: React.FC<{ at: number; dur?: number; children: React.ReactNode }> = ({ at: a, dur = 9, children }) => {
  const f = useCurrentFrame();
  const p = prog(f, a, a + dur, Easing.inOut(Easing.quad));
  return (
    <div style={{ position: "relative", display: "inline-flex" }}>
      <div style={{ position: "absolute", left: "-4%", top: "30%", height: "52%", width: `${108 * p}%`, background: YELLOW, opacity: 0.92, mixBlendMode: "multiply",
        transform: "rotate(-1.6deg) skewX(-8deg)", borderRadius: 6,
        clipPath: "polygon(0 12%,3% 0,97% 4%,100% 18%,99% 86%,96% 100%,2% 94%,0 80%)" }} />
      <div style={{ position: "relative" }}>{children}</div>
    </div>
  );
};

const Logo: React.FC<{ size: number; draw: number }> = ({ size, draw }) => (
  // RAILHOP mark from the team prototype (Railhop_RealMap_IdentityFlow_Prototype.html header)
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <path d="M9 26V12C9 9.8 11.7 8.8 13.1 10.5L22.9 25.5C24.3 27.2 27 26.2 27 24V10" stroke="#16B8A6" strokeWidth={3.2} strokeLinecap="round"
      strokeDasharray={60} strokeDashoffset={60 * (1 - draw)} />
    <circle cx="9" cy="26" r={3.5 * Math.min(1, draw * 3)} fill="#FFFFFF" />
    <circle cx="27" cy="10" r={3.5 * prog(draw, 0.7, 1)} fill="#4C85E8" />
  </svg>
);

/** Absolute wall position, centred. */
const P: React.FC<{ x: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, children, style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", ...style }}>{children}</div>
);

export type CardTimes = {
  rail: number; third: number; way: number; close: number; gap: number; complete: number; the2: number; journey: number; end: number;
};

export const ClosingCard: React.FC<{ t: CardTimes }> = ({ t }) => {
  const f = useCurrentFrame();
  const rise = prog(f, t.rail - 8, t.rail, Easing.out(Easing.cubic));
  if (f < t.rail - 8) return null;

  /* camera: glides down the wall phrase by phrase, then pulls back to the whole wall */
  const keys: [number, number, number][] = [
    [t.rail - 8, 600, 1.06], [t.rail, 610, 1.1], [t.third - 8, 650, 1.18],
    [t.third - 1, 1020, 1.12], [t.close - 6, 1050, 1.18],
    [t.close + 2, 1360, 1.05], [t.complete - 6, 1385, 1.12],
    [t.complete + 2, 1720, 1.08], [t.journey + 12, 1760, 1.15],
    [t.journey + 40, 1170, 0.93], [t.end, 1170, 0.965],
  ];
  const fr = keys.map((k) => k[0]);
  const ease = Easing.inOut(Easing.cubic);
  const cy = interpolate(f, fr, keys.map((k) => k[1]), { ...clamp, easing: ease });
  const z0 = interpolate(f, fr, keys.map((k) => k[2]), { ...clamp, easing: ease });
  // a small kick on every slam, synced to the voice
  const slams = [t.rail - 2, t.rail + 6, t.third, t.way, t.close, t.gap + 12, t.complete, t.the2];
  let kick = 0;
  for (const s of slams) if (f >= s) kick += Math.exp(-(f - s) / 3.5) * (f - s < 1 ? 0.6 : 1);
  const z = z0 * (1 + 0.018 * kick);
  const shakeX = Math.sin(f * 2.1) * 5 * kick;
  const shakeY = Math.cos(f * 1.7) * 4 * kick;

  /* logo card */
  const logoIn = land(f, t.rail - 2, 8);
  const draw = prog(f, t.rail + 2, t.rail + 24, Easing.inOut(Easing.cubic));

  /* RAILHOP letter scraps */
  const letters = "RAILHOP".split("");
  const lrot = [-6, 3, -2, 5, -4, 3, -7];
  const ly = [0, -12, 10, -4, 12, -10, 4];

  /* third way strip */
  const thirdIn = land(f, t.third - 6, 9);

  /* close the gap: two torn halves, the gap closes on "gap" and gets taped */
  const leftIn = land(f, t.close - 1, 7);
  const gapIn = land(f, t.gap - 1, 7);
  const shut = prog(f, t.gap + 5, t.gap + 12, Easing.in(Easing.quad));
  const tapeS = f >= t.gap + 12 ? 1 + 0.5 * (1 - prog(f, t.gap + 12, t.gap + 17, Easing.out(Easing.back(2)))) : 0;

  /* complete the journey */
  const compIn = land(f, t.complete - 2, 8);
  const jourIn = land(f, t.the2 - 1, 7);
  const under = prog(f, t.journey + 4, t.journey + 16, Easing.inOut(Easing.quad));

  return (
    <AbsoluteFill style={{ transform: `translateY(${(1 - rise) * 2010}px)`, filter: "drop-shadow(0 -24px 30px rgba(0,0,0,0.55))" }}>
      <div style={{ position: "absolute", left: 0, top: -44, width: 1080, height: 1964, clipPath: tornTop(4), overflow: "hidden", background: "#cdbfa6" }}>
        <div style={{ position: "absolute", left: 0, top: 44, width: 1080, height: 1920, transformOrigin: "0 0",
          transform: `translate(${540 + shakeX}px,${960 + shakeY}px) scale(${z}) translate(-540px,${-cy}px)` }}>
          {/* the board */}
          <div style={{ position: "absolute", left: -900, top: -700, width: 2880, height: 4000, background: "#d6c8ae" }} />
          <div style={{ position: "absolute", left: -160, top: -420, width: 1400, height: 3300, backgroundImage: `url(${T("crumple_gray_tall.png")})`,
            backgroundSize: "100% 100%", backgroundRepeat: "no-repeat", mixBlendMode: "multiply", opacity: 0.55 }} />
          {/* background scraps for depth (kraft, old paper) */}
          <div style={{ position: "absolute", left: -120, top: 980, width: 520, height: 700, transform: "rotate(-8deg)", opacity: 0.85 }}>
            <Scrap w={520} h={700} bg="#b99a6e" seed={21} tex={0.25} />
          </div>
          <div style={{ position: "absolute", left: 760, top: 220, width: 480, height: 560, transform: "rotate(7deg)", opacity: 0.8 }}>
            <Scrap w={480} h={560} bg="#e9dfc8" seed={33} tex={0.6} />
          </div>
          <div style={{ position: "absolute", left: 700, top: 1560, width: 520, height: 640, transform: "rotate(-5deg)", opacity: 0.8 }}>
            <Scrap w={520} h={640} bg="#c3a77c" seed={45} tex={0.3} />
          </div>

          {/* 1. RAILHOP: the real mark, pinned on an ink cut-out */}
          {logoIn > 0 && (
            <P x={540} y={410} style={{ transform: `translate(-50%,-50%) rotate(${-4 + (1 - logoIn) * 14}deg) scale(${1.7 - 0.7 * logoIn})`, opacity: Math.min(1, logoIn * 3) }}>
              <div style={{ position: "relative" }}>
                <Scrap w={330} h={330} bg={INK} seed={7} tex={0.18} teeth={16} depth={3} lift={1 - logoIn * 0.6}>
                  <Logo size={250} draw={draw} />
                </Scrap>
                <Pin x={165} y={24} />
              </div>
            </P>
          )}
          <P x={540} y={760}>
            <div style={{ display: "flex", alignItems: "center" }}>
              {letters.map((ch, i) => {
                const p = land(f, t.rail + i * 2, 7);
                if (p <= 0) return <div key={i} style={{ width: 112 }} />;
                const hop = i >= 4;
                return (
                  <div key={i} style={{ marginLeft: i ? -6 : 0, transform: `translateY(${ly[i] - (1 - p) * 90}px) rotate(${lrot[i] + (1 - p) * 16}deg) scale(${1.9 - 0.9 * p})` }}>
                    <Scrap bg={hop ? YELLOW : "#f4eee0"} seed={60 + i} tex={hop ? 0.35 : 0.55} teeth={10} depth={4} pad="18px 16px 6px" lift={1 - p * 0.7}>
                      <span style={{ fontFamily: HEAD, fontSize: 190, lineHeight: 1, color: INK }}>{ch}</span>
                    </Scrap>
                  </div>
                );
              })}
            </div>
          </P>
          {f >= t.rail + 14 && <Tape x={120} y={838} rot={32} w={150} s={1 + 0.4 * (1 - prog(f, t.rail + 14, t.rail + 18))} />}
          {f >= t.rail + 16 && <Tape x={925} y={680} rot={28} w={150} s={1 + 0.4 * (1 - prog(f, t.rail + 16, t.rail + 20))} />}

          {/* 2. A THIRD WAY: a strip tilted in 3D, highlighter on "third way" */}
          {thirdIn > 0 && (
            <P x={540} y={1090} style={{ perspective: 1300 }}>
              <div style={{ transform: `rotateY(${-16 - (1 - thirdIn) * 50}deg) rotateZ(${-2.5}deg) scale(${1.5 - 0.5 * thirdIn})`, opacity: Math.min(1, thirdIn * 3) }}>
                <Scrap w={900} h={250} bg="#f4eee0" seed={81} tex={0.55} teeth={28} depth={3} lift={1 - thirdIn * 0.6}>
                  <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
                    <InkSlam text="a" at={t.third - 5} size={120} color={RED} />
                    <Highlighter at={t.way + 2} dur={10}>
                      <div style={{ display: "flex", gap: 30 }}>
                        <InkSlam text="third" at={t.third} size={190} />
                        <InkSlam text="way." at={t.way} size={190} />
                      </div>
                    </Highlighter>
                  </div>
                </Scrap>
              </div>
            </P>
          )}
          {thirdIn > 0.9 && <Pin x={118} y={985} />}

          {/* 3. CLOSE THE | GAP. : the torn halves meet on "gap" and get taped */}
          {leftIn > 0 && (
            <P x={400} y={1405} style={{ transform: `translate(-50%,-50%) rotate(${1.5 + (1 - leftIn) * -10}deg) scale(${1.6 - 0.6 * leftIn})`, opacity: Math.min(1, leftIn * 3) }}>
              <Scrap w={560} h={210} bg="#f4eee0" seed={91} tex={0.55} teeth={20} depth={3} lift={1 - leftIn * 0.6}>
                <InkSlam text="close the" at={t.close} size={130} />
              </Scrap>
            </P>
          )}
          {gapIn > 0 && (
            <P x={810 + 100 * (1 - shut)} y={1405 + 10 * (1 - shut)} style={{ transform: `translate(-50%,-50%) rotate(${-3 + 4 * shut + (1 - gapIn) * 14}deg) scale(${1.7 - 0.7 * gapIn})`, opacity: Math.min(1, gapIn * 3) }}>
              <Scrap w={300} h={210} bg={RED} seed={95} tex={0.3} teeth={14} depth={3.5} lift={1 - gapIn * 0.6}>
                <InkSlam text="gap." at={t.gap} size={130} color="#fff" />
              </Scrap>
            </P>
          )}
          {tapeS > 0 && <Tape x={672} y={1400} rot={84} w={230} s={tapeS} />}

          {/* 4. COMPLETE THE JOURNEY */}
          {compIn > 0 && (
            <P x={540} y={1720} style={{ perspective: 1300 }}>
              <div style={{ transform: `rotateY(${14 + (1 - compIn) * 45}deg) rotateZ(2deg) scale(${1.5 - 0.5 * compIn})`, opacity: Math.min(1, compIn * 3) }}>
                <Scrap w={900} h={260} bg="#f4eee0" seed={101} tex={0.55} teeth={28} depth={3} lift={1 - compIn * 0.6}>
                  <InkSlam text="complete" at={t.complete} size={200} />
                </Scrap>
              </div>
            </P>
          )}
          {jourIn > 0 && (
            <P x={560} y={1935} style={{ transform: `translate(-50%,-50%) rotate(${-2.5 + (1 - jourIn) * -12}deg) scale(${1.6 - 0.6 * jourIn})`, opacity: Math.min(1, jourIn * 3) }}>
              <div style={{ position: "relative" }}>
                <Scrap w={820} h={200} bg={YELLOW} seed={111} tex={0.35} teeth={24} depth={3} lift={1 - jourIn * 0.6}>
                  <InkSlam text="the journey." at={t.the2} size={140} />
                </Scrap>
                <svg width={820} height={80} viewBox="0 0 820 80" style={{ position: "absolute", left: 0, top: 182, overflow: "visible" }}>
                  <path d="M250 30 C 380 52, 560 20, 770 36" stroke={RED} strokeWidth={14} fill="none" strokeLinecap="round"
                    strokeDasharray={540} strokeDashoffset={540 * (1 - under)} style={{ filter: "drop-shadow(0 3px 3px rgba(0,0,0,0.3))" }} />
                </svg>
              </div>
            </P>
          )}
          {jourIn > 0.9 && <Tape x={180} y={1872} rot={-30} w={160} />}
          {compIn > 0.9 && <Pin x={948} y={1620} />}
        </div>
        {/* cinematic finish on the wall */}
        <div style={{ position: "absolute", left: 0, top: 44, width: 1080, height: 1920, background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      </div>
    </AbsoluteFill>
  );
};
