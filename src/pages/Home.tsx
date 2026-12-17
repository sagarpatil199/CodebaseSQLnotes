import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Bookmark, CheckCircle2, Clock, History, Search, Sparkles, Swords, Trophy } from 'lucide-react'
import { bundle, getModule, getTopicMeta, modulesOf, orderedTopics, topicHref, topicsOf } from '../lib/content'
import { useBookmarks, useChallengeProgress, useCompleted, useQuizResults, useReadingPositions, useRecent } from '../lib/progress'
import { DifficultyBadge, ModuleIcon, ProgressBar, ProgressRing, SectionLabel, cx } from '../components/ui/primitives'
import { TopicFeatures } from '../components/ui/TopicRow'
import { Footer } from '../components/layout/AppShell'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

export default function Home() {
  const { completed } = useCompleted()
  const { recent } = useRecent()
  const { bookmarks } = useBookmarks()
  const { solved } = useChallengeProgress()
  const [quiz] = useQuizResults()
  const [positions] = useReadingPositions()
  const total = orderedTopics.length
  const done = completed.filter((id) => getTopicMeta(id)).length
  const last = recent.map((r) => getTopicMeta(r.id)).find(Boolean)
  const nextUp = orderedTopics.find((t) => !completed.includes(t.id))
  const continueTopic = last && !completed.includes(last.id) ? last : nextUp
  const quizVals = Object.values(quiz)
  const quizAvg = quizVals.length ? Math.round((quizVals.reduce((s, r) => s + r.correct / r.total, 0) / quizVals.length) * 100) : null
  const featured = bundle.topics.filter((t) => t.hasVisual && !['join-venn'].includes(t.slug)).slice(0, 6)
  const category = bundle.categories[0]

  return (
    <>
      {/* hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-[1240px] gap-10 px-6 pb-14 pt-12 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] text-ink-2 shadow-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> {greeting()} — {done ? `${done} of ${total} lessons completed` : `${total} lessons ready for you`}
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-5 text-[2.6rem] font-[720] leading-[1.04] tracking-[-0.035em] text-ink sm:text-[3.4rem]">
              Learn SQL the way<br />the database <span className="relative whitespace-nowrap text-accent">actually runs it<svg className="absolute -bottom-2 left-0 w-full" height="10" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden><path d="M2 7 C 50 2, 150 2, 198 6" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".45" /></svg></span>.
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-6 max-w-[540px] text-[16.5px] leading-relaxed text-ink-2">
              Interactive diagrams, queries you can run in the browser, and interview practice — for PostgreSQL, SQL Server and Oracle, with banking and enterprise examples throughout.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="mt-8 flex flex-wrap items-center gap-3">
              {continueTopic && (
                <Link to={topicHref(continueTopic.id)} className="group inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[14px] font-semibold text-bg shadow-card transition hover:opacity-90">
                  {done || recent.length ? 'Continue learning' : 'Start learning'} <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                </Link>
              )}
              <Link to="/practice" className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-5 text-[14px] font-semibold text-ink shadow-soft transition hover:border-line-strong">
                <Swords size={16} /> Practice centre
              </Link>
              <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))} className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-[14px] font-medium text-ink-3 hover:text-ink">
                <Search size={16} /> Search
              </button>
            </motion.div>
          </div>
          <HeroQuery />
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-6">
        {/* progress strip */}
        <section className="-mt-px grid gap-3 py-8 sm:grid-cols-2 lg:grid-cols-4" aria-label="Your progress">
          <Stat icon={<ProgressRing value={total ? done / total : 0} size={52} />} label="Course progress" value={`${done} / ${total}`} sub="lessons completed" />
          <Stat icon={<IconBadge tone="accent"><CheckCircle2 size={20} /></IconBadge>} label="SQL challenges" value={`${solved.length} / 14`} sub="solved in the practice centre" />
          <Stat icon={<IconBadge tone="violet"><Trophy size={20} /></IconBadge>} label="Quiz average" value={quizAvg === null ? '—' : `${quizAvg}%`} sub={quizVals.length ? `${quizVals.length} quiz${quizVals.length > 1 ? 'zes' : ''} taken` : 'no quizzes taken yet'} />
          <Stat icon={<IconBadge tone="amber"><Bookmark size={20} /></IconBadge>} label="Bookmarks" value={String(bookmarks.length)} sub={bookmarks.length ? 'saved lessons' : 'save lessons to revisit'} />
        </section>

        <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
          {/* continue + path */}
          <div className="space-y-8">
            {continueTopic && (
              <section aria-labelledby="continue">
                <SectionLabel>{last && last.id === continueTopic.id ? 'Pick up where you left off' : 'Up next'}</SectionLabel>
                <Link to={topicHref(continueTopic.id)} id="continue" className="group mt-3 block overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:border-line-strong">
                  <div className="flex items-start gap-4 p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink"><ModuleIcon name={getModule(continueTopic.moduleId)?.icon ?? 'database'} className="h-6 w-6" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12.5px] text-ink-3">{getModule(continueTopic.moduleId)?.title}</div>
                      <div className="mt-0.5 text-[19px] font-semibold tracking-[-0.01em] text-ink">{continueTopic.title}</div>
                      <p className="mt-1 text-[14px] leading-relaxed text-ink-3">{continueTopic.summary}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3"><DifficultyBadge level={continueTopic.difficulty} /><TopicFeatures t={continueTopic} /></div>
                    </div>
                    <ArrowRight size={18} className="mt-1 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                  </div>
                  {positions[continueTopic.id] !== undefined && (
                    <div className="flex items-center gap-3 border-t border-line bg-surface-2/50 px-5 py-2.5 text-[12px] text-ink-3">
                      <ProgressBar value={positions[continueTopic.id]} className="max-w-[220px]" /> {Math.round(positions[continueTopic.id] * 100)}% read
                    </div>
                  )}
                </Link>
              </section>
            )}

            <section aria-labelledby="path">
              <div className="flex items-end justify-between">
                <div><SectionLabel>Learning path</SectionLabel><h2 id="path" className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-ink">{category.title}</h2></div>
                <Link to="/library" className="text-[13px] font-medium text-accent-ink hover:underline">Open library →</Link>
              </div>
              <ol className="relative mt-4">
                <span className="absolute bottom-5 left-[21px] top-5 w-px bg-line" aria-hidden />
                {modulesOf(category.id).map((m, i) => {
                  const ts = topicsOf(m.id)
                  const d = ts.filter((t) => completed.includes(t.id)).length
                  const complete = d === ts.length
                  return (
                    <li key={m.id}>
                      <Link to={`/library#${m.slug}`} className="group relative flex items-center gap-4 rounded-xl py-2.5 pr-3 transition hover:bg-surface">
                        <span className={cx('relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border', complete ? 'border-accent bg-accent text-on-accent' : d ? 'border-accent/40 bg-accent-soft text-accent-ink' : 'border-line bg-surface text-ink-3')}>
                          {complete ? <CheckCircle2 size={19} /> : <ModuleIcon name={m.icon} className="h-[19px] w-[19px]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2"><span className="mono text-[11.5px] text-ink-3">{String(i + 1).padStart(2, '0')}</span><span className="truncate text-[15px] font-semibold text-ink">{m.title}</span></div>
                          <div className="mt-1.5 flex items-center gap-3"><ProgressBar value={ts.length ? d / ts.length : 0} className="max-w-[260px]" /><span className="whitespace-nowrap text-[12px] tabular-nums text-ink-3">{d}/{ts.length}</span></div>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </section>
          </div>

          {/* side: recent + bookmarks */}
          <aside className="space-y-8">
            <section aria-labelledby="recent">
              <SectionLabel className="flex items-center gap-1.5"><History size={13} /> <span id="recent">Recently viewed</span></SectionLabel>
              <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface">
                {recent.filter((r) => getTopicMeta(r.id)).slice(0, 6).map((r) => {
                  const t = getTopicMeta(r.id)!
                  return (
                    <Link key={r.id} to={topicHref(r.id)} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-surface-2/60">
                      {completed.includes(r.id) ? <CheckCircle2 size={16} className="shrink-0 text-accent" /> : <Clock size={16} className="shrink-0 text-ink-3" />}
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium text-ink">{t.title}</span><span className="block truncate text-[12px] text-ink-3">{getModule(t.moduleId)?.title}</span></span>
                      <span className="whitespace-nowrap text-[11.5px] text-ink-3">{ago(r.at)}</span>
                    </Link>
                  )
                })}
                {!recent.length && <div className="px-4 py-6 text-center text-[13.5px] text-ink-3">Lessons you open will appear here.</div>}
              </div>
            </section>
            <section aria-labelledby="bm">
              <SectionLabel className="flex items-center gap-1.5"><Bookmark size={13} /> <span id="bm">Bookmarks</span></SectionLabel>
              <div className="mt-3 flex flex-wrap gap-2">
                {bookmarks.filter((b) => getTopicMeta(b)).map((b) => (
                  <Link key={b} to={topicHref(b)} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:border-line-strong hover:text-ink">{getTopicMeta(b)!.title}</Link>
                ))}
                {!bookmarks.length && <div className="w-full rounded-2xl border border-dashed border-line px-4 py-5 text-center text-[13.5px] text-ink-3">Use the bookmark icon on any lesson to save it here.</div>}
              </div>
            </section>
          </aside>
        </div>

        {/* featured interactive */}
        <section className="mt-14" aria-labelledby="featured">
          <SectionLabel className="flex items-center gap-1.5"><Sparkles size={13} /> Learn by seeing</SectionLabel>
          <h2 id="featured" className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-ink">Lessons with interactive visuals</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((t, i) => (
              <Link key={t.id} to={topicHref(t.id)} className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card">
                <FeatureArt i={i} />
                <div className="mt-4 text-[12px] text-ink-3">{getModule(t.moduleId)?.title}</div>
                <div className="mt-0.5 text-[16px] font-semibold text-ink">{t.title}</div>
                <p className="mt-1 line-clamp-2 text-[13.5px] leading-relaxed text-ink-3">{t.summary}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* categories */}
        <section className="mt-14" aria-labelledby="cats">
          <SectionLabel>Categories</SectionLabel>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {bundle.categories.map((c) => {
              const ts = c.moduleIds.flatMap((m) => topicsOf(m))
              return (
                <Link key={c.id} id="cats" to="/library" className="group flex items-start gap-4 rounded-2xl border border-line bg-surface p-5 shadow-soft transition hover:border-line-strong">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: c.accent }}><ModuleIcon name={c.icon} className="h-6 w-6" /></span>
                  <div>
                    <div className="text-[17px] font-semibold text-ink">{c.title}</div>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">{c.description}</p>
                    <div className="mt-2 text-[12.5px] text-ink-3">{c.moduleIds.length} modules · {ts.length} lessons · {ts.reduce((s, t) => s + t.minutes, 0)} min</div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      </div>
      <Footer />
    </>
  )
}

function IconBadge({ tone, children }: { tone: 'accent' | 'violet' | 'amber'; children: React.ReactNode }) {
  return <span className={cx('flex h-[52px] w-[52px] items-center justify-center rounded-2xl', tone === 'accent' ? 'bg-accent-soft text-accent-ink' : tone === 'violet' ? 'bg-violet-soft text-violet-ink' : 'bg-amber-soft text-amber-ink')}>{children}</span>
}
function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-soft">
      {icon}
      <div><div className="text-[12.5px] text-ink-3">{label}</div><div className="text-[20px] font-semibold tabular-nums tracking-[-0.01em] text-ink">{value}</div><div className="text-[12px] text-ink-3">{sub}</div></div>
    </div>
  )
}

const HERO_ROWS = [
  ['IT', 'Sneha', '90,000', 1], ['IT', 'Aarav', '90,000', 1], ['IT', 'Rohan', '75,000', 3],
  ['Finance', 'Imran', '95,000', 1], ['Finance', 'Kavya', '70,000', 2],
] as const

/** A query that "runs" on loop: the result rows appear one by one with their rank. */
function HeroQuery() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setN((x) => (x >= HERO_ROWS.length + 4 ? 0 : x + 1)), n === 0 ? 900 : 650)
    return () => clearTimeout(t)
  }, [n])
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="relative self-center">
      <div className="absolute -inset-4 -z-10 rounded-[28px] bg-gradient-to-br from-accent/15 via-transparent to-violet/10 blur-2xl" aria-hidden />
      <div className="code-dark overflow-hidden rounded-2xl border border-black/10 bg-[#101317] shadow-float dark:border-white/5">
        <div className="flex items-center gap-1.5 border-b border-white/5 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" /><span className="h-3 w-3 rounded-full bg-[#febc2e]" /><span className="h-3 w-3 rounded-full bg-[#28c840]" />
          <span className="mono ml-3 text-[11.5px] text-white/40">rank_salaries.sql</span><span className="ml-auto text-[11px] text-white/35">illustration · run real queries inside lessons</span>
        </div>
        <pre className="mono px-5 py-4 text-[12.8px] leading-[1.75] text-[#e4e6ea]">
          <span className="text-[#7cc5ff]">SELECT</span> department, name, salary,{'\n'}
          {'       '}<span className="text-[#f3e28a]">RANK</span>() <span className="text-[#7cc5ff]">OVER</span> ({'\n'}
          {'         '}<span className="text-[#7cc5ff]">PARTITION BY</span> department{'\n'}
          {'         '}<span className="text-[#7cc5ff]">ORDER BY</span> salary <span className="text-[#7cc5ff]">DESC</span>) <span className="text-[#7cc5ff]">AS</span> rnk{'\n'}
          <span className="text-[#7cc5ff]">FROM</span>   emp;
        </pre>
        <div className="border-t border-white/5 bg-white/[.02] px-5 py-3">
          <div className="mono grid grid-cols-[1fr_1fr_1fr_40px] gap-2 text-[11px] uppercase tracking-wide text-white/35"><span>department</span><span>name</span><span className="text-right">salary</span><span className="text-right">rnk</span></div>
          <div className="mt-1 min-h-[150px]">
            <AnimatePresence>
              {HERO_ROWS.slice(0, Math.min(n, HERO_ROWS.length)).map((r) => (
                <motion.div key={r[1]} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mono grid grid-cols-[1fr_1fr_1fr_40px] gap-2 border-b border-white/5 py-1.5 text-[12.5px] text-white/80">
                  <span>{r[0]}</span><span>{r[1]}</span><span className="text-right tabular-nums">{r[2]}</span>
                  <span className={cx('text-right font-bold', r[3] === 1 ? 'text-[#6be3cf]' : 'text-white/60')}>{r[3]}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px] shadow-card sm:block">
        <div className="font-semibold text-ink">Tie at 90,000 → both rank 1</div>
        <div className="text-ink-3">so Rohan gets rank 3, not 2</div>
      </div>
    </motion.div>
  )
}

function FeatureArt({ i }: { i: number }) {
  const arts = [
    <svg key="a" viewBox="0 0 120 52" className="h-12"><circle cx="48" cy="26" r="20" fill="var(--accent)" fillOpacity=".25" stroke="var(--accent)" /><circle cx="72" cy="26" r="20" fill="var(--violet)" fillOpacity=".2" stroke="var(--violet)" /></svg>,
    <svg key="b" viewBox="0 0 120 52" className="h-12">{[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={8 + k * 18} y={40 - (k % 3 + 1) * 10} width="12" height={(k % 3 + 1) * 10} rx="2" fill={k >= 2 && k <= 4 ? 'var(--amber)' : 'var(--border-strong)'} />)}</svg>,
    <svg key="c" viewBox="0 0 120 52" className="h-12"><rect x="6" y="8" width="40" height="36" rx="5" fill="var(--surface-2)" stroke="var(--border-strong)" /><rect x="74" y="8" width="40" height="36" rx="5" fill="var(--surface-2)" stroke="var(--border-strong)" /><path d="M46 20 C 60 20, 60 32, 74 32" stroke="var(--accent)" strokeWidth="2" fill="none" /></svg>,
    <svg key="d" viewBox="0 0 120 52" className="h-12"><circle cx="60" cy="10" r="6" fill="var(--accent)" /><path d="M60 16 L36 34 M60 16 L84 34" stroke="var(--border-strong)" /><circle cx="36" cy="38" r="5" fill="var(--surface-3)" /><circle cx="84" cy="38" r="5" fill="var(--accent)" /></svg>,
    <svg key="e" viewBox="0 0 120 52" className="h-12"><rect x="8" y="10" width="44" height="32" rx="6" fill="var(--amber-soft)" stroke="var(--amber)" /><path d="M56 26h12" stroke="var(--text-3)" strokeWidth="2" /><rect x="72" y="10" width="40" height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" /></svg>,
    <svg key="f" viewBox="0 0 120 52" className="h-12">{[0, 1, 2].map((k) => <rect key={k} x={8 + k * 38} y="12" width="30" height="28" rx="5" fill="var(--surface-2)" stroke={k === 1 ? 'var(--accent)' : 'var(--border-strong)'} />)}</svg>,
  ]
  return <div className="flex h-14 items-center rounded-xl bg-surface-2/60 px-3">{arts[i % arts.length]}</div>
}
