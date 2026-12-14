import { dayNumber, MONTHS } from '../lib/stats'
import type { Entry } from '../lib/types'

const SHADES = ['#445566', '#1c6b41', '#0f9c4a', '#00c24a', '#00e054']

export default function Calendar({ year, days }: { year: number; days: Map<string, Entry[]> }) {
  const first = dayNumber(`${year}-01-01`)
  const length = dayNumber(`${year + 1}-01-01`) - first
  const offset = new Date(first * 86_400_000).getUTCDay()

  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
        {Array.from({ length: offset }, (_, i) => <div key={`pad${i}`} className="size-3" />)}
        {Array.from({ length }, (_, i) => {
          const date = new Date((first + i) * 86_400_000)
          const watched = days.get(date.toISOString().slice(0, 10)) ?? []
          const films = watched.length ? watched.map((e) => e.name).join(', ') : 'no films'
          return (
            <div
              key={i}
              className="size-3 rounded-[2px]"
              style={{ background: SHADES[Math.min(watched.length, SHADES.length - 1)] }}
              title={`${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}: ${films}`}
            />
          )
        })}
      </div>
      <div className="mt-3 flex items-center gap-1 text-xs text-mist">
        None
        {SHADES.map((shade) => <span key={shade} className="size-3 rounded-[2px]" style={{ background: shade }} />)}
        4+ films in a day
      </div>
    </div>
  )
}
