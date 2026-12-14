import { strFromU8, unzipSync } from 'fflate'
import Papa from 'papaparse'
import { filmKey, type Entry, type LetterboxdExport, type Review } from './types'

export const MAX_ZIP_BYTES = 25 * 1024 * 1024
const MAX_FILE_BYTES = 40 * 1024 * 1024
const WANTED = ['diary.csv', 'reviews.csv', 'ratings.csv', 'watched.csv', 'watchlist.csv']

export class ExportError extends Error {}

export function unzipExport(bytes: Uint8Array): Record<string, string> {
  if (bytes.length > MAX_ZIP_BYTES) throw new ExportError('That ZIP is larger than 25 MB.')
  let tooBig = false
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, {
      filter: (file) => {
        if (!WANTED.includes(file.name)) return false
        if (file.originalSize > MAX_FILE_BYTES) tooBig = true
        return !tooBig
      },
    })
  } catch {
    throw new ExportError('That file could not be opened. Upload the ZIP exactly as Letterboxd gave it to you.')
  }
  if (tooBig) throw new ExportError('A file inside the ZIP is too large.')
  return Object.fromEntries(Object.entries(files).map(([name, data]) => [name, strFromU8(data)]))
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function cleanReview(raw: string): string {
  return raw
    .replace(/<\s*(br|\/p|\/blockquote)\s*\/?\s*>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? whole
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
      return n <= 0x10ffff ? String.fromCodePoint(n) : whole
    })
    .trim()
}

type Row = Record<string, string>

function rows(csv: string | undefined): Row[] {
  if (!csv) return []
  return Papa.parse<Row>(csv.replace(/^\uFEFF/, ''), { header: true, skipEmptyLines: 'greedy' }).data
}

function toEntry(row: Row): Entry | null {
  const name = row['Name']?.trim()
  const date = (row['Watched Date'] || row['Date'] || '').trim()
  if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return null
  const year = Number(row['Year']) || null
  const rating = Number(row['Rating'])
  return {
    key: filmKey(name, year),
    name,
    year,
    date,
    rating: rating >= 0.5 && rating <= 5 ? rating : null,
    rewatch: row['Rewatch']?.trim() === 'Yes',
  }
}

const entries = (csv: string | undefined) =>
  rows(csv)
    .map(toEntry)
    .filter((e): e is Entry => e !== null)

export function parseExport(files: Record<string, string>): LetterboxdExport {
  if (!files['diary.csv'] && !files['watched.csv']) throw new ExportError('This ZIP has no diary.csv or watched.csv.')
  const diary = entries(files['diary.csv'])
  const watched = entries(files['watched.csv'])
  if (!diary.length && !watched.length) throw new ExportError('There are no films in this export yet.')

  const reviews: Review[] = []
  for (const row of rows(files['reviews.csv'])) {
    const entry = toEntry(row)
    const text = cleanReview(row['Review'] ?? '')
    if (entry && text) reviews.push({ ...entry, text })
  }

  return { diary, reviews, ratings: entries(files['ratings.csv']), watched, watchlist: entries(files['watchlist.csv']) }
}

export const readExport = (bytes: Uint8Array) => parseExport(unzipExport(bytes))
