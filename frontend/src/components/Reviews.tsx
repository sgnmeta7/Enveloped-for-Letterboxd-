import { posterUrl, stars } from '../lib/format'
import { quip, type Verdict } from '../lib/judge'
import { snippet } from '../lib/text'
import type { FilmMap } from '../lib/types'

export function ReviewCard({ verdict, films }: { verdict: Verdict; films: FilmMap }) {
  const { review, score } = verdict
  const poster = posterUrl(films.get(review.key)?.posterPath, 'w92')
  return (
    <li className="flex gap-3">
      {poster && <img src={poster} alt="" className="h-20 w-14 shrink-0 rounded object-cover" loading="lazy" />}
      <div className="min-w-0">
        <p className="font-medium">
          {review.name} <span className="text-mist">{review.year}</span> <span className="text-green">{stars(review.rating)}</span>
        </p>
        {review.text && (
          <>
            <p className="mt-0.5 text-sm text-mist">“{snippet(review.text)}”</p>
            <p className="mt-1 text-sm text-orange italic">{quip(review, score)}</p>
          </>
        )}
      </div>
    </li>
  )
}
