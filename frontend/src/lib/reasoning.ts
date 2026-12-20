import type { Observation } from "@/api/types"
import { formatAltitude, formatBand } from "./format.ts"

/** The large name at the top of an observation. */
export function headline({ fused, cluster_id }: Observation) {
  if (fused.outcome === "unknown_biological") return cluster_id ? `Unknown sonotype ${cluster_id}` : "Unknown sonotype"
  return fused.species === "None" ? "No animal detected" : fused.species
}

export const hasSpecies = ({ fused }: Observation) => fused.species !== "Unknown" && fused.species !== "None"

/* Novelty */

export type NoveltyZone = "Familiar" | "Atypical" | "Novel"

/** Atypical starts three quarters of the way to the threshold. */
export const atypicalFrom = (threshold: number) => threshold * 0.75

export function noveltyZone(distance: number, threshold: number): NoveltyZone {
  if (distance >= threshold) return "Novel"
  return distance >= atypicalFrom(threshold) ? "Atypical" : "Familiar"
}

/* Plausibility */

const month = new Intl.DateTimeFormat("en-GB", { month: "long" })

/** The API says which checks pass. The short reason comes from the site and time they were run against. */
export function plausibilityChecks(observation: Observation) {
  const { plausibility, site, timestamp } = observation
  const time = timestamp.slice(11, 16)
  const inMonth = month.format(new Date(timestamp))
  const named = hasSpecies(observation)
  const check = (label: string, ok: boolean, pass: string, fail: string) => ({
    label,
    ok,
    reason: ok ? (named ? pass : "Nothing unusual here") : fail,
  })
  const habitat = site.habitat[0].toUpperCase() + site.habitat.slice(1)
  return [
    check("Range", plausibility.range, "Inside its known range", "Outside its known range"),
    check("Altitude", plausibility.altitude, `${formatAltitude(site.altitude_m)} is usual`, `${formatAltitude(site.altitude_m)} is unusual`),
    check("Habitat", plausibility.habitat, `${habitat} suits it`, `${habitat} does not suit it`),
    check("Season", plausibility.season, `Expected in ${inMonth}`, `Not expected in ${inMonth}`),
    check("Time of day", plausibility.time_of_day, `Active at ${time}`, `Rarely active at ${time}`),
  ]
}

/** One line on why the sources disagree. */
export function conflictReason(observation: Observation) {
  const { audio, image } = observation
  if (audio && image && audio.species !== image.species) {
    return `The recording suggests ${audio.species}, but the photo suggests ${image.species}.`
  }
  const failed = plausibilityChecks(observation).filter(({ ok }) => !ok).map(({ label }) => label.toLowerCase())
  const species = (audio ?? image)?.species
  if (!failed.length || !species) return "The sources do not point to the same answer."
  return `The ${audio ? "recording" : "photo"} suggests ${species}, but the ${failed.join(" and ")} ${failed.length > 1 ? "checks do" : "check does"} not fit.`
}

/* Evidence phrases */

export type EvidenceSource = "audio" | "image"
export type EvidencePhrase = { text: string; source: EvidenceSource }

const SOUNDS = "calls?|notes?|phrases?|songs?|whistles?|hums?|hooting|hoots?|rattles?|ticking|clicks?|trills?|warbles?|cackles?|duets?|pulses?|hiss|rumble|drone|harmonics|chirps?|buzz"
const SIGHTS = "build|horns?|antlers?|fur|coat|tail|plumage|feathers?|wings?|bill|beak|crown|back|legs?|body|stripes?|spots?|silhouette|grass"
const PHRASE = new RegExp(`((?:[\\p{L}-]+,? ){1,4})(${SOUNDS}|${SIGHTS})\\b`, "giu")
const IS_SOUND = new RegExp(`^(${SOUNDS})$`, "i")
/** Words that cannot be part of a description, so the phrase starts after the last of them. */
const FILLER =
  /^(an?|the|this|that|and|or|of|in|on|with|to|from|for|at|by|its?|is|are|was|has|have|holds?|shows?|hear|heard|every|each|any|known|all|both|but|than|then|part)$/i

/** Descriptions quoted from the Field Scientist's text, matched to the recording or photo they describe.
    A source the text never describes still gets one chip, built from its own data. */
export function evidencePhrases({ audio, image, field_scientist }: Observation): EvidencePhrase[] {
  const phrases: EvidencePhrase[] = []
  for (const [, before, noun] of field_scientist.explanation.matchAll(PHRASE)) {
    const words = before.trim().split(" ")
    if (words.some((word) => /^(no|not|without)$/i.test(word))) continue
    const description = words.slice(words.findLastIndex((word) => FILLER.test(word.replace(",", ""))) + 1)
    const source: EvidenceSource = IS_SOUND.test(noun) ? "audio" : "image"
    const text = [...description, noun].join(" ")
    if (!description.length || !(source === "audio" ? audio : image) || phrases.some((phrase) => phrase.text === text)) continue
    phrases.push({ text: text[0].toUpperCase() + text.slice(1), source })
  }
  if (audio && !phrases.some(({ source }) => source === "audio")) {
    phrases.push({ text: `Sound at ${formatBand(audio.highlight.low_hz, audio.highlight.high_hz)}`, source: "audio" })
  }
  if (image && !phrases.some(({ source }) => source === "image")) {
    phrases.push({ text: image.quality === "empty" ? "Empty frame" : "Photo focus area", source: "image" })
  }
  return phrases
}

/** Same cluster for unknown calls, same label for everything else. */
export function similarTo(observation: Observation, all: Observation[]) {
  const { id, cluster_id, fused } = observation
  return all.filter(
    (other) => other.id !== id && (cluster_id ? other.cluster_id === cluster_id : other.fused.species === fused.species)
  )
}
