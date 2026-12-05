import React from "react";
import { Composition } from "remotion";
import { B07_FRAMES, BlockB07 } from "./BlockB07";

export const RootB07: React.FC = () => (
  <Composition id="BlockB07" component={BlockB07} durationInFrames={B07_FRAMES} fps={30} width={1080} height={1920} defaultProps={{}} />
);
