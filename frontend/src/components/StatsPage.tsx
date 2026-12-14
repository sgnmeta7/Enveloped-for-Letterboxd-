import { useState } from 'react'
import type { FilmStats, Ranked, Take } from '../lib/enrich'
import { countryName, languageName, posterUrl, signed, stars } from '../lib/format'
import type { Recap } from '../lib/recap'
import { ALL_TIME, diaryYears, MONTHS } from '../lib/stats'
import type { LetterboxdExport } from '../lib/types'
import Calendar from './Calendar'
import Compare from './Compare'
import { ReviewCard } from './Reviews'
import { Columns, RankList, Section, Stat } from './ui'
import WorldMap from './WorldMap'

type GroupKey = 'cast' | 'directors' | 'writers' | 'cinematographers' | 'composers' | 'editors' | 'studios'
type Sort = 'mostWatched' | 'highestRated'

const PEOPLE: [GroupKey, string][] = [
  ['cast', 'Stars'],
  ['directors', 'Directors'],
  ['writers', 'Writers'],
  ['cinematographers', 'Cinematography'],
  ['composers', 'Music'],
  ['editors', 'Editing'],
  ['studios', 'Studios'],
]

function Takes({ title, takes }: { title: string; takes: Take[] }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      {!takes.length && <p className="text-sm text-mist">Nothing to report.</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {takes.map((t) => (
          <li key={t.key} className="flex justify-between gap-3">
            <span className="truncate">{t.name}</span>
            <span className="shrink-0 text-mist">
              {stars(t.rating)} vs {t.average.toFixed(1)} ({signed(t.delta, 1)})
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function YearOverYear({ recap }: { recap: Recap }) {
  const { viewing, film, previous } = recap
  if (!previous) return null
  const changes: [string, number | null, number | null][] = [
    ['Diary entries', viewing.totalLogs, previous.viewing.totalLogs],
    ['Different films', viewing.uniqueFilms, previous.viewing.uniqueFilms],
    ['Hours', film.matched ? film.hours : null, previous.film.matched ? previous.film.hours : null],
    ['Average rating', viewing.meanRating, previous.viewing.meanRating],
    ['Films reviewed', viewing.reviewCount, previous.reviews],
    ['Longest streak (days)', viewing.longestStreak, previous.viewing.longestStreak],
  ]
  const show = (n: number | null) => (n === null ? '–' : Number.isInteger(n) ? n : n.toFixed(2))

  return (
    <Section title={`${recap.year} against ${recap.year - 1}`}>
      <table className="w-full text-sm">
        <thead className="text-left text-mist">
          <tr>
            <th className="font-normal" />
            <th className="font-normal">{recap.year}</th>
            <th className="font-normal">{recap.year - 1}</th>
            <th className="font-normal">Change</th>
          </tr>
        </thead>
        <tbody>
          {changes.map(([label, now, before]) => (
            <tr key={label} className="border-t border-line">
              <td className="py-1.5">{label}</td>
              <td>{show(now)}</td>
              <td className="text-mist">{show(before)}</td>
              <td className={now !== null && before !== null && now < before ? 'text-orange' : 'text-green'}>
                {now === null || before === null ? '–' : signed(now - before, Number.isInteger(now - before) ? 0 : 2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  )
}

export default function StatsPage({ recap, mine }: { recap: Recap; mine: LetterboxdExport }) {
  const [sort, setSort] = useState<Sort>('mostWatched')
  const { viewing, film, ranking, films } = recap
  const hasFilmData = film.matched > 0
  const byWriting = ranking.basis === 'writing'
  const { watched } = recap
  const allTime = recap.year === ALL_TIME
  const calendarYears = allTime ? diaryYears(mine).map((y) => y.year) : [recap.year]

  return (
    <div className="space-y-5">
      <p className="text-sm text-mist">
        {allTime
          ? 'Every film you have marked watched. Date charts use your diary, the only place that records when you watched.'
          : `Only films in your ${recap.year} diary. Choose All time to include everything you have watched.`}
      </p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat tone="orange" value={viewing.uniqueFilms} label={allTime ? 'Films watched' : 'Different films'} />
        <Stat tone="green" value={hasFilmData ? Math.round(film.hours) : '–'} label="Hours watched" />
        <Stat tone="blue" value={viewing.meanRating?.toFixed(2) ?? '–'} label="Average rating" />
        <Stat tone="orange" value={viewing.reviewCount} label="Films reviewed" />
        <Stat tone="green" value={viewing.totalLogs} label="Diary entries" />
        <Stat tone="blue" value={`${viewing.rewatchPercent}%`} label={`Rewatches (${viewing.rewatches})`} />
        <Stat tone="orange" value={viewing.longestStreak} label="Longest streak, days" />
        <Stat tone="green" value={film.medianReleaseYear ? Math.round(film.medianReleaseYear) : '–'} label="Median release year" />
      </div>

      <YearOverYear recap={recap} />

      {viewing.totalLogs > 0 && (
        <>
          <Section title="Watch calendar" note="From your diary.">
            <div className="space-y-5">
              {calendarYears.map((y) => (
                <div key={y}>
                  {allTime && <h3 className="mb-2 text-sm font-medium">{y}</h3>}
                  <Calendar year={y} days={viewing.calendar} />
                </div>
              ))}
            </div>
          </Section>

          {!allTime && (
            <Section title="Films by week">
              <Columns
                values={viewing.weeks}
                labels={viewing.weeks.map((_, i) => (i % 9 === 0 ? `${i + 1}` : ''))}
                titles={viewing.weeks.map((_, i) => `Week ${i + 1}`)}
              />
            </Section>
          )}

          <Section title="By month">
            <Columns values={viewing.months} labels={MONTHS.map((m) => m.slice(0, 3))} titles={MONTHS} />
          </Section>
        </>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Section title="Your ratings">
          <Columns
            values={viewing.histogram}
            labels={viewing.histogram.map((_, i) => (i % 2 ? `${(i + 1) / 2}★` : ''))}
            titles={viewing.histogram.map((_, i) => `${(i + 1) / 2} stars`)}
          />
        </Section>
        <Section title="Release decades">
          {film.decades.length ? (
            <Columns
              values={film.decades.map(([, n]) => n)}
              labels={film.decades.map(([d]) => `${d}s`)}
              titles={film.decades.map(([d]) => `${d}s`)}
            />
          ) : (
            <p className="text-sm text-mist">Needs film details.</p>
          )}
        </Section>
      </div>

      {viewing.milestones.length > 0 && (
        <Section title="Milestones">
          <ul className="space-y-1 text-sm">
            {viewing.milestones.map((m) => (
              <li key={m.label} className="flex justify-between gap-3">
                <span className="text-mist">{m.label}</span>
                <span className="truncate">
                  {m.entry.name} · {m.entry.date}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section
        title={byWriting ? 'Best and worst, from your writing' : 'Best and worst, from your stars'}
        note={
          byWriting
            ? 'Judged by how each review sounds. Sarcasm can fool it.'
            : 'Ranked by stars until the AI model has read 10 of your reviews.'
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { title: 'Top', list: ranking.best },
            { title: 'Bottom', list: ranking.worst },
          ].map(({ title, list }) => (
            <div key={title}>
              <h3 className="mb-2 font-medium">{title}</h3>
              {!list.length && <p className="text-sm text-mist">Nothing qualifies.</p>}
              <ul className="space-y-3">
                {list.map((v) => (
                  <ReviewCard key={v.review.key} verdict={v} films={films} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {recap.reviews.length > 0 && (
        <Section title="Every review, with commentary">
          <ul className="max-h-[32rem] space-y-3 overflow-y-auto pr-2">
            {recap.reviews.map((r) => (
              <ReviewCard key={r.key} films={films} verdict={{ review: r, score: recap.scores.get(r.key) ?? null }} />
            ))}
          </ul>
        </Section>
      )}

      {hasFilmData ? (
        <>
          <p className="text-sm text-mist">
            Film details found for {film.matched} of {film.total} films.
          </p>
          <div className="grid gap-5 md:grid-cols-3">
            <Section title="Genres">
              <RankList items={film.genres.mostWatched} />
            </Section>
            <Section title="Countries">
              <RankList items={film.countries.mostWatched} label={countryName} />
            </Section>
            <Section title="Languages">
              <RankList items={film.languages.mostWatched} label={languageName} />
            </Section>
          </div>
          <Section title="World map">
            <WorldMap countries={film.countries.all} />
          </Section>
          <div className="flex gap-2">
            {(
              [
                ['mostWatched', 'Most watched'],
                ['highestRated', 'Highest rated'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setSort(key)}
                aria-pressed={sort === key}
                className={`rounded border px-4 py-1.5 text-sm ${sort === key ? 'border-orange bg-orange text-ink' : 'border-line'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {PEOPLE.map(([key, label]) => (
              <Section key={key} title={label}>
                <RankList items={film[key][sort] as Ranked[]} />
              </Section>
            ))}
          </div>
          <Section title="Highs and lows" note="Your stars against the TMDB audience average, out of 5.">
            <div className="grid gap-6 md:grid-cols-2">
              <Takes title="You liked more" takes={film.highs} />
              <Takes title="You liked less" takes={film.lows} />
            </div>
          </Section>
        </>
      ) : (
        <Section title="Film details">
          <p className="text-sm text-mist">Genres, people, countries and runtimes appear here once films are looked up.</p>
        </Section>
      )}

      <Section title="Films watched">
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
          {watched.map((e) => {
            const poster = posterUrl(films.get(e.key)?.posterPath)
            return (
              <li key={e.key} title={e.name} className="flex aspect-[2/3] items-center justify-center overflow-hidden rounded bg-line text-center">
                {poster ? (
                  <img src={poster} alt={e.name} loading="lazy" className="size-full object-cover" />
                ) : (
                  <span className="p-1 text-xs">{e.name}</span>
                )}
              </li>
            )
          })}
        </ul>
      </Section>

      <Compare mine={mine} />
    </div>
  )
}
