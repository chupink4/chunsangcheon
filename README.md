# 천상천 상인회 공식 홈페이지

「천상천 상인회 월간지」 2026년 5월호(Vol.05) ~ 12월호(Vol.12) 8권의 내용을 바탕으로 만든
정적 홈페이지입니다. 별도 서버·빌드 없이 GitHub Pages에 그대로 올려 사용할 수 있습니다.

- 제보·문의: **052-211-6532**
- 슬로건: *함께 만드는 활기찬 상권, 함께 누리는 행복한 천상천!*

---

## 1. 폴더 구조

```
chunsangcheon-site/
├── index.html                메인 페이지 (한 장짜리 홈페이지)
├── README.md                 이 안내문
├── .nojekyll                 GitHub Pages에서 파일을 그대로 서빙하도록 하는 빈 파일
└── assets/
    ├── css/style.css         반응형 스타일 (모바일 퍼스트, 네이비·블루 톤)
    ├── js/data.js            ★ 모든 콘텐츠 데이터 (기사·호·연락처·계획·영상) — 수정은 여기만!
    ├── js/app.js             렌더링·필터·검색·모달 뷰어 동작
    ├── pages/                월간지 표지 미리보기 (2026-05.jpg ~ 2026-12.jpg, -thumb.jpg)
    ├── pdfs/                 월간지 원본 PDF (2026-05.pdf ~ 2026-12.pdf)
    ├── articles/             기사별 사진 (2026-05-1.jpg ~ 2026-12-6.jpg)
    └── hero/                 로고(logo.jpg), 공식 캐릭터(mascot.jpg), 파비콘(favicon.png)
```

## 2. 주요 기능

| 섹션 | 내용 |
|---|---|
| 히어로 | 슬로건, 핵심 지표(발간 월간지 8권 · 수록 소식 48건 · 해결·완료 21건 · 관계기관 협력 30건), 최신호 카드, 전화 연결 |
| 핵심 활동 | 4개 카테고리 카드 (누르면 해당 카테고리 소식으로 이동) |
| 월간지 아카이브 | 최신호(12월호)부터 8권 표지 카드 → 클릭 시 큰 이미지 확대(100~250%) + 원본 PDF 열기/다운로드 + 이 호의 기사 목록 |
| 현안·소식 | 월별 타임라인(Vol.05~12) · 카테고리 칩 · 진행 상태 · 키워드 검색 · 더 보기(12건씩) |
| 현장 영상 | 유튜브 영상이 등록되면 16:9 플레이어로 자동 표시 (현재는 준비 안내) |
| 앞으로의 계획 | 11·12월호에 보도된 추진 사업 6건 (클릭 시 관련 기사로 이동) |
| 제보 안내 | 제보 방법 3단계, 받는 소식 안내, 전화 연결 |

## 3. GitHub Pages 배포 방법

1. 이 폴더(`chunsangcheon-site`)를 새 저장소의 루트로 올립니다.

   ```bash
   cd chunsangcheon-site
   git init -b main
   git add .
   git commit -m "천상천 상인회 홈페이지"
   gh repo create chunsangcheon-site --public --source=. --push
   ```

2. GitHub 저장소 → **Settings → Pages** → *Build and deployment*
   - Source: **Deploy from a branch**
   - Branch: **main** / **/(root)** → Save
   (또는 `gh api -X POST repos/{owner}/chunsangcheon-site/pages -f "source[branch]=main" -f "source[path]=/"`)

3. 1~2분 뒤 `https://<계정명>.github.io/chunsangcheon-site/` 에서 열립니다.

> 💡 무료 계정에서 Pages를 쓰려면 저장소가 **public**이어야 합니다.
> 공개 전에는 `index.html`의 `<meta name="robots" content="noindex, nofollow">` 때문에
> 검색 결과에 노출되지 않습니다.

### 검색 노출 켜기
`index.html` 7~9번째 줄의 아래 한 줄을 지우거나 `index, follow`로 바꾸면 됩니다.

```html
<meta name="robots" content="noindex, nofollow">
```

## 4. 내용 수정·추가 가이드 (핵심: `assets/js/data.js`만 편집)

`data.js` 맨 위에 주석으로 사용법이 적혀 있습니다.

### 새 호(예: 2027년 1월호) 추가
1. `assets/pdfs/2027-01.pdf` ← 원본 PDF 복사
2. `assets/pages/2027-01.jpg`, `2027-01-thumb.jpg` ← 표지 미리보기(표지 크기 1200px·썸네일 520px 권장)
3. `assets/articles/2027-01-1.jpg` ~ `2027-01-6.jpg` ← 기사 사진
4. `data.js`의 `issues` 배열 끝에 새 항목 추가
5. `articles` 배열에 새 기사 6건 추가 (`id`는 `"2027-01-1"` 형식)

### 유튜브 현장 영상 추가
`data.js`의 `videos` 배열에 항목을 넣으면 영상 섹션이 자동으로 플레이어로 바뀝니다.

```js
videos: [
  { title: "천상천 안전펜스 정비 현장", youtubeId: "영상ID", date: "2027-01-15", desc: "한 줄 설명" },
  // url: "https://www.youtube.com/watch?v=..." 형식도 지원
]
```

### 기타
- 카테고리: `pedestrian`(보행·교통 안전) / `environment`(환경·정비) / `commerce`(상권 활성화·행사) / `admin`(민원·행정)
- 진행 상태: `done`(해결·완료) / `progress`(추진 중) / `request`(건의·요청) / `info`(안내)
- 상단 지표 숫자(8권·48건·21건·30건)는 데이터에서 자동으로 계산됩니다.

## 5. 데이터 출처와 교정 메모

- 모든 제목·본문·날짜·연락처는 2026년 5월호~12월호 월간지 PDF 원문에서만 가져왔습니다.
- 원문 PDF의 명백한 오탈자만 아래와 같이 바로잡았습니다.
  - 5월 2번 본문 `생족원` → `생존권`, 5월 5번 본문 `무단황단` → `무단횡단`
  - 10월 4번 제목 `일반통행로` → `일방통행로` (원문 제목은 `originalTitle` 필드에 보존)
  - 10월 3·6번 `천산청상인회`·`천산천` → `천상천 상인회`·`천상천`
  - 12월 여러 기사 `천상천상인회` → `천상천 상인회`
  - 10월 2번 연락처 `☎204-4263` → `052-204-4263` (울주군 대표번호 형식으로 통일)
- 기사 카드의 한 줄 요약과 '앞으로의 계획' 문구는 원문 내용을 바탕으로 정리한 것입니다.

## 6. 로컬에서 미리보기

```bash
cd chunsangcheon-site
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기
```
