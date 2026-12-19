// 21 모션 블러 · 22 비네팅 · 23 스톱모션 · 24 프레임 드랍
import { random } from "remotion";

/** 비네팅 오버레이 스타일. 가장자리를 어둡게 해 시선을 중앙으로 모은다. */
export function vignetteStyle({ strength = 0.55, inner = 55 } = {}) {
  const s = Math.min(Math.max(strength, 0), 0.9);
  return {
    position: "absolute" as const,
    inset: 0,
    pointerEvents: "none" as const,
    background: `radial-gradient(ellipse at center, rgba(0,0,0,0) ${inner}%, rgba(0,0,0,${s}) 100%)`,
  };
}

/**
 * 간이 모션 블러 반경(px): 프레임당 이동 픽셀에 비례, 최대 14px.
 * 정밀한 잔상은 @remotion/motion-blur의 <CameraMotionBlur>를 쓴다.
 */
export const motionBlurPx = (pxPerFrame: number) => Math.min(Math.abs(pxPerFrame) * 0.3, 14);

/** 빠른 이동으로 보는 기준(프레임당 px). 이 이상이면 블러 필수. */
export const FAST_MOTION_PX_PER_FRAME = 25;

/**
 * 프레임 드랍: 30fps 타임라인을 targetFps(기본 10, 2~12)로 끊는다.
 * 반환 프레임을 <Freeze frame={...}>에 넣는다.
 */
export function frameDrop(frame: number, fps: number, targetFps = 10): number {
  const t = Math.min(Math.max(targetFps, 2), 12);
  const hold = fps / t;
  return Math.floor(Math.floor(frame / hold) * hold);
}

/** 스톱모션 흔들림: 한 장씩 옮겨 찍은 듯 단계마다 위치·각도가 조금씩 바뀐다. */
export function stopMotionJitter(frame: number, fps: number, { stepFps = 8, px = 3, deg = 0.8, seed = "sm" } = {}) {
  const step = Math.floor(frame / (fps / stepFps));
  const r = (k: string) => random(`${seed}-${k}-${step}`) * 2 - 1;
  return `translate(${(r("x") * px).toFixed(2)}px, ${(r("y") * px).toFixed(2)}px) rotate(${(r("r") * deg).toFixed(2)}deg)`;
}
