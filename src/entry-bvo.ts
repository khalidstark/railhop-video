import React from "react";
import { Composition, registerRoot } from "remotion";
import { BlockVO06, VO06_FRAMES } from "./blocks/bvo/VO06";
import { BlockVO13, VO13_FRAMES } from "./blocks/bvo/VO13";

const Root: React.FC = () =>
  React.createElement(
    React.Fragment,
    null,
    React.createElement(Composition, {
      id: "BlockVO06",
      component: BlockVO06 as React.FC<Record<string, unknown>>,
      durationInFrames: VO06_FRAMES,
      fps: 30,
      width: 1080,
      height: 1920,
      defaultProps: { withMusic: false, muteVo: false },
    }),
    React.createElement(Composition, {
      id: "BlockVO13",
      component: BlockVO13 as React.FC<Record<string, unknown>>,
      durationInFrames: VO13_FRAMES,
      fps: 30,
      width: 1080,
      height: 1920,
      defaultProps: { withMusic: false, muteVo: false },
    }),
  );

registerRoot(Root);
