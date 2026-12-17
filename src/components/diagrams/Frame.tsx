import type { ReactNode } from 'react'
import { MousePointerClick } from 'lucide-react'
import { cx } from '../ui/primitives'

/** Shared shell for every interactive visual: label, title, how-to hint, body, optional footer. */
export function DiagramFrame({ title, hint, children, footer, className }: { title: string; hint?: string; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <figure className={cx('not-prose my-9 overflow-hidden rounded-2xl border border-line bg-surface shadow-card', className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-gradient-to-b from-surface-2/70 to-surface px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-bg">Interactive</span>
          <span className="text-[14.5px] font-semibold text-ink">{title}</span>
        </div>
        {hint && <span className="flex items-center gap-1.5 text-[12px] text-ink-3"><MousePointerClick size={13} /> {hint}</span>}
      </figcaption>
      <div className="p-4 sm:p-5">{children}</div>
      {footer && <div className="border-t border-line bg-surface-2/50 px-5 py-3 text-[13px] leading-relaxed text-ink-2">{footer}</div>}
    </figure>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'h-8 rounded-lg px-3 text-[12.5px] font-semibold transition',
            value === o.value ? 'bg-surface text-ink shadow-soft ring-1 ring-line' : 'text-ink-3 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function StepControls({ step, max, onStep, playing, onPlay, onReset }: { step: number; max: number; onStep: (n: number) => void; playing: boolean; onPlay: () => void; onReset: () => void }) {
  const btn = 'inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[12.5px] font-semibold text-ink-2 transition hover:border-line-strong hover:text-ink disabled:opacity-40'
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button className={cx(btn, 'border-transparent bg-ink text-bg hover:text-bg')} onClick={onPlay}>{playing ? 'Pause' : step >= max ? 'Replay' : 'Play'}</button>
      <button className={btn} disabled={step <= 0} onClick={() => onStep(step - 1)} aria-label="Previous step">← Back</button>
      <button className={btn} disabled={step >= max} onClick={() => onStep(step + 1)} aria-label="Next step">Next →</button>
      <button className={btn} onClick={onReset}>Reset</button>
      <span className="ml-1 text-[12px] tabular-nums text-ink-3">Step {step} / {max}</span>
    </div>
  )
}
