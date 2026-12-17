import { useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import { DiagramFrame, Segmented } from './Frame'
import { cx } from '../ui/primitives'

const EMP = [
  { name: 'Ravi', dept: 'Management', salary: 150000 },
  { name: 'Aarav', dept: 'IT', salary: 90000 },
  { name: 'Priya', dept: 'HR', salary: 60000 },
  { name: 'Rohan', dept: 'IT', salary: 75000 },
  { name: 'Sneha', dept: 'IT', salary: 90000 },
  { name: 'Kavya', dept: 'Finance', salary: 70000 },
  { name: 'Imran', dept: 'Finance', salary: 95000 },
  { name: 'Neha', dept: 'HR', salary: 55000 },
]
const DEPTS = ['IT', 'Finance', 'HR', 'Management']
const COLORS: Record<string, string> = { IT: 'var(--blue)', Finance: 'var(--accent)', HR: 'var(--violet)', Management: 'var(--amber)' }
type Agg = 'COUNT' | 'SUM' | 'AVG' | 'MAX'
const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')

function aggregate(agg: Agg, xs: number[]) {
  if (agg === 'COUNT') return xs.length
  if (agg === 'SUM') return xs.reduce((a, b) => a + b, 0)
  if (agg === 'AVG') return xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.max(...xs)
}

export default function GroupBy() {
  const [grouped, setGrouped] = useState(false)
  const [agg, setAgg] = useState<Agg>('COUNT')
  const [having, setHaving] = useState(0)
  const values = DEPTS.map((d) => aggregate(agg, EMP.filter((e) => e.dept === d).map((e) => e.salary)))
  const max = agg === 'COUNT' ? 3 : Math.max(...values)
  const threshold = (max * having) / 100
  const thrLabel = agg === 'COUNT' ? Math.round(threshold).toString() : fmt(threshold)

  return (
    <DiagramFrame
      title="GROUP BY collects rows into buckets"
      hint="Group the rows, pick an aggregate, drag HAVING"
      footer={grouped
        ? <>SQL: <code className="inline-code">SELECT department, {agg}({agg === 'COUNT' ? '*' : 'salary'}) FROM emp GROUP BY department{having > 0 ? ` HAVING ${agg}(${agg === 'COUNT' ? '*' : 'salary'}) >= ${agg === 'COUNT' ? Math.round(threshold) : Math.round(threshold)}` : ''};</code> — one result row per group; HAVING removes whole groups.</>
        : <>Before grouping there are 8 separate rows. Press <b className="text-ink">GROUP BY department</b> to collect them.</>}
    >
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setGrouped(!grouped)} className="h-9 rounded-lg bg-ink px-4 text-[13px] font-semibold text-bg transition hover:opacity-90">
          {grouped ? 'Ungroup rows' : 'GROUP BY department'}
        </button>
        {grouped && <Segmented label="Aggregate" value={agg} onChange={setAgg} options={(['COUNT', 'SUM', 'AVG', 'MAX'] as Agg[]).map((a) => ({ value: a, label: `${a}()` }))} />}
      </div>
      <LayoutGroup>
        {!grouped ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EMP.map((e) => <Chip key={e.name} e={e} />)}
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEPTS.map((d, i) => {
              const out = values[i] < threshold
              return (
                <motion.div layout key={d} animate={{ opacity: out ? 0.4 : 1 }} className={cx('rounded-xl border p-2.5', out ? 'border-dashed border-rose/50 bg-rose-soft/50' : 'border-line bg-surface-2/60')}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12.5px] font-bold" style={{ color: COLORS[d] }}>{d}</span>
                    {out && <span className="text-[10.5px] font-bold uppercase text-rose-ink">removed by HAVING</span>}
                  </div>
                  <div className="space-y-1">{EMP.filter((e) => e.dept === d).map((e) => <Chip key={e.name} e={e} />)}</div>
                  <motion.div key={agg} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 flex items-baseline justify-between border-t border-line pt-2">
                    <span className="mono text-[11px] text-ink-3">{agg}()</span>
                    <span className="mono text-[15px] font-bold tabular-nums text-ink">{agg === 'COUNT' ? values[i] : fmt(values[i])}</span>
                  </motion.div>
                </motion.div>
              )
            })}
          </div>
        )}
      </LayoutGroup>
      {grouped && (
        <label className="mt-4 flex flex-wrap items-center gap-3 text-[13px] text-ink-2">
          <span className="mono font-semibold text-ink">HAVING {agg}() ≥</span>
          <input type="range" min={0} max={100} value={having} onChange={(e) => setHaving(+e.target.value)} className="w-48 accent-[var(--accent)]" aria-label="HAVING threshold" />
          <span className="mono tabular-nums text-ink">{having === 0 ? 'off' : thrLabel}</span>
        </label>
      )}
    </DiagramFrame>
  )
}

function Chip({ e }: { e: (typeof EMP)[number] }) {
  return (
    <motion.div layoutId={e.name} transition={{ type: 'spring', stiffness: 380, damping: 32 }} className="flex items-center justify-between rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12.5px] shadow-soft">
      <span className="flex items-center gap-2 text-ink"><span className="h-2 w-2 rounded-full" style={{ background: COLORS[e.dept] }} />{e.name}</span>
      <span className="mono tabular-nums text-ink-3">{fmt(e.salary)}</span>
    </motion.div>
  )
}
