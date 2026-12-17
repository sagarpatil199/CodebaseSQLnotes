import { Venn, type Regions } from './venn'

const TYPES: Record<string, { regions: Regions; label: string; text: string; cross?: boolean }> = {
  inner: { regions: { left: false, both: true, right: false }, label: 'INNER JOIN', text: 'Only customers and orders that match.' },
  left: { regions: { left: true, both: true, right: false }, label: 'LEFT JOIN', text: 'Every customer, plus matching orders.' },
  right: { regions: { left: false, both: true, right: true }, label: 'RIGHT JOIN', text: 'Every order, plus matching customers.' },
  full: { regions: { left: true, both: true, right: true }, label: 'FULL OUTER JOIN', text: 'Everything from both tables.' },
  'left-anti': { regions: { left: true, both: false, right: false }, label: 'LEFT ANTI JOIN', text: 'Customers with no order at all.' },
  'right-anti': { regions: { left: false, both: false, right: true }, label: 'RIGHT ANTI JOIN', text: 'Orders with no customer (orphans).' },
  cross: { regions: { left: false, both: false, right: false }, label: 'CROSS JOIN', text: 'Every customer paired with every order.', cross: true },
}

export default function JoinVenn({ type = 'inner' }: { type?: string }) {
  const t = TYPES[type] ?? TYPES.inner
  return (
    <figure className="my-6 flex items-center gap-5 rounded-2xl border border-line bg-surface px-5 py-4 shadow-soft">
      <Venn regions={t.regions} cross={t.cross} size={170} />
      <figcaption>
        <div className="mono text-[12px] font-bold tracking-wide text-accent-ink">{t.label}</div>
        <div className="mt-1 text-[15px] font-medium leading-snug text-ink">{t.text}</div>
        <div className="mt-1 text-[12.5px] text-ink-3">Shaded area = rows returned</div>
      </figcaption>
    </figure>
  )
}
