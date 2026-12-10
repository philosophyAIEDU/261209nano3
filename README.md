# 살아 움직이는 교재 (Living Textbook)

**NANO BANANA 3 Education Studio** · 필로소피 AI 교육

> 교수님의 지식에 새로운 생명력을 더하다.
> 그림 한 장이 교육용 앱이 된다면?

교수님이 Nano Banana 3의 기능(레이어 분해, 투명 배경, 마스크 편집, 편집 가능한 SVG, 이미지 일관성, 고해상도·업스케일)을 직접 체험하며 배우고, 그 결과물로 학생이 탐구·분해·조립·비교·사고할 수 있는 **인터랙티브 교재**를 만드는 웹사이트입니다.

> AI에 사고를 맡기지 않고 AI로 사고를 확장합니다.
> AI는 교육적 판단을 대신하는 도구가 아니라 교수님의 전문성을 확장하는 도구입니다.

---

## 1. 빠른 시작

요구 사항: Node.js 22 이상

```bash
npm install
```

```bash
npm run dev
```

브라우저에서 `http://localhost:5173` 을 엽니다. API Key 없이도 6개 예제 교재, 모든 챕터의 예제 실습, 교재 만들기, 보관함, 내보내기를 사용할 수 있습니다. 실제 AI 생성은 상단의 **Gemini API** 버튼에서 본인의 키를 연결한 뒤 사용할 수 있습니다.

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사(`tsc -b`) + 프로덕션 빌드(`dist/`) |
| `npm run preview` | 빌드 결과 미리 보기 |
| `npm test` | 단위 테스트(Vitest) |
| `npm run lint` | 린트 |

Netlify Functions(선택 기능인 프록시 경로)까지 로컬에서 확인하려면 `npx netlify dev` 를 사용합니다.

## 2. 기술 구성

React 19 · TypeScript · Vite · Tailwind CSS · Lucide · Framer Motion · dnd-kit · Gemini API(Interactions API) · IndexedDB(idb) · JSZip · DOMPurify(SVG 정화) · Netlify Functions

```
src/
  lib/gemini/      API 서비스 모듈 (요청 생성·호출·응답 해석·오류 변환)
  lib/image/       알파 분석, 비교(diff), 히트 테스트, 다운로드
  lib/svg/         SVG 정화·검사·편집
  lib/store/       데이터 모델, IndexedDB 저장소(Repository 인터페이스 — 추후 Firebase 등으로 교체 가능)
  lib/export/      학생용 단독 HTML, 프로젝트 ZIP, 가져오기
  state/           API 연결 상태(키는 메모리에만), UI, 학습 진도
  components/      공통 UI, 편집기(레이어 무대·마스크·SVG·확대), 학습 셸
  data/            6개 챕터 내용, 용어집, 예제 그림(직접 작성한 SVG), 예제 교재 6종
  pages/           홈, 배우기, 챕터 1~6, 스튜디오, 교재 만들기, 예제, 보관함, 가이드, 비교 실험실
public/student-player.js   학생 모드 플레이어(외부 의존성 없는 순수 JS — 미리보기와 내보내기에서 공용)
netlify/functions/gemini-proxy.mts   선택형 중계 함수(키를 저장·기록하지 않음)
tests/             단위 테스트
docs/              API-SUPPORT.md, EDUCATION-GUIDE.md
```

## 3. 구현된 기능

**학습**
- 6개 챕터(레이어 분해, 투명 배경, 마스크 편집, 편집 가능한 SVG, 이미지 일관성, 고해상도·업스케일) — 각 챕터 A~J 구성(핵심 질문, 개념, 예제 실습, AI 실습, 결과 확인, 교육 활용, 퀴즈, 심화 등), 진도 표시
- 예제 실습은 API 없이 동작: 레이어 분해 무대(펼치기·드래그·순서 변경), 투명도 판별기(실제 알파 채널 vs. 체크무늬가 그려진 가짜 투명 구분), 마스크 비교(마스크 안/밖 변화율·히트맵), SVG 글자·색 편집, 해상도 비교
- 용어집 팝오버, 이용 가이드, 윤리 안내

**AI 실습 (본인 키 필요)**
- 생성·투명 배경·레이어 분해·마스크 편집·SVG 레이어링·업스케일 요청을 공식 문서 형식으로 구성
- 모든 유료 호출 전 확인 창(작업, 모델, 해상도, 예상 이미지 수, 비용 안내 링크, 요청 미리보기)
- 자동 재시도 없음, 같은 기능의 중복 요청 차단, 취소 버튼, 경과 시간(실측)
- 실제 호출에 성공했을 때만 기능 상태를 ‘확인됨’으로 표시
- 친절한 한국어 오류 메시지, 오류 문구에서 키 패턴 제거

**교재 만들기 (FINAL PROJECT)**
- 3단 편집기, 교재 유형 A~F, 장면 여러 개, 레이어 목록(dnd-kit 정렬), 핫스팟(사각형·원·다각형), 확대 노트, 사고력 질문, 퀴즈
- 실행 취소/다시 실행, 1초 자동 저장, 학생 모드 미리보기
- 내보내기: 학생용 단독 HTML(인터넷·서버 불필요), 프로젝트 ZIP(textbook.json + 학생용 HTML + 배포 안내)

**학생 모드**
- 탐구(클릭한 부품 설명 — 투명 픽셀은 클릭되지 않음), 분해(펼치기), 조립(흩어진 부품을 제자리로, 틀리면 힌트), 비교, 확대, 사고력 질문, 퀴즈
- AI 채점 없음. 답변은 학생 브라우저에만 저장

**예제 교재 6종**: 동물세포, 4행정 엔진, 건축 구조, 재킷 패턴, 매장 공간과 소비자 행동, 간호 처치 순서 — 모든 그림은 이 프로젝트에서 직접 작성한 SVG이며 ‘예제’로 표시됩니다(AI 결과로 표시하지 않음).

**보관함**: 검색, 전공 필터, 최근 항목, 복제, 삭제, 편집, 내보내기/가져오기(IndexedDB, 브라우저에만 저장)

**모델 비교 실험실**: 사용자가 모델을 하나씩 직접 선택·확인해야 호출. 결과마다 실제 호출한 모델 ID 표시. 측정하지 않은 점수는 표시하지 않음.

## 4. 지원하지 않거나 확인되지 않은 기능

자세한 근거는 [docs/API-SUPPORT.md](docs/API-SUPPORT.md)에 있습니다.

| 항목 | 상태 |
|---|---|
| 실제 Nano Banana 3 호출(모든 AI 실습) | **미검증** — 개발 중 사용자 키가 제공되지 않아 실제 호출을 하지 않았습니다. 요청 형식은 공식 문서와 대조했고 단위 테스트로 확인했습니다. |
| 브라우저 → Google 직접 호출의 CORS | **확인됨(2026-12-10)** — Google은 `x-goog-api-key`, `content-type` 헤더만 허용하고 `Api-Revision` 헤더가 있으면 사전 요청을 403으로 거절합니다. 그래서 직접 연결에서는 `Api-Revision`을 보내지 않습니다(이전 버전의 ‘Failed to fetch’ 원인). 브라우저에서 잘못된 키로 호출해 Google의 `API key not valid` 응답을 받는 것까지 확인했습니다. |
| Google Cloud(Vertex AI) 문서 | 문서 사이트에 접속할 수 없어 확인하지 못했습니다. 이 앱은 Gemini Developer API(AI Studio 키)만 사용합니다. |
| 레이어 분해·8K 업스케일을 Netlify 경유로 호출 | Netlify 동기 함수 제한(60초, 요청 약 6MB)을 넘을 수 있어 지원하지 않는 것으로 안내합니다. 직접 연결을 사용하세요. |
| 가격 표시 | 가격은 변동되므로 금액을 표시하지 않고 공식 가격 페이지로 연결합니다. |
| 공개 공유 링크 | 서버 저장소가 없으므로 가짜 공유 링크를 만들지 않습니다. HTML·ZIP 내보내기 또는 Netlify Drop 배포를 안내합니다. |
| 로그인·클라우드 동기화 | 1차 범위 밖. 저장소는 Repository 인터페이스로 분리되어 있어 확장 가능합니다. |
| 공식 캐릭터 | 제공된 캐릭터가 없어 만들지 않았습니다. |

## 5. 보안 — API Key 처리 원칙

- 키는 현재 페이지의 **메모리(React ref)에만** 존재합니다. 새로고침·탭 닫기 시 사라지며 다시 입력해야 합니다.
- LocalStorage, SessionStorage, IndexedDB, 쿠키, URL, 내보내기 파일, GitHub에 저장하지 않습니다. 저장소에 쓰기 전 키 패턴 검사를 수행합니다.
- 콘솔·서버 로그에 기록하지 않으며 오류 응답에서 키 패턴을 제거합니다.
- 기본 경로: 브라우저 → `generativelanguage.googleapis.com` (HTTPS, `x-goog-api-key` 헤더). 그 외 외부 서버로 키를 보내지 않습니다(CSP `connect-src`로도 제한).
- 선택 경로 ‘Netlify Functions 경유’: 이 사이트의 서버 함수가 요청을 중계하는 동안 **키를 일시적으로 수신**합니다. 함수는 키를 저장·기록하지 않고 Google로만 전달합니다(설정 화면에 명시).
- Google로 보내는 요청에는 Referer로 **사이트 주소(origin)만** 담깁니다(경로·쿼리·키 없음). 키에 ‘웹사이트 제한’을 걸어 둔 경우 Google이 이 값으로 허용 여부를 판단합니다.
- 연결 해제 시 메모리에서 키를 지웁니다. 운영자 공용 키는 없습니다.

## 6. 테스트 결과 (실제 실행)

**단위 테스트** — `npm test`: 4개 파일, 29개 테스트 모두 통과
- `requests.test.ts`: 공식 문서 형식의 요청 본문 — 투명 PNG, 레이어 분리(background 생략), 객체 분할, 마스크 annotations, 업스케일(이미지만·aspect_ratio 없음), SVG 레이어링, 입력 제한
- `client.test.ts`: `model_output` 단계만 해석, 오류 코드 변환(실측한 `API_KEY_INVALID` 포함), 키는 헤더로만·URL 미포함, 키 없으면 요청 안 함, 이미지 없는 응답은 실패 처리(가짜 결과 없음), 오류 문구에서 키 제거
- `security.test.ts`: 알파 채널·그려진 체크무늬 판별, 키 패턴 탐지(base64 오탐 방지), 학생용 HTML에 키·AI 호출 없음, 키가 섞이면 내보내기 중단, `</script>` 주입 방지, 가져오기 정화, SVG 스크립트·이벤트 제거
- `proxy.test.ts`: Netlify 함수의 경로 허용 목록, 키 누락 거부, Google로만 전달, 오류 응답에 키 미포함

**빌드** — `npm run build` 성공(타입 오류 없음).

**브라우저 E2E (Playwright, 프로덕션 빌드 + 배포용 CSP 적용)**
- 14개 경로 모두 렌더링
- CH2 투명도 판별: 불투명 2개·실제 투명 1개 정확히 판별, 그려진 체크무늬 탐지
- CH3 마스크 비교: 마스크 안 97.9% 변화 / 밖 0.3%
- CH4 SVG 제목 편집(AI 없이) 반영
- CH6 해상도 표시(200×150 ↔ 2400×1800 실측)
- 학생 플레이어: 탐구·분해·조립·사고력·퀴즈 모드 동작, 클릭 → ‘미토콘드리아’ 판별
- 예제 → 내 사본 복사, 보관함 표시, 학생용 HTML 내보내기 후 `file://`로 단독 실행
- 잘못된 키 입력 시 친절한 오류 표시, 키가 어떤 저장소에도 없음 확인
- 모바일 화면 가로 넘침 없음

**실제 Gemini API로 확인한 것**: 잘못된 키 → 400 `API_KEY_INVALID`, 키 없음 → 403 `PERMISSION_DENIED`(무료, 이미지 생성 없음). **이미지 생성·편집 등 유료 기능은 호출하지 않았으며 테스트 성공으로 간주하지 않습니다.**

알려진 사항: 헤드리스 Chromium 테스트에서 한글 파일명 다운로드의 제안 파일명이 `download`로 표시되었습니다(영문 파일명은 정상). 일반 브라우저에서는 확인이 필요합니다.

## 7. GitHub에 올리기

```bash
git init
```

```bash
git add .
```

```bash
git commit -m "Living Textbook 초기 버전"
```

```bash
git remote add origin https://github.com/<계정>/<저장소>.git
```

```bash
git push -u origin main
```

`.gitignore`에 `node_modules`, `dist`, `.netlify`, `.env*` 가 포함되어 있습니다. **API Key를 커밋하지 마세요** — 이 프로젝트는 키가 필요한 환경 변수가 없습니다.

## 8. Netlify 배포

### 방법 A — GitHub 연동(권장)
1. Netlify 로그인 → **Add new site → Import an existing project → GitHub** → 이 저장소 선택
2. 빌드 설정은 `netlify.toml`에서 자동으로 읽습니다.
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
   - Node 22
3. **환경 변수는 필요 없습니다.** (운영자 키를 넣지 마세요. 각 교수님이 본인 키를 화면에서 입력합니다.)
4. **Deploy** — 이후 저장소에 push할 때마다 자동 배포됩니다.

### 방법 B — Netlify CLI

```bash
npm install -g netlify-cli
```

```bash
netlify login
```

```bash
netlify deploy --build
```

```bash
netlify deploy --build --prod
```

### 배포 후 확인
- 사이트가 HTTPS로 열리는지 확인
- 상단 **Gemini API** → 키 연결 → ‘연결 확인’ 성공 여부
- 직접 연결이 네트워크 오류로 실패하면 ‘요청 경로’를 **Netlify Functions 경유**로 바꿔 다시 확인
- `netlify.toml`의 보안 헤더(CSP 등)는 이 사이트가 Google API 외 다른 곳으로 요청하지 못하게 제한합니다. 외부 리소스를 추가하려면 CSP를 함께 수정해야 합니다.

### Netlify 제한 (공식 문서 기준)
- 동기 함수 실행 60초, 요청 본문 약 6MB(바이너리 약 4.5MB) → 중계 함수는 4.5MB 초과 요청을 거부합니다.
- 오래 걸리는 레이어 분해(최대 수 분)와 대용량 업스케일은 직접 연결을 사용하세요.

### ‘권한이 없습니다(403)’ 오류가 날 때
오류 아래 ‘Google 응답’의 대괄호 안 원인 코드를 확인하세요.
- `API_KEY_HTTP_REFERRER_BLOCKED` — 키의 웹사이트 제한에 배포 주소(예: `https://내사이트.netlify.app/*`)를 추가
- `API_KEY_SERVICE_BLOCKED` — 키의 API 제한에 Generative Language API 추가
- `SERVICE_DISABLED` — 프로젝트에서 Generative Language API 사용 설정
- 가장 간단한 해결: [Google AI Studio](https://aistudio.google.com/apikey)에서 제한 없는 새 키 만들기

### 학생에게 교재 배포
교재 만들기 → 내보내기 → **프로젝트 ZIP**. ZIP 안의 `student/` 폴더를 [Netlify Drop](https://app.netlify.com/drop)에 끌어다 놓으면 학생용 주소가 생깁니다. 또는 학생용 HTML 파일 하나를 LMS에 올려도 됩니다.

---

필로소피 AI 교육 · AI 시대, 교수님의 든든한 교육 파트너 · AI로 성장하고, 그 성장을 나눕니다.
