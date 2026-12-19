import React from "react";
import { Composition } from "remotion";
import { MotionDemo } from "./MotionDemo.tsx";

export const Root: React.FC = () => (
  <Composition id="MotionDemo" component={MotionDemo} durationInFrames={360} fps={30} width={1080} height={1920} />
);
