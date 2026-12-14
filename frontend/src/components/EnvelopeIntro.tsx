import { useAnimate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

const WIDTH = 288
const HEIGHT = 192

export default function EnvelopeIntro({ label, onDone }: { label: string; onDone: () => void }) {
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const reduced = useReducedMotion()
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    if (reduced) {
      done.current()
      return
    }
    let cancelled = false
    const root = scope.current
    const find = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!

    async function play() {
      const envelope = find('envelope')
      const flap = find('flap')
      const letter = find('letter')
      await animate(envelope, { opacity: [0, 1], scale: [0.5, 1], rotate: [-8, 0] }, { duration: 0.55, ease: 'backOut' })
      await animate(find('seal'), { scale: [1, 1.3, 0] }, { duration: 0.35, delay: 0.2 })
      await animate(flap, { rotateX: 180 }, { duration: 0.55, ease: 'easeInOut' })
      flap.style.zIndex = '0'
      await animate(letter, { y: -150 }, { duration: 0.6, ease: 'easeOut' })
      if (cancelled) return

      letter.style.zIndex = '5'
      const width = Math.min(448, window.innerWidth)
      const height = window.innerHeight
      await Promise.all([
        animate(
          letter,
          { y: 0, width, height, left: (WIDTH - width) / 2, top: (HEIGHT - height) / 2, borderRadius: 0 },
          { duration: 0.75, ease: [0.7, 0, 0.2, 1] },
        ),
        animate(find('words'), { opacity: 0, scale: 2.2 }, { duration: 0.6 }),
      ])
      if (!cancelled) done.current()
    }
    play()

    const skip = (e: KeyboardEvent) => e.key === 'Escape' && done.current()
    window.addEventListener('keydown', skip)
    return () => {
      cancelled = true
      window.removeEventListener('keydown', skip)
    }
  }, [animate, reduced, scope])

  return (
    <div
      ref={scope}
      onClick={() => done.current()}
      className="fixed inset-0 z-20 flex cursor-pointer items-center justify-center overflow-hidden bg-ink"
      role="dialog"
      aria-label="Opening your story. Press Escape to skip."
    >
      <div data-part="envelope" className="relative" style={{ width: WIDTH, height: HEIGHT, perspective: 900, opacity: 0 }}>
        <div className="absolute inset-0 rounded-md bg-[#b35900]" />
        <div
          data-part="letter"
          className="absolute flex items-center justify-center overflow-hidden rounded bg-panel text-center"
          style={{ left: 16, top: 12, width: WIDTH - 32, height: HEIGHT - 24, zIndex: 1 }}
        >
          <div data-part="words">
            <p className="text-xs font-semibold tracking-[0.2em] text-mist">LETTERBOXD ENVELOPED</p>
            <p className="mt-2 text-3xl font-black text-green">{label}</p>
          </div>
        </div>
        <div
          className="absolute inset-0 rounded-md bg-orange"
          style={{ clipPath: 'polygon(0 0, 50% 58%, 100% 0, 100% 100%, 0 100%)', zIndex: 2 }}
        />
        <div
          data-part="flap"
          className="absolute inset-x-0 top-0 bg-[#e67300]"
          style={{ height: '60%', clipPath: 'polygon(0 0, 100% 0, 50% 100%)', transformOrigin: 'top', zIndex: 3 }}
        />
        <div
          data-part="seal"
          className="absolute flex size-12 items-center justify-center rounded-full bg-green text-2xl text-ink"
          style={{ left: WIDTH / 2 - 24, top: HEIGHT * 0.6 - 30, zIndex: 4 }}
        >
          ★
        </div>
      </div>
      <p className="absolute bottom-8 text-sm text-mist">Tap to skip</p>
    </div>
  )
}
