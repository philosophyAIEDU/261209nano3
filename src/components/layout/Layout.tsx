import { KeyRound, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useApi } from '../../state/ApiContext'
import { useUi } from '../../state/UiContext'
import { ApiSettingsModal } from './ApiSettings'

const NAV = [
  { to: '/', label: '홈', end: true },
  { to: '/learn', label: '나노 바나나 3 배우기' },
  { to: '/studio', label: '이미지 생성' },
  { to: '/builder', label: '교재 제작소' },
  { to: '/examples', label: '예제 교재' },
  { to: '/library', label: '내 보관함' },
  { to: '/guide', label: '이용 가이드' },
]

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="h-9 w-9" />
      <span className="leading-tight">
        <span className="block text-[15px] font-extrabold text-navy">살아 움직이는 교재</span>
        <span className="block text-[10px] font-semibold tracking-[0.14em] text-gold-600">NANO BANANA 3 EDUCATION STUDIO</span>
      </span>
    </span>
  )
}

export function Layout() {
  const ui = useUi()
  const api = useApi()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [loc.pathname])

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-navy text-white' : 'text-navy/80 hover:bg-navy/5 hover:text-navy'}`

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">본문으로 건너뛰기</a>
      <header className="sticky top-0 z-40 border-b border-navy/10 bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" aria-label="살아 움직이는 교재 홈"><Logo /></NavLink>
          <nav aria-label="주 메뉴" className="hidden items-center gap-1 xl:flex">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>{n.label}</NavLink>)}
          </nav>
          <div className="flex items-center gap-2">
            <button className={api.hasKey && api.connection.status === 'connected' ? 'btn-teal btn-sm' : 'btn-gold btn-sm'} onClick={ui.openSettings}>
              <KeyRound size={14} />
              <span className="hidden sm:inline">{api.hasKey ? (api.connection.status === 'connected' ? 'Gemini API 연결됨' : 'Gemini API 설정 (확인 필요)') : 'Gemini API 설정'}</span>
              <span className="sm:hidden">API</span>
            </button>
            <button className="rounded-lg p-2 text-navy xl:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="메뉴 열기">{open ? <X /> : <Menu />}</button>
          </div>
        </div>
        {open && (
          <nav aria-label="모바일 메뉴" className="border-t border-navy/10 bg-ivory px-4 py-3 xl:hidden">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">{NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>{n.label}</NavLink>)}</div>
          </nav>
        )}
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <footer className="mt-16 bg-navy text-white/80">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-lg font-extrabold text-gold">필로소피 AI 교육</p>
            <p className="mt-1 font-semibold text-white">AI 시대, 교수님의 든든한 교육 파트너</p>
            <p className="mt-1 text-sm">AI로 성장하고, 그 성장을 나눕니다.</p>
            <p className="mt-4 text-xs text-white/60">“AI에 사고를 맡기지 않고 AI로 사고를 확장합니다.”</p>
          </div>
          <div className="text-xs leading-relaxed text-white/60 md:text-right">
            <p>Nano Banana, Gemini는 Google의 상표입니다. 이 사이트는 Google과 제휴하지 않은 교육용 서비스입니다.</p>
            <p>AI가 생성한 이미지의 과학적 정확성은 보장되지 않습니다. 전공 자료는 직접 검토해 주세요.</p>
            <p>API Key는 저장하지 않습니다. 보관함 자료는 이 브라우저에만 저장됩니다.</p>
          </div>
        </div>
      </footer>
      <ApiSettingsModal />
    </div>
  )
}
