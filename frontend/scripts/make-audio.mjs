// Writes the sample recordings in public/media. Run with: npm run media
import { mkdirSync, writeFileSync } from "node:fs"
import { CALLS } from "../src/mocks/calls.ts"

const RATE = 32000
const SECONDS = 5
const LENGTH = RATE * SECONDS
const OUT = new URL("../public/media/", import.meta.url)

let seed = 1
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0
  return seed / 2147483648
}

/** Adds one note whose pitch follows path(0..1). Phase is accumulated, so glides stay clean. */
function note(out, start, length, gain, path, { harmonics = [1], tremolo = 0 } = {}) {
  const from = Math.floor(start * RATE)
  const count = Math.floor(length * RATE)
  let phase = 0
  for (let i = 0; i < count && from + i < LENGTH; i++) {
    const p = i / count
    phase += (2 * Math.PI * path(p)) / RATE
    const envelope = Math.sin(Math.PI * p) ** 0.7 * (1 - tremolo * (0.5 + 0.5 * Math.sin(2 * Math.PI * 70 * p * length)))
    let sample = 0
    harmonics.forEach((level, h) => (sample += level * Math.sin(phase * (h + 1))))
    out[from + i] += gain * envelope * sample
  }
}

/** Low-passed (and optionally high-passed) noise. */
function filtered(out, gain, cutoff, shape = () => 1, highpass = 0) {
  const a = 1 - Math.exp((-2 * Math.PI * cutoff) / RATE)
  const b = 1 - Math.exp((-2 * Math.PI * highpass) / RATE)
  let low = 0
  let floor = 0
  for (let i = 0; i < LENGTH; i++) {
    low += a * (noise() - low)
    floor += b * (low - floor)
    out[i] += gain * (low - floor) * shape(i / RATE)
  }
}

/** Every style keeps its pitch inside the highlight's band and its notes inside the time range. */
function sing(out, { style, notes, highlight }, gain, shift = 0) {
  const { start_s, end_s, low_hz, high_hz } = highlight
  const start = start_s + shift
  const span = end_s - start_s
  const at = (p) => low_hz + (0.08 + 0.84 * p) * (high_hz - low_hz)
  const step = span / notes
  for (let n = 0; n < notes; n++) {
    const t = start + n * step
    const order = notes > 1 ? n / (notes - 1) : 0
    if (style === "fall") note(out, t, step * (notes > 2 ? 0.78 : 0.7), gain, (p) => at(1 - order * 0.45 - p * 0.5))
    if (style === "rise") note(out, t, step * (notes > 2 ? 0.7 : 0.45), gain, (p) => at(order * 0.4 + p * 0.55))
    if (style === "wander") {
      const centre = 0.5 + 0.32 * Math.sin(n * 2.4)
      note(out, t, step * 0.82, gain, (p) => at(centre + 0.17 * Math.sin(p * (3 + (n % 3) * 2))))
    }
    if (style === "hoot") note(out, t, step * 0.66, gain, (p) => at(0.18 + 0.22 * Math.sin(Math.PI * p) + (n % 2) * 0.12), { harmonics: [1, 0.35] })
    if (style === "buzz" || style === "tick") {
      // Notes crowd together towards the end, so the rattle speeds up.
      const early = style === "tick" && highlight.low_hz > 5000 ? order : 1 - (1 - order) ** 1.5 * 0.999
      const t2 = start + early * (span - 0.09)
      const length = style === "tick" ? 0.035 : Math.min(0.16, step * 0.7)
      for (const offset of [0.15, 0.4, 0.65]) note(out, t2, length, gain * 0.5, (p) => at(offset + 0.2 * Math.sin(Math.PI * p)), { tremolo: 0.8 })
    }
    if (style === "growl") {
      const base = low_hz * 1.15
      const count = Math.floor((high_hz * 0.95) / (base * 1.15))
      note(out, t, step * 0.85, gain * 0.5, (p) => base * (1 + 0.15 * Math.sin(Math.PI * p)), { harmonics: Array.from({ length: count }, (_, h) => 0.9 ** h), tremolo: 0.5 })
    }
  }
}

function render(call) {
  const out = new Float64Array(LENGTH)
  const { start_s, end_s } = call.highlight
  const inside = (t) => 1 / (1 + Math.exp(-(t - start_s) * 9)) / (1 + Math.exp((t - end_s) * 9))
  if (call.style === "rain") {
    filtered(out, 0.5, 9000, (t) => 0.1 + 0.9 * inside(t), 100)
    for (let n = 0; n < 130; n++) note(out, start_s + (Math.abs(noise()) * (end_s - start_s)), 0.012, 0.25 * Math.abs(noise()), () => 1500 + Math.abs(noise()) * 5000)
  } else if (call.style === "wind") {
    filtered(out, 4, 320, (t) => inside(t) * (0.5 + 0.5 * Math.sin(t * 2.3) ** 2), 50)
  } else if (call.style === "engine") {
    const harmonics = Array.from({ length: 12 }, (_, h) => 0.82 ** h)
    note(out, start_s, end_s - start_s, 0.16, (p) => 88 + 8 * Math.sin(p * 5), { harmonics, tremolo: 0.15 })
  } else {
    sing(out, call, 0.5)
    // A fainter reply, when there is room for one after the main call.
    const gap = end_s - start_s + 0.5
    if (end_s + gap < SECONDS) sing(out, call, 0.06, gap)
  }
  // The forest itself: a soft low hum, air, and distant insects.
  filtered(out, 0.035, 500)
  filtered(out, 0.004, 12000)
  for (let i = 0; i < LENGTH; i++) {
    const t = i / RATE
    out[i] += 0.0025 * Math.sin(2 * Math.PI * 12400 * t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 11 * t))
  }
  return out
}

/** 16-bit mono PCM. */
function wav(samples) {
  const peak = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
  const data = Buffer.alloc(44 + samples.length * 2)
  data.write("RIFF", 0)
  data.writeUInt32LE(data.length - 8, 4)
  data.write("WAVEfmt ", 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(RATE, 24)
  data.writeUInt32LE(RATE * 2, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write("data", 36)
  data.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => data.writeInt16LE(Math.round((v / peak) * 0.8 * 32767), 44 + i * 2))
  return data
}

mkdirSync(OUT, { recursive: true })
for (const [key, call] of Object.entries(CALLS)) writeFileSync(new URL(`${key}.wav`, OUT), wav(render(call)))
console.log(`${Object.keys(CALLS).length} recordings written`)
