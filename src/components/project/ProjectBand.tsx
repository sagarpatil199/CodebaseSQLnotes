import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Check, ChevronRight } from 'lucide-react'
import type { TopicMeta } from '../../content/types'
import { getModule, topicHref, topicsOf } from '../../lib/content'
import { useCompleted } from '../../lib/progress'
import { DifficultyBadge, cx } from '../ui/primitives'
import { TopicFeatures } from '../ui/TopicRow'

export const PROJECT_MODULE = 'sql/credit-card-system-project'

/** Navy "bank" header shown only on the credit card project lessons. */
export function ProjectBand({ meta }: { meta: TopicMeta }) {
  const module = getModule(meta.moduleId)!
  const steps = topicsOf(module.id)
  const { isDone } = useCompleted()
  const current = steps.findIndex((s) => s.id === meta.id)
  const doneCount = steps.filter((s) => isDone(s.id)).length

  return (
    <header className="bank-band relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-2 to-navy text-ink shadow-card ring-1 ring-black/5 dark:ring-white/10">
      <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-accent/15 blur-3xl" aria-hidden />
      <div className="relative grid gap-6 p-6 sm:p-8 xl:grid-cols-[1fr_250px] xl:items-center">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[12.5px] text-ink-3">
            <Link to="/library" className="hover:text-ink">Library</Link><ChevronRight size={13} />
            <Link to={`/library#${module.slug}`} className="hover:text-ink">{module.title}</Link>
          </nav>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent/40 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent">
            CodeBase Bank · Step {current + 1} of {steps.length}
          </div>
          <h1 className="mt-3 text-[2rem] font-[720] leading-[1.1] tracking-[-0.03em] text-ink sm:text-[2.35rem]">{meta.title}</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-2">{meta.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><DifficultyBadge level={meta.difficulty} /><TopicFeatures t={meta} /></div>
        </div>
        <BankCard />
      </div>

      {/* step tracker: one stop per project lesson */}
      <nav aria-label="Project steps" className="relative border-t border-line bg-black/10 px-6 py-4 sm:px-8">
        <div className="mb-3 flex items-center justify-between text-[12px] text-ink-3">
          <span className="font-semibold uppercase tracking-[0.08em]">Project progress</span>
          <span className="tabular-nums">{doneCount}/{steps.length} completed</span>
        </div>
        <ol className="grid grid-cols-7 gap-1.5">
          {steps.map((s, i) => {
            const active = i === current
            const ok = isDone(s.id)
            return (
              <li key={s.id} className="min-w-0">
                <Link to={topicHref(s.id)} title={s.title} aria-current={active ? 'step' : undefined} className="group block">
                  <span className={cx('block h-1.5 rounded-full transition', ok ? 'bg-accent' : active ? 'bg-accent/60' : 'bg-white/15 group-hover:bg-white/30')} />
                  <span className={cx('mt-2 flex items-center gap-1 text-[11.5px] leading-tight', active ? 'font-semibold text-ink' : 'text-ink-3 group-hover:text-ink-2')}>
                    {ok ? <Check size={12} className="shrink-0 text-accent" /> : <span className="mono shrink-0 text-[10.5px]">{i + 1}</span>}
                    <span className="hidden truncate md:inline">{s.title.replace(/^(Project Brief and |Card |Indexing, Query Plans and )/, '')}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </nav>
    </header>
  )
}

/** Decorative card for the made-up CodeBase Bank. Shows only a masked number and a token, like the schema stores. */
function BankCard() {
  return (
    <div className="relative mx-auto hidden h-[160px] w-[250px] xl:block" aria-hidden>
      <div className="absolute left-5 top-5 h-[150px] w-[235px] rotate-[-8deg] rounded-2xl bg-gradient-to-br from-[#1c3b6b] to-[#0d1f3d] shadow-card ring-1 ring-white/10" />
      <motion.div initial={{ rotate: 6, y: 8, opacity: 0 }} animate={{ rotate: 3, y: 0, opacity: 1 }} transition={{ delay: 0.15, type: 'spring', stiffness: 120, damping: 16 }}
        className="absolute left-0 top-0 h-[152px] w-[240px] overflow-hidden rounded-2xl bg-gradient-to-br from-[#e9c977] via-[#c99a2e] to-[#8f6514] p-4 text-[#1a1406] shadow-float">
        <div className="absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/15" />
        <div className="absolute -bottom-16 -left-6 h-36 w-36 rounded-full bg-black/10" />
        <div className="relative flex items-start justify-between">
          <div><div className="text-[12px] font-bold tracking-wide">CodeBase Bank</div><div className="text-[9.5px] font-semibold uppercase tracking-[0.18em] opacity-70">Platinum</div></div>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity=".75"><path d="M8.5 8.5a5 5 0 0 1 0 7" /><path d="M12 6a8.5 8.5 0 0 1 0 12" /><path d="M15.5 3.5a12 12 0 0 1 0 17" /></svg>
        </div>
        <div className="relative mt-3 h-6 w-9 rounded-md bg-gradient-to-br from-[#f7e7b4] to-[#b38a2a] ring-1 ring-black/10">
          <div className="absolute inset-y-1 left-1/2 w-px bg-black/20" /><div className="absolute inset-x-1 top-1/2 h-px bg-black/20" />
        </div>
        <div className="mono relative mt-3 text-[14px] font-semibold tracking-[0.12em]">•••• •••• •••• 4417</div>
        <div className="relative mt-1.5 flex items-end justify-between text-[9.5px] font-semibold uppercase tracking-wide">
          <div><div className="opacity-60">Card holder</div><div className="text-[11px]">Aarav Mehta</div></div>
          <div className="text-right"><div className="opacity-60">Valid thru</div><div className="text-[11px]">11/29</div></div>
        </div>
      </motion.div>
    </div>
  )
}
