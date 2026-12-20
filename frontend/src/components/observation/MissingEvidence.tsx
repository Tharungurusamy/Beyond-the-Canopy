import { CameraOff, MicOff } from "lucide-react"
import type { EvidenceSource } from "@/lib/reasoning"

const MISSING = {
  audio: { Icon: MicOff, title: "Recording not available", text: "No sound was captured with this observation. The result uses the photo and the habitat data." },
  image: { Icon: CameraOff, title: "Photo not available", text: "No photo was captured with this observation. The result uses the recording and the habitat data." },
}

export function MissingEvidence({ source }: { source: EvidenceSource }) {
  const { Icon, title, text } = MISSING[source]
  return (
    <section className="flex items-center gap-4 rounded-card border border-dashed border-line-hover p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-control border border-line bg-surface shadow-edge">
        <Icon aria-hidden strokeWidth={1.5} className="size-5 text-ink-secondary" />
      </span>
      <div>
        <h3 className="text-base text-ink">{title}</h3>
        <p className="max-w-prose text-sm text-pretty text-ink-secondary">{text}</p>
      </div>
    </section>
  )
}
