import { useState } from "react"
import { AudioLines, Camera } from "lucide-react"
import { toast } from "sonner"
import { NumText } from "@/components/shared/NumText"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export type Sample = { title: string; site: string; audio?: string; image?: string }

/** Named for what they sound or look like, so the result is still a discovery. */
const SAMPLES: Sample[] = [
  { title: "Laughing call at dawn", site: "Site 3", audio: "nilgiri-laughingthrush.wav", image: "nilgiri-laughingthrush.jpg" },
  { title: "Whistle nobody has named", site: "Site 3", audio: "u-01.wav", image: "malabar-whistling-thrush-blurred.jpg" },
  { title: "Sound and photo disagree", site: "Site 5", audio: "malabar-whistling-thrush.wav", image: "nilgiri-laughingthrush-blurred.jpg" },
  { title: "Rain on leaves", site: "Site 1", audio: "rain.wav" },
]

/** Samples ship with this app, so they do not come from the analysis server. */
async function load(name?: string) {
  if (!name) return undefined
  const response = await fetch(`/media/${name}`)
  if (!response.ok) throw new Error(`${name} returned ${response.status}`)
  return new File([await response.blob()], name)
}

export function Samples({ disabled, onPick }: { disabled: boolean; onPick: (files: { audio?: File; image?: File }, site: string) => void }) {
  const [loading, setLoading] = useState<string | null>(null)
  const pick = async (sample: Sample) => {
    setLoading(sample.title)
    try {
      const [audio, image] = await Promise.all([load(sample.audio), load(sample.image)])
      onPick({ audio, image }, sample.site)
    } catch {
      toast("The sample did not load", { description: "Check your connection, then try again." })
    } finally {
      setLoading(null)
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>No files at hand?</CardTitle>
        <CardDescription>Start with a sample from the field.</CardDescription>
      </CardHeader>
      <ul className="grid gap-2 sm:grid-cols-2">
        {SAMPLES.map((sample) => (
          <li key={sample.title}>
            <button
              type="button"
              disabled={disabled || loading !== null}
              aria-busy={loading === sample.title}
              onClick={() => void pick(sample)}
              className="focus-ring flex w-full items-center gap-3 rounded-control border border-line bg-raised px-3 py-2.5 text-left shadow-edge transition duration-150 ease-out hover:border-line-hover hover:bg-overlay active:scale-[0.99] active:bg-surface disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">{sample.title}</span>
                <span className="block text-xs text-ink-secondary">
                  <NumText>{sample.site}</NumText>
                </span>
              </span>
              <span className="flex gap-1.5 text-ink-secondary [&_svg]:size-4">
                <AudioLines role="img" aria-label="Has a recording" />
                {sample.image && <Camera role="img" aria-label="Has a photo" />}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
