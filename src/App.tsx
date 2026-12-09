import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { ApiProvider } from './state/ApiContext'
import { UiProvider } from './state/UiContext'
import Home from './pages/Home'

const Learn = lazy(() => import('./pages/Learn'))
const Ch1 = lazy(() => import('./pages/chapters/Ch1Layers'))
const Ch2 = lazy(() => import('./pages/chapters/Ch2Transparent'))
const Ch3 = lazy(() => import('./pages/chapters/Ch3Mask'))
const Ch4 = lazy(() => import('./pages/chapters/Ch4Svg'))
const Ch5 = lazy(() => import('./pages/chapters/Ch5Consistency'))
const Ch6 = lazy(() => import('./pages/chapters/Ch6Resolution'))
const Studio = lazy(() => import('./pages/Studio'))
const Builder = lazy(() => import('./pages/builder/Builder'))
const Examples = lazy(() => import('./pages/Examples'))
const Library = lazy(() => import('./pages/Library'))
const Guide = lazy(() => import('./pages/Guide'))
const CompareLab = lazy(() => import('./pages/CompareLab'))

function NotFound() {
  return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다.</h1><Link to="/" className="btn-primary mt-6">홈으로</Link></div>
}

export default function App() {
  return (
    <UiProvider>
      <ApiProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="p-10 text-center text-sm text-ink/60" role="status">불러오는 중…</div>}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="learn" element={<Learn />} />
                <Route path="learn/layers" element={<Ch1 />} />
                <Route path="learn/transparent" element={<Ch2 />} />
                <Route path="learn/mask" element={<Ch3 />} />
                <Route path="learn/svg" element={<Ch4 />} />
                <Route path="learn/consistency" element={<Ch5 />} />
                <Route path="learn/resolution" element={<Ch6 />} />
                <Route path="studio" element={<Studio />} />
                <Route path="builder" element={<Builder />} />
                <Route path="examples" element={<Examples />} />
                <Route path="library" element={<Library />} />
                <Route path="guide" element={<Guide />} />
                <Route path="lab" element={<CompareLab />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ApiProvider>
    </UiProvider>
  )
}
