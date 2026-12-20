import { Binoculars, SearchX } from "lucide-react"
import { Link, useLocation } from "react-router"
import { useObservations } from "@/api/hooks"
import type { Observation } from "@/api/types"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PageLink } from "@/components/shared/PageLink"
import { ReviewChip } from "@/components/shared/ReviewChip"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { applyFilters, useFilters } from "@/lib/filters"
import { formatTimestamp } from "@/lib/format"
import { headline } from "@/lib/reasoning"
import { useReviewStatus } from "@/lib/reviews"
import { scientificName } from "@/lib/species"

const cell = "px-4 py-3 align-middle"
const head = `${cell} section-label font-medium`

function ObservationTable({ observations }: { observations: Observation[] }) {
  const { search } = useLocation()
  const reviewStatus = useReviewStatus()
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-edge">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line">
          <tr>
            <th scope="col" className={head}>Species</th>
            <th scope="col" className={head}>Outcome</th>
            <th scope="col" className={`${head} max-lg:hidden`}>Confidence</th>
            <th scope="col" className={`${head} max-md:hidden`}>Site</th>
            <th scope="col" className={`${head} max-md:hidden`}>Recorded</th>
            <th scope="col" className={`${head} max-xl:hidden`}>Review</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {observations.map((observation) => {
            const { id, fused, site, timestamp } = observation
            const latin = scientificName(fused.species)
            return (
              // The link covers the whole row.
              <tr key={id} className="group relative transition-colors duration-150 ease-out hover:bg-raised active:bg-overlay">
                <td className={cell}>
                  <Link
                    to={{ pathname: `/observations/${id}`, search }}
                    className="focus-ring font-medium text-ink after:absolute after:inset-0 hover:text-ink focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-moss active:text-ink-secondary"
                  >
                    <NumText>{headline(observation)}</NumText>
                  </Link>
                  <div className="text-xs text-ink-secondary">
                    {latin && <i className="mr-2">{latin}</i>}
                    <span className="num">{id}</span>
                  </div>
                  <div className="text-xs text-ink-secondary md:hidden">
                    <NumText>{`${site.name}, ${formatTimestamp(timestamp)}`}</NumText>
                  </div>
                </td>
                <td className={cell}>
                  <OutcomeBadge outcome={fused.outcome} className="max-sm:h-auto max-sm:py-1 max-sm:whitespace-normal" />
                </td>
                <td className={`${cell} max-lg:hidden`}>
                  <ConfidenceBand value={fused.confidence} className="relative z-10 -ml-1.5" />
                </td>
                <td className={`${cell} whitespace-nowrap text-ink-secondary max-md:hidden`}>
                  <NumText>{site.name}</NumText>
                </td>
                <td className={`${cell} num whitespace-nowrap text-ink-secondary max-md:hidden`}>{formatTimestamp(timestamp)}</td>
                <td className={`${cell} max-xl:hidden`}>
                  <ReviewChip status={reviewStatus(observation)} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Observations() {
  const query = useObservations()
  const { filters, setFilters } = useFilters()
  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading observations" className="space-y-2">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-control" />
        ))}
      </div>
    )
  }
  if (query.isError) {
    return (
      <ErrorState
        title="The observations did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className="min-h-96 flex-1"
      />
    )
  }
  if (query.data.length === 0) {
    return (
      <EmptyState
        icon={Binoculars}
        title="No observations yet"
        description="Analyze a recording or photo and it will appear here."
        action={<PageLink to="/analyze">Analyze a recording</PageLink>}
        className="min-h-96 flex-1"
      />
    )
  }
  const observations = applyFilters(query.data, filters)
  if (observations.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="No observations match these filters"
        description="Choose another site or a longer date range."
        action={
          <Button variant="secondary" onClick={() => setFilters({ site: null, range: "14" })}>
            Clear filters
          </Button>
        }
        className="min-h-96 flex-1"
      />
    )
  }
  return (
    <>
      <p className="mb-4 text-sm text-ink-secondary">
        <NumText>{`${observations.length} ${observations.length === 1 ? "observation" : "observations"}, newest first`}</NumText>
      </p>
      <ObservationTable observations={observations} />
    </>
  )
}
