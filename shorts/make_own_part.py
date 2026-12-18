#!/usr/bin/env python3
"""B안 쇼츠: '우리 파트' 영상 생성기.

공식 MV 영상·음원은 이 스크립트가 다루지 않는다.
MV 구간은 게시 담당(어사이드)이 유튜브 앱의 리믹스 기능(Cut / Sound)으로 붙이고,
음악도 앱 안의 라이선스 음원 라이브러리에서 넣는다.

이 스크립트는 우리가 권리를 가진 소재(직접 만든 텍스트 카드, 자체 촬영 영상·사진,
상업 이용 가능한 무료 소재)로 1080x1920 세로, 자막 포함, 무음 MP4를 만든다.

사용법:
    python3 shorts/make_own_part.py shorts/samples/S-001.json output/shorts/S-001
    # --font 로 한글 폰트 경로 지정 (기본: shorts/fonts/NotoSansKR-ExtraBold.ttf)
"""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

W, H, FPS = 1080, 1920, 30
FONT_CANDIDATES = [
    str(Path(__file__).resolve().parent / "fonts" / "NotoSansKR-ExtraBold.ttf"),
    "/usr/share/fonts/truetype/noto/NotoSansKR-Bold.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf",
    "/Library/Fonts/NotoSansKR-Bold.otf",
    "C:/Windows/Fonts/malgunbd.ttf",
    "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
]
MAX_TOTAL = 55.0  # MV Cut 구간(최대 5초)을 붙여도 60초 이하가 되도록


def find_font(user_font):
    if user_font:
        if not Path(user_font).is_file():
            sys.exit(f"폰트 파일이 없습니다: {user_font}")
        return user_font
    for f in FONT_CANDIDATES:
        if Path(f).is_file():
            return f
    sys.exit("한글 폰트를 찾지 못했습니다. --font 로 경로를 지정하세요.")


def esc(text):
    """drawtext 용 이스케이프."""
    return (text.replace("\\", "\\\\").replace(":", "\\:")
            .replace("'", "\u2019").replace("%", "\\%"))


def background_input(scene, dur, work_dir):
    """장면 배경: 자체 영상 / 자체 사진 / 단색."""
    bg = scene.get("bg")
    if bg and Path(bg).suffix.lower() in (".mp4", ".mov", ".m4v"):
        return ["-stream_loop", "-1", "-t", f"{dur}", "-i", bg], \
            f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}"
    if bg:
        return ["-loop", "1", "-t", f"{dur}", "-i", bg], \
            (f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
             f"zoompan=z='min(zoom+0.0006,1.08)':d={int(dur * FPS)}:s={W}x{H}:fps={FPS}")
    color = scene.get("color", "0x111111")
    return ["-f", "lavfi", "-t", f"{dur}", "-i", f"color=c={color}:s={W}x{H}:r={FPS}"], "null"


def render_scene(i, scene, font, work_dir):
    dur = float(scene["dur"])
    if not 2 <= dur <= 8:
        sys.exit(f"장면 {i + 1}: 길이는 2~8초로 맞춥니다 (현재 {dur}초)")
    inp, base = background_input(scene, dur, work_dir)
    lines = scene["text"].split("\n")
    size = int(scene.get("size", 84))
    gap = int(size * 1.35)
    top = int(H * float(scene.get("y", 0.42))) - gap * (len(lines) - 1) // 2
    filters = [base, "format=yuv420p"]
    if scene.get("bg"):
        filters.append(f"drawbox=x=0:y=0:w={W}:h={H}:color=black@0.35:t=fill")
    for n, line in enumerate(lines):
        filters.append(
            f"drawtext=fontfile='{font}':text='{esc(line)}':fontsize={size}:"
            f"fontcolor={scene.get('fg', 'white')}:borderw=4:bordercolor=black@0.6:"
            f"x=(w-text_w)/2:y={top + n * gap}:"
            f"alpha='if(lt(t,0.25),t/0.25,1)'"
        )
    out = work_dir / f"scene_{i + 1:02d}.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", *inp,
           "-vf", ",".join(filters), "-an", "-r", str(FPS),
           "-c:v", "libx264", "-preset", "medium", "-crf", "18",
           "-pix_fmt", "yuv420p", "-t", f"{dur}", str(out)]
    subprocess.run(cmd, check=True)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spec", help="장면 원고 JSON")
    ap.add_argument("out_dir", help="출력 폴더 (own_part.mp4, task.json 생성)")
    ap.add_argument("--font")
    a = ap.parse_args()

    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg 가 필요합니다.")
    spec = json.loads(Path(a.spec).read_text(encoding="utf-8"))
    total = sum(float(s["dur"]) for s in spec["scenes"])
    if total > MAX_TOTAL:
        sys.exit(f"우리 파트 합계 {total}초: MV 구간까지 60초 이하가 되려면 {MAX_TOTAL}초 이하로 줄이세요.")

    font = find_font(a.font)
    out_dir = Path(a.out_dir)
    work = out_dir / "_work"
    work.mkdir(parents=True, exist_ok=True)

    parts = [render_scene(i, s, font, work) for i, s in enumerate(spec["scenes"])]
    lst = work / "list.txt"
    lst.write_text("".join(f"file '{p.resolve()}'\n" for p in parts), encoding="utf-8")
    final = out_dir / "own_part.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                    "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(final)],
                   check=True)
    shutil.rmtree(work)

    task = dict(spec.get("task", {}))
    task.update({
        "id": spec["id"],
        "plan": "B (플랫폼 공식 리믹스 기능)",
        "own_part": {
            "file": str(final),
            "spec": "1080x1920, 30fps, H.264, 무음, 자막 포함",
            "duration_sec": round(total, 2),
            "scenes": [{"no": i + 1, "dur": s["dur"], "text": s["text"],
                        "bg_source": s.get("bg_source", "단색 배경 (자체 제작)")}
                       for i, s in enumerate(spec["scenes"])],
        },
        "max_total_sec": round(total + 5, 2),
    })
    (out_dir / "task.json").write_text(json.dumps(task, ensure_ascii=False, indent=2) + "\n",
                                       encoding="utf-8")
    print(f"완료: {final} ({total}초)  /  {out_dir / 'task.json'}")


if __name__ == "__main__":
    main()
