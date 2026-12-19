// 7 스프링 · 8 바운스 · 12 디즈니 12원칙 프리셋
import { spring, type SpringConfig } from "remotion";
import { EASE, keyframes, tween } from "./easing.ts";

/** 스프링 프리셋. gentle/bouncy는 목표치를 살짝 넘었다가 안착한다. */
export const SPRING = {
  /** 거의 오버슈트 없음: UI 버튼·정보 박스 */
  snappy: { damping: 22, stiffness: 220, mass: 0.6 },
  /** 살짝 넘침(약 3~5%): 기본 등장 */
  gentle: { damping: 13, stiffness: 140, mass: 0.8 },
  /** 크게 넘침: 친근한 강조·숫자 팝 */
  bouncy: { damping: 8, stiffness: 170, mass: 0.7 },
} as const satisfies Record<string, Partial<SpringConfig>>;

export type SpringName = keyof typeof SPRING;

/** 0→1 스프링. delay는 프레임. */
export function springIn(frame: number, fps: number, preset: SpringName = "gentle", delay = 0): number {
  return spring({ frame: frame - delay, fps, config: SPRING[preset] });
}

/** 바운스 낙하: from(위)에서 to(바닥)까지 떨어지며 점점 약하게 튕긴다. */
export function dropBounce(
  frame: number,
  range: readonly [number, number],
  [from, to]: readonly [number, number],
  fps = 30,
): number {
  return tween(frame, range, [from, to], { ease: EASE.bounce, fps });
}

// ── 디즈니 12원칙 ─────────────────────────────────────────

/** 1 스쿼시&스트레치: 속도(0~1)에 따라 늘이고, 부피는 유지한다. */
export function squashStretch(speed: number, axis: "y" | "x" = "y", amount = 0.25) {
  const s = 1 + Math.min(Math.max(speed, -1), 1) * amount;
  const inv = 1 / s;
  return axis === "y" ? { scaleX: inv, scaleY: s } : { scaleX: s, scaleY: inv };
}

/** 2 예비동작: 0→1로 가기 전에 반대 방향(pull)으로 살짝 당겼다가 출발. */
export function anticipation(frame: number, start: number, frames: number, pull = -0.08, fps = 30) {
  const wind = Math.max(2, Math.round(frames * 0.3));
  return keyframes(
    frame,
    [
      { at: start, value: 0 },
      { at: start + wind, value: pull, ease: "inOut" },
      { at: start + frames, value: 1, ease: "out" },
    ],
    fps,
  );
}

/** 5 후속동작/겹침: 본체보다 lag 프레임 늦게 같은 스프링으로 따라온다. */
export function followThrough(frame: number, fps: number, lag = 4, preset: SpringName = "bouncy") {
  return springIn(frame, fps, preset, lag);
}

/** 7 호(Arc): 직선 대신 포물선 경로. t는 이징된 0~1. */
export function arc(
  t: number,
  from: { x: number; y: number },
  to: { x: number; y: number },
  height = 120,
) {
  const cx = (from.x + to.x) / 2;
  const cy = Math.min(from.y, to.y) - height;
  const u = 1 - t;
  return {
    x: u * u * from.x + 2 * u * t * cx + t * t * to.x,
    y: u * u * from.y + 2 * u * t * cy + t * t * to.y,
  };
}

/** 10 과장: 변화량을 factor배로 키운다(기본 1.2). */
export const exaggerate = (value: number, rest = 0, factor = 1.2) => rest + (value - rest) * factor;
