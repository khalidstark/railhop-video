import React from "react";
import { Composition, registerRoot } from "remotion";
import { BlockB14, B14_FRAMES } from "./blocks/b14/BlockB14";

const Root: React.FC = () =>
  React.createElement(Composition, {
    id: "BlockB14",
    component: BlockB14 as React.FC<Record<string, unknown>>,
    durationInFrames: B14_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
    defaultProps: { withMusic: false, muteVo: false },
  });

registerRoot(Root);
