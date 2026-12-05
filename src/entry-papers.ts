import React from "react";
import { Composition, registerRoot } from "remotion";
import { InsPMedian, PMEDIAN_FRAMES } from "./film/papers/InsPMedian";
import { InsMCF, MCF_FRAMES } from "./film/papers/InsMCF";

const common = { fps: 30, width: 1080, height: 1920 } as const;

const Root: React.FC = () =>
  React.createElement(
    React.Fragment,
    null,
    React.createElement(Composition, { id: "InsPMedian", component: InsPMedian, durationInFrames: PMEDIAN_FRAMES, ...common }),
    React.createElement(Composition, { id: "InsMCF", component: InsMCF, durationInFrames: MCF_FRAMES, ...common }),
  );

registerRoot(Root);
