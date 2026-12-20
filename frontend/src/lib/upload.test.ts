import assert from "node:assert/strict"
import { test } from "node:test"
import { analysisFailure, formatBytes, kindOf, problemWith, sortFiles } from "./upload.ts"

const file = (name: string, size = 2048, type = "") => ({ name, size, type })
const MB = 1024 * 1024

test("files are recognised by extension, whatever the case", () => {
  assert.deepEqual(["dawn.WAV", "a.b.flac", "trap.JPEG", "notes.txt", "wav"].map((name) => kindOf({ name })), ["audio", "audio", "image", null, "audio"])
})

test("problems name the file and the fix", () => {
  assert.equal(problemWith("audio", file("dawn.wav")), null)
  assert.match(problemWith("audio", file("trap.jpg"))!, /^trap\.jpg is not a supported recording\. Use WAV/)
  assert.match(problemWith("image", file("trap.jpg", 0))!, /is empty/)
  assert.equal(problemWith("image", file("trap.jpg", 20 * MB)), null)
  assert.equal(problemWith("image", file("trap.jpg", 21.5 * MB)), "trap.jpg is 21.5 MB. The limit is 20 MB.")
})

test("dropped files are sorted into slots", () => {
  const sorted = sortFiles([file("x.pdf"), file("a.jpg"), file("a.wav"), file("b.wav")])
  assert.deepEqual([sorted.audio?.name, sorted.image?.name, sorted.unsupported], ["a.wav", "a.jpg", ["x.pdf"]])
})

test("sizes and failures read well", () => {
  assert.deepEqual([10, 320044, 3 * MB].map(formatBytes), ["1 KB", "313 KB", "3 MB"])
  const titles = [undefined, 413, 422, 500].map((status) => analysisFailure(status).title)
  assert.equal(new Set(titles).size, 4)
})
