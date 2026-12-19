// 9 미키 마우징(반복 SFX 피치 변조) · 10 더킹
import { EASE } from "./easing.ts";

export type FrameRange = readonly [start: number, end: number];

export type DuckOptions = {
  /** 평소 BGM 볼륨. 기본 0.6 */
  base?: number;
  /** 음성 구간 BGM 볼륨. 기본 0.15 */
  ducked?: number;
  /** 내려가는 데 걸리는 프레임. 기본 6 (0.2초) */
  attack?: number;
  /** 다시 올라오는 프레임. 기본 15 (0.5초) */
  release?: number;
};

/**
 * 더킹: 음성 구간마다 BGM을 낮췄다가 말이 끝나면 부드럽게 복귀.
 * 반환값을 <Audio volume={...}>에 그대로 넣는다.
 */
export function duckVolume(frame: number, voice: readonly FrameRange[], o: DuckOptions = {}): number {
  const base = o.base ?? 0.6;
  const ducked = o.ducked ?? 0.15;
  const attack = Math.max(1, o.attack ?? 6);
  const release = Math.max(1, o.release ?? 15);
  let depth = 0; // 0 = 평소, 1 = 완전히 낮춤
  for (const [s, e] of voice) {
    let d = 0;
    if (frame >= s && frame <= e) d = 1;
    else if (frame < s && frame >= s - attack) d = EASE.inOut((frame - (s - attack)) / attack);
    else if (frame > e && frame <= e + release) d = 1 - EASE.inOut((frame - e) / release);
    depth = Math.max(depth, d);
  }
  return depth >= 1 ? ducked : base + (ducked - base) * depth;
}

/**
 * 반복 SFX 피치: 같은 소리의 n번째 재생에 쓸 toneFrequency.
 * 0번째는 원음(1), 이후 ±spread 안에서 매번 다른 값으로 흔든다(9회 주기).
 * (@remotion/media <Audio toneFrequency>는 재생마다 고정값이어야 한다)
 */
const PITCH_CYCLE = [0, 1, -1, 0.5, -0.5, 0.75, -0.75, 0.25, -0.25] as const;

export function sfxPitch(n: number, spread = 0.06): number {
  if (n <= 0) return 1;
  const v = 1 + PITCH_CYCLE[n % PITCH_CYCLE.length] * spread;
  return Math.round(v * 1000) / 1000;
}

export type SfxCue = { frame: number; src: string; volume?: number };
export type PitchedCue = SfxCue & { toneFrequency: number; repeat: number };

/**
 * 미키 마우징 큐: 동작·전환 프레임에 붙일 효과음 목록을 받아
 * 같은 src가 반복될 때마다 피치를 자동으로 다르게 준다.
 */
export function mickeyCues(cues: readonly SfxCue[], spread = 0.06): PitchedCue[] {
  const seen = new Map<string, number>();
  return [...cues]
    .sort((a, b) => a.frame - b.frame)
    .map((c) => {
      const n = seen.get(c.src) ?? 0;
      seen.set(c.src, n + 1);
      return { ...c, repeat: n, toneFrequency: sfxPitch(n, spread) };
    });
}
