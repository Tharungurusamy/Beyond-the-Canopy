import { useEffect, useRef } from "react"
import { ChevronLeft, ChevronRight, Clock, Gauge, MapPin, Mountain, type LucideIcon } from "lucide-react"
import { Link, useLocation } from "react-router"
import type { Observation, ReviewStatus } from "@/api/types"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { ReviewChip } from "@/components/shared/ReviewChip"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatAltitude, formatTimestamp } from "@/lib/format"
import { hasSpecies, headline } from "@/lib/reasoning"
import { scientificName } from "@/lib/species"

function Chip({ Icon, children }: { Icon: LucideIcon; children: string }) {
  return (
    <Badge variant="outline" className="num">
      <Icon aria-hidden />
      {children}
    </Badge>
  )
}

function Step({ to, label, children }: { to?: Observation; label: string; children: typeof ChevronLeft }) {
  const { search, state } = useLocation()
  const Icon = children
  const link = useRef<HTMLAnchorElement>(null)
  // The page remounts on each step, so focus returns to the arrow that was used.
  const used = state?.step === label
  useEffect(() => {
    if (used) link.current?.focus({ preventScroll: true })
  }, [used])
  if (!to) {
    return (
      <Button variant="secondary" size="icon" aria-label={label} disabled>
        <Icon />
      </Button>
    )
  }
  return (
    <Button variant="secondary" size="icon" asChild>
      <Link
        ref={link}
        to={{ pathname: `/observations/${to.id}`, search }}
        state={{ step: label }}
        aria-label={`${label}: ${to.id}`}
      >
        <Icon />
      </Link>
    </Button>
  )
}

export function ObservationHeader({ observation, status, list }: { observation: Observation; status: ReviewStatus; list: Observation[] }) {
  const { id, fused, site, priority_score, timestamp } = observation
  const unknown = fused.outcome === "unknown_biological"
  const index = list.findIndex((item) => item.id === id)
  const latin = scientificName(fused.species)

  return (
    <header className="relative flex items-start justify-between gap-4">
      {unknown && (
        <div aria-hidden className="pointer-events-none absolute -top-6 -left-6 h-56 w-120 max-w-full bg-radial-[at_0%_40%] from-unknown/12 to-transparent to-70%" />
      )}
      <div className="relative min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <OutcomeBadge outcome={fused.outcome} className="h-8 gap-2 px-3 text-sm [&_svg]:size-4" />
          <ConfidenceBand value={fused.confidence} />
        </div>
        {/* Joined by hand, because cn() reads text-title as a colour and would drop it. */}
        <h2 className={`mt-3 text-title ${unknown ? "text-unknown text-glow-unknown" : "text-ink"}`}>
          <NumText>{headline(observation)}</NumText>
        </h2>
        <p className="text-lg text-ink-secondary">
          {latin ? <i>{latin}</i> : hasSpecies(observation) ? "Scientific name not listed" : unknown ? "Not matched to any known species" : "Background sound or an empty frame"}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Chip Icon={Gauge}>{`Priority ${priority_score.toFixed(2)}`}</Chip>
          <Chip Icon={MapPin}>{site.name}</Chip>
          <Chip Icon={Mountain}>{formatAltitude(site.altitude_m)}</Chip>
          <Chip Icon={Clock}>{formatTimestamp(timestamp)}</Chip>
          <ReviewChip status={status} className="num" />
        </div>
      </div>
      {index >= 0 && (
        <nav aria-label="Step through observations" className="relative flex shrink-0 items-center gap-2 max-sm:flex-col-reverse max-sm:items-end">
          <span className="text-xs whitespace-nowrap text-ink-secondary">
            <NumText>{`${index + 1} of ${list.length}`}</NumText>
          </span>
          <span className="flex gap-2">
            <Step label="Previous observation" to={list[index - 1]}>
              {ChevronLeft}
            </Step>
            <Step label="Next observation" to={list[index + 1]}>
              {ChevronRight}
            </Step>
          </span>
        </nav>
      )}
    </header>
  )
}
