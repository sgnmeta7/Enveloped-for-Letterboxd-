import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { countryName, signed, stars } from '../lib/format'
import { STORY } from '../phrases'
import { quip } from '../lib/judge'
import { firstTrack, player, type Named, type Track } from '../lib/music'
import type { Recap } from '../lib/recap'
import { ALL_TIME } from '../lib/stats'
import { snippet } from '../lib/text'
import Poster from './Poster'
import PosterWall from './PosterWall'
import { ReviewCard } from './Reviews'

const SECONDS = 8

interface Slide {
  id: string
  color: string
  body: ReactNode
  music: Named[]
}

const Kicker = ({ children }: { children: ReactNode }) => <p className="text-sm font-semibold tracking-[0.2em] text-mist">{children}</p>
const Big = ({ children }: { children: ReactNode }) => <p className="text-4xl leading-tight font-black">{children}</p>

function slides(recap: Recap): Slide[] {
  const { viewing, film, style, ranking, twists, phrases, films } = recap
  const list: Slide[] = []
  const best = ranking.best.map((v) => v.review)
  const add = (id: string, color: string, body: ReactNode, music: Named[] = []) => list.push({ id, color, body, music })

  const allTime = recap.year === ALL_TIME
  add('volume', '#2c3440', (
    <>
      <Kicker>{allTime ? STORY.headingAllTime : STORY.headingYear.replace('{year}', String(recap.year))}</Kicker>
      <Big>
        <span className="text-orange">{allTime ? viewing.uniqueFilms : viewing.totalLogs}</span> {allTime ? STORY.filmsWatched : STORY.filmsLogged}
        {film.matched > 0 && <>, <span className="text-green">{Math.round(film.hours)}</span> {STORY.hours}</>}.
      </Big>
      {viewing.peakMonth.count > 0 && (
        <p className="text-lg text-mist">
          {STORY.busiestMonth.replace('{month}', viewing.peakMonth.month).replace('{count}', String(viewing.peakMonth.count))}
        </p>
      )}
    </>
  ), [...best.slice(1), ...best.slice(0, 1)])

  add('critic', '#14181c', (
    <>
      <Kicker>{STORY.criticType}</Kicker>
      <Big>{recap.archetype.name}</Big>
      <p className="text-lg">{recap.archetype.blurb}</p>
      {style.reviewCount > 0 && (
        <p className="text-mist">
          {style.reviewCount} reviews · typically {Math.round(style.medianWords)} words · {Math.round(style.noCapitalsShare * 100)}% without
          a capital letter · {style.exclamationRate.toFixed(1)} “!” per 100 words
        </p>
      )}
    </>
  ))

  if (phrases.length) {
    add('phrases', '#2c3440', (
      <>
        <Kicker>{STORY.repeatedPhrases}</Kicker>
        {phrases.slice(0, 3).map((p) => (
          <div key={p.phrase}>
            <p className="text-2xl font-bold text-green">
              “{p.phrase}” <span className="text-base text-mist">×{p.count}</span>
            </p>
            <p className="text-sm text-mist">
              {p.film}: “{p.quote}”
            </p>
          </div>
        ))}
      </>
    ), phrases.slice(0, 3).flatMap((p) => recap.watched.find((e) => e.name === p.film) ?? []))
  }

  for (const [id, color, title, verdicts] of [
    ['best', '#14181c', STORY.bestFilms, ranking.best],
    ['worst', '#2c3440', STORY.worstFilms, ranking.worst],
  ] as const) {
    if (!verdicts.length) continue
    add(id, color, (
      <>
        <Kicker>{title}</Kicker>
        <ul className="space-y-4">
          {verdicts.slice(0, 3).map((v) => (
            <ReviewCard key={v.review.key} verdict={v} films={films} />
          ))}
        </ul>
        <p className="text-xs text-mist">Judged from your {ranking.basis === 'writing' ? 'writing' : 'star ratings'}.</p>
      </>
    ), verdicts.map((v) => v.review))
  }

  const twisted = [
    { item: twists.campFavorite, title: STORY.lovedButComplained },
    { item: twists.reluctantRespect, title: STORY.praisedButLowStars },
  ].flatMap(({ item, title }) => (item ? [{ item, title }] : []))
  if (twisted.length) {
    add('twist', '#14181c', (
      <>
        <Kicker>{STORY.plotTwist}</Kicker>
        {twisted.map(({ item, title }) => (
          <div key={title}>
            <p className="text-mist">{title}</p>
            <p className="text-2xl font-bold">
              {item.review.name} <span className="text-green">{stars(item.rating)}</span>
            </p>
            <p>“{snippet(item.review.text)}”</p>
            <p className="text-sm text-orange italic">{quip(item.review, item.score)}</p>
          </div>
        ))}
      </>
    ), twisted.map(({ item }) => item.review))
  }

  if (film.matched) {
    const top = (items: { name: string }[], label = (n: string) => n) => items.slice(0, 3).map((i) => label(i.name)).join(', ')
    add('taste', '#2c3440', (
      <>
        <Kicker>{STORY.taste}</Kicker>
        {[
          ['Genres', top(film.genres.mostWatched)],
          ['Directors', top(film.directors.mostWatched)],
          ['Stars', top(film.cast.mostWatched)],
          ['Countries', top(film.countries.mostWatched, countryName)],
          ['Median release year', film.medianReleaseYear ? String(Math.round(film.medianReleaseYear)) : ''],
        ].map(([label, value]) =>
          value ? (
            <div key={label}>
              <p className="text-sm text-mist">{label}</p>
              <p className="text-xl font-semibold">{value}</p>
            </div>
          ) : null,
        )}
      </>
    ))
  }

  if (film.contrarianDelta !== null) {
    const delta = film.contrarianDelta
    add('takes', '#14181c', (
      <>
        <Kicker>{STORY.crowd}</Kicker>
        <Big>
          <span className="text-orange">{signed(delta)}</span> stars
        </Big>
        <p className="text-lg">
          {delta > 0.2 ? STORY.moreGenerous : delta < -0.2 ? STORY.harderToPlease : STORY.inStep}
        </p>
        {[
          { take: film.highs[0], title: STORY.underrated },
          { take: film.lows[0], title: STORY.overrated },
        ].map(({ take, title }) =>
          take ? (
            <div key={title}>
              <p className="text-mist">{title}</p>
              <p className="text-2xl font-bold">{take.name}</p>
              <p>
                You: {stars(take.rating)} · Crowd: {take.average.toFixed(1)}
              </p>
            </div>
          ) : null,
        )}
      </>
    ), [...film.highs.slice(0, 2), ...film.lows.slice(0, 2)])
  }

  add('summary', '#14181c', <Poster recap={recap} />, best)
  return list
}

export default function Story({ recap, onClose }: { recap: Recap; onClose: () => void }) {
  const list = slides(recap)
  const [index, setIndex] = useState(0)
  const [held, setHeld] = useState(false)
  const pressedAt = useRef(0)
  const [track, setTrack] = useState<Track | null>(null)
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const at = Math.min(index, list.length - 1)
  const last = at === list.length - 1
  const go = useCallback((step: number) => setIndex((i) => Math.max(0, Math.min(list.length - 1, i + step))), [list.length])

  const wanted = JSON.stringify(list[at].music.slice(0, 4).map(({ name, year }) => ({ name, year })))
  useEffect(() => {
    let current = true
    firstTrack(JSON.parse(wanted) as Named[]).then((next) => {
      if (current && next) setTrack(next)
    })
    return () => {
      current = false
    }
  }, [wanted])

  const play = useCallback(() => {
    player()
      .play()
      .then(() => setBlocked(false))
      .catch((error: Error) => error.name === 'NotAllowedError' && setBlocked(true))
  }, [])

  useEffect(() => {
    if (!track) return
    const audio = player()
    if (audio.src !== track.previewUrl) audio.src = track.previewUrl
    audio.volume = 0.6
    play()
  }, [track, play])

  useEffect(() => {
    player().muted = muted
  }, [muted])

  useEffect(() => {
    const visibility = () => (document.hidden ? player().pause() : play())
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      player().pause()
      player().removeAttribute('src')
    }
  }, [play])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  return (
    <div className="fixed inset-0 z-10 flex justify-center bg-black">
      <div className="relative flex w-full max-w-md flex-col overflow-hidden select-none" style={{ background: list[at].color }}>
        <style>{'@keyframes fill { from { width: 0 } to { width: 100% } }'}</style>
        <PosterWall recap={recap} />
        <div className="relative flex gap-1 p-3">
          {list.map((slide, i) => (
            <div key={slide.id} className="h-1 flex-1 overflow-hidden bg-line">
              {i < at && <div className="h-full bg-green" />}
              {i === at && (
                <div
                  className="h-full bg-green"
                  style={
                    last
                      ? { width: '100%' }
                      : { animation: `fill ${SECONDS}s linear both`, animationPlayState: held ? 'paused' : 'running' }
                  }
                  onAnimationEnd={() => go(1)}
                />
              )}
            </div>
          ))}
        </div>
        <div className="relative flex justify-end gap-2 px-3">
          {track && (
            <button
              onClick={() => {
                if (blocked) play()
                else setMuted((m) => !m)
              }}
              className="min-h-10 rounded bg-panel px-3 text-sm"
              aria-pressed={muted}
            >
              {blocked ? 'Tap for sound' : muted ? 'Sound off' : 'Sound on'}
            </button>
          )}
          <button onClick={onClose} className="min-h-10 rounded bg-panel px-3 text-sm">
            Close ✕
          </button>
        </div>
        <div
          key={list[at].id}
          className="rise relative flex flex-1 flex-col justify-center-safe gap-5 overflow-y-auto p-6"
          onPointerDown={() => {
            pressedAt.current = Date.now()
            setHeld(true)
          }}
          onPointerUp={(e) => {
            setHeld(false)
            if (Date.now() - pressedAt.current > 300 || (e.target as Element).closest('button')) return
            const box = e.currentTarget.getBoundingClientRect()
            go(e.clientX - box.left < box.width * 0.3 ? -1 : 1)
          }}
          onPointerCancel={() => setHeld(false)}
          onPointerLeave={() => setHeld(false)}
        >
          {list[at].body}
        </div>
        {track && (
          <a
            href={track.link ?? undefined}
            target="_blank"
            rel="noreferrer"
            className="relative mx-3 mb-3 block truncate rounded bg-panel px-3 py-2 text-xs"
          >
            ♪ {track.title} · {track.artist} <span className="text-mist">· preview from iTunes ↗</span>
          </a>
        )}
      </div>
    </div>
  )
}
