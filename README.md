# cardnews-sets (데이터 전용 브랜치)

카드앱(docs/index.html)의 [만든 카드뉴스] 목록이 이 브랜치의 `sets/`를 읽습니다.

- `sets/<YYMMDD>_<slot>_<영문-짧은이름>.json`: 앱 링크 JSON과 같은 형식 (brand, author, theme, H, date, cat, accent, source, src, cap, tags, photos)
- `sets/index.json`: 최신순 배열 `[{file, date:"YYYY-MM-DD", slot:"ent"|"kpop", title}]`. 새 세트는 맨 앞에 추가합니다.
- 이 브랜치는 머지하지 않습니다(PR 없음). 앱 코드와 섞지 않습니다.
