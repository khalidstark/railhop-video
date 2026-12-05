import React from "react";
import { Composition, registerRoot } from "remotion";
import { BlockB10, B10_FRAMES } from "./blocks/b10/BlockB10";

const Root: React.FC = () =>
  React.createElement(Composition, {
    id: "BlockB10",
    component: BlockB10 as React.FC<Record<string, unknown>>,
    durationInFrames: B10_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
    defaultProps: { withMusic: false, muteVo: false },
  });

registerRoot(Root);
