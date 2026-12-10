# API 지원 현황 (API-SUPPORT)

작성 기준일: 2026-12-09 · 대상: Gemini Developer API (Google AI Studio 키)

이 문서는 앱이 사용하는 모든 모델 ID·엔드포인트·파라미터의 근거를 정리합니다. 원칙: **공식 문서에 명시된 값만 사용**하고, 확인하지 못한 항목은 ‘미검증’으로 표시합니다.

## 1. 참고한 공식 문서

| 문서 | 접근 결과 |
|---|---|
| https://ai.google.dev/gemini-api/docs/image-generation (→ aistudio.google.com/docs/image-generation 로 이동) | ✅ 확인 — 요청·응답 형식의 주 근거 |
| https://ai.google.dev/gemini-api/docs/models (→ aistudio.google.com/docs/models) | ✅ 확인 — 모델 ID |
| https://ai.google.dev/gemini-api/docs/pricing | 링크만 제공(가격은 변동되므로 앱에 금액을 표시하지 않음) |
| https://aistudio.google.com/apikey | 키 발급 안내 링크 |
| https://docs.cloud.google.com/gemini/platform/models/gemini/nano-banana-3 외 capabilities 문서(transparent-images, upscale-images, svg-layering, gemini-image-generation-limitations) | ❌ 개발 환경에서 접속 불가(DNS 실패) → **미검증**. 이 문서 내용에 의존하는 기능은 없습니다. |
| https://docs.netlify.com/build/functions/overview/, /api/, /configuration/ | ✅ 확인 — 함수 문법과 제한 |

## 2. 공통 사항

| 항목 | 값 | 근거 |
|---|---|---|
| 엔드포인트 | `POST https://generativelanguage.googleapis.com/v1beta/interactions` | 이미지 생성 문서 REST 예시 |
| 인증 | 헤더 `x-goog-api-key: <키>` (URL 쿼리에 넣지 않음) | 문서 REST 예시 |
| 추가 헤더 | `Content-Type: application/json`. `Api-Revision: 2026-05-20`은 Netlify 경유일 때만 서버 함수가 붙입니다(아래 5절). | 이미지 생성 문서 REST 예시. API 레퍼런스(aistudio.google.com/api-reference/interactions-api)에는 이 헤더가 언급되지 않으며, 레퍼런스의 응답도 `steps[]` → `model_output` 형식입니다. |
| 본문 | snake_case: `model`, `input`(문자열 또는 블록 배열 `{type:'text'}` / `{type:'image', mime_type, data, annotations?}`), `response_format`, `generation_config`, `response_modalities`, `previous_interaction_id` | 문서 |
| 응답 | `steps[]` 중 `type: 'model_output'` 단계의 `content[]` 블록(이미지: `data`, `mime_type`) | 문서 |
| 연결 확인 | `GET https://generativelanguage.googleapis.com/v1beta/models` | Gemini API의 표준 models.list REST. 이미지 생성 문서 자체에는 없으므로 ‘연결 확인’ 용도로만 사용하며 결과를 기능 지원 근거로 쓰지 않습니다. |
| 기본 모델 | `gemini-nano-banana-3` | 모델 문서 |

실제 확인(무료 호출만): 잘못된 키 → HTTP 400 `INVALID_ARGUMENT`, reason `API_KEY_INVALID` / 키 없음 → HTTP 403 `PERMISSION_DENIED`. 앱의 오류 변환은 이 실측 응답을 기준으로 테스트합니다.

## 3. 기능별 지원 현황

‘앱 구현’은 요청 조립·호출·응답 처리 코드가 있다는 뜻이며, **‘실호출’은 실제 유료 호출 성공 여부**입니다. 개발 중 사용자 키가 제공되지 않아 모든 유료 기능의 실호출은 ‘미검증’입니다. 앱은 사용자가 실제로 호출에 성공했을 때만 해당 기능을 ‘확인됨’으로 표시합니다.

| 기능 | 요청 형식 (문서 기준) | 제한 (문서 기준) | 앱 구현 | 실호출 |
|---|---|---|---|---|
| 이미지 생성 | `input` 텍스트(+참조 이미지 최대 14장), `response_format: {type:'image', mime_type, aspect_ratio, image_size}` | 비율: 1:1, 3:4, 5:4, 16:9, 1:4, 4:1, 1:8, 8:1 (문서에서 확인된 값만 제공) | ✅ | 미검증 |
| 투명 배경(Native RGBA) | `response_format.background: 'transparent'` + `mime_type: 'image/png'` | transparent는 PNG만 | ✅ | 미검증 |
| 레이어 분해 | 이미지 + 지시문, `background` 생략, PNG | 3~6개 레이어, 레이어 0은 복원된 배경, 처리 수 분(앱 타임아웃 330초) | ✅ (2장 미만이면 실패 처리) | 미검증 |
| 객체 분할 | 이미지 + 지시문, transparent PNG | — | ✅ | 미검증 |
| 마스크 편집 | 이미지 블록 2개, `annotations`로 `base_image` / `mask` 지정 | 마스크 PNG는 원본과 같은 크기, 밝기 >127(흰색)이 수정 영역, 원본 512×512 이상 | ✅ (크기·최소 해상도 사전 검사) | 미검증 |
| 편집 가능한 SVG | `generation_config.image_config.task: 'svg_layering'` | 단일 턴(`previous_interaction_id` 없음), `image/svg+xml` + PNG 미리보기 반환 | ✅ (SVG는 DOMPurify로 정화 후 표시) | 미검증 |
| 업스케일 | 이미지만 입력(1~14장), `image_config.task: 'upscale'`, `image_size` 2K/4K/8K, `aspect_ratio` 없음 | 변 16~16384px, 면적 ≤ 8192², 비율 1:8~8:1, 8K는 2K 이상 입력 필요 | ✅ (사전 검사) | 미검증 |
| 이미지 일관성 | 참조 이미지 여러 장 + 지시문 | 참조 최대 14장 | ✅ | 미검증 |
| 사고 수준 | `generation_config.thinking_level` | 업스케일에서는 무효(문서) | 레이어 분해·분할·마스크·SVG 요청에 문서 예시 값(high/medium) 사용, 업스케일에는 보내지 않음 | 미검증 |
| SynthID 워터마크 | 생성 결과에 자동 포함(문서 설명) | — | 안내 문구만 | 해당 없음 |

토큰 참고(문서 표 기준): 업스케일 입력 1120, 출력 1K 1120 / 2K 1680 / 4K 3780 / 8K 11340. 금액은 표시하지 않고 가격 페이지로 연결합니다.

## 4. 모델 비교 실험실의 모델 ID

모델 문서에서 확인한 ID만 사용합니다: `gemini-nano-banana-3`, `gemini-nano-banana-2.1`, `gemini-3.1-flash-image`, `gemini-3.1-flash-lite-image`, `gemini-3-pro-image`, `gemini-2.5-flash-image`.
비교 실험실은 모든 모델이 공통으로 지원하는 ‘이미지 생성’만 같은 프롬프트·비율로 비교합니다(레이어 분해·SVG 레이어링·업스케일 등 Nano Banana 3 기능은 챕터 실습에서만 Nano Banana 3로 호출). ‘연결 확인’에서 키로 이용 가능하다고 확인된 모델만 표시합니다. 결과에는 실제 호출한 모델 ID를 표시하며 다른 모델의 결과를 Nano Banana 3 결과로 표시하지 않습니다. 사용자가 모델마다 직접 확인해야 호출하며 자동 일괄 호출은 없습니다.

## 5. 전송 경로

| 경로 | 동작 | 상태 |
|---|---|---|
| 직접 연결(기본) | 브라우저 → `generativelanguage.googleapis.com` | CORS **확인됨(2026-12-10 실측)**: 사전 요청 응답의 `access-control-allow-headers`는 `x-goog-api-key,content-type`. `api-revision`을 포함하면 403 → 브라우저에서 ‘Failed to fetch’. 따라서 직접 연결은 `Api-Revision` 없이 보냅니다. 이 경우 응답 형식이 레퍼런스와 다르면 앱은 가짜 결과 없이 ‘이미지 없음’ 오류로 처리하니, 그때는 Netlify 경유를 사용하세요. |
| Netlify Functions 경유(선택) | 브라우저 → `/api/gemini/{models|interactions}` → Google | 허용 목록(`GET models`, `POST interactions`)만 중계. 키를 일시 수신하지만 저장·기록하지 않음. 오류 시 키 없는 고정 메시지. |

Netlify 제한(공식 문서): 동기 함수 60초, 버퍼 요청/응답 6MB(바이너리 약 4.5MB), 스트리밍 응답 20MB, 백그라운드 함수 15분이지만 응답을 돌려줄 수 없음. 따라서 중계 함수는 4.5MB 초과 요청을 거부하고, 레이어 분해·대용량 업스케일은 직접 연결을 권장합니다.

## 6. 하지 않는 것

- 문서에 없는 모델 ID·엔드포인트·파라미터 추측 사용
- 실패 시 자동 재시도, 사용자 확인 없는 유료 호출, 여러 모델 자동 호출
- 지원하지 않는 기능에 대한 가짜 결과 표시
- 측정하지 않은 성능 점수·생성 시간 표시(경과 시간은 실제 측정값만)
