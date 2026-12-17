import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Search } from 'lucide-react'
import { DiagramFrame } from './Frame'
import { cx } from '../ui/primitives'

// 48 customer ids stored in insertion order (a heap), and the same ids in a B-tree.
const N = 48
const IDS = Array.from({ length: N }, (_, i) => 1000 + i * 7)
const HEAP = (() => { const a = [...IDS]; let s = 7; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]] } return a })()
const LEAF = 6
const leaves = Array.from({ length: N / LEAF }, (_, i) => IDS.slice(i * LEAF, i * LEAF + LEAF))
const branches = [leaves.slice(0, 4), leaves.slice(4, 8)]
const fmt = (n: number) => n.toLocaleString('en-IN')

export default function IndexSearch() {
  const [target, setTarget] = useState(IDS[37])
  const [scanPos, setScanPos] = useState(-1)
  const [seekLevel, setSeekLevel] = useState(-1)
  const [rows, setRows] = useState(6)
  const found = HEAP.indexOf(target)
  const leafIdx = leaves.findIndex((l) => l.includes(target))
  const branchIdx = leafIdx < 4 ? 0 : 1

  useEffect(() => {
    if (scanPos < 0 || scanPos >= found) return
    const t = setTimeout(() => setScanPos((p) => p + 1), 55)
    return () => clearTimeout(t)
  }, [scanPos, found])
  useEffect(() => {
    if (seekLevel < 0 || seekLevel >= 3) return
    const t = setTimeout(() => setSeekLevel((l) => l + 1), 520)
    return () => clearTimeout(t)
  }, [seekLevel])

  const run = () => { setScanPos(0); setSeekLevel(0) }
  const scale = useMemo(() => {
    const n = 10 ** rows
    return { n, scan: n, seek: Math.max(2, Math.ceil(Math.log(n) / Math.log(300))) }
  }, [rows])

  return (
    <DiagramFrame title="Finding one row: full scan vs index seek" hint="Pick an id and press Search"
      footer={<>Without an index the database must check rows one by one until it finds the value (and keep going if the column is not unique). A B-tree index is sorted, so each level narrows the search — a few page reads even for millions of rows. That is why <b className="text-ink">WHERE YEAR(order_date) = 2026</b> hurts: the function hides the column from the sorted index.</>}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-[13px] text-ink-2">
          <span className="mono">WHERE customer_id =</span>
          <select value={target} onChange={(e) => { setTarget(+e.target.value); setScanPos(-1); setSeekLevel(-1) }} className="mono h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink">
            {IDS.map((id) => <option key={id} value={id}>{id}</option>)}
          </select>
        </label>
        <button onClick={run} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-[13px] font-semibold text-bg"><Search size={14} /> Search</button>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-line bg-surface-2/50 p-4">
          <div className="flex items-baseline justify-between"><span className="text-[13.5px] font-semibold text-ink">Table scan (no index)</span><span className="mono text-[12px] text-rose-ink">{scanPos < 0 ? 0 : Math.min(scanPos, found) + 1} rows checked</span></div>
          <div className="mt-3 grid grid-cols-8 gap-1">
            {HEAP.map((id, i) => {
              const checked = scanPos >= 0 && i <= Math.min(scanPos, found)
              const hit = checked && i === found && scanPos >= found
              return <div key={id} className={cx('mono rounded px-0.5 py-1 text-center text-[10px] transition-colors duration-150', hit ? 'bg-accent font-bold text-on-accent' : checked ? 'bg-rose-soft text-rose-ink' : 'bg-surface text-ink-3')}>{id}</div>
            })}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface-2/50 p-4">
          <div className="flex items-baseline justify-between"><span className="text-[13.5px] font-semibold text-ink">B-tree index seek</span><span className="mono text-[12px] text-accent-ink">{seekLevel < 0 ? 0 : Math.min(seekLevel + 1, 3)} pages read</span></div>
          <div className="mt-3 space-y-3">
            <Level active={seekLevel >= 0} label="root">
              <Node on={seekLevel >= 0} keys={[`< ${leaves[4][0]}`, `≥ ${leaves[4][0]}`]} pick={seekLevel >= 0 ? branchIdx : -1} />
            </Level>
            <Level active={seekLevel >= 1} label="branch">
              {branches.map((b, bi) => <Node key={bi} on={seekLevel >= 1 && bi === branchIdx} keys={b.map((l) => `${l[0]}+`)} pick={seekLevel >= 1 && bi === branchIdx ? leafIdx % 4 : -1} />)}
            </Level>
            <Level active={seekLevel >= 2} label="leaf">
              <div className="grid grid-cols-4 gap-1">
                {leaves.map((l, li) => (
                  <div key={li} className={cx('mono rounded border px-1 py-1 text-[9.5px] leading-tight transition', seekLevel >= 2 && li === leafIdx ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-surface text-ink-3')}>
                    {l.map((v) => <span key={v} className={cx('mr-1 inline-block', seekLevel >= 2 && v === target && 'rounded bg-accent px-0.5 font-bold text-on-accent')}>{v}</span>)}
                  </div>
                ))}
              </div>
            </Level>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-line p-4">
        <label className="flex flex-wrap items-center gap-3 text-[13px] text-ink-2">
          Table size <input type="range" min={3} max={9} value={rows} onChange={(e) => setRows(+e.target.value)} className="w-48 accent-[var(--accent)]" aria-label="Table size" />
          <span className="mono font-semibold text-ink">{fmt(scale.n)} rows</span>
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Bar label="Full scan (worst case)" value={scale.scan} max={scale.scan} tone="rose" />
          <Bar label="Index seek (≈ levels of a B-tree with ~300 keys per page)" value={scale.seek} max={scale.scan} tone="accent" />
        </div>
        <div className="mt-2 text-[11.5px] text-ink-3">Bars use a logarithmic scale — on a linear scale the index bar would be invisible.</div>
      </div>
    </DiagramFrame>
  )
}

function Level({ label, active, children }: { label: string; active: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cx('w-12 text-[11px] font-semibold uppercase tracking-wide', active ? 'text-accent-ink' : 'text-ink-3')}>{label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap justify-center gap-2">{children}</div>
    </div>
  )
}
function Node({ keys, on, pick }: { keys: string[]; on: boolean; pick: number }) {
  return (
    <motion.div animate={{ scale: on ? 1.03 : 1 }} className={cx('flex overflow-hidden rounded-md border text-[10.5px]', on ? 'border-accent' : 'border-line')}>
      {keys.map((k, i) => <span key={i} className={cx('mono border-r border-line px-1 py-1 last:border-0', i === pick ? 'bg-accent font-bold text-on-accent' : on ? 'bg-accent-soft text-ink' : 'bg-surface text-ink-3')}>{k}</span>)}
    </motion.div>
  )
}
function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: 'rose' | 'accent' }) {
  const pct = Math.max(1.5, (Math.log10(value + 1) / Math.log10(max + 1)) * 100)
  return (
    <div>
      <div className="flex justify-between text-[12px] text-ink-3"><span>{label}</span><span className="mono font-semibold text-ink">{fmt(value)} {tone === 'accent' ? 'pages' : 'rows'}</span></div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface-3"><motion.div animate={{ width: `${pct}%` }} className={cx('h-full rounded-full', tone === 'rose' ? 'bg-rose' : 'bg-accent')} /></div>
    </div>
  )
}
