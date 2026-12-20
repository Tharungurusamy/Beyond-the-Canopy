import { useMemo, useState } from "react"
import { cn } from "cn"
import {
  ArrowRight,
  CircleCheck,
  CircleSlash,
  GraduationCap,
  ListChecks,
  SearchX,
  Sparkles,
  type LucideIcon,
} from "lucide-react"
import { Link, useLocation } from "react-router"
import { toast } from "sonner"
import { useObservations } from "@/api/hooks"
import type { Observation, Outcome, ReviewStatus } from "@/api/types"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge, OUTCOMES } from "@/components/shared/OutcomeBadge"
import { PageLink } from "@/components/shared/PageLink"
import { PriorityPill } from "@/components/shared/PriorityPill"
import { ReviewChip, REVIEWS } from "@/components/shared/ReviewChip"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toastWithUndo } from "@/components/ui/sonner"
import { awaitsReview, OUTCOME_ORDER } from "@/lib/briefing"
import { applyFilters, useFilters } from "@/lib/filters"
import { formatTimestamp } from "@/lib/format"
import { hasSpecies, headline } from "@/lib/reasoning"
import { setReview, useReviewStatus } from "@/lib/reviews"
import { scientificName } from "@/lib/species"

type QuickAction = { label: string; status: ReviewStatus; Icon: LucideIcon }

const QUICK_ACTIONS: QuickAction[] = [
  { label: "Confirm", status: "confirmed", Icon: CircleCheck },
  { label: "Sonotype", status: "new_sonotype", Icon: Sparkles },
  { label: "Noise", status: "noise", Icon: CircleSlash },
  { label: "Expert", status: "needs_expert", Icon: GraduationCap },
]

function QueueCard({
  observation,
  rank,
  status,
}: {
  observation: Observation
  rank: number
  status: ReviewStatus
}) {
  const { search } = useLocation()
  const { id, fused, site, timestamp, field_scientist, priority_score } = observation
  const unknown = fused.outcome === "unknown_biological"
  const latin = scientificName(fused.species)
  const confirmable = hasSpecies(observation)

  const decide = (next: ReviewStatus) => {
    if (next === "confirmed" && !confirmable) {
      toast("There is no species to confirm", { description: "Mark it as a new sonotype or as noise instead." })
      return
    }
    if (next === status) return
    setReview(id, next)
    toastWithUndo(next === "confirmed" ? "Species confirmed" : REVIEWS[next].label, () => setReview(id, status), id)
  }

  return (
    <Card className={cn("p-4 md:p-5", unknown && status === "unreviewed" && "border-unknown/50 shadow-glow-unknown")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="num inline-flex h-6 items-center rounded-tag border border-line bg-raised px-2 text-xs font-medium text-ink">
            #{rank}
          </span>
          <OutcomeBadge outcome={fused.outcome} />
          <PriorityPill priority={field_scientist.priority} />
          <ConfidenceBand value={fused.confidence} />
          {status !== "unreviewed" && <ReviewChip status={status} />}
        </div>
        <span className="num text-xs text-ink-secondary">
          score <span className="text-ink">{priority_score.toFixed(2)}</span>
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <Link
            to={{ pathname: `/observations/${id}`, search }}
            className="focus-ring rounded-tag text-xl font-semibold text-ink hover:underline"
          >
            <NumText>{headline(observation)}</NumText>
          </Link>
          {latin && <span className="ml-2 text-sm text-ink-secondary italic">{latin}</span>}
        </div>
        <p className="text-xs text-ink-secondary">
          <span className="num">{id}</span> · <NumText>{`${site.name} · ${formatTimestamp(timestamp)}`}</NumText>
        </p>
      </div>

      <p className="mt-3 text-sm text-pretty text-ink-secondary">
        <NumText>{field_scientist.explanation}</NumText>
      </p>

      <div className="mt-3 rounded-control border border-line bg-raised px-3 py-2 text-xs">
        <span className="section-label mr-2">Next step</span>
        <span className="text-ink">
          <NumText>{field_scientist.next_step}</NumText>
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div role="group" aria-label={`Review ${id}`} className="flex flex-wrap gap-1.5">
          {QUICK_ACTIONS.map(({ label, status: next, Icon }) => {
            const unavailable = next === "confirmed" && !confirmable
            const active = status === next
            return (
              <Button
                key={next}
                size="sm"
                variant={active ? "secondary" : "ghost"}
                aria-pressed={active}
                disabled={unavailable}
                onClick={() => decide(next)}
                className={cn(active && "border-line-hover bg-overlay text-ink")}
              >
                <Icon aria-hidden />
                {label}
              </Button>
            )
          })}
        </div>

        <PageLink to={`/observations/${id}`} size="sm" variant="secondary">
          Open full analysis
          <ArrowRight aria-hidden />
        </PageLink>
      </div>
    </Card>
  )
}

export function Queue() {
  const query = useObservations()
  const { filters, setFilters } = useFilters()
  const statusOf = useReviewStatus()
  const [tab, setTab] = useState<"pending" | "reviewed">("pending")
  const [outcome, setOutcome] = useState<Outcome | "all">("all")

  const filtered = useMemo(() => applyFilters(query.data ?? [], filters), [query.data, filters])

  const ranked = useMemo(
    () =>
      [...filtered].sort(
        (a, b) => b.priority_score - a.priority_score || b.timestamp.localeCompare(a.timestamp)
      ),
    [filtered]
  )

  const pendingItems = useMemo(
    () => ranked.filter((obs) => awaitsReview(obs, statusOf)),
    [ranked, statusOf]
  )

  const reviewedItems = useMemo(
    () => ranked.filter((obs) => statusOf(obs) !== "unreviewed"),
    [ranked, statusOf]
  )

  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading priority queue" className="space-y-4">
        <Skeleton className="h-10 w-72 rounded-control" />
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-52 rounded-card" />
        ))}
      </div>
    )
  }

  if (query.isError) {
    return (
      <ErrorState
        title="The review queue did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className="min-h-96 flex-1"
      />
    )
  }

  const baseItems = tab === "pending" ? pendingItems : reviewedItems
  const visible = outcome === "all" ? baseItems : baseItems.filter((obs) => obs.fused.outcome === outcome)

  const renderList = (items: Observation[], emptyKind: "pending" | "reviewed") => {
    if (items.length === 0) {
      if (outcome !== "all") {
        return (
          <EmptyState
            icon={SearchX}
            title="No items match this outcome"
            description="Choose another outcome filter to see more observations."
            action={
              <Button variant="secondary" onClick={() => setOutcome("all")}>
                Show all outcomes
              </Button>
            }
            className="min-h-80"
          />
        )
      }
      if (emptyKind === "pending") {
        const hasFilters = Boolean(filters.site) || filters.range !== "all"
        return (
          <EmptyState
            icon={ListChecks}
            title="Nothing left to review"
            description={
              hasFilters
                ? "All medium and high priority observations for these filters have been reviewed."
                : "Every medium and high priority observation has been triaged."
            }
            action={
              reviewedItems.length > 0 ? (
                <Button variant="secondary" onClick={() => setTab("reviewed")}>
                  View reviewed ({reviewedItems.length})
                </Button>
              ) : hasFilters ? (
                <Button variant="secondary" onClick={() => setFilters({ site: null, range: "all" })}>
                  Show all dates & sites
                </Button>
              ) : (
                <PageLink to="/analyze">Analyze a recording</PageLink>
              )
            }
            className="min-h-80"
          />
        )
      }
      return (
        <EmptyState
          icon={ListChecks}
          title="No reviewed observations yet"
          description="Confirm species, mark new sonotypes, or flag noise from the pending queue."
          action={
            <Button variant="secondary" onClick={() => setTab("pending")}>
              Go to needs review
            </Button>
          }
          className="min-h-80"
        />
      )
    }

    return (
      <ul className="stagger-in flex flex-col gap-4">
        {items.map((observation, index) => (
          <li key={observation.id}>
            <QueueCard observation={observation} rank={index + 1} status={statusOf(observation)} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Card className="p-4">
          <p className="text-sm text-ink-secondary">Needs review</p>
          <p className="num mt-2 text-title font-semibold text-ink">{pendingItems.length}</p>
        </Card>
        <Card className="border-unknown/50 p-4 shadow-glow-unknown">
          <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
            <Sparkles aria-hidden className="size-4 text-unknown" />
            Unknown pending
          </p>
          <p className="num mt-2 text-title font-semibold text-ink">
            {pendingItems.filter((obs) => obs.fused.outcome === "unknown_biological").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-secondary">High priority</p>
          <p className="num mt-2 text-title font-semibold text-ink">
            {pendingItems.filter((obs) => obs.field_scientist.priority === "high").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-ink-secondary">Reviewed</p>
          <p className="num mt-2 text-title font-semibold text-ink">{reviewedItems.length}</p>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={(next) => setTab(next as "pending" | "reviewed")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <TabsList>
            <TabsTrigger value="pending">
              Needs review
              <span className="num rounded-full border border-line-hover bg-overlay px-1.5 text-xs text-ink">
                {pendingItems.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="reviewed">
              Reviewed
              <span className="num rounded-full border border-line bg-raised px-1.5 text-xs text-ink-secondary">
                {reviewedItems.length}
              </span>
            </TabsTrigger>
          </TabsList>

          <div role="group" aria-label="Filter by outcome" className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={outcome === "all"}
              onClick={() => setOutcome("all")}
              className={cn(
                "focus-ring h-8 rounded-control border px-2.5 text-xs font-medium transition-colors duration-150 ease-out",
                outcome === "all"
                  ? "border-line-hover bg-overlay text-ink"
                  : "border-line bg-surface text-ink-secondary hover:border-line-hover hover:text-ink"
              )}
            >
              All (<span className="num">{baseItems.length}</span>)
            </button>
            {OUTCOME_ORDER.map((key) => {
              const count = baseItems.filter((obs) => obs.fused.outcome === key).length
              if (count === 0 && outcome !== key) return null
              const { Icon, label, token } = OUTCOMES[key]
              const active = outcome === key
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOutcome(key)}
                  className={cn(
                    "focus-ring inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-xs font-medium transition-colors duration-150 ease-out",
                    active
                      ? "border-line-hover bg-overlay text-ink"
                      : "border-line bg-surface text-ink-secondary hover:border-line-hover hover:text-ink"
                  )}
                >
                  <Icon aria-hidden className="size-3.5" style={{ color: `var(--${token})` }} />
                  <span>{label}</span>
                  <span className="num text-ink-secondary">{count}</span>
                </button>
              )
            })}
          </div>
        </div>

        <TabsContent value="pending">{renderList(visible, "pending")}</TabsContent>
        <TabsContent value="reviewed">{renderList(visible, "reviewed")}</TabsContent>
      </Tabs>
    </div>
  )
}
