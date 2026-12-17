import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

const Library = lazy(() => import('./pages/Library'))
const TopicPage = lazy(() => import('./pages/TopicPage'))
const Practice = lazy(() => import('./pages/Practice'))
const ChallengePage = lazy(() => import('./pages/Practice').then((m) => ({ default: m.ChallengePage })))
const QuizPage = lazy(() => import('./pages/Practice').then((m) => ({ default: m.QuizPage })))
const AssignmentPage = lazy(() => import('./pages/Practice').then((m) => ({ default: m.AssignmentPage })))
const Glossary = lazy(() => import('./pages/Glossary'))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => { if (!hash) window.scrollTo({ top: 0 }) }, [pathname, hash])
  return null
}

const TITLES: [RegExp, string][] = [[/^\/library/, 'Library'], [/^\/practice/, 'Practice'], [/^\/glossary/, 'Glossary']]
function DocTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (pathname.startsWith('/learn/')) return // TopicPage sets its own title
    const t = TITLES.find(([r]) => r.test(pathname))?.[1]
    document.title = t ? `${t} · CodeBase` : 'CodeBase — SQL Learning Studio'
  }, [pathname])
  return null
}

export default function App() {
  return (
    <AppShell>
      <ScrollToTop />
      <DocTitle />
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/learn/*" element={<TopicPage />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/practice/challenge/:id" element={<ChallengePage />} />
          <Route path="/practice/quiz/:key" element={<QuizPage />} />
          <Route path="/practice/assignment/:id" element={<AssignmentPage />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AppShell>
  )
}
