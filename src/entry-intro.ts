import React from "react";
import { Composition, registerRoot } from "remotion";
import { Intro, INTRO_FRAMES } from "./film/Intro";

const Root: React.FC = () =>
  React.createElement(Composition, {
    id: "Intro",
    component: Intro as React.FC<Record<string, unknown>>,
    durationInFrames: INTRO_FRAMES,
    fps: 30,
    width: 1080,
    height: 1920,
  });

registerRoot(Root);
