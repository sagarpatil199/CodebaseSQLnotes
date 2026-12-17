import { AnimatePresence, motion } from 'motion/react'
import { DiagramFrame, StepControls } from './Frame'
import { usePlayer } from './usePlayer'
import { cx } from '../ui/primitives'

const EMP = [
  { name: 'Ravi', department: 'Management', salary: 150000 },
  { name: 'Aarav', department: 'IT', salary: 90000 },
  { name: 'Priya', department: 'HR', salary: 60000 },
  { name: 'Rohan', department: 'IT', salary: 75000 },
  { name: 'Sneha', department: 'IT', salary: 90000 },
  { name: 'Kavya', department: 'Finance', salary: 70000 },
  { name: 'Imran', department: 'Finance', salary: 95000 },
  { name: 'Neha', department: 'HR', salary: 55000 },
]

// Written order of the clauses, with the logical step number each one runs at.
const CLAUSES = [
  { key: 'select', text: 'SELECT department, AVG(salary) AS avg_salary', order: 5 },
  { key: 'from', text: 'FROM   emp', order: 1 },
  { key: 'where', text: 'WHERE  salary > 55000', order: 2 },
  { key: 'group', text: 'GROUP  BY department', order: 3 },
  { key: 'having', text: 'HAVING COUNT(*) >= 2', order: 4 },
  { key: 'order', text: 'ORDER  BY avg_salary DESC', order: 6 },
  { key: 'limit', text: 'LIMIT  1;', order: 7 },
]

const STEPS = [
  { key: 'from', title: 'FROM — load the rows', text: 'The database starts with every row of emp. Nothing has been filtered or calculated yet.' },
  { key: 'where', title: 'WHERE — filter rows', text: 'Neha (55,000) fails salary > 55000 and is removed. WHERE sees individual rows only — it cannot see avg_salary, which does not exist yet.' },
  { key: 'group', title: 'GROUP BY — form groups', text: 'The 7 remaining rows are collected into one group per department.' },
  { key: 'having', title: 'HAVING — filter groups', text: 'Groups with fewer than 2 rows (Management, HR) are removed. HAVING can use aggregates because groups now exist.' },
  { key: 'select', title: 'SELECT — compute columns', text: 'AVG(salary) is calculated per group and the alias avg_salary is created here — that is why WHERE could not use it.' },
  { key: 'order', title: 'ORDER BY — sort', text: 'Results are sorted by avg_salary. ORDER BY runs after SELECT, so it can use the alias.' },
  { key: 'limit', title: 'LIMIT / FETCH — keep the first rows', text: 'Only the first row of the sorted result is returned: IT, average 85,000.' },
]

type Row = { name: string; department: string; salary: number }
const fmt = (n: number) => n.toLocaleString('en-IN')

function stateAt(step: number) {
  const where = step >= 2 ? EMP.filter((e) => e.salary > 55000) : EMP
  const groups = new Map<string, Row[]>()
  where.forEach((e) => groups.set(e.department, [...(groups.get(e.department) ?? []), e]))
  let g = [...groups.entries()].map(([dept, rows]) => ({ dept, rows }))
  if (step >= 4) g = g.filter((x) => x.rows.length >= 2)
  let res = g.map((x) => ({ dept: x.dept, avg: x.rows.reduce((s, r) => s + r.salary, 0) / x.rows.length }))
  if (step >= 6) res = [...res].sort((a, b) => b.avg - a.avg)
  if (step >= 7) res = res.slice(0, 1)
  return { where, groups: g, res }
}

export default function QueryOrder() {
  const p = usePlayer(STEPS.length, 1700)
  const s = stateAt(p.step)
  const cur = STEPS[p.step - 1]
  return (
    <DiagramFrame title="Written order vs execution order" hint="Play or step through the 7 stages">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">The query, as written</div>
          <div className="mono overflow-x-auto rounded-xl border border-code-line bg-code py-2 text-[12.8px] leading-7">
            {CLAUSES.map((c) => {
              const active = cur?.key === c.key
              const done = p.step >= c.order
              return (
                <div key={c.key} className={cx('flex items-center gap-3 px-3 transition-colors duration-300', active && 'bg-code-hover')}>
                  <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold transition', active ? 'bg-accent text-[#04201b]' : done ? 'bg-code-muted/30 text-code-text' : 'bg-code-hover text-code-muted')}>{c.order}</span>
                  <span className={cx('whitespace-pre transition', active ? 'text-code-text font-semibold' : done ? 'text-code-text/75' : 'text-code-muted')}>{c.text}</span>
                </div>
              )
            })}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={p.step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
              <div className="text-[14px] font-semibold text-ink">{cur ? `${p.step}. ${cur.title}` : 'Press Play'}</div>
              <div className="mt-1 text-[13.5px] leading-relaxed text-ink-2">{cur ? cur.text : 'The badges show the order in which each clause actually runs. Notice that SELECT is step 5, not step 1.'}</div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="min-h-[300px] rounded-xl border border-line bg-surface-2/50 p-3">
          <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Intermediate result</div>
          {p.step < 3 && (
            <div className="space-y-1">
              {EMP.map((e) => {
                const out = p.step >= 2 && e.salary <= 55000
                return (
                  <motion.div layout key={e.name} animate={{ opacity: p.step === 0 ? 0.35 : out ? 0.3 : 1 }} className={cx('mono flex justify-between rounded-lg border px-3 py-1 text-[12.5px]', out ? 'border-rose/40 bg-rose-soft text-rose-ink line-through' : 'border-line bg-surface text-ink-2')}>
                    <span>{e.name}</span><span className="text-ink-3">{e.department}</span><span className="tabular-nums">{fmt(e.salary)}</span>
                  </motion.div>
                )
              })}
            </div>
          )}
          {p.step >= 3 && p.step < 5 && (
            <div className="grid grid-cols-2 gap-2">
              {stateAt(3).groups.map((g) => {
                const out = p.step >= 4 && g.rows.length < 2
                return (
                  <motion.div layout key={g.dept} animate={{ opacity: out ? 0.35 : 1 }} className={cx('rounded-lg border p-2', out ? 'border-rose/40 bg-rose-soft' : 'border-line bg-surface')}>
                    <div className="flex justify-between text-[12px] font-semibold text-ink"><span>{g.dept}</span><span className="text-ink-3">{g.rows.length} row{g.rows.length > 1 ? 's' : ''}</span></div>
                    {g.rows.map((r) => <div key={r.name} className="mono text-[11.5px] text-ink-3">{r.name} · {fmt(r.salary)}</div>)}
                  </motion.div>
                )
              })}
            </div>
          )}
          {p.step >= 5 && (
            <table className="mono w-full overflow-hidden rounded-lg border border-line bg-surface text-[12.5px]">
              <thead><tr className="bg-surface-2 text-left text-ink-3"><th className="px-3 py-1.5">department</th><th className="px-3 py-1.5 text-right">avg_salary</th></tr></thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {s.res.map((r) => (
                    <motion.tr layout key={r.dept} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-t border-line">
                      <td className="px-3 py-1.5 text-ink">{r.dept}</td><td className="px-3 py-1.5 text-right tabular-nums text-ink">{fmt(r.avg)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="mt-4"><StepControls step={p.step} max={STEPS.length} onStep={p.setStep} playing={p.playing} onPlay={p.toggle} onReset={p.reset} /></div>
    </DiagramFrame>
  )
}
