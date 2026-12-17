import { useState } from 'react'
import { DiagramFrame } from './Frame'
import { cx } from '../ui/primitives'

type Ent = { id: string; x: number; y: number; cols: { name: string; key?: 'PK' | 'FK' | 'UK' }[]; about: string }
const W = 190
const ENTS: Ent[] = [
  { id: 'customers', x: 20, y: 20, cols: [{ name: 'customer_id', key: 'PK' }, { name: 'full_name' }, { name: 'email', key: 'UK' }, { name: 'credit_score' }], about: 'One row per customer. email is an alternate key (UNIQUE).' },
  { id: 'credit_cards', x: 300, y: 20, cols: [{ name: 'card_id', key: 'PK' }, { name: 'customer_id', key: 'FK' }, { name: 'card_token', key: 'UK' }, { name: 'credit_limit' }, { name: 'card_status' }], about: 'Each card belongs to exactly one customer; a customer can hold many cards.' },
  { id: 'transactions', x: 300, y: 205, cols: [{ name: 'txn_id', key: 'PK' }, { name: 'card_id', key: 'FK' }, { name: 'txn_ts' }, { name: 'amount' }, { name: 'fraud_flag' }], about: 'Every swipe, refund and payment. Many transactions per card.' },
  { id: 'billing_statements', x: 20, y: 205, cols: [{ name: 'statement_id', key: 'PK' }, { name: 'card_id', key: 'FK' }, { name: 'cycle_end' }, { name: 'closing_balance' }, { name: 'statement_status' }], about: 'One statement per card per month. closing_balance is a deliberately stored snapshot.' },
]
const RELS = [
  { from: 'customers', to: 'credit_cards', label: 'owns', text: 'One customer → many credit cards (credit_cards.customer_id → customers.customer_id)' },
  { from: 'credit_cards', to: 'transactions', label: 'records', text: 'One card → many transactions (transactions.card_id → credit_cards.card_id)' },
  { from: 'credit_cards', to: 'billing_statements', label: 'billed in', text: 'One card → many monthly statements (billing_statements.card_id → credit_cards.card_id)' },
]
const H = (e: Ent) => 34 + e.cols.length * 24
const ent = (id: string) => ENTS.find((e) => e.id === id)!

function anchor(a: Ent, b: Ent): [number, number, number, number] {
  // connect nearest sides (horizontal or vertical)
  if (Math.abs(a.y - b.y) < 40) return [a.x + W, a.y + H(a) / 2, b.x, b.y + H(b) / 2].map(Number) as never
  if (Math.abs(a.x - b.x) < 40) return [a.x + W / 2, a.y + H(a), b.x + W / 2, b.y]
  return [a.x, a.y + H(a) - 30, b.x + W, b.y + 30]
}

export default function ErDiagram() {
  const [sel, setSel] = useState<string>('credit_cards')
  const related = (r: (typeof RELS)[number]) => r.from === sel || r.to === sel
  return (
    <DiagramFrame title="ER diagram: a credit-card system" hint="Click a table to see its relationships"
      footer={<><b className="text-ink">{sel}: </b>{ent(sel).about}<ul className="mt-1.5 space-y-0.5">{RELS.filter(related).map((r) => <li key={r.label} className="text-[12.5px]">↳ {r.text}</li>)}</ul></>}>
      <div className="overflow-x-auto">
        <svg viewBox="0 0 520 378" className="mx-auto block w-full min-w-[480px] max-w-[640px]" role="img" aria-label="Entity relationship diagram of customers, credit cards, transactions and billing statements">
          {RELS.map((r) => {
            const a = ent(r.from), b = ent(r.to)
            const [x1, y1, x2, y2] = anchor(a, b)
            const on = related(r)
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2
            // crow's foot at the "many" end (x2,y2)
            const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len
            const bx = x2 - ux * 14, by = y2 - uy * 14, px = -uy * 7, py = ux * 7
            const col = on ? 'var(--accent)' : 'var(--border-strong)'
            return (
              <g key={r.label}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={on ? 2 : 1.3} />
                <line x1={bx} y1={by} x2={x2 + px} y2={y2 + py} stroke={col} strokeWidth={on ? 2 : 1.3} />
                <line x1={bx} y1={by} x2={x2 - px} y2={y2 - py} stroke={col} strokeWidth={on ? 2 : 1.3} />
                <line x1={x1 + ux * 10 + px} y1={y1 + uy * 10 + py} x2={x1 + ux * 10 - px} y2={y1 + uy * 10 - py} stroke={col} strokeWidth={on ? 2 : 1.3} />
                <rect x={mx - 30} y={my - 10} width={60} height={20} rx={10} fill="var(--surface)" stroke={col} />
                <text x={mx} y={my + 4} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={on ? 'var(--accent-ink)' : 'var(--text-3)'} fontFamily="var(--font-sans)">{r.label}</text>
              </g>
            )
          })}
          {ENTS.map((e) => {
            const active = e.id === sel
            const linked = RELS.some((r) => related(r) && (r.from === e.id || r.to === e.id))
            return (
              <g key={e.id} onClick={() => setSel(e.id)} className="cursor-pointer" role="button" tabIndex={0} aria-label={`Select ${e.id}`} onKeyDown={(k) => k.key === 'Enter' && setSel(e.id)} opacity={active || linked ? 1 : 0.55}>
                <rect x={e.x} y={e.y} width={W} height={H(e)} rx={10} fill="var(--surface)" stroke={active ? 'var(--accent)' : 'var(--border-strong)'} strokeWidth={active ? 2 : 1} />
                <path d={`M${e.x} ${e.y + 10} a10 10 0 0 1 10 -10 h${W - 20} a10 10 0 0 1 10 10 v20 h-${W} z`} fill={active ? 'var(--accent-soft)' : 'var(--surface-2)'} />
                <text x={e.x + 12} y={e.y + 21} fontSize={12} fontWeight={700} fill="var(--text)" fontFamily="var(--font-mono)">{e.id}</text>
                {e.cols.map((c, i) => (
                  <g key={c.name}>
                    <text x={e.x + 12} y={e.y + 52 + i * 24} fontSize={11.5} fill="var(--text-2)" fontFamily="var(--font-mono)">{c.name}</text>
                    {c.key && <text x={e.x + W - 12} y={e.y + 52 + i * 24} textAnchor="end" fontSize={10} fontWeight={700} fill={c.key === 'PK' ? 'var(--amber-ink)' : c.key === 'FK' ? 'var(--blue-ink)' : 'var(--violet-ink)'} fontFamily="var(--font-sans)">{c.key}</text>}
                  </g>
                ))}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-4 text-[12px] text-ink-3">
        <span><b className="text-amber-ink">PK</b> primary key</span><span><b className="text-blue-ink">FK</b> foreign key</span><span><b className="text-violet-ink">UK</b> unique key</span>
        <span className={cx('flex items-center gap-1.5')}>
          <svg width="34" height="12" aria-hidden><line x1="2" y1="6" x2="32" y2="6" stroke="var(--text-3)" /><line x1="6" y1="1" x2="6" y2="11" stroke="var(--text-3)" /><line x1="24" y1="6" x2="32" y2="1" stroke="var(--text-3)" /><line x1="24" y1="6" x2="32" y2="11" stroke="var(--text-3)" /></svg>
          one-to-many (crow's foot = many)
        </span>
      </div>
    </DiagramFrame>
  )
}
