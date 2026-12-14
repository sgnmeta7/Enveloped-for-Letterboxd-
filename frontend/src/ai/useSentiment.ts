import { useEffect, useRef, useState } from 'react'
import type { Scores } from '../lib/judge'
import type { Review } from '../lib/types'
import { MODEL_MB } from './model'

export function useSentiment(reviews: Review[], enabled: boolean) {
  const cache = useRef(new Map<string, number>())
  const [version, setVersion] = useState(0)
  const [status, setStatus] = useState('')
  const [failedFor, setFailedFor] = useState<Review[] | null>(null)

  useEffect(() => {
    const texts = [...new Set(reviews.map((r) => r.text))].filter((t) => !cache.current.has(t))
    if (!enabled || !texts.length) {
      setStatus('')
      return
    }
    const worker = new Worker(new URL('./sentiment.worker.ts', import.meta.url), { type: 'module' })
    const fail = () => {
      setFailedFor(reviews)
      setStatus('The AI model could not run on this device, so films are ranked by your stars.')
    }
    setStatus(`Getting the AI model ready (${MODEL_MB} MB, downloaded once)…`)
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      if (data.type === 'download' && data.percent < 100) setStatus(`Downloading the AI model: ${data.percent}%`)
      if (data.type === 'score') {
        cache.current.set(data.text, data.score)
        setStatus(`Reading your reviews on this device: ${data.done} of ${data.total}`)
        if (data.done % 20 === 0) setVersion((v) => v + 1)
      }
      if (data.type === 'finished') {
        setVersion((v) => v + 1)
        setStatus('')
        worker.terminate()
      }
      if (data.type === 'error') fail()
    }
    worker.postMessage({ texts })
    return () => worker.terminate()
  }, [reviews, enabled])

  const scores: Scores = new Map()
  if (enabled) {
    for (const r of reviews) {
      const score = cache.current.get(r.text)
      if (score !== undefined) scores.set(r.key, score)
    }
  }
  const pending = enabled && failedFor !== reviews && reviews.some((r) => !cache.current.has(r.text))
  return { scores, status, version, pending }
}
