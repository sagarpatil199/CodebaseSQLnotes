import { useState } from 'react'
import { motion } from 'motion/react'
import { DiagramFrame } from './Frame'
import { cx } from '../ui/primitives'

type TV = 'TRUE' | 'FALSE' | 'UNKNOWN'
const EXPRS = [
  { label: "department = 'IT'", fn: (v: string | null): TV => (v === null ? 'UNKNOWN' : v === 'IT' ? 'TRUE' : 'FALSE') },
  { label: "department <> 'IT'", fn: (v: string | null): TV => (v === null ? 'UNKNOWN' : v !== 'IT' ? 'TRUE' : 'FALSE') },
  { label: "NOT (department = 'IT')", fn: (v: string | null): TV => (v === null ? 'UNKNOWN' : v === 'IT' ? 'FALSE' : 'TRUE') },
  { label: 'department = NULL', fn: (): TV => 'UNKNOWN' },
  { label: 'department IS NULL', fn: (v: string | null): TV => (v === null ? 'TRUE' : 'FALSE') },
  { label: "department IN ('HR', NULL)", fn: (v: string | null): TV => (v === 'HR' ? 'TRUE' : 'UNKNOWN') },
  { label: "department NOT IN ('HR', NULL)", fn: (v: string | null): TV => (v === 'HR' ? 'FALSE' : 'UNKNOWN') },
  { label: "COALESCE(department, 'none') <> 'IT'", fn: (v: string | null): TV => ((v ?? 'none') !== 'IT' ? 'TRUE' : 'FALSE') },
]
const ROWS: { name: string; dept: string | null }[] = [
  { name: 'Aarav', dept: 'IT' }, { name: 'Priya', dept: 'HR' }, { name: 'Sneha', dept: 'Finance' }, { name: 'Kavya', dept: null },
]
const TONE: Record<TV, string> = { TRUE: 'bg-accent-soft text-accent-ink border-accent/30', FALSE: 'bg-surface-2 text-ink-3 border-line', UNKNOWN: 'bg-amber-soft text-amber-ink border-amber/40' }
const and = (a: TV, b: TV): TV => (a === 'FALSE' || b === 'FALSE' ? 'FALSE' : a === 'TRUE' && b === 'TRUE' ? 'TRUE' : 'UNKNOWN')
const or = (a: TV, b: TV): TV => (a === 'TRUE' || b === 'TRUE' ? 'TRUE' : a === 'FALSE' && b === 'FALSE' ? 'FALSE' : 'UNKNOWN')
const TVS: TV[] = ['TRUE', 'FALSE', 'UNKNOWN']

export default function NullLogic() {
  const [ei, setEi] = useState(1)
  const [cell, setCell] = useState<[number, number] | null>([0, 2])
  const e = EXPRS[ei]
  return (
    <DiagramFrame title="Three-valued logic: TRUE, FALSE, UNKNOWN" hint="Choose a condition, hover the truth tables">
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">WHERE …</div>
          <div className="flex flex-wrap gap-1.5">
            {EXPRS.map((x, i) => (
              <button key={i} onClick={() => setEi(i)} className={cx('mono rounded-lg border px-2.5 py-1.5 text-[12px] transition', i === ei ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-2 hover:border-line-strong')}>{x.label}</button>
            ))}
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-line">
            {ROWS.map((r) => {
              const v = e.fn(r.dept)
              const kept = v === 'TRUE'
              return (
                <div key={r.name} className="flex items-center gap-3 border-b border-line/70 px-3 py-2 last:border-0">
                  <span className="w-16 text-[13px] font-medium text-ink">{r.name}</span>
                  <span className={cx('mono w-24 text-[12.5px]', r.dept === null ? 'italic text-amber-ink' : 'text-ink-2')}>{r.dept ?? 'NULL'}</span>
                  <motion.span key={ei + r.name} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cx('mono rounded-md border px-2 py-0.5 text-[11.5px] font-bold', TONE[v])}>{v}</motion.span>
                  <span className={cx('ml-auto text-[12px] font-semibold', kept ? 'text-accent-ink' : 'text-ink-3')}>{kept ? '✓ row returned' : 'row filtered out'}</span>
                </div>
              )
            })}
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-2">WHERE keeps a row only when the condition is <b className="text-accent-ink">TRUE</b>. Any comparison with NULL is <b className="text-amber-ink">UNKNOWN</b>, so Kavya disappears from both <code className="inline-code">= 'IT'</code> and <code className="inline-code">{"<> 'IT'"}</code> — and a NULL inside <code className="inline-code">NOT IN</code> removes every row.</p>
        </div>
        <div className="space-y-4">
          {[{ op: 'AND', f: and }, { op: 'OR', f: or }].map((t) => (
            <table key={t.op} className="mono w-full border-separate border-spacing-1 text-[11.5px]" onMouseLeave={() => setCell(null)}>
              <thead><tr><th className="text-left text-ink-3">{t.op}</th>{TVS.map((c) => <th key={c} className="text-ink-3">{c}</th>)}</tr></thead>
              <tbody>
                {TVS.map((a, i) => (
                  <tr key={a}>
                    <th className="text-left text-ink-3">{a}</th>
                    {TVS.map((b, j) => {
                      const hot = cell?.[0] === i && cell?.[1] === j
                      return <td key={b} onMouseEnter={() => setCell([i, j])} className={cx('rounded-md border px-1 py-1.5 text-center font-bold transition', TONE[t.f(a, b)], hot && 'ring-2 ring-ink')}>{t.f(a, b)}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
          <div className="rounded-lg bg-surface-2 px-3 py-2 text-[12.5px] text-ink-2"><b className="text-ink">NOT</b>: TRUE ↔ FALSE, and <span className="mono">NOT UNKNOWN</span> is still UNKNOWN.</div>
        </div>
      </div>
    </DiagramFrame>
  )
}
