import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Fuse from 'fuse.js'
import { AnimatePresence, motion } from 'motion/react'
import { BookOpenText, CornerDownLeft, FileText, Search, Swords } from 'lucide-react'
import { bundle } from '../../lib/content'
import type { SearchDoc } from '../../content/types'
import { Kbd, cx } from '../ui/primitives'

const fuse = new Fuse(bundle.search, {
  keys: [{ name: 'title', weight: 3 }, { name: 'tags', weight: 2 }, { name: 'subtitle', weight: 1 }, { name: 'text', weight: 0.6 }],
  threshold: 0.36, ignoreLocation: true, includeMatches: true, minMatchCharLength: 2,
})
const KIND = { topic: { icon: FileText, label: 'Lesson' }, glossary: { icon: BookOpenText, label: 'Glossary' }, practice: { icon: Swords, label: 'Practice' } }

function snippet(doc: SearchDoc, q: string) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1)
  const text = doc.text
  const i = words.map((w) => text.toLowerCase().indexOf(w)).filter((x) => x >= 0).sort((a, b) => a - b)[0]
  if (i === undefined) return doc.subtitle
  const start = Math.max(0, i - 50)
  return (start > 0 ? '…' : '') + text.slice(start, i + 110) + '…'
}

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const nav = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const results = useMemo(() => (q.trim().length < 2 ? [] : fuse.search(q.trim(), { limit: 12 }).map((r) => r.item)), [q])
  const suggestions = useMemo(() => bundle.search.filter((d) => d.kind === 'topic' && ['Joins', 'Window Functions', 'Data Modeling', 'Stored Procedures', 'Classic Query Questions'].includes(d.title)), [])
  const list = results.length ? results : q.trim().length < 2 ? suggestions : []

  useEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => input.current?.focus(), 30) } }, [open])
  useEffect(() => setActive(0), [q])

  const go = (d: SearchDoc) => { onClose(); nav(d.href) }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/30 px-4 pt-[12vh] backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog" aria-modal="true" aria-label="Search"
            initial={{ opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16 }}
            className="w-full max-w-[640px] overflow-hidden rounded-2xl border border-line bg-surface shadow-float"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search size={18} className="text-ink-3" />
              <input
                ref={input} autoFocus value={q} onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(list.length - 1, a + 1)) }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
                  if (e.key === 'Enter' && list[active]) go(list[active])
                  if (e.key === 'Escape') onClose()
                }}
                placeholder="Search lessons, glossary terms and challenges…"
                aria-label="Search"
                className="h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3 focus:outline-none focus-visible:outline-none"
              />
              <Kbd>Esc</Kbd>
            </div>
            <div className="max-h-[56vh] overflow-y-auto p-2" role="listbox">
              {!results.length && q.trim().length < 2 && <div className="px-3 pb-1 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Popular lessons</div>}
              {q.trim().length >= 2 && !results.length && <div className="px-3 py-10 text-center text-[14px] text-ink-3">No results for “{q}”. Try a shorter term such as “join” or “index”.</div>}
              {list.map((d, i) => {
                const K = KIND[d.kind]
                return (
                  <button
                    key={d.kind + d.id} role="option" aria-selected={i === active}
                    onMouseEnter={() => setActive(i)} onClick={() => go(d)}
                    className={cx('flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition', i === active ? 'bg-surface-2' : '')}
                  >
                    <span className={cx('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', d.kind === 'topic' ? 'bg-accent-soft text-accent-ink' : d.kind === 'glossary' ? 'bg-violet-soft text-violet-ink' : 'bg-amber-soft text-amber-ink')}><K.icon size={15} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2"><span className="truncate text-[14px] font-semibold text-ink">{d.title}</span><span className="text-[11px] text-ink-3">{K.label}</span></span>
                      <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-ink-3">{q.trim().length >= 2 ? snippet(d, q) : d.subtitle}</span>
                    </span>
                    {i === active && <CornerDownLeft size={14} className="mt-2 text-ink-3" />}
                  </button>
                )
              })}
            </div>
            <div className="flex items-center gap-4 border-t border-line bg-surface-2/60 px-4 py-2 text-[11.5px] text-ink-3">
              <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
              <span className="flex items-center gap-1"><Kbd>↵</Kbd> open</span>
              <span className="ml-auto">{bundle.search.length} searchable items</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
