// 24원칙 유틸 시연 (9:16, 30fps, 12초). 무음.
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import {
  DEPTH,
  KenBurnsStill,
  MatchCut,
  StopMotion,
  Typewriter,
  Vignette,
  anticipation,
  arc,
  cascade,
  dollyZoom,
  enter,
  exit,
  hardCutZoom,
  motionBlurPx,
  parallax,
  springIn,
  squashStretch,
  tween,
} from "../src/index.ts";

const YELLOW = "#FFD400";
const FONT = '"Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

const Title: React.FC<{ words: string[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const zoom = hardCutZoom(frame, 60, fps); // 2초 지점 강조: 0.1초 안에 115%
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `scale(${zoom})` }}>
      {words.map((w, i) => (
        <div key={w} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 150, color: YELLOW, ...cascade(frame, i, { gap: 5 }) }}>
          {w}
        </div>
      ))}
    </AbsoluteFill>
  );
};

const Principles: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = springIn(frame, fps, "bouncy", 20);
  const push = anticipation(frame, 30, 24);
  const t = tween(frame, [45, 75], [0, 1], { ease: "inOut" });
  const p = arc(t, { x: 140, y: 1500 }, { x: 940, y: 1500 }, 420);
  const prev = arc(tween(frame - 1, [45, 75], [0, 1]), { x: 140, y: 1500 }, { x: 940, y: 1500 }, 420);
  const v = Math.hypot(p.x - prev.x, p.y - prev.y);
  const ss = squashStretch(Math.min(v / 60, 1), "x");
  return (
    <AbsoluteFill style={{ background: "#101018" }}>
      <div style={{ position: "absolute", top: 260, left: 90, right: 90, fontFamily: FONT, fontSize: 64, color: "white", fontWeight: 700 }}>
        <Typewriter text="키프레임 사이엔 늘 이징을 넣는다." cps={14} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 620,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 260,
          color: YELLOW,
          transform: `scale(${pop})`,
        }}
      >
        24
      </div>
      <div style={{ position: "absolute", top: 1100, left: 140, fontSize: 120, color: "white", transform: `translateX(${push * 640}px)` }}>→</div>
      <div
        style={{
          position: "absolute",
          left: p.x - 50,
          top: p.y - 50,
          width: 100,
          height: 100,
          borderRadius: 50,
          background: YELLOW,
          filter: `blur(${motionBlurPx(v)}px)`,
          transform: `scale(${ss.scaleX}, ${ss.scaleY})`,
        }}
      />
    </AbsoluteFill>
  );
};

const Layers: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = tween(frame, [0, 90], [0, -260]);
  const dz = dollyZoom(frame, [0, 90]);
  const layer = (depth: number, color: string, top: number, h: number) => (
    <div style={{ position: "absolute", left: -300, right: -300, top, height: h, background: color, transform: `translateX(${parallax(cam, depth)}px)` }} />
  );
  return (
    <AbsoluteFill style={{ background: "#0b1d33" }}>
      <AbsoluteFill style={{ transform: `scale(${dz.background})` }}>
        {layer(DEPTH.background, "#1f3b5c", 900, 500)}
        {layer(DEPTH.midground, "#2f5d8a", 1250, 350)}
      </AbsoluteFill>
      {layer(DEPTH.foreground, "#0a0a0a", 1550, 400)}
      <div style={{ position: "absolute", top: 1180, left: 440, width: 200, height: 380, borderRadius: 100, background: YELLOW, transform: `scale(${dz.foreground})` }} />
      <Vignette strength={0.6} />
    </AbsoluteFill>
  );
};

const Paper: React.FC = () => {
  const frame = useCurrentFrame();
  const out = exit(frame, 45, 12);
  return (
    <AbsoluteFill style={{ background: "#e9e1cf", opacity: out }}>
      <StopMotion stepFps={8}>
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 130, color: "#2a2018", opacity: enter(frame, 0, 10) }}>스톱모션</div>
        </AbsoluteFill>
      </StopMotion>
    </AbsoluteFill>
  );
};

export const MotionDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "black" }}>
    <Sequence durationInFrames={90}>
      <KenBurnsStill src={staticFile("demo-still.jpg")} />
      <Title words={["모션", "원칙", "24"]} />
    </Sequence>
    <Sequence from={90} durationInFrames={90}>
      <Principles />
    </Sequence>
    <Sequence from={180} durationInFrames={90}>
      <Layers />
    </Sequence>
    <Sequence from={270} durationInFrames={60}>
      <Paper />
    </Sequence>
    <Sequence from={330} durationInFrames={30}>
      <MatchCut images={[1, 2, 3, 4].map((i) => staticFile(`match-${i}.jpg`))} rate={15} />
    </Sequence>
  </AbsoluteFill>
);
