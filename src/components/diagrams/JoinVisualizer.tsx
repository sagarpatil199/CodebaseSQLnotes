import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DiagramFrame, Segmented, StepControls } from './Frame'
import { usePlayer } from './usePlayer'
import { Venn, type Regions } from './venn'
import { cx } from '../ui/primitives'

const CUSTOMERS = [
  { id: 1, name: 'Alice' },
  { id: 2, name: 'Bob' },
  { id: 3, name: 'John' },
]
const ORDERS = [
  { id: 101, customer: 1, product: 'Laptop' },
  { id: 102, customer: 2, product: 'Phone' },
  { id: 103, customer: 4, product: 'Tablet' },
]

type JoinType = 'inner' | 'left' | 'right' | 'full' | 'anti' | 'cross'
type Pair = { l: number | null; r: number | null }

const INFO: Record<JoinType, { sql: string; regions: Regions; explain: string }> = {
  inner: { sql: 'INNER JOIN orders o ON o.customer_id = c.customer_id', regions: { left: false, both: true, right: false }, explain: 'Each customer row is compared with every order. Only pairs whose customer_id matches survive — John and order 103 have no partner, so they are dropped.' },
  left: { sql: 'LEFT JOIN orders o ON o.customer_id = c.customer_id', regions: { left: true, both: true, right: false }, explain: 'Every customer is kept. Where no order matches (John), the order columns are filled with NULL. Order 103 is still dropped.' },
  right: { sql: 'RIGHT JOIN orders o ON o.customer_id = c.customer_id', regions: { left: false, both: true, right: true }, explain: 'Every order is kept. Order 103 points to customer 4, who does not exist, so the customer columns are NULL.' },
  full: { sql: 'FULL JOIN orders o ON o.customer_id = c.customer_id', regions: { left: true, both: true, right: true }, explain: 'Matches first, then unmatched rows from both sides with NULLs — useful for reconciling two data sources.' },
  anti: { sql: 'LEFT JOIN orders o ON o.customer_id = c.customer_id\nWHERE  o.order_id IS NULL', regions: { left: true, both: false, right: false }, explain: 'A LEFT JOIN, then keep only rows where the order side is NULL: customers who never ordered.' },
  cross: { sql: 'CROSS JOIN orders o', regions: { left: false, both: false, right: false }, explain: 'No ON condition: every customer is paired with every order — 3 × 3 = 9 rows.' },
}

function compute(type: JoinType): Pair[] {
  const out: Pair[] = []
  if (type === 'cross') {
    CUSTOMERS.forEach((_, l) => ORDERS.forEach((_, r) => out.push({ l, r })))
    return out
  }
  const matchedR = new Set<number>()
  CUSTOMERS.forEach((c, l) => {
    const ms = ORDERS.map((o, r) => (o.customer === c.id ? r : -1)).filter((r) => r >= 0)
    ms.forEach((r) => matchedR.add(r))
    if (type === 'anti') { if (!ms.length) out.push({ l, r: null }); return }
    if (ms.length) ms.forEach((r) => out.push({ l, r }))
    else if (type === 'left' || type === 'full') out.push({ l, r: null })
  })
  if (type === 'right' || type === 'full') ORDERS.forEach((_, r) => { if (!matchedR.has(r)) out.push({ l: null, r }) })
  return out
}

const ROW = 40, HEAD = 36, LW = 170, RW = 196, GAP = 92

export default function JoinVisualizer() {
  const [type, setType] = useState<JoinType>('inner')
  const pairs = useMemo(() => compute(type), [type])
  const p = usePlayer(pairs.length, 850)
  useEffect(() => { p.playFrom0() }, [type]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = pairs.slice(0, p.step)
  const current = p.step > 0 ? pairs[p.step - 1] : null
  const y = (i: number) => HEAD + i * ROW + ROW / 2
  const width = LW + GAP + RW
  const height = HEAD + ROW * 3 + 8

  return (
    <DiagramFrame
      title="How a join matches rows"
      hint="Pick a join type, then play or step"
      footer={<><b className="text-ink">What happened: </b>{INFO[type].explain}</>}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Join type"
          value={type}
          onChange={setType}
          options={[
            { value: 'inner', label: 'INNER' }, { value: 'left', label: 'LEFT' }, { value: 'right', label: 'RIGHT' },
            { value: 'full', label: 'FULL' }, { value: 'anti', label: 'LEFT ANTI' }, { value: 'cross', label: 'CROSS' },
          ]}
        />
        <Venn regions={INFO[type].regions} cross={type === 'cross'} size={120} />
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="relative mx-auto" style={{ width, height }}>
          {/* tables */}
          <MiniTable x={0} w={LW} title="customers" cols={['customer_id', 'name']} rows={CUSTOMERS.map((c) => [c.id, c.name])}
            active={(i) => current?.l === i} dim={(i) => p.step >= pairs.length && !pairs.some((q) => q.l === i)} />
          <MiniTable x={LW + GAP} w={RW} title="orders" cols={['order_id', 'customer_id', 'product']} rows={ORDERS.map((o) => [o.id, o.customer, o.product])}
            active={(i) => current?.r === i} dim={(i) => p.step >= pairs.length && !pairs.some((q) => q.r === i)} />
          {/* connectors */}
          <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden>
            <AnimatePresence>
              {shown.map((q, i) => {
                const isCur = i === p.step - 1
                const x1 = LW, x2 = LW + GAP
                if (q.l !== null && q.r !== null)
                  return (
                    <motion.path key={`${type}-${i}`} d={`M${x1} ${y(q.l)} C ${x1 + GAP / 2} ${y(q.l)}, ${x2 - GAP / 2} ${y(q.r)}, ${x2} ${y(q.r)}`}
                      fill="none" stroke="var(--accent)" strokeWidth={isCur ? 2.5 : 1.5} strokeOpacity={isCur ? 1 : 0.45}
                      initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} />
                  )
                const fromLeft = q.l !== null
                const yy = y((fromLeft ? q.l : q.r)!)
                return (
                  <motion.g key={`${type}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <line x1={fromLeft ? x1 : x2} y1={yy} x2={fromLeft ? x1 + 34 : x2 - 34} y2={yy} stroke="var(--amber)" strokeWidth={isCur ? 2.5 : 1.5} strokeDasharray="4 3" />
                    <text x={fromLeft ? x1 + 38 : x2 - 38} y={yy + 4} fontSize={11} fontWeight={600} fill="var(--amber-ink)" textAnchor={fromLeft ? 'start' : 'end'} fontFamily="var(--font-mono)">NULL</text>
                  </motion.g>
                )
              })}
            </AnimatePresence>
          </svg>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <pre className="mono overflow-x-auto rounded-xl border border-code-line bg-code px-4 py-3 text-[12.5px] leading-6 text-code-text">
          <span className="hljs-keyword">SELECT</span> c.name, o.order_id, o.product{'\n'}<span className="hljs-keyword">FROM</span>   customers c{'\n'}{INFO[type].sql}<span className="text-code-muted">;</span>
        </pre>
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="flex items-center justify-between border-b border-line bg-surface-2 px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-ink-3">
            <span>Result</span><span className="tabular-nums">{shown.length} / {pairs.length} rows</span>
          </div>
          <table className="mono w-full text-[12.5px]">
            <thead><tr className="text-left text-ink-3">{['name', 'order_id', 'product'].map((h) => <th key={h} className="px-3 py-1.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
                {shown.map((q, i) => (
                  <motion.tr key={`${type}-${i}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={cx('border-t border-line/70', i === p.step - 1 && 'bg-accent-soft')}>
                    <Cell v={q.l !== null ? CUSTOMERS[q.l].name : null} />
                    <Cell v={q.r !== null ? ORDERS[q.r].id : null} />
                    <Cell v={q.r !== null ? ORDERS[q.r].product : null} />
                  </motion.tr>
                ))}
              </AnimatePresence>
              {!shown.length && <tr><td colSpan={3} className="px-3 py-2 text-ink-3">Press Play to build the result row by row.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-4"><StepControls step={p.step} max={pairs.length} onStep={p.setStep} playing={p.playing} onPlay={p.toggle} onReset={p.reset} /></div>
    </DiagramFrame>
  )
}

function Cell({ v }: { v: string | number | null }) {
  return <td className={cx('px-3 py-1.5', v === null ? 'italic text-amber-ink' : 'text-ink')}>{v === null ? 'NULL' : v}</td>
}

function MiniTable({ x, w, title, cols, rows, active, dim }: { x: number; w: number; title: string; cols: string[]; rows: (string | number)[][]; active: (i: number) => boolean; dim: (i: number) => boolean }) {
  return (
    <div className="absolute top-0 overflow-hidden rounded-xl border border-line bg-surface shadow-soft" style={{ left: x, width: w }}>
      <div className="mono flex items-center border-b border-line bg-surface-2 px-3 text-[11.5px] font-bold text-ink-2" style={{ height: HEAD }}>{title}</div>
      {rows.map((r, i) => (
        <div key={i} className={cx('mono flex items-center gap-3 border-b border-line/60 px-3 text-[12.5px] transition-colors duration-300 last:border-0', active(i) ? 'bg-accent-soft text-ink' : 'text-ink-2', dim(i) && 'opacity-35 line-through decoration-ink-3/60')} style={{ height: ROW }}>
          {r.map((v, j) => <span key={j} className={cx(j === 0 && 'w-10 text-ink-3', j === 1 && cols.length === 3 && 'w-8 text-ink-3')}>{v}</span>)}
        </div>
      ))}
    </div>
  )
}
