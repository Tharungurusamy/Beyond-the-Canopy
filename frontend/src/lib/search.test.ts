import assert from "node:assert/strict"
import { test } from "node:test"
import { observations } from "../mocks/index.ts"
import { searchObservations } from "./search.ts"

const ids = (query: string) => searchObservations(observations, query).map(({ id }) => id)
const species = (query: string) => new Set(searchObservations(observations, query).map(({ fused }) => fused.species))

test("finds by ID, common name and scientific name", () => {
  assert.deepEqual(ids("0142"), ["obs_0142"])
  assert.deepEqual(ids("OBS_0142"), ["obs_0142"])
  assert.deepEqual(species("tahr nilgiri"), new Set(["Nilgiri Tahr"]))
  assert.deepEqual(species("bos gaurus"), new Set(["Indian Gaur"]))
})

test("caps results and ignores blank queries", () => {
  assert.equal(ids("obs").length, 8)
  assert.deepEqual(ids("  "), [])
  assert.deepEqual(ids("penguin"), [])
})
