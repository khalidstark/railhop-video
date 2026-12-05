import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Finish, useFonts } from "../../kit";
import { Fx, Key, QRCard, ScanPrint, Slam, Still, World, camAt, clamp, prog, zoomSpeed } from "./common";

/*
 * INSERT InsMCF: plays in the narration gap of vo13 (between frame 345 and 346).
 * vo13 still (f262, MIN-COST FLOW card) → push → zoom to the card QR → dive into the real paper:
 * L. R. Ford Jr. & D. R. Fulkerson, "A Simple Algorithm for Finding Maximal Network Flows and an Application to the
 * Hitchcock Problem", Canadian Journal of Mathematics 9 (1957) 210–218 (scan from a University of Michigan course page).
 * Highlights: the method sentence and the shipping-problem statement (p. 214). Pull back to vo13 f345 (last frame before the cut).
 */
export const MCF_FRAMES = 234;

const STILL_IN = "vo13_f262_clean.png"; // burned caption "TO" painted out
const STILL_OUT = "vo13_f345.png";

// page scans: 1437 x 2158 px (220 dpi)
const SW = 1437, SH = 2158;
const TITLE = { x: -1000, y: -1500, s: 0.6, rot: -2.5 };
const PAGE = { x: -520, y: -700, s: 0.7, rot: 0.8 };

// highlight rects on p. 214 (source px, from tesseract word boxes)
const METHOD: [number, number, number, number][] = [
  [1077, 293, 247, 32], // "We shall propose"
  [258, 330, 1066, 32], // "another computation for the problem which will amount to solving a sequence"
  [258, 367, 654, 32], // "of flow problems of a particularly simple kind."
];
const PROBLEM: [number, number, number, number][] = [
  [261, 1056, 1066, 32], // "A physical interpretation of the problem is that there are m originating points"
  [263, 1092, 1062, 32], // "for a commodity, the ith point having a_i units, and n destinations, the jth"
  [261, 1129, 1066, 32], // "one requiring b_j units. If d_ij is the cost, per unit of commodity, of shipping"
  [263, 1166, 1012, 32], // "from origin i to destination j, find a shipping programme of minimal cost."
];
const M_T: [number, number][] = [[117, 120], [120, 133], [133, 141]];
const P_T: [number, number][] = [[156, 164], [164, 172], [172, 180], [180, 188]];

const STILL_KEYS: Key[] = [
  [0, 540, 960, 1],
  [34, 430, 1110, 1.08],
  [62, 556, 1126, 2.5],
  [78, 558, 1125, 7],
];
const STILL_OUT_KEYS: Key[] = [
  [206, 540, 960, 1.7],
  [222, 540, 960, 1],
];
const WALL_KEYS: Key[] = [
  [66, -534, -1240, 0.75],
  [88, -534, -1240, 1.55],
  [102, -534, -1236, 1.6],
  [116, 35, -445, 1.36],
  [140, 35, -440, 1.39],
  [154, 35, 92, 1.36],
  [190, 35, 130, 1.39],
  [202, 10, 250, 1.16],
  [206, 10, 245, 1.14],
  [220, 0, 200, 0.4],
];

export const InsMCF: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const k = (t: [number, number]) => prog(f, t[0], t[1], (x) => x);
  const hl = [...METHOD.map((r, i) => ({ r, k: k(M_T[i]) })), ...PROBLEM.map((r, i) => ({ r, k: k(P_T[i]) }))];

  const stillOp = interpolate(f, [66, 78], [1, 0], clamp);
  const stillBlur = interpolate(f, [62, 78], [0, 12], clamp);
  const wallOp = interpolate(f, [66, 76, 208, 220], [0, 1, 1, 0], clamp);
  const wallBlur = Math.min(10, zoomSpeed(WALL_KEYS, f) * 90);
  const outOp = interpolate(f, [206, 218], [0, 1], clamp);
  const [, , , zs] = camAt(STILL_OUT_KEYS, f);

  return (
    <AbsoluteFill style={{ background: "#0b0b0f" }}>
      <World keys={WALL_KEYS} opacity={wallOp} blur={wallBlur}>
        <ScanPrint src="cjm1957_p210.png" sw={SW} sh={SH} s={TITLE.s} x={TITLE.x} y={TITLE.y} rot={TITLE.rot} seed={31}
          label="Canadian Journal of Mathematics 9 (1957) 210" />
        <ScanPrint src="cjm1957_p214.png" sw={SW} sh={SH} s={PAGE.s} x={PAGE.x} y={PAGE.y} rot={PAGE.rot} seed={44} hl={hl} />
        <QRCard qr="qr_ff1957.png" title="Ford & Fulkerson, 1957" x={-330} y={380} rot={-2}
          lines={["Can. J. Math. 9, 210–218", "doi.org/10.4153/CJM-1957-024-0"]} seed={12} w={560} />
      </World>
      <Still src={STILL_IN} keys={STILL_KEYS} opacity={stillOp} blur={stillBlur} />
      {f >= 206 && <Still src={STILL_OUT} keys={STILL_OUT_KEYS} opacity={outOp} blur={Math.max(0, (zs - 1) * 8)} />}

      <AbsoluteFill style={{ top: 1290, height: 400, alignItems: "center" }}>
        <Slam text="Ford & Fulkerson" at={80} out={114} size={128} step={1} />
        <Slam text="1957" at={90} out={114} size={210} step={2} style={{ marginTop: 6 }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: wallOp }}>
        <Finish />
      </AbsoluteFill>

      {/* SFX only: no voice, no music (the film's bed continues underneath) */}
      <Fx at={26} src="whoosh_cine" vol={0.3} />
      <Fx at={60} src="swipe_zoom" vol={0.42} />
      <Fx at={73} src="paper_flick" own vol={0.55} />
      <Fx at={80} src="zoom_impact" vol={0.3} />
      <Fx at={108} src="paper_flick" own vol={0.3} />
      <Fx at={117} src="sweep" vol={0.18} />
      <Fx at={119} src="marker_swipe" own vol={0.4} />
      <Fx at={132} src="marker_swipe" own vol={0.35} />
      <Fx at={146} src="paper_flick" own vol={0.25} />
      <Fx at={156} src="marker_swipe" own vol={0.4} />
      <Fx at={164} src="marker_swipe" own vol={0.35} />
      <Fx at={172} src="marker_swipe" own vol={0.4} />
      <Fx at={180} src="marker_swipe" own vol={0.35} />
      <Fx at={200} src="whoosh_fast" vol={0.42} />
    </AbsoluteFill>
  );
};
