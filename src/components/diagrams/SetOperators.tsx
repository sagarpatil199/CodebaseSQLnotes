import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DiagramFrame, Segmented } from './Frame'
import { Venn, type Regions } from './venn'
import { cx } from '../ui/primitives'

const A = ['Alice', 'Bob', 'John']
const B = ['Bob', 'John', 'Mary']
type Op = 'union' | 'unionall' | 'intersect' | 'except'

const OPS: Record<Op, { label: string; regions: Regions; text: string; result: { name: string; from: 'A' | 'B' | 'both'; dup?: boolean }[] }> = {
  union: { label: 'UNION', regions: { left: true, both: true, right: true }, text: 'Rows from both queries, duplicates removed. Bob and John appear once.', result: [{ name: 'Alice', from: 'A' }, { name: 'Bob', from: 'both' }, { name: 'John', from: 'both' }, { name: 'Mary', from: 'B' }] },
  unionall: { label: 'UNION ALL', regions: { left: true, both: true, right: true }, text: 'Rows from both queries, duplicates kept. No duplicate check, so it is the fastest.', result: [{ name: 'Alice', from: 'A' }, { name: 'Bob', from: 'A' }, { name: 'John', from: 'A' }, { name: 'Bob', from: 'B', dup: true }, { name: 'John', from: 'B', dup: true }, { name: 'Mary', from: 'B' }] },
  intersect: { label: 'INTERSECT', regions: { left: false, both: true, right: false }, text: 'Only rows returned by both queries.', result: [{ name: 'Bob', from: 'both' }, { name: 'John', from: 'both' }] },
  except: { label: 'EXCEPT / MINUS', regions: { left: true, both: false, right: false }, text: 'Rows of query A that are not in query B. Swap the queries and the answer changes (Mary).', result: [{ name: 'Alice', from: 'A' }] },
}

export default function SetOperators() {
  const [op, setOp] = useState<Op>('union')
  const o = OPS[op]
  return (
    <DiagramFrame title="Set operators combine results vertically" hint="Switch the operator" footer={<><b className="text-ink">{o.label}: </b>{o.text}</>}>
      <Segmented label="Operator" value={op} onChange={setOp} options={(Object.keys(OPS) as Op[]).map((k) => ({ value: k, label: OPS[k].label }))} />
      <div className="mt-5 grid items-center gap-5 md:grid-cols-[1fr_auto_1fr]">
        <div className="grid grid-cols-2 gap-3">
          {[{ t: 'Query A', rows: A }, { t: 'Query B', rows: B }].map((q) => (
            <div key={q.t} className="rounded-xl border border-line bg-surface-2/60 p-3">
              <div className="mb-2 text-[11.5px] font-semibold uppercase tracking-wide text-ink-3">{q.t}</div>
              {q.rows.map((r) => <div key={r} className="mono mb-1 rounded-md border border-line bg-surface px-2.5 py-1 text-[12.5px] text-ink-2">{r}</div>)}
            </div>
          ))}
        </div>
        <Venn regions={o.regions} leftLabel="Query A" rightLabel="Query B" size={170} />
        <div className="rounded-xl border border-accent/30 bg-accent-soft/50 p-3">
          <div className="mb-2 flex justify-between text-[11.5px] font-semibold uppercase tracking-wide text-accent-ink"><span>Result</span><span className="tabular-nums">{o.result.length} rows</span></div>
          <AnimatePresence mode="popLayout">
            {o.result.map((r, i) => (
              <motion.div key={op + i} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.06 }}
                className={cx('mono mb-1 flex justify-between rounded-md border px-2.5 py-1 text-[12.5px]', r.dup ? 'border-amber/40 bg-amber-soft text-amber-ink' : 'border-line bg-surface text-ink')}>
                <span>{r.name}</span><span className="text-[11px] text-ink-3">{r.dup ? 'duplicate kept' : r.from === 'both' ? 'A and B' : `from ${r.from}`}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </DiagramFrame>
  )
}
