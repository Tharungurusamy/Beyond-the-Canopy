import { tokenValue } from "./theme"

export const SAMPLE_RATE = 32000

/** The plugin wants 256 RGBA steps, so the nine magma tokens are blended. */
function magma() {
  const stops = Array.from({ length: 9 }, (_, i) =>
    tokenValue(`magma-${i}`).slice(1).match(/../g)!.map((hex) => parseInt(hex, 16) / 255)
  )
  return Array.from({ length: 256 }, (_, i) => {
    const at = (i / 255) * 8
    const low = Math.min(Math.floor(at), 7)
    return [...stops[low].map((value, c) => value + (stops[low + 1][c] - value) * (at - low)), 1]
  })
}

/** The smallest round ceiling that leaves room above the call, so low calls are not squashed flat. */
export const ceilingFor = (high: number) => [1000, 2000, 4000, 8000, 12000].find((max) => max >= high * 1.15) ?? SAMPLE_RATE / 2

/** Shared by the full player and the small preview. */
export const spectrogramOptions = (height: number, ceiling: number) => ({
  height,
  colorMap: magma(),
  scale: "linear" as const,
  frequencyMax: ceiling,
  fftSamples: ceiling <= 2000 ? 2048 : 1024,
  autoGain: true,
  rangeDB: 62,
})
