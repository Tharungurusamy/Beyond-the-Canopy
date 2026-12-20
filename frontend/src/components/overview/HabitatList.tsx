import { NumText } from "@/components/shared/NumText"
import { OutcomeLegend } from "@/components/shared/chart"
import { OUTCOMES } from "@/components/shared/OutcomeBadge"
import { DETECTIONS, type byHabitat } from "@/lib/briefing"

export function HabitatList({ data }: { data: ReturnType<typeof byHabitat> }) {
  const max = data[0].total
  return (
    <>
      <ul className="flex flex-1 flex-col justify-between gap-4">
        {data.map(({ habitat, sites, total, counts }) => (
          <li key={habitat}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 text-ink">
                {habitat[0].toUpperCase() + habitat.slice(1)}
                <span className="ml-2 text-xs text-ink-secondary">
                  <NumText>{sites.join(", ")}</NumText>
                </span>
              </span>
              <span className="num text-ink">{total}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-overlay">
              <div className="flex h-full origin-left animate-grow gap-0.5 overflow-hidden rounded-full" style={{ width: `${(total / max) * 100}%` }}>
                {DETECTIONS.filter((outcome) => counts[outcome] > 0).map((outcome) => (
                  <span key={outcome} style={{ flexGrow: counts[outcome], background: `var(--${OUTCOMES[outcome].token})` }}>
                    <span className="num sr-only">{`${OUTCOMES[outcome].label}: ${counts[outcome]}`}</span>
                  </span>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <OutcomeLegend outcomes={DETECTIONS} />
    </>
  )
}
