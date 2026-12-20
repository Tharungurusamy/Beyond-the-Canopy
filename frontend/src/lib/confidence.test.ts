import assert from "node:assert/strict"
import { test } from "node:test"
import { confidenceBand } from "./confidence.ts"

test("band edges belong to the higher band", () => {
  assert.equal(confidenceBand(0.85), "High")
  assert.equal(confidenceBand(0.849), "Medium")
  assert.equal(confidenceBand(0.6), "Medium")
  assert.equal(confidenceBand(0.599), "Low")
})
