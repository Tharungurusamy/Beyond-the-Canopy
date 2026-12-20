import assert from "node:assert/strict"
import { test } from "node:test"
import type { Observation, Outcome, Priority } from "@/api/types"
import { byHabitat, byHour, firstSentence, kpis, lastDays, outcomesByDay, partOfDay, summary, topDiscovery, topSpecies } from "./briefing.ts"
import { formatAgo } from "./format.ts"

const NOW = new Date("2026-12-20T09:00:00").getTime()
const status = ({ review_status }: Observation) => review_status

type Options = { species?: string; cluster?: string; priority?: Priority; habitat?: string; site?: string }
const make = (timestamp: string, outcome: Outcome, options: Options = {}) =>
  ({
    timestamp,
    site: { name: options.site ?? "Site 1", altitude_m: 900, habitat: options.habitat ?? "forest" },
    cluster_id: options.cluster ?? null,
    fused: { outcome, species: options.species ?? "Sambar", confidence: 0.8, agreement: 2, conflict: false },
    field_scientist: { priority: options.priority ?? "low" },
    priority_score: options.cluster ? 0.9 : 0.1,
    review_status: "unreviewed",
  }) as Observation

const history = [
  make("2026-12-20T05:10:00", "known"),
  make("2026-12-19T06:00:00", "known", { species: "Nilgiri Tahr" }),
  make("2026-12-18T23:30:00", "unknown_biological", { cluster: "U-02", priority: "high" }),
  make("2026-12-17T05:40:00", "noise"),
  make("2026-12-12T05:20:00", "unknown_biological", { cluster: "U-01", priority: "high", habitat: "grassland", site: "Site 2" }),
  make("2026-12-11T12:00:00", "known"),
]

test("headline numbers compare this week with the one before", () => {
  const result = kpis(history, history, status, 7, NOW)
  const pair = ({ value, change }: { value: number; change: number | null }) => [value, change]
  assert.deepEqual(pair(result.processed), [6, 2])
  assert.deepEqual(pair(result.species), [2, 1])
  assert.deepEqual(pair(result.clusters), [2, 1])
  assert.deepEqual(pair(result.review), [2, 0])
  assert.deepEqual(pair(result.noise), [17, 25])
  assert.equal(result.processed.trend.length, 14)
  assert.equal(result.processed.trend.at(-1), 1)
  assert.deepEqual(result.clusters.trend.slice(-10), [0, 1, 1, 1, 1, 1, 1, 2, 2, 2])
})

test("no earlier records means no change to report, and nothing divides by zero", () => {
  const recent = history.slice(0, 3)
  assert.equal(kpis(recent, recent, status, 7, NOW).processed.change, null)
  const empty = kpis([], [], status, 7, NOW)
  assert.deepEqual([empty.noise.value, empty.processed.change], [0, null])
})

test("the summary reads correctly for many, one and none", () => {
  assert.deepEqual(summary(history, history, status, 7, NOW), [
    "1 new unknown cluster this week",
    "2 high priority",
    "6 observations processed",
  ])
  assert.deepEqual(summary([], [], status, 1, NOW), [
    "No new unknown clusters in the last 24 hours",
    "0 high priority",
    "0 observations processed",
  ])
})

test("the top discovery is the newest of the highest scores, and never one marked as noise", () => {
  assert.equal(topDiscovery(history, status)?.cluster_id, "U-02")
  assert.equal(topDiscovery(history, (o) => (o.cluster_id === "U-02" ? "noise" : "unreviewed"))?.cluster_id, "U-01")
  assert.equal(topDiscovery([history[0]], status), undefined)
  assert.equal(firstSentence("It falls by 0.3 kHz. Then it stops."), "It falls by 0.3 kHz.")
})

test("charts count every detection once", () => {
  assert.deepEqual(lastDays(3, new Date("2026-03-01T00:30:00").getTime()), ["2026-02-27", "2026-02-28", "2026-03-01"])
  const days = outcomesByDay(history, lastDays(14, NOW))
  assert.deepEqual([days.length, days.at(-1)?.day, days.at(-1)?.known, days.at(-4)?.noise], [14, "20 Dec", 1, 1])
  assert.deepEqual(topSpecies(history), [{ species: "Sambar", count: 2 }, { species: "Nilgiri Tahr", count: 1 }])
  assert.equal(topSpecies(history, 1).length, 1)
  const hours = byHour(history)
  assert.equal(hours.length, 24)
  assert.equal(hours[5].total, 2) // the noise at 05:40 is not a detection
  assert.deepEqual(byHabitat(history).map(({ habitat, total }) => [habitat, total]), [["forest", 4], ["grassland", 1]])
  assert.deepEqual([4, 5, 7, 8, 17, 18].map(partOfDay), ["Night", "Dawn", "Dawn", "Day", "Day", "Night"])
})

test("ages round down and never go negative", () => {
  const times = ["2026-12-20T09:05:00", "2026-12-20T08:18:00", "2026-12-20T05:42:00", "2026-12-18T23:30:00"]
  assert.deepEqual(times.map((iso) => formatAgo(iso, NOW)), ["just now", "42m ago", "3h ago", "1d ago"])
})
