import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { MODEL_MB } from './ai/model'
import { useSentiment } from './ai/useSentiment'
import EnvelopeIntro from './components/EnvelopeIntro'
import Skeleton from './components/Skeleton'
import StatsPage from './components/StatsPage'
import Story from './components/Story'
import { lookupFilms } from './lib/api'
import { unlockAudio } from './lib/music'
import { demoData } from './lib/demo'
import { ExportError, MAX_ZIP_BYTES, readExport } from './lib/parse'
import { buildRecap } from './lib/recap'
import { ALL_TIME, diaryFor, diaryYears, filmsFor, reviewsFor } from './lib/stats'
import type { FilmMap, LetterboxdExport, Review } from './lib/types'

const NO_REVIEWS: Review[] = []

export default function App() {
  const [data, setData] = useState<LetterboxdExport | null>(null)
  const [year, setYear] = useState(0)
  const [films, setFilms] = useState<FilmMap>(new Map())
  const [useAi, setUseAi] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [story, setStory] = useState<'closed' | 'envelope' | 'open'>('closed')
  const [loading, setLoading] = useState(false)
  const [looking, setLooking] = useState(false)
  const [demo, setDemo] = useState(false)
  const upload = useRef(0)

  const reviews = useMemo(() => (data ? reviewsFor(data, year) : NO_REVIEWS), [data, year])
  const { scores, status, version, pending } = useSentiment(reviews, useAi)
  const recap = useMemo(
    () => (data ? buildRecap(data, year, films, reviews, scores) : null),
    [data, year, films, reviews, version, useAi],
  )

  useEffect(() => {
    if (loading && data && !looking && !pending) setLoading(false)
  }, [loading, data, looking, pending])

  async function enrich(source: LetterboxdExport, chosen: number, known: FilmMap) {
    const films = chosen === ALL_TIME ? filmsFor(source, ALL_TIME) : [...diaryFor(source, chosen), ...diaryFor(source, chosen - 1)]
    const wanted = films.filter((e) => !known.has(e.key))
    if (!wanted.length) return
    const mine = upload.current
    setLooking(true)
    setNotice('Looking up your films…')
    const result = await lookupFilms(wanted, (done, total) => {
      if (mine === upload.current) setNotice(`Looking up your films: ${done} of ${total}`)
    })
    if (mine !== upload.current) return
    setFilms((current) => new Map([...current, ...result.films]))
    setNotice(result.problem ? `${result.problem} Some film details are missing.` : '')
    setLooking(false)
  }

  async function open(file: File | undefined) {
    if (!file) return
    setError('')
    if (file.size > MAX_ZIP_BYTES) return setError('That ZIP is larger than 25 MB.')
    try {
      const parsed = readExport(new Uint8Array(await file.arrayBuffer()))
      const chosen = ALL_TIME
      upload.current++
      setNotice('')
      setLoading(true)
      setLooking(false)
      setData(parsed)
      setYear(chosen)
      setFilms(new Map())
      setDemo(false)
      await enrich(parsed, chosen, new Map())
    } catch (e) {
      setError(e instanceof ExportError ? e.message : 'That file could not be read.')
    }
  }

  function openDemo() {
    const sample = demoData(new Date().getFullYear())
    upload.current++
    setLoading(true)
    setLooking(false)
    setData(sample.data)
    setFilms(sample.films)
    setYear(ALL_TIME)
    setDemo(true)
    setError('')
    setNotice('')
  }

  useEffect(() => {
    if (new URLSearchParams(location.search).has('demo')) openDemo()
  }, [])

  function chooseYear(next: number) {
    setYear(next)
    if (data && !demo) enrich(data, next, films)
  }

  function startOver() {
    upload.current++
    setData(null)
    setNotice('')
    setError('')
  }

  const drop = (e: DragEvent) => {
    e.preventDefault()
    open(e.dataTransfer.files[0])
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      {!data || !recap ? (
        <div className="mx-auto max-w-xl space-y-6 py-10 text-center">
          <h1 className="text-5xl font-black">
            Letterboxd <span className="text-orange">Enveloped</span>
          </h1>
          <p className="text-mist">Your Letterboxd history, turned into a recap you can share.</p>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={drop}
            className="block cursor-pointer rounded-md bg-panel p-10 hover:bg-line"
          >
            <span className="text-lg font-semibold">Drop your export ZIP here, or click to choose it</span>
            <span className="mt-2 block text-sm text-mist">On Letterboxd: Settings → Data → Export your data</span>
            <input type="file" accept=".zip" className="sr-only"
              onChange={(e) => {
                open(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {error && (
            <p role="alert" className="text-orange">
              {error}
            </p>
          )}
          <label className="flex items-start justify-center gap-2 text-sm text-mist">
            <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} className="mt-1" />
            <span>Let an AI model on this device read my reviews (downloads {MODEL_MB} MB once)</span>
          </label>
          <button onClick={openDemo} className="rounded border border-line px-5 py-2">
            Try it with made-up data
          </button>
          <p className="text-sm text-mist">
            Your ZIP and reviews stay in this browser. Only film titles and release years are sent to our server, to look up film details and soundtrack previews.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <header className="flex flex-wrap items-center gap-3">
            <h1 className="mr-auto text-3xl font-black">
              Letterboxd <span className="text-orange">Enveloped</span>
              {demo && <span className="ml-2 text-sm font-normal text-mist">made-up data</span>}
            </h1>
            {!loading && (
              <select
                value={year}
                aria-label="Year"
                className="rounded-lg border border-line bg-panel px-3 py-2"
                onChange={(e) => chooseYear(Number(e.target.value))}
              >
                <option value={ALL_TIME}>All time ({filmsFor(data, ALL_TIME).length} films)</option>
                {diaryYears(data).map((y) => (
                  <option key={y.year} value={y.year}>
                    {y.year} diary ({y.logs})
                  </option>
                ))}
              </select>
            )}
            {!loading && (
              <button onClick={() => {
                unlockAudio()
                setStory('envelope')
              }} className="rounded bg-orange px-5 py-2 font-semibold text-ink">
                Play my story
              </button>
            )}
            <button onClick={startOver} className="rounded border border-line px-4 py-2">
              Start over
            </button>
          </header>
          {loading ? (
            <Skeleton message={status || notice || 'Opening your export…'} onSkip={() => setLoading(false)} />
          ) : (
            <>
              {[notice, status].filter(Boolean).map((text) => (
                <p key={text} role="status" className="text-sm text-orange">
                  {text}
                </p>
              ))}
              <StatsPage recap={recap} mine={data} />
            </>
          )}
          {story === 'envelope' && (
            <EnvelopeIntro label={year === ALL_TIME ? 'All time' : String(year)} onDone={() => setStory('open')} />
          )}
          {story === 'open' && <Story recap={recap} onClose={() => setStory('closed')} />}
        </div>
      )}
      <footer className="mt-10 border-t border-line pt-4 text-center text-xs text-mist">
        <img src="/tmdb-logo.svg" alt="TMDB" className="mx-auto mb-2 h-8" />
        <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <p className="mt-1">Not affiliated with Letterboxd. Review reading by DistilBERT (Apache 2.0). Music previews from iTunes.</p>
      </footer>
    </main>
  )
}
