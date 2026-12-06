import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Finish, Sfx, YELLOW, clamp, prog, setSfxDuck, useFonts } from "../../kit";
import { At, Captions, Flash, LogoMark, OnCam, Slam, TEAL, media, spansOf, words } from "./common";
import { Big, bigHides } from "./dedupe";
import track from "../../../public/blocks/bvo/map_hub_track.json";

/* 06_VO_so-we-built-railhop (10.76 s). Audio from frame 0, untouched. */
export const VO06_FRAMES = 323;

// word starts (mlx-whisper large-v3-turbo on the source), spelled as in the script
const W: [number, string][] = [
  [0.0, "So"], [0.42, "we"], [0.74, "built"], [0.96, "RAILHOP"], [1.6, "shared"], [1.88, "bikes"], [2.24, "around"], [2.58, "each"], [2.94, "monorail"],
  [3.36, "station"], [3.88, "Each"], [4.1, "station"], [4.5, "is"], [4.76, "a"], [4.86, "hub"], [5.12, "It"], [5.3, "serves"], [5.62, "the"],
  [5.82, "nearby"], [6.18, "neighbourhoods"], [6.88, "which"], [7.08, "we"], [7.22, "call"], [7.54, "zones"], [8.52, "And"], [8.72, "each"],
  [8.94, "zone"], [9.24, "has"], [9.56, "its"], [9.82, "own"], [10.04, "parking"], [10.34, "spots"],
];
const WORDS = words(W, 10.66, new Set(["RAILHOP", "bikes", "monorail", "hub", "zones", "spots"]));
const SPANS = spansOf(WORDS);
const inVoice = (f: number, pre = 2, post = 2) => SPANS.some(([a, b]) => f >= a - pre && f <= b + post);
setSfxDuck((f) => (inVoice(f, 4, 6) ? 0.16 : 1), "BlockVO06");

const A_END = 48; // on her: "So we built RAILHOP"
const B_END = 88; // GIS map, the whole monorail line: "shared bikes around each"
const C_END = 118; // GIS map: the monorail line, diving into the station: "monorail station."
// D: GIS map, hub -> zones -> spots

/* big headline words on screen [from, to) — the caption never repeats them at the same time */
const BIGS: Big[] = [
  [27, A_END, "Railhop"],
  [143, 178, "Hub"],
  [220, 276, "6 Zones"],
  [296, VO06_FRAMES, "27 Spots"],
];
const hidden = bigHides(BIGS);

type T = { st: [number, number]; z007: [number, number] };
const TR = track as unknown as T[];

const MapCredit: React.FC = () => (
<div style={{ position: "absolute", left: 0, right: 0, bottom: 34, textAlign: "center", fontFamily: "Montserrat, Arial", fontWeight: 600, fontSize: 20,
        color: "rgba(255,255,255,0.62)", letterSpacing: 0.5 }}>
        RAILHOP GIS map · El Musheer Ahmed Ismail station · Buildings: GlobalBuildingAtlas · © OpenStreetMap contributors © CARTO
      </div>
);

const MapScene: React.FC = () => {
  const f = useCurrentFrame();
  if (f < C_END) return null;
  const i = Math.min(TR.length - 1, f - C_END);
  const st = TR[i].st;
  const hubO = interpolate(f, [C_END + 4, C_END + 12, 166, 176], [0, 1, 1, 0], clamp);
  const ring = (k: number) => {
    const t = ((f - C_END + k * 14) % 42) / 42;
    return <circle key={k} cx={st[0]} cy={st[1]} r={30 + t * 150} fill="none" stroke={TEAL} strokeWidth={6 * (1 - t)} opacity={(1 - t) * hubO} />;
  };
  const zonesO = interpolate(f, [222, 226, 266, 274], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill>
      <Sequence from={C_END} layout="none">
        <OffthreadVideo src={media("map_hub.mp4")} muted style={{ width: 1080, height: 1920, filter: "contrast(1.06) saturate(1.05)" }} />
      </Sequence>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5) 100%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
        {[0, 1, 2].map(ring)}
        <circle cx={st[0]} cy={st[1]} r={26} fill={TEAL} opacity={0.5 * hubO} style={{ filter: "blur(10px)" }} />
      </svg>
      {/* "HUB" stands up on the map, over the station */}
      {f >= 143 && f < 178 && (
        <At x={st[0]} y={st[1] - 250} style={{ perspective: 1100, opacity: hubO }}>
          <div style={{ transform: "rotateX(24deg) rotateY(-10deg)" }}>
            <Slam text="Hub" at={143} size={330} color={YELLOW} step={2} />
          </div>
        </At>
      )}
      {f >= 220 && f < 276 && (
        <At x={540} y={420} style={{ perspective: 1200, opacity: zonesO }}>
          <div style={{ transform: "rotateX(28deg)", display: "flex", alignItems: "flex-end", gap: 30 }}>
            <Slam text="6" at={220} size={300} color={YELLOW} />
            <Slam text="Zones" at={223} size={230} color="#fff" step={1} />
          </div>
        </At>
      )}
      {f >= 296 && (
        <At x={540} y={400} style={{ perspective: 1200 }}>
          <div style={{ transform: "rotateX(28deg)", display: "flex", alignItems: "flex-end", gap: 30 }}>
            <Slam text="27" at={296} size={300} color={YELLOW} step={2} />
            <Slam text="Spots" at={300} size={230} color="#fff" step={1} />
          </div>
        </At>
      )}
      <MapCredit />
    </AbsoluteFill>
  );
};

const Sound: React.FC<{ withMusic: boolean; muteVo: boolean }> = ({ withMusic, muteVo }) => (
  <>
    <Audio src={staticFile("blocks/bvo/c06_voice.wav")} volume={muteVo ? 0 : 1} />
    {withMusic && (
      <Audio src={staticFile("music/deep_urban_vocalgap.mp3")} startFrom={30 * 20}
        volume={(f) => (inVoice(f, 12, 10) ? 0.085 : 0.38) * interpolate(f, [0, 10, VO06_FRAMES - 12, VO06_FRAMES - 1], [0, 1, 1, 0], clamp)} />
    )}
    <Sfx at={4} src="electric_hum" vol={0.25} dur={40} />
    <Sfx at={27} src="trailer_whoosh_impact" vol={0.45} />
    <Sfx at={44} src="bass_hit" vol={0.6} />
    <Sfx at={A_END - 2} src="whoosh_cine" vol={0.45} />
    <Sfx at={55} src="electric_whoosh" vol={0.5} />
    <Sfx at={80} src="bike_spin_fast" vol={0.25} dur={24} />
    <Sfx at={B_END - 2} src="whoosh_fast" vol={0.4} />
    <Sfx at={143} src="hard_pop" vol={0.4} />
    <Sfx at={160} src="tech_slide" vol={0.35} />
    <Sfx at={220} src="sweep" vol={0.35} />
    <Sfx at={258} src="whoosh_cine" vol={0.35} />
    <Sfx at={296} src="bubble_pop" vol={0.45} />
  </>
);

export const BlockVO06: React.FC<{ withMusic?: boolean; muteVo?: boolean }> = ({ withMusic = false, muteVo = false }) => {
  useFonts();
  const f = useCurrentFrame();
  const zA = (fr: number) => 1.0 + 0.05 * prog(fr, 0, A_END, (x) => x) + 0.05 * prog(fr, 30, 38) ;
  const draw = prog(f, 4, 26, Easing.inOut(Easing.cubic));
  const nodes = prog(f, 20, 30, Easing.out(Easing.back(2)));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <OnCam clip="c06" from={0} to={A_END} zoom={zA}
        behind={
          <>
            <At x={440} y={250} style={{ transform: `translate(-50%,-50%) rotateY(-14deg) scale(${1 + 0.06 * prog(f, 0, A_END, (x) => x)})` }}>
              <LogoMark size={340} draw={draw} nodes={nodes} />
            </At>
            {f >= 27 && (
              <At x={540} y={560} style={{ transform: "translate(-50%,-50%) rotateY(14deg)" }}>
                <Slam text="Railhop" at={27} size={285} color={YELLOW} step={2} />
              </At>
            )}
          </>
        } />

      {/* the whole East Nile monorail line on the real GIS map (no tyre shot here: straight from her to the map) */}
      {f >= A_END && f < B_END && (
        <Sequence from={A_END} durationInFrames={B_END - A_END} layout="none">
          <AbsoluteFill style={{ transform: `scale(${1.0 + 0.1 * prog(f, A_END, B_END + 4, Easing.inOut(Easing.cubic))})`, transformOrigin: "50% 62%" }}>
            <OffthreadVideo src={media("map_overview.mp4")} startFrom={6} muted style={{ width: 1080, height: 1920, filter: "contrast(1.06) saturate(1.05)" }} />
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5) 100%)" }} />
          </AbsoluteFill>
          <MapCredit />
        </Sequence>
      )}

      {/* the monorail line and its stations on the GIS map, diving into El Musheer station (continuous with the map scene) */}
      {f >= B_END && f < C_END && (
        <Sequence from={B_END} durationInFrames={C_END - B_END} layout="none">
          <AbsoluteFill>
            <OffthreadVideo src={media("map_line.mp4")} muted style={{ width: 1080, height: 1920, filter: "contrast(1.06) saturate(1.05)" }} />
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5) 100%)" }} />
            <MapCredit />
          </AbsoluteFill>
        </Sequence>
      )}

      {f < 2 && <AbsoluteFill><Img src={media("c06_f2.jpg")} style={{ width: 1080, height: 1920 }} /></AbsoluteFill>}
      <MapScene />

      <Flash at={A_END} dur={6} peak={0.35} />
      <Flash at={B_END} dur={5} peak={0.4} />
      <Captions words={WORDS} hide={hidden} />
      <Finish />
      <Sound withMusic={withMusic} muteVo={muteVo} />
    </AbsoluteFill>
  );
};
