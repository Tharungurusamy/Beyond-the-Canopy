import { Sparkles } from "lucide-react"
import type { Candidate } from "@/api/types"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Meter } from "./Meter"

/** Where Medium and High begin. The same edges as confidenceBand(). */
const EDGES = [0.6, 0.85]

export function CandidatesChart({ candidates }: { candidates: Candidate[] }) {
  const species = candidates.filter((candidate) => candidate.species !== "Unknown").sort((a, b) => b.p - a.p).slice(0, 3)
  const unknown = candidates.find((candidate) => candidate.species === "Unknown")?.p ?? 0
  const edges = EDGES.map((edge) => <span key={edge} aria-hidden className="absolute inset-y-0 w-0.5 bg-surface" style={{ left: `${edge * 100}%` }} />)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Candidates</CardTitle>
        <CardDescription>The closest matches, and the chance it is none of them.</CardDescription>
      </CardHeader>
      <ul className="space-y-3">
        {species.map(({ species, p }) => (
          <Meter key={species} label={species} value={p} aside={<ConfidenceBand value={p} className="-mr-1.5" />}>
            {edges}
          </Meter>
        ))}
        <Meter
          label={
            <span className="flex items-center gap-1.5">
              <Sparkles aria-hidden className="size-3.5 text-unknown" />
              Unknown
            </span>
          }
          value={unknown}
          fill="bg-unknown"
          aside={<ConfidenceBand value={unknown} className="-mr-1.5" />}
        >
          {edges}
        </Meter>
      </ul>
      <div aria-hidden className="mt-2 grid grid-cols-[60fr_25fr_15fr] text-xs text-ink-secondary">
        <span>Low</span>
        <span className="pl-1">Medium</span>
        <span className="pl-1">High</span>
      </div>
    </Card>
  )
}
