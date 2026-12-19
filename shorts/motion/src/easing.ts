// 1~6 키프레임·이징 — linear 기본 금지, 기본값은 ease-in-out
import { Easing, interpolate } from "remotion";

export type EasingFn = (t: number) => number;

/** 이징 프리셋. 이름으로 고르고 숫자 곡선은 여기서만 바꾼다. */
export const EASE = {
  /** 등장: 빠르게 들어와 끝에서 감속 */
  out: Easing.bezier(0.16, 1, 0.3, 1),
  /** 퇴장: 천천히 출발해 끝에서 가속 */
  in: Easing.bezier(0.7, 0, 0.84, 0),
  /** 일반 전환 기본값: 느림 → 빠름 → 느림 */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** 더 쫀득한 S자 (강조 전환) */
  snap: Easing.bezier(0.85, 0, 0.15, 1),
  /** 낙하 후 튕김 (바운스) */
  bounce: Easing.bounce,
} as const satisfies Record<string, EasingFn>;

export type EaseName = keyof typeof EASE;

/** linear가 허용되는 최소 길이(초). 슬로 드리프트 전용 예외. */
export const LINEAR_MIN_SECONDS = 30;

export class LinearEasingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LinearEasingError";
  }
}

/** 곡선이 사실상 등속(linear)인지 샘플로 판별한다. */
export function isLinear(fn: EasingFn): boolean {
  if (fn === Easing.linear) return true; // motion-ok: linear 판별용 비교
  return [0.2, 0.4, 0.6, 0.8].every((t) => Math.abs(fn(t) - t) < 1e-3);
}

/**
 * linear 차단. 30초 미만 구간에 등속 곡선을 쓰면 렌더를 멈춘다.
 * (30초 이상 슬로 드리프트만 예외)
 */
export function assertEasing(fn: EasingFn, durationFrames: number, fps: number): void {
  if (!isLinear(fn)) return;
  const sec = durationFrames / fps;
  if (sec < LINEAR_MIN_SECONDS) {
    throw new LinearEasingError(
      `linear 이징 금지: ${sec.toFixed(2)}초 구간. linear는 ${LINEAR_MIN_SECONDS}초 이상 슬로 드리프트에만 허용됩니다. EASE.inOut(기본)/out(등장)/in(퇴장)을 쓰세요.`,
    );
  }
}

const resolve = (e: EaseName | EasingFn | undefined): EasingFn =>
  typeof e === "function" ? e : EASE[e ?? "inOut"];

export type TweenOptions = {
  /** 기본 inOut */
  ease?: EaseName | EasingFn;
  /** linear 검사에 쓰는 fps. 기본 30 */
  fps?: number;
};

/**
 * 두 키프레임 사이 값. Remotion interpolate의 기본값(linear)을 쓰지 않고
 * 항상 이징을 넣으며 양끝은 clamp한다.
 */
export function tween(
  frame: number,
  [f0, f1]: readonly [number, number],
  [v0, v1]: readonly [number, number],
  opts: TweenOptions = {},
): number {
  const easing = resolve(opts.ease);
  assertEasing(easing, f1 - f0, opts.fps ?? 30);
  return interpolate(frame, [f0, f1], [v0, v1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

export type Keyframe = {
  /** 프레임 */
  at: number;
  value: number;
  /** 이 키프레임으로 들어오는 구간의 이징. 기본 inOut */
  ease?: EaseName | EasingFn;
};

/**
 * 여러 키프레임을 한 속성(위치·회전·크기·불투명도 중 하나)에 적용한다.
 * 속성마다 따로 호출해 시작/끝 키프레임을 분리해 둔다.
 */
export function keyframes(frame: number, keys: readonly Keyframe[], fps = 30): number {
  if (keys.length === 0) throw new Error("keyframes: 키프레임이 없습니다");
  const sorted = [...keys].sort((a, b) => a.at - b.at);
  if (frame <= sorted[0].at) return sorted[0].value;
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    if (frame <= b.at) {
      if (b.at === a.at) return b.value;
      return tween(frame, [a.at, b.at], [a.value, b.value], { ease: b.ease, fps });
    }
  }
  return sorted[sorted.length - 1].value;
}

/** 등장(ease-out) 0→1 */
export const enter = (frame: number, start: number, frames: number, fps = 30) =>
  tween(frame, [start, start + frames], [0, 1], { ease: "out", fps });

/** 퇴장(ease-in) 1→0 */
export const exit = (frame: number, start: number, frames: number, fps = 30) =>
  tween(frame, [start, start + frames], [1, 0], { ease: "in", fps });
