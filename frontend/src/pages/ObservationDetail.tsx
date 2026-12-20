import { useLayoutEffect, useRef, useState } from "react"
import { SearchX } from "lucide-react"
import { useParams } from "react-router"
import { ApiError } from "@/api/client"
import { useObservation, useObservations } from "@/api/hooks"
import type { Observation } from "@/api/types"
import { ActionBar } from "@/components/observation/ActionBar"
import { AudioSpectrogram } from "@/components/observation/AudioSpectrogram"
import { CameraTrapViewer } from "@/components/observation/CameraTrapViewer"
import { CandidatesChart } from "@/components/observation/CandidatesChart"
import { FieldScientistCard } from "@/components/observation/FieldScientistCard"
import { FusionPanel } from "@/components/observation/FusionPanel"
import { MissingEvidence } from "@/components/observation/MissingEvidence"
import { NoveltyGauge } from "@/components/observation/NoveltyGauge"
import { ObservationHeader } from "@/components/observation/ObservationHeader"
import { PlausibilityCheck } from "@/components/observation/PlausibilityCheck"
import { SimilarSheet } from "@/components/observation/SimilarSheet"
import { PageLink } from "@/components/shared/PageLink"
import { SpectrogramSkeleton } from "@/components/shared/SpectrogramSkeleton"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Skeleton } from "@/components/ui/skeleton"
import { applyFilters, useFilters } from "@/lib/filters"
import type { EvidencePhrase } from "@/lib/reasoning"
import { useReviewStatus } from "@/lib/reviews"

const columns = "grid grid-cols-1 items-start gap-4 max-sm:[&_[data-slot=card]]:p-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
const column = "grid min-w-0 grid-cols-1 gap-4"

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading observation" className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-80 max-w-full" />
        <Skeleton className="h-6 w-full max-w-120" />
      </div>
      <div className={columns}>
        <div className={column}>
          <SpectrogramSkeleton className="h-72 rounded-card" />
          <Skeleton className="aspect-3/2 rounded-card" />
        </div>
        <div className={column}>
          <Skeleton className="h-64 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
          <Skeleton className="h-56 rounded-card" />
        </div>
      </div>
    </div>
  )
}

/** Keeps the shorter evidence column beside the reasoning while the page scrolls. A column taller than
    the window sticks by its bottom edge, so all of it can still be reached. */
function useStickyColumn() {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize[0].blockSize))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return { ref, style: { top: `min(5rem, calc(100dvh - ${height}px - 6.5rem))` } }
}

/** The name on the box around the call. */
function callLabel({ fused, cluster_id, audio }: Observation) {
  if (fused.outcome === "unknown_biological") return cluster_id ?? "Unknown"
  return fused.outcome === "noise" ? "Noise" : audio!.species
}

function Detail({ observation, all }: { observation: Observation; all: Observation[] }) {
  const { audio, image, fused } = observation
  const status = useReviewStatus()(observation)
  const { filters } = useFilters()
  const sticky = useStickyColumn()
  const [evidence, setEvidence] = useState<EvidencePhrase & { clicks: number }>()
  const [similarOpen, setSimilarOpen] = useState(false)

  // Step through the filtered list, unless this observation is outside it.
  const filtered = applyFilters(all, filters)
  const list = filtered.some(({ id }) => id === observation.id) ? filtered : all
  const pulse = (source: EvidencePhrase["source"]) => (evidence?.source === source ? evidence.clicks : 0)

  const recording = audio ? (
    <AudioSpectrogram audio={audio} outcome={fused.outcome} label={callLabel(observation)} pulse={pulse("audio")} />
  ) : (
    <MissingEvidence source="audio" />
  )
  const photo = image ? (
    <CameraTrapViewer
      image={image}
      alt={image.quality === "empty" ? "Camera-trap photo with no animal in it" : `Camera-trap photo labelled ${image.species}`}
      pulse={pulse("image")}
    />
  ) : (
    <MissingEvidence source="image" />
  )

  return (
    <div className="flex flex-1 flex-col gap-6">
      <ObservationHeader observation={observation} status={status} list={list} />
      <div className={columns} data-columns>
        <div {...sticky} className={`${column} stagger-in xl:sticky`}>
          {[recording, photo].map((card, i) => (
            <div key={i}>
              {card}
            </div>
          ))}
        </div>
        <div className={`${column} stagger-in`}>
          {[
            <NoveltyGauge distance={observation.novelty_distance} threshold={observation.novelty_threshold} />,
            <CandidatesChart candidates={observation.candidates} />,
            <FusionPanel observation={observation} />,
            <PlausibilityCheck observation={observation} />,
            <FieldScientistCard
              observation={observation}
              active={evidence?.text}
              onEvidence={(phrase) => setEvidence({ ...phrase, clicks: (evidence?.clicks ?? 0) + 1 })}
            />,
          ].map((card, i) => (
            <div key={i}>
              {card}
            </div>
          ))}
        </div>
      </div>
      <ActionBar observation={observation} status={status} onFindSimilar={() => setSimilarOpen(true)} />
      <SimilarSheet observation={observation} all={all} open={similarOpen} onOpenChange={setSimilarOpen} />
    </div>
  )
}

export function ObservationDetail() {
  const query = useObservation(useParams().id!)
  const { data: all = [] } = useObservations()
  if (query.isPending) return <DetailSkeleton />
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return (
        <EmptyState
          icon={SearchX}
          title="Observation not found"
          description="No observation has this ID. Check the link, or find it with Search."
          action={<PageLink to="/observations">Back to observations</PageLink>}
          className="min-h-96 flex-1"
        />
      )
    }
    return (
      <ErrorState
        title="This observation did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className="min-h-96 flex-1"
      />
    )
  }
  return <Detail observation={query.data} all={all} />
}
