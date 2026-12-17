import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckCircle2, RotateCcw, Zap } from 'lucide-react'
import { DiagramFrame } from './Frame'
import { cx } from '../ui/primitives'

type Bal = { aarav: number; priya: number }
const START: Bal = { aarav: 25000, priya: 8000 }
type Phase = 'idle' | 'begun' | 'debited' | 'credited' | 'committed' | 'rolledback' | 'crashed'
const fmt = (n: number) => '₹' + n.toLocaleString('en-IN')

export default function TransactionFlow() {
  const [committed, setCommitted] = useState<Bal>(START)
  const [pending, setPending] = useState<Bal>(START)
  const [phase, setPhase] = useState<Phase>('idle')
  const [log, setLog] = useState<{ sql: string; note: string; tone?: 'ok' | 'bad' }[]>([])
  const add = (sql: string, note: string, tone?: 'ok' | 'bad') => setLog((l) => [...l, { sql, note, tone }])
  const inTx = phase === 'begun' || phase === 'debited' || phase === 'credited'

  const begin = () => { setPending(committed); setLog([]); setPhase('begun'); add('BEGIN;', 'Transaction started — changes are private until COMMIT.') }
  const debit = () => { setPending((p) => ({ ...p, aarav: p.aarav - 5000 })); setPhase('debited'); add("UPDATE accounts SET balance = balance - 5000 WHERE holder = 'Aarav';", 'Aarav debited inside the transaction.') }
  const credit = () => { setPending((p) => ({ ...p, priya: p.priya + 5000 })); setPhase('credited'); add("UPDATE accounts SET balance = balance + 5000 WHERE holder = 'Priya';", 'Priya credited inside the transaction.') }
  const commit = () => { setCommitted(pending); setPhase('committed'); add('COMMIT;', 'Both changes are now permanent and visible to everyone.', 'ok') }
  const rollback = (why = 'ROLLBACK;') => { setPending(committed); setPhase(why === 'ROLLBACK;' ? 'rolledback' : 'crashed'); add(why, why === 'ROLLBACK;' ? 'Every change since BEGIN was undone.' : 'The server failed mid-transaction. On restart the uncommitted work is rolled back automatically — no half transfer.', 'bad') }
  const reset = () => { setCommitted(START); setPending(START); setPhase('idle'); setLog([]) }

  const view = inTx ? pending : committed
  const total = view.aarav + view.priya
  const btn = 'h-9 rounded-lg border px-3 text-[12.5px] font-semibold transition disabled:opacity-35 disabled:pointer-events-none'
  return (
    <DiagramFrame
      title="A money transfer as one transaction"
      hint="Run the steps, then COMMIT, ROLLBACK or crash"
      footer={<>Atomicity means the transfer happens completely or not at all. Notice that <b className="text-ink">another session</b> (READ COMMITTED) keeps seeing the old balances until COMMIT, and the bank's total is never wrong after a crash.</>}
    >
      <div className="flex flex-wrap gap-1.5">
        <button className={cx(btn, 'border-ink bg-ink text-bg')} onClick={begin} disabled={inTx}>1 · BEGIN</button>
        <button className={cx(btn, 'border-line bg-surface text-ink')} onClick={debit} disabled={phase !== 'begun'}>2 · Debit Aarav ₹5,000</button>
        <button className={cx(btn, 'border-line bg-surface text-ink')} onClick={credit} disabled={phase !== 'debited'}>3 · Credit Priya ₹5,000</button>
        <button className={cx(btn, 'border-accent/40 bg-accent-soft text-accent-ink')} onClick={commit} disabled={phase !== 'credited'}><CheckCircle2 size={13} className="mr-1 inline" />COMMIT</button>
        <button className={cx(btn, 'border-amber/40 bg-amber-soft text-amber-ink')} onClick={() => rollback()} disabled={!inTx}><RotateCcw size={13} className="mr-1 inline" />ROLLBACK</button>
        <button className={cx(btn, 'border-rose/40 bg-rose-soft text-rose-ink')} onClick={() => rollback('-- server crash after the debit --')} disabled={phase !== 'debited'}><Zap size={13} className="mr-1 inline" />Crash after debit</button>
        <button className={cx(btn, 'border-transparent text-ink-3 hover:text-ink')} onClick={reset}>Reset</button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {[{ title: 'Your session', sub: inTx ? 'inside the transaction (uncommitted)' : 'no open transaction', bal: view, live: inTx },
          { title: 'Another session', sub: 'READ COMMITTED — sees committed data only', bal: committed, live: false }].map((s) => (
          <div key={s.title} className={cx('rounded-xl border p-4 transition', s.live ? 'border-amber/50 bg-amber-soft/40' : 'border-line bg-surface-2/50')}>
            <div className="flex items-baseline justify-between"><span className="text-[13.5px] font-semibold text-ink">{s.title}</span><span className="text-[11.5px] text-ink-3">{s.sub}</span></div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(['aarav', 'priya'] as const).map((k) => (
                <div key={k} className="rounded-lg border border-line bg-surface px-3 py-2.5">
                  <div className="text-[12px] text-ink-3">{k === 'aarav' ? 'Aarav' : 'Priya'}</div>
                  <motion.div key={s.bal[k]} initial={{ scale: 1.12, color: 'var(--accent)' }} animate={{ scale: 1, color: 'var(--text)' }} transition={{ duration: 0.5 }} className="mono text-[19px] font-bold tabular-nums">{fmt(s.bal[k])}</motion.div>
                </div>
              ))}
            </div>
            {s.title === 'Your session' && (
              <div className={cx('mt-3 text-[12px] font-medium', total === 33000 ? 'text-ink-3' : 'text-rose-ink')}>
                Total of both accounts: <span className="mono">{fmt(total)}</span>{total !== 33000 && ' — money is "in flight"; this must never be committed alone'}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-code-line bg-code">
        <div className="border-b border-code-line px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-code-muted">Statement log</div>
        <div className="mono min-h-[92px] px-4 py-2 text-[12.3px] leading-6">
          {!log.length && <div className="text-code-muted">-- press BEGIN to start</div>}
          <AnimatePresence initial={false}>
            {log.map((l, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
                <span className={cx(l.tone === 'ok' ? 'hljs-string' : l.tone === 'bad' ? 'hljs-variable' : 'hljs-keyword')}>{l.sql}</span>
                <span className="ml-3 font-sans text-[12px] text-code-muted">{l.note}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </DiagramFrame>
  )
}
