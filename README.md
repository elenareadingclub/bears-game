# BEARS v0.3 — Survival Adventure

곰이 열대우림 → 사막 → 북극을 탐험하며 코인 10개를 모으는 서바이벌 게임. 단일 HTML(`index.html`), 외부 라이브러리 없음. 파일을 브라우저로 열면 실행됩니다. 태블릿 터치(스와이프) 지원.

- 조작: ← → 이동, ↑ 점프/나무 타기/먹기, ↓ 내려놓기, E 도구, F 상호작용, P 일시정지, M 소리
- 임시 수치는 `index.html` 맨 위 `CONFIG`에 모여 있음
- 테스트: `node tests/test_v03.js index.html 1` (Node.js 필요, 단위 테스트 + 플레이 봇)
