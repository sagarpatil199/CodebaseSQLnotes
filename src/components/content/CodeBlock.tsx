import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { highlightLines } from './highlight'
import { DB_META, DbDot, cx } from '../ui/primitives'
import type { DbKey } from '../../content/types'

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      onClick={async () => {
        try { await navigator.clipboard.writeText(text) } catch {
          const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove()
        }
        setDone(true); setTimeout(() => setDone(false), 1600)
      }}
      className={cx('inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-code-muted transition hover:bg-code-hover hover:text-code-text', className)}
      aria-label={done ? 'Copied' : 'Copy code'}
    >
      {done ? <Check size={14} /> : <Copy size={14} />}
      <span className="hidden sm:inline">{done ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export function CodeLines({ code, lang = 'sql', numbered = true }: { code: string; lang?: string; numbered?: boolean }) {
  const lines = useMemo(() => highlightLines(code.replace(/\s+$/, ''), lang), [code, lang])
  return (
    <pre className="code-scroll mono overflow-x-auto bg-code py-3.5 text-[13.2px] leading-[1.7] text-code-text">
      <code className="block min-w-max">
        {lines.map((html, i) => (
          <span key={i} className="flex">
            {numbered && <span className="sticky left-0 w-10 shrink-0 select-none border-r border-code-line bg-code pr-3 mr-3 text-right text-code-muted/70 tabular-nums">{i + 1}</span>}
            <span className={cx('pr-5', !numbered && 'pl-4')} dangerouslySetInnerHTML={{ __html: html || ' ' }} />
          </span>
        ))}
      </code>
    </pre>
  )
}

export function CodeBlock({ code, lang = 'sql', db, title }: { code: string; lang?: string; db?: DbKey; title?: string }) {
  const label = lang === 'sql' ? 'SQL' : lang === 'csharp' ? 'C#' : lang.toUpperCase()
  return (
    <figure className="group my-5 overflow-hidden rounded-xl border border-line bg-code shadow-soft">
      <figcaption className="flex h-10 items-center justify-between border-b border-code-line bg-code-head pl-4 pr-2">
        <div className="flex items-center gap-2.5 text-[12px] font-medium text-code-muted">
          {db ? (<><DbDot db={db} /><span className="text-code-text">{DB_META[db].label}</span></>) : <span className="mono text-[11px] tracking-wide">{label}</span>}
          {title && <span className="text-code-muted">· {title}</span>}
        </div>
        <CopyButton text={code} />
      </figcaption>
      <CodeLines code={code} lang={lang} />
    </figure>
  )
}
