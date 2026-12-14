import { posterUrl } from '../lib/format'
import type { Recap } from '../lib/recap'

export default function PosterWall({ recap }: { recap: Recap }) {
  const posters = recap.watched.flatMap((e) => posterUrl(recap.films.get(e.key)?.posterPath, 'w92') ?? [])
  if (!posters.length) return null

  const columns = Math.min(16, Math.max(8, Math.ceil(Math.sqrt(posters.length * 1.5))))
  const tiles = columns * Math.ceil(columns / 1.5)
  const side = 'calc((100dvh + 448px) * 0.75)'

  return (
    <div aria-hidden="true" data-testid="poster-wall" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute top-1/2 left-1/2 grid content-center gap-1.5 opacity-25 brightness-50"
        style={{ width: side, height: side, transform: 'translate(-50%, -50%) rotate(45deg)', gridTemplateColumns: `repeat(${columns}, 1fr)` }}
      >
        {Array.from({ length: tiles }, (_, i) => (
          <img key={i} src={posters[i % posters.length]} alt="" className="aspect-[2/3] w-full rounded object-cover" />
        ))}
      </div>
    </div>
  )
}
