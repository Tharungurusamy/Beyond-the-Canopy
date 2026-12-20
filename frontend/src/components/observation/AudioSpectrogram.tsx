import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import { Pause, Play, ScanLine } from "lucide-react"
import WaveSurfer from "wavesurfer.js"
import Spectrogram from "wavesurfer.js/dist/plugins/spectrogram.esm.js"
import Timeline from "wavesurfer.js/dist/plugins/timeline.esm.js"
import { mediaUrl } from "@/api/client"
import type { AudioEvidence, Outcome } from "@/api/types"
import { NumText } from "@/components/shared/NumText"
import { OUTCOMES } from "@/components/shared/OutcomeBadge"
import { SpectrogramSkeleton } from "@/components/shared/SpectrogramSkeleton"
import { ErrorState } from "@/components/shared/states"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatBand, formatClock } from "@/lib/format"
import { ceilingFor, SAMPLE_RATE, spectrogramOptions } from "@/lib/spectrogram"
import { tokenValue } from "@/lib/theme"
import { usePulse } from "./usePulse"

const HEIGHT = 224
const SPEEDS = [0.5, 1]

type Status = "loading" | "ready" | "error"

export function AudioSpectrogram({ audio, outcome, label, pulse }: { audio: AudioEvidence; outcome: Outcome; label: string; pulse: number }) {
  const { start_s, end_s, low_hz, high_hz } = audio.highlight
  const ceiling = ceilingFor(high_hz)
  const card = usePulse<HTMLDivElement>(pulse)
  const plot = useRef<HTMLDivElement>(null)
  const timeline = useRef<HTMLDivElement>(null)
  const player = useRef<WaveSurfer | null>(null)
  const [status, setStatus] = useState<Status>("loading")
  const [attempt, setAttempt] = useState(0)
  const [duration, setDuration] = useState(0)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    let live = true
    const spectrogram = Spectrogram.create(spectrogramOptions(HEIGHT, ceiling))
    const wavesurfer = WaveSurfer.create({
      container: plot.current!,
      url: mediaUrl(audio.url),
      sampleRate: SAMPLE_RATE,
      height: 0, // the spectrogram replaces the waveform
      cursorColor: tokenValue("glass-ink"),
      cursorWidth: 2,
      plugins: [
        spectrogram,
        Timeline.create({
          container: timeline.current!,
          height: 22,
          timeInterval: 0.25,
          primaryLabelInterval: 1,
          secondaryLabelInterval: 1,
          formatTimeCallback: (seconds) => `${seconds}s`,
          style: { color: "var(--ink-secondary)", fontFamily: "var(--font-mono)", fontSize: "11px" },
        }),
      ],
    })
    player.current = wavesurfer
    setStatus("loading")
    setTime(0)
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
  }, [audio.url, ceiling, attempt])

  const changeSpeed = (next: number) => {
    setSpeed(next)
    player.current?.setPlaybackRate(next)
  }
  // A new recording starts at the speed already chosen.
  useEffect(() => {
    if (status === "ready") player.current?.setPlaybackRate(speed)
  }, [status, speed])

  const ready = status === "ready"
  const left = (start_s / duration) * 100
  const width = ((end_s - start_s) / duration) * 100
  const top = (1 - high_hz / ceiling) * 100
  const height = ((high_hz - low_hz) / ceiling) * 100
  const token = `var(--${OUTCOMES[outcome].token})`
  const band = formatBand(low_hz, high_hz)

  return (
    <Card ref={card}>
      <CardHeader>
        <CardTitle>Recording</CardTitle>
        <CardDescription>
          <NumText>{`The box marks the sound behind this result: ${start_s} to ${end_s} s, ${band}.`}</NumText>
        </CardDescription>
      </CardHeader>

      {status === "error" ? (
        <ErrorState
          title="The recording did not load"
          description="Check that the analysis server is running, then try again."
          onRetry={() => {
            setStatus("loading") // brings the plot back before the player looks for it
            setAttempt(attempt + 1)
          }}
          className="min-h-64"
        />
      ) : (
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
          <div aria-hidden className="num flex flex-col justify-between text-right text-xs text-ink-secondary">
            {[1, 0.75, 0.5, 0.25, 0].map((step) => (
              <span key={step} className="-my-2 first:mt-0 last:mb-0">
                {(ceiling * step) / 1000}
              </span>
            ))}
          </div>
          <div className="dark relative overflow-hidden rounded-control" style={{ height: HEIGHT }}>
            <div
              ref={plot}
              role="img"
              aria-label={`Spectrogram. The marked sound runs from ${start_s} to ${end_s} seconds at ${band}.`}
              className="size-full bg-canvas"
            />
            {ready ? (
              <div
                key={pulse}
                data-testid="call-box"
                className={cn("pointer-events-none absolute inset-0 z-10", pulse > 0 && "animate-pulse-mark")}
              >
                <svg aria-hidden className="absolute inset-0 size-full">
                  <rect
                    x={`${left}%`}
                    y={`${top}%`}
                    width={`${width}%`}
                    height={`${height}%`}
                    rx={4}
                    fill={token}
                    fillOpacity={pulse > 0 ? 0.2 : 0.06}
                    stroke={token}
                    strokeWidth={pulse > 0 ? 3 : 2}
                  />
                </svg>
                <span
                  className="absolute rounded-tag border bg-glass px-1.5 text-xs font-medium whitespace-nowrap text-glass-ink"
                  style={{
                    borderColor: token,
                    ...(left > 55 ? { right: `${100 - left - width}%` } : { left: `${left}%` }),
                    // Above the box when there is room, inside it when there is not.
                    ...(top > 12 ? { bottom: `${100 - top}%`, marginBottom: 4 } : { top: `${top}%`, margin: 6 }),
                  }}
                >
                  <NumText>{label}</NumText>
                </span>
              </div>
            ) : (
              <SpectrogramSkeleton className="absolute inset-0 z-10 h-full" />
            )}
          </div>
          <span className="pt-1 text-right text-xs text-ink-secondary">kHz</span>
          <div ref={timeline} aria-hidden className="h-6 overflow-hidden" />
        </div>
      )}

      {status !== "error" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button disabled={!ready} size="sm" onClick={() => void player.current?.playPause()} className="w-24">
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {playing ? "Pause" : "Play"}
          </Button>
          <Button disabled={!ready} variant="secondary" size="sm" onClick={() => void player.current?.play(start_s, end_s)}>
            <ScanLine aria-hidden />
            Play box only
          </Button>
          <div role="group" aria-label="Playback speed" className="flex gap-1">
            {SPEEDS.map((value) => (
              <Button
                key={value}
                variant="toggle"
                size="sm"
                disabled={!ready}
                aria-pressed={speed === value}
                onClick={() => changeSpeed(value)}
                className="num px-2.5"
              >
                {value}x
              </Button>
            ))}
          </div>
          <p className="num ml-auto text-sm text-ink-secondary" data-testid="clock">
            <span className="text-ink">{formatClock(time)}</span> / {formatClock(duration)}
          </p>
        </div>
      )}
    </Card>
  )
}
