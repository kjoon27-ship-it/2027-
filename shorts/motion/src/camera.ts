// 11 스피드 램프 · 14 켄 번스 · 15 패럴랙스 · 16 슬로 드리프트 · 17 하드 컷 · 18 돌리 줌
import { Easing } from "remotion";
import { EASE, LINEAR_MIN_SECONDS, tween } from "./easing.ts";

export type KenBurnsOptions = {
  /** 시작/끝 배율. 기본 1 → 1.08 */
  fromScale?: number;
  toScale?: number;
  /** 이동량(%). 기본 0 → -2 (살짝 왼쪽) */
  fromX?: number;
  toX?: number;
  fromY?: number;
  toY?: number;
};

/** 켄 번스: 정지 이미지를 미세 확대·이동한다(이징 inOut). CSS transform 문자열 반환. */
export function kenBurns(frame: number, durationFrames: number, o: KenBurnsOptions = {}, fps = 30): string {
  const r = [0, durationFrames] as const;
  const s = tween(frame, r, [o.fromScale ?? 1, o.toScale ?? 1.08], { fps });
  const x = tween(frame, r, [o.fromX ?? 0, o.toX ?? -2], { fps });
  const y = tween(frame, r, [o.fromY ?? 0, o.toY ?? 0], { fps });
  return `translate(${x}%, ${y}%) scale(${s})`;
}

/**
 * 슬로 드리프트: 5~10% 느린 줌. 30초 이상이면 등속(linear) 허용,
 * 그보다 짧으면 inOut.
 */
export function slowDrift(
  frame: number,
  durationFrames: number,
  fps: number,
  { amount = 0.06, direction = "in" as "in" | "out" } = {},
): number {
  const a = Math.min(Math.max(amount, 0.05), 0.1);
  const [from, to] = direction === "in" ? [1, 1 + a] : [1 + a, 1];
  const long = durationFrames / fps >= LINEAR_MIN_SECONDS;
  // motion-ok: 30초 이상 슬로 드리프트만 linear (assertEasing이 길이를 다시 검사)
  return tween(frame, [0, durationFrames], [from, to], { ease: long ? Easing.linear : EASE.inOut, fps });
}

/** 패럴랙스 깊이 프리셋(1 = 전경 기준 속도). */
export const DEPTH = { background: 0.25, midground: 0.55, foreground: 1 } as const;

/** 패럴랙스: 같은 카메라 이동량에 깊이를 곱한 레이어별 이동량(px). */
export const parallax = (cameraOffsetPx: number, depth: number) => cameraOffsetPx * depth;

/**
 * 하드 컷 줌: cutFrame에서 0.1초 이내에 to 배율로 즉시 확대.
 * 프레임 수는 fps*0.1 이하로 강제된다.
 */
export function hardCutZoom(frame: number, cutFrame: number, fps: number, { from = 1, to = 1.15 } = {}): number {
  const frames = Math.max(1, Math.floor(fps * 0.1));
  return tween(frame, [cutFrame, cutFrame + frames], [from, to], { ease: "out", fps });
}

/** 돌리 줌: 전경은 1로 고정, 배경 레이어만 확대/축소. */
export function dollyZoom(
  frame: number,
  range: readonly [number, number],
  { bgFrom = 1, bgTo = 1.35 } = {},
  fps = 30,
) {
  return { foreground: 1, background: tween(frame, range, [bgFrom, bgTo], { fps }) };
}

export type SpeedRampOptions = {
  /** 감속 시작/끝(출력 프레임) */
  start: number;
  end: number;
  /** 감속 구간 속도. 기본 0.35배 */
  slow?: number;
  /** 정속↔감속 전환 프레임. 기본 6 */
  ramp?: number;
};

/** 스피드 램프 1회 상한(영상당). */
export const MAX_SPEED_RAMPS = 1;

/**
 * 스피드 램프 시간 재매핑: 출력 프레임 → 원본 프레임(소수).
 * 정속 → (이징) 감속 → (이징) 복귀. <Freeze frame={...}>로 영상에 적용.
 */
export function speedRampFrame(frame: number, o: SpeedRampOptions): number {
  const slow = o.slow ?? 0.35;
  const ramp = o.ramp ?? 6;
  const speedAt = (f: number) => {
    if (f < o.start - ramp || f > o.end + ramp) return 1;
    if (f < o.start) return 1 + (slow - 1) * EASE.inOut((f - (o.start - ramp)) / ramp);
    if (f <= o.end) return slow;
    return slow + (1 - slow) * EASE.inOut((f - o.end) / ramp);
  };
  let src = 0;
  for (let f = 0; f < Math.floor(frame); f++) src += speedAt(f);
  return src + speedAt(Math.floor(frame)) * (frame - Math.floor(frame));
}
