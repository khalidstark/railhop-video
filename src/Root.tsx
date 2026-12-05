import React from "react";
import { Composition } from "remotion";
import { Trailer, TRAILER_FRAMES } from "./Trailer";
import { BikeRide, BIKE_FRAMES } from "./bike/BikeRide";
import { Film, FILM_FRAMES } from "./film/Film";
import { TeamOutro, TEAM_FRAMES } from "./film/TeamOutro";
import { AppVO, APP_FRAMES, ClosingVO, CLOSE_FRAMES, PricesVO, PRICES_FRAMES } from "./film/Extras";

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
    <Composition id="PricesVO" component={PricesVO} durationInFrames={PRICES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="AppVO" component={AppVO} durationInFrames={APP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ClosingVO" component={ClosingVO} durationInFrames={CLOSE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TeamOutro" component={TeamOutro} durationInFrames={TEAM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Film" component={Film} durationInFrames={FILM_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BikeRide" component={BikeRide} durationInFrames={BIKE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
