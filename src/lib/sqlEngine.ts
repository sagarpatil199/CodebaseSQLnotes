import type { Database, SqlJsStatic } from 'sql.js'
import companySeed from '../../content/datasets/company.sql?raw'
import bankSeed from '../../content/datasets/bank.sql?raw'

// Practice datasets. Add a new .sql file under content/datasets and register it here.
export const DATASETS: Record<string, { label: string; seed: string }> = {
  company: { label: 'company', seed: companySeed },
  bank: { label: 'CodeBase Bank (credit cards)', seed: bankSeed },
}

let sqlPromise: Promise<SqlJsStatic> | null = null

function getSql() {
  if (!sqlPromise) {
    sqlPromise = import('sql.js').then((mod) =>
      (mod.default as unknown as (cfg: object) => Promise<SqlJsStatic>)({
        locateFile: () => `${import.meta.env.BASE_URL}sql/sql-wasm-browser.wasm`,
      }),
    )
  }
  return sqlPromise
}

export interface QueryResult { columns: string[]; rows: unknown[][]; ms: number; changes: number; statements: number }

/** Creates a fresh in-memory SQLite database loaded with the dataset. Nothing leaves the browser. */
export async function openDataset(name: string): Promise<Database> {
  const SQL = await getSql()
  const db = new SQL.Database()
  db.run(DATASETS[name]?.seed ?? DATASETS.company.seed)
  return db
}

export function runQuery(db: Database, sql: string): QueryResult {
  const t0 = performance.now()
  const before = db.getRowsModified()
  const results = db.exec(sql)
  const ms = performance.now() - t0
  const last = results[results.length - 1]
  return {
    columns: last?.columns ?? [],
    rows: last?.values ?? [],
    ms,
    changes: db.getRowsModified() - before,
    statements: results.length,
  }
}

export function tableSchema(db: Database, table: string): { name: string; type: string }[] {
  const r = db.exec(`PRAGMA table_info(${JSON.stringify(table)})`)
  return (r[0]?.values ?? []).map((v) => ({ name: String(v[1]), type: String(v[2]) }))
}

/** Compare two result sets by values (column names are ignored). */
export function sameResult(a: QueryResult, b: QueryResult, orderMatters: boolean): { ok: boolean; reason?: string } {
  if (a.columns.length !== b.columns.length)
    return { ok: false, reason: `Your query returns ${a.columns.length} column(s); the expected result has ${b.columns.length}.` }
  if (a.rows.length !== b.rows.length)
    return { ok: false, reason: `Your query returns ${a.rows.length} row(s); the expected result has ${b.rows.length}.` }
  const norm = (v: unknown) =>
    v === null || v === undefined ? '∅' : typeof v === 'number' ? (Math.round(v * 100) / 100).toString() : String(v).trim()
  const key = (r: unknown[]) => r.map(norm).join('\u241f')
  const ra = a.rows.map(key), rb = b.rows.map(key)
  if (!orderMatters) { ra.sort(); rb.sort() }
  for (let i = 0; i < ra.length; i++) {
    if (ra[i] !== rb[i])
      return { ok: false, reason: orderMatters && [...ra].sort().join() === [...rb].sort().join() ? 'The rows are right but in the wrong order.' : 'Some values do not match the expected result.' }
  }
  return { ok: true }
}
