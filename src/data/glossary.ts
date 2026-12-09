export interface Term {
  id: string
  en: string
  ko: string
  easy: string
  more?: string
}

export const GLOSSARY: Term[] = [
  { id: 'api', en: 'API', ko: '에이피아이', easy: '우리가 만든 프로그램과 다른 서비스가 정보를 주고받는 통로', more: '이 사이트는 API를 통해 Google의 이미지 AI에 요청을 보내고 결과를 받아옵니다.' },
  { id: 'api-key', en: 'API Key', ko: 'API 키', easy: 'API를 사용하기 위한 개인 인증 열쇠', more: '열쇠를 가진 사람의 프로젝트로 사용량과 비용이 청구되므로 다른 사람과 공유하지 않습니다.' },
  { id: 'prompt', en: 'Prompt', ko: '프롬프트', easy: 'AI에게 원하는 결과를 설명하는 요청문', more: '누가, 무엇을, 어떤 스타일로, 무엇을 빼고 — 구체적으로 쓸수록 원하는 결과에 가까워집니다.' },
  { id: 'layer', en: 'Layer', ko: '레이어', easy: '한 장의 그림을 구성하는 개별적인 이미지 층', more: '투명한 필름 여러 장을 겹쳐 하나의 그림을 만드는 것과 같습니다.' },
  { id: 'layer-decomposition', en: 'Layer Decomposition', ko: '레이어 분리', easy: '이미지의 구성 요소를 개별 레이어로 분리하는 기능', more: 'Nano Banana 3는 배경 레이어와, 원본 캔버스에 정렬된 투명 전경 레이어들을 반환합니다. 가려져 있던 부분은 AI가 새로 그려 넣은 것일 수 있습니다.' },
  { id: 'png', en: 'PNG', ko: '피엔지', easy: '투명도를 지원할 수 있는 이미지 파일 형식', more: 'PNG라고 해서 항상 투명한 것은 아닙니다. 알파 채널이 있고 실제로 투명한 픽셀이 있어야 합니다.' },
  { id: 'rgba', en: 'RGBA', ko: '알지비에이', easy: '빨간색(R), 초록색(G), 파란색(B) 및 투명도(A) 정보로 구성된 이미지 표현 방식' },
  { id: 'alpha', en: 'Alpha Channel', ko: '알파 채널', easy: '이미지의 투명도를 저장하는 정보', more: '0이면 완전히 투명, 255면 완전히 불투명합니다.' },
  { id: 'mask', en: 'Mask', ko: '마스크', easy: '이미지에서 수정할 영역을 지정하는 정보', more: 'Nano Banana 3 마스크 편집에서는 흰색이 ‘수정할 곳’, 검은색이 ‘보존할 곳’입니다.' },
  { id: 'svg', en: 'SVG', ko: '에스브이지', easy: '텍스트, 벡터 도형, 이미지 등을 포함할 수 있는 웹 이미지 파일 형식', more: 'SVG 안의 <text> 글자는 AI를 다시 부르지 않고도 바로 고칠 수 있습니다. 단, SVG 안에 그림(래스터 이미지)이 들어 있으면 그 그림 속 글자는 고칠 수 없습니다.' },
  { id: 'resolution', en: 'Resolution', ko: '해상도', easy: '이미지의 픽셀 크기를 나타내는 해상도', more: '예: 2048×2048. 픽셀이 많을수록 크게 확대해도 덜 흐려집니다.' },
  { id: 'upscaling', en: 'Upscaling', ko: '업스케일링', easy: '이미지의 출력 해상도를 높이는 작업', more: 'AI 업스케일링은 없던 세부를 그럴듯하게 만들어 넣을 수 있으므로 과학적 정확성은 따로 확인해야 합니다.' },
  { id: 'hotspot', en: 'Hotspot', ko: '핫스팟', easy: '이미지에서 클릭할 수 있도록 지정한 학습 영역', more: '핫스팟은 그림 위에 ‘투명한 버튼’을 얹은 것으로, 실제로 분리된 이미지 객체는 아닙니다.' },
  { id: 'interactive', en: 'Interactive', ko: '인터랙티브', easy: '사용자의 행동에 따라 화면이 반응하는 방식' },
  { id: 'byok', en: 'BYOK (Bring Your Own Key)', ko: '내 키 사용', easy: '사용자가 자신의 API Key를 직접 입력해 사용하는 방식', more: '비용은 키를 발급한 본인의 프로젝트에 청구됩니다.' },
  { id: 'synthid', en: 'SynthID', ko: '신스아이디', easy: 'AI가 만든 이미지임을 알 수 있도록 넣는 보이지 않는 워터마크', more: '공식 문서에 따르면 생성된 모든 이미지에 SynthID 워터마크가 포함됩니다.' },
  { id: 'segmentation', en: 'Object Segmentation', ko: '객체 분할', easy: '사진 속 특정 물체만 오려 내어 투명 배경 이미지로 만드는 기능' },
  { id: 'aspect', en: 'Aspect Ratio', ko: '화면 비율', easy: '이미지의 가로와 세로 길이의 비율 (예: 16:9)' },
]

export const termById = (id: string) => GLOSSARY.find((t) => t.id === id)
