import { useEffect, useState } from "react"
import { cn } from "cn"
import { ChevronsLeftRight, CircleOff, Columns2, Droplets, Focus, ScanEye, type LucideIcon } from "lucide-react"
import { mediaUrl } from "@/api/client"
import type { ImageEvidence } from "@/api/types"
import { ErrorState } from "@/components/shared/states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { shimmer } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { usePulse } from "./usePulse"

const QUALITY: Record<ImageEvidence["quality"], { label: string; Icon: LucideIcon }> = {
  sharp: { label: "Sharp", Icon: Focus },
  blurred: { label: "Blurred", Icon: Droplets },
  empty: { label: "Empty", Icon: CircleOff },
}

const tag = "pointer-events-none absolute top-3 rounded-tag border border-glass-line bg-glass px-2 text-xs font-medium text-glass-ink"
const MAGMA = `linear-gradient(to right, ${Array.from({ length: 9 }, (_, i) => `var(--magma-${i})`).join(", ")})`

export function CameraTrapViewer({ image, alt, pulse }: { image: ImageEvidence; alt: string; pulse: number }) {
  const card = usePulse<HTMLDivElement>(pulse)
  const [photo, setPhoto] = useState<"loading" | "ready" | "error">("loading")
  const [heatmapFailed, setHeatmapFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [heatmap, setHeatmap] = useState(false)
  const [compare, setCompare] = useState(false)
  const [opacity, setOpacity] = useState(60)
  const [split, setSplit] = useState(50)

  // An evidence chip shows the whole heatmap, strong enough to see.
  useEffect(() => {
    if (pulse === 0) return
    setHeatmap(true)
    setCompare(false)
    setOpacity((current) => Math.max(current, 60))
  }, [pulse])

  const { label, Icon } = QUALITY[image.quality]
  const showHeatmap = (heatmap || compare) && !heatmapFailed

  return (
    <Card ref={card}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <CardTitle>Camera trap</CardTitle>
          <CardDescription className="mt-1">The heatmap shows where the model looked.</CardDescription>
        </div>
        <Badge>
          <Icon aria-hidden />
          {label}
        </Badge>
      </div>

      {photo === "error" ? (
        <ErrorState
          title="The photo did not load"
          description="Check that the analysis server is running, then try again."
          onRetry={() => {
            setPhoto("loading")
            setAttempt(attempt + 1)
          }}
          className="aspect-3/2 w-full"
        />
      ) : (
        <>
          <div
            className={cn(
              "dark relative aspect-3/2 overflow-hidden rounded-control border border-line bg-canvas",
              pulse > 0 && showHeatmap && "outline-2 outline-offset-2 outline-ink"
            )}
          >
            {photo === "loading" && <div role="status" aria-label="Loading photo" className={cn("absolute inset-0 bg-overlay", shimmer)} />}
            <img
              key={attempt}
              src={mediaUrl(image.url)}
              alt={alt}
              onLoad={() => setPhoto("ready")}
              onError={() => setPhoto("error")}
              className={cn("absolute inset-0 size-full object-cover transition-opacity duration-200 ease-out", photo === "loading" && "opacity-0")}
            />
            <div
              key={`heat-${pulse}`}
              data-testid="heatmap"
              aria-hidden
              className={cn("absolute inset-0", pulse > 0 && showHeatmap && "animate-pulse-mark")}
              style={compare ? { clipPath: `inset(0 0 0 ${split}%)` } : undefined}
            >
              <img
                src={mediaUrl(image.heatmap_url)}
                alt=""
                onError={() => setHeatmapFailed(true)}
                className="size-full object-cover transition-opacity duration-200 ease-out"
                style={{ opacity: showHeatmap && photo === "ready" ? opacity / 100 : 0 }}
              />
            </div>
            {compare && photo === "ready" && (
              <>
                <span className={cn(tag, "left-3")}>Photo</span>
                <span className={cn(tag, "right-3")}>Heatmap</span>
                {/* A native range covers the photo. Its one-pixel thumb keeps the line exactly under the pointer. */}
                <input
                  type="range"
                  aria-label="Compare photo and heatmap"
                  value={split}
                  onChange={(event) => setSplit(Number(event.target.value))}
                  className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y appearance-none opacity-0 [&::-moz-range-thumb]:w-px [&::-webkit-slider-thumb]:w-px [&::-webkit-slider-thumb]:appearance-none"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -ml-px w-0.5 bg-ink peer-focus-visible:[&>span]:outline-2"
                  style={{ left: `${split}%` }}
                >
                  <span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full border border-glass-line bg-glass text-glass-ink outline-offset-2 outline-moss [&_svg]:size-4">
                    <ChevronsLeftRight />
                  </span>
                </span>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex gap-2">
              <Button
                variant="toggle"
                size="sm"
                disabled={heatmapFailed}
                aria-pressed={showHeatmap}
                onClick={() => {
                  setHeatmap(!showHeatmap)
                  setCompare(false)
                }}
              >
                <ScanEye aria-hidden />
                Heatmap
              </Button>
              <Button variant="toggle" size="sm" disabled={heatmapFailed} aria-pressed={compare} onClick={() => setCompare(!compare)}>
                <Columns2 aria-hidden />
                Compare
              </Button>
            </div>
            <div className="flex min-w-48 flex-1 items-center gap-3 text-xs text-ink-secondary">
              <span>Opacity</span>
              <Slider
                aria-label="Heatmap opacity"
                min={10}
                max={100}
                step={5}
                value={[opacity]}
                disabled={!showHeatmap}
                onValueChange={([value]) => setOpacity(value)}
              />
              <span className="num w-9 text-right">{opacity}%</span>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-ink-secondary">
            {heatmapFailed ? (
              "The heatmap did not load, so only the photo is shown."
            ) : (
              <>
                Less attention
                <span aria-hidden className="h-1.5 w-24 rounded-full" style={{ background: MAGMA }} />
                More attention
              </>
            )}
          </div>
        </>
      )}
    </Card>
  )
}
