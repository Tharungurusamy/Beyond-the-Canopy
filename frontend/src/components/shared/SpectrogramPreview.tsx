import { useEffect, useRef, useState } from "react"
import { Pause, Play, VolumeX } from "lucide-react"
import WaveSurfer from "wavesurfer.js"
import Spectrogram from "wavesurfer.js/dist/plugins/spectrogram.esm.js"
import type { AudioEvidence } from "@/api/types"
import { SpectrogramSkeleton } from "@/components/shared/SpectrogramSkeleton"
import { Button } from "@/components/ui/button"
import { formatClock } from "@/lib/format"
import { ceilingFor, SAMPLE_RATE, spectrogramOptions } from "@/lib/spectrogram"
import { tokenValue } from "@/lib/theme"

const HEIGHT = 176
/** Covers nearly every bird and mammal when the call's own range is not known yet. */
const DEFAULT_CEILING = 12000

/** A small spectrogram: still by default, or with a play button. The full player is AudioSpectrogram. */
export function SpectrogramPreview({
  url,
  label,
  highlight,
  playable = false,
  errorText = "The recording did not load",
}: {
  url: string
  label: string
  /** Marks an unknown call. */
  highlight?: AudioEvidence["highlight"]
  playable?: boolean
  errorText?: string
}) {
  const ceiling = highlight ? ceilingFor(highlight.high_hz) : DEFAULT_CEILING
  const plot = useRef<HTMLDivElement>(null)
  const player = useRef<WaveSurfer | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    let live = true
    setStatus("loading")
    setTime(0)
    const spectrogram = Spectrogram.create(spectrogramOptions(HEIGHT, ceiling))
    const wavesurfer = WaveSurfer.create({
      container: plot.current!,
      url,
      sampleRate: SAMPLE_RATE,
      height: 0,
      interact: playable,
      cursorColor: tokenValue("glass-ink"),
      cursorWidth: playable ? 2 : 0,
      plugins: [spectrogram],
    })
    player.current = wavesurfer
    const fail = () => live && setStatus("error")
    wavesurfer.on("ready", (seconds) => live && setDuration(seconds))
    wavesurfer.on("timeupdate", (seconds) => live && setTime(seconds))
    wavesurfer.on("play", () => live && setPlaying(true))
    wavesurfer.on("pause", () => live && setPlaying(false))
    wavesurfer.on("finish", () => live && setPlaying(false))
    wavesurfer.on("error", fail)
    spectrogram.on("ready", () => live && setStatus("ready"))
    spectrogram.on("error", fail)
    return () => {
      live = false
      player.current = null
      setPlaying(false)
      wavesurfer.destroy()
    }
  }, [url, ceiling, playable])

  return (
    <div>
      <div className="dark relative overflow-hidden rounded-control" style={{ height: HEIGHT }}>
        <div ref={plot} role="img" aria-label={label} className={`size-full bg-canvas ${playable ? "" : "pointer-events-none"}`} />
        {status === "ready" && highlight && (
          <svg aria-hidden data-testid="thumb-box" className="pointer-events-none absolute inset-0 z-10 size-full">
            <rect
              x={`${(highlight.start_s / duration) * 100}%`}
              y={`${(1 - highlight.high_hz / ceiling) * 100}%`}
              width={`${((highlight.end_s - highlight.start_s) / duration) * 100}%`}
              height={`${((highlight.high_hz - highlight.low_hz) / ceiling) * 100}%`}
              rx={4}
              className="fill-unknown/6 stroke-unknown stroke-2"
            />
          </svg>
        )}
        {status === "loading" && <SpectrogramSkeleton className="absolute inset-0 z-10 h-full" />}
        {status === "error" && (
          <p className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-control border border-line bg-surface px-6 text-center text-sm text-pretty text-ink-secondary">
            <VolumeX aria-hidden className="size-5" />
            {errorText}
          </p>
        )}
      </div>
      {playable && status !== "error" && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <Button variant="secondary" size="sm" disabled={status !== "ready"} onClick={() => void player.current?.playPause()} className="w-24">
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {playing ? "Pause" : "Play"}
          </Button>
          <span data-testid="preview-clock" className="num text-sm text-ink-secondary">
            <span className="text-ink">{formatClock(time)}</span> / {formatClock(duration)}
          </span>
        </div>
      )}
    </div>
  )
}
