import { useMemo, useState } from "react"
import { useObservations } from "@/api/hooks"
import { ActivityChart } from "@/components/overview/ActivityChart"
import { HabitatList } from "@/components/overview/HabitatList"
import { Hero } from "@/components/overview/Hero"
import { KpiRow } from "@/components/overview/KpiRow"
import { OutcomesChart } from "@/components/overview/OutcomesChart"
import { Panel } from "@/components/overview/Panel"
import { RecentList } from "@/components/overview/RecentList"
import { SpeciesChart } from "@/components/overview/SpeciesChart"
import { TopDiscovery } from "@/components/overview/TopDiscovery"
import { NumText } from "@/components/shared/NumText"
import { PageLink } from "@/components/shared/PageLink"
import { ErrorState } from "@/components/shared/states"
import { byHabitat, byHour, kpis, lastDays, outcomesByDay, summary, topDiscovery, topSpecies } from "@/lib/briefing"
import { applyFilters, useFilters } from "@/lib/filters"
import { useReviewStatus } from "@/lib/reviews"

const NONE = "No observations match these filters. Choose another site or a longer date range."
const DAY = 86_400_000

/** Everything here comes from one list of observations, so the site and date filters apply to all of it. */
export function Overview() {
  const query = useObservations()
  const { filters } = useFilters()
  const statusOf = useReviewStatus()
  const [now] = useState(Date.now)
  const { site, range } = filters

  const { history, shown } = useMemo(() => {
    const all = query.data ?? []
    return { history: applyFilters(all, { site, range: "all" }, now), shown: applyFilters(all, { site, range }, now) }
  }, [query.data, site, range, now])

  if (query.isError) {
    return (
      <ErrorState
        title="The briefing did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className="min-h-96 flex-1"
      />
    )
  }

  const pending = query.isPending
  const period = range === "1" ? 1 : 7
  const oldest = history.reduce((first, { timestamp }) => Math.min(first, new Date(timestamp).getTime()), now)
  // One day cannot show a trend, so the shortest chart is two.
  const dayCount = range === "all" ? Math.max(14, Math.ceil((now - oldest) / DAY) + 1) : Math.max(2, Number(range))
  const animals = shown.filter(({ fused }) => fused.outcome !== "noise")
  const species = topSpecies(shown)
  const noAnimals = animals.length === 0 && (shown.length ? "Only noise was recorded here. Animals will appear once they are detected." : NONE)

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <Hero now={now} parts={pending ? null : summary(shown, history, statusOf, period, now)} />
      <KpiRow
        data={pending ? null : kpis(shown, history, statusOf, period, now)}
        versus={period === 1 ? "the day before" : "last week"}
      />
      <TopDiscovery observation={topDiscovery(shown, statusOf)} history={history} pending={pending} now={now} />
      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-2">
        <Panel
          title="Outcomes over time"
          description={<NumText>{`Observations per day, last ${dayCount} days`}</NumText>}
          pending={pending}
          empty={shown.length === 0 && NONE}
          bodyClass="min-h-80"
        >
          <OutcomesChart data={outcomesByDay(history, lastDays(dayCount, now))} />
        </Panel>
        <Panel
          title="Top species"
          description="Known species, by number of detections"
          pending={pending}
          empty={species.length === 0 && (shown.length ? "No known species were detected with these filters." : NONE)}
          bodyClass="min-h-80"
        >
          <SpeciesChart data={species} />
        </Panel>
        <Panel
          title="Activity by hour"
          description="Detections around the clock. The darker band is night."
          pending={pending}
          empty={noAnimals}
          bodyClass="min-h-72"
        >
          <ActivityChart data={byHour(shown)} />
        </Panel>
        <Panel
          title="Habitat breakdown"
          description="Detections in each habitat type"
          pending={pending}
          empty={noAnimals}
          bodyClass="min-h-72"
        >
          <HabitatList data={byHabitat(shown)} />
        </Panel>
      </div>
      <Panel
        title="Recent observations"
        description="The latest from the field"
        action={<PageLink to="/observations" size="sm">View all</PageLink>}
        pending={pending}
        empty={shown.length === 0 && NONE}
        bodyClass="min-h-96"
      >
        <RecentList observations={[...shown].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 8)} now={now} />
      </Panel>
    </div>
  )
}
