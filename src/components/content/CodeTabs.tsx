import { useId } from 'react'
import { CodeLines, CopyButton } from './CodeBlock'
import { DB_META, DbDot, cx } from '../ui/primitives'
import { useStored } from '../../lib/storage'
import type { DbKey } from '../../content/types'

/** One example in several databases. The learner's chosen database is remembered for every tab group. */
export function CodeTabs({ tabs }: { tabs: { db: DbKey; code: string; lang: string; title?: string }[] }) {
  const [preferred, setPreferred] = useStored<DbKey>('preferred-db', 'postgres')
  const active = tabs.find((t) => t.db === preferred) ?? tabs[0]
  const id = useId()
  return (
    <figure className="my-5 overflow-hidden rounded-xl border border-line bg-code shadow-soft">
      <div className="flex h-11 items-center justify-between border-b border-code-line bg-code-head pl-1.5 pr-2">
        <div role="tablist" aria-label="Database" className="no-scrollbar flex h-full items-end gap-0.5 overflow-x-auto">
          {tabs.map((t) => {
            const sel = t.db === active.db
            return (
              <button
                key={t.db}
                role="tab"
                id={`${id}-${t.db}`}
                aria-selected={sel}
                onClick={() => setPreferred(t.db)}
                className={cx(
                  'relative flex h-9 items-center gap-2 whitespace-nowrap rounded-t-lg px-3.5 text-[12.5px] font-medium transition',
                  sel ? 'bg-code text-code-text' : 'text-code-muted hover:text-code-text',
                )}
              >
                <DbDot db={t.db} />
                {DB_META[t.db].label}
                {sel && <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full" style={{ background: DB_META[t.db].color }} />}
              </button>
            )
          })}
        </div>
        <CopyButton text={active.code} />
      </div>
      <div role="tabpanel" aria-labelledby={`${id}-${active.db}`}>
        <CodeLines code={active.code} lang={active.lang} />
      </div>
    </figure>
  )
}
