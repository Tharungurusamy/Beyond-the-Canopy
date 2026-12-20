import assert from "node:assert/strict"
import { test } from "node:test"
import { observations } from "../mocks/index.ts"
import { conflictReason, evidencePhrases, noveltyZone, plausibilityChecks, similarTo } from "./reasoning.ts"

const base = observations.find(({ id }) => id === "obs_0142")!
const phrases = (explanation: string, changes = {}) =>
  evidencePhrases({ ...base, ...changes, field_scientist: { ...base.field_scientist, explanation } }).map(({ text, source }) => `${source}: ${text}`)

test("quotes descriptions and links them to the right source", () => {
  assert.deepEqual(phrases("The photo shows the stocky build and short curved horns of an adult. A loud, descending laughing phrase is heard."), [
    "image: Stocky build",
    "image: Short curved horns",
    "audio: Loud, descending laughing phrase",
  ])
  assert.deepEqual(phrases("There is no animal call, and it sits far from every known call.", { image: null }), ["audio: Sound at 2 to 6 kHz"])
})

test("every observation has at least one phrase for each source it has, and none for a missing one", () => {
  for (const observation of observations) {
    const sources = new Set(evidencePhrases(observation).map(({ source }) => source))
    assert.equal(sources.has("audio"), observation.audio !== null, observation.id)
    assert.equal(sources.has("image"), observation.image !== null, observation.id)
  }
})

test("novelty zones meet at their edges", () => {
  assert.equal(noveltyZone(0.6, 0.6), "Novel")
  assert.equal(noveltyZone(0.59, 0.6), "Atypical")
  assert.equal(noveltyZone(0.44, 0.6), "Familiar")
})

test("every conflict has a specific reason, and failed checks explain themselves", () => {
  for (const observation of observations.filter(({ fused }) => fused.conflict)) {
    assert.match(conflictReason(observation), / suggests .* but the /, observation.id)
  }
  const monal = observations.find(({ fused }) => fused.species === "Himalayan Monal")!
  assert.deepEqual(plausibilityChecks(monal).filter(({ ok }) => !ok).map(({ reason }) => reason), ["Outside its known range"])
})

test("similar observations share a cluster or a species, and never include the original", () => {
  const unknown = observations.find(({ cluster_id }) => cluster_id === "U-01")!
  assert.equal(similarTo(unknown, observations).length, 2)
  assert.ok(similarTo(base, observations).every(({ id, fused }) => id !== base.id && fused.species === base.fused.species))
})
