import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, ClipboardList, Eye, Lightbulb, ListChecks, Loader2, Play, RotateCcw, Swords, Trophy, X, XCircle } from 'lucide-react'
import { getModule, getTopicMeta, loadPractice, topicHref, type Assignment, type Challenge, type PracticeBundle, type Quiz } from '../lib/content'
import { useAssignmentChecks, useChallengeProgress, useQuizResults } from '../lib/progress'
import { openDataset, runQuery, sameResult, type QueryResult } from '../lib/sqlEngine'
import { SchemaBrowser, SqlEditor, ResultPanel } from '../components/content/SqlRunner'
import { CodeLines } from '../components/content/CodeBlock'
import { DataTable } from '../components/content/DataTable'
import { Button, Chip, DifficultyBadge, Kbd, ProgressRing, cx } from '../components/ui/primitives'
import { Footer } from '../components/layout/AppShell'
import NotFound from './NotFound'

/** Minimal inline markdown for practice prompts: **bold** and `code`. Content is our own JSON, escaped first. */
function Inline({ text }: { text: string }) {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const html = esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}

function usePractice() {
  const [data, setData] = useState<PracticeBundle | null>(null)
  useEffect(() => { loadPractice().then(setData) }, [])
  return data
}

type Tab = 'challenges' | 'quizzes' | 'assignments'

export default function Practice() {
  const data = usePractice()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'challenges'
  const setTab = (t: Tab) => setParams(t === 'challenges' ? {} : { tab: t }, { replace: true })
  const { solved } = useChallengeProgress()
  const [quiz] = useQuizResults()
  const [checks] = useAssignmentChecks()

  return (
    <>
      <div className="relative overflow-hidden border-b border-line">
        <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative mx-auto max-w-[1240px] px-6 pb-8 pt-10">
          <div className="text-[13px] text-ink-3">Practice centre</div>
          <h1 className="mt-1 text-[2rem] font-[700] tracking-[-0.03em] text-ink">Turn reading into skill</h1>
          <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-ink-3">Write real queries that are checked against the expected result, test yourself with interview-style MCQs, and take on project assignments from banking and enterprise work.</p>
          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Practice type">
            {([['challenges', 'SQL challenges', Swords, data ? `${solved.length}/${data.challenges.length}` : ''], ['quizzes', 'Quizzes', Trophy, data ? `${Object.keys(quiz).length} taken` : ''], ['assignments', 'Assignments', ClipboardList, data ? `${data.assignments.length}` : '']] as const).map(([k, label, Icon, count]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={cx('inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-[14px] font-medium transition', tab === k ? 'border-ink bg-ink text-bg shadow-card' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink')}>
                <Icon size={16} /> {label} {count && <span className={cx('text-[12px] tabular-nums', tab === k ? 'opacity-70' : 'text-ink-3')}>{count}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1240px] px-6 pt-8">
        {!data ? <div className="flex items-center gap-2 py-20 text-ink-3"><Loader2 className="animate-spin" size={16} /> Loading practice…</div> : (
          <>
            {tab === 'challenges' && <ChallengeList items={data.challenges} />}
            {tab === 'quizzes' && <QuizHub quizzes={data.quizzes} />}
            {tab === 'assignments' && (
              <div className="grid gap-4 md:grid-cols-2">
                {data.assignments.map((a) => {
                  const c = checks[a.id]?.length ?? 0
                  return (
                    <Link key={a.id} to={`/practice/assignment/${a.id}`} className="group flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card">
                      <div className="flex items-center justify-between"><DifficultyBadge level={a.difficulty} /><span className="text-[12px] tabular-nums text-ink-3">{c}/{a.checklist.length} checks</span></div>
                      <div className="mt-3 text-[17px] font-semibold text-ink">{a.title}</div>
                      <p className="mt-1.5 line-clamp-3 flex-1 text-[13.5px] leading-relaxed text-ink-3">{a.scenario}</p>
                      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(c / a.checklist.length) * 100}%` }} /></div>
                    </Link>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </>
  )
}

function ChallengeList({ items }: { items: Challenge[] }) {
  const { isSolved } = useChallengeProgress()
  const [level, setLevel] = useState<'all' | Challenge['difficulty']>('all')
  const shown = items.filter((c) => level === 'all' || c.difficulty === level)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((l) => <Chip key={l} active={level === l} onClick={() => setLevel(l)} count={l === 'all' ? items.length : items.filter((c) => c.difficulty === l).length}>{l === 'all' ? 'All' : l[0].toUpperCase() + l.slice(1)}</Chip>)}
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface">
        {shown.map((c, i) => (
          <Link key={c.id} to={`/practice/challenge/${c.id}`} className="group flex items-center gap-4 border-b border-line px-5 py-4 transition last:border-0 hover:bg-surface-2/60">
            <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', isSolved(c.id) ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-3')}>
              {isSolved(c.id) ? <Check size={17} /> : <span className="mono text-[12px]">{String(i + 1).padStart(2, '0')}</span>}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold text-ink">{c.title}</div>
              <div className="mt-0.5 line-clamp-1 text-[13px] text-ink-3"><Inline text={c.prompt} /></div>
            </div>
            <span className="hidden text-[12px] text-ink-3 md:block">{getModule(c.module)?.title}</span>
            <DifficultyBadge level={c.difficulty} />
            <ChevronRight size={16} className="text-ink-3 transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </>
  )
}

export function ChallengePage() {
  const { id } = useParams()
  const data = usePractice()
  if (!data) return <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-6 py-20 text-ink-3"><Loader2 className="animate-spin" size={16} /> Loading challenge…</div>
  const idx = data.challenges.findIndex((c) => c.id === id)
  if (idx < 0) return <NotFound what="challenge" />
  return <ChallengeWorkbench key={id} c={data.challenges[idx]} next={data.challenges[idx + 1]} prev={data.challenges[idx - 1]} />
}

type Verdict = { ok: true } | { ok: false; reason: string } | null

function ChallengeWorkbench({ c, next, prev }: { c: Challenge; next?: Challenge; prev?: Challenge }) {
  const [code, setCode] = useState(c.starter)
  const [result, setResult] = useState<QueryResult | null>(null)
  const [expected, setExpected] = useState<QueryResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [verdict, setVerdict] = useState<Verdict>(null)
  const [busy, setBusy] = useState<'run' | 'check' | null>(null)
  const [hints, setHints] = useState(0)
  const [showSolution, setShowSolution] = useState(false)
  const { isSolved, markSolved } = useChallengeProgress()
  const nav = useNavigate()

  // Every run uses a fresh in-memory database, so a DELETE in one attempt never affects the next.
  const exec = async (sql: string) => { const db = await openDataset(c.dataset); try { return runQuery(db, sql) } finally { db.close() } }

  const run = async (check: boolean) => {
    setBusy(check ? 'check' : 'run'); setError(null); setVerdict(null)
    try {
      const mine = await exec(code)
      setResult(mine)
      if (check) {
        const exp = expected ?? (await exec(c.solution))
        setExpected(exp)
        if (!mine.columns.length) setVerdict({ ok: false, reason: 'Your SQL ran but did not return a result set — the last statement must be a SELECT.' })
        else {
          const v = sameResult(mine, exp, c.orderMatters)
          setVerdict(v.ok ? { ok: true } : { ok: false, reason: v.reason ?? 'The result does not match.' })
          if (v.ok) markSolved(c.id)
        }
      }
    } catch (e) {
      setResult(null); setError((e as Error).message)
    } finally { setBusy(null) }
  }

  const revealSolution = async () => {
    setShowSolution(true)
    if (!expected) { try { setExpected(await exec(c.solution)) } catch { /* solution is verified at build time */ } }
  }

  const topic = c.topic ? getTopicMeta(c.topic) : undefined
  return (
    <div className="mx-auto max-w-[1340px] px-5 pb-16 pt-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-ink-3">
        <Link to="/practice" className="hover:text-ink">Practice</Link><ChevronRight size={13} /><span className="text-ink-2">Challenge</span>
      </nav>
      <div className="mt-4 grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* brief */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-soft">
            <div className="flex items-center justify-between"><DifficultyBadge level={c.difficulty} />{isSolved(c.id) && <span className="flex items-center gap-1 text-[12.5px] font-medium text-accent-ink"><CheckCircle2 size={14} /> Solved</span>}</div>
            <h1 className="mt-3 text-[1.5rem] font-[680] tracking-[-0.02em] text-ink">{c.title}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-2"><Inline text={c.prompt} /></p>
            <div className="mt-4 flex flex-wrap gap-1.5">{c.tables.map((t) => <span key={t} className="mono rounded-md bg-surface-2 px-2 py-0.5 text-[12px] text-ink-2">{t}</span>)}</div>
            <div className="mt-3 text-[12.5px] text-ink-3">{c.orderMatters ? 'Row order is checked.' : 'Row order does not matter.'} Column names may differ; values must match.</div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-ink"><Lightbulb size={16} className="text-amber" /> Hints</div>
              <span className="text-[12px] text-ink-3">{hints}/{c.hints.length}</span>
            </div>
            <ol className="mt-3 space-y-2">
              <AnimatePresence>
                {c.hints.slice(0, hints).map((h, i) => (
                  <motion.li key={i} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg bg-amber-soft px-3 py-2 text-[13.5px] leading-relaxed text-amber-ink"><Inline text={h} /></motion.li>
                ))}
              </AnimatePresence>
            </ol>
            <div className="mt-3 flex flex-wrap gap-2">
              {hints < c.hints.length && <Button size="sm" variant="secondary" onClick={() => setHints(hints + 1)}>Show {hints ? 'next' : 'a'} hint</Button>}
              {!showSolution && <Button size="sm" variant="ghost" onClick={revealSolution}><Eye size={14} /> Show solution</Button>}
            </div>
          </div>

          {(showSolution || verdict?.ok) && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="border-b border-line px-5 py-3 text-[14px] font-semibold text-ink">Reference solution</div>
              <div className="bg-code text-code-text"><CodeLines code={c.solution.replace(/ (FROM|WHERE|GROUP BY|HAVING|ORDER BY|LEFT JOIN|JOIN|WINDOW|LIMIT|UNION)\b/g, '\n$1')} /></div>
              <p className="px-5 py-4 text-[13.5px] leading-relaxed text-ink-2"><Inline text={c.explanation} /></p>
              {topic && <Link to={topicHref(topic.id)} className="flex items-center gap-2 border-t border-line px-5 py-3 text-[13px] font-medium text-accent-ink hover:bg-surface-2/60"><BookOpen size={14} /> Revise: {topic.title}</Link>}
            </motion.div>
          )}
        </div>

        {/* workbench */}
        <div className="min-w-0">
          <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
              <span className="text-[13px] font-semibold text-ink">Your query</span>
              <span className="text-[11.5px] text-ink-3">SQLite in your browser</span>
              <div className="ml-auto flex items-center gap-1.5">
                <button onClick={() => { setCode(c.starter); setResult(null); setVerdict(null); setError(null) }} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-surface-2"><RotateCcw size={13} /> Reset</button>
                <Button size="sm" variant="secondary" onClick={() => run(false)} disabled={!!busy}>{busy === 'run' ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} />} Run</Button>
                <Button size="sm" variant="primary" onClick={() => run(true)} disabled={!!busy}>{busy === 'check' ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Check answer <span className="hidden gap-0.5 opacity-75 sm:flex"><Kbd>Ctrl</Kbd><Kbd>↵</Kbd></span></Button>
              </div>
            </header>
            <SqlEditor value={code} onChange={setCode} onRun={() => run(true)} minRows={8} label="Challenge SQL editor" />
            <AnimatePresence>
              {verdict && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden" role="status">
                  <div className={cx('flex items-start gap-3 border-t px-4 py-3', verdict.ok ? 'border-accent/30 bg-accent-soft text-accent-ink' : 'border-rose/30 bg-rose-soft text-rose-ink')}>
                    {verdict.ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <XCircle size={18} className="mt-0.5 shrink-0" />}
                    <div className="flex-1 text-[13.5px]"><div className="font-semibold">{verdict.ok ? 'Correct — your result matches the expected output.' : 'Not quite yet'}</div>{!verdict.ok && <div className="mt-0.5">{verdict.reason}</div>}</div>
                    {verdict.ok && next && <Button size="sm" variant="primary" onClick={() => nav(`/practice/challenge/${next.id}`)}>Next challenge <ArrowRight size={14} /></Button>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <ResultPanel result={result} error={error} empty={<><b className="text-ink-2">Run</b> shows your result. <b className="text-ink-2">Check answer</b> also compares it with the expected result.</>} />
            <SchemaBrowser dataset={c.dataset} tables={c.tables} />
          </section>

          {expected && verdict && !verdict.ok && (
            <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="border-b border-line px-4 py-2.5 text-[13px] font-semibold text-ink">Expected result <span className="font-normal text-ink-3">· {expected.rows.length} rows</span></div>
              <DataTable columns={expected.columns} rows={expected.rows} maxHeight={260} />
            </section>
          )}

          <div className="mt-6 flex justify-between">
            {prev ? <Link to={`/practice/challenge/${prev.id}`} className="flex items-center gap-1.5 text-[13.5px] font-medium text-ink-2 hover:text-ink"><ArrowLeft size={14} /> {prev.title}</Link> : <span />}
            {next && <Link to={`/practice/challenge/${next.id}`} className="flex items-center gap-1.5 text-[13.5px] font-medium text-ink-2 hover:text-ink">{next.title} <ArrowRight size={14} /></Link>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Quizzes ---------------- */

function QuizHub({ quizzes }: { quizzes: Quiz[] }) {
  const [results] = useQuizResults()
  const groups = useMemo(() => {
    const m = new Map<string, Quiz[]>()
    quizzes.forEach((q) => m.set(q.module, [...(m.get(q.module) ?? []), q]))
    return [...m.entries()].sort((a, b) => (getModule(a[0])?.order ?? 0) - (getModule(b[0])?.order ?? 0))
  }, [quizzes])
  const card = (key: string, title: string, sub: string, count: number) => {
    const r = results[key]
    return (
      <Link key={key} to={`/practice/quiz/${encodeURIComponent(key)}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card">
        <ProgressRing value={r ? r.correct / r.total : 0} size={50} label={r ? <span className="text-[11.5px] font-semibold">{r.correct}/{r.total}</span> : <span className="text-[11px] text-ink-3">—</span>} />
        <div className="min-w-0 flex-1"><div className="text-[15.5px] font-semibold text-ink">{title}</div><div className="mt-0.5 text-[12.5px] text-ink-3">{count} questions · {sub}</div></div>
        <ChevronRight size={16} className="text-ink-3 transition group-hover:translate-x-0.5" />
      </Link>
    )
  }
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {card('all', 'Mixed interview quiz', results.all ? 'best of your last attempt' : 'questions from every module', quizzes.length)}
      {groups.map(([m, qs]) => card(m, getModule(m)?.title ?? m, results[m] ? 'last attempt shown' : 'not attempted yet', qs.length))}
    </div>
  )
}

export function QuizPage() {
  const key = decodeURIComponent(useParams().key ?? '')
  const data = usePractice()
  if (!data) return <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-6 py-20 text-ink-3"><Loader2 className="animate-spin" size={16} /> Loading quiz…</div>
  const qs = key === 'all' ? data.quizzes : data.quizzes.filter((q) => q.module === key)
  if (!qs.length) return <NotFound what="quiz" />
  return <QuizRunner key={key} quizKey={key} title={key === 'all' ? 'Mixed interview quiz' : getModule(key)?.title ?? key} questions={qs} />
}

function QuizRunner({ quizKey, title, questions }: { quizKey: string; title: string; questions: Quiz[] }) {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null))
  const [finished, setFinished] = useState(false)
  const [, setResults] = useQuizResults()
  const q = questions[i]
  const picked = answers[i]
  const correct = answers.filter((a, k) => a === questions[k].answer).length

  const pick = (o: number) => { if (picked !== null) return; setAnswers((a) => a.map((x, k) => (k === i ? o : x))) }
  const finish = () => { setFinished(true); setResults((r) => ({ ...r, [quizKey]: { correct, total: questions.length, at: Date.now() } })) }
  const restart = () => { setAnswers(questions.map(() => null)); setI(0); setFinished(false) }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished || (e.target as HTMLElement).closest('input,textarea')) return
      const n = Number(e.key)
      if (n >= 1 && n <= q.options.length) pick(n - 1)
      if (e.key === 'Enter' && picked !== null) { if (i < questions.length - 1) setI(i + 1); else finish() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="mx-auto max-w-[760px] px-5 pb-16 pt-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-ink-3">
        <Link to="/practice?tab=quizzes" className="hover:text-ink">Quizzes</Link><ChevronRight size={13} /><span className="text-ink-2">{title}</span>
      </nav>
      {finished ? (
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <div className="flex justify-center"><ProgressRing value={correct / questions.length} size={96} stroke={7} label={<span className="text-[20px] font-bold">{Math.round((correct / questions.length) * 100)}%</span>} /></div>
          <h1 className="mt-4 text-[1.5rem] font-semibold text-ink">{correct} of {questions.length} correct</h1>
          <p className="mt-1 text-[14px] text-ink-3">{correct === questions.length ? 'Perfect score — you are interview-ready on this module.' : correct / questions.length >= 0.7 ? 'Good work. Review the ones you missed below.' : 'Worth another read of the lessons — then try again.'}</p>
          <div className="mt-5 flex justify-center gap-2"><Button variant="primary" onClick={restart}><RotateCcw size={15} /> Try again</Button><Link to="/practice?tab=quizzes" className="inline-flex h-10 items-center rounded-xl border border-line px-4 text-[14px] font-medium text-ink-2 hover:text-ink">All quizzes</Link></div>
          <ol className="mt-8 space-y-2 text-left">
            {questions.map((qq, k) => (
              <li key={qq.id}>
                <button onClick={() => { setFinished(false); setI(k) }} className="flex w-full items-start gap-3 rounded-xl border border-line px-4 py-3 text-left hover:bg-surface-2/60">
                  {answers[k] === qq.answer ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-accent" /> : <XCircle size={17} className="mt-0.5 shrink-0 text-rose" />}
                  <span className="text-[14px] text-ink-2"><Inline text={qq.question} /></span>
                </button>
              </li>
            ))}
          </ol>
        </motion.div>
      ) : (
        <>
          <div className="mt-5 flex items-center gap-3">
            <div className="flex flex-1 gap-1" aria-hidden>
              {questions.map((qq, k) => <button key={k} tabIndex={-1} onClick={() => setI(k)} className={cx('h-1.5 flex-1 rounded-full transition', k === i ? 'bg-ink' : answers[k] === null ? 'bg-surface-3' : answers[k] === qq.answer ? 'bg-accent' : 'bg-rose')} />)}
            </div>
            <span className="text-[12.5px] tabular-nums text-ink-3">{i + 1} / {questions.length}</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="mt-6 rounded-2xl border border-line bg-surface p-6 shadow-card">
              <div className="flex items-center gap-2"><DifficultyBadge level={q.difficulty as 'beginner'} /><span className="text-[12px] text-ink-3">{getModule(q.module)?.title}</span></div>
              <h1 className="mt-3 text-[1.25rem] font-semibold leading-snug text-ink"><Inline text={q.question} /></h1>
              {q.code && <div className="mt-4 overflow-hidden rounded-xl border border-code-line bg-code text-code-text"><CodeLines code={q.code} numbered={false} /></div>}
              <div className="mt-5 space-y-2" role="radiogroup" aria-label="Answer options">
                {q.options.map((o, k) => {
                  const state = picked === null ? 'idle' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim'
                  return (
                    <button key={k} role="radio" aria-checked={picked === k} onClick={() => pick(k)} disabled={picked !== null}
                      className={cx('flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[14.5px] transition',
                        state === 'idle' && 'border-line bg-surface hover:border-line-strong hover:bg-surface-2/60',
                        state === 'right' && 'border-accent bg-accent-soft text-accent-ink',
                        state === 'wrong' && 'border-rose bg-rose-soft text-rose-ink',
                        state === 'dim' && 'border-line opacity-55')}>
                      <span className={cx('mono flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[12px]', state === 'idle' ? 'border-line text-ink-3' : 'border-current')}>{state === 'right' ? <Check size={13} /> : state === 'wrong' ? <X size={13} /> : k + 1}</span>
                      <span className="flex-1"><Inline text={o} /></span>
                    </button>
                  )
                })}
              </div>
              <AnimatePresence>
                {picked !== null && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
                    <div className="mt-5 rounded-xl bg-surface-2 px-4 py-3 text-[14px] leading-relaxed text-ink-2">
                      <div className={cx('mb-1 font-semibold', picked === q.answer ? 'text-accent-ink' : 'text-rose-ink')}>{picked === q.answer ? 'Correct' : 'Not quite'}</div>
                      <Inline text={q.explanation} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
          <div className="mt-5 flex items-center justify-between">
            <Button variant="ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}><ArrowLeft size={15} /> Previous</Button>
            <span className="hidden text-[12px] text-ink-3 sm:block">Keys <Kbd>1</Kbd>–<Kbd>4</Kbd> answer · <Kbd>↵</Kbd> next</span>
            {i < questions.length - 1
              ? <Button variant="primary" onClick={() => setI(i + 1)} disabled={picked === null}>Next <ArrowRight size={15} /></Button>
              : <Button variant="primary" onClick={finish} disabled={answers.some((a) => a === null)}>See results <Trophy size={15} /></Button>}
          </div>
        </>
      )}
    </div>
  )
}

/* ---------------- Assignments ---------------- */

export function AssignmentPage() {
  const { id } = useParams()
  const data = usePractice()
  if (!data) return <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-6 py-20 text-ink-3"><Loader2 className="animate-spin" size={16} /> Loading assignment…</div>
  const a = data.assignments.find((x) => x.id === id)
  if (!a) return <NotFound what="assignment" />
  return <AssignmentView a={a} />
}

function AssignmentView({ a }: { a: Assignment }) {
  const [checks, setChecks] = useAssignmentChecks()
  const mine = checks[a.id] ?? []
  const toggle = (k: number) => setChecks((c) => ({ ...c, [a.id]: mine.includes(k) ? mine.filter((x) => x !== k) : [...mine, k] }))
  const pct = mine.length / a.checklist.length
  return (
    <div className="mx-auto max-w-[860px] px-5 pb-16 pt-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-ink-3">
        <Link to="/practice?tab=assignments" className="hover:text-ink">Assignments</Link><ChevronRight size={13} /><span className="text-ink-2">{a.title}</span>
      </nav>
      <header className="mt-5 flex items-start gap-5">
        <div className="flex-1">
          <DifficultyBadge level={a.difficulty} />
          <h1 className="mt-3 text-[2rem] font-[700] tracking-[-0.03em] text-ink">{a.title}</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{a.scenario}</p>
        </div>
        <ProgressRing value={pct} size={72} stroke={6} />
      </header>
      <Section icon={<ClipboardList size={16} />} title="What to build">
        <ol className="space-y-2">
          {a.deliverables.map((d, k) => <li key={k} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2"><span className="mono mt-0.5 text-[12px] font-bold text-accent-ink">{String(k + 1).padStart(2, '0')}</span><Inline text={d} /></li>)}
        </ol>
      </Section>
      <Section icon={<ListChecks size={16} />} title="Self-review checklist" aside={`${mine.length}/${a.checklist.length} done · saved in this browser`}>
        <div className="space-y-1.5">
          {a.checklist.map((item, k) => (
            <label key={k} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition', mine.includes(k) ? 'border-accent/30 bg-accent-soft/60' : 'border-line hover:bg-surface-2/60')}>
              <input type="checkbox" checked={mine.includes(k)} onChange={() => toggle(k)} className="mt-0.5 h-4 w-4 accent-[var(--accent)]" />
              <span className={cx('text-[14px] leading-relaxed', mine.includes(k) ? 'text-ink-2 line-through decoration-ink-3/40' : 'text-ink')}><Inline text={item} /></span>
            </label>
          ))}
        </div>
        {pct === 1 && <div className="mt-4 flex items-center gap-2 rounded-xl bg-accent-soft px-4 py-3 text-[14px] font-medium text-accent-ink"><Trophy size={16} /> Every check passes — this is portfolio-ready. Put it on GitHub with a README.</div>}
      </Section>
      <Section icon={<BookOpen size={16} />} title="Lessons to revise first">
        <div className="grid gap-2 sm:grid-cols-2">
          {a.topics.map((t) => getTopicMeta(t)).filter(Boolean).map((t) => (
            <Link key={t!.id} to={topicHref(t!.id)} className="rounded-xl border border-line bg-surface px-4 py-3 transition hover:border-line-strong">
              <div className="text-[14px] font-semibold text-ink">{t!.title}</div><div className="text-[12.5px] text-ink-3">{getModule(t!.moduleId)?.title}</div>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  )
}

function Section({ icon, title, aside, children }: { icon: ReactNode; title: string; aside?: string; children: ReactNode }) {
  return (
    <section className="mt-8 rounded-2xl border border-line bg-surface p-6 shadow-soft">
      <div className="mb-4 flex items-center gap-2"><span className="text-accent-ink">{icon}</span><h2 className="text-[16px] font-semibold text-ink">{title}</h2>{aside && <span className="ml-auto text-[12px] text-ink-3">{aside}</span>}</div>
      {children}
    </section>
  )
}
