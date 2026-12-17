import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, ChevronDown, ChevronRight, Circle, Clock, CornerDownRight, ListTree, PanelLeftClose, PanelLeftOpen, Sparkles } from 'lucide-react'
import { getCategory, getModule, getTopicMeta, loadTopic, modulesOf, neighbours, topicHref, topicsOf } from '../lib/content'
import { useBookmarks, useCompleted, useReadingPositions, useRecent } from '../lib/progress'
import { useStored } from '../lib/storage'
import { useHotkey, isTyping } from '../lib/useHotkey'
import type { Topic } from '../content/types'
import { Blocks, KeyTakeaways } from '../components/content/Blocks'
import { Button, DifficultyBadge, IconButton, Kbd, ModuleIcon, cx } from '../components/ui/primitives'
import { TopicFeatures } from '../components/ui/TopicRow'
import NotFound from './NotFound'
import { PROJECT_MODULE, ProjectBand } from '../components/project/ProjectBand'

export default function TopicPage() {
  const id = useParams()['*'] ?? ''
  const meta = getTopicMeta(id)
  const [topic, setTopic] = useState<Topic | null>(null)
  const [failed, setFailed] = useState(false)
  const { visit } = useRecent()
  const loc = useLocation()

  useEffect(() => {
    let live = true
    setTopic(null); setFailed(false)
    if (!meta) return
    loadTopic(id).then((t) => { if (!live) return; if (t) setTopic(t); else setFailed(true) }).catch(() => live && setFailed(true))
    visit(id)
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // jump to an anchor (e.g. from a search result or a shared link) once content is in
  useEffect(() => {
    if (!topic) return
    const hash = loc.hash.slice(1)
    if (hash) setTimeout(() => document.getElementById(decodeURIComponent(hash))?.scrollIntoView({ block: 'start' }), 80)
    else window.scrollTo({ top: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic])

  if (!meta || failed) return <NotFound what="lesson" />
  return <TopicLayout key={id} id={id} topic={topic} />
}

function TopicLayout({ id, topic }: { id: string; topic: Topic | null }) {
  const meta = getTopicMeta(id)!
  const module = getModule(meta.moduleId)!
  const category = getCategory(meta.categoryId)!
  const { prev, next } = neighbours(id)
  const { isDone, toggle: toggleDone, mark } = useCompleted()
  const { isBookmarked, toggle: toggleBookmark } = useBookmarks()
  const [positions, setPositions] = useReadingPositions()
  const [sidebarOpen, setSidebarOpen] = useStored<boolean>('sidebar-open', true)
  const [progress, setProgress] = useState(0)
  const [resume] = useState(() => positions[id])
  const [showResume, setShowResume] = useState(false)
  const article = useRef<HTMLDivElement>(null)
  const done = isDone(id)
  const isProject = meta.moduleId === PROJECT_MODULE
  useEffect(() => { document.title = `${meta.title} · ${module.title} · CodeBase` }, [meta.title, module.title])

  // reading progress — based on the article element, saved (throttled) per lesson
  useEffect(() => {
    if (!topic) return
    if (resume && resume > 0.08 && resume < 0.92 && !location.hash.split('#')[2]) setShowResume(true)
    let saveT: number | undefined
    const onScroll = () => {
      const el = article.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight * 0.6
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)))
      setProgress(p)
      if (p > 0.1) setShowResume(false)
      window.clearTimeout(saveT)
      saveT = window.setTimeout(() => setPositions((prev) => (Math.abs((prev[id] ?? 0) - p) < 0.02 ? prev : { ...prev, [id]: Math.round(p * 1000) / 1000 })), 400)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => { window.removeEventListener('scroll', onScroll); window.clearTimeout(saveT) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic, id])

  const resumeReading = () => {
    const el = article.current
    if (!el || resume === undefined) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + resume * (el.offsetHeight - window.innerHeight * 0.6), behavior: 'smooth' })
    setShowResume(false)
  }

  useHotkey((e) => !isTyping(e) && !e.metaKey && !e.ctrlKey && !e.altKey && ['[', ']', 'b', 'm'].includes(e.key), (e) => {
    if (e.key === '[' && prev) location.hash = '#' + topicHref(prev.id)
    if (e.key === ']' && next) location.hash = '#' + topicHref(next.id)
    if (e.key === 'b') toggleBookmark(id)
    if (e.key === 'm') toggleDone(id)
  }, [id, prev, next])

  return (
    <div className={isProject ? 'bank-theme min-h-dvh bg-bg text-ink' : undefined}>
      <div className="fixed inset-x-0 top-16 z-40 h-[3px] bg-transparent" aria-hidden>
        <div className="h-full origin-left bg-accent transition-transform duration-150" style={{ transform: `scaleX(${progress})` }} />
      </div>

      <div className="mx-auto flex max-w-[1440px] gap-0">
        {/* left: module navigation */}
        <aside className={cx('sticky top-16 hidden h-[calc(100dvh-4rem)] shrink-0 border-r border-line transition-[width] duration-300 lg:block', sidebarOpen ? 'w-[290px]' : 'w-[56px]')} aria-label="Course navigation">
          <div className="flex h-full flex-col">
            <div className={cx('flex items-center border-b border-line px-3 py-2.5', sidebarOpen ? 'justify-between' : 'justify-center')}>
              {sidebarOpen && <span className="truncate pl-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-3">{category.title}</span>}
              <IconButton label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'} onClick={() => setSidebarOpen(!sidebarOpen)}>{sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}</IconButton>
            </div>
            {sidebarOpen ? <CourseTree currentId={id} /> : (
              <div className="flex flex-col items-center gap-1 py-3">
                {modulesOf(category.id).map((m) => (
                  <Link key={m.id} to={topicHref(m.topicIds[0])} title={m.title} aria-label={m.title} className={cx('flex h-9 w-9 items-center justify-center rounded-lg transition', m.id === module.id ? 'bg-accent-soft text-accent-ink' : 'text-ink-3 hover:bg-surface hover:text-ink')}>
                    <ModuleIcon name={m.icon} className="h-[17px] w-[17px]" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* main */}
        <div className="min-w-0 flex-1 px-5 sm:px-8 xl:px-12">
          <div className="mx-auto max-w-[780px] pb-10 pt-8">
            {isProject ? <ProjectBand meta={meta} /> : (<>
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-ink-3">
              <Link to="/library" className="hover:text-ink">Library</Link><ChevronRight size={13} />
              <Link to={`/library#${module.slug}`} className="hover:text-ink">{module.title}</Link><ChevronRight size={13} />
              <span className="text-ink-2">{meta.title}</span>
            </nav>
            </>)}

            <header className="mt-5">
              {!isProject && (<>
              <h1 className="text-[2.25rem] font-[720] leading-[1.1] tracking-[-0.03em] text-ink sm:text-[2.6rem]">{meta.title}</h1>
              <p className="mt-3 text-[17px] leading-relaxed text-ink-2">{meta.summary}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><DifficultyBadge level={meta.difficulty} /><TopicFeatures t={meta} /></div>
              </>)}
              <div className="mt-5 flex flex-wrap items-center gap-2 border-y border-line py-3">
                <Button variant={done ? 'soft' : 'secondary'} size="sm" onClick={() => toggleDone(id)} aria-pressed={done}>
                  {done ? <CheckCircle2 size={15} /> : <Circle size={15} />} {done ? 'Completed' : 'Mark complete'}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => toggleBookmark(id)} aria-pressed={isBookmarked(id)}>
                  <Bookmark size={15} className={isBookmarked(id) ? 'text-amber' : ''} fill={isBookmarked(id) ? 'currentColor' : 'none'} /> {isBookmarked(id) ? 'Bookmarked' : 'Bookmark'}
                </Button>
                <MobileToc topic={topic} />
                <span className="ml-auto hidden items-center gap-1.5 text-[12px] text-ink-3 md:flex"><Kbd>[</Kbd><Kbd>]</Kbd> prev / next <span className="mx-1">·</span><Kbd>M</Kbd> done <Kbd>B</Kbd> save</span>
              </div>
            </header>

            <AnimatePresence>
              {showResume && (
                <motion.button initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} onClick={resumeReading}
                  className="mt-4 flex w-full items-center gap-3 rounded-xl border border-accent/30 bg-accent-soft px-4 py-3 text-left text-[14px] text-accent-ink">
                  <CornerDownRight size={16} /> Resume where you left off <span className="ml-auto text-[12.5px] opacity-80">{Math.round((resume ?? 0) * 100)}% read</span>
                </motion.button>
              )}
            </AnimatePresence>

            <article ref={article} className="prose-lesson mt-6">
              {topic ? <Blocks blocks={topic.blocks} /> : <LessonSkeleton />}
            </article>

            {topic && <KeyTakeaways items={topic.takeaways} />}

            {topic && (
              <section className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-line bg-gradient-to-b from-surface to-surface-2/50 px-6 py-8 text-center">
                {done ? (
                  <>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-on-accent"><CheckCircle2 size={22} /></span>
                    <div className="text-[16px] font-semibold text-ink">Lesson completed</div>
                    {next ? <Link to={topicHref(next.id)} className="text-[14px] font-medium text-accent-ink hover:underline">Continue with “{next.title}” →</Link> : <Link to="/practice" className="text-[14px] font-medium text-accent-ink hover:underline">You finished the course — test yourself in the Practice centre →</Link>}
                  </>
                ) : (
                  <>
                    <div className="text-[16px] font-semibold text-ink">Finished reading?</div>
                    <p className="max-w-[420px] text-[13.5px] text-ink-3">Marking lessons complete updates your progress on the home page and in the library.</p>
                    <Button variant="primary" onClick={() => { mark(id); if (next) setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 50) }}><CheckCircle2 size={16} /> Mark as complete</Button>
                  </>
                )}
              </section>
            )}

            {topic && topic.related.length > 0 && (
              <section className="mt-10">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-3">Related lessons</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {topic.related.map((r) => getTopicMeta(r)).filter(Boolean).map((r) => (
                    <Link key={r!.id} to={topicHref(r!.id)} className="rounded-xl border border-line bg-surface px-4 py-3 transition hover:border-line-strong">
                      <div className="text-[14px] font-semibold text-ink">{r!.title}</div>
                      <div className="mt-0.5 line-clamp-1 text-[12.5px] text-ink-3">{r!.summary}</div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="Lesson pagination">
              {prev ? (
                <Link to={topicHref(prev.id)} className="group rounded-2xl border border-line bg-surface px-5 py-4 transition hover:border-line-strong hover:shadow-soft">
                  <div className="flex items-center gap-1.5 text-[12px] text-ink-3"><ArrowLeft size={13} className="transition group-hover:-translate-x-0.5" /> Previous</div>
                  <div className="mt-1 text-[15px] font-semibold text-ink">{prev.title}</div>
                </Link>
              ) : <span />}
              {next && (
                <Link to={topicHref(next.id)} className="group rounded-2xl border border-line bg-surface px-5 py-4 text-right transition hover:border-line-strong hover:shadow-soft">
                  <div className="flex items-center justify-end gap-1.5 text-[12px] text-ink-3">Next <ArrowRight size={13} className="transition group-hover:translate-x-0.5" /></div>
                  <div className="mt-1 text-[15px] font-semibold text-ink">{next.title}</div>
                </Link>
              )}
            </nav>
          </div>
        </div>

        {/* right: on this page */}
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-[240px] shrink-0 overflow-y-auto py-8 pr-6 xl:block" aria-label="On this page">
          {topic && <Toc topic={topic} />}
        </aside>
      </div>
    </div>
  )
}

function CourseTree({ currentId }: { currentId: string }) {
  const meta = getTopicMeta(currentId)!
  const { isDone } = useCompleted()
  const [open, setOpen] = useState<string[]>([meta.moduleId])
  const current = useRef<HTMLAnchorElement>(null)
  useEffect(() => { current.current?.scrollIntoView({ block: 'center' }) }, [])
  useEffect(() => setOpen((o) => (o.includes(meta.moduleId) ? o : [...o, meta.moduleId])), [meta.moduleId])
  return (
    <div className="flex-1 overflow-y-auto px-2 py-3">
      {modulesOf(meta.categoryId).map((m, i) => {
        const ts = topicsOf(m.id)
        const isOpen = open.includes(m.id)
        const d = ts.filter((t) => isDone(t.id)).length
        return (
          <div key={m.id} className="mb-0.5">
            <button onClick={() => setOpen(isOpen ? open.filter((x) => x !== m.id) : [...open, m.id])} aria-expanded={isOpen}
              className={cx('flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] font-semibold transition hover:bg-surface', m.id === meta.moduleId ? 'text-ink' : 'text-ink-2')}>
              <ChevronDown size={14} className={cx('shrink-0 text-ink-3 transition', !isOpen && '-rotate-90')} />
              <span className="mono text-[10.5px] text-ink-3">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1 truncate">{m.title}</span>
              <span className={cx('text-[11px] tabular-nums', d === ts.length ? 'text-accent-ink' : 'text-ink-3')}>{d}/{ts.length}</span>
            </button>
            {isOpen && (
              <div className="relative ml-[15px] border-l border-line py-0.5 pl-2">
                {ts.map((t) => {
                  const active = t.id === currentId
                  return (
                    <Link key={t.id} ref={active ? current : undefined} to={topicHref(t.id)} aria-current={active ? 'page' : undefined}
                      className={cx('relative flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition', active ? 'bg-accent-soft font-medium text-accent-ink' : 'text-ink-2 hover:bg-surface hover:text-ink')}>
                      {active && <span className="absolute -left-[9px] top-1/2 h-4 w-[2px] -translate-y-1/2 rounded bg-accent" />}
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      {isDone(t.id) && <CheckCircle2 size={13} className="shrink-0 text-accent" aria-label="completed" />}
                      {!isDone(t.id) && t.hasVisual && <Sparkles size={12} className="shrink-0 text-violet-ink/60" aria-label="interactive" />}
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    const onScroll = () => {
      let cur: string | null = null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < 140) cur = id
      }
      setActive(cur ?? ids[0] ?? null)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [ids])
  return active
}

function Toc({ topic, onPick }: { topic: Topic; onPick?: () => void }) {
  const ids = topic.toc.map((t) => t.id)
  const active = useScrollSpy(ids)
  if (!topic.toc.length) return null
  return (
    <nav>
      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3"><ListTree size={13} /> On this page</div>
      <ul className="mt-3 space-y-0.5 border-l border-line">
        {topic.toc.map((t) => (
          <li key={t.id}>
            <a href={`#${t.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: 'smooth' }); onPick?.() }}
              className={cx('-ml-px block border-l-2 py-1 pl-3 text-[13px] leading-snug transition', active === t.id ? 'border-accent font-medium text-ink' : 'border-transparent text-ink-3 hover:text-ink')}>
              {t.text}
            </a>
          </li>
        ))}
        {topic.takeaways.length > 0 && <li><a href="#takeaways" onClick={(e) => { e.preventDefault(); document.getElementById('takeaways')?.scrollIntoView({ behavior: 'smooth' }); onPick?.() }} className="-ml-px block border-l-2 border-transparent py-1 pl-3 text-[13px] text-ink-3 hover:text-ink">Key takeaways</a></li>}
      </ul>
    </nav>
  )
}

function MobileToc({ topic }: { topic: Topic | null }) {
  const [open, setOpen] = useState(false)
  if (!topic || !topic.toc.length) return null
  return (
    <div className="relative xl:hidden">
      <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}><ListTree size={15} /> Contents</Button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="absolute left-0 top-10 z-40 max-h-[60vh] w-[280px] overflow-y-auto rounded-xl border border-line bg-surface p-4 shadow-float">
            <Toc topic={topic} onPick={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function LessonSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Loading lesson">
      <div className="h-7 w-2/5 rounded bg-surface-3" />
      {[100, 92, 96, 70].map((w, i) => <div key={i} className="h-4 rounded bg-surface-3" style={{ width: `${w}%` }} />)}
      <div className="h-40 rounded-xl bg-surface-3" />
      <div className="flex items-center gap-2 text-[13px] text-ink-3"><Clock size={14} /> Loading lesson…</div>
    </div>
  )
}
