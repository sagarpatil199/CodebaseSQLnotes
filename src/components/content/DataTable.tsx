import { cx } from '../ui/primitives'

const isNum = (v: unknown) => typeof v === 'number'
const fmt = (v: unknown) => (typeof v === 'number' && !Number.isInteger(v) ? Number(v.toFixed(4)).toString() : String(v))

/** Query result grid used by the runnable examples and the practice centre. */
export function DataTable({ columns, rows, maxHeight, highlight }: { columns: string[]; rows: unknown[][]; maxHeight?: number; highlight?: (rowIndex: number) => boolean }) {
  return (
    <div className="overflow-auto" style={maxHeight ? { maxHeight } : undefined}>
      <table className="mono w-full border-collapse text-[12.5px]">
        <thead className="sticky top-0 z-10">
          <tr className="bg-surface-2">
            {columns.map((c, i) => (
              <th key={i} className="whitespace-nowrap border-b border-line px-4 py-2 text-left text-[11.5px] font-semibold uppercase tracking-wide text-ink-3">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={cx('border-b border-line/70 last:border-0', highlight?.(i) && 'bg-accent-soft')}>
              {r.map((v, j) => (
                <td key={j} className={cx('whitespace-nowrap px-4 py-1.5', isNum(v) ? 'text-right tabular-nums text-ink' : 'text-ink-2', v === null && 'italic text-ink-3')}>
                  {v === null ? 'NULL' : fmt(v)}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr><td colSpan={columns.length} className="px-4 py-3 text-ink-3">(no rows)</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
