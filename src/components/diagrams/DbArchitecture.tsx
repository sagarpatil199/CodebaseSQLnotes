import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { AppWindow, Cpu, FileCode2, HardDrive, Layers, MemoryStick, Route } from 'lucide-react'
import { DiagramFrame } from './Frame'
import { cx } from '../ui/primitives'

const LAYERS = [
  { id: 'app', icon: AppWindow, name: 'Application', where: 'Your C# / Java / Python app', text: 'Sends SQL over a connection: SELECT * FROM customers WHERE city = \'Mumbai\'. It never touches data files directly.' },
  { id: 'parser', icon: FileCode2, name: 'Parser', where: 'DBMS · query processor', text: 'Checks syntax, resolves table and column names, and checks permissions. A typo or a missing table fails here.' },
  { id: 'optimizer', icon: Route, name: 'Optimizer', where: 'DBMS · query processor', text: 'Considers many ways to run the query (scan vs index seek, join order) using statistics, and picks the cheapest — the execution plan.' },
  { id: 'executor', icon: Cpu, name: 'Executor', where: 'DBMS · execution engine', text: 'Runs the plan step by step: reads rows, filters, joins, sorts, and builds the result.' },
  { id: 'buffer', icon: MemoryStick, name: 'Buffer cache', where: 'Memory (RAM)', text: 'Recently used data pages stay in memory. A page already in the cache is read without touching the disk — why a second run is often faster.' },
  { id: 'storage', icon: HardDrive, name: 'Storage', where: 'Data files + transaction log on disk', text: 'Tables and indexes live in data files; every change is first written to the transaction log so it can be recovered after a crash.' },
]

export default function DbArchitecture() {
  const [sel, setSel] = useState(1)
  const [packet, setPacket] = useState(-1)
  const [dir, setDir] = useState<'down' | 'up'>('down')
  useEffect(() => {
    if (packet < 0) return
    const t = setTimeout(() => {
      if (dir === 'down') { if (packet < LAYERS.length - 1) { setPacket(packet + 1); setSel(packet + 1) } else setDir('up') }
      else if (packet > 0) setPacket(packet - 1)
      else { setPacket(-1); setDir('down'); setSel(0) }
    }, dir === 'down' ? 900 : 260)
    return () => clearTimeout(t)
  }, [packet, dir])

  const L = LAYERS[sel]
  return (
    <DiagramFrame title="What happens when you run a query" hint="Send a query, or click any layer">
      <div className="grid gap-5 md:grid-cols-[1.1fr_1fr]">
        <div className="relative">
          <div className="absolute bottom-6 left-[26px] top-6 w-px bg-line" aria-hidden />
          {LAYERS.map((l, i) => {
            const Icon = l.icon
            const isDbms = i >= 1 && i <= 3
            const here = packet === i
            return (
              <div key={l.id} className="relative">
                {i === 1 && <div className="mb-1 ml-14 mt-2 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-3"><Layers size={11} /> DBMS</div>}
                <button
                  onClick={() => setSel(i)}
                  className={cx('relative mb-2 flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition', sel === i ? 'border-accent bg-accent-soft shadow-soft' : 'border-line bg-surface hover:border-line-strong', isDbms && 'ml-0')}
                >
                  <span className={cx('relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', sel === i ? 'bg-accent text-on-accent' : 'bg-surface-2 text-ink-2')}><Icon size={16} /></span>
                  <span>
                    <span className="block text-[13.5px] font-semibold text-ink">{l.name}</span>
                    <span className="block text-[11.5px] text-ink-3">{l.where}</span>
                  </span>
                  {here && (
                    <motion.span layoutId="packet" className={cx('mono ml-auto rounded-md px-2 py-0.5 text-[10.5px] font-bold', dir === 'down' ? 'bg-ink text-bg' : 'bg-accent text-on-accent')}>
                      {dir === 'down' ? (i === 0 ? 'SQL' : i === 3 ? 'plan' : i >= 4 ? 'page?' : 'SQL') : 'rows'}
                    </motion.span>
                  )}
                </button>
              </div>
            )
          })}
        </div>
        <div className="flex flex-col">
          <button onClick={() => { setDir('down'); setPacket(0); setSel(0) }} disabled={packet >= 0} className="h-10 self-start rounded-lg bg-ink px-4 text-[13px] font-semibold text-bg transition disabled:opacity-50">
            {packet >= 0 ? (dir === 'down' ? 'Query travelling…' : 'Result returning…') : 'Send a query'}
          </button>
          <motion.div key={sel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex-1 rounded-xl border border-line bg-surface-2/60 p-4">
            <div className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent-ink">Layer {sel + 1} of {LAYERS.length}</div>
            <div className="mt-1 text-[18px] font-semibold text-ink">{L.name}</div>
            <div className="text-[12.5px] text-ink-3">{L.where}</div>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-2">{L.text}</p>
          </motion.div>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">SQL is declarative: you describe <i>what</i> you want; the optimizer decides <i>how</i> to get it.</p>
        </div>
      </div>
    </DiagramFrame>
  )
}
