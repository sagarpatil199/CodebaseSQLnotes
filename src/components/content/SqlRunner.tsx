import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, ChevronDown, Database as DbIcon, Loader2, Play, RotateCcw, Table2 } from 'lucide-react'
import type { Database } from 'sql.js'
import { highlightLines } from './highlight'
import { DataTable } from './DataTable'
import { openDataset, runQuery, tableSchema, type QueryResult } from '../../lib/sqlEngine'
import { Kbd, cx } from '../ui/primitives'

/** Editable SQL with syntax highlighting: a transparent textarea over a highlighted <pre>. */
export function SqlEditor({ value, onChange, onRun, minRows = 4, label }: { value: string; onChange: (v: string) => void; onRun: () => void; minRows?: number; label: string }) {
  const html = useMemo(() => highlightLines(value, 'sql').join('\n') + '\n', [value])
  const rows = Math.max(minRows, value.split('\n').length)
  const preRef = useRef<HTMLPreElement>(null)
  return (
    <div className="relative bg-code">
      <div className="mono relative overflow-x-auto text-[13.2px] leading-[1.7]">
        <pre ref={preRef} aria-hidden className="pointer-events-none m-0 min-w-max whitespace-pre px-4 py-3.5 text-code-text" dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          aria-label={label}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          value={value}
          rows={rows}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun() }
            if (e.key === 'Tab' && !e.shiftKey) {
              e.preventDefault()
              const t = e.currentTarget, s = t.selectionStart
              onChange(value.slice(0, s) + '    ' + value.slice(t.selectionEnd))
              requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4 })
            }
          }}
          className="absolute inset-0 m-0 h-full w-full resize-none whitespace-pre bg-transparent px-4 py-3.5 text-transparent caret-[var(--code-text)] outline-none selection:bg-accent/25"
          style={{ fontFamily: 'inherit', fontSize: 'inherit', lineHeight: 'inherit' }}
        />
      </div>
    </div>
  )
}

export function useSqlDataset(dataset: string) {
  const dbRef = useRef<Database | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const ensure = async () => {
    if (dbRef.current) return dbRef.current
    setStatus('loading')
    try {
      dbRef.current = await openDataset(dataset)
      setStatus('ready')
      return dbRef.current
    } catch (e) {
      setStatus('error')
      throw e
    }
  }
  const reset = async () => {
    dbRef.current?.close()
    dbRef.current = null
    return ensure()
  }
  useEffect(() => () => { dbRef.current?.close(); dbRef.current = null }, [])
  return { ensure, reset, status }
}

export function SchemaBrowser({ dataset, tables }: { dataset: string; tables?: string[] }) {
  const [open, setOpen] = useState(false)
  const [schema, setSchema] = useState<{ table: string; cols: { name: string; type: string }[] }[] | null>(null)
  useEffect(() => {
    if (!open || schema) return
    let alive = true
    openDataset(dataset).then((db) => {
      const names = tables ?? (db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0]?.values.map((v) => String(v[0])) ?? [])
      const s = names.map((t) => ({ table: t, cols: tableSchema(db, t) }))
      db.close()
      if (alive) setSchema(s)
    })
    return () => { alive = false }
  }, [open, schema, dataset, tables])
  return (
    <div className="border-t border-line bg-surface-2/60">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[12.5px] font-medium text-ink-2 hover:text-ink">
        <Table2 size={14} /> Tables in this dataset
        <ChevronDown size={14} className={cx('ml-auto transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="grid gap-2 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-3">
          {!schema && <div className="text-[12.5px] text-ink-3">Loading…</div>}
          {schema?.map((s) => (
            <div key={s.table} className="rounded-lg border border-line bg-surface px-3 py-2">
              <div className="mono text-[12.5px] font-semibold text-ink">{s.table}</div>
              <div className="mono mt-1 text-[11.5px] leading-5 text-ink-3">
                {s.cols.map((c) => <div key={c.name}>{c.name} <span className="text-ink-3/70">{c.type.toLowerCase()}</span></div>)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function ResultPanel({ result, error, empty }: { result: QueryResult | null; error: string | null; empty?: ReactNode }) {
  if (error)
    return (
      <div className="flex gap-3 border-t border-line bg-rose-soft px-4 py-3 text-[13px] text-rose-ink" role="alert">
        <AlertCircle size={16} className="mt-0.5 shrink-0" />
        <div><div className="font-semibold">SQLite reported an error</div><div className="mono mt-0.5 text-[12.5px]">{error}</div></div>
      </div>
    )
  if (!result) return empty ? <div className="border-t border-line px-4 py-4 text-[13px] text-ink-3">{empty}</div> : null
  return (
    <div className="border-t border-line">
      {result.columns.length ? (
        <DataTable columns={result.columns} rows={result.rows} maxHeight={320} />
      ) : (
        <div className="px-4 py-3 text-[13px] text-ink-2">Statement ran successfully — {result.changes} row(s) changed.</div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface-2/60 px-4 py-2 text-[11.5px] text-ink-3">
        <span>{result.rows.length} row{result.rows.length === 1 ? '' : 's'}</span>
        <span>{result.ms < 1 ? '<1' : result.ms.toFixed(1)} ms</span>
        <span>Executed by SQLite in your browser</span>
      </div>
    </div>
  )
}

/** "Try it" block inside lessons: edit, run against the practice dataset, see the real result. */
export function SqlRunner({ sql, title, dataset }: { sql: string; title?: string; dataset: string }) {
  const [code, setCode] = useState(sql)
  const [result, setResult] = useState<QueryResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { ensure, reset } = useSqlDataset(dataset)

  const run = async () => {
    setBusy(true); setError(null)
    try {
      const db = await ensure()
      setResult(runQuery(db, code))
    } catch (e) {
      setResult(null); setError((e as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <section className="my-7 overflow-hidden rounded-2xl border border-line bg-surface shadow-card" aria-label={title ?? 'Runnable SQL example'}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"><Play size={14} fill="currentColor" /></span>
          <div>
            <div className="text-[13.5px] font-semibold text-ink">{title ?? 'Try it yourself'}</div>
            <div className="flex items-center gap-1.5 text-[11.5px] text-ink-3"><DbIcon size={11} /> Runs on SQLite in your browser · syntax can differ slightly from PostgreSQL, SQL Server and Oracle</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={async () => { setCode(sql); setResult(null); setError(null); await reset() }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink"
          ><RotateCcw size={13} /> Reset</button>
          <button onClick={run} disabled={busy} className="inline-flex h-8 items-center gap-2 rounded-lg bg-accent px-3.5 text-[12.5px] font-semibold text-on-accent shadow-soft transition hover:brightness-105 disabled:opacity-60">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} fill="currentColor" />} Run
            <span className="hidden items-center gap-0.5 opacity-75 sm:flex"><Kbd>Ctrl</Kbd><Kbd>↵</Kbd></span>
          </button>
        </div>
      </header>
      <SqlEditor value={code} onChange={setCode} onRun={run} label={title ?? 'SQL editor'} />
      <ResultPanel result={result} error={error} empty={<>Press <b className="text-ink-2">Run</b> to execute the query against the practice tables. Edit the SQL and run it again to experiment.</>} />
      <SchemaBrowser dataset={dataset} />
    </section>
  )
}
