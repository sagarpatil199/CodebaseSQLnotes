import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, Loader2, Search, X } from 'lucide-react'
import { getTopicMeta, loadGlossary, slugify, topicHref, type GlossaryTerm } from '../lib/content'
import { Chip, cx } from '../components/ui/primitives'
import { Footer } from '../components/layout/AppShell'

export default function Glossary() {
  const [terms, setTerms] = useState<GlossaryTerm[] | null>(null)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [flash, setFlash] = useState<string | null>(null)
  const loc = useLocation()
  useEffect(() => { loadGlossary().then((t) => setTerms([...t].sort((a, b) => a.term.localeCompare(b.term)))) }, [])

  const jump = (term: string) => {
    const id = slugify(term)
    setQ(''); setCat('all')
    setTimeout(() => { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setFlash(id); setTimeout(() => setFlash(null), 1600) }, 30)
  }
  useEffect(() => { if (terms && loc.hash) { const id = loc.hash.slice(1); setTimeout(() => { document.getElementById(id)?.scrollIntoView({ block: 'center' }); setFlash(id); setTimeout(() => setFlash(null), 1600) }, 60) } }, [terms, loc.hash])

  const cats = useMemo(() => [...new Set((terms ?? []).map((t) => t.category))].sort(), [terms])
  const shown = (terms ?? []).filter((t) => (cat === 'all' || t.category === cat) && (q.trim() === '' || (t.term + ' ' + t.definition).toLowerCase().includes(q.toLowerCase().trim())))
  const letters = [...new Set(shown.map((t) => t.term[0].toUpperCase()))]
  const known = new Set((terms ?? []).map((t) => t.term.toLowerCase()))

  return (
    <>
      <div className="mx-auto max-w-[1040px] px-6 pt-10">
        <div className="text-[13px] text-ink-3">Glossary</div>
        <h1 className="mt-1 text-[2rem] font-[700] tracking-[-0.03em] text-ink">Database terms, explained plainly</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-ink-3">{terms?.length ?? '…'} terms you will meet in lessons and interviews, each linked to the lesson that covers it.</p>

        <div className="sticky top-16 z-30 -mx-6 mt-6 border-b border-line bg-bg/85 px-6 py-3 backdrop-blur-xl">
          <label className="relative flex h-10 items-center">
            <Search size={16} className="absolute left-3.5 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms and definitions…" aria-label="Search glossary" className="h-full w-full rounded-xl border border-line bg-surface pl-10 pr-9 text-[14px] text-ink outline-none transition focus:border-accent" />
            {q && <button onClick={() => setQ('')} aria-label="Clear search" className="absolute right-3 text-ink-3 hover:text-ink"><X size={15} /></button>}
          </label>
          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            <Chip active={cat === 'all'} onClick={() => setCat('all')}>All</Chip>
            {cats.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
          </div>
        </div>

        {!terms && <div className="flex items-center gap-2 py-16 text-ink-3"><Loader2 size={16} className="animate-spin" /> Loading glossary…</div>}
        {terms && !shown.length && <div className="py-16 text-center text-[14px] text-ink-3">No terms match “{q}”.</div>}

        <div className="mt-6 space-y-8">
          {letters.map((L) => (
            <section key={L} aria-label={`Terms starting with ${L}`}>
              <div className="mono mb-3 text-[13px] font-bold text-accent-ink">{L}</div>
              <div className="grid gap-3 md:grid-cols-2">
                {shown.filter((t) => t.term[0].toUpperCase() === L).map((t) => {
                  const topic = t.topic ? getTopicMeta(t.topic) : undefined
                  const id = slugify(t.term)
                  return (
                    <article key={t.term} id={id} className={cx('scroll-mt-40 rounded-2xl border bg-surface p-5 transition duration-500', flash === id ? 'border-accent shadow-card ring-4 ring-accent/15' : 'border-line')}>
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-[16px] font-semibold text-ink">{t.term}</h2>
                        <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-[11px] text-ink-3">{t.category}</span>
                      </div>
                      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{t.definition}</p>
                      {(t.related.length > 0 || topic) && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                          {t.related.map((r) => known.has(r.toLowerCase())
                            ? <button key={r} onClick={() => jump(terms!.find((x) => x.term.toLowerCase() === r.toLowerCase())!.term)} className="rounded-md border border-line px-2 py-0.5 text-[12px] text-ink-2 hover:border-line-strong hover:text-ink">{r}</button>
                            : <span key={r} className="rounded-md px-2 py-0.5 text-[12px] text-ink-3">{r}</span>)}
                          {topic && <Link to={topicHref(topic.id)} className="ml-auto flex items-center gap-1 text-[12.5px] font-medium text-accent-ink hover:underline">{topic.title} <ArrowUpRight size={13} /></Link>}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
      <Footer />
    </>
  )
}
