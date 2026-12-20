import type { AnalyzeInput, Cluster, ClusterDetail, Metrics, Observation, Outcome, OutcomeCounts, Stats } from "@/api/types"
import { CLUSTER_SOURCES, contractExample, localIso, observations, SITES } from "./observations.ts"

export { observations }

export function findObservation(id: string) {
  return observations.find((observation) => observation.id === id)
}

const fileName = (url?: string) => url?.split("/").at(-1)

/** A sample file gets the result it was made for. Any other file gets the example from CLAUDE.md. */
function resultFor({ audio, image }: AnalyzeInput): Observation {
  const sample = observations.find(
    (observation) => fileName(observation.audio?.url) === audio?.name && fileName(observation.image?.url) === image?.name
  )
  if (sample) return sample
  const example = contractExample("", "")
  if (audio && image) return example
  const { fused, field_scientist } = example
  return {
    ...example,
    audio: audio ? example.audio : null,
    image: image ? example.image : null,
    fused: { ...fused, agreement: 2 },
    field_scientist: {
      ...field_scientist,
      explanation: `The ${audio ? "falling, laughing phrase" : "grey-brown plumage"} fits this species, and the site sits inside its known range and altitude.`,
    },
  }
}

/** Adds a new observation, so lists and stats change the way they would after a real upload. */
export function analyze(input: AnalyzeInput): Observation {
  const result = structuredClone(resultFor(input))
  const site = SITES.find(({ name }) => name === input.site) ?? result.site
  const moved = (text: string) => text.replaceAll(result.site.name, site.name)
  const number = Math.max(...observations.map(({ id }) => Number(id.slice(4)))) + 1
  const created: Observation = {
    ...result,
    id: `obs_${String(number).padStart(4, "0")}`,
    timestamp: localIso(new Date()),
    site,
    field_scientist: {
      ...result.field_scientist,
      explanation: moved(result.field_scientist.explanation),
      next_step: moved(result.field_scientist.next_step),
    },
    review_status: "unreviewed",
  }
  observations.unshift(created)
  return created
}

/* Clusters */

const CLUSTER_DETAILS: Record<string, { label: string; description: string; centre: [number, number]; calls: number }> = {
  "U-01": { label: "Falling paired whistle", description: "Two clear notes at dawn, the second lower. Heard only inside the shola.", centre: [-3.2, 2.6], calls: 14 },
  "U-02": { label: "Pulsed hum", description: "A low, even pulse after dark near the stream. Possibly a frog.", centre: [3.8, 3.1], calls: 11 },
  "U-03": { label: "Accelerating rattle", description: "A dry rattle at dusk along the forest and tea boundary.", centre: [4.4, -2.4], calls: 9 },
  "U-04": { label: "Rising two-note call", description: "Two widely spaced notes over open grassland.", centre: [-4.1, -2.9], calls: 6 },
  "U-05": { label: "Faint ticking", description: "A regular high tick late at night. Likely an insect.", centre: [0.3, -4.6], calls: 5 },
}

const average = (values: number[]) => Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 100) / 100

/** Built on each call, so a new analysis joins its cluster. */
const clusterDetails = (): ClusterDetail[] => CLUSTER_SOURCES.map(({ id }) => {
  const { label, description, centre, calls } = CLUSTER_DETAILS[id]
  const members = observations.filter((observation) => observation.cluster_id === id)
  const times = members.map(({ timestamp }) => timestamp).sort()
  return {
    id,
    label,
    description,
    size: members.length,
    mean_novelty_distance: average(members.map((member) => member.novelty_distance)),
    priority_score: Math.max(...members.map((member) => member.priority_score)),
    first_seen: times[0],
    last_seen: times[times.length - 1],
    sites: [...new Set(members.map((member) => member.site.name))].sort(),
    // Golden-angle spiral: an even, repeatable blob around the centre.
    points: Array.from({ length: calls }, (_, i) => {
      const angle = i * 2.39996
      const radius = 0.32 * Math.sqrt(i + 0.5)
      return {
        observation_id: members[i % members.length].id,
        x: Math.round((centre[0] + radius * Math.cos(angle) * 1.2) * 100) / 100,
        y: Math.round((centre[1] + radius * Math.sin(angle)) * 100) / 100,
      }
    }),
    members,
  }
})

export const clusters = (): Cluster[] => clusterDetails().map(({ members: _members, ...cluster }) => cluster)
export const findCluster = (id: string) => clusterDetails().find((cluster) => cluster.id === id)

/* Stats */

const OUTCOMES: Outcome[] = ["known", "unknown_biological", "uncertain", "implausible", "noise"]
const count = (items: Observation[]) =>
  Object.fromEntries(
    OUTCOMES.map((outcome) => [outcome, items.filter((item) => item.fused.outcome === outcome).length])
  ) as OutcomeCounts

function groupBy(items: Observation[], key: (item: Observation) => string) {
  return [...Map.groupBy(items, key)].sort(([a], [b]) => a.localeCompare(b))
}

export function stats(): Stats {
  const known = observations.filter(({ fused }) => fused.outcome === "known")
  return {
    total_observations: observations.length,
    by_outcome: count(observations),
    species_count: new Set(known.map(({ fused }) => fused.species)).size,
    cluster_count: CLUSTER_SOURCES.length,
    queue_count: observations.filter(
      ({ review_status, field_scientist }) => review_status === "unreviewed" && field_scientist.priority !== "low"
    ).length,
    by_day: groupBy(observations, ({ timestamp }) => timestamp.slice(0, 10)).map(([date, items]) => ({ date, ...count(items) })),
    by_site: groupBy(observations, ({ site }) => site.name).map(([site, items]) => ({ site, ...count(items) })),
  }
}

/* Metrics: example values for a held-out test set of 600 clips. */

const PER_SPECIES: [species: string, precision: number, recall: number, support: number][] = [
  ["Nilgiri Laughingthrush", 0.94, 0.92, 52],
  ["Malabar Whistling Thrush", 0.93, 0.9, 48],
  ["Nilgiri Flycatcher", 0.84, 0.79, 38],
  ["White-bellied Shortwing", 0.81, 0.74, 23],
  ["Black-and-orange Flycatcher", 0.82, 0.8, 35],
  ["Nilgiri Wood Pigeon", 0.9, 0.86, 29],
  ["Malabar Grey Hornbill", 0.92, 0.94, 34],
  ["Indian Scimitar Babbler", 0.87, 0.85, 33],
  ["Nilgiri Tahr", 0.96, 0.91, 22],
  ["Indian Gaur", 0.95, 0.93, 28],
  ["Malabar Giant Squirrel", 0.89, 0.87, 24],
  ["Sambar", 0.91, 0.88, 26],
  ["Nilgiri Langur", 0.93, 0.89, 18],
]

const per_species = PER_SPECIES.map(([species, precision, recall, support]) => ({
  species,
  precision,
  recall,
  f1: Math.round(((2 * precision * recall) / (precision + recall)) * 100) / 100,
  support,
}))

const matrix = [
  [371, 8, 22, 5, 4],
  [6, 58, 9, 0, 3],
  [10, 4, 25, 2, 1],
  [2, 1, 3, 13, 0],
  [2, 3, 2, 0, 46],
]
const total = matrix.flat().reduce((sum, n) => sum + n, 0)
const correct = matrix.reduce((sum, row, i) => sum + row[i], 0)
const rowTotal = (i: number) => matrix[i].reduce((sum, n) => sum + n, 0)
const columnTotal = (i: number) => matrix.reduce((sum, row) => sum + row[i], 0)
const ratio = (value: number) => Math.round(value * 1000) / 1000

export const metrics: Metrics = {
  model_version: "canopy-fusion 0.4.2",
  evaluated_at: localIso(new Date(Date.now() - 3 * 86_400_000)),
  test_size: total,
  accuracy: ratio(correct / total),
  macro_f1: average(per_species.map(({ f1 }) => f1)),
  unknown_recall: ratio(matrix[1][1] / rowTotal(1)),
  false_discovery_rate: ratio(1 - matrix[1][1] / columnTotal(1)),
  per_species,
  confusion: { labels: OUTCOMES, matrix },
  calibration: [
    { confidence: 0.35, accuracy: 0.31, count: 41 },
    { confidence: 0.5, accuracy: 0.47, count: 68 },
    { confidence: 0.65, accuracy: 0.68, count: 117 },
    { confidence: 0.8, accuracy: 0.83, count: 186 },
    { confidence: 0.93, accuracy: 0.95, count: 188 },
  ],
}
