---
name: motion-graphics
description: 영상·쇼츠·MV·모션그래픽 코드(Remotion, CSS, Framer Motion, Three.js 등)를 쓰거나 고칠 때 반드시 먼저 읽는다. "예쁘게/자연스럽게" 같은 말 대신 24개 용어와 기본 파라미터(이징·스프링·켄 번스·더킹 등)로 움직임을 정하고, linear 금지와 렌더 전 체크리스트(shorts/motion)를 적용한다.
---

# 모션그래픽 24원칙

출처: 달비의 작업실 「모션그래픽 AI에게 시킬 때 필요한 용어 딱 24개」(https://www.youtube.com/watch?v=5FRmMGWnBGI)를 프로젝트 규칙으로 옮긴 것.

## 바로 쓰기

- 유틸: `shorts/motion/src/index.ts` (Remotion 4.0.550). 상대 경로로 import한다.
  `import { tween, EASE, springIn, KenBurnsStill, duckVolume, mickeyCues } from "../../motion/src/index.ts";`
  (같은 Remotion 4.0.550을 쓰는 `shorts/<프로젝트>/src`에서 이 방식으로 렌더되는 것을 확인함. tsconfig에 `"allowImportingTsExtensions": true` 필요)
- **렌더 전 체크(필수)**: `node shorts/motion/scripts/motion-check.mjs <컴포지션 src 폴더>`
  실패가 있으면 종료 코드 1이 나온다. 고친 뒤 렌더한다.
  의도한 예외는 그 줄이나 바로 윗줄에 `// motion-ok: <이유>` 주석을 단다.
- 데모: `cd shorts/motion && npm i && npm run render:demo` → `out/motion-demo.mp4`
- 테스트: `npm test` · 타입 검사: `npm run typecheck`

## 절대 규칙

1. **linear 금지.** Remotion `interpolate()`는 easing을 빼면 linear다. 직접 쓰지 말고 `tween()`/`keyframes()`를 쓴다. 30초 미만 구간에 등속 곡선을 넣으면 `LinearEasingError`로 렌더가 멈춘다. 예외는 30초 이상 슬로 드리프트(`slowDrift`)뿐이다.
2. **일반 전환의 기본값은 `EASE.inOut`.** 등장은 `out`, 퇴장은 `in`.
3. **정지·스톡 이미지는 `<KenBurnsStill>`로만 깐다**(켄 번스 + 비네팅 기본 조합).
4. **내레이션이 있으면 BGM에 `duckVolume()`을 쓴다.**
5. **스피드 램프는 영상당 0~1회.**
6. **같은 SFX를 반복하면 `mickeyCues()`로 피치를 바꾼다.**
7. **복수 요소는 동시에 띄우지 않는다.** `cascade()`로 시차를 둔다.

## 24개 용어 → 기본값 → 함수

### 1. 기본·이징
| # | 용어 | 규칙·기본값 | 함수 |
|---|---|---|---|
| 1 | 키프레임 | 위치·회전·크기·불투명도를 **속성별로** 시작/끝 키프레임 분리 | `keyframes(frame, [{at, value, ease}])` |
| 2 | 이징 | 키프레임 사이 속도 곡선은 항상 지정 | `tween(frame, [f0,f1], [v0,v1], {ease})` |
| 3 | 리니어 | **금지.** 30초 이상 슬로 드리프트만 예외 | `assertEasing()`, `isLinear()` |
| 4 | 이즈 아웃 | 등장. `bezier(0.16,1,0.3,1)` | `EASE.out`, `enter()` |
| 5 | 이즈 인 | 퇴장. `bezier(0.7,0,0.84,0)` | `EASE.in`, `exit()` |
| 6 | 이즈 인 아웃 | **기본값.** `bezier(0.65,0,0.35,1)`, 강조는 `EASE.snap` | `EASE.inOut` |
| 7 | 스프링 | snappy(넘침 없음)·gentle(3~5% 넘침, 기본)·bouncy(크게 넘침) | `springIn(frame, fps, "gentle", delay)` |
| 8 | 바운스 | 낙하 후 점점 약하게 튕김 | `dropBounce()`, `EASE.bounce` |

### 2. 오디오
| # | 용어 | 규칙·기본값 | 함수 |
|---|---|---|---|
| 9 | 미키 마우징 | 핵심 동작·전환에 SFX. 같은 소리 반복 시 ±6% 피치 변조(연속 같은 값 없음) | `mickeyCues(cues)` → `<Audio toneFrequency={c.toneFrequency}>` (`@remotion/media`, 재생마다 고정값) |
| 10 | 더킹 | 음성 구간 BGM 0.6→0.15, 내림 0.2초, 복귀 0.5초 | `duckVolume(frame, [[s,e],...])` → `<Audio volume={...}>` |

### 3. 타이밍·애니메이션
| # | 용어 | 규칙·기본값 | 함수 |
|---|---|---|---|
| 11 | 스피드 램프 | 감속 0.35배, 전환 6프레임 이징. **영상당 최대 1회** | `<SpeedRamp start end slow>`, `speedRampFrame()` |
| 12 | 디즈니 12원칙 | 아래 표 | `spring.ts` |
| 13 | 스태거·캐스케이드 | 시차 4프레임(최소 2), 길이 12프레임, 블러 10px 해제 + 페이드 + 24px 상승. 블러는 과용 금지(필요할 때 `blur: 0`) | `cascade(frame, i, {gap})`, `staggerStart()` |

디즈니 12원칙 적용표:
| 원칙 | 이 프로젝트에서 |
|---|---|
| 스쿼시&스트레치 | `squashStretch(speed)` (부피 유지) |
| 예비동작 | `anticipation(frame, start, frames, pull=-0.08)` |
| 연출(Staging) | 한 장면 한 메시지, 비네팅으로 시선 모으기 |
| 연속/포즈 투 포즈 | `keyframes()`로 포즈를 정하고 사이는 이징 |
| 후속동작·겹침 | `followThrough(frame, fps, lag=4)` |
| 천천히 출발·멈춤 | `EASE.inOut` 기본값 |
| 호(Arc) | `arc(t, from, to, height)` |
| 보조동작 | 본동작보다 작은 진폭의 `springIn` 지연 |
| 타이밍 | 등장 8~15프레임, 전환 10~20프레임 기준 |
| 과장 | `exaggerate(value, rest, 1.2)` |
| 입체감 | 패럴랙스·그림자 |
| 매력 | 2색 체계 등 채널 디자인 유지 |

### 4. 카메라·컷
| # | 용어 | 규칙·기본값 | 함수 |
|---|---|---|---|
| 14 | 켄 번스 | 정지 이미지 3~5초 이상이면 필수. 100→108%, X 0→-2%, inOut | `<KenBurnsStill src>`, `kenBurns()` |
| 15 | 패럴랙스 | 배경 0.25 · 중경 0.55 · 전경 1 속도 | `parallax(cam, DEPTH.background)` |
| 16 | 슬로 드리프트 | 5~10%(기본 6%) 느린 줌. 30초 이상이면 등속 허용 | `slowDrift(frame, d, fps)` |
| 17 | 하드 컷 | 강조 문장에서 **0.1초(3프레임) 이내** 115% 줌 | `hardCutZoom(frame, cut, fps)` |
| 18 | 돌리 줌 | 전경 1 고정, 배경만 100→135% | `dollyZoom(frame, range)` |
| 19 | 매치 컷 | 같은 좌표에 비슷한 형태를 **초당 10~20장**(기본 15) 교차 | `<MatchCut images rate>` |

### 5. 질감·텍스트·효과
| # | 용어 | 규칙·기본값 | 함수 |
|---|---|---|---|
| 20 | 타입라이터 | 초당 16자, 커서 0.5초 깜빡임. 한글 안전 | `<Typewriter text cps>` |
| 21 | 모션 블러 | 프레임당 25px 이상 움직이면 필수. 간이: `filter: blur(motionBlurPx(v))`, 정밀: `@remotion/motion-blur`의 `<CameraMotionBlur>` | `motionBlurPx()` |
| 22 | 비네팅 | 정지 배경 가장자리 암전 0.55, 안쪽 55%부터 | `<Vignette>`, `vignetteStyle()` |
| 23 | 스톱모션 | 8fps로 끊고 단계마다 ±3px·±0.8° 흔들림 | `<StopMotion stepFps={8}>` |
| 24 | 프레임 드랍 | 30→10fps(2~12fps 범위) | `<FrameDrop targetFps={10}>`, `frameDrop()` |

## 렌더 전 체크리스트 (`motion-check.mjs`)
1. linear 이징 미사용: `Easing.linear`, `easing: "linear"`, CSS `transition/animation ... linear`, easing 없는 `interpolate()`를 찾는다.
2. 정지·스톡 이미지(`<Img>`)에 켄 번스 + 비네팅 적용
3. 내레이션(voice/narr/tts) 오디오가 있으면 BGM(bgm/music)에 `duckVolume()` 적용
4. 스피드 램프 파일(컴포지션)당 1회 이하
5. 같은 SFX를 2번 이상 쓰면 `toneFrequency` 변조(또는 `mickeyCues`) 적용

정적 검사라 놓칠 수 있다. 렌더 후에는 결과 영상을 직접 보고 확인한다.

## 다른 도구에서
- **CSS:** `transition-timing-function: cubic-bezier(0.65,0,0.35,1)`(기본), 등장 `cubic-bezier(0.16,1,0.3,1)`, 퇴장 `cubic-bezier(0.7,0,0.84,0)`. `linear`과 `ease` 키워드는 쓰지 않는다.
- **Framer Motion:** `transition={{ ease: [0.65,0,0.35,1] }}`. 스프링은 `{ type: "spring", damping: 13, stiffness: 140, mass: 0.8 }`(gentle).
- **Three.js·GSAP:** `power2.inOut` 이상을 쓰고 `none`/`linear`은 쓰지 않는다.
