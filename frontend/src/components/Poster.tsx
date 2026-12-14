import { toPng } from 'html-to-image'
import { useEffect, useRef, useState } from 'react'
import { posterUrl, stars } from '../lib/format'
import type { Recap } from '../lib/recap'
import { ALL_TIME } from '../lib/stats'

const fit = () => Math.max(0.5, Math.min(1, (window.innerWidth - 32) / 360, (window.innerHeight - 230) / 640))

export default function Poster({ recap }: { recap: Recap }) {
  const card = useRef<HTMLDivElement>(null)
  const [message, setMessage] = useState('')
  const [scale, setScale] = useState(fit)
  useEffect(() => {
    const resize = () => setScale(fit())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const { viewing, film, ranking, films } = recap
  const top = ranking.best.slice(0, 3)
  const allTime = recap.year === ALL_TIME
  const period = allTime ? 'All time' : String(recap.year)

  async function image(): Promise<File> {
    const options = { pixelRatio: 3, cacheBust: true }
    const url = await toPng(card.current!, options).catch(() =>
      toPng(card.current!, { ...options, filter: (node) => !(node instanceof HTMLImageElement) }),
    )
    return new File([await (await fetch(url)).blob()], `letterboxd-enveloped-${period.toLowerCase().replace(' ', '-')}.png`, { type: 'image/png' })
  }

  function save(file: File) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  async function run(share: boolean) {
    setMessage('Making your image…')
    try {
      const file = await image()
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch((error: Error) => {
          if (error.name !== 'NotAllowedError') throw error
          save(file)
        })
      } else save(file)
      setMessage('')
    } catch (error) {
      setMessage((error as Error).name === 'AbortError' ? '' : 'The image could not be made. A screenshot will work too.')
    }
  }

  const facts: [string | number, string][] = [
    [allTime ? viewing.uniqueFilms : viewing.totalLogs, allTime ? 'films watched' : 'films logged'],
    [film.matched ? Math.round(film.hours) : '–', 'hours'],
    [viewing.meanRating?.toFixed(1) ?? '–', 'avg stars'],
    [viewing.longestStreak, 'day streak'],
  ]

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="shrink-0" style={{ width: 360 * scale, height: 640 * scale }}>
      <div className="origin-top-left" style={{ width: 360, transform: `scale(${scale})` }}>
      <div ref={card} className="flex h-[640px] w-[360px] shrink-0 flex-col gap-4 bg-ink p-6 text-white">
        <div>
          <p className="text-xs tracking-[0.25em] text-mist">LETTERBOXD ENVELOPED</p>
          <p className={`font-black text-orange ${allTime ? 'text-5xl' : 'text-6xl'}`}>{period}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {facts.map(([value, label]) => (
            <div key={label} className="rounded-md bg-panel p-3">
              <p className="text-2xl font-bold">{value}</p>
              <p className="text-xs text-mist">{label}</p>
            </div>
          ))}
        </div>
        <div className="rounded-md bg-orange p-3 text-ink">
          <p className="text-xs font-semibold">CRITIC TYPE</p>
          <p className="text-lg font-bold">{recap.archetype.name}</p>
        </div>
        {film.matched > 0 && (
          <p className="text-sm text-mist">
            {film.genres.mostWatched.slice(0, 3).map((g) => g.name).join(' · ')}
            <br />
            Top director: <span className="text-white">{film.directors.mostWatched[0]?.name ?? '–'}</span>
          </p>
        )}
        <div className="mt-auto">
          <p className="mb-2 text-xs font-semibold text-green">YOUR TOP FILMS</p>
          <div className="grid grid-cols-3 gap-2">
            {top.map(({ review }) => {
              const poster = posterUrl(films.get(review.key)?.posterPath)
              return (
                <div key={review.key} className="min-w-0 text-center">
                  <div className="flex aspect-[2/3] items-center justify-center overflow-hidden rounded bg-panel">
                    {poster ? (
                      <img src={poster} crossOrigin="anonymous" alt="" className="size-full object-cover" />
                    ) : (
                      <span className="p-1 text-xs">{review.name}</span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-[10px]">{review.name}</p>
                  <p className="text-[10px] text-green">{stars(review.rating)}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      </div>
      </div>
      <div className="flex gap-2">
        <button onClick={() => run(false)} className="rounded bg-orange px-5 py-2 font-semibold text-ink">Download PNG</button>
        <button onClick={() => run(true)} className="rounded border border-line px-5 py-2">Share</button>
      </div>
      {message && <p className="text-sm text-mist">{message}</p>}
    </div>
  )
}
