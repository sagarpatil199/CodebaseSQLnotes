import { Suspense, useState, type ReactNode } from 'react'
import { AlertTriangle, BookOpen, ChevronDown, FlaskConical, Info, Lightbulb, MessageSquareQuote, OctagonAlert, Sparkles, Terminal } from 'lucide-react'
import type { Block, CalloutVariant } from '../../content/types'
import { CodeBlock } from './CodeBlock'
import { CodeTabs } from './CodeTabs'
import { SqlRunner } from './SqlRunner'
import { DIAGRAMS } from '../diagrams/registry'
import { cx } from '../ui/primitives'

const Html = ({ html, as: Tag = 'span', className }: { html: string; as?: 'span' | 'p' | 'div' | 'li'; className?: string }) => (
  <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
)

const CALLOUT: Record<CalloutVariant, { icon: typeof Info; label: string; cls: string; iconCls: string }> = {
  note: { icon: Info, label: 'Note', cls: 'border-blue/25 bg-blue-soft', iconCls: 'text-blue-ink' },
  tip: { icon: Lightbulb, label: 'Remember', cls: 'border-accent/25 bg-accent-soft', iconCls: 'text-accent-ink' },
  warning: { icon: AlertTriangle, label: 'Watch out', cls: 'border-amber/30 bg-amber-soft', iconCls: 'text-amber-ink' },
  important: { icon: OctagonAlert, label: 'Important', cls: 'border-rose/30 bg-rose-soft', iconCls: 'text-rose-ink' },
  definition: { icon: BookOpen, label: 'Definition', cls: 'border-violet/25 bg-violet-soft', iconCls: 'text-violet-ink' },
  example: { icon: Sparkles, label: 'Example', cls: 'border-accent/25 bg-accent-soft', iconCls: 'text-accent-ink' },
}

function Callout({ variant, title, children }: { variant: CalloutVariant; title?: string; children: ReactNode }) {
  const c = CALLOUT[variant]
  const Icon = c.icon
  return (
    <aside className={cx('my-6 flex gap-3.5 rounded-xl border px-4 py-3.5 [&_p]:my-1 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0', c.cls)}>
      <Icon size={18} className={cx('mt-[3px] shrink-0', c.iconCls)} strokeWidth={2} />
      <div className="min-w-0 text-[15px] leading-relaxed text-ink">
        <div className={cx('mb-0.5 text-[11.5px] font-bold uppercase tracking-[0.07em]', c.iconCls)}>{title ?? c.label}</div>
        {children}
      </div>
    </aside>
  )
}

function ContentTable({ header, rows, variant }: { header: string[]; rows: string[][]; variant?: 'output' | 'compare' }) {
  if (variant === 'output')
    return (
      <figure className="my-5 overflow-hidden rounded-xl border border-line bg-surface">
        <figcaption className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-[0.07em] text-ink-3">
          <Terminal size={13} /> Expected output
        </figcaption>
        <div className="overflow-x-auto">
          <table className="mono w-full text-[12.8px]">
            <thead><tr>{header.map((h, i) => <th key={i} className="border-b border-line px-4 py-2 text-left font-semibold text-ink" dangerouslySetInnerHTML={{ __html: h }} />)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-line/60 last:border-0">
                  {r.map((c, j) => <td key={j} className={cx('whitespace-nowrap px-4 py-1.5', c === 'NULL' ? 'italic text-ink-3' : 'text-ink-2')} dangerouslySetInnerHTML={{ __html: c }} />)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    )
  const cols = header.length
  return (
    <div className="my-6 overflow-x-auto rounded-xl border border-line bg-surface shadow-soft">
      <table className={cx('w-full text-[14px]', cols >= 4 ? 'min-w-[640px]' : 'min-w-[420px]')}>
        <thead>
          <tr className="bg-surface-2">
            {header.map((h, i) => <th key={i} className="border-b border-line px-4 py-2.5 text-left text-[12.5px] font-semibold text-ink" dangerouslySetInnerHTML={{ __html: h || '&nbsp;' }} />)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/70 align-top last:border-0 hover:bg-surface-2/50">
              {r.map((c, j) => (
                <td key={j} className={cx('px-4 py-2.5 leading-relaxed [&_code]:text-[0.85em]', j === 0 ? 'font-medium text-ink' : 'text-ink-2')} dangerouslySetInnerHTML={{ __html: c }} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function QA({ question, blocks, index }: { question: string; blocks: Block[]; index: number }) {
  const [open, setOpen] = useState(false)
  const q = question.replace(/^Q\d+\.\s*/, '')
  return (
    <div className={cx('my-3 overflow-hidden rounded-xl border bg-surface transition', open ? 'border-line-strong shadow-card' : 'border-line')}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3.5 text-left">
        <span className="mt-0.5 flex h-6 min-w-6 items-center justify-center rounded-md bg-violet-soft px-1.5 text-[11.5px] font-bold text-violet-ink tabular-nums">Q{index}</span>
        <span className="flex-1 text-[15px] font-semibold leading-snug text-ink" dangerouslySetInnerHTML={{ __html: q }} />
        <ChevronDown size={18} className={cx('mt-0.5 shrink-0 text-ink-3 transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-line px-4 pb-1 pl-[3.25rem] [&>*:first-child]:mt-3">
          <Blocks blocks={blocks} />
        </div>
      )}
    </div>
  )
}

function Advanced({ title, blocks }: { title: string; blocks: Block[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="my-6 rounded-xl border border-dashed border-violet/40 bg-violet-soft/40">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2.5 px-4 py-3 text-left">
        <FlaskConical size={16} className="text-violet-ink" />
        <span className="text-[11.5px] font-bold uppercase tracking-[0.07em] text-violet-ink">Deep dive</span>
        <span className="text-[14.5px] font-semibold text-ink">{title}</span>
        <ChevronDown size={16} className={cx('ml-auto text-ink-3 transition', open && 'rotate-180')} />
      </button>
      {open && <div className="px-4 pb-3"><Blocks blocks={blocks} /></div>}
    </div>
  )
}

function Diagram({ name, props }: { name: string; props: Record<string, unknown> }) {
  const C = DIAGRAMS[name]
  if (!C) return null
  return (
    <Suspense fallback={<div className="my-8 h-64 animate-pulse rounded-2xl border border-line bg-surface-2" />}>
      <C {...props} />
    </Suspense>
  )
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  let qa = 0
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading':
            return b.level === 2 ? (
              <h2 key={i} id={b.id} className="group mt-14 mb-4 scroll-mt-24 text-[1.55rem] font-[650] leading-tight tracking-[-0.02em] text-ink first:mt-2">
                <a href={`#${b.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(b.id)?.scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', location.hash.split('#').slice(0, 2).join('#') + '#' + b.id) }} className="no-underline">
                  {b.text}
                  <span className="ml-2 text-ink-3 opacity-0 transition group-hover:opacity-100" aria-hidden>#</span>
                </a>
              </h2>
            ) : (
              <h3 key={i} id={b.id} className="mt-8 mb-3 scroll-mt-24 text-[1.15rem] font-semibold text-ink">{b.text}</h3>
            )
          case 'paragraph':
            return <Html key={i} as="p" html={b.html} />
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul'
            return <Tag key={i} start={b.start}>{b.items.map((it, j) => <Html key={j} as="li" html={it} />)}</Tag>
          }
          case 'table':
            return <ContentTable key={i} header={b.header} rows={b.rows} variant={b.variant} />
          case 'code':
            return <CodeBlock key={i} code={b.code} lang={b.lang} db={b.db} title={b.title} />
          case 'codeTabs':
            return <CodeTabs key={i} tabs={b.tabs} />
          case 'runnable':
            return <SqlRunner key={i} sql={b.sql} title={b.title} dataset={b.dataset} />
          case 'callout':
            return <Callout key={i} variant={b.variant} title={b.title}><Blocks blocks={b.blocks} /></Callout>
          case 'advanced':
            return <Advanced key={i} title={b.title} blocks={b.blocks} />
          case 'qa':
            qa++
            return <QA key={i} question={b.question} blocks={b.blocks} index={qa} />
          case 'diagram':
            return <Diagram key={i} name={b.name} props={b.props} />
          case 'divider':
            return <hr key={i} className="my-10 border-line" />
        }
      })}
    </>
  )
}

export function KeyTakeaways({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <section className="mt-14 rounded-2xl border border-line bg-surface p-6 shadow-soft" aria-labelledby="takeaways">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-on-accent"><MessageSquareQuote size={16} /></span>
        <h2 id="takeaways" className="scroll-mt-24 text-[1.15rem] font-semibold text-ink">Key takeaways</h2>
      </div>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((t, i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-surface-2 px-4 py-3 text-[14.5px] leading-relaxed text-ink-2">
            <span className="mono mt-[1px] text-[12px] font-bold text-accent-ink">{String(i + 1).padStart(2, '0')}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
