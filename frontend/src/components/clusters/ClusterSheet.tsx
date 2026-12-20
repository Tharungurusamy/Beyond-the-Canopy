import { ArrowRight, MapPin, Sparkles } from "lucide-react"
import { Link, useLocation } from "react-router"
import { useCluster } from "@/api/hooks"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PriorityPill } from "@/components/shared/PriorityPill"
import { ReviewChip } from "@/components/shared/ReviewChip"
import { ErrorState } from "@/components/shared/states"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { formatTimestamp } from "@/lib/format"
import { useReviewStatus } from "@/lib/reviews"

export function ClusterSheet({
  clusterId,
  color,
  onOpenChange,
}: {
  clusterId: string | null
  color: string
  onOpenChange: (open: boolean) => void
}) {
  const { search } = useLocation()
  const reviewStatus = useReviewStatus()
  const query = useCluster(clusterId ?? "")

  return (
    <Sheet open={clusterId !== null} onOpenChange={onOpenChange}>
      <SheetContent>
        {clusterId !== null && (
          <>
            <header className="border-b border-line p-5 pr-16">
              <p className="mb-1.5 flex items-center gap-2 text-xs text-ink-secondary">
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />
                <span className="num font-medium text-ink">{clusterId}</span>
                <span>Unknown cluster</span>
              </p>
              <SheetTitle>{query.data?.label ?? "Loading cluster"}</SheetTitle>
              {query.data && (
                <SheetDescription className="mt-1 text-pretty">
                  <NumText>{query.data.description}</NumText>
                </SheetDescription>
              )}
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              {query.isPending ? (
                <div role="status" aria-label="Loading cluster details" className="space-y-3">
                  <Skeleton className="h-20 rounded-card" />
                  <Skeleton className="h-24 rounded-card" />
                  <Skeleton className="h-24 rounded-card" />
                </div>
              ) : query.isError ? (
                <ErrorState
                  title="The cluster did not load"
                  description="Check that the analysis server is running, then try again."
                  onRetry={() => void query.refetch()}
                  className="min-h-64"
                />
              ) : (
                <div className="flex flex-col gap-5">
                  <dl className="grid grid-cols-2 gap-3 rounded-card border border-line bg-raised p-4 shadow-edge">
                    <div>
                      <dt className="section-label">Recordings</dt>
                      <dd className="num mt-1 text-xl font-semibold text-ink">{query.data.size}</dd>
                    </div>
                    <div>
                      <dt className="section-label">Detected calls</dt>
                      <dd className="num mt-1 text-xl font-semibold text-ink">{query.data.points.length}</dd>
                    </div>
                    <div>
                      <dt className="section-label">Mean novelty</dt>
                      <dd className="num mt-1 text-lg font-medium text-unknown">
                        {query.data.mean_novelty_distance.toFixed(2)}
                      </dd>
                    </div>
                    <div>
                      <dt className="section-label">Priority score</dt>
                      <dd className="num mt-1 text-lg font-medium text-ink">{query.data.priority_score.toFixed(2)}</dd>
                    </div>
                    <div className="col-span-2 border-t border-line pt-3">
                      <dt className="section-label">Sites</dt>
                      <dd className="mt-1 flex flex-wrap gap-1.5">
                        {query.data.sites.map((site) => (
                          <span
                            key={site}
                            className="inline-flex items-center gap-1 rounded-tag border border-line bg-surface px-2 py-0.5 text-xs text-ink-secondary"
                          >
                            <MapPin aria-hidden className="size-3" />
                            <NumText>{site}</NumText>
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <h3 className="section-label mb-3">
                      Member observations (<span className="num">{query.data.members.length}</span>)
                    </h3>
                    <ul className="space-y-2">
                      {query.data.members.map((member) => (
                        <li key={member.id}>
                          <Card asChild interactive className="p-4">
                            <Link
                              to={{ pathname: `/observations/${member.id}`, search }}
                              onClick={() => onOpenChange(false)}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="flex items-center gap-2">
                                  <Sparkles aria-hidden className="size-3.5 text-unknown" />
                                  <span className="num text-sm font-medium text-ink">{member.id}</span>
                                </span>
                                <PriorityPill priority={member.field_scientist.priority} />
                              </div>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <OutcomeBadge outcome={member.fused.outcome} />
                                <ReviewChip status={reviewStatus(member)} />
                              </div>
                              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-ink-secondary">
                                <NumText>{`${member.site.name} · ${formatTimestamp(member.timestamp)}`}</NumText>
                                <ConfidenceBand value={member.fused.confidence} className="-mr-1.5" />
                              </div>
                              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-ink">
                                Open observation
                                <ArrowRight aria-hidden className="size-3.5" />
                              </p>
                            </Link>
                          </Card>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
