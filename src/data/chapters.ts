import type { FeatureId } from '../state/ApiContext'

export interface QuizItem {
  question: string
  choices: string[]
  answer: number
  explanation: string
}

export interface ChapterInfo {
  id: string
  no: string
  path: string
  easyTitle: string
  techTitle: string
  techKo: string
  termId?: string
  features: FeatureId[]
  today: string
  analogy: { title: string; body: string }
  diff: { aspect: string; before: string; after: string }[]
  prompt: string
  majors: { major: string; use: string }[]
  cautions: string[]
  quiz: QuizItem[]
  deep: string[]
  accent: string
}

export const CHAPTERS: ChapterInfo[] = [
  {
    id: 'ch1', no: '01', path: '/learn/layers', accent: '#DDB76B', termId: 'layer-decomposition',
    easyTitle: '그림을 부품으로 만들어 보세요.', techTitle: 'Layer Decomposition', techKo: '이미지 레이어 분리',
    features: ['layer_decomposition', 'segmentation'],
    today: '그림 한 장을 여러 개의 부품(레이어)으로 나누고, 각 부품을 따로 움직이거나 숨기고 다시 조립할 수 있습니다.',
    analogy: { title: '투명한 필름 여러 장', body: '보통 이미지 파일은 여러 사물이 한 장으로 합쳐져 있습니다. 레이어 분리 기능을 이용하면 각 사물을 별도의 이미지로 다룰 수 있습니다. 마치 투명한 필름 여러 장을 겹쳐 하나의 그림을 만드는 것과 같습니다.' },
    diff: [
      { aspect: '파일 구조', before: '모든 사물이 한 장의 픽셀로 합쳐진 이미지', after: '배경 1장 + 원본 캔버스에 정렬된 투명 전경 레이어 여러 장 (문서: 3~6장)' },
      { aspect: '가려진 부분', before: '사물을 옮기면 뒤가 빈 구멍으로 남음', after: '배경 레이어의 가려졌던 부분을 AI가 재구성해 채움 (실제와 다를 수 있음)' },
      { aspect: '교육적 활용', before: '사각형 영역을 클릭하는 수준', after: '부품을 실제로 분해·이동·조립하는 활동 가능' },
    ],
    prompt: '이 이미지의 장면을 뒤에서 앞으로의 순서에 따라 별도의 이미지 레이어로 분리해 줘. 먼저 주요 객체가 제거되고 복원된 배경 이미지를 생성하고, 각 주요 객체를 원본 캔버스에 정렬된 투명 배경 이미지로 반환해 줘.',
    majors: [
      { major: '생명과학', use: '세포 구조 탐구 — 소기관을 하나씩 꺼내 기능을 학습' },
      { major: '기계공학', use: '엔진 부품 분해 및 조립 — 동력 전달 순서 이해' },
      { major: '건축학', use: '건물 구조 분해 — 기초·골조·외피·지붕의 역할' },
      { major: '패션디자인', use: '의류 구성 요소 학습 — 몸판·소매·칼라 분리' },
    ],
    cautions: [
      '레이어 분리는 여러 장의 이미지가 반환되므로 레이어마다 이미지 출력 비용이 발생할 수 있습니다.',
      '가려져 있던 부분은 AI가 상상해서 그린 것일 수 있습니다. 과학적으로 정확한지 반드시 검토하세요.',
      '복잡한 장면은 처리 시간이 길 수 있습니다(문서 권장 대기 시간 300초 이상).',
      '이미지의 사각형 영역을 잘라 낸 것은 레이어 분리가 아닙니다. 이 사이트는 그런 결과를 ‘AI 레이어’로 표시하지 않습니다.',
    ],
    quiz: [
      { question: '레이어 분리 기능을 활용하면 어떤 교육용 앱을 만들 수 있을까요?', choices: ['학생이 세포 소기관을 직접 꺼내고 제자리에 조립하는 앱', '이미지 파일 용량을 줄이는 앱', '이미지를 흑백으로 바꾸는 앱', '사진의 촬영 날짜를 알려주는 앱'], answer: 0, explanation: '레이어 분리로 얻은 부품 이미지는 각각 독립적으로 움직일 수 있어 분해·조립형 교재에 적합합니다. 기계공학의 엔진 조립, 건축학의 구조 분해, 패션의 의복 구성 학습에도 같은 방식을 쓸 수 있습니다.' },
      { question: '레이어 분리 결과에서 원래 사물에 가려져 있던 배경은?', choices: ['원본 사진에 이미 저장되어 있던 정보다', 'AI가 재구성해 그린 것일 수 있다', '항상 흰색으로 비어 있다', '분리할 수 없다'], answer: 1, explanation: '원본 이미지에는 가려진 부분의 정보가 없습니다. 배경 레이어의 그 부분은 AI가 추론해 채운 것이므로 사실 확인이 필요합니다.' },
    ],
    deep: [
      '요청: POST https://generativelanguage.googleapis.com/v1beta/interactions, model: gemini-nano-banana-3',
      '입력: 원본 이미지(PNG) + 레이어를 설명하는 텍스트 프롬프트. response_format: { type: "image", mime_type: "image/png", image_size, aspect_ratio(원본과 일치) }',
      '배경을 포함한 전체 장면을 분해할 때는 background를 생략하거나 auto로 둡니다. transparent로 두면 배경 레이어까지 투명해집니다.',
      '응답: 첫 번째 이미지가 배경(Layer 0), 이후 이미지가 앞쪽 객체들입니다. 각 전경 레이어는 원본과 같은 크기의 RGBA PNG입니다.',
      '투명 객체 하나를 새로 만드는 기능(CHAPTER 02)과 장면 전체의 레이어 분리는 다른 작업입니다.',
    ],
  },
  {
    id: 'ch2', no: '02', path: '/learn/transparent', accent: '#4C9C93', termId: 'rgba',
    easyTitle: '배경 없이 바로 사용할 수 있습니다.', techTitle: 'Native RGBA', techKo: '투명 이미지 생성',
    features: ['transparent', 'segmentation'],
    today: '배경 없이 원하는 사물만 담긴, 실제 투명도 정보(알파 채널)가 있는 PNG 이미지를 만들고 확인할 수 있습니다.',
    analogy: { title: '네 번째 물감, 투명도', body: '컴퓨터 그림의 한 점(픽셀)은 빨강(R)·초록(G)·파랑(B) 세 가지 빛의 양으로 색을 표현합니다. 여기에 ‘얼마나 비치는가’를 나타내는 A(알파)가 더해지면, 배경이 그대로 비쳐 보이는 투명한 그림이 됩니다.' },
    diff: [
      { aspect: '배경 제거', before: '생성 후 별도 프로그램으로 배경을 지움', after: '생성 단계에서 background: transparent로 투명 PNG를 직접 받음' },
      { aspect: '가짜 투명', before: '흰 배경이나 체크무늬를 그려 넣은 이미지가 나오기도 함', after: '실제 알파 채널이 있는지 이 사이트가 픽셀을 검사해 표시' },
      { aspect: '활용', before: '배경색이 다른 슬라이드에 넣으면 흰 상자가 보임', after: 'PPT·학습 게임·드래그 부품에 바로 사용' },
    ],
    prompt: '대학교 생명과학 교육용 미토콘드리아 일러스트를 만들어 줘. 다른 사물과 배경은 포함하지 말고, 미토콘드리아만 명확하고 과학적인 교과서 스타일로 표현해 줘.',
    majors: [
      { major: '모든 전공', use: 'PPT에 바로 삽입할 교육용 이미지' },
      { major: '교육학', use: '학습 게임 캐릭터' },
      { major: '생명과학', use: '드래그 앤 드롭 부품 (소기관 카드)' },
      { major: '기계공학', use: '기계 부품 아이콘' },
      { major: '패션디자인', use: '패션 소품 (가방·신발) 코디 보드' },
    ],
    cautions: [
      '투명 배경은 Nano Banana 3의 v1beta API에서만, PNG 형식으로만 요청할 수 있습니다(JPEG로 요청하면 오류).',
      '공식 문서는 프롬프트에 “체크무늬”, “흰 배경” 같은 표현을 쓰지 말라고 안내합니다. 그림 자체에 체크무늬가 그려질 수 있습니다.',
      '머리카락, 유리처럼 반투명한 경계는 완벽하지 않을 수 있습니다.',
    ],
    quiz: [
      { question: '체크무늬가 그려져 있는 이미지라면 반드시 투명 배경 이미지일까요?', choices: ['예, 체크무늬는 투명하다는 뜻입니다', '아닙니다'], answer: 1, explanation: '실제 이미지 파일에 투명도를 나타내는 알파 채널이 있는지 확인해야 합니다. 체크무늬를 픽셀로 그려 넣은 이미지는 완전히 불투명합니다.' },
      { question: 'RGBA에서 A는 무엇을 뜻할까요?', choices: ['Area(면적)', 'Alpha(투명도)', 'Angle(각도)', 'Art(예술)'], answer: 1, explanation: 'A는 알파(Alpha) 채널로, 각 픽셀이 얼마나 투명한지를 0~255로 저장합니다.' },
    ],
    deep: [
      'response_format: { type: "image", background: "transparent", mime_type: "image/png", aspect_ratio, image_size }',
      'background 값: "auto"(기본) · "transparent" · "opaque". opaque는 기본 JPEG로 반환됩니다.',
      '객체 분할(segmentation): 원본 사진 + “○○만 투명 배경으로 추출해 줘” 프롬프트 + background: transparent. 여러 객체를 한 번에 요청하면 객체마다 이미지가 반환됩니다.',
      '이 사이트는 반환된 PNG의 모든 픽셀을 읽어 투명(α=0)·반투명·불투명 비율을 측정합니다.',
    ],
  },
  {
    id: 'ch3', no: '03', path: '/learn/mask', accent: '#8C7AD1', termId: 'mask',
    easyTitle: '원하는 부분만 수정해 보세요.', techTitle: 'Mask Editing', techKo: '마스크 기반 정밀 편집',
    features: ['mask_edit', 'edit'],
    today: '그림 전체를 다시 만들지 않고, 색칠해 표시한 영역만 바꿔 달라고 요청할 수 있습니다.',
    analogy: { title: '마스킹 테이프', body: '마스크는 이미지에서 우리가 수정하고 싶은 영역을 지정하는 정보입니다. 벽에 페인트를 칠할 때 마스킹 테이프로 칠하지 않을 곳을 가리는 것처럼, 그림 위에 색칠하여 수정할 부분을 표시한다고 이해하시면 됩니다.' },
    diff: [
      { aspect: '수정 범위 지정', before: '말로만 “재킷만 바꿔 줘”라고 요청 → 다른 곳도 바뀔 수 있음', after: '흰색으로 칠한 마스크 영역을 함께 보내 수정 범위를 명시' },
      { aspect: '검증', before: '눈으로 대충 비교', after: '마스크 밖 픽셀이 얼마나 바뀌었는지 이 사이트가 측정해 보여줌' },
    ],
    prompt: '선택한 재킷의 영역만 아이보리색 리넨 소재로 변경해 줘. 선택하지 않은 인물과 배경, 이미지 구도는 최대한 유지해 줘.',
    majors: [
      { major: '패션디자인', use: '색상 및 소재 비교' },
      { major: '건축학', use: '건축 재료(외장재) 변경 비교' },
      { major: '경영학', use: '매장 조명과 진열 방식 비교' },
      { major: '미술', use: '부분적인 색상 및 구성 변경' },
    ],
    cautions: [
      '선택 영역 밖의 픽셀이 완벽하게 유지된다고 보장되지 않습니다. 반드시 차이 지도로 확인하세요.',
      '시각적 변화는 실제 소비자 행동이나 재료의 물리적 특성을 검증한 실험이 아닙니다.',
      '마스크는 PNG만, 원본과 정확히 같은 크기여야 하며, 원본은 최소 512×512px이어야 합니다(문서 기준).',
      '인물 사진을 사용할 때는 초상권과 동의 여부를 확인하세요.',
    ],
    quiz: [
      { question: 'Nano Banana 3 마스크에서 흰색 영역의 의미는?', choices: ['보존할 영역', '수정할 영역', '투명하게 만들 영역', '아무 의미 없음'], answer: 1, explanation: '공식 문서 기준 흰색(값 127 초과)은 편집 가능 영역, 검은색은 보존 영역입니다.' },
      { question: '마스크 편집 후 마스크 밖이 전혀 바뀌지 않았다고 확신할 수 있을까요?', choices: ['예, 항상 보장됩니다', '아니요, 결과를 직접 비교해 확인해야 합니다'], answer: 1, explanation: 'AI는 이미지를 다시 그려 반환하므로 마스크 밖에도 미세한 변화가 생길 수 있습니다.' },
    ],
    deep: [
      'input: [원본 이미지(annotations: reference_type "base_image"), 마스크 PNG(annotations: reference_type "mask"), 텍스트]',
      '각 이미지 블록에 annotations: [{ type: "image_metadata", reference_type: ... }]를 붙입니다.',
      'response_modalities: ["text","image"], generation_config: { thinking_level: "medium" }',
      '마스크: 흰색(>127)=편집, 검은색(≤127)=보존, 흰 픽셀이 최소 1개 이상. 이 사이트는 브러시 영역을 흑백 이진 PNG로 변환해 보냅니다(소프트 마스크는 문서에 명시되지 않아 제공하지 않음).',
    ],
  },
  {
    id: 'ch4', no: '04', path: '/learn/svg', accent: '#E07A5F', termId: 'svg',
    easyTitle: '그림 속 글자도 직접 수정해 보세요.', techTitle: 'Editable Layered SVG', techKo: '편집 가능한 레이어형 SVG',
    features: ['svg_layering'],
    today: '글자와 그림 요소가 분리된 SVG 파일을 받아, AI를 다시 부르지 않고도 제목·설명을 직접 고칠 수 있습니다.',
    analogy: { title: '그림 위에 붙인 견출지', body: '일반 PNG의 글자는 그림의 일부라서 지우개로 지워야 합니다. 레이어형 SVG의 글자는 그림 위에 붙인 견출지처럼 따로 떼어 고칠 수 있습니다. SVG는 웹에서 그림을 표현하는 파일 형식으로, 텍스트·벡터 도형·이미지를 함께 담을 수 있습니다.' },
    diff: [
      { aspect: '글자 수정', before: 'PNG 속 글자를 고치려면 AI에 다시 요청(비용·변형 발생)', after: 'SVG의 <text> 요소를 직접 수정 — AI 호출 없음' },
      { aspect: '구성', before: '한 장의 픽셀', after: '편집 가능한 글자 + 이미지/도형 그룹 + PNG 미리보기' },
      { aspect: '주의', before: '—', after: 'SVG 안의 모든 요소가 벡터는 아님. 삽입된 래스터 이미지 속 글자는 수정 불가' },
    ],
    prompt: '대학교 생명과학 강의용 인포그래픽을 만들어 줘. 제목은 “세포 호흡의 세 단계”, 세 단계(해당 과정, 시트르산 회로, 전자 전달계)를 각각 그림과 짧은 설명으로 표현해 줘. 제목과 설명은 편집 가능한 텍스트 요소로, 주요 그림은 개별 레이어로 구성해 줘.',
    majors: [
      { major: '모든 전공', use: '수정 가능한 강의용 인포그래픽' },
      { major: '국제교육', use: '외국인 유학생용 다국어 교재 — 글자만 번역해 교체' },
      { major: '연구', use: '연구 개념도 — 용어 수정이 잦은 그림' },
      { major: '교양', use: '학습용 포스터, 설명을 숨긴 퀴즈 자료' },
    ],
    cautions: [
      'SVG 레이어링은 단일 요청만 지원합니다(이전 대화 이어서 편집 불가).',
      'SVG에 새로 생성되어 삽입되는 이미지 레이어에도 이미지 출력 비용이 발생할 수 있습니다.',
      '외부에서 받은 SVG는 스크립트를 포함할 수 있습니다. 이 사이트는 스크립트·이벤트 핸들러·외부 리소스를 제거한 뒤 표시합니다.',
    ],
    quiz: [
      { question: '레이어형 SVG에서 AI를 다시 호출하지 않고 바로 고칠 수 있는 것은?', choices: ['<text> 요소의 글자', 'SVG 안에 삽입된 사진 속 글자', '이미지의 SynthID 워터마크', '없다'], answer: 0, explanation: '<text> 요소는 문자 데이터이므로 바로 고칠 수 있습니다. 삽입된 래스터 이미지 속 글자는 픽셀이라 고칠 수 없습니다.' },
    ],
    deep: [
      'generation_config: { image_config: { task: "svg_layering" }, thinking_level: "medium" }, response_modalities: ["text","image"]',
      'response_format: { type: "image", aspect_ratio, image_size } — previous_interaction_id와 tools는 함께 보낼 수 없습니다.',
      '응답: mime_type이 image/svg+xml인 블록이 SVG, 다른 이미지 블록이 평면 PNG 미리보기입니다.',
      'Text-to-SVG: 텍스트 프롬프트만, Image-to-SVG: 기존 이미지 + 프롬프트를 입력합니다.',
    ],
  },
  {
    id: 'ch5', no: '05', path: '/learn/consistency', accent: '#3D7CC9',
    easyTitle: '같은 캐릭터로 새로운 이야기를 만들어 보세요.', techTitle: 'Image Consistency', techKo: '이미지 일관성',
    features: ['consistency'],
    today: '기준 이미지를 참고로 함께 보내, 인물이나 사물의 특징을 유지하면서 여러 장면을 만들 수 있습니다.',
    analogy: { title: '캐릭터 설정집', body: '만화가는 등장인물의 얼굴·옷·색을 정리한 ‘설정집’을 보며 여러 컷을 그립니다. 기준 이미지를 함께 보내는 것은 AI에게 설정집을 건네주는 것과 같습니다.' },
    diff: [
      { aspect: '인물 유지', before: '장면마다 새로 생성 → 얼굴·옷이 매번 달라짐', after: '기준 이미지를 참조 입력(최대 14장)으로 보내 특징 유지를 요청' },
      { aspect: '이어서 수정', before: '매번 처음부터', after: '이전 대화(previous_interaction_id)에 이어서 수정 가능' },
    ],
    prompt: '첨부한 기준 이미지의 간호사와 환자를 같은 얼굴, 같은 의상, 같은 색감과 그림 스타일로 유지해 줘. 장면: 간호사가 환자와 처음 인사하는 모습.',
    majors: [
      { major: '간호학', use: '환자 의사소통 사례' },
      { major: '경영학', use: '고객 서비스 사례' },
      { major: '심리학', use: '상담 장면' },
      { major: '영어교육', use: '상황별 회화' },
      { major: '교육학', use: '교육적 딜레마와 토론' },
    ],
    cautions: [
      '캐릭터 일관성은 완벽하게 보장되지 않습니다. 장면마다 기준 이미지와 비교하세요.',
      '실존 인물(학생·환자)의 사진을 기준 이미지로 사용하지 마세요.',
      '장면 수만큼 이미지 비용이 발생합니다.',
    ],
    quiz: [
      { question: '여러 장면에서 같은 캐릭터를 유지하는 데 도움이 되는 방법은?', choices: ['기준 이미지를 참조로 함께 보낸다', '해상도를 낮춘다', '프롬프트를 짧게 쓴다', '매번 다른 모델을 쓴다'], answer: 0, explanation: '기준 이미지를 참조 입력으로 보내고 유지할 특징(얼굴, 의상, 색상)을 프롬프트에 명시하면 일관성이 높아집니다.' },
    ],
    deep: [
      'input: [기준 이미지들(type: image) ..., 텍스트] — 문서 기준 Nano Banana 3는 최대 14장(객체 10장, 인물 4장)까지 참조 가능.',
      '대화형 편집: 첫 요청의 응답 id를 다음 요청의 previous_interaction_id로 보냅니다.',
    ],
  },
  {
    id: 'ch6', no: '06', path: '/learn/resolution', accent: '#6E58B5', termId: 'resolution',
    easyTitle: '작은 구조까지 자세히 살펴보세요.', techTitle: 'High-resolution Generation & Upscaling', techKo: '고해상도 생성 및 확대',
    features: ['high_res', 'upscale'],
    today: '더 많은 픽셀을 가진 이미지를 만들거나 기존 이미지를 확대(업스케일)해, 큰 화면에서 세부 구조를 관찰할 수 있습니다.',
    analogy: { title: '모자이크 타일의 개수', body: '이미지는 아주 작은 색 타일(픽셀)로 이루어진 모자이크입니다. 같은 크기의 벽에 타일이 많을수록 더 섬세한 그림을 표현할 수 있습니다. 해상도는 이 타일의 개수(예: 2048×2048)입니다.' },
    diff: [
      { aspect: '생성 해상도', before: '모델별로 1K~4K', after: 'Nano Banana 3는 문서상 1K·2K·4K·8K' },
      { aspect: '직접 업스케일', before: '별도 업스케일 프로그램 사용', after: 'task: upscale로 기존 이미지를 2K·4K·8K로 확대 (텍스트 입력 없음)' },
      { aspect: '주의', before: '—', after: '해상도가 높다고 더 정확한 것은 아님. AI가 세부를 만들어 넣을 수 있음' },
    ],
    prompt: '대학교 생명과학 수업용 미토콘드리아 단면 일러스트. 외막, 내막, 크리스타, 기질, 리보솜, DNA를 세밀하게 표현하고, 확대해서 관찰할 수 있도록 높은 디테일의 교과서 스타일로 그려 줘.',
    majors: [
      { major: '생명과학', use: '세포·조직의 미세 구조 관찰' },
      { major: '건축학', use: '대형 스크린용 투시도' },
      { major: '기계공학', use: '정밀 부품 상세도' },
      { major: '미술사', use: '작품 디테일 확대 탐구 (저작권 확인 필수)' },
    ],
    cautions: [
      '고해상도 이미지가 반드시 더 선명하거나 과학적으로 정확한 것은 아닙니다.',
      '업스케일은 없던 세부를 그럴듯하게 만들어 넣을 수 있습니다. 원본과 비교하세요.',
      '4K·8K는 처리 시간과 비용이 더 큽니다(문서 기준 업스케일 출력 토큰: 2K 1,680 / 4K 3,780 / 8K 11,340).',
      '8K 업스케일은 2K급 이상 입력이 필요합니다.',
    ],
    quiz: [
      { question: '업스케일한 이미지의 세부 구조는 항상 실제와 같을까요?', choices: ['예', '아니요, AI가 만들어 넣은 세부일 수 있습니다'], answer: 1, explanation: 'AI 업스케일은 원본에 없던 정보를 추론해 채우므로, 전공 지식으로 사실 여부를 확인해야 합니다.' },
    ],
    deep: [
      '고해상도 생성: response_format.image_size = "1K" | "2K" | "4K" | "8K" (대문자 K 필수, 8K는 Nano Banana 3·v1beta)',
      '직접 업스케일: generation_config.image_config.task = "upscale", input은 이미지만(1~14장), aspect_ratio 지정 금지, thinking_level 무효, tools 미지원.',
      '입력 제한: 각 변 16~16,384px, 전체 8192×8192 이하, 비율 1:8~8:1.',
    ],
  },
]

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id)!

export const LEARNING_STEPS = [
  { id: 'understand', label: '기능 이해하기' },
  { id: 'diff', label: '기존 방식과 비교' },
  { id: 'example', label: '예제 체험' },
  { id: 'try', label: '직접 AI 사용' },
  { id: 'result', label: '결과 확인' },
  { id: 'major', label: '전공에 적용' },
  { id: 'quiz', label: '이해 확인' },
] as const
