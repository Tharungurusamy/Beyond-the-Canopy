import { useMemo, useState } from "react"
import { cn } from "cn"
import { ArrowRight, MapPin, Sparkles } from "lucide-react"
import { useClusters } from "@/api/hooks"
import { ClusterMap, clusterColor } from "@/components/clusters/ClusterMap"
import { ClusterSheet } from "@/components/clusters/ClusterSheet"
import { NumText } from "@/components/shared/NumText"
import { PageLink } from "@/components/shared/PageLink"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useFilters } from "@/lib/filters"

const formatShortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

export function Clusters() {
  const query = useClusters()
  const { filters } = useFilters()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const sorted = useMemo(
    () =>
      [...(query.data ?? [])]
        .filter((cluster) => !filters.site || cluster.sites.includes(filters.site))
        .sort((a, b) => b.priority_score - a.priority_score),
    [query.data, filters.site]
  )

  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading clusters" className="flex flex-col gap-4 md:gap-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-card" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-card" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-52 rounded-card" />
          ))}
        </div>
      </div>
    )
  }

  if (query.isError) {
    return (
      <ErrorState
        title="The clusters did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className="min-h-96 flex-1"
      />
    )
  }

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={Sparkles}
        title={filters.site ? `No unknown clusters at ${filters.site}` : "No unknown clusters yet"}
        description={
          filters.site
            ? "Choose another site or clear the site filter to inspect all discovered sound groups."
            : "Unrecognized biological calls are grouped here once they appear across recordings."
        }
        action={<PageLink to="/analyze">Analyze a recording</PageLink>}
        className="min-h-96 flex-1"
      />
    )
  }

  const totalCalls = sorted.reduce((sum, c) => sum + c.points.length, 0)
  const totalMembers = sorted.reduce((sum, c) => sum + c.size, 0)
  const maxPriority = Math.max(...sorted.map((c) => c.priority_score))
  const selectedIndex = sorted.findIndex((c) => c.id === selectedId)

  return (
    <div className="stagger-in flex flex-col gap-4 md:gap-6">
      <ul aria-label="Cluster summary" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <li>
          <Card className="h-full border-unknown/60 p-4 shadow-glow-unknown">
            <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
              <Sparkles aria-hidden className="size-4 text-unknown" />
              Unknown clusters
            </p>
            <p className="num mt-3 text-title font-semibold text-ink">{sorted.length}</p>
          </Card>
        </li>
        <li>
          <Card className="h-full p-4">
            <p className="text-sm text-ink-secondary">Detected calls</p>
            <p className="num mt-3 text-title font-semibold text-ink">{totalCalls}</p>
          </Card>
        </li>
        <li>
          <Card className="h-full p-4">
            <p className="text-sm text-ink-secondary">Observations</p>
            <p className="num mt-3 text-title font-semibold text-ink">{totalMembers}</p>
          </Card>
        </li>
        <li>
          <Card className="h-full p-4">
            <p className="text-sm text-ink-secondary">Top priority score</p>
            <p className="num mt-3 text-title font-semibold text-ink">{maxPriority.toFixed(2)}</p>
          </Card>
        </li>
      </ul>

      <Card className="max-sm:p-4">
        <CardHeader className="sm:flex-row sm:items-end sm:justify-between">
          <div>
            <CardTitle>Acoustic similarity map</CardTitle>
            <CardDescription>
              Two-dimensional UMAP projection of unrecognized calls. Select a group to inspect its recordings.
            </CardDescription>
          </div>
          <ul aria-label="Cluster key" className="flex flex-wrap gap-x-3 gap-y-1.5 pt-2 sm:justify-end sm:pt-0">
            {sorted.map((cluster, index) => {
              const color = clusterColor(index)
              const active = hoveredId === cluster.id || selectedId === cluster.id
              return (
                <li key={cluster.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredId(cluster.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => setSelectedId(cluster.id)}
                    className={cn(
                      "focus-ring inline-flex items-center gap-1.5 rounded-tag border px-2 py-0.5 text-xs transition-colors duration-150 ease-out",
                      active ? "border-line-hover bg-overlay text-ink" : "border-transparent text-ink-secondary hover:bg-raised hover:text-ink"
                    )}
                  >
                    <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
                    <span className="num">{cluster.id}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </CardHeader>
        <ClusterMap
          clusters={sorted}
          activeId={selectedId}
          hoveredId={hoveredId}
          onSelect={setSelectedId}
          onHover={setHoveredId}
        />
      </Card>

      <section aria-labelledby="cluster-cards-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="cluster-cards-heading" className="section-label">
            Groups ranked by priority
          </h2>
          <p className="num text-xs text-ink-secondary">{sorted.length} total</p>
        </div>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((cluster, index) => {
            const color = clusterColor(index)
            const active = hoveredId === cluster.id || selectedId === cluster.id
            const span = `${formatShortDate.format(new Date(cluster.first_seen))} – ${formatShortDate.format(new Date(cluster.last_seen))}`
            return (
              <li key={cluster.id}>
                <Card
                  asChild
                  interactive
                  className={cn("flex h-full flex-col", active && "border-line-hover bg-raised")}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredId(cluster.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => setSelectedId(cluster.id)}
                  >
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex items-center gap-2 rounded-tag border border-line-hover bg-raised px-2 py-0.5 text-xs font-medium text-ink">
                          <span aria-hidden className="size-2 rounded-full" style={{ background: color }} />
                          <span className="num">{cluster.id}</span>
                        </span>
                        <span className="num text-xs text-ink-secondary">
                          priority <span className="text-ink">{cluster.priority_score.toFixed(2)}</span>
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg text-ink">{cluster.label}</h3>
                      <p className="mt-1 text-sm text-pretty text-ink-secondary">{cluster.description}</p>

                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-ink-secondary">
                          <span>Mean novelty</span>
                          <span className="num text-ink">{cluster.mean_novelty_distance.toFixed(2)}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-overlay">
                          <div
                            className="h-full origin-left animate-grow rounded-full bg-unknown"
                            style={{ width: `${Math.min(Math.max(cluster.mean_novelty_distance, 0), 1) * 100}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-1.5">
                        {cluster.sites.map((site) => (
                          <span
                            key={site}
                            className="inline-flex items-center gap-1 rounded-tag border border-line bg-raised px-2 py-0.5 text-xs text-ink-secondary"
                          >
                            <MapPin aria-hidden className="size-3" />
                            <NumText>{site}</NumText>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-secondary">
                      <span className="num">
                        {cluster.size} obs · {cluster.points.length} calls · {span}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        Inspect
                        <ArrowRight aria-hidden className="size-3.5" />
                      </span>
                    </div>
                  </button>
                </Card>
              </li>
            )
          })}
        </ul>
      </section>

      <ClusterSheet
        clusterId={selectedId}
        color={selectedIndex >= 0 ? clusterColor(selectedIndex) : "var(--unknown)"}
        onOpenChange={(open) => !open && setSelectedId(null)}
      />
    </div>
  )
}
