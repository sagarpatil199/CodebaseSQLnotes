import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import {
  BarChart3, Briefcase, Cloud, CreditCard, Database, GitMerge, Layers, MessageCircleQuestion, Shield, Table2, Workflow,
  type LucideIcon,
} from 'lucide-react'
import type { Difficulty } from '../../content/types'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const ICONS: Record<string, LucideIcon> = {
  database: Database, table: Table2, 'git-merge': GitMerge, layers: Layers, workflow: Workflow,
  shield: Shield, cloud: Cloud, briefcase: Briefcase, 'credit-card': CreditCard, 'message-circle-question': MessageCircleQuestion, chart: BarChart3,
}
export function ModuleIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? Database
  return <I className={className} strokeWidth={1.75} aria-hidden />
}

const DIFF: Record<Difficulty, { label: string; cls: string; dots: number }> = {
  beginner: { label: 'Beginner', cls: 'text-accent-ink bg-accent-soft', dots: 1 },
  intermediate: { label: 'Intermediate', cls: 'text-amber-ink bg-amber-soft', dots: 2 },
  advanced: { label: 'Advanced', cls: 'text-violet-ink bg-violet-soft', dots: 3 },
}
export function DifficultyBadge({ level, compact }: { level: Difficulty; compact?: boolean }) {
  const d = DIFF[level]
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-medium', d.cls)}>
      <span className="flex gap-[2px]" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={cx('h-[5px] w-[5px] rounded-full bg-current', i > d.dots && 'opacity-25')} />
        ))}
      </span>
      {!compact && d.label}
      {compact && <span className="sr-only">{d.label}</span>}
    </span>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'soft'; size?: 'sm' | 'md' }
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'secondary', size = 'md', className, ...p }, ref) {
  return (
    <button
      ref={ref}
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 disabled:opacity-45 disabled:pointer-events-none select-none active:scale-[.98]',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        variant === 'primary' && 'bg-ink text-bg hover:opacity-90 shadow-soft',
        variant === 'secondary' && 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-surface-2 shadow-soft',
        variant === 'ghost' && 'text-ink-2 hover:text-ink hover:bg-surface-2',
        variant === 'soft' && 'bg-accent-soft text-accent-ink hover:brightness-[.97]',
        className,
      )}
    />
  )
})

export function IconButton({ label, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      {...p}
      className={cx('inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 transition hover:bg-surface-2 hover:text-ink', className)}
    >
      {children}
    </button>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="mono inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-surface-2 px-1 text-[10.5px] text-ink-3">{children}</kbd>
}

export function ProgressRing({ value, size = 56, stroke = 5, label }: { value: number; size?: number; stroke?: number; label?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
          style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <span className="absolute text-[13px] font-semibold tabular-nums text-ink">{label ?? `${Math.round(value * 100)}%`}</span>
    </div>
  )
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-surface-3', className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

export function Chip({ active, onClick, children, count }: { active?: boolean; onClick?: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[13px] font-medium transition',
        active ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
      )}
    >
      {children}
      {count !== undefined && <span className={cx('tabular-nums text-[11.5px]', active ? 'opacity-70' : 'text-ink-3')}>{count}</span>}
    </button>
  )
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3', className)}>{children}</div>
}

export const DB_META = {
  postgres: { label: 'PostgreSQL', short: 'PG', color: '#3b82c4' },
  sqlserver: { label: 'SQL Server', short: 'MS', color: '#c2453b' },
  oracle: { label: 'Oracle', short: 'OR', color: '#d06a1f' },
  sqlite: { label: 'SQLite', short: 'SL', color: '#3f8f9f' },
} as const

export function DbDot({ db }: { db: keyof typeof DB_META }) {
  return <span className="inline-block h-2 w-2 rounded-full" style={{ background: DB_META[db].color }} aria-hidden />
}
