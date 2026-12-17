import { Link } from 'react-router-dom'
import { Home, Library } from 'lucide-react'

export default function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center px-6 py-24 text-center">
      <div className="mono rounded-xl border border-line bg-surface px-4 py-3 text-[13px] text-ink-2 shadow-soft">
        SELECT * FROM {what}s WHERE path = <span className="text-accent-ink">'{decodeURIComponent(location.hash.slice(1) || '/')}'</span>;<br />
        <span className="text-ink-3">-- (0 rows)</span>
      </div>
      <h1 className="mt-6 text-[1.8rem] font-[700] tracking-[-0.02em] text-ink">This {what} doesn’t exist</h1>
      <p className="mt-2 text-[15px] text-ink-3">The link may be outdated or mistyped. Everything else is one click away.</p>
      <div className="mt-6 flex gap-2">
        <Link to="/" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-[14px] font-semibold text-bg"><Home size={15} /> Home</Link>
        <Link to="/library" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[14px] font-semibold text-ink"><Library size={15} /> Library</Link>
      </div>
    </div>
  )
}
