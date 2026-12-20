import { useEffect, useState } from "react"
import { ArrowRight, AudioLines, Camera, FlaskConical, MapPin, ScanSearch, X, type LucideIcon } from "lucide-react"
import { USE_MOCK } from "@/api/client"
import type { AnalyzeInput, Observation, Outcome } from "@/api/types"
import { CandidatesChart } from "@/components/observation/CandidatesChart"
import { NoveltyGauge } from "@/components/observation/NoveltyGauge"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PageLink } from "@/components/shared/PageLink"
import { PriorityPill } from "@/components/shared/PriorityPill"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { headline } from "@/lib/reasoning"
import { scientificName } from "@/lib/species"

const MEANINGS: [Outcome, string][] = [
  ["known", "Matches a species the model has learned."],
  ["unknown_biological", "An animal, but far from every known one."],
  ["uncertain", "The evidence is weak or disagrees."],
  ["implausible", "A match that does not belong at this site."],
  ["noise", "Wind, rain, engines or an empty frame."],
]

/** Before the first analysis: what an answer can be. */
export function Outcomes() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your result appears here</CardTitle>
        <CardDescription>
          <NumText>It will be one of 5 outcomes, with the evidence behind it.</NumText>
        </CardDescription>
      </CardHeader>
      <dl className="divide-y divide-line">
        {MEANINGS.map(([outcome, meaning]) => (
          <div key={outcome} className="grid grid-cols-[10.5rem_minmax(0,1fr)] items-center gap-3 py-3 first:pt-0 last:pb-0 max-sm:grid-cols-1 max-sm:gap-1.5">
            <dt>
              <OutcomeBadge outcome={outcome} />
            </dt>
            <dd className="text-sm text-pretty text-ink-secondary">{meaning}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function Elapsed() {
  const [start] = useState(Date.now)
  const [now, setNow] = useState(start)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  }, [])
  return <span className="num text-sm text-ink-secondary">{((now - start) / 1000).toFixed(1)} s</span>
}

/** The API answers once, at the end, so this lists the work without pretending to know how far it is. */
export function Running({ input, onCancel }: { input: AnalyzeInput; onCancel: () => void }) {
  const checks: [LucideIcon, string][] = []
  if (input.audio) checks.push([AudioLines, "Listening for animal calls"])
  if (input.image) checks.push([Camera, "Looking for an animal in the photo"])
  checks.push([ScanSearch, "Comparing with every known species"])
  if (input.site) checks.push([MapPin, `Checking what lives at ${input.site}`])
  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-3">
        <CardTitle>Analyzing</CardTitle>
        <Elapsed />
      </div>
      <div aria-hidden className="space-y-3">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-9 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/5" />
      </div>
      <ul className="mt-6 space-y-3 border-t border-line pt-4">
        {checks.map(([Icon, text]) => (
          <li key={text} className="flex items-center gap-3 text-sm text-ink-secondary">
            <Icon aria-hidden className="size-4 shrink-0" />
            <span>
              <NumText>{text}</NumText>
            </span>
          </li>
        ))}
      </ul>
      <Button variant="secondary" size="sm" onClick={onCancel} className="mt-5">
        <X aria-hidden />
        Cancel
      </Button>
    </Card>
  )
}

export function Result({ observation, onReset }: { observation: Observation; onReset: () => void }) {
  const { id, fused, site, field_scientist, candidates, novelty_distance, novelty_threshold } = observation
  const unknown = fused.outcome === "unknown_biological"
  const latin = scientificName(fused.species)
  return (
    <div className="stagger-in grid grid-cols-1 gap-4">
      <Card className={unknown ? "border-unknown/60 shadow-glow-unknown" : undefined}>
        <div className="flex flex-wrap items-center gap-2">
          <OutcomeBadge outcome={fused.outcome} className="h-8 gap-2 px-3 text-sm [&_svg]:size-4" />
          <ConfidenceBand value={fused.confidence} />
        </div>
        {/* Joined by hand, because cn() reads text-2xl as a colour and would drop it. */}
        <h3 className={`mt-3 text-2xl ${unknown ? "text-unknown text-glow-unknown" : "text-ink"}`}>
          <NumText>{headline(observation)}</NumText>
        </h3>
        {latin && <p className="text-base text-ink-secondary italic">{latin}</p>}
        <p className="mt-2 text-xs text-ink-secondary">
          Saved as <span className="num">{id}</span>, <NumText>{site.name}</NumText>
        </p>
        <p className="mt-4 text-md text-pretty text-ink">
          <NumText>{field_scientist.explanation}</NumText>
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="section-label">Next step</h4>
          <PriorityPill priority={field_scientist.priority} />
        </div>
        <p className="mt-1 text-base text-pretty text-ink">
          <NumText>{field_scientist.next_step}</NumText>
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <PageLink to={`/observations/${id}`} variant="primary">
            Open full analysis
            <ArrowRight aria-hidden />
          </PageLink>
          <Button variant="secondary" onClick={onReset}>
            Analyze another
          </Button>
        </div>
        <p className="mt-5 border-t border-line pt-3 text-xs text-ink-secondary">AI-generated, verify before citing</p>
        {USE_MOCK && (
          <p className="mt-2 flex items-start gap-2 text-xs text-pretty text-ink-secondary">
            <FlaskConical aria-hidden className="size-4 shrink-0" />
            Mock data: this is an example answer. Your files were not analyzed or sent anywhere.
          </p>
        )}
      </Card>
      <CandidatesChart candidates={candidates} />
      <NoveltyGauge distance={novelty_distance} threshold={novelty_threshold} />
    </div>
  )
}
