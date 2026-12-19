// 바로 쓰는 컴포넌트: 켄 번스+비네팅 정지 컷, 타입라이터, 매치 컷, 프레임 드랍, 스톱모션, 스피드 램프
import React from "react";
import { AbsoluteFill, Freeze, Img, useCurrentFrame, useVideoConfig } from "remotion";
import { kenBurns, speedRampFrame, type KenBurnsOptions, type SpeedRampOptions } from "./camera.ts";
import { frameDrop, stopMotionJitter, vignetteStyle } from "./fx.ts";
import { caretOn, matchCutIndex, typewriter } from "./sequence.ts";

export const Vignette: React.FC<{ strength?: number; inner?: number }> = (p) => <div style={vignetteStyle(p)} />;

/**
 * 정지 사진·스톡 이미지 기본형: 켄 번스(100→108%) + 비네팅.
 * 정지 이미지는 이 컴포넌트로만 깐다(체크 스크립트가 확인).
 */
export const KenBurnsStill: React.FC<{
  src: string;
  durationInFrames?: number;
  motion?: KenBurnsOptions;
  vignette?: false | { strength?: number; inner?: number };
  fit?: "cover" | "contain";
}> = ({ src, durationInFrames, motion, vignette = {}, fit = "cover" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames: d, fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img
        src={src}
        style={{ width: "100%", height: "100%", objectFit: fit, transform: kenBurns(frame, durationInFrames ?? d, motion, fps) }}
      />
      {vignette !== false && <Vignette {...vignette} />}
    </AbsoluteFill>
  );
};

export const Typewriter: React.FC<{
  text: string;
  cps?: number;
  start?: number;
  caret?: boolean;
  style?: React.CSSProperties;
}> = ({ text, cps, start, caret = true, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = typewriter(frame, text, fps, { cps, start });
  return (
    <span style={style}>
      {t.visible}
      {caret && <span style={{ opacity: !t.done || caretOn(frame, fps) ? 1 : 0 }}>▍</span>}
    </span>
  );
};

/** 매치 컷: 같은 자리에 비슷한 모양 이미지를 초당 10~20장으로 교차. */
export const MatchCut: React.FC<{ images: string[]; rate?: number; fit?: "cover" | "contain" }> = ({
  images,
  rate = 15,
  fit = "cover",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const src = images[matchCutIndex(frame, fps, images.length, rate)];
  return (
    <AbsoluteFill>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: fit }} />
    </AbsoluteFill>
  );
};

/** 프레임 드랍: 자식 전체를 targetFps(기본 10)로 끊어 보이게 한다. */
export const FrameDrop: React.FC<{ targetFps?: number; children: React.ReactNode }> = ({ targetFps = 10, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <Freeze frame={frameDrop(frame, fps, targetFps)}>{children}</Freeze>;
};

/** 스톱모션: 프레임 드랍 + 단계별 흔들림(종이·인쇄물 질감용). */
export const StopMotion: React.FC<{ stepFps?: number; seed?: string; children: React.ReactNode }> = ({
  stepFps = 8,
  seed,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ transform: stopMotionJitter(frame, fps, { stepFps, seed }) }}>
      <FrameDrop targetFps={stepFps}>{children}</FrameDrop>
    </AbsoluteFill>
  );
};

/** 스피드 램프: 영상당 0~1회. 자식(OffthreadVideo 등)의 시간을 재매핑한다. */
export const SpeedRamp: React.FC<SpeedRampOptions & { children: React.ReactNode }> = ({ children, ...o }) => {
  const frame = useCurrentFrame();
  return <Freeze frame={Math.round(speedRampFrame(frame, o))}>{children}</Freeze>;
};
