import { AudioLines, Camera } from "lucide-react"
import type { Observation } from "@/api/types"
import { NumText } from "@/components/shared/NumText"
import { PriorityPill } from "@/components/shared/PriorityPill"
import { Button } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"
import { evidencePhrases, type EvidencePhrase } from "@/lib/reasoning"

const ICONS = { audio: AudioLines, image: Camera }

export function FieldScientistCard({ observation, active, onEvidence }: { observation: Observation; active?: string; onEvidence: (phrase: EvidencePhrase) => void }) {
  const { explanation, next_step, priority } = observation.field_scientist
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Field Scientist</CardTitle>
        <PriorityPill priority={priority} />
      </div>
      <p className="max-w-prose text-md text-pretty text-ink">
        <NumText>{explanation}</NumText>
      </p>
      <div role="group" aria-label="Key evidence" className="mt-4 flex flex-wrap gap-2">
        {evidencePhrases(observation).map((phrase) => {
          const Icon = ICONS[phrase.source]
          return (
            <Button
              key={phrase.text}
              variant="toggle"
              size="sm"
              aria-pressed={active === phrase.text}
              title={phrase.source === "audio" ? "Show on the spectrogram" : "Show on the heatmap"}
              onClick={() => onEvidence(phrase)}
              className="h-auto min-h-8 max-w-full rounded-full py-1 text-left whitespace-normal"
            >
              <Icon aria-hidden />
              <span>
                <NumText>{phrase.text}</NumText>
              </span>
            </Button>
          )
        })}
      </div>
      <h4 className="section-label mt-5">Next step</h4>
      <p className="mt-1 text-base text-ink">
        <NumText>{next_step}</NumText>
      </p>
      <p className="mt-5 border-t border-line pt-3 text-xs text-ink-secondary">AI-generated, verify before citing</p>
    </Card>
  )
}
