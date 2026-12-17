import { motion } from 'motion/react'

// Two overlapping circles (r=45, centres 80/120): left-only, overlap and right-only regions.
export const REGION = {
  left: 'M100 14.69 A45 45 0 1 0 100 95.31 A45 45 0 0 1 100 14.69 Z',
  both: 'M100 14.69 A45 45 0 0 1 100 95.31 A45 45 0 0 1 100 14.69 Z',
  right: 'M100 14.69 A45 45 0 1 1 100 95.31 A45 45 0 0 0 100 14.69 Z',
}
export type Regions = { left: boolean; both: boolean; right: boolean }

export function Venn({ regions, leftLabel = 'customers', rightLabel = 'orders', size = 200, cross }: { regions: Regions; leftLabel?: string; rightLabel?: string; size?: number; cross?: boolean }) {
  return (
    <svg viewBox="0 0 200 125" width={size} height={(size * 125) / 200} role="img" aria-label={`Venn diagram: ${leftLabel} and ${rightLabel}`}>
      {cross ? (
        <g>
          {[22, 55, 88].map((a) => [22, 55, 88].map((b) => (
            <motion.line key={`${a}-${b}`} x1={52} y1={a} x2={148} y2={b} stroke="var(--accent)" strokeWidth={1.3} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.75 }} transition={{ duration: 0.6, delay: (a + b) / 400 }} />
          )))}
          {[22, 55, 88].map((y) => <circle key={'l' + y} cx={52} cy={y} r={6} fill="var(--text-2)" />)}
          {[22, 55, 88].map((y) => <circle key={'r' + y} cx={148} cy={y} r={6} fill="var(--text-2)" />)}
        </g>
      ) : (
        <g>
          {(['left', 'both', 'right'] as const).map((k) => (
            <motion.path key={k} d={REGION[k]} initial={false} animate={{ fillOpacity: regions[k] ? 0.55 : 0 }} transition={{ duration: 0.45 }} fill="var(--accent)" />
          ))}
          <circle cx={80} cy={55} r={45} fill="none" stroke="var(--text-2)" strokeWidth={1.2} />
          <circle cx={120} cy={55} r={45} fill="none" stroke="var(--text-2)" strokeWidth={1.2} />
        </g>
      )}
      <text x={cross ? 52 : 58} y={118} textAnchor="middle" fontSize={10} fill="var(--text-3)" fontFamily="var(--font-sans)">{leftLabel}</text>
      <text x={cross ? 148 : 142} y={118} textAnchor="middle" fontSize={10} fill="var(--text-3)" fontFamily="var(--font-sans)">{rightLabel}</text>
    </svg>
  )
}
