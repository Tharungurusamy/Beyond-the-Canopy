import { cn } from "cn"
import { shimmer } from "@/components/ui/skeleton"

const COLS = 72
const ROWS = 20

// Two phrases of falling notes over a low hum: the outline of a real call.
const cells = Array.from({ length: COLS }, (_, x) => {
  const column = (x + 32) % 36 // starts four columns in
  const step = column % 7
  const inPhrase = column < 28
  const centre = 4 + Math.floor(column / 7) + step * 1.2
  return Array.from({ length: ROWS }, (_, y) => {
    const call = inPhrase && step < 5 ? Math.exp(-((y - centre) ** 2) / 2) : 0
    const hum = Math.exp(-((ROWS - y) ** 2) / 10) * (0.5 + 0.3 * Math.sin(x * 1.7))
    return { x, y, opacity: Math.max(call, hum) }
  })
})
  .flat()
  .filter((cell) => cell.opacity > 0.12)

export function SpectrogramSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading spectrogram"
      className={cn("h-40 w-full rounded-control border border-line bg-canvas", shimmer, className)}
    >
      <svg viewBox={`0 0 ${COLS} ${ROWS}`} preserveAspectRatio="none" aria-hidden className="size-full fill-ink-muted">
        {cells.map(({ x, y, opacity }) => (
          <rect key={`${x}-${y}`} x={x + 0.1} y={y + 0.1} width={0.8} height={0.8} opacity={opacity * 0.5} />
        ))}
      </svg>
    </div>
  )
}
