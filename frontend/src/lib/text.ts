import { REVIEWER_TYPES } from '../phrases'
import { mean, median } from './stats'
import type { Review } from './types'

const STOPWORDS = new Set(
  ('a about after again all also am an and any are as at be because been before being but by can could did do does doing down ' +
    'during each even few for from further get got had has have having he her here hers him his how i if in into is it its ' +
    "it's itself just like me more most my no nor not now of off on once only or other our out over own really same she so " +
    'some such than that that\'s the their them then there these they this those through to too under until up very was we ' +
    'were what when where which while who whom why will with would you your im i\'m dont don\'t film movie one').split(' '),
)

const CONNECTORS = new Set(['of', 'and', 'or', 'but', 'to', 'that', 'than', 'is', 'was', 'with'])

export const words = (text: string): string[] => text.toLowerCase().replace(/[’]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? []

export const hasNoCapitals = (text: string) => /\p{Ll}/u.test(text) && !/\p{Lu}/u.test(text)

export function stylometry(reviews: Review[]) {
  const perReview = reviews.map((r) => ({ text: r.text, tokens: words(r.text) }))
  const counts = perReview.map((r) => r.tokens.length)
  const totalWords = counts.reduce((a, b) => a + b, 0)
  const per100 = (mark: RegExp) =>
    totalWords ? (perReview.reduce((n, r) => n + (r.text.match(mark)?.length ?? 0), 0) / totalWords) * 100 : 0
  const lettered = perReview.filter((r) => /\p{L}/u.test(r.text))

  return {
    reviewCount: reviews.length,
    totalWords,
    medianWords: median(counts) ?? 0,
    maxWords: counts.length ? Math.max(...counts) : 0,
    noCapitalsShare: lettered.length ? lettered.filter((r) => hasNoCapitals(r.text)).length / lettered.length : 0,
    exclamationRate: per100(/!/g),
    questionRate: per100(/\?/g),
    typeTokenRatio: median(perReview.filter((r) => r.tokens.length).map((r) => new Set(r.tokens).size / r.tokens.length)) ?? 0,
  }
}

export type Stylometry = ReturnType<typeof stylometry>

export interface Archetype {
  name: string
  blurb: string
}

export function archetype(
  style: Stylometry,
  meanRating: number | null,
  contrarianDelta: number | null,
  scores: number[],
): Archetype {
  const enoughText = style.reviewCount >= 5
  const positiveShare = mean(scores.map((s) => (s > 0.1 ? 1 : 0)))
  if (enoughText && style.medianWords < 18 && (style.noCapitalsShare > 0.7 || style.exclamationRate > 2.5))
    return REVIEWER_TYPES.oneLiner
  if (enoughText && style.medianWords >= 120 && style.typeTokenRatio > 0.55)
    return REVIEWER_TYPES.essayist
  if (meanRating !== null && meanRating >= 4 && positiveShare !== null && positiveShare > 0.75)
    return REVIEWER_TYPES.hype
  if (meanRating !== null && meanRating <= 3.1 && contrarianDelta !== null && contrarianDelta < -0.4)
    return REVIEWER_TYPES.harsh
  return REVIEWER_TYPES.balanced
}

export interface Phrase {
  phrase: string
  count: number
  film: string
  quote: string
}

export function signaturePhrases(reviews: Review[], exclude: string[] = [], limit = 5): Phrase[] {
  const excluded = exclude.map((name) => ` ${words(name).join(' ')} `)
  const found = new Map<string, { count: number; reviews: Set<Review> }>()

  for (const review of reviews) {
    for (const sentence of review.text.split(/[.!?;:\n]+|,\s/)) {
      const tokens = words(sentence)
      for (const size of [2, 3]) {
        for (let i = 0; i + size <= tokens.length; i++) {
          const gram = tokens.slice(i, i + size)
          if (CONNECTORS.has(gram[0]) || STOPWORDS.has(gram[size - 1]) || gram.every((w) => STOPWORDS.has(w))) continue
          const phrase = gram.join(' ')
          const item = found.get(phrase) ?? { count: 0, reviews: new Set<Review>() }
          item.count++
          item.reviews.add(review)
          found.set(phrase, item)
        }
      }
    }
  }

  const candidates = [...found]
    .filter(([phrase, item]) => item.reviews.size >= 2 && !excluded.some((name) => name.includes(` ${phrase} `)))
    .sort(([a, x], [b, y]) => y.count - x.count || b.split(' ').length - a.split(' ').length || a.localeCompare(b))

  const chosen: Phrase[] = []
  const taken: { parts: string[]; reviews: Set<Review> }[] = []
  for (const [phrase, item] of candidates) {
    const parts = phrase.split(' ').filter((w) => !STOPWORDS.has(w))
    const overlaps = taken.some(
      (other) =>
        parts.every((w) => other.parts.includes(w)) ||
        other.parts.every((w) => parts.includes(w)) ||
        (other.reviews.size === item.reviews.size && [...item.reviews].every((r) => other.reviews.has(r))),
    )
    if (overlaps) continue
    const sample = [...item.reviews].sort((a, b) => a.text.length - b.text.length)[0]
    taken.push({ parts, reviews: item.reviews })
    chosen.push({ phrase, count: item.count, film: sample.name, quote: snippet(sample.text, phrase) })
    if (chosen.length === limit) break
  }
  return chosen
}

export function snippet(text: string, around = '', length = 110): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= length) return flat
  const at = Math.max(0, flat.toLowerCase().indexOf(around.split(' ')[0]))
  const start = Math.max(0, Math.min(at - 40, flat.length - length))
  return `${start ? '…' : ''}${flat.slice(start, start + length).trim()}${start + length < flat.length ? '…' : ''}`
}
