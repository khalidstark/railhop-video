import React from "react";
import { Composition, registerRoot } from "remotion";
import { BlockB08, B08_FRAMES } from "./blocks/b08/BlockB08";

const Root: React.FC = () =>
  React.createElement(Composition, {
    id: "BlockB08",
    component: BlockB08 as React.FC<Record<string, unknown>>,
    durationInFrames: B08_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
    defaultProps: { withMusic: false },
  });

registerRoot(Root);
