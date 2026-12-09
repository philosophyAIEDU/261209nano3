import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Notice } from '../components/common/ui'
import { PRICING_URL } from '../components/common/AiAction'
import { CHAPTERS } from '../data/chapters'
import { GLOSSARY } from '../data/glossary'
import { ERROR_TEXT } from '../lib/gemini/errors'

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  { id: 'what', title: 'Living Textbook이 무엇인가요?', body: <><p>교수님들이 Google의 이미지 AI ‘Nano Banana 3’를 쉽고 재미있게 배우고, 전공 지식을 학생들이 직접 탐구·분해·조립·비교할 수 있는 인터랙티브 교재로 만드는 체험형 교육 플랫폼입니다.</p><p className="mt-2">사이트를 사용하는 과정 자체가 하나의 AI 교재가 되도록 설계했습니다. 버튼마다 그 기능이 무엇이고 왜 쓰는지를 함께 설명합니다.</p></> },
  { id: 'nb3', title: '나노 바나나 3는 무엇인가요?', body: <><p>Google의 이미지 생성·편집 모델입니다. Gemini API의 모델 ID는 <code>gemini-nano-banana-3</code>이며, 공식 문서에 따르면 투명 배경(알파 채널), 레이어 분리, 객체 분할, 마스크 편집, 레이어형 SVG, 업스케일, 1K~8K 해상도를 지원합니다.</p><p className="mt-2">역할 구분: Nano Banana 3는 <b>이미지</b>를 만들고, 이 웹사이트는 클릭·드래그·분해 애니메이션·조립·퀴즈·저장·공유를 담당합니다. 이미지 모델이 교육용 앱 전체를 자동으로 만들지는 않습니다.</p></> },
  { id: 'six', title: '여섯 가지 핵심 기능', body: <ol className="list-decimal space-y-1 pl-5">{CHAPTERS.map((c) => <li key={c.id}><Link className="font-semibold text-teal-700 underline" to={c.path}>{c.techTitle}</Link> — {c.easyTitle}</li>)}</ol> },
  { id: 'nokey', title: 'API Key 없이 체험하는 방법', body: <ul className="list-disc space-y-1 pl-5"><li>각 챕터의 ‘D. API Key 없이 먼저 체험하기’에서 준비된 예제로 원리를 체험합니다.</li><li><Link className="underline" to="/examples">예제 교재</Link> 6종을 학생 모드로 체험하고, 복사해서 수정할 수 있습니다.</li><li>이미지 업로드, 핫스팟(클릭 영역) 지정, 기존 레이어 편집, 교재 제작·저장·내보내기, 학생 학습 모드는 모두 API Key 없이 동작합니다.</li><li>예제 이미지는 직접 제작한 설명용 그림이며, 실제 AI 결과와 항상 구분해 표시합니다.</li></ul> },
  { id: 'key', title: 'Gemini API Key 발급', body: <><ol className="list-decimal space-y-1 pl-5"><li>Google AI Studio(<a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a>)에 접속합니다.</li><li>Google 계정으로 로그인합니다.</li><li>API Key 발급 메뉴로 이동합니다.</li><li>API 프로젝트를 선택하거나 생성합니다.</li><li>API Key를 발급받습니다.</li><li>필요한 경우 결제 및 API 사용 권한을 설정합니다.</li><li>발급받은 API Key를 Living Textbook에 입력합니다.</li><li>‘연결 확인’을 누릅니다.</li></ol><Notice tone="warn">API Key를 발급받았다고 모든 모델을 무료로 이용할 수 있는 것은 아닙니다. 이미지 생성 비용은 키를 발급한 본인의 프로젝트에 청구됩니다.</Notice></> },
  { id: 'connect', title: 'API 연결 방법과 보안', body: <ul className="list-disc space-y-1 pl-5"><li>오른쪽 위 ‘Gemini API 설정’ → 키 입력 → ‘연결 확인’. 연결 확인은 모델 목록만 조회하므로 이미지 비용이 들지 않습니다.</li><li>키는 현재 페이지의 메모리에만 있습니다. 새로고침하면 다시 입력해야 합니다. 브라우저 저장소·쿠키·URL·보관함·내보내기 파일에 저장하지 않습니다.</li><li>기본적으로 브라우저가 Google API로 직접 요청하므로 키가 이 사이트의 서버를 거치지 않습니다. ‘Netlify Functions 경유’를 선택한 경우에만 서버가 키를 일시적으로 받아 Google로 전달하며, 저장·기록하지 않습니다.</li><li>회사·학교 공용 컴퓨터에서는 사용 후 ‘연결 해제’를 눌러 주세요. Google AI Studio에서 키에 사용 제한을 걸어 두면 더 안전합니다.</li></ul> },
  { id: 'status', title: '모델 및 기능 지원 상태 확인', body: <ul className="list-disc space-y-1 pl-5"><li><b>연결되지 않음</b>: 키가 없거나 연결 확인 전</li><li><b>모델 접근 가능</b>: 모델 목록에 gemini-nano-banana-3가 있음 (세부 기능까지 보장하지 않음)</li><li><b>기능 지원 확인 완료</b>: 이번 세션에서 해당 기능을 실제로 호출해 성공함</li><li><b>기능 지원 미확인</b>: 모델 목록에서 확인되지 않았거나 아직 호출하지 않음</li><li><b>현재 API에서 미지원</b>: 호출 결과 미지원 응답을 받음 → 실행 버튼 비활성화</li><li><b>결제 또는 권한 설정 필요</b>: 결제·권한 오류 응답을 받음</li></ul> },
  { id: 'features', title: 'AI 기능 사용하기', body: <ul className="list-disc space-y-1 pl-5"><li><Link className="underline" to="/studio">이미지 생성</Link>: 전공·과목·학습 목표를 입력하면 프롬프트를 만들어 드립니다. 직접 고칠 수 있습니다.</li><li><Link className="underline" to="/learn/layers">레이어 분리</Link>: 원본을 올리고 분리할 객체 이름을 적으면 배경 + 투명 전경 레이어를 받습니다.</li><li><Link className="underline" to="/learn/transparent">투명 이미지</Link>: 결과의 알파 채널을 픽셀 단위로 검사해 ‘진짜 투명’인지 보여 줍니다.</li><li><Link className="underline" to="/learn/mask">정밀 편집</Link>: 수정할 부분을 칠하면 흑백 마스크로 변환해 보내고, 마스크 밖 변경 비율을 측정합니다.</li><li><Link className="underline" to="/learn/svg">SVG 생성 및 편집</Link>: 받은 SVG를 안전하게 정리한 뒤 글자·레이어를 AI 호출 없이 고칩니다.</li><li><Link className="underline" to="/learn/consistency">스토리보드 생성</Link>: 기준 이미지를 참조로 보내 장면을 하나씩 만듭니다.</li><li><Link className="underline" to="/learn/resolution">고해상도 이미지 생성</Link>: 1K~8K 생성 또는 업스케일 후 실제 픽셀 크기를 비교합니다.</li></ul> },
  { id: 'builder', title: '인터랙티브 교재 만들기', body: <ol className="list-decimal space-y-1 pl-5"><li><Link className="underline" to="/builder">교재 제작소</Link>에서 교재 유형(A~F)을 고릅니다.</li><li>왼쪽에서 기본 이미지·레이어를 추가합니다. 실제 레이어가 없는 일반 이미지는 사각형·원형·다각형 핫스팟을 그려 클릭형 교재로 만듭니다.</li><li>가운데 캔버스에서 레이어를 끌어 위치를 정하고 분해 미리보기로 확인합니다.</li><li>오른쪽에서 객체 이름·영어 명칭·기본/심화 설명·관련 개념·참고 링크·탐구 질문·퀴즈·정답 해설을 입력합니다.</li><li>상단의 ‘학생 모드 미리보기’로 학생 화면을 확인합니다. 변경 내용은 자동 저장됩니다(실행 취소/다시 실행 지원).</li></ol> },
  { id: 'save', title: '교재 저장', body: <p>교재와 이미지는 이 브라우저의 IndexedDB에 자동 저장됩니다. 브라우저 데이터를 지우면 사라질 수 있으니 <Link className="underline" to="/library">내 보관함</Link>에서 ‘내보내기(ZIP)’로 백업하세요. ZIP은 ‘프로젝트 가져오기’로 다시 열 수 있습니다.</p> },
  { id: 'share', title: '학생들과 공유하기 (Netlify 배포)', body: <><ul className="list-disc space-y-1 pl-5"><li><b>학생용 HTML</b>: 파일 하나에 이미지·설명·퀴즈·스크립트가 모두 들어 있습니다. LMS에 올리거나 이메일로 보내면 학생이 더블클릭해 오프라인으로 엽니다. API Key 입력 기능과 AI 호출이 없습니다.</li><li><b>정적 웹사이트로 공유</b>: 프로젝트 ZIP을 풀고 <code>student</code> 폴더를 <a className="underline" href="https://app.netlify.com/drop" target="_blank" rel="noreferrer">app.netlify.com/drop</a>에 끌어다 놓으면 학생용 주소가 만들어집니다. GitHub 저장소에 올린 뒤 Netlify에 연결하는 방법도 있습니다.</li><li>초기 버전에는 온라인 데이터베이스가 없으므로, 이 사이트가 자동으로 공개 공유 링크를 만들어 주지는 않습니다.</li><li>학생의 답변은 학생 브라우저에만 저장되고 자동 채점되지 않습니다.</li></ul></> },
  { id: 'errors', title: '자주 발생하는 오류 해결', body: <dl className="space-y-2">{Object.values(ERROR_TEXT).map((e) => <div key={e.title}><dt className="font-semibold text-navy">{e.title}</dt><dd className="text-ink/80">{e.help}</dd></div>)}</dl> },
  { id: 'cost', title: 'API 비용', body: <ul className="list-disc space-y-1 pl-5"><li>유료 요청 전에는 항상 작업·모델·해상도·예상 이미지 수·비용 가능성을 보여 드리고 확인을 받습니다. 자동 재시도·중복 요청은 하지 않습니다.</li><li>레이어 분리는 여러 장이 반환되어 레이어마다 이미지 비용이 생길 수 있고, SVG에 새로 생성되어 삽입되는 이미지에도 비용이 생길 수 있습니다.</li><li>정확한 금액은 확정해 표시하지 않습니다. <a className="underline" href={PRICING_URL} target="_blank" rel="noreferrer">공식 가격 안내</a>와 Google Cloud 결제 콘솔에서 확인하세요.</li></ul> },
  { id: 'ethics', title: '개인정보·저작권·교육 윤리', body: <ul className="list-disc space-y-1 pl-5"><li>학생 개인정보, 환자 정보가 담긴 사진은 업로드하지 마세요.</li><li>비공개 연구자료는 외부 AI 서비스로 보내기 전에 소속 기관의 규정을 확인하세요.</li><li>저작권이 있는 교재·도판을 무단으로 사용하지 마세요.</li><li>AI 생성 자료에는 출처(모델·작업·프롬프트)가 자동 기록됩니다. 수업 자료에도 출처를 밝혀 주세요. 생성 이미지에는 SynthID 워터마크가 포함됩니다.</li><li>AI가 생성한 이미지의 과학적 정확성은 보장되지 않습니다. 사실관계를 반드시 확인하세요.</li><li>AI에 사고를 맡기지 않고 AI로 사고를 확장합니다. AI는 교육적 판단을 대신하는 도구가 아니라 교수님의 전문성을 확장하는 도구입니다.</li></ul> },
]

export default function Guide() {
  const loc = useLocation()
  const [q, setQ] = useState('')
  useEffect(() => { if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView() }, [loc.hash])
  const terms = GLOSSARY.filter((t) => `${t.en} ${t.ko} ${t.easy}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[220px_1fr]">
      <nav aria-label="이용 가이드 목차" className="hidden lg:block"><ul className="sticky top-24 space-y-1 text-sm">{SECTIONS.map((s) => <li key={s.id}><a className="text-navy/70 hover:text-navy" href={`#${s.id}`}>{s.title}</a></li>)}<li><a className="font-semibold text-navy" href="#glossary">AI 용어 사전</a></li></ul></nav>
      <div>
        <h1 className="text-3xl font-extrabold">이용 가이드</h1>
        <p className="mt-2 text-ink/80">처음 사용하시는 교수님을 위한 안내입니다.</p>
        <div className="mt-8 space-y-8">
          {SECTIONS.map((s) => <section key={s.id} id={s.id} className="scroll-mt-24"><h2 className="mb-2 text-xl font-bold">{s.title}</h2><div className="space-y-2 leading-relaxed">{s.body}</div></section>)}
          <section id="glossary" className="scroll-mt-24">
            <h2 className="mb-2 text-xl font-bold">교수님을 위한 AI 용어 사전</h2>
            <input className="input mb-4 max-w-sm" placeholder="용어 검색 (예: 알파, Mask)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="용어 검색" />
            <dl className="grid gap-3 md:grid-cols-2">
              {terms.map((t) => <div key={t.id} className="card p-4"><dt className="font-bold text-navy">{t.en} <span className="text-sm font-normal text-ink/60">· {t.ko}</span></dt><dd className="mt-1 font-semibold">{t.easy}</dd>{t.more && <dd className="mt-1 text-sm text-ink/75">{t.more}</dd>}</div>)}
            </dl>
          </section>
        </div>
      </div>
    </div>
  )
}
