const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

export interface Track {
  title: string
  artist: string
  previewUrl: string
  link: string | null
}

export interface Named {
  name: string
  year: number | null
}

const found = new Map<string, Promise<Track | null>>()

function lookup({ name, year }: Named): Promise<Track | null> {
  const key = `${name}|${year ?? ''}`
  let track = found.get(key)
  if (!track) {
    track = fetch(`${API_URL}/api/music`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, year }),
      signal: AbortSignal.timeout(15_000),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status))
        return ((await r.json()) as { track: Track | null }).track
      })
      .catch(() => {
        found.delete(key)
        return null
      })
    found.set(key, track)
  }
  return track
}

export async function firstTrack(films: Named[]): Promise<Track | null> {
  for (const film of films.slice(0, 4)) {
    const track = await lookup(film)
    if (track) return track
  }
  return null
}

const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='
let element: HTMLAudioElement | null = null

export function player(): HTMLAudioElement {
  if (!element) {
    element = document.createElement('audio')
    element.loop = true
    element.preload = 'auto'
    document.body.append(element)
  }
  return element
}

export function unlockAudio() {
  const audio = player()
  audio.src = SILENCE
  audio.play().catch(() => {})
}
