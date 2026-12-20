import { useEffect, useRef } from "react"
import { tokenValue } from "@/lib/theme"

const DURATION_S = 5
const NYQUIST_KHZ = 16 // half of the 32000 Hz sample rate
const COLS = 900
const ROWS = 256
const HIGHLIGHT = { start: 1.2, end: 2.4, low: 2, high: 6 }

const gauss = (x: number, width: number) => Math.exp(-(x * x) / (2 * width * width))
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** Seven falling notes, spaced like a laughingthrush phrase. */
function phrase(t: number, f: number, start: number, gain: number) {
  let sum = 0
  for (let note = 0; note < 7; note++) {
    const local = (t - start - note * 0.17) / 0.12
    if (local < 0 || local > 1) continue
    const pitch = 5.4 - note * 0.22 - local * 2.2 + Math.sin(local * Math.PI) * 0.5
    const envelope = Math.sin(local * Math.PI) ** 0.6
    sum += envelope * (gauss(f - pitch, 0.22) + 0.4 * gauss(f - pitch * 2, 0.3))
  }
  return sum * gain
}

function intensity(t: number, f: number, grain: number) {
  const floor = 0.1 + 0.16 * Math.exp(-f / 2.5)
  const insects = 0.2 * gauss(f - 9.2, 0.35) * (0.6 + 0.4 * Math.sin(t * 46))
  const rain = 0.08 * Math.exp(-f / 6)
  return (floor + insects + rain) * (0.55 + grain * 0.9) + phrase(t, f, 1.2, 0.95) + phrase(t, f, 3.5, 0.4)
}

function paint(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")
  if (!context) return
  const stops = Array.from({ length: 9 }, (_, i) => {
    const hex = parseInt(tokenValue(`magma-${i}`).slice(1), 16)
    return [hex >> 16, (hex >> 8) & 255, hex & 255]
  })
  const image = context.createImageData(COLS, ROWS)
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const value = intensity((x / COLS) * DURATION_S, (1 - y / ROWS) * NYQUIST_KHZ, hash(x, y))
      const position = Math.min(value, 0.999) * 8
      const i = Math.floor(position)
      const offset = (y * COLS + x) * 4
      for (let c = 0; c < 3; c++) {
        image.data[offset + c] = stops[i][c] + (stops[i + 1][c] - stops[i][c]) * (position - i)
      }
      image.data[offset + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
}

export function SpectrogramPlate() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) paint(ref.current)
  }, [])

  return (
    <figure>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
        <div aria-hidden className="num flex flex-col justify-between text-right text-xs text-ink-secondary">
          {[16, 12, 8, 4, 0].map((khz) => (
            <span key={khz} className="-my-2">
              {khz}
            </span>
          ))}
        </div>
        <div className="relative h-52 overflow-hidden rounded-card border border-line-hover md:h-72">
          <canvas
            ref={ref}
            width={COLS}
            height={ROWS}
            role="img"
            aria-label="Simulated spectrogram with a bright seven-note call between 1.2 and 2.4 seconds, 2 to 6 kilohertz, and a fainter reply later."
            className="size-full"
          />
          <div
            aria-hidden
            className="absolute rounded-tag border border-glass-ink"
            style={{
              left: `${(HIGHLIGHT.start / DURATION_S) * 100}%`,
              width: `${((HIGHLIGHT.end - HIGHLIGHT.start) / DURATION_S) * 100}%`,
              top: `${(1 - HIGHLIGHT.high / NYQUIST_KHZ) * 100}%`,
              height: `${((HIGHLIGHT.high - HIGHLIGHT.low) / NYQUIST_KHZ) * 100}%`,
            }}
          >
            <span className="num absolute bottom-full left-0 mb-1.5 rounded-tag bg-glass px-1.5 text-xs whitespace-nowrap text-glass-ink">
              2 to 6 kHz
            </span>
          </div>
        </div>
        <div aria-hidden className="num col-start-2 flex justify-between text-xs text-ink-secondary">
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-ink-secondary">
        Simulated call, drawn from the magma tokens. Frequency in kHz, time in seconds.
      </figcaption>
    </figure>
  )
}
