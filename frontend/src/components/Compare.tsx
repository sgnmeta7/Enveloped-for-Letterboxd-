import { useState } from 'react'
import { compare, MIN_SHARED } from '../lib/compare'
import { stars } from '../lib/format'
import { ExportError, readExport } from '../lib/parse'
import type { LetterboxdExport } from '../lib/types'
import { Section, Stat } from './ui'

export default function Compare({ mine }: { mine: LetterboxdExport }) {
  const [friend, setFriend] = useState<LetterboxdExport | null>(null)
  const [error, setError] = useState('')
  const result = friend && compare(mine, friend)

  async function load(file: File | undefined) {
    if (!file) return
    setError('')
    try {
      setFriend(readExport(new Uint8Array(await file.arrayBuffer())))
    } catch (e) {
      setFriend(null)
      setError(e instanceof ExportError ? e.message : 'That file could not be read.')
    }
  }

  return (
    <Section title="Compare with a friend" note="Add their export ZIP. It is read on this device and never uploaded. Covers all years.">
      <input type="file" accept=".zip" aria-label="Friend's export ZIP" onChange={(e) => {
          load(e.target.files?.[0])
          e.target.value = ''
        }} className="text-sm" />
      {error && <p className="mt-2 text-sm text-orange">{error}</p>}
      {result && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat tone="green" value={result.match === null ? '–' : `${result.match}%`} label="Taste match" />
            <Stat tone="blue" value={result.shared} label="Films you have both seen" />
          </div>
          {result.match === null && <p className="text-sm text-mist">A match score needs {MIN_SHARED} films you both rated.</p>}
          {[
            { title: 'Biggest disagreements', list: result.clashes },
            { title: 'You both loved', list: result.bothLoved },
          ].map(({ title, list }) =>
            list.length ? (
              <div key={title}>
                <h3 className="font-medium">{title}</h3>
                <ul className="mt-1 space-y-1 text-sm">
                  {list.map((film) => (
                    <li key={film.key} className="flex justify-between gap-3">
                      <span className="truncate">{film.name}</span>
                      <span className="shrink-0 text-mist">you {stars(film.you)} · them {stars(film.friend)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
        </div>
      )}
    </Section>
  )
}
