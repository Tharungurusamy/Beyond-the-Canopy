import type { AudioEvidence, Candidate, ImageEvidence, Level, Observation, Outcome, ReviewStatus, Site } from "@/api/types"
import { CALLS, slug, type CallKey } from "./calls.ts"

/* Seeded, so every load shows the same data. Only the dates move, to stay within the last 14 days. */
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const random = mulberry32(142)
const between = (low: number, high: number) => low + random() * (high - low)
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]
const chance = (p: number) => random() < p
const round = (value: number) => Math.round(value * 100) / 100

export const SITES: Site[] = [
  { name: "Site 1", altitude_m: 950, habitat: "moist deciduous forest" },
  { name: "Site 2", altitude_m: 1450, habitat: "tropical evergreen forest" },
  { name: "Site 3", altitude_m: 2100, habitat: "montane shola forest" },
  { name: "Site 4", altitude_m: 2350, habitat: "montane grassland" },
  { name: "Site 5", altitude_m: 1750, habitat: "tea estate edge" },
  { name: "Site 6", altitude_m: 1200, habitat: "riparian evergreen forest" },
]
const site = (number: number) => SITES[number - 1]

type Species = {
  name: string
  sites: number[]
  hours: number[]
  kind: "bird" | "mammal"
  sign: string
}

const DAWN_DUSK = [5, 6, 6, 7, 7, 8, 9, 16, 17, 18]
const NIGHT = [1, 3, 4, 5, 19, 20, 21, 23]
const DAY = [7, 8, 9, 10, 11, 14, 15, 16]

const SPECIES: Species[] = [
  { name: "Nilgiri Laughingthrush", sites: [3, 4, 5], hours: DAWN_DUSK, kind: "bird", sign: "a loud, descending laughing phrase" },
  { name: "Malabar Whistling Thrush", sites: [2, 5, 6], hours: DAWN_DUSK, kind: "bird", sign: "a wandering, human-like whistle near running water" },
  { name: "Nilgiri Flycatcher", sites: [3, 5], hours: DAWN_DUSK, kind: "bird", sign: "a soft, quick warble from the mid-storey" },
  { name: "White-bellied Shortwing", sites: [3], hours: DAWN_DUSK, kind: "bird", sign: "a thin, sweet song from dense undergrowth" },
  { name: "Black-and-orange Flycatcher", sites: [3, 5], hours: DAWN_DUSK, kind: "bird", sign: "a high, buzzy note repeated from the undergrowth" },
  { name: "Nilgiri Wood Pigeon", sites: [3, 5], hours: DAWN_DUSK, kind: "bird", sign: "a deep, spaced hooting" },
  { name: "Malabar Grey Hornbill", sites: [1, 2, 6], hours: DAWN_DUSK, kind: "bird", sign: "a harsh, accelerating cackle" },
  { name: "Indian Scimitar Babbler", sites: [1, 2, 5, 6], hours: DAWN_DUSK, kind: "bird", sign: "a bubbling duet between a pair" },
  { name: "Nilgiri Tahr", sites: [4], hours: DAY, kind: "mammal", sign: "the stocky build and short curved horns of an adult on open slope" },
  { name: "Indian Gaur", sites: [1, 2, 5, 6], hours: NIGHT, kind: "mammal", sign: "a heavy dark body with pale lower legs" },
  { name: "Malabar Giant Squirrel", sites: [1, 2, 6], hours: DAY, kind: "mammal", sign: "a long bushy tail and maroon back high in the canopy" },
  { name: "Sambar", sites: [1, 2, 3, 4], hours: NIGHT, kind: "mammal", sign: "a large deer with a raised tail" },
  { name: "Nilgiri Langur", sites: [2, 3, 6], hours: DAY, kind: "mammal", sign: "glossy black fur and a pale brown crown" },
]
const speciesNamed = (name: string) => SPECIES.find((species) => species.name === name)!

/** Where and when each unknown call is heard. Members share these, as a real cluster would. */
export const CLUSTER_SOURCES = [
  { id: "U-01", members: 3, sites: [3], hours: [5, 6], sign: "a paired whistle that falls by about a third" },
  { id: "U-02", members: 2, sites: [6, 2], hours: [20, 21], sign: "a low hum in steady pulses" },
  { id: "U-03", members: 2, sites: [5], hours: [18, 19], sign: "a dry rattle that speeds up before it stops" },
  { id: "U-04", members: 1, sites: [4], hours: [6], sign: "two rising notes with a long gap" },
  { id: "U-05", members: 1, sites: [2], hours: [23], sign: "a faint, regular ticking" },
] as const

// 59 drafts. The contract example is appended in build() to make 60.
const PLAN: Outcome[] = [
  ...Array<Outcome>(32).fill("known"),
  ...Array<Outcome>(9).fill("unknown_biological"),
  ...Array<Outcome>(9).fill("noise"),
  ...Array<Outcome>(6).fill("uncertain"),
  ...Array<Outcome>(3).fill("implausible"),
]
const LAST_ID = 142

const pad = (value: number) => String(value).padStart(2, "0")
export const localIso = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`

/** The most recent 05:42, when the newest observation was recorded. */
const latest = new Date()
latest.setHours(5, 42, 0, 0)
if (latest.getTime() > Date.now()) latest.setDate(latest.getDate() - 1)

/** Between 1 and 12 days before `latest`, so everything sits inside 14 days. */
function timestampAt(hours: readonly number[]) {
  const date = new Date(latest)
  date.setDate(date.getDate() - 1 - Math.floor(random() * 12))
  date.setHours(pick(hours), Math.floor(random() * 60), Math.floor(random() * 60))
  return localIso(date)
}

const level = (score: number): Level => (score >= 0.65 ? "high" : score >= 0.35 ? "medium" : "low")
const CLEAR = { range: true, altitude: true, habitat: true, season: true, time_of_day: true, notes: "" }

/* Sample media, made by "npm run media". Observations of the same species share files. */

const recording = (key: string, species: string, confidence: number): AudioEvidence => ({
  url: `/media/${key}.wav`,
  species,
  confidence: round(confidence),
  highlight: CALLS[key as CallKey].highlight,
})

function photo(species: string, confidence: number, quality: ImageEvidence["quality"]): ImageEvidence {
  const key = quality === "empty" ? "empty" : slug(species)
  return {
    url: `/media/${key}${quality === "blurred" ? "-blurred" : ""}.jpg`,
    heatmap_url: `/media/${key}_cam.png`,
    species,
    confidence: round(confidence),
    quality,
  }
}

/** Top three species plus Unknown, sorted, summing to just under one. */
function candidates(first: string, p: number, unknown: number): Candidate[] {
  const others = SPECIES.map((species) => species.name).filter((name) => name !== first)
  const second = pick(others)
  const third = pick(others.filter((name) => name !== second))
  const rest = Math.max(0, 1 - p - unknown) * 0.9
  return [
    { species: first, p: round(p) },
    { species: second, p: round(Math.min(rest * 0.65, p * 0.9)) },
    { species: third, p: round(Math.min(rest * 0.35, p * 0.8)) },
    { species: "Unknown", p: round(unknown) },
  ].sort((a, b) => b.p - a.p)
}

type Draft = Omit<Observation, "id">

const quality = () => pick(["sharp", "sharp", "sharp", "blurred"] as const)
const weather = () => pick(["clear", "clear", "light rain", "mist", "overcast", "heavy rain"])
const NOVELTY_THRESHOLD = 0.6

function known(index: number): Draft {
  // Walk the list so every species appears, then the order is lost when sorting by time.
  const species = SPECIES[index % SPECIES.length]
  const base = between(0.66, 0.95)
  const hasAudio = species.kind === "bird" || chance(0.35)
  const hasImage = species.kind === "mammal" || chance(0.45)
  const audio = hasAudio ? recording(slug(species.name), species.name, base + between(0, 0.04)) : null
  const image = hasImage ? photo(species.name, base - between(0, 0.1), quality()) : null
  const both = audio && image
  const score = round(between(0.05, 0.25) + (species.name === "Nilgiri Tahr" || species.name === "White-bellied Shortwing" ? 0.15 : 0))
  const place = site(pick(species.sites))
  return {
    timestamp: timestampAt(species.hours),
    site: place,
    weather: weather(),
    audio,
    image,
    noise_score: round(between(0.03, 0.22)),
    novelty_distance: round(between(0.12, 0.44)),
    novelty_threshold: NOVELTY_THRESHOLD,
    candidates: candidates(species.name, base, between(0.02, 0.06)),
    cluster_id: null,
    fused: { outcome: "known", species: species.name, confidence: round(base), agreement: both ? 3 : 2, conflict: false },
    plausibility: CLEAR,
    field_scientist: {
      plausibility: "plausible",
      confidence: base >= 0.85 ? "high" : "medium",
      explanation: `The ${species.kind === "bird" ? "recording" : "photo"} shows ${species.sign}, which fits ${species.name}. ${place.name} is ${place.habitat} at a suitable altitude${both ? ", and the photo and the recording agree" : ""}.`,
      priority: level(score),
      next_step: "Confirm the label. No field visit needed.",
    },
    priority_score: score,
    review_status: chance(0.6) ? "confirmed" : "unreviewed",
  }
}

const unknownMembers = CLUSTER_SOURCES.flatMap((cluster) => Array<(typeof CLUSTER_SOURCES)[number]>(cluster.members).fill(cluster))

function unknown(index: number): Draft {
  const cluster = unknownMembers[index]
  const nearest = pick(SPECIES.filter((species) => species.kind === "bird"))
  const confidence = between(0.64, 0.9)
  const score = round(between(0.7, 0.95))
  const place = site(pick(cluster.sites))
  return {
    timestamp: timestampAt(cluster.hours),
    site: place,
    weather: weather(),
    audio: recording(slug(cluster.id), nearest.name, between(0.14, 0.32)),
    image: index === 0 ? photo(nearest.name, 0.21, "blurred") : null,
    noise_score: round(between(0.05, 0.25)),
    novelty_distance: round(between(0.66, 0.93)),
    novelty_threshold: NOVELTY_THRESHOLD,
    candidates: candidates(nearest.name, (1 - confidence) * 0.5, confidence),
    cluster_id: cluster.id,
    fused: { outcome: "unknown_biological", species: "Unknown", confidence: round(confidence), agreement: 1, conflict: false },
    plausibility: { ...CLEAR, notes: "No species to check against. Site and time are normal for animal activity." },
    field_scientist: {
      plausibility: "plausible",
      confidence: confidence >= 0.8 ? "high" : "medium",
      explanation: `The recording holds ${cluster.sign}. It is clearly an animal, not wind or rain, but it sits far from every known call. ${nearest.name} is the nearest match and still a poor one.`,
      priority: "high",
      next_step: `Return to ${place.name} at the same hour with a directional microphone.`,
    },
    priority_score: score,
    review_status: index === 5 ? "needs_expert" : "unreviewed",
  }
}

const NOISE_SOURCES = [
  { key: "rain", weather: "heavy rain", text: "Steady broadband hiss across all frequencies is heavy rain on leaves." },
  { key: "wind", weather: "overcast", text: "Low rumble with no repeated shape is wind across the microphone." },
  { key: "engine", weather: "clear", text: "A constant low drone with even harmonics is a vehicle on the estate road." },
] as const

function noise(index: number): Draft {
  // Every third one is an empty camera frame instead of a recording.
  const emptyFrame = index % 3 === 2
  const source = NOISE_SOURCES[index % 2 === 0 ? 0 : 1 + (index % 4 === 1 ? 0 : 1)]
  const guess = pick(SPECIES)
  const confidence = between(0.78, 0.97)
  const p = between(0.08, 0.2)
  return {
    timestamp: timestampAt([0, 2, 9, 11, 12, 13, 14, 15, 17, 22]),
    site: pick(SITES),
    weather: emptyFrame ? "overcast" : source.weather,
    audio: emptyFrame ? null : recording(source.key, guess.name, p),
    image: emptyFrame ? photo(guess.name, p, "empty") : null,
    noise_score: round(confidence),
    novelty_distance: round(between(0.4, 0.58)),
    novelty_threshold: NOVELTY_THRESHOLD,
    candidates: candidates(guess.name, p, between(0.1, 0.2)),
    cluster_id: null,
    fused: { outcome: "noise", species: "None", confidence: round(confidence), agreement: 1, conflict: false },
    plausibility: { ...CLEAR, notes: "Not checked, because no animal was detected." },
    field_scientist: {
      plausibility: "uncertain",
      confidence: "high",
      explanation: emptyFrame
        ? "The camera fired on moving grass. No animal is visible in the frame."
        : `${source.text} There is no animal call in the recording.`,
      priority: "low",
      next_step: "No action needed.",
    },
    priority_score: round(between(0.01, 0.08)),
    review_status: chance(0.5) ? "noise" : "unreviewed",
  }
}

const CONFUSED_PAIRS = [
  ["Nilgiri Flycatcher", "Black-and-orange Flycatcher"],
  ["Malabar Whistling Thrush", "Nilgiri Laughingthrush"],
  ["Sambar", "Indian Gaur"],
] as const

function uncertain(index: number): Draft {
  const [first, second] = CONFUSED_PAIRS[index % CONFUSED_PAIRS.length].map(speciesNamed)
  const conflict = index % 2 === 0
  const confidence = between(0.38, 0.56)
  const score = round(between(0.4, 0.6))
  const place = site(pick(first.sites))
  return {
    timestamp: timestampAt(first.hours),
    site: place,
    weather: pick(["mist", "light rain", "heavy rain"]),
    audio: recording(slug(first.name), first.name, confidence + 0.04),
    image: conflict ? photo(second.name, confidence - 0.05, "blurred") : null,
    noise_score: round(between(0.25, 0.45)),
    novelty_distance: round(between(0.45, 0.59)),
    novelty_threshold: NOVELTY_THRESHOLD,
    candidates: [
      { species: first.name, p: round(confidence) },
      { species: second.name, p: round(confidence * 0.65) },
      { species: pick(SPECIES.filter((species) => species !== first && species !== second)).name, p: 0.06 },
      { species: "Unknown", p: round((1 - confidence * 1.65 - 0.06) * 0.6) },
    ].sort((a, b) => b.p - a.p),
    cluster_id: null,
    fused: { outcome: "uncertain", species: first.name, confidence: round(confidence), agreement: 1, conflict },
    plausibility: { ...CLEAR, notes: "Both candidates live here, so the location does not settle it." },
    field_scientist: {
      plausibility: "uncertain",
      confidence: "low",
      explanation: conflict
        ? `The recording suggests ${first.name}, but the photo looks more like ${second.name}. The photo is too poor to decide between them.`
        : `${first.name} and ${second.name} are both possible here, and weather noise covers the part of the call that separates them.`,
      priority: level(score),
      next_step: `Ask a specialist to listen, or record again at ${place.name} in dry weather.`,
    },
    priority_score: score,
    review_status: index === 1 ? "needs_expert" : "unreviewed",
  }
}

const IMPLAUSIBLE_CASES = [
  {
    species: "Nilgiri Tahr",
    site: 1,
    hour: 14,
    fails: { altitude: false, habitat: false },
    notes: "Nilgiri Tahr keep to montane grassland and cliffs, far above this site.",
    audio: false,
  },
  {
    species: "Malabar Grey Hornbill",
    site: 4,
    hour: 8,
    fails: { altitude: false, habitat: false },
    notes: "This hornbill needs lowland and mid-elevation forest with large trees.",
    audio: true,
  },
  {
    species: "Himalayan Monal",
    site: 3,
    hour: 7,
    fails: { range: false },
    notes: "Himalayan Monal live only in the Himalaya, not in the Western Ghats.",
    audio: true,
  },
] as const

function implausible(index: number): Draft {
  const example = IMPLAUSIBLE_CASES[index]
  const confidence = between(0.68, 0.82)
  const score = round(between(0.55, 0.75))
  const place = site(example.site)
  return {
    timestamp: timestampAt([example.hour]),
    site: place,
    weather: weather(),
    audio: example.audio ? recording(slug(example.species), example.species, confidence) : null,
    image: example.audio ? null : photo(example.species, confidence, "blurred"),
    noise_score: round(between(0.1, 0.3)),
    novelty_distance: round(between(0.4, 0.56)),
    novelty_threshold: NOVELTY_THRESHOLD,
    candidates: candidates(example.species, confidence, between(0.08, 0.14)),
    cluster_id: null,
    fused: { outcome: "implausible", species: example.species, confidence: round(confidence), agreement: 1, conflict: true },
    plausibility: { ...CLEAR, ...example.fails, notes: example.notes },
    field_scientist: {
      plausibility: "implausible",
      confidence: "high",
      explanation: `The model is fairly sure this is ${example.species}, but that does not fit ${place.name}. ${example.notes} A lookalike is far more likely.`,
      priority: level(score),
      next_step: "Compare with similar local species before accepting this label.",
    },
    priority_score: score,
    review_status: "unreviewed",
  }
}

/** The example from CLAUDE.md, with its explanation written out. Also what a mock analysis returns. */
export function contractExample(id: string, timestamp: string, review_status: ReviewStatus = "unreviewed"): Observation {
  const species = "Nilgiri Laughingthrush"
  return {
    id,
    timestamp,
    site: site(3),
    weather: "light rain",
    audio: recording(slug(species), species, 0.82),
    image: photo(species, 0.67, "sharp"),
    noise_score: 0.08,
    novelty_distance: 0.31,
    novelty_threshold: NOVELTY_THRESHOLD,
    candidates: [
      { species, p: 0.79 },
      { species: "Unknown", p: 0.12 },
      { species: "Malabar Whistling Thrush", p: 0.05 },
      { species: "Indian Scimitar Babbler", p: 0.02 },
    ],
    cluster_id: null,
    fused: { outcome: "known", species, confidence: 0.79, agreement: 3, conflict: false },
    plausibility: CLEAR,
    field_scientist: {
      plausibility: "plausible",
      confidence: "high",
      explanation:
        "The falling, laughing phrase fits this species, and the site sits inside its known range and altitude. The photo agrees with the recording.",
      priority: "low",
      next_step: "Confirm the label. No field visit needed.",
    },
    priority_score: 0.12,
    review_status,
  }
}

const BUILDERS = { known, unknown_biological: unknown, noise, uncertain, implausible }

function build(): Observation[] {
  const seen: Partial<Record<Outcome, number>> = {}
  const drafts = PLAN.map((outcome) => {
    const index = seen[outcome] ?? 0
    seen[outcome] = index + 1
    return BUILDERS[outcome](index)
  }).sort((a, b) => a.timestamp.localeCompare(b.timestamp))

  const observations = drafts.map(
    (draft, i): Observation => ({ ...draft, id: `obs_${String(LAST_ID - drafts.length + i).padStart(4, "0")}` })
  )
  return [...observations, contractExample(`obs_${String(LAST_ID).padStart(4, "0")}`, localIso(latest))].reverse()
}

/** Newest first. */
export const observations: Observation[] = build()
