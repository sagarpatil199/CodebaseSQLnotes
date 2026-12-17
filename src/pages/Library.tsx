import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bookmark, CheckCircle2, Filter, Play, Search, Sparkles, X } from 'lucide-react'
import { bundle, modulesOf, topicsOf } from '../lib/content'
import { useBookmarks, useCompleted } from '../lib/progress'
import type { Difficulty, TopicMeta } from '../content/types'
import { Chip, DifficultyBadge, ModuleIcon, ProgressRing, cx } from '../components/ui/primitives'
import { TopicRow } from '../components/ui/TopicRow'
import { Footer } from '../components/layout/AppShell'

type Status = 'all' | 'todo' | 'done' | 'bookmarked'

export default function Library() {
  const [q, setQ] = useState('')
  const [level, setLevel] = useState<Difficulty | 'all'>('all')
  const [status, setStatus] = useState<Status>('all')
  const [feature, setFeature] = useState<'all' | 'visual' | 'runnable'>('all')
  const { completed } = useCompleted()
  const { bookmarks } = useBookmarks()
  const loc = useLocation()

  useEffect(() => {
    if (!loc.hash) return
    const el = document.getElementById(loc.hash.slice(1))
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }, [loc.hash])

  const match = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return (t: TopicMeta) =>
      (level === 'all' || t.difficulty === level) &&
      (status === 'all' || (status === 'done' ? completed.includes(t.id) : status === 'todo' ? !completed.includes(t.id) : bookmarks.includes(t.id))) &&
      (feature === 'all' || (feature === 'visual' ? t.hasVisual : t.hasRunnable)) &&
      words.every((w) => (t.title + ' ' + t.summary + ' ' + t.tags.join(' ')).toLowerCase().includes(w))
  }, [q, level, status, feature, completed, bookmarks])

  const filtered = level !== 'all' || status !== 'all' || feature !== 'all' || q.trim() !== ''
  const totalShown = bundle.topics.filter(match).length
  const reset = () => { setQ(''); setLevel('all'); setStatus('all'); setFeature('all') }

  return (
    <>
      <div className="mx-auto max-w-[1240px] px-6 pt-10">
        <div className="text-[13px] text-ink-3">Learning library</div>
        <h1 className="mt-1 text-[2rem] font-[700] tracking-[-0.03em] text-ink">Every lesson, in order</h1>
        <p className="mt-2 max-w-[620px] text-[15px] leading-relaxed text-ink-3">{bundle.modules.length} modules and {bundle.topics.length} lessons, from your first SELECT to the questions asked in 2–4 year interviews. Filter by level, status or lesson type.</p>

        {/* filters */}
        <div className="sticky top-16 z-30 -mx-6 mt-6 border-b border-line bg-bg/85 px-6 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none]">
            <label className="relative flex h-9 w-[230px] shrink-0 items-center">
              <Search size={15} className="absolute left-3 text-ink-3" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter lessons…" aria-label="Filter lessons" className="h-full w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-[13.5px] text-ink outline-none transition focus:border-accent" />
              {q && <button onClick={() => setQ('')} aria-label="Clear filter" className="absolute right-2 text-ink-3 hover:text-ink"><X size={14} /></button>}
            </label>
            <Filter size={14} className="ml-1 text-ink-3" aria-hidden />
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((l) => <Chip key={l} active={level === l} onClick={() => setLevel(l)}>{l === 'all' ? 'All levels' : l[0].toUpperCase() + l.slice(1)}</Chip>)}
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <Chip active={status === 'todo'} onClick={() => setStatus(status === 'todo' ? 'all' : 'todo')}>Not started</Chip>
            <Chip active={status === 'done'} onClick={() => setStatus(status === 'done' ? 'all' : 'done')}><CheckCircle2 size={13} /> Done</Chip>
            <Chip active={status === 'bookmarked'} onClick={() => setStatus(status === 'bookmarked' ? 'all' : 'bookmarked')}><Bookmark size={13} /> Saved</Chip>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden />
            <Chip active={feature === 'visual'} onClick={() => setFeature(feature === 'visual' ? 'all' : 'visual')}><Sparkles size={13} /> Interactive</Chip>
            <Chip active={feature === 'runnable'} onClick={() => setFeature(feature === 'runnable' ? 'all' : 'runnable')}><Play size={12} /> Runnable SQL</Chip>
            {filtered && <button onClick={reset} className="ml-auto shrink-0 whitespace-nowrap text-[13px] font-medium text-accent-ink hover:underline">Reset · {totalShown} shown</button>}
          </div>
        </div>

        {bundle.categories.map((c) => (
          <div key={c.id} className="mt-8 grid gap-8 lg:grid-cols-[230px_1fr]">
            <nav className="hidden lg:block" aria-label="Modules">
              <div className="sticky top-36 space-y-0.5">
                <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">{c.title}</div>
                {modulesOf(c.id).map((m, i) => (
                  <a key={m.id} href={`#${m.slug}`} onClick={(e) => { e.preventDefault(); document.getElementById(m.slug)?.scrollIntoView({ behavior: 'smooth' }) }} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-ink-2 hover:bg-surface hover:text-ink">
                    <span className="mono w-5 text-[11px] text-ink-3">{String(i + 1).padStart(2, '0')}</span><span className="truncate">{m.title}</span>
                  </a>
                ))}
              </div>
            </nav>
            <div className="space-y-6">
              {modulesOf(c.id).map((m, i) => {
                const all = topicsOf(m.id)
                const ts = all.filter(match)
                if (filtered && !ts.length) return null
                const d = all.filter((t) => completed.includes(t.id)).length
                return (
                  <section key={m.id} id={m.slug} className="scroll-mt-36 overflow-hidden rounded-2xl border border-line bg-surface-2/40" aria-labelledby={`h-${m.slug}`}>
                    <header className="flex items-start gap-4 border-b border-line bg-surface px-5 py-5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink"><ModuleIcon name={m.icon} className="h-5 w-5" /></span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] text-ink-3">Module {i + 1} · {all.length} lessons · {all.reduce((s, t) => s + t.minutes, 0)} min</div>
                        <h2 id={`h-${m.slug}`} className="text-[18px] font-semibold tracking-[-0.01em] text-ink">{m.title}</h2>
                        <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">{m.description}</p>
                        <div className="mt-2"><DifficultyBadge level={m.difficulty} /></div>
                      </div>
                      <ProgressRing value={all.length ? d / all.length : 0} size={46} label={<span className="text-[11px] font-semibold">{d}/{all.length}</span>} />
                    </header>
                    <div className="p-2">
                      {ts.map((t) => <TopicRow key={t.id} t={t} index={all.indexOf(t) + 1} />)}
                    </div>
                  </section>
                )
              })}
              {filtered && totalShown === 0 && (
                <div className={cx('rounded-2xl border border-dashed border-line px-6 py-16 text-center')}>
                  <div className="text-[15px] font-semibold text-ink">No lessons match these filters</div>
                  <button onClick={reset} className="mt-2 text-[13.5px] font-medium text-accent-ink hover:underline">Clear all filters</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <Footer />
    </>
  )
}
