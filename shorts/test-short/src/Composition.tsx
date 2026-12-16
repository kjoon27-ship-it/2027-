import "@fontsource/black-han-sans";
import "@fontsource/noto-sans-kr/700.css";
import "@fontsource/noto-sans-kr/900.css";
import {
  AbsoluteFill,
  Composition,
  OffthreadVideo,
  Sequence,
  staticFile,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// 2-colour system: black + yellow only
const BLACK = "#0A0A0A";
const YELLOW = "#FFD400";
const HEAD = '"Black Han Sans", "Noto Sans KR", sans-serif';
const BODY = '"Noto Sans KR", sans-serif';

const FPS = 30;
const HOOK = 45; // 1.5s
const POINT = 115; // ~3.8s each
const CTA = 60; // last 2s
const TOTAL = HOOK + POINT * 3 + CTA; // 450 = 15s

type Point = { keyword: string; line1: string; line2: string; clip?: string };

const POINTS: Point[] = [
  { keyword: "직캠", line1: "무대 직캠 조회수가", line2: "본 영상보다 먼저 오른다", clip: "clip1.mp4" },
  { keyword: "해외 댓글", line1: "영어·스페인어 댓글이", line2: "한국어보다 많아진다", clip: "clip2.mp4" },
  { keyword: "역주행", line1: "발매 몇 달 뒤", line2: "음원 순위가 다시 오른다", clip: "clip3.mp4" },
];

const Dots: React.FC<{ active: number }> = ({ active }) => (
  <div style={{ position: "absolute", top: 110, right: 90, display: "flex", gap: 18 }}>
    {[0, 1, 2, 3].map((i) => (
      <div
        key={i}
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          border: `4px solid ${YELLOW}`,
          background: i <= active ? YELLOW : "transparent",
        }}
      />
    ))}
  </div>
);

const Brand: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: 104,
      left: 90,
      fontFamily: BODY,
      fontWeight: 900,
      fontSize: 38,
      color: YELLOW,
      letterSpacing: 2,
    }}
  >
    K-POP 언더독
  </div>
);

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <div style={{ fontFamily: HEAD, color: YELLOW, fontSize: 112, lineHeight: 1.15, textAlign: "center", transform: `scale(${0.6 + 0.4 * s})` }}>
        중소돌이
        <br />
        뜨는 신호
      </div>
      <div
        style={{
          marginTop: 40,
          fontFamily: HEAD,
          fontSize: 300,
          lineHeight: 1,
          color: BLACK,
          background: YELLOW,
          padding: "10px 60px 20px",
          borderRadius: 24,
          transform: `scale(${s})`,
        }}
      >
        3
      </div>
    </AbsoluteFill>
  );
};

const PointScene: React.FC<{ p: Point; n: number }> = ({ p, n }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 10, mass: 0.6 } });
  const sub = interpolate(frame, [8, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
    {p.clip && (
      <AbsoluteFill>
        <OffthreadVideo src={staticFile(p.clip)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        {/* dark wash keeps the black/yellow look over any footage */}
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,10,10,0.55) 0%, rgba(10,10,10,0.35) 35%, rgba(10,10,10,0.8) 100%)" }} />
      </AbsoluteFill>
    )}
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <div style={{ fontFamily: HEAD, color: YELLOW, fontSize: 64, opacity: 0.85 }}>신호 {n}</div>
      <div
        style={{
          fontFamily: HEAD,
          color: YELLOW,
          fontSize: p.keyword.length > 3 ? 190 : 250,
          lineHeight: 1.1,
          textAlign: "center",
          transform: `scale(${pop})`,
          margin: "20px 0 70px",
          textShadow: "0 6px 24px rgba(0,0,0,0.85)",
        }}
      >
        {p.keyword}
      </div>
      <div
        style={{
          fontFamily: BODY,
          fontWeight: 700,
          fontSize: 58,
          lineHeight: 1.45,
          color: BLACK,
          background: YELLOW,
          padding: "18px 36px",
          borderRadius: 16,
          textAlign: "center",
          opacity: sub,
          transform: `translateY(${(1 - sub) * 30}px)`,
        }}
      >
        {p.line1}
        <br />
        {p.line2}
      </div>
    </AbsoluteFill>
    </>
  );
};

const Subscribe: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ background: YELLOW, justifyContent: "center", alignItems: "center", padding: 90 }}>
      <div style={{ fontFamily: HEAD, fontSize: 96, color: BLACK, textAlign: "center", lineHeight: 1.2, transform: `scale(${0.7 + 0.3 * s})` }}>
        다음 역주행돌
        <br />
        먼저 알고 싶다면
      </div>
      <div
        style={{
          marginTop: 70,
          fontFamily: HEAD,
          fontSize: 110,
          color: YELLOW,
          background: BLACK,
          padding: "24px 80px 34px",
          borderRadius: 999,
          transform: `scale(${s})`,
        }}
      >
        구독
      </div>
      <div style={{ marginTop: 36, fontFamily: BODY, fontWeight: 900, fontSize: 44, color: BLACK }}>
        K-POP 언더독
      </div>
    </AbsoluteFill>
  );
};

export const MyComponent: React.FC = () => {
  const frame = useCurrentFrame();
  const active =
    frame < HOOK ? -1 : frame < HOOK + POINT ? 0 : frame < HOOK + POINT * 2 ? 1 : frame < HOOK + POINT * 3 ? 2 : 3;
  return (
    <AbsoluteFill style={{ background: BLACK }}>
      <Sequence durationInFrames={HOOK}>
        <Hook />
      </Sequence>
      {POINTS.map((p, i) => (
        <Sequence key={p.keyword} from={HOOK + POINT * i} durationInFrames={POINT}>
          <PointScene p={p} n={i + 1} />
        </Sequence>
      ))}
      <Sequence from={HOOK + POINT * 3} durationInFrames={CTA}>
        <Subscribe />
      </Sequence>
      {active < 3 && <Brand />}
      {active >= 0 && active < 3 && <Dots active={active} />}
    </AbsoluteFill>
  );
};

export const MyComposition = () => {
  return (
    <Composition
      id="UnderdogShort"
      component={MyComponent}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1080}
      height={1920}
    />
  );
};
