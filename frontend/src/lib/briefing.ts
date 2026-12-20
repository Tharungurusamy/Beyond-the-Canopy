import type { Observation, Outcome, OutcomeCounts, ReviewStatus } from "@/api/types"

/** Stack order, bottom first. */
export const OUTCOME_ORDER: Outcome[] = ["known", "unknown_biological", "uncertain", "implausible", "noise"]
/** A detection is any animal, so noise is left out. */
export const DETECTIONS = OUTCOME_ORDER.filter((outcome) => outcome !== "noise")

type StatusOf = (observation: Observation) => ReviewStatus

const DAY = 86_400_000
const time = ({ timestamp }: Observation) => new Date(timestamp).getTime()
const date = ({ timestamp }: Observation) => timestamp.slice(0, 10)
const distinct = (values: string[]) => new Set(values).size
const only = (outcome: Outcome, observations: Observation[]) => observations.filter(({ fused }) => fused.outcome === outcome)
const detections = (observations: Observation[]) => observations.filter(({ fused }) => fused.outcome !== "noise")

export const countOutcomes = (observations: Observation[]) =>
  Object.fromEntries(OUTCOME_ORDER.map((outcome) => [outcome, only(outcome, observations).length])) as OutcomeCounts

/** The same rule as queue_count in the API, but aware of reviews made in this visit. */
export const awaitsReview = (observation: Observation, statusOf: StatusOf) =>
  statusOf(observation) === "unreviewed" && observation.field_scientist.priority !== "low"

/** The last `length` calendar days as YYYY-MM-DD, today last. */
export function lastDays(length: number, now: number) {
  const today = new Date(now)
  return Array.from({ length }, (_, i) => {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (length - 1 - i))
    return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, "0")).join("-")
  })
}

/* Headline numbers */

/** `change` compares the latest period with the one before it. It is null when nothing was recorded before. */
export type Kpi = { value: number; change: number | null; trend: number[] }

/**
 * `shown` is what the filters leave. `history` is the same site with every date, because a change
 * needs the period before. `period` is the length of that comparison in days.
 */
export function kpis(shown: Observation[], history: Observation[], statusOf: StatusOf, period: number, now: number) {
  const start = now - period * DAY
  const latest = history.filter((observation) => time(observation) >= start)
  const before = history.filter((observation) => time(observation) < start)
  const previous = before.filter((observation) => time(observation) >= start - period * DAY)
  const byDay = Map.groupBy(history, date)
  const days = lastDays(14, now)

  const flow = (measure: (observations: Observation[]) => number): Kpi => ({
    value: measure(shown),
    change: before.length ? measure(latest) - measure(previous) : null,
    trend: days.map((day) => measure(byDay.get(day) ?? [])),
  })
  const clusters = (observations: Observation[]) => distinct(observations.flatMap(({ cluster_id }) => cluster_id ?? []))

  return {
    processed: flow((observations) => observations.length),
    species: flow((observations) => distinct(only("known", observations).map(({ fused }) => fused.species))),
    // Clusters accumulate, so these follow the running total.
    clusters: {
      value: clusters(shown),
      change: before.length ? clusters(history) - clusters(before) : null,
      trend: days.map((day) => clusters(history.filter((observation) => date(observation) <= day))),
    } satisfies Kpi,
    review: flow((observations) => observations.filter((observation) => awaitsReview(observation, statusOf)).length),
    noise: flow((observations) =>
      observations.length ? Math.round((only("noise", observations).length / observations.length) * 100) : 0
    ),
  }
}

/** The briefing sentence, in parts so it can wrap between them. */
export function summary(shown: Observation[], history: Observation[], statusOf: StatusOf, period: number, now: number) {
  const seenBefore = new Set(
    history.filter((observation) => time(observation) < now - period * DAY).map(({ cluster_id }) => cluster_id)
  )
  const fresh = distinct(history.flatMap(({ cluster_id }) => (cluster_id && !seenBefore.has(cluster_id) ? cluster_id : [])))
  const urgent = shown.filter(
    (observation) => awaitsReview(observation, statusOf) && observation.field_scientist.priority === "high"
  ).length
  return [
    `${fresh || "No"} new unknown ${fresh === 1 ? "cluster" : "clusters"} ${period === 1 ? "in the last 24 hours" : "this week"}`,
    `${urgent} high priority`,
    `${shown.length.toLocaleString("en-GB")} ${shown.length === 1 ? "observation" : "observations"} processed`,
  ]
}

/** The highest-priority unknown that nobody has marked as noise. The newest wins a tie. */
export function topDiscovery(observations: Observation[], statusOf: StatusOf) {
  return only("unknown_biological", observations)
    .filter((observation) => statusOf(observation) !== "noise")
    .sort((a, b) => b.priority_score - a.priority_score || time(b) - time(a))
    .at(0)
}

export const firstSentence = (text: string) => text.split(/(?<=[.!?])\s+/)[0]

/* Charts */

const dayLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

export function outcomesByDay(history: Observation[], days: string[]) {
  const byDay = Map.groupBy(history, date)
  return days.map((day) => ({ day: dayLabel.format(new Date(`${day}T00:00`)), ...countOutcomes(byDay.get(day) ?? []) }))
}

export function topSpecies(observations: Observation[], limit = 10) {
  return [...Map.groupBy(only("known", observations), ({ fused }) => fused.species)]
    .map(([species, found]) => ({ species, count: found.length }))
    .sort((a, b) => b.count - a.count || a.species.localeCompare(b.species))
    .slice(0, limit)
}

/** The Nilgiris are close to the equator, so these hours hold all year. */
export const PARTS_OF_DAY = [
  { name: "Dawn", from: 5, to: 8 },
  { name: "Day", from: 8, to: 18 },
  { name: "Night", from: 18, to: 5 },
] as const
export const partOfDay = (hour: number) => (hour >= 18 || hour < 5 ? "Night" : hour < 8 ? "Dawn" : "Day")

export const clock = (hour: number) => `${String(hour % 24).padStart(2, "0")}:00`

export type Hour = OutcomeCounts & { hour: number; total: number; slice: number }

export function byHour(observations: Observation[]): Hour[] {
  const found = Map.groupBy(detections(observations), ({ timestamp }) => Number(timestamp.slice(11, 13)))
  return Array.from({ length: 24 }, (_, hour) => {
    const inHour = found.get(hour) ?? []
    return { hour, total: inHour.length, slice: 1, ...countOutcomes(inHour) }
  })
}

export function byHabitat(observations: Observation[]) {
  return [...Map.groupBy(detections(observations), ({ site }) => site.habitat)]
    .map(([habitat, found]) => ({
      habitat,
      sites: [...new Set(found.map(({ site }) => site.name))].sort(),
      total: found.length,
      counts: countOutcomes(found),
    }))
    .sort((a, b) => b.total - a.total || a.habitat.localeCompare(b.habitat))
}
