import type { ReactNode } from "react"
import { ArrowRight, ImageOff } from "lucide-react"
import { mediaUrl } from "@/api/client"
import { useClusters } from "@/api/hooks"
import type { Observation } from "@/api/types"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PageLink } from "@/components/shared/PageLink"
import { SpectrogramPreview } from "@/components/shared/SpectrogramPreview"
import { firstSentence } from "@/lib/briefing"
import { formatAgo, formatBand } from "@/lib/format"
import { headline } from "@/lib/reasoning"
import { Panel } from "./Panel"

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-ink-secondary">{label}</dt>
      <dd className="text-md text-ink">{children}</dd>
    </div>
  )
}

/** `history` supplies every sighting of the same sonotype, whatever the date filter says. */
export function TopDiscovery({ observation, history, pending, now }: { observation?: Observation; history: Observation[]; pending: boolean; now: number }) {
  const cluster = useClusters().data?.find(({ id }) => id === observation?.cluster_id)
  return (
    <Panel
      title="Top discovery"
      description="The unknown call most worth a field visit."
      action={observation && <OutcomeBadge outcome="unknown_biological" className="max-sm:hidden" />}
      pending={pending}
      empty={!observation && "No unknown calls match these filters. New ones will be ranked here."}
      bodyClass="min-h-44"
    >
      {observation && <Discovery observation={observation} history={history} label={cluster?.label} now={now} />}
    </Panel>
  )
}

function Discovery({ observation, history, label, now }: { observation: Observation; history: Observation[]; label?: string; now: number }) {
  const { id, audio, image, cluster_id, novelty_distance, novelty_threshold, field_scientist } = observation
  const sightings = cluster_id ? history.filter((other) => other.cluster_id === cluster_id) : [observation]
  const sites = [...new Set(sightings.map(({ site }) => site.name))].sort()
  const latest = sightings.reduce((last, { timestamp }) => (timestamp > last ? timestamp : last), "")
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
      {audio ? (
        <SpectrogramPreview
          url={mediaUrl(audio.url)}
          highlight={audio.highlight}
          label={`Spectrogram of the call, marked from ${audio.highlight.start_s} to ${audio.highlight.end_s} seconds at ${formatBand(audio.highlight.low_hz, audio.highlight.high_hz)}`}
        />
      ) : image ? (
        <img src={mediaUrl(image.url)} alt="Camera-trap photo of the unknown animal" className="h-44 w-full rounded-control object-cover" />
      ) : (
        <div className="grid h-44 place-items-center rounded-control border border-dashed border-line-hover text-ink-secondary">
          <ImageOff aria-label="No recording or photo" />
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <h4 className="text-2xl text-unknown text-glow-unknown">
          <NumText>{headline(observation)}</NumText>
        </h4>
        {label && <p className="text-sm text-ink-secondary">{label}</p>}
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
          <Fact label="Novelty score">
            <span className="num">{novelty_distance.toFixed(2)}</span>{" "}
            <span className="text-xs text-ink-secondary">
              threshold <span className="num">{novelty_threshold.toFixed(2)}</span>
            </span>
          </Fact>
          <Fact label="Sightings">
            <span className="num">{sightings.length}</span>
          </Fact>
          <Fact label={sites.length === 1 ? "Site" : "Sites"}>
            <NumText>{sites.join(", ")}</NumText>
          </Fact>
          <Fact label="Last heard">
            <span className="num">{formatAgo(latest, now)}</span>
          </Fact>
        </dl>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 lg:mt-auto">
          <p className="max-w-prose min-w-0 flex-1 basis-64 text-base text-pretty text-ink">
            <NumText>{firstSentence(field_scientist.explanation)}</NumText>
          </p>
          <PageLink to={`/observations/${id}`} variant="primary">
            Investigate
            <ArrowRight aria-hidden />
          </PageLink>
        </div>
      </div>
    </div>
  )
}
