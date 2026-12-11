import React from "react";
import { Composition } from "remotion";
import { STICK_DURATION, STICK_FPS, StickDemo, StickExtras } from "./StickDemo";

export const RootStick: React.FC = () => (
  <>
    <Composition id="StickDemo" component={StickDemo} durationInFrames={STICK_DURATION} fps={STICK_FPS} width={1920} height={1080} />
    <Composition id="StickExtras" component={StickExtras} durationInFrames={6 * STICK_FPS} fps={STICK_FPS} width={1920} height={1080} />
  </>
);
