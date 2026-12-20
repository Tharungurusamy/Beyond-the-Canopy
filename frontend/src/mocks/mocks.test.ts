import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { test } from "node:test"
import { analyze, clusters, findCluster, metrics, observations, stats } from "./index.ts"

/** Structure only: keys and value types, at every depth. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return [shape(value[0])]
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, shape(v)]))
  }
  return typeof value
}

const contract = JSON.parse(readFileSync("CLAUDE.md", "utf8").match(/```json\n([\s\S]*?)```/)![1].replace(/\r/g, ""))

const named = (name: string) => new File(["x"], name)

test("every observation has the exact shape in CLAUDE.md", () => {
  for (const observation of observations) {
    const { audio, image, cluster_id } = observation
    assert.ok(audio || image, `${observation.id} has no evidence`)
    assert.deepEqual(
      shape({ ...observation, audio: audio ?? contract.audio, image: image ?? contract.image, cluster_id: null }),
      shape(contract),
      observation.id
    )
    assert.equal(cluster_id !== null, observation.fused.outcome === "unknown_biological")
  }
})

test("60 observations with the requested mix, inside 14 days", () => {
  assert.equal(observations.length, 60)
  assert.equal(new Set(observations.map(({ id }) => id)).size, 60)
  assert.deepEqual(stats().by_outcome, { known: 33, unknown_biological: 9, uncertain: 6, implausible: 3, noise: 9 })
  assert.ok(observations.some(({ audio }) => !audio) && observations.some(({ image }) => !image))
  const ages = observations.map(({ timestamp }) => (Date.now() - new Date(timestamp).getTime()) / 86_400_000)
  assert.ok(Math.min(...ages) >= 0 && Math.max(...ages) <= 14, `${Math.min(...ages)} to ${Math.max(...ages)} days`)
  assert.ok(new Set(observations.map(({ timestamp }) => timestamp.slice(0, 10))).size >= 10)
})

test("outcomes agree with the evidence behind them", () => {
  for (const { id, fused, candidates, novelty_distance, novelty_threshold, plausibility, audio } of observations) {
    const sum = candidates.reduce((total, { p }) => total + p, 0)
    assert.ok(sum <= 1.001 && candidates.every(({ p }, i) => p >= 0 && (i === 0 || p <= candidates[i - 1].p)), `${id} candidates`)
    assert.ok(candidates.length === 4 && candidates.some(({ species }) => species === "Unknown"), `${id} candidates`)
    assert.equal(novelty_distance > novelty_threshold, fused.outcome === "unknown_biological", `${id} novelty`)
    const checks = [plausibility.range, plausibility.altitude, plausibility.habitat, plausibility.season, plausibility.time_of_day]
    assert.equal(checks.includes(false), fused.outcome === "implausible", `${id} plausibility`)
    if (audio) assert.ok(audio.highlight.end_s > audio.highlight.start_s && audio.highlight.high_hz <= 16000, `${id} highlight`)
    if (fused.outcome === "known" || fused.outcome === "implausible") assert.equal(candidates[0].species, fused.species, id)
  }
})

test("five clusters whose points belong to their members", () => {
  assert.deepEqual(clusters().map(({ id }) => id), ["U-01", "U-02", "U-03", "U-04", "U-05"])
  for (const { id, points, size } of clusters()) {
    const members = findCluster(id)!.members.map((member) => member.id)
    assert.equal(members.length, size)
    assert.deepEqual(new Set(points.map((point) => point.observation_id)), new Set(members))
  }
})

test("metrics are internally consistent", () => {
  assert.equal(metrics.test_size, 600)
  assert.equal(metrics.calibration.reduce((sum, { count }) => sum + count, 0), 600)
  const knownClips = metrics.confusion.matrix[0].reduce((sum, n) => sum + n, 0)
  assert.equal(metrics.per_species.reduce((sum, { support }) => sum + support, 0), knownClips)
})

test("every recording, photo and heatmap has a file", () => {
  for (const { id, audio, image } of observations) {
    for (const url of [audio?.url, image?.url, image?.heatmap_url]) {
      if (url) assert.ok(existsSync(`public${url}`), `${id} ${url}`)
    }
  }
})

// Last, because it changes the shared list.
test("analyze adds an observation to the front", () => {
  const created = analyze({ audio: named("mine.wav"), image: named("mine.jpg") })
  assert.equal(created.id, "obs_0143")
  assert.equal(observations[0].id, "obs_0143")
  assert.equal(stats().total_observations, 61)
})

test("analyze answers for the files it was given", () => {
  const unknown = analyze({ audio: named("u-01.wav"), image: named("malabar-whistling-thrush-blurred.jpg"), site: "Site 6" })
  assert.deepEqual([unknown.fused.outcome, unknown.site.name, unknown.review_status], ["unknown_biological", "Site 6", "unreviewed"])
  assert.match(unknown.field_scientist.next_step, /Site 6/)
  assert.ok(findCluster("U-01")!.members.some(({ id }) => id === unknown.id))
  const photo = analyze({ image: named("mine.jpg") })
  assert.equal(photo.audio, null)
  assert.ok(photo.image && !/phrase|recording/.test(photo.field_scientist.explanation))
})
