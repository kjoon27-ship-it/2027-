import assert from "node:assert/strict";
import { test } from "node:test";
import { Easing } from "remotion";
import { EASE, LinearEasingError, isLinear, keyframes, tween } from "../src/easing.ts";
import { hardCutZoom, kenBurns, slowDrift, speedRampFrame } from "../src/camera.ts";
import { cascade, matchCutIndex, staggerStart, typewriter } from "../src/sequence.ts";
import { duckVolume, mickeyCues, sfxPitch } from "../src/audio.ts";
import { frameDrop } from "../src/fx.ts";
import { springIn } from "../src/spring.ts";

test("linear 이징은 30초 미만에서 막힌다", () => {
  assert.throws(() => tween(10, [0, 30], [0, 1], { ease: Easing.linear }), LinearEasingError); // motion-ok: 테스트
  assert.throws(() => tween(10, [0, 30], [0, 1], { ease: (t) => t }), LinearEasingError);
  assert.doesNotThrow(() => tween(10, [0, 900], [0, 1], { ease: Easing.linear, fps: 30 })); // motion-ok: 30초 예외 테스트
  assert.equal(isLinear(EASE.inOut), false);
});

test("기본 이징은 inOut이고 양끝을 clamp한다", () => {
  assert.equal(tween(-5, [0, 30], [0, 100]), 0);
  assert.equal(tween(99, [0, 30], [0, 100]), 100);
  assert.ok(tween(5, [0, 30], [0, 100]) < 100 * (5 / 30)); // 느리게 출발
  assert.ok(Math.abs(tween(15, [0, 30], [0, 100]) - 50) < 1);
});

test("keyframes는 구간마다 이징을 따른다", () => {
  const k = [
    { at: 0, value: 0 },
    { at: 10, value: 1, ease: "out" as const },
    { at: 20, value: 0.5 },
  ];
  assert.equal(keyframes(-1, k), 0);
  assert.equal(keyframes(10, k), 1);
  assert.equal(keyframes(30, k), 0.5);
  assert.ok(keyframes(2, k) > 0.2); // ease-out: 빠르게 진입
});

test("켄 번스 기본 100→108%", () => {
  assert.match(kenBurns(0, 90), /scale\(1\)$/);
  assert.match(kenBurns(90, 90), /scale\(1\.08\)$/);
});

test("슬로 드리프트는 5~10%로 제한, 30초 이상만 linear", () => {
  assert.ok(Math.abs(slowDrift(90, 90, 30, { amount: 0.3 }) - 1.1) < 1e-9);
  assert.ok(Math.abs(slowDrift(450, 900, 30) - 1.03) < 1e-9); // 30초: 등속 중간값
});

test("하드 컷은 0.1초 안에 끝난다", () => {
  assert.equal(hardCutZoom(63, 60, 30), 1.15);
  assert.ok(hardCutZoom(61, 60, 30) > 1.05);
});

test("스피드 램프: 감속 구간에서 원본 시간이 느리게 흐르고 이후 정속 복귀", () => {
  const o = { start: 30, end: 60, slow: 0.25, ramp: 6 };
  assert.equal(speedRampFrame(20, o), 20);
  const inside = speedRampFrame(60, o) - speedRampFrame(30, o);
  assert.ok(Math.abs(inside - 30 * 0.25) < 0.5);
  const after = speedRampFrame(101, o) - speedRampFrame(100, o);
  assert.ok(Math.abs(after - 1) < 1e-9);
});

test("스태거·캐스케이드", () => {
  assert.equal(staggerStart(3, 1), 6); // 시차 최소 2프레임
  assert.equal(cascade(0, 1).opacity, 0);
  const done = cascade(100, 1);
  assert.equal(done.opacity, 1);
  assert.equal(done.filter, "none");
});

test("매치 컷 속도 10~20장/초 강제", () => {
  assert.equal(matchCutIndex(3, 30, 4, 50), 2); // 20장/초 → 1.5프레임마다
  assert.equal(matchCutIndex(3, 30, 4, 1), 1); // 10장/초 → 3프레임마다
});

test("타입라이터 한글", () => {
  assert.equal(typewriter(30, "안녕하세요", 30, { cps: 3 }).visible, "안녕하");
  assert.equal(typewriter(300, "안녕", 30).done, true);
});

test("더킹: 음성 구간에서 낮아졌다 복귀", () => {
  const v = [[30, 60]] as const;
  assert.equal(duckVolume(0, v), 0.6);
  assert.equal(duckVolume(45, v), 0.15);
  assert.ok(duckVolume(27, v) < 0.6 && duckVolume(27, v) > 0.15);
  assert.ok(duckVolume(68, v) > 0.15 && duckVolume(68, v) < 0.6);
  assert.equal(duckVolume(80, v), 0.6);
});

test("반복 SFX는 연속으로 같은 피치가 나오지 않는다", () => {
  assert.equal(sfxPitch(0), 1);
  for (let n = 1; n < 20; n++) assert.notEqual(sfxPitch(n), sfxPitch(n - 1));
  for (let n = 0; n < 20; n++) assert.ok(Math.abs(sfxPitch(n) - 1) <= 0.06 + 1e-9);
  const cues = mickeyCues([
    { frame: 30, src: "pop.mp3" },
    { frame: 0, src: "pop.mp3" },
    { frame: 10, src: "whoosh.mp3" },
  ]);
  assert.deepEqual(
    cues.map((c) => [c.frame, c.toneFrequency]),
    [
      [0, 1],
      [10, 1],
      [30, 1.06],
    ],
  );
});

test("프레임 드랍 30→10fps", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((f) => frameDrop(f, 30, 10)), [0, 0, 0, 3, 3, 3]);
});

test("스프링 gentle은 살짝 넘쳤다가 1에 안착", () => {
  const vals = Array.from({ length: 60 }, (_, f) => springIn(f, 30, "gentle"));
  assert.ok(Math.max(...vals) > 1.01);
  assert.ok(Math.abs(vals[59] - 1) < 0.01);
});
