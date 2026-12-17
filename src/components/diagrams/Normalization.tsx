import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { DiagramFrame, Segmented } from './Frame'
import { cx } from '../ui/primitives'

const BIG = [
  { txn: 1, cust: 'C1', name: 'Aarav', city: 'Mumbai', card: '4417', type: 'Platinum', limit: '5,00,000', amount: '2,500', merchant: 'Amazon' },
  { txn: 2, cust: 'C1', name: 'Aarav', city: 'Mumbai', card: '4417', type: 'Platinum', limit: '5,00,000', amount: '800', merchant: 'Swiggy' },
  { txn: 3, cust: 'C1', name: 'Aarav', city: 'Mumbai', card: '5521', type: 'Gold', limit: '2,00,000', amount: '1,200', merchant: 'DMart' },
  { txn: 4, cust: 'C2', name: 'Priya', city: 'Pune', card: '6071', type: 'Classic', limit: '75,000', amount: '3,000', merchant: 'Croma' },
]
const COLS = [
  { k: 'txn', label: 'txn_id', group: 't' }, { k: 'cust', label: 'customer_id', group: 'c' }, { k: 'name', label: 'customer_name', group: 'c' },
  { k: 'city', label: 'city', group: 'c' }, { k: 'card', label: 'card_no', group: 'k' }, { k: 'type', label: 'card_type', group: 'k' },
  { k: 'limit', label: 'card_limit', group: 'k' }, { k: 'amount', label: 'amount', group: 't' }, { k: 'merchant', label: 'merchant', group: 't' },
] as const
const GROUP_COLOR = { c: 'var(--violet)', k: 'var(--blue)', t: 'var(--accent)' }
type Stage = 'big' | 'anomalies' | 'normal' | 'denormal'
type Anomaly = 'update' | 'insert' | 'delete'
const ANOMALY: Record<Anomaly, string> = {
  update: 'Aarav moves to Pune: the city is stored 3 times, so 3 rows must change. Miss one and the data contradicts itself.',
  insert: 'A new customer, Kavya, has no transaction yet. txn_id is the key, so there is no row to put her in.',
  delete: "Deleting Priya's only transaction also deletes the only record of Priya and her card.",
}

export default function Normalization() {
  const [stage, setStage] = useState<Stage>('big')
  const [anom, setAnom] = useState<Anomaly>('update')
  return (
    <DiagramFrame
      title="From one big table to 3NF — and back for reports"
      hint="Walk through the four stages"
      footer={
        stage === 'big' ? <>Colours show which <b className="text-ink">entity</b> each column really describes: <span style={{ color: GROUP_COLOR.c }}>customer</span>, <span style={{ color: GROUP_COLOR.k }}>card</span> or <span style={{ color: GROUP_COLOR.t }}>transaction</span>. Three subjects in one table is the root problem.</>
        : stage === 'anomalies' ? <>{ANOMALY[anom]}</>
        : stage === 'normal' ? <>Each fact lives in exactly one place. Aarav's city is one cell; a customer can exist with no transactions; deleting a transaction never deletes a customer.</>
        : <>For a read-heavy report you can join the tables back (or store a denormalized reporting table / materialized view). Repetition is acceptable here because the report is read-only and rebuilt from the normalized source.</>
      }
    >
      <Segmented label="Stage" value={stage} onChange={setStage} options={[
        { value: 'big', label: '1 · One big table' }, { value: 'anomalies', label: '2 · Anomalies' },
        { value: 'normal', label: '3 · Normalized (3NF)' }, { value: 'denormal', label: '4 · Denormalized report' },
      ]} />
      {stage === 'anomalies' && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(['update', 'insert', 'delete'] as Anomaly[]).map((a) => (
            <button key={a} onClick={() => setAnom(a)} className={cx('h-8 rounded-lg border px-3 text-[12.5px] font-semibold capitalize transition', anom === a ? 'border-rose/50 bg-rose-soft text-rose-ink' : 'border-line bg-surface text-ink-2')}>{a} anomaly</button>
          ))}
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={stage === 'normal' ? 'n' : 'b'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="mt-4">
          {stage !== 'normal' ? <BigTable stage={stage} anom={anom} /> : <Split />}
        </motion.div>
      </AnimatePresence>
    </DiagramFrame>
  )
}

function BigTable({ stage, anom }: { stage: Stage; anom: Anomaly }) {
  const rows = stage === 'anomalies' && anom === 'insert' ? [...BIG, null] : BIG
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      {stage === 'denormal' && <div className="mono border-b border-line bg-code px-4 py-2 text-[12px] text-code-text">SELECT t.txn_id, c.customer_id, c.name, c.city, k.card_no, … FROM transactions t JOIN credit_cards k … JOIN customers c …</div>}
      <table className="mono w-full min-w-[720px] text-[12px]">
        <thead>
          <tr className="bg-surface-2">{COLS.map((c) => <th key={c.k} className="border-b border-line px-2.5 py-2 text-left font-semibold" style={{ color: GROUP_COLOR[c.group] }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            if (!r) return (
              <tr key="new" className="bg-rose-soft">
                {COLS.map((c) => <td key={c.k} className="border-t border-rose/30 px-2.5 py-1.5 text-rose-ink">{c.k === 'txn' ? '??' : c.k === 'name' ? 'Kavya' : c.k === 'cust' ? 'C3' : c.k === 'city' ? 'Chennai' : '—'}</td>)}
              </tr>
            )
            const deleted = stage === 'anomalies' && anom === 'delete' && r.cust === 'C2'
            return (
              <tr key={i} className={cx('border-t border-line', deleted && 'bg-rose-soft line-through decoration-rose')}>
                {COLS.map((c) => {
                  const repeated = (c.group === 'c' && r.cust === 'C1' && i > 0) || (c.group === 'k' && r.card === '4417' && i > 0)
                  const hot = stage === 'anomalies' && anom === 'update' && c.k === 'city' && r.cust === 'C1'
                  return (
                    <td key={c.k} className={cx('px-2.5 py-1.5 transition-colors', hot ? 'bg-rose-soft font-bold text-rose-ink' : repeated && stage === 'big' ? 'bg-amber-soft text-amber-ink' : 'text-ink-2')}>
                      {hot ? 'Mumbai → Pune' : (r as Record<string, string | number>)[c.k]}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
      {stage === 'big' && <div className="border-t border-line bg-amber-soft/50 px-3 py-1.5 text-[12px] text-amber-ink">Highlighted cells repeat data that is already stored in an earlier row.</div>}
    </div>
  )
}

function Split() {
  const tables = [
    { name: 'customers', color: GROUP_COLOR.c, cols: ['customer_id PK', 'name', 'city'], rows: [['C1', 'Aarav', 'Mumbai'], ['C2', 'Priya', 'Pune']] },
    { name: 'credit_cards', color: GROUP_COLOR.k, cols: ['card_no PK', 'customer_id FK', 'card_type', 'card_limit'], rows: [['4417', 'C1', 'Platinum', '5,00,000'], ['5521', 'C1', 'Gold', '2,00,000'], ['6071', 'C2', 'Classic', '75,000']] },
    { name: 'transactions', color: GROUP_COLOR.t, cols: ['txn_id PK', 'card_no FK', 'amount', 'merchant'], rows: [['1', '4417', '2,500', 'Amazon'], ['2', '4417', '800', 'Swiggy'], ['3', '5521', '1,200', 'DMart'], ['4', '6071', '3,000', 'Croma']] },
  ]
  return (
    <div className="grid gap-3 lg:grid-cols-[0.8fr_1.1fr_1.1fr]">
      {tables.map((t, ti) => (
        <motion.div key={t.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: ti * 0.12 }} className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="mono flex items-center gap-2 border-b border-line px-3 py-2 text-[12px] font-bold" style={{ color: t.color }}><span className="h-2 w-2 rounded-full" style={{ background: t.color }} />{t.name}</div>
          <div className="overflow-x-auto">
            <table className="mono w-full text-[11.5px]">
              <thead><tr>{t.cols.map((c) => <th key={c} className="whitespace-nowrap px-2.5 py-1.5 text-left font-semibold text-ink-3">{c.replace(/ (PK|FK)$/, '')}{/ (PK|FK)$/.test(c) && <span className="ml-1 text-[9.5px] text-amber-ink">{c.slice(-2)}</span>}</th>)}</tr></thead>
              <tbody>{t.rows.map((r, i) => <tr key={i} className="border-t border-line/70">{r.map((v, j) => <td key={j} className={cx('whitespace-nowrap px-2.5 py-1.5', t.name === 'customers' && v === 'Mumbai' ? 'bg-accent-soft font-bold text-accent-ink' : 'text-ink-2')}>{v}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
