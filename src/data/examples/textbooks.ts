// 예제 교재 6종 — API Key 없이 이용 가능. 모든 이미지는 직접 제작한 설명용 SVG입니다.
import type { Layer, ObjectInfo, Scene, Textbook } from '../../lib/store/model'
import {
  buildingLayers, buildingOrder, cellLayers, cellOrder, composite, engineLayers, engineOrder,
  jacketLayersFor, jacketOrder, nursingScenes, storeScene, svgUrl,
} from './art'

const EX = { kind: 'example' as const, note: '필로소피 AI 교육에서 직접 제작한 설명용 SVG 일러스트 (AI 생성 아님)' }
const REVIEW = '설명용 예제입니다. 실제 수업에 사용하기 전에 교수님께서 전공 내용을 검토해 주세요.'

function layersFrom(
  svgs: Record<string, string>,
  order: { key: string; name: string; en: string; dx: number; dy: number }[],
  info: Record<string, Partial<ObjectInfo>>,
): Layer[] {
  return order.map((o, i) => ({
    id: `L_${o.key}`,
    src: svgUrl(svgs[o.key]),
    x: 0, y: 0, w: 1, h: 1, rotation: 0,
    visible: true,
    explodeDx: o.dx,
    explodeDy: o.dy,
    assemble: i > 0,
    isBackground: i === 0,
    provenance: EX,
    info: { name: o.name, englishName: o.en, ...info[o.key] },
  }))
}

const scene = (p: Partial<Scene> & Pick<Scene, 'id' | 'title' | 'kind'>): Scene => ({ layers: [], hotspots: [], zoomNotes: [], questions: [], quiz: [], ...p })
const T = (p: Omit<Textbook, 'createdAt' | 'updatedAt' | 'isExample' | 'reviewNote'>): Textbook => ({ ...p, createdAt: 0, updatedAt: 0, isExample: true, reviewNote: REVIEW })

/* 예제 1. 동물세포 */
const cellInfo: Record<string, Partial<ObjectInfo>> = {
  body: { basic: '세포막은 세포의 안과 밖을 구분하고 물질의 출입을 조절합니다. 세포질은 세포 소기관이 떠 있는 공간입니다.', advanced: '세포막은 인지질 이중층과 막단백질로 이루어진 유동 모자이크 구조입니다.', related: '선택적 투과성, 삼투', inquiry: '세포막이 없다면 세포 안의 환경은 어떻게 될까요?' },
  er: { basic: '단백질과 지질을 만들고 운반하는 통로입니다. 리보솜이 붙은 거친면 소포체와 매끈면 소포체가 있습니다.', advanced: '거친면 소포체에서 합성된 단백질은 소낭에 담겨 골지체로 이동합니다.', related: '리보솜, 골지체, 단백질 합성', inquiry: '거친면 소포체가 특히 발달한 세포는 어떤 기능을 할까요?' },
  nucleus: { basic: '유전 정보(DNA)를 보관하고 세포 활동을 조절하는 ‘지휘 본부’입니다.', advanced: '핵막에는 핵공이 있어 mRNA 등이 세포질로 이동합니다. 진한 부분은 인(핵소체)으로 리보솜 RNA를 만듭니다.', related: 'DNA, 전사, 핵공', inquiry: '적혈구(포유류)처럼 핵이 없는 세포는 어떤 장단점이 있을까요?',
    quiz: { question: '핵 안에서 리보솜 RNA를 만드는 진한 부분은?', choices: ['인(핵소체)', '중심체', '리소좀', '액포'], answer: 0, explanation: '인(핵소체)은 리보솜 RNA를 합성하고 리보솜 소단위를 조립하는 장소입니다.' } },
  mitochondria: { basic: '세포 호흡으로 에너지(ATP)를 만드는 ‘발전소’입니다.', advanced: '내막이 주름진 크리스타 구조로 표면적을 넓혀 전자 전달계 효율을 높입니다. 자체 DNA를 가지고 있습니다.', related: '세포 호흡, ATP, 크리스타', inquiry: '근육 세포에 미토콘드리아가 많은 이유는 무엇일까요?',
    openQuestion: '미토콘드리아의 기능이 저하되면 세포의 활동에는 어떤 변화가 나타날까요?',
    quiz: { question: '미토콘드리아의 주된 기능은?', choices: ['유전 정보 저장', 'ATP 생성', '단백질 포장', '노폐물 분해'], answer: 1, explanation: '미토콘드리아는 세포 호흡을 통해 ATP를 생성합니다.' } },
  golgi: { basic: '단백질을 받아 다듬고 포장해 필요한 곳으로 보내는 ‘물류 센터’입니다.', advanced: '시스면으로 들어온 소낭을 트랜스면에서 분비 소낭으로 내보냅니다.', related: '분비, 소낭, 당단백질', inquiry: '침샘 세포에서 골지체가 발달한 이유를 설명해 보세요.' },
  lysosome: { basic: '가수분해 효소로 낡은 소기관과 외부 물질을 분해하는 ‘재활용 센터’입니다.', advanced: '산성 환경(pH 약 5)에서 효소가 작동하며, 자가포식(autophagy)에 관여합니다.', related: '자가포식, 가수분해 효소', inquiry: '리소좀의 효소가 세포질로 새어 나오면 어떻게 될까요?' },
}
export const cellTextbook = T({
  id: 'example-cell', title: '동물세포 구조 탐구', major: '생명과학 · 간호학', course: '일반생물학',
  description: '세포 소기관을 클릭해 탐구하고, 분해하고, 다시 조립해 보는 교재입니다.',
  scenes: [
    scene({ id: 'cell-1', title: '세포 소기관 탐구와 조립', kind: 'assemble', narrative: '각 소기관을 눌러 설명을 확인한 뒤, 분해 모드와 조립 모드로 구조를 익혀 보세요.',
      layers: layersFrom(cellLayers, cellOrder, cellInfo),
      questions: [{ id: 'q1', prompt: '미토콘드리아의 기능이 저하되면 세포의 활동에는 어떤 변화가 나타날까요?', hint: 'ATP를 필요로 하는 세포 활동을 떠올려 보세요.', sampleAnswer: 'ATP 공급이 줄어 능동 수송, 근육 수축, 물질 합성 등 에너지가 필요한 활동이 감소합니다.' }],
      quiz: [{ question: '단백질을 다듬고 포장해 분비하는 소기관은?', choices: ['골지체', '핵', '리소좀', '미토콘드리아'], answer: 0, explanation: '골지체는 소포체에서 온 단백질을 변형·포장해 분비 소낭으로 보냅니다.' }] }),
  ],
})

/* 예제 2. 자동차 엔진 */
const engineInfo: Record<string, Partial<ObjectInfo>> = {
  block: { basic: '엔진의 몸체로, 피스톤이 움직이는 실린더가 들어 있습니다.', related: '보어, 스트로크' },
  crank: { basic: '피스톤의 왕복 운동을 회전 운동으로 바꾸는 축입니다.', advanced: '크랭크 핀의 위상 배치가 엔진의 점화 순서와 진동 특성을 결정합니다.', inquiry: '왕복 운동을 회전 운동으로 바꾸는 다른 기구는 무엇이 있을까요?' },
  rods: { basic: '피스톤과 크랭크축을 연결해 힘을 전달합니다.' },
  pistons: { basic: '연소 가스의 압력을 받아 실린더 안에서 위아래로 움직입니다.', advanced: '피스톤 링은 압축 기밀 유지와 오일 제어를 담당합니다.',
    quiz: { question: '4행정 엔진에서 피스톤이 연소 압력으로 내려가는 행정은?', choices: ['흡입', '압축', '팽창(폭발)', '배기'], answer: 2, explanation: '팽창 행정에서 연소 가스가 피스톤을 밀어 일을 합니다.' } },
  head: { basic: '실린더 위를 덮어 연소실을 만들고 밸브가 설치됩니다.' },
  plug: { basic: '압축된 혼합기에 불꽃을 튀겨 연소를 시작시킵니다.', inquiry: '디젤 엔진에는 점화 플러그가 없는 이유는 무엇일까요?' },
}
export const engineTextbook = T({
  id: 'example-engine', title: '자동차 엔진 구조', major: '기계공학', course: '열역학 · 내연기관',
  description: '엔진 부품을 분해·조립하며 4행정 사이클의 작동 원리를 학습합니다.',
  scenes: [scene({ id: 'engine-1', title: '엔진 부품 분해와 조립', kind: 'assemble', narrative: '부품을 분해해 보고, 원래 위치에 다시 조립해 보세요.',
    layers: layersFrom(engineLayers, engineOrder, engineInfo),
    questions: [{ id: 'q1', prompt: '압축비를 높이면 효율과 노킹에 어떤 영향이 있을지 예측해 보세요.', hint: '오토 사이클의 이론 효율 식을 떠올려 보세요.' }] })],
})

/* 예제 3. 건축물 */
const buildingInfo: Record<string, Partial<ObjectInfo>> = {
  ground: { basic: '건물의 하중을 지반에 전달하는 기초입니다.', inquiry: '연약 지반에서는 어떤 기초 형식을 선택해야 할까요?' },
  frame: { basic: '기둥과 보로 이루어진 구조체로 하중을 받칩니다.', advanced: '라멘 구조는 기둥과 보의 강접합으로 수평력에 저항합니다.',
    quiz: { question: '기둥과 보를 강접합해 하중을 지지하는 구조는?', choices: ['조적식', '라멘 구조', '막 구조', '현수 구조'], answer: 1, explanation: '라멘(Rahmen) 구조는 기둥·보의 강접합 골조입니다.' } },
  walls: { basic: '비·바람·열을 막는 외피입니다. 커튼월은 하중을 받지 않는 외벽입니다.' },
  door: { basic: '사람과 물자가 출입하는 개구부입니다.' },
  roof: { basic: '비와 눈, 햇빛으로부터 건물을 보호합니다.', inquiry: '지역 기후에 따라 지붕 경사는 어떻게 달라질까요?' },
}
export const buildingTextbook = T({
  id: 'example-building', title: '건축물의 구성', major: '건축학', course: '건축구조 개론',
  description: '건축물을 구조 요소별로 분리해 각각의 역할을 탐구합니다.',
  scenes: [scene({ id: 'building-1', title: '구조 요소별 탐구', kind: 'explore', layers: layersFrom(buildingLayers, buildingOrder, buildingInfo),
    questions: [{ id: 'q1', prompt: '커튼월 건물에서 외벽이 하중을 받지 않는다면, 하중은 어떤 경로로 기초까지 전달될까요?' }] })],
})

/* 예제 4. 재킷 */
const jacketInfo: Record<string, Partial<ObjectInfo>> = {
  body: { basic: '앞판과 뒤판으로 구성된 재킷의 몸판입니다.', inquiry: '다트의 위치를 바꾸면 실루엣은 어떻게 달라질까요?' },
  sleeveL: { basic: '두 장 소매(two-piece sleeve)는 팔의 굽힘을 고려한 테일러드 소매입니다.' },
  sleeveR: { basic: '소매산의 높이에 따라 활동성과 실루엣이 달라집니다.' },
  collar: { basic: '테일러드 칼라와 라펠은 재킷의 인상을 결정합니다.', quiz: { question: '라펠 끝이 위로 뾰족하게 올라간 형태는?', choices: ['노치드 라펠', '피크드 라펠', '숄 칼라', '스탠드 칼라'], answer: 1, explanation: '피크드 라펠은 끝이 위로 뾰족한 형태로 격식 있는 인상을 줍니다.' } },
  pocket: { basic: '플랩 포켓, 웰트 포켓 등 주머니 형태가 스타일을 바꿉니다.' },
  buttons: { basic: '싱글/더블 브레스티드 여밈 방식에 따라 단추 배치가 달라집니다.' },
}
const jNavy = jacketLayersFor('#2F4B7C', '#1B2D4F')
const jLinen = jacketLayersFor('#EFE6D2', '#B8A988', true)
export const jacketTextbook = T({
  id: 'example-jacket', title: '재킷의 구성 요소', major: '패션디자인', course: '의복구성학',
  description: '재킷을 구성 요소로 나누어 탐구하고 소재·색상 디자인을 비교합니다.',
  scenes: [
    scene({ id: 'jacket-1', title: '구성 요소 탐구', kind: 'assemble', layers: layersFrom(jNavy, jacketOrder, jacketInfo) }),
    scene({ id: 'jacket-2', title: '소재·색상 비교', kind: 'compare', narrative: '네이비 울(왼쪽)과 아이보리 리넨(오른쪽)의 인상 차이를 비교해 보세요.',
      base: { src: svgUrl(composite(jNavy, jacketOrder, '<rect width="800" height="600" fill="#F4F1EA"/>')), provenance: EX },
      compare: { src: svgUrl(composite(jLinen, jacketOrder, '<rect width="800" height="600" fill="#F4F1EA"/>')), provenance: EX, label: '아이보리 리넨' },
      questions: [{ id: 'q1', prompt: '두 소재 중 봄·여름 컬렉션에 더 적합한 것은 무엇이며, 그 근거는?' }] }),
  ],
})

/* 예제 5. 매장 공간 */
export const storeTextbook = T({
  id: 'example-store', title: '매장 공간과 소비자 행동', major: '경영학', course: '마케팅 · 소비자 행동론',
  description: '두 가지 매장 배치를 비교해 가설을 세우고 토론합니다.',
  scenes: [scene({ id: 'store-1', title: '매장 배치 A vs B', kind: 'compare',
    narrative: '시각적 비교일 뿐 실제 소비자 행동을 검증한 실험 결과가 아닙니다. 가설을 세우고 검증 방법을 설계해 보세요.',
    base: { src: svgUrl(storeScene('A')), provenance: EX }, compare: { src: svgUrl(storeScene('B')), provenance: EX, label: '배치 B' },
    questions: [
      { id: 'q1', prompt: '배치 B가 체류 시간을 늘릴 것이라는 가설을 세운다면, 어떤 데이터로 검증할 수 있을까요?', hint: 'POS 데이터, 동선 추적, A/B 테스트를 떠올려 보세요.' },
      { id: 'q2', prompt: '조명 밝기 외에 두 배치의 차이점 세 가지를 적고, 각각이 구매 행동에 미칠 영향을 예측해 보세요.' },
    ] })],
})

/* 예제 6. 환자와의 의사소통 */
export const nursingTextbook = T({
  id: 'example-nursing', title: '환자와의 의사소통', major: '간호학', course: '치료적 의사소통',
  description: '같은 인물이 등장하는 네 장면으로 치료적 의사소통 과정을 분석합니다.',
  scenes: nursingScenes.map((s, i) => scene({
    id: `nursing-${i + 1}`, title: s.title, kind: 'story', narrative: s.narrative,
    base: { src: svgUrl(s.svg), provenance: EX },
    questions: [[
      { id: 'q', prompt: '첫 만남에서 환자의 불안을 낮추기 위해 간호사가 사용할 수 있는 비언어적 의사소통은?' },
      { id: 'q', prompt: '이 장면에서 간호사가 사용한 치료적 의사소통 기법은 무엇인가요? (예: 경청, 침묵)' },
      { id: 'q', prompt: '의학 용어 대신 쉬운 말로 설명할 때 주의할 점은 무엇일까요?' },
      { id: 'q', prompt: '환자의 이해 정도를 확인하는 질문을 직접 만들어 보세요. (예: Teach-back)' },
    ][i]],
  })),
})

export const EXAMPLE_TEXTBOOKS: Textbook[] = [cellTextbook, engineTextbook, buildingTextbook, jacketTextbook, storeTextbook, nursingTextbook]
