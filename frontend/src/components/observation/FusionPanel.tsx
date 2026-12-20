import { cn } from "cn"
import { TriangleAlert } from "lucide-react"
import type { Observation } from "@/api/types"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { NumText } from "@/components/shared/NumText"
import { Card, CardTitle } from "@/components/ui/card"
import { conflictReason, plausibilityChecks } from "@/lib/reasoning"
import { Meter } from "./Meter"

const SOURCES = 3

export function FusionPanel({ observation }: { observation: Observation }) {
  const { audio, image, fused } = observation
  const checks = plausibilityChecks(observation)
  const passed = checks.filter(({ ok }) => ok).length
  const evidence = [
    { label: "Audio", source: audio, missing: "No recording" },
    { label: "Image", source: image, missing: "No photo" },
  ]

  return (
    <Card className={cn(fused.conflict && "border-implausible")} data-testid="fusion" data-conflict={fused.conflict}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <CardTitle>Combined evidence</CardTitle>
        <p className="flex items-center gap-2 text-sm text-ink">
          <span aria-hidden className="flex gap-1">
            {Array.from({ length: SOURCES }, (_, i) => (
              <span key={i} className={cn("size-2 rounded-full", i < fused.agreement ? "bg-ink" : "border border-ink-secondary")} />
            ))}
          </span>
          <span>
            <NumText>{`${fused.agreement} of ${SOURCES} agree`}</NumText>
          </span>
        </p>
      </div>
      {fused.conflict && (
        <p className="mb-4 flex gap-2 rounded-control bg-implausible/12 px-3 py-2 text-sm text-ink">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-implausible" />
          {conflictReason(observation)}
        </p>
      )}
      <ul className="space-y-3">
        {evidence.map(({ label, source, missing }) => (
          <Meter
            key={label}
            label={
              <>
                {label}
                {source && <span className="ml-2 text-ink-secondary">{source.species}</span>}
              </>
            }
            value={source?.confidence ?? null}
            aside={source ? <ConfidenceBand value={source.confidence} className="-mr-1.5" /> : <span className="text-xs text-ink-secondary">{missing}</span>}
          />
        ))}
        <Meter
          label="Habitat"
          value={passed / checks.length}
          aside={
            <span className="text-xs text-ink-secondary">
              <NumText>{`${passed} of ${checks.length} checks fit`}</NumText>
            </span>
          }
        />
      </ul>
    </Card>
  )
}
