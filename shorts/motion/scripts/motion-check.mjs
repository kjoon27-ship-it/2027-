#!/usr/bin/env node
// 렌더 전 모션 체크리스트 — 사용: node shorts/motion/scripts/motion-check.mjs <src 폴더|파일> [...]
// 실패 항목이 있으면 종료 코드 1. 예외 줄에는 주석 `motion-ok: <이유>`를 단다.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".css"]);
const SKIP_DIR = new Set(["node_modules", "out", "build", "dist", ".git"]);

function walk(p, acc = []) {
  const st = statSync(p);
  if (st.isFile()) {
    if (EXT.has(extname(p))) acc.push(p);
    return acc;
  }
  for (const name of readdirSync(p)) {
    if (SKIP_DIR.has(name)) continue;
    walk(join(p, name), acc);
  }
  return acc;
}

const lineOf = (src, idx) => src.slice(0, idx).split("\n").length;
const lineText = (src, n) => src.split("\n")[n - 1] ?? "";
const exempt = (src, n) => /motion-ok\s*:/.test(lineText(src, n)) || /motion-ok\s*:/.test(lineText(src, n - 1));

/** 괄호 짝을 맞춰 호출 인자 전체를 돌려준다. */
function callArgs(src, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < src.length; i++) {
    if (src[i] === "(") depth++;
    else if (src[i] === ")" && --depth === 0) return src.slice(openIdx + 1, i);
  }
  return src.slice(openIdx + 1);
}

/** JSX 태그 하나(<Tag ... >)의 속성 문자열 */
function jsxTags(src, tag) {
  const out = [];
  const re = new RegExp(`<${tag}\\b`, "g");
  let m;
  while ((m = re.exec(src))) {
    let depth = 0;
    let i = m.index;
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    out.push({ idx: m.index, text: src.slice(m.index, i + 1) });
  }
  return out;
}

const results = { linear: [], still: [], ducking: [], speedRamp: [], sfxPitch: [] };
const notes = [];

function checkFile(file, root) {
  const src = readFileSync(file, "utf8");
  const rel = relative(root, file) || file;
  const at = (idx) => `${rel}:${lineOf(src, idx)}`;

  // 1) linear 금지 (30초 이상 슬로 드리프트 제외 → motion-ok 주석)
  const linearRes = [
    /Easing\.linear\b/g,
    /easing\s*:\s*["']linear["']/g,
    /(?:transition|animation)(?:-timing-function)?\s*:[^;\n]*\blinear\b(?!-gradient)/g,
    /(?:transition|animation)(?:TimingFunction)?\s*:\s*["'`][^"'`]*\blinear\b(?!-gradient)/g,
  ];
  for (const re of linearRes) {
    let m;
    while ((m = re.exec(src))) {
      const n = lineOf(src, m.index);
      const msg = `${at(m.index)}  linear 이징 사용`;
      if (!exempt(src, n) && !results.linear.includes(msg)) results.linear.push(msg);
    }
  }
  // Remotion interpolate()는 easing을 안 주면 linear다.
  const ire = /\binterpolate\s*\(/g;
  let im;
  while ((im = ire.exec(src))) {
    const args = callArgs(src, src.indexOf("(", im.index));
    const n = lineOf(src, im.index);
    if (!/\beasing\s*[:,}\n]/.test(args) && !exempt(src, n)) {
      results.linear.push(`${at(im.index)}  interpolate()에 easing 없음(기본값 linear) → tween()/EASE 사용`);
    }
  }

  // 2) 정지·스톡 이미지 → 켄 번스 + 비네팅
  const usesKB = /\bKenBurnsStill\b|\bkenBurns\s*\(/.test(src);
  const usesVig = /\bKenBurnsStill\b|\bVignette\b|\bvignetteStyle\s*\(/.test(src);
  for (const t of [...jsxTags(src, "Img"), ...jsxTags(src, "img")]) {
    const n = lineOf(src, t.idx);
    if (exempt(src, n)) continue;
    if (!usesKB || !usesVig) {
      results.still.push(`${at(t.idx)}  정지 이미지에 ${!usesKB ? "켄 번스" : ""}${!usesKB && !usesVig ? " + " : ""}${!usesVig ? "비네팅" : ""} 없음 → <KenBurnsStill>`);
    }
  }

  // 3) 내레이션 구간 BGM 더킹
  const audios = ["Audio", "Html5Audio"].flatMap((t) => jsxTags(src, t));
  const isVoice = (s) => /voice|narr|tts|\bvo\b|vo[_-]|내레이션|음성/i.test(s);
  const isBgm = (s) => /bgm|music|배경음/i.test(s);
  const hasVoice = audios.some((a) => isVoice(a.text));
  for (const a of audios.filter((a) => isBgm(a.text))) {
    const n = lineOf(src, a.idx);
    if (exempt(src, n)) continue;
    if (hasVoice && !/duckVolume\s*\(/.test(src)) {
      results.ducking.push(`${at(a.idx)}  내레이션이 있는데 BGM에 duckVolume() 없음`);
    } else if (!hasVoice) {
      notes.push(`${at(a.idx)}  BGM만 있음(내레이션 없음) → 더킹 해당 없음`);
    }
  }

  // 4) 스피드 램프 0~1회 (파일 = 컴포지션 단위로 센다)
  const ramps = (src.match(/<SpeedRamp\b|\bspeedRampFrame\s*\(/g) ?? []).length;
  const definesRamp = /export\s+(const|function)\s+(SpeedRamp|speedRampFrame)\b/.test(src);
  if (!definesRamp && ramps > 1) results.speedRamp.push(`${rel}  스피드 램프 ${ramps}회 (영상당 최대 1회)`);

  // 5) 반복 SFX → 피치 변조
  const sfxSrc = new Map();
  for (const a of audios) {
    if (isBgm(a.text) || isVoice(a.text)) continue;
    const m = a.text.match(/staticFile\(\s*["'`]([^"'`]+)["'`]\s*\)|src\s*=\s*["']([^"']+)["']/);
    if (!m) continue;
    const key = m[1] ?? m[2];
    const list = sfxSrc.get(key) ?? [];
    list.push(a);
    sfxSrc.set(key, list);
  }
  for (const [key, list] of sfxSrc) {
    if (list.length < 2) continue;
    const pitched = list.every((a) => /toneFrequency\s*=/.test(a.text));
    const n = lineOf(src, list[0].idx);
    if (!pitched && !exempt(src, n)) {
      results.sfxPitch.push(`${at(list[0].idx)}  SFX '${key}' ${list.length}회 반복, toneFrequency 변조 없음 → mickeyCues()/sfxPitch()`);
    }
  }
  // 큐 배열로 반복 재생하는 경우: mickeyCues를 거치지 않은 <Audio ... toneFrequency 없음> + .map(
  if (/\.map\s*\([^)]*\)\s*=>[\s\S]{0,200}<(Html5)?Audio\b/.test(src) && !/mickeyCues\s*\(|sfxPitch\s*\(|toneFrequency/.test(src)) {
    results.sfxPitch.push(`${rel}  반복 생성되는 <Audio>에 피치 변조 없음 → mickeyCues()`);
  }
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("사용: node motion-check.mjs <src 폴더|파일> [...]");
  process.exit(2);
}
for (const a of args) for (const f of walk(a)) checkFile(f, a);

const ITEMS = [
  ["linear", "linear 이징 미사용 (30초 이상 슬로 드리프트 제외)"],
  ["still", "정지·스톡 이미지에 켄 번스 + 비네팅"],
  ["ducking", "내레이션 구간 BGM 더킹"],
  ["speedRamp", "스피드 램프 영상당 0~1회"],
  ["sfxPitch", "반복 SFX 피치 변조"],
];
let fail = 0;
console.log("── 모션 체크리스트 ──");
for (const [k, label] of ITEMS) {
  const list = results[k];
  console.log(`${list.length ? "✗" : "✓"} ${label}${list.length ? ` (${list.length}건)` : ""}`);
  for (const l of list) console.log(`    ${l}`);
  fail += list.length;
}
for (const n of notes) console.log(`  · ${n}`);
console.log(fail ? `\n실패 ${fail}건 — 고친 뒤 렌더하세요. 의도한 예외는 그 줄에 // motion-ok: <이유>` : "\n통과");
process.exit(fail ? 1 : 0);
