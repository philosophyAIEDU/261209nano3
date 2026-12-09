// 설명용 예제 일러스트 — 이 프로젝트에서 직접 작성한 SVG 코드입니다. (AI 생성 이미지가 아님)
// 각 부품은 원본 캔버스(같은 viewBox)에 정렬된 ‘전체 캔버스 레이어’로 제작해
// 실제 Nano Banana 3 레이어 분리 결과(전체 캔버스 RGBA PNG)와 같은 방식으로 다룰 수 있게 했습니다.

const W = 800
const H = 600
const wrap = (body: string, w = W, h = H) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`

export const svgUrl = (svg: string) => `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`

/* ───────────── 동물세포 ───────────── */
const mito = (x: number, y: number, r: number, s = 1) => `
<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
  <rect x="-62" y="-28" width="124" height="56" rx="28" fill="#F4A261" stroke="#B85F22" stroke-width="5"/>
  <rect x="-52" y="-19" width="104" height="38" rx="19" fill="#F9C48F"/>
  <path d="M-44 0 q8 -18 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#B85F22" stroke-width="4" stroke-linecap="round"/>
</g>`

export const cellLayers = {
  body: wrap(`
  <ellipse cx="400" cy="300" rx="350" ry="250" fill="#FDEBDC" stroke="#D98E6B" stroke-width="12"/>
  <ellipse cx="400" cy="300" rx="336" ry="236" fill="none" stroke="#F1C2A8" stroke-width="4" stroke-dasharray="2 10"/>
  ${Array.from({ length: 46 }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180
    const rr = 60 + ((i * 53) % 250)
    const x = 400 + Math.cos(a) * rr * 1.25
    const y = 300 + Math.sin(a) * rr * 0.8
    return Math.pow((x - 400) / 330, 2) + Math.pow((y - 300) / 230, 2) < 1 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#E9B79C"/>` : ''
  }).join('')}`),
  er: wrap(`
  <g fill="none" stroke="#D9668B" stroke-width="10" stroke-linecap="round">
    <path d="M285 230 q-30 40 0 75 q30 35 0 75"/>
    <path d="M258 215 q-38 55 0 98 q38 42 0 92"/>
    <path d="M300 190 q40 -35 85 -25 q45 10 70 -5"/>
    <path d="M292 165 q48 -42 98 -30 q50 12 80 -8"/>
  </g>
  <g fill="#7A2B48">${[
    [262, 240], [252, 275], [262, 330], [255, 360], [242, 390], [310, 158], [345, 140], [380, 140], [420, 148], [455, 140],
  ].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g>`),
  nucleus: wrap(`
  <circle cx="400" cy="300" r="92" fill="#C4B5EC" stroke="#6E58B5" stroke-width="8"/>
  <circle cx="400" cy="300" r="80" fill="none" stroke="#9C88D6" stroke-width="3" stroke-dasharray="6 8"/>
  <circle cx="422" cy="285" r="28" fill="#6E58B5"/>
  <path d="M360 330 q15 -20 30 0 t30 0" fill="none" stroke="#8A75C9" stroke-width="4"/>`),
  mitochondria: wrap(`${mito(175, 245, -22)}${mito(610, 430, 24)}${mito(265, 455, 8, 0.85)}`),
  golgi: wrap(`
  <g fill="none" stroke="#3F8A81" stroke-linecap="round">
    <path d="M540 170 q60 -32 120 0" stroke-width="14"/>
    <path d="M532 198 q68 -34 136 0" stroke-width="14"/>
    <path d="M528 226 q72 -36 144 0" stroke-width="14"/>
    <path d="M534 254 q66 -32 132 0" stroke-width="14"/>
  </g>
  <g fill="#7CC2B9"><circle cx="690" cy="215" r="10"/><circle cx="702" cy="250" r="8"/><circle cx="520" cy="280" r="9"/></g>`),
  lysosome: wrap(`
  <g stroke="#5E8F3B" stroke-width="4"><circle cx="330" cy="140" r="0" fill="none"/>
  <circle cx="540" cy="380" r="20" fill="#A7D07F"/><circle cx="470" cy="470" r="16" fill="#A7D07F"/><circle cx="160" cy="350" r="15" fill="#A7D07F"/></g>
  <g fill="#5E8F3B"><circle cx="535" cy="375" r="3"/><circle cx="546" cy="386" r="3"/><circle cx="468" cy="466" r="3"/><circle cx="158" cy="347" r="3"/></g>`),
}

export const cellOrder: { key: keyof typeof cellLayers; name: string; en: string; dx: number; dy: number }[] = [
  { key: 'body', name: '세포막과 세포질', en: 'Cell membrane & Cytoplasm', dx: 0, dy: 0 },
  { key: 'er', name: '소포체', en: 'Endoplasmic reticulum', dx: -0.28, dy: 0.12 },
  { key: 'nucleus', name: '핵', en: 'Nucleus', dx: 0, dy: -0.34 },
  { key: 'mitochondria', name: '미토콘드리아', en: 'Mitochondria', dx: -0.3, dy: -0.22 },
  { key: 'golgi', name: '골지체', en: 'Golgi apparatus', dx: 0.3, dy: -0.22 },
  { key: 'lysosome', name: '리소좀', en: 'Lysosome', dx: 0.28, dy: 0.24 },
]

export function cellComposite(): string {
  const inner = cellOrder.map((o) => cellLayers[o.key].replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')).join('')
  return wrap(inner)
}

/** 미토콘드리아 단독 (투명 PNG 체험용) */
export const mitoAlone = wrap(`${mito(200, 200, -18, 2.3)}`, 400, 400)

/* ───────────── 자동차 엔진 ───────────── */
export const engineLayers = {
  block: wrap(`
  <rect x="210" y="240" width="380" height="230" rx="16" fill="#8E9AAB" stroke="#4A5566" stroke-width="8"/>
  <rect x="270" y="250" width="110" height="170" fill="#C9D1DC" stroke="#4A5566" stroke-width="6"/>
  <rect x="420" y="250" width="110" height="170" fill="#C9D1DC" stroke="#4A5566" stroke-width="6"/>
  <g fill="#6B7788">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${222 + i * 62}" y="440" width="40" height="18" rx="4"/>`).join('')}</g>`),
  head: wrap(`
  <rect x="200" y="170" width="400" height="70" rx="12" fill="#6C7A8F" stroke="#39434F" stroke-width="8"/>
  <g fill="#39434F">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${240 + i * 80}" cy="205" r="9"/>`).join('')}</g>`),
  pistons: wrap(`
  <g stroke="#7A4E12" stroke-width="6">
   <rect x="282" y="290" width="86" height="70" rx="6" fill="#E5B45C"/><rect x="432" y="330" width="86" height="70" rx="6" fill="#E5B45C"/>
  </g>
  <g stroke="#7A4E12" stroke-width="3">${[300, 312, 324].map((y) => `<line x1="284" y1="${y}" x2="366" y2="${y}"/>`).join('')}${[340, 352, 364].map((y) => `<line x1="434" y1="${y}" x2="516" y2="${y}"/>`).join('')}</g>`),
  rods: wrap(`
  <g fill="#B5BFCB" stroke="#4A5566" stroke-width="5">
   <path d="M315 355 L345 355 L360 505 L330 505 Z"/><path d="M465 395 L495 395 L470 505 L440 505 Z"/>
  </g>`),
  crank: wrap(`
  <rect x="180" y="495" width="440" height="26" rx="13" fill="#5B6676" stroke="#2C333D" stroke-width="6"/>
  <g fill="#7D8898" stroke="#2C333D" stroke-width="5"><circle cx="345" cy="508" r="30"/><circle cx="455" cy="508" r="30"/></g>`),
  plug: wrap(`
  <g stroke="#2C333D" stroke-width="5">
   <rect x="313" y="100" width="24" height="72" rx="4" fill="#F2F2F2"/><rect x="463" y="100" width="24" height="72" rx="4" fill="#F2F2F2"/>
   <rect x="309" y="80" width="32" height="26" rx="4" fill="#C0392B"/><rect x="459" y="80" width="32" height="26" rx="4" fill="#C0392B"/>
  </g>`),
}

export const engineOrder: { key: keyof typeof engineLayers; name: string; en: string; dx: number; dy: number }[] = [
  { key: 'block', name: '실린더 블록', en: 'Cylinder block', dx: 0, dy: 0 },
  { key: 'crank', name: '크랭크축', en: 'Crankshaft', dx: 0, dy: 0.22 },
  { key: 'rods', name: '커넥팅 로드', en: 'Connecting rod', dx: 0.28, dy: 0.12 },
  { key: 'pistons', name: '피스톤', en: 'Piston', dx: -0.3, dy: 0.02 },
  { key: 'head', name: '실린더 헤드', en: 'Cylinder head', dx: 0, dy: -0.18 },
  { key: 'plug', name: '점화 플러그', en: 'Spark plug', dx: 0.26, dy: -0.26 },
]

/* ───────────── 건축물 ───────────── */
export const buildingLayers = {
  ground: wrap(`<rect x="0" y="520" width="800" height="80" fill="#D8CFB8"/><rect x="150" y="500" width="500" height="30" fill="#8D8677" stroke="#5B554A" stroke-width="5"/>`),
  frame: wrap(`
  <g fill="#9AA5B1" stroke="#525C68" stroke-width="5">${[170, 330, 470, 610].map((x) => `<rect x="${x}" y="200" width="20" height="300"/>`).join('')}
  ${[200, 300, 400].map((y) => `<rect x="170" y="${y}" width="460" height="14"/>`).join('')}</g>`),
  walls: wrap(`
  <g fill="#BFD9E8" stroke="#5E8BA6" stroke-width="3" opacity="0.95">${[0, 1, 2].map((r) =>
    [0, 1, 2, 3, 4, 5].map((c) => `<rect x="${196 + c * 72}" y="${218 + r * 100}" width="58" height="76" rx="3"/>`).join('')).join('')}</g>`),
  roof: wrap(`<path d="M140 205 L400 90 L660 205 Z" fill="#B5654A" stroke="#6E3626" stroke-width="7"/><rect x="520" y="110" width="40" height="70" fill="#8E4B36"/>`),
  door: wrap(`<rect x="370" y="420" width="60" height="80" rx="4" fill="#7A5634" stroke="#4A321C" stroke-width="5"/><circle cx="418" cy="462" r="4" fill="#DDB76B"/>`),
}
export const buildingOrder: { key: keyof typeof buildingLayers; name: string; en: string; dx: number; dy: number }[] = [
  { key: 'ground', name: '기초', en: 'Foundation', dx: 0, dy: 0.15 },
  { key: 'frame', name: '골조 (기둥·보)', en: 'Structural frame', dx: 0, dy: 0 },
  { key: 'walls', name: '외피 (커튼월·창호)', en: 'Envelope / Curtain wall', dx: 0.3, dy: 0 },
  { key: 'door', name: '출입구', en: 'Entrance', dx: -0.25, dy: 0.12 },
  { key: 'roof', name: '지붕', en: 'Roof', dx: 0, dy: -0.25 },
]

/* ───────────── 재킷 ───────────── */
export function jacketLayersFor(color: string, shade: string, texture = false) {
  const tex = texture
    ? `<pattern id="linen" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 4h8M4 0v8" stroke="${shade}" stroke-width="0.8" opacity="0.5"/></pattern>`
    : ''
  const fill = texture ? 'url(#linen)' : color
  const base = (body: string) => wrap(`<defs>${tex}</defs>${body}`)
  return {
    body: base(`<path d="M300 150 L500 150 L540 520 L260 520 Z" fill="${color}" stroke="${shade}" stroke-width="6"/>${texture ? `<path d="M300 150 L500 150 L540 520 L260 520 Z" fill="${fill}"/>` : ''}<line x1="400" y1="250" x2="400" y2="520" stroke="${shade}" stroke-width="4"/>`),
    sleeveL: base(`<path d="M300 155 L210 220 L170 480 L230 492 L268 260 Z" fill="${color}" stroke="${shade}" stroke-width="6"/>`),
    sleeveR: base(`<path d="M500 155 L590 220 L630 480 L570 492 L532 260 Z" fill="${color}" stroke="${shade}" stroke-width="6"/>`),
    collar: base(`<path d="M330 140 L400 250 L470 140 L440 128 L400 190 L360 128 Z" fill="${shade}" stroke="#1d2433" stroke-width="5"/>`),
    pocket: base(`<rect x="300" y="390" width="70" height="16" fill="${shade}"/><rect x="430" y="390" width="70" height="16" fill="${shade}"/><rect x="430" y="270" width="48" height="10" fill="${shade}"/>`),
    buttons: base(`<g fill="#DDB76B" stroke="#8A6B2E" stroke-width="3"><circle cx="400" cy="300" r="9"/><circle cx="400" cy="360" r="9"/><circle cx="400" cy="420" r="9"/></g>`),
  }
}
export const jacketOrder: { key: keyof ReturnType<typeof jacketLayersFor>; name: string; en: string; dx: number; dy: number }[] = [
  { key: 'body', name: '몸판', en: 'Body panel', dx: 0, dy: 0 },
  { key: 'sleeveL', name: '왼쪽 소매', en: 'Left sleeve', dx: -0.22, dy: 0 },
  { key: 'sleeveR', name: '오른쪽 소매', en: 'Right sleeve', dx: 0.22, dy: 0 },
  { key: 'collar', name: '칼라·라펠', en: 'Collar & Lapel', dx: 0, dy: -0.25 },
  { key: 'pocket', name: '주머니', en: 'Pocket', dx: 0.1, dy: 0.22 },
  { key: 'buttons', name: '단추', en: 'Buttons', dx: -0.1, dy: 0.24 },
]
export function composite(layers: Record<string, string>, order: { key: string }[], bg = '') {
  return wrap(bg + order.map((o) => layers[o.key].replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')).join(''))
}

/** 모델이 입은 재킷 장면 (마스크 편집 체험용 전/후) */
export function jacketScene(variant: 'before' | 'after') {
  const L = variant === 'before' ? jacketLayersFor('#2F4B7C', '#1B2D4F') : jacketLayersFor('#EFE6D2', '#B8A988', true)
  return composite(
    L,
    jacketOrder,
    `<rect width="800" height="600" fill="#EDE9F7"/><rect x="0" y="470" width="800" height="130" fill="#D9D2EA"/>
     <circle cx="400" cy="95" r="52" fill="#E8B89A"/><path d="M348 85 q52 -70 104 0 q-10 -30 -52 -34 q-42 4 -52 34" fill="#3B2A22"/>
     <rect x="385" y="138" width="30" height="24" fill="#E8B89A"/><rect x="290" y="515" width="90" height="85" fill="#4A4A55"/><rect x="420" y="515" width="90" height="85" fill="#4A4A55"/>
     <g fill="#B9AFD6"><rect x="40" y="120" width="120" height="260" rx="8"/><rect x="640" y="140" width="120" height="240" rx="8"/></g>`,
  )
}

/* ───────────── 매장 공간 (비교) ───────────── */
export function storeScene(variant: 'A' | 'B') {
  const bright = variant === 'B'
  const shelves = bright
    ? [130, 560].map((x) => `<g><rect x="${x}" y="250" width="110" height="220" fill="#F3E9D6" stroke="#B59A6A" stroke-width="4"/>${[290, 350, 410].map((y) => `<rect x="${x + 12}" y="${y}" width="86" height="34" fill="#DDB76B"/>`).join('')}</g>`).join('') +
      `<rect x="330" y="300" width="140" height="70" rx="8" fill="#4C9C93"/><rect x="345" y="270" width="110" height="36" fill="#F9D27A"/>`
    : [80, 220, 360, 500, 640].map((x) => `<g><rect x="${x}" y="200" width="100" height="280" fill="#6E5B49" stroke="#3E3226" stroke-width="4"/>${[220, 270, 320, 370, 420].map((y) => `<rect x="${x + 8}" y="${y}" width="84" height="34" fill="#A0896F"/>`).join('')}</g>`).join('')
  const lights = bright
    ? [200, 400, 600].map((x) => `<g><rect x="${x - 40}" y="40" width="80" height="12" fill="#FFF6D8"/><path d="M${x - 40} 52 L${x - 120} 470 L${x + 120} 470 L${x + 40} 52 Z" fill="#FFF3C4" opacity="0.35"/></g>`).join('')
    : `<rect x="380" y="40" width="40" height="10" fill="#C9B98F"/>`
  return wrap(`<rect width="800" height="600" fill="${bright ? '#FBF6EA' : '#8C7F72'}"/><rect y="470" width="800" height="130" fill="${bright ? '#E9DDC5' : '#5E544A'}"/>${lights}${shelves}
   <text x="24" y="40" font-size="22" font-family="sans-serif" fill="${bright ? '#172B4D' : '#F3E9D6'}" font-weight="700">${bright ? '배치 B: 밝은 조명 · 넓은 동선 · 중앙 진열' : '배치 A: 어두운 조명 · 좁은 동선 · 벽면 진열'}</text>`)
}

/* ───────────── 간호 의사소통 스토리보드 ───────────── */
function nurse(x: number, y: number, arm: 'wave' | 'down' | 'explain' | 'check', mouth: 'smile' | 'neutral' | 'talk') {
  const arms = {
    wave: `<path d="M${x + 26} ${y + 70} L${x + 70} ${y + 10}" stroke="#4C9C93" stroke-width="16" stroke-linecap="round"/><circle cx="${x + 72}" cy="${y + 6}" r="11" fill="#E8B89A"/>`,
    down: `<path d="M${x + 26} ${y + 70} L${x + 40} ${y + 150}" stroke="#4C9C93" stroke-width="16" stroke-linecap="round"/>`,
    explain: `<path d="M${x + 26} ${y + 70} L${x + 85} ${y + 95}" stroke="#4C9C93" stroke-width="16" stroke-linecap="round"/><rect x="${x + 80}" y="${y + 70}" width="44" height="56" rx="4" fill="#fff" stroke="#172B4D" stroke-width="3"/><line x1="${x + 88}" y1="${y + 86}" x2="${x + 116}" y2="${y + 86}" stroke="#172B4D" stroke-width="3"/><line x1="${x + 88}" y1="${y + 100}" x2="${x + 116}" y2="${y + 100}" stroke="#172B4D" stroke-width="3"/>`,
    check: `<path d="M${x + 26} ${y + 70} L${x + 80} ${y + 120}" stroke="#4C9C93" stroke-width="16" stroke-linecap="round"/><circle cx="${x + 84}" cy="${y + 124}" r="11" fill="#E8B89A"/>`,
  }[arm]
  const m = { smile: `<path d="M${x - 10} ${y - 18} q10 10 20 0" stroke="#5A2E1E" stroke-width="3" fill="none"/>`, neutral: `<line x1="${x - 8}" y1="${y - 14}" x2="${x + 8}" y2="${y - 14}" stroke="#5A2E1E" stroke-width="3"/>`, talk: `<ellipse cx="${x}" cy="${y - 14}" rx="7" ry="5" fill="#5A2E1E"/>` }[mouth]
  return `<g>
   <rect x="${x - 30}" y="${y + 40}" width="60" height="140" rx="20" fill="#4C9C93"/>
   <path d="M${x - 26} ${y + 70} L${x - 40} ${y + 150}" stroke="#4C9C93" stroke-width="16" stroke-linecap="round"/>${arms}
   <circle cx="${x}" cy="${y - 20}" r="40" fill="#E8B89A"/>
   <path d="M${x - 42} ${y - 22} q42 -62 84 0 q-6 -40 -42 -44 q-36 4 -42 44" fill="#2C2320"/><circle cx="${x + 30}" cy="${y - 58}" r="16" fill="#2C2320"/>
   <circle cx="${x - 14}" cy="${y - 28}" r="4" fill="#2C2320"/><circle cx="${x + 14}" cy="${y - 28}" r="4" fill="#2C2320"/>${m}
   <rect x="${x - 12}" y="${y + 60}" width="24" height="10" rx="2" fill="#fff"/>
   <rect x="${x - 26}" y="${y + 178}" width="20" height="40" fill="#2E5E58"/><rect x="${x + 6}" y="${y + 178}" width="20" height="40" fill="#2E5E58"/>
  </g>`
}
function patient(x: number, y: number, mood: 'calm' | 'worried' | 'listening' | 'relieved') {
  const mouth = {
    calm: `<line x1="${x - 8}" y1="${y + 14}" x2="${x + 8}" y2="${y + 14}" stroke="#5A2E1E" stroke-width="3"/>`,
    worried: `<path d="M${x - 10} ${y + 18} q10 -8 20 0" stroke="#5A2E1E" stroke-width="3" fill="none"/>`,
    listening: `<ellipse cx="${x}" cy="${y + 15}" rx="5" ry="4" fill="#5A2E1E"/>`,
    relieved: `<path d="M${x - 10} ${y + 12} q10 10 20 0" stroke="#5A2E1E" stroke-width="3" fill="none"/>`,
  }[mood]
  const brow = mood === 'worried' ? `<path d="M${x - 20} ${y - 10} l12 4 M${x + 20} ${y - 10} l-12 4" stroke="#6B4A3A" stroke-width="3"/>` : ''
  return `<g>
   <rect x="${x - 90}" y="${y + 60}" width="300" height="70" rx="10" fill="#E3E8F2" stroke="#9AA6BC" stroke-width="4"/>
   <rect x="${x - 100}" y="${y + 120}" width="320" height="16" fill="#9AA6BC"/>
   <rect x="${x - 40}" y="${y + 30}" width="80" height="60" rx="18" fill="#fff" stroke="#9AA6BC" stroke-width="3"/>
   ${[0, 1, 2, 3].map((i) => `<line x1="${x - 36 + i * 22}" y1="${y + 34}" x2="${x - 36 + i * 22}" y2="${y + 88}" stroke="#7DA3D9" stroke-width="5"/>`).join('')}
   <circle cx="${x}" cy="${y}" r="36" fill="#D9A07F"/><path d="M${x - 36} ${y - 6} q36 -48 72 0 q-10 -26 -36 -28 q-26 2 -36 28" fill="#8D8D8D"/>
   <circle cx="${x - 12}" cy="${y - 2}" r="4" fill="#2C2320"/><circle cx="${x + 12}" cy="${y - 2}" r="4" fill="#2C2320"/>${brow}${mouth}
  </g>`
}
const bubble = (x: number, y: number, text: string) =>
  `<g><rect x="${x}" y="${y}" width="${Math.max(140, text.length * 17 + 24)}" height="44" rx="14" fill="#fff" stroke="#172B4D" stroke-width="3"/><text x="${x + 14}" y="${y + 29}" font-size="18" font-family="sans-serif" fill="#172B4D">${text}</text></g>`
const room = `<rect width="800" height="600" fill="#F4F1EA"/><rect y="450" width="800" height="150" fill="#E2DCCF"/><rect x="560" y="60" width="180" height="130" fill="#CFE6EE" stroke="#9AB7C3" stroke-width="6"/><line x1="650" y1="60" x2="650" y2="190" stroke="#9AB7C3" stroke-width="5"/>`

export const nursingScenes = [
  { title: '장면 1. 처음 인사하기', narrative: '간호사가 환자와 눈을 맞추며 자신을 소개합니다.', svg: wrap(`${room}${patient(500, 300, 'calm')}${nurse(220, 230, 'wave', 'smile')}${bubble(70, 90, '안녕하세요, 담당 간호사입니다.')}`) },
  { title: '장면 2. 환자의 고민 듣기', narrative: '환자가 수술에 대한 걱정을 이야기합니다. 간호사는 끼어들지 않고 경청합니다.', svg: wrap(`${room}${patient(500, 300, 'worried')}${nurse(220, 230, 'down', 'neutral')}${bubble(380, 200, '수술이 너무 걱정돼요…')}`) },
  { title: '장면 3. 쉬운 말로 설명하기', narrative: '간호사가 그림 자료를 보여주며 쉬운 말로 절차를 설명합니다.', svg: wrap(`${room}${patient(500, 300, 'listening')}${nurse(220, 230, 'explain', 'talk')}${bubble(60, 90, '이 순서로 진행돼요.')}`) },
  { title: '장면 4. 반응 확인하기', narrative: '간호사가 환자의 이해 정도와 감정을 다시 확인합니다.', svg: wrap(`${room}${patient(500, 300, 'relieved')}${nurse(220, 230, 'check', 'smile')}${bubble(60, 90, '궁금한 점이 더 있으세요?')}`) },
]

/* ───────────── 편집 가능한 인포그래픽 (SVG 챕터) ───────────── */
export const infographicSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600">
  <rect id="배경" width="900" height="600" fill="#FAF8F3"/>
  <text id="제목" x="450" y="70" text-anchor="middle" font-size="40" font-weight="700" fill="#172B4D" font-family="sans-serif">세포 호흡의 세 단계</text>
  <text id="부제" x="450" y="110" text-anchor="middle" font-size="20" fill="#4C9C93" font-family="sans-serif">포도당에서 ATP가 만들어지기까지</text>
  <g id="단계1-그림"><rect x="70" y="160" width="220" height="200" rx="20" fill="#F6EBD3"/><circle cx="180" cy="250" r="56" fill="#DDB76B"/><text x="180" y="258" text-anchor="middle" font-size="22" fill="#172B4D" font-family="sans-serif">C₆H₁₂O₆</text></g>
  <g id="단계2-그림"><rect x="340" y="160" width="220" height="200" rx="20" fill="#E7F3F1"/>
    <g transform="translate(450 255) rotate(-15) scale(1.2)"><rect x="-62" y="-28" width="124" height="56" rx="28" fill="#F4A261" stroke="#B85F22" stroke-width="5"/><path d="M-44 0 q8 -18 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#B85F22" stroke-width="4"/></g></g>
  <g id="단계3-그림"><rect x="610" y="160" width="220" height="200" rx="20" fill="#EDE9F7"/><text x="720" y="268" text-anchor="middle" font-size="44" font-weight="700" fill="#6E58B5" font-family="sans-serif">ATP</text></g>
  <text id="단계1-설명" x="180" y="400" text-anchor="middle" font-size="22" font-weight="700" fill="#172B4D" font-family="sans-serif">① 해당 과정</text>
  <text id="단계2-설명" x="450" y="400" text-anchor="middle" font-size="22" font-weight="700" fill="#172B4D" font-family="sans-serif">② 시트르산 회로</text>
  <text id="단계3-설명" x="720" y="400" text-anchor="middle" font-size="22" font-weight="700" fill="#172B4D" font-family="sans-serif">③ 전자 전달계</text>
  <text id="본문" x="450" y="480" text-anchor="middle" font-size="18" fill="#26354A" font-family="sans-serif">각 단계의 장소와 산물을 학생들이 직접 채워 보도록 글자를 바꿔 보세요.</text>
  <text id="출처" x="450" y="560" text-anchor="middle" font-size="13" fill="#26354A" opacity="0.6" font-family="sans-serif">설명용 예제 · 필로소피 AI 교육 제작 (AI 생성 아님)</text>
</svg>`

/* ───────────── 해상도 체험용 미세 구조 ───────────── */
export const microStructureSvg = wrap(`
 <rect width="800" height="600" fill="#FDF7EE"/>
 ${mito(400, 300, -10, 4.2)}
 <g fill="#7A2B48">${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 97) % 760 + 20}" cy="${(i * 53) % 560 + 20}" r="1.6"/>`).join('')}</g>
 <text x="400" y="560" text-anchor="middle" font-size="9" fill="#26354A" font-family="sans-serif">크리스타(cristae): 내막이 주름져 표면적을 넓힌 구조 — 작은 글씨는 저해상도에서 읽기 어렵습니다.</text>`)
