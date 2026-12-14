export const stars = (rating: number | null) =>
  rating === null ? '' : `${'★'.repeat(Math.floor(rating))}${rating % 1 ? '½' : ''}`

export const signed = (n: number, digits = 2) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}`

const regions = new Intl.DisplayNames(['en'], { type: 'region' })
const languages = new Intl.DisplayNames(['en'], { type: 'language' })
const safe = (names: Intl.DisplayNames, code: string) => {
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}
export const countryName = (code: string) => safe(regions, code)
export const languageName = (code: string) => safe(languages, code)

export const posterUrl = (path: string | null | undefined, size = 'w185') =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null
