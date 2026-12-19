// 13 스태거·캐스케이드 · 19 매치 컷 · 20 타입라이터
import { tween } from "./easing.ts";

export type CascadeOptions = {
  /** 요소 사이 시차(프레임). 기본 4. 2 미만은 동시 노출처럼 보여 2로 올린다. */
  gap?: number;
  /** 요소 하나의 등장 길이(프레임). 기본 12 */
  duration?: number;
  /** 시작 블러(px). 0이면 블러 없이 페이드만. 기본 10 */
  blur?: number;
  /** 아래에서 올라오는 거리(px). 기본 24 */
  rise?: number;
  delay?: number;
};

/** i번째 요소의 등장 시작 프레임 */
export const staggerStart = (i: number, gap = 4, delay = 0) => delay + i * Math.max(2, gap);

/** 캐스케이드: i번째 요소 스타일(불투명도 + 블러 해제 + 상승, ease-out). */
export function cascade(frame: number, i: number, o: CascadeOptions = {}, fps = 30) {
  const start = staggerStart(i, o.gap ?? 4, o.delay ?? 0);
  const d = o.duration ?? 12;
  const t = tween(frame, [start, start + d], [0, 1], { ease: "out", fps });
  const blur = (o.blur ?? 10) * (1 - t);
  return {
    opacity: t,
    filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none",
    transform: `translateY(${((o.rise ?? 24) * (1 - t)).toFixed(2)}px)`,
  };
}

/** 매치 컷 교차 속도 범위(장/초) */
export const MATCH_CUT_RATE = { min: 10, max: 20 } as const;

/** 매치 컷: 현재 프레임에 보일 이미지 번호. rate는 10~20장/초로 강제. */
export function matchCutIndex(frame: number, fps: number, count: number, rate = 15): number {
  const r = Math.min(Math.max(rate, MATCH_CUT_RATE.min), MATCH_CUT_RATE.max);
  const holdFrames = fps / r;
  return Math.floor(frame / holdFrames) % Math.max(1, count);
}

/** 타입라이터: 지금까지 보일 글자. cps = 초당 글자 수(기본 16). */
export function typewriter(frame: number, text: string, fps: number, { cps = 16, start = 0 } = {}) {
  const chars = Array.from(text);
  const n = Math.max(0, Math.min(chars.length, Math.floor(((frame - start) / fps) * cps)));
  return { visible: chars.slice(0, n).join(""), done: n >= chars.length, count: n };
}

/** 커서 깜빡임(0.5초 주기). */
export const caretOn = (frame: number, fps: number) => Math.floor(frame / (fps / 2)) % 2 === 0;
