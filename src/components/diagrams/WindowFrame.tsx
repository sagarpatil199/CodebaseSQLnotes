import { useState } from 'react'
import { motion } from 'motion/react'
import { DiagramFrame, Segmented } from './Frame'
import { cx } from '../ui/primitives'

const DATA = [
  { month: 'Jul', spend: 62353 }, { month: 'Aug', spend: 58858 }, { month: 'Sep', spend: 33883 },
  { month: 'Oct', spend: 7124 }, { month: 'Nov', spend: 235289 }, { month: 'Dec', spend: 32618 },
]
type Mode = 'running' | 'moving3' | 'whole' | 'lag'
const MODES: Record<Mode, { label: string; sql: string; frame: (i: number) => [number, number]; calc: (i: number) => number | null; explain: string }> = {
  running: { label: 'Running total', sql: 'SUM(spend) OVER (ORDER BY month_start\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)', frame: (i) => [0, i], calc: (i) => DATA.slice(0, i + 1).reduce((s, d) => s + d.spend, 0), explain: 'The frame starts at the first row and grows by one row each month.' },
  moving3: { label: '3-month moving sum', sql: 'SUM(spend) OVER (ORDER BY month_start\n    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)', frame: (i) => [Math.max(0, i - 2), i], calc: (i) => DATA.slice(Math.max(0, i - 2), i + 1).reduce((s, d) => s + d.spend, 0), explain: 'The frame is the current row plus the two before it — it slides down the table. The first two rows have a shorter frame.' },
  whole: { label: 'Whole partition', sql: 'SUM(spend) OVER ()', frame: () => [0, DATA.length - 1], calc: () => DATA.reduce((s, d) => s + d.spend, 0), explain: 'An empty OVER () makes every row see the whole result — useful for "% of total".' },
  lag: { label: 'LAG (previous row)', sql: 'LAG(spend) OVER (ORDER BY month_start)', frame: (i) => (i === 0 ? [-1, -1] : [i - 1, i - 1]), calc: (i) => (i === 0 ? null : DATA[i - 1].spend), explain: 'LAG reads one row back. The first row has no previous row, so it gets NULL.' },
}
const fmt = (n: number | null) => (n === null ? 'NULL' : n.toLocaleString('en-IN'))

export default function WindowFrame() {
  const [mode, setMode] = useState<Mode>('moving3')
  const [cur, setCur] = useState(3)
  const m = MODES[mode]
  const [a, b] = m.frame(cur)
  return (
    <DiagramFrame title="Window frames: which rows does the function see?" hint="Pick a frame, then move the current row" footer={<>{m.explain} Unlike GROUP BY, every row stays in the result.</>}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Window" value={mode} onChange={setMode} options={(Object.keys(MODES) as Mode[]).map((k) => ({ value: k, label: MODES[k].label }))} />
        <label className="flex items-center gap-2 text-[12.5px] text-ink-2">Current row
          <input type="range" min={0} max={DATA.length - 1} value={cur} onChange={(e) => setCur(+e.target.value)} className="w-36 accent-[var(--accent)]" aria-label="Current row" />
          <span className="mono w-8 font-semibold text-ink">{DATA[cur].month}</span>
        </label>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative overflow-hidden rounded-xl border border-line">
          <table className="mono w-full text-[12.8px]">
            <thead><tr className="bg-surface-2 text-left text-[11.5px] text-ink-3"><th className="px-3 py-2">month</th><th className="px-3 py-2 text-right">spend</th><th className="px-3 py-2 text-right">result</th></tr></thead>
            <tbody>
              {DATA.map((d, i) => {
                const inFrame = i >= a && i <= b
                return (
                  <tr key={d.month} onClick={() => setCur(i)} className={cx('cursor-pointer border-t border-line transition-colors duration-300', i === cur ? 'bg-accent-soft' : inFrame ? 'bg-amber-soft' : 'hover:bg-surface-2')}>
                    <td className="px-3 py-2 text-ink">{d.month}{i === cur && <span className="ml-2 rounded bg-accent px-1.5 py-px font-sans text-[10px] font-bold text-on-accent">CURRENT</span>}</td>
                    <td className={cx('px-3 py-2 text-right tabular-nums', inFrame ? 'font-semibold text-amber-ink' : 'text-ink-2')}>{fmt(d.spend)}</td>
                    <td className={cx('px-3 py-2 text-right tabular-nums', i === cur ? 'font-bold text-ink' : 'text-ink-3')}>{fmt(m.calc(i))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-3">
          <pre className="mono overflow-x-auto rounded-xl border border-code-line bg-code px-4 py-3 text-[12.3px] leading-6 text-code-text">{m.sql}</pre>
          <motion.div key={mode + cur} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-line bg-surface-2 px-4 py-3">
            <div className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-3">For {DATA[cur].month}</div>
            <div className="mono mt-1 text-[13px] leading-relaxed text-ink-2">
              {a < 0 ? 'no previous row → NULL' : mode === 'lag' ? `previous row (${DATA[a].month}) = ${fmt(DATA[a].spend)}` : DATA.slice(a, b + 1).map((d) => fmt(d.spend)).join(' + ')}
            </div>
            <div className="mono mt-2 text-[20px] font-bold tabular-nums text-ink">= {fmt(m.calc(cur))}</div>
          </motion.div>
          <div className="flex items-center gap-4 text-[12px] text-ink-3">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-accent-soft ring-1 ring-accent/40" /> current row</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-soft ring-1 ring-amber/40" /> rows in the frame</span>
          </div>
        </div>
      </div>
    </DiagramFrame>
  )
}
