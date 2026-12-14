import { DISAGREEMENT, HABITS, OTHERWISE } from '../phrases'
import { stars } from './format'
import { words } from './text'
import type { Review } from './types'

export type Scores = Map<string, number>

export interface Verdict {
  review: Review
  score: number | null
}

export const MIN_REVIEWS = 10

export interface Ranking {
  basis: 'writing' | 'stars'
  best: Verdict[]
  worst: Verdict[]
}

export function bestAndWorst(reviews: Review[], rated: Review[] | { key: string; rating: number | null }[], scores: Scores): Ranking {
  const scored = reviews.filter((r) => scores.has(r.key)).map((review) => ({ review, score: scores.get(review.key)! }))
  if (scored.length >= MIN_REVIEWS) {
    const band = (score: number) => Math.round(score * 10)
    const sorted = scored.sort(
      (a, b) => band(b.score) - band(a.score) || (b.review.rating ?? 2.75) - (a.review.rating ?? 2.75) || b.score - a.score,
    )
    return {
      basis: 'writing',
      best: sorted.filter((v) => v.score > 0.1).slice(0, 5),
      worst: sorted.filter((v) => v.score < -0.1).reverse().slice(0, 5),
    }
  }
  const byKey = new Map(reviews.map((r) => [r.key, r]))
  const starred = new Map<string, Verdict>()
  for (const item of rated) {
    if (item.rating === null) continue
    const review = byKey.get(item.key) ?? { ...(item as Review), text: '' }
    starred.set(item.key, { review: { ...review, rating: item.rating }, score: null })
  }
  const sorted = [...starred.values()].sort((a, b) => b.review.rating! - a.review.rating!)
  return {
    basis: 'stars',
    best: sorted.filter((v) => v.review.rating! >= 3.5).slice(0, 5),
    worst: sorted.filter((v) => v.review.rating! <= 2.5).reverse().slice(0, 5),
  }
}

export function plotTwists(reviews: Review[], scores: Scores) {
  const scored = reviews.flatMap((review) => {
    const score = scores.get(review.key)
    return score === undefined || review.rating === null ? [] : [{ review, score, rating: review.rating }]
  })
  const gap = (x: (typeof scored)[number]) => x.rating / 2.5 - 1 - x.score
  return {
    campFavorite: scored.filter((x) => x.rating >= 4 && x.score < -0.5).sort((a, b) => gap(b) - gap(a))[0] ?? null,
    reluctantRespect: scored.filter((x) => x.rating <= 2.5 && x.score > 0.5).sort((a, b) => gap(a) - gap(b))[0] ?? null,
  }
}

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

export function quip(review: Review, score: number | null): string {
  const count = words(review.text).length
  const { rating, rewatch, text } = review
  const lines: string[] = []

  if (score !== null && rating !== null && rating >= 4 && score < -0.5) lines.push(...DISAGREEMENT.highStarsBadWords)
  else if (score !== null && rating !== null && rating <= 2.5 && score > 0.5) lines.push(...DISAGREEMENT.lowStarsNiceWords)

  if (!lines.length) {
    if (rating === 5) lines.push(...HABITS.fiveStars)
    if (rating !== null && rating <= 1) lines.push(...HABITS.oneStarOrLess)
    if (rewatch) lines.push(...HABITS.rewatch)
    if (count >= 150) lines.push(...HABITS.veryLong)
    if (count > 0 && count <= 4) lines.push(...HABITS.veryShort)
    if ((text.match(/!/g)?.length ?? 0) >= 3) lines.push(...HABITS.exclamations)
    if (/\p{L}/u.test(text) && text === text.toUpperCase() && count > 2) lines.push(...HABITS.allCaps)
    if (/\b(cry|cried|crying|sobbed|tears)\b/i.test(text)) lines.push(...HABITS.crying)
    if ((text.match(/\?/g)?.length ?? 0) >= 2) lines.push(...HABITS.questions)
  }

  if (!lines.length) {
    if (score !== null && score > 0.4 && (rating === null || rating >= 3.5)) lines.push(...OTHERWISE.positive)
    else if (score !== null && score < -0.4 && (rating === null || rating <= 2.5)) lines.push(...OTHERWISE.negative)
    else if (rating !== null && rating >= 4) lines.push(...OTHERWISE.highStars)
    else if (rating !== null && rating <= 2) lines.push(...OTHERWISE.lowStars)
    else lines.push(...OTHERWISE.middle)
  }

  const line = lines[hash(review.key) % lines.length] ?? ''
  return line.replaceAll('{stars}', stars(rating)).replaceAll('{words}', count === 1 ? 'One word' : `${count} words`)
}
