import React from "react";
import { Composition } from "remotion";
import { Trailer, TRAILER_FRAMES } from "./Trailer";
import { BikeRide, BIKE_FRAMES } from "./bike/BikeRide";
import { Film, FILM_FRAMES } from "./film/Film";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Trailer"
      component={Trailer}
      durationInFrames={TRAILER_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BikeRide" component={BikeRide} durationInFrames={BIKE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
