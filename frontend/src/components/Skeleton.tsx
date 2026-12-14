function Bar({ className, delay = 0 }: { className: string; delay?: number }) {
  return <div className={`skeleton rounded ${className}`} style={{ animationDelay: `${delay}s` }} />
}

const LINES = ['w-11/12', 'w-4/5', 'w-full', 'w-2/3', 'w-5/6']

export default function Skeleton({ message, onSkip }: { message: string; onSkip: () => void }) {
  return (
    <div className="space-y-5" aria-busy="true">
      <p role="status" className="typing text-center text-sm font-semibold text-green">
        {message}
      </p>

      <div aria-hidden="true" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-md bg-panel p-4">
            <Bar className="h-8 w-16" delay={i * 0.1} />
            <Bar className="h-3 w-24" delay={i * 0.1 + 0.15} />
          </div>
        ))}
      </div>

      {[0, 1, 2].map((panel) => (
        <div key={panel} aria-hidden="true" className="space-y-3 rounded-md bg-panel p-5">
          <Bar className="h-5 w-44" delay={panel * 0.2} />
          {LINES.map((width, i) => (
            <Bar key={i} className={`h-3 ${width}`} delay={panel * 0.2 + i * 0.12} />
          ))}
        </div>
      ))}

      <div className="text-center">
        <button onClick={onSkip} className="rounded border border-line px-4 py-2 text-sm text-mist">
          Show my stats now
        </button>
      </div>
    </div>
  )
}
