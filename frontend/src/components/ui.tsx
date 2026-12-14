import type { ReactNode } from 'react'
import type { Ranked } from '../lib/enrich'

export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-md bg-panel p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {note && <p className="mt-1 text-sm text-mist">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

const TONES = { orange: 'bg-orange', green: 'bg-green', blue: 'bg-blue' }

export function Stat({ value, label, tone }: { value: ReactNode; label: string; tone: keyof typeof TONES }) {
  return (
    <div className={`rounded-md p-4 text-ink ${TONES[tone]}`}>
      <div className="text-3xl font-black">{value}</div>
      <div className="mt-1 text-sm font-semibold">{label}</div>
    </div>
  )
}

export function Columns({ values, labels, titles }: { values: number[]; labels: string[]; titles: string[] }) {
  const max = Math.max(1, ...values)
  return (
    <div className="flex h-40 items-end gap-0.5">
      {values.map((value, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-stretch justify-end text-center" title={`${titles[i]}: ${value}`}>
          <div className="bg-green" style={{ height: `${(value / max) * 82}%`, minHeight: value ? 3 : 0 }} />
          <div className="mt-1 h-4 overflow-visible whitespace-nowrap text-[10px] text-mist">{labels[i]}</div>
        </div>
      ))}
    </div>
  )
}

export function RankList({ items, label = (name) => name }: { items: Ranked[]; label?: (name: string) => string }) {
  if (!items.length) return <p className="text-sm text-mist">Not enough films yet.</p>
  const max = Math.max(...items.map((i) => i.count))
  return (
    <ol className="space-y-2">
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">{label(item.name)}</span>
            <span className="shrink-0 text-mist">
              {item.count} film{item.count === 1 ? '' : 's'}
              {item.avgRating !== null && ` · ${item.avgRating.toFixed(1)}★`}
            </span>
          </div>
          <div className="mt-1 h-1.5 bg-line">
            <div className="h-full bg-blue" style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  )
}
