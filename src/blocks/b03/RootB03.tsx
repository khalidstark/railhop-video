import React from "react";
import { Composition } from "remotion";
import { BlockB03, B03_FRAMES } from "./BlockB03";

export const RootB03: React.FC = () => (
  <Composition
    id="BlockB03"
    component={BlockB03}
    durationInFrames={B03_FRAMES}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ withMusic: false }}
  />
);
