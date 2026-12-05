import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { BODY, Finish, useFonts } from "../../kit";
import { Fx, Key, Mark, P, QRCard, Slam, Still, Tag, Tape, World, camAt, clamp, prog, torn, zoomSpeed } from "./common";

/*
 * INSERT InsPMedian: plays in the narration gap of b07 at frame 642 (starts and ends on that exact still).
 * Hakimi, S. L. (1964) Operations Research 12(3):450–459, doi 10.1287/opre.12.3.450.
 * The full text is paywalled and the publisher's first-page preview is behind bot protection, so the print on the wall is
 * the publisher's own abstract page (INFORMS article page, verbatim text, archived copy at web.archive.org 2 Mar 2026).
 */
export const PMEDIAN_FRAMES = 225;

const STILL = "b07_f642.png";

/* verbatim from https://pubsonline.informs.org/doi/abs/10.1287/opre.12.3.450 (Abstract) */
const A0 = "The concepts of the “center” and ";
const A1 = "the “median vertex” of a graph";
const A2 = " are generalized to the “absolute center” and ";
const A3 = "the “absolute median” of a weighted graph (a graph with weights attached to its vertices as well as to its branches)";
const A4 =
  ". These results are used to find the optimum location of a “switching center” in a communication network and to locate the best place to build a “police station” in a highway system. ";
const A5 = "It is shown that the optimum location of a switching center is always at a vertex of the communication network";
const A6 = " while the best location for the police station is not necessarily at an intersection. Procedures for finding these locations are given.";

const PW = 960; // print width (world px)
const PX = -480, PY = -720;

const AbstractPrint: React.FC<{ k1: number; k2: number; k3: number }> = ({ k1, k2, k3 }) => (
  <div style={{ position: "absolute", left: PX, top: PY, width: PW, transform: "rotate(-0.8deg)",
    filter: "drop-shadow(0 30px 26px rgba(0,0,0,0.42)) drop-shadow(0 4px 4px rgba(0,0,0,0.3))" }}>
    <div style={{ position: "relative", clipPath: torn(57, 1.0), background: "#f8f5ee", padding: "64px 70px 70px", boxSizing: "border-box", overflow: "hidden" }}>
      <Img src={P("paper_old.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.3, mixBlendMode: "multiply" }} />
      <div style={{ position: "relative", color: "#16161a" }}>
        <div style={{ fontFamily: "Menlo, monospace", fontSize: 17, color: "rgba(20,20,24,0.55)", letterSpacing: 0.5, marginBottom: 30 }}>
          pubsonline.informs.org/doi/abs/10.1287/opre.12.3.450
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 21, letterSpacing: 3.5, textTransform: "uppercase", color: "#7a1d1d" }}>
          Operations Research · Vol. 12, No. 3 · 1964
        </div>
        <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 700, fontSize: 50, lineHeight: 1.12, marginTop: 18 }}>
          Optimum Locations of Switching Centers and the Absolute Centers and Medians of a Graph
        </div>
        <div style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: 32, marginTop: 20 }}>S. L. Hakimi</div>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 19, color: "rgba(20,20,24,0.6)", marginTop: 10 }}>
          Published Online: 1 Jun 1964 · https://doi.org/10.1287/opre.12.3.450
        </div>
        <div style={{ height: 2, background: "rgba(20,20,24,0.25)", margin: "30px 0 26px" }} />
        <div style={{ fontFamily: "Georgia, serif", fontWeight: 700, fontSize: 34, marginBottom: 14 }}>Abstract</div>
        <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 35, lineHeight: 1.52, textAlign: "left" }}>
          {A0}
          <Mark k={k1}>{A1}</Mark>
          {A2}
          <Mark k={k2}>{A3}</Mark>
          {A4}
          <Mark k={k3}>{A5}</Mark>
          {A6}
        </div>
      </div>
    </div>
    <Tape x={150} y={-4} rot={-11} w={190} />
    <Tape x={PW - 150} y={-2} rot={8} w={190} />
  </div>
);

const STILL_KEYS: Key[] = [
  [0, 540, 960, 1],
  [42, 525, 925, 1.07],
  [70, 298, 1046, 2.6],
  [84, 298, 1046, 7.5],
];
const STILL_OUT_KEYS: Key[] = [
  [200, 520, 900, 1.8],
  [215, 540, 960, 1],
];
const WALL_KEYS: Key[] = [
  [72, 0, -40, 0.55],
  [96, 0, -20, 1.06],
  [140, 0, 0, 1.12],
  [170, 0, 90, 1.16],
  [196, 0, 110, 1.16],
  [214, 0, 40, 0.4],
];

export const InsPMedian: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const k1 = prog(f, 104, 111, (x) => x);
  const k2 = prog(f, 114, 138, (x) => x);
  const k3 = prog(f, 146, 172, (x) => x);

  const stillOp = interpolate(f, [72, 84], [1, 0], clamp);
  const stillBlur = interpolate(f, [68, 84], [0, 12], clamp);
  const wallOp = interpolate(f, [72, 82, 202, 214], [0, 1, 1, 0], clamp);
  const wallBlur = Math.min(10, zoomSpeed(WALL_KEYS, f) * 90);
  const outOp = interpolate(f, [200, 213], [0, 1], clamp);
  const [, , , zs] = camAt(STILL_OUT_KEYS, f);

  return (
    <AbsoluteFill style={{ background: "#0b0b0f" }}>
      <World keys={WALL_KEYS} opacity={wallOp} blur={wallBlur}>
        <AbstractPrint k1={k1} k2={k2} k3={k3} />
        <QRCard qr="qr_hakimi.png" title="Hakimi, 1964" x={-20} y={610} rot={2.2} seed={21} w={560}
          lines={["Operations Research 12(3), 450–459", "doi.org/10.1287/opre.12.3.450"]} />
        <div style={{ position: "absolute", left: -430, top: 600 }}>
          <Tag x={0} y={0} at={139} rot={-2.5} size={30}>weight = demand</Tag>
          <Tag x={10} y={92} at={173} rot={1.5} size={30}>spot = street node</Tag>
        </div>
      </World>
      <Still src={STILL} keys={STILL_KEYS} opacity={stillOp} blur={stillBlur} />
      {f >= 200 && <Still src={STILL} keys={STILL_OUT_KEYS} opacity={outOp} blur={Math.max(0, (zs - 1) * 8)} />}

      <AbsoluteFill style={{ top: 70, height: 260, alignItems: "center" }}>
        <Slam text="Hakimi, 1964" at={84} out={122} size={190} step={1} />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: wallOp }}>
        <Finish />
      </AbsoluteFill>

      {/* SFX only: no voice, no music (the film's bed continues underneath) */}
      <Fx at={34} src="whoosh_cine" vol={0.3} />
      <Fx at={67} src="swipe_zoom" vol={0.42} />
      <Fx at={79} src="paper_flick" own vol={0.55} />
      <Fx at={85} src="zoom_impact" vol={0.3} />
      <Fx at={104} src="marker_swipe" own vol={0.35} />
      <Fx at={114} src="sweep" vol={0.16} />
      <Fx at={116} src="marker_swipe" own vol={0.4} />
      <Fx at={128} src="marker_swipe" own vol={0.32} />
      <Fx at={139} src="paper_flick" own vol={0.3} />
      <Fx at={146} src="marker_swipe" own vol={0.4} />
      <Fx at={158} src="marker_swipe" own vol={0.35} />
      <Fx at={173} src="paper_flick" own vol={0.3} />
      <Fx at={196} src="whoosh_fast" vol={0.42} />
    </AbsoluteFill>
  );
};

