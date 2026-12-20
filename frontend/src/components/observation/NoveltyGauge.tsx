import { cn } from "cn"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { atypicalFrom, noveltyZone, type NoveltyZone } from "@/lib/reasoning"

const CX = 130
const CY = 124
const R = 84

/** A point on the dial. 0 is the left end, 1 the right. */
function at(value: number, radius: number) {
  const angle = Math.PI * (1 - value)
  return { x: CX + radius * Math.cos(angle), y: CY - radius * Math.sin(angle) }
}

function arc(from: number, to: number) {
  const start = at(from, R)
  const end = at(to, R)
  return `M${start.x} ${start.y}A${R} ${R} 0 0 1 ${end.x} ${end.y}`
}

const MEANING: Record<NoveltyZone, string> = {
  Familiar: "Close to sounds and photos the model already knows.",
  Atypical: "Unusual, but still within reach of a known species.",
  Novel: "Further from every known species than the threshold allows.",
}

export function NoveltyGauge({ distance, threshold }: { distance: number; threshold: number }) {
  const value = Math.min(Math.max(distance, 0), 1)
  const atypical = atypicalFrom(threshold)
  const zone = noveltyZone(distance, threshold)
  // Only Novel gets a hue, because colour means outcome and orange means unknown.
  const zones = [
    { name: "Familiar", from: 0, to: atypical, className: "stroke-line-hover" },
    { name: "Atypical", from: atypical, to: threshold, className: "stroke-ink-secondary" },
    { name: "Novel", from: threshold, to: 1, className: "stroke-unknown" },
  ] as const

  return (
    <Card>
      <CardHeader>
        <CardTitle>Novelty</CardTitle>
        <CardDescription>{MEANING[zone]}</CardDescription>
      </CardHeader>
      <svg
        viewBox="0 0 260 136"
        role="img"
        aria-label={`Novelty: ${zone}. Distance ${distance.toFixed(2)}, threshold ${threshold.toFixed(2)}.`}
        className="mx-auto block w-full max-w-80"
      >
        {zones.map(({ name, from, to, className }) => {
          const label = at((from + to) / 2, R + 16)
          return (
            <g key={name}>
              <path d={arc(from + (from > 0 ? 0.008 : 0), to - (to < 1 ? 0.008 : 0))} fill="none" strokeWidth={12} className={className} />
              <text
                {...label}
                textAnchor={label.x < CX - 20 ? "end" : label.x > CX + 20 ? "start" : "middle"}
                className={cn("text-[11px]", name === zone ? "fill-ink font-semibold" : "fill-ink-secondary")}
              >
                {name}
              </text>
            </g>
          )
        })}
        <g className="animate-needle" style={{ transform: `rotate(${value * 180}deg)`, transformOrigin: `${CX}px ${CY}px` }} data-testid="needle">
          <path d={`M${CX - R + 14} ${CY}L${CX} ${CY - 4}V${CY + 4}Z`} className="fill-ink" />
        </g>
        <circle cx={CX} cy={CY} r={7} strokeWidth={3} className="fill-surface stroke-ink" />
      </svg>
      <p className="num mt-3 text-center text-sm text-ink-secondary">
        distance <span className="text-ink">{distance.toFixed(2)}</span> · threshold <span className="text-ink">{threshold.toFixed(2)}</span>
      </p>
    </Card>
  )
}
