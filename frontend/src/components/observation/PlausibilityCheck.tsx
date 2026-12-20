import { Check, TriangleAlert } from "lucide-react"
import type { Observation } from "@/api/types"
import { NumText } from "@/components/shared/NumText"
import { Card, CardTitle } from "@/components/ui/card"
import { plausibilityChecks } from "@/lib/reasoning"

export function PlausibilityCheck({ observation }: { observation: Observation }) {
  const { notes } = observation.plausibility
  return (
    <Card>
      <CardTitle className="mb-2">Plausibility</CardTitle>
      <ul className="divide-y divide-line">
        {plausibilityChecks(observation).map(({ label, ok, reason }) => (
          <li key={label} className="flex items-start gap-3 py-2 text-sm">
            {ok ? (
              <Check role="img" aria-label="Fits" className="mt-0.5 size-4 shrink-0 text-known" />
            ) : (
              <TriangleAlert role="img" aria-label="Does not fit" className="mt-0.5 size-4 shrink-0 text-implausible" />
            )}
            <span className="w-24 shrink-0 text-ink">{label}</span>
            <span className={ok ? "text-ink-secondary" : "text-ink"}>
              <NumText>{reason}</NumText>
            </span>
          </li>
        ))}
      </ul>
      {notes && (
        <p className="mt-2 border-t border-line pt-3 text-sm text-ink-secondary">
          <NumText>{notes}</NumText>
        </p>
      )}
    </Card>
  )
}
