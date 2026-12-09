#!/usr/bin/env bash
# AI 기획팀 업무 지시 스크립트 (팀장 → 어사이드)
#
# 사용법:
#   scripts/assign.sh <파트> "<업무명>"   지시서 발행 (파트: 입찰 | 제안서 | 연출 | 데이터)
#   scripts/assign.sh list                 지시서 현황 보기
#   scripts/assign.sh status <ID> <상태>   상태 변경 (대기|진행|검수|수정|완료)
#
# 어사이드 전달:
#   발행한 지시서는 `aside run`에 표준입력으로 바로 전달됩니다.
#   다른 명령을 쓰려면 ASIDE_CMD를 바꾸고, 전달하지 않으려면 ASIDE_CMD=none 으로 실행합니다.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TASKS="$ROOT/tasks"
TEMPLATE="$TASKS/_TEMPLATE.md"

usage() { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 1; }

part_name() {
  case "$1" in
    입찰|리서치|research) echo "① 입찰·리서치" ;;
    제안서|proposal)      echo "② 제안서" ;;
    연출|조감도|event)    echo "③ 연출·조감도" ;;
    데이터|디자인|data)   echo "④ 데이터·디자인" ;;
    *) echo "알 수 없는 파트: $1 (입찰|제안서|연출|데이터)" >&2; exit 1 ;;
  esac
}

cmd="${1:-}"; [ -z "$cmd" ] && usage

case "$cmd" in
  list)
    printf '%-22s %-6s %s\n' "ID" "상태" "업무"
    for f in "$TASKS"/T-*.md; do
      [ -e "$f" ] || { echo "(지시서 없음)"; exit 0; }
      id="$(basename "$f" .md)"
      st="$(grep -m1 '^- 상태:' "$f" | sed 's/^- 상태: *//')"
      title="$(head -1 "$f" | sed 's/^# \[[^]]*\] *//')"
      printf '%-22s %-6s %s\n' "$id" "$st" "$title"
    done
    ;;
  status)
    id="${2:?ID를 입력하세요}"; st="${3:?상태를 입력하세요}"
    f="$TASKS/$id.md"; [ -f "$f" ] || { echo "없는 지시서: $id" >&2; exit 1; }
    sed -i "0,/^- 상태:.*/s//- 상태: $st/" "$f"
    echo "$id → $st"
    ;;
  *)
    part="$(part_name "$cmd")"
    title="${2:?업무명을 입력하세요}"
    date="$(date +%F)"
    n=$(( $(find "$TASKS" -maxdepth 1 -name "T-$(date +%Y%m%d)-*.md" | wc -l) + 1 ))
    id="T-$(date +%Y%m%d)-$(printf '%02d' "$n")"
    out="$TASKS/$id.md"
    sed -e "s/{{ID}}/$id/g" -e "s/{{TITLE}}/$title/g" \
        -e "s/{{PART}}/$part/g" -e "s/{{DATE}}/$date/g" "$TEMPLATE" > "$out"
    mkdir -p "$ROOT/output/$id"
    echo "지시서 발행: tasks/$id.md  (담당: 어사이드 / $part)"
    ASIDE_CMD="${ASIDE_CMD:-aside run}"
    if [ "$ASIDE_CMD" = "none" ]; then
      echo "전달 생략 (ASIDE_CMD=none)"
    elif command -v "${ASIDE_CMD%% *}" >/dev/null 2>&1; then
      echo "어사이드에게 전달: $ASIDE_CMD < tasks/$id.md"
      $ASIDE_CMD < "$out"
    else
      echo "'${ASIDE_CMD%% *}' 명령을 찾을 수 없습니다. 어사이드가 설치된 터미널에서 실행하세요:"
      echo "  $ASIDE_CMD < tasks/$id.md"
    fi
    ;;
esac
