import { useEffect, useEffectEvent, useRef, useState } from "react"
import { ScanSearch } from "lucide-react"
import { toast } from "sonner"
import { ApiError } from "@/api/client"
import { useAnalyze } from "@/api/hooks"
import { EvidenceSlot } from "@/components/analyze/EvidenceSlot"
import { Outcomes, Result, Running } from "@/components/analyze/ResultPanel"
import { Samples } from "@/components/analyze/Samples"
import { SitePicker } from "@/components/analyze/SitePicker"
import { ErrorState } from "@/components/shared/states"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useFilters } from "@/lib/filters"
import { analysisFailure, problemWith, sortFiles, type EvidenceKind } from "@/lib/upload"

type Files = Partial<Record<EvidenceKind, File>>
const KINDS: EvidenceKind[] = ["audio", "image"]

/** Lets files be dropped anywhere on the page. A near miss would otherwise open the file and leave the app. */
function usePageDrop(onDrop: (files: File[]) => void) {
  const [dragging, setDragging] = useState(false)
  const drop = useEffectEvent(onDrop)
  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files")
    const onOver = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      setDragging(true)
    }
    const onLeave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false) // left the window
    }
    const onDropped = (event: DragEvent) => {
      if (!hasFiles(event)) return
      event.preventDefault()
      setDragging(false)
      drop([...event.dataTransfer!.files])
    }
    window.addEventListener("dragover", onOver)
    window.addEventListener("dragleave", onLeave)
    window.addEventListener("drop", onDropped)
    return () => {
      window.removeEventListener("dragover", onOver)
      window.removeEventListener("dragleave", onLeave)
      window.removeEventListener("drop", onDropped)
    }
  }, [])
  return dragging
}

export function Analyze() {
  const analysis = useAnalyze()
  const { filters } = useFilters()
  const [files, setFiles] = useState<Files>({})
  const [problems, setProblems] = useState<Partial<Record<EvidenceKind, string>>>({})
  const [site, setSite] = useState(filters.site)
  const controller = useRef<AbortController | null>(null)
  const results = useRef<HTMLElement>(null)
  const { status, isPending: pending } = analysis
  const hasFile = Boolean(files.audio || files.image)

  // The button that was pressed goes away, so focus moves to what replaced it.
  useEffect(() => {
    const element = results.current
    if (status === "idle" || !element) return
    element.focus({ preventScroll: true })
    const { top } = element.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight / 2) element.scrollIntoView({ block: "start" })
  }, [status])

  /** Checks and keeps files. A file that fails its check leaves the one already there alone. */
  const add = (incoming: Files) => {
    analysis.reset() // an earlier result belongs to other files
    for (const kind of KINDS) {
      const file = incoming[kind]
      if (!file) continue
      const problem = problemWith(kind, file) ?? undefined
      setProblems((current) => ({ ...current, [kind]: problem }))
      if (!problem) setFiles((current) => ({ ...current, [kind]: file }))
    }
  }
  const remove = (kind: EvidenceKind) => {
    analysis.reset()
    setFiles((current) => ({ ...current, [kind]: undefined }))
    setProblems((current) => ({ ...current, [kind]: undefined }))
  }
  const reset = () => {
    analysis.reset()
    setFiles({})
    setProblems({})
    window.scrollTo({ top: 0 })
  }

  const dragging = usePageDrop((dropped) => {
    if (pending) return
    const { audio, image, unsupported } = sortFiles(dropped)
    if (audio || image) add({ audio, image })
    if (unsupported.length) {
      toast("Some files were not added", { description: `${unsupported.join(", ")}: only recordings and photos can be analyzed.` })
    }
  })

  const input = { ...files, site: site ?? undefined }
  const run = () => {
    controller.current = new AbortController()
    analysis.mutate({ ...input, signal: controller.current.signal })
  }
  const cancel = () => {
    controller.current?.abort()
    analysis.reset()
  }

  const { error } = analysis
  return (
    <div className="grid grid-cols-1 items-start gap-4 max-sm:[&_[data-slot=card]]:p-4 md:gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-rows-[auto_1fr]">
      <Card asChild>
        <form
          aria-labelledby="new-analysis"
          onSubmit={(event) => {
            event.preventDefault()
            if (hasFile && !pending) run()
          }}
        >
          <h2 id="new-analysis" className="sr-only">
            New analysis
          </h2>
          <CardHeader>
            <CardTitle>Evidence</CardTitle>
            <CardDescription>Add a recording, a photo, or both from the same moment. Drop them anywhere on this page.</CardDescription>
          </CardHeader>
          <fieldset disabled={pending} className={`min-w-0 transition-opacity duration-150 ease-out ${pending ? "opacity-60" : ""}`}>
            <legend className="sr-only">Files and site</legend>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {KINDS.map((kind) => (
                <EvidenceSlot
                  key={kind}
                  kind={kind}
                  file={files[kind]}
                  problem={problems[kind]}
                  dragging={dragging && !pending}
                  disabled={pending}
                  onFile={(file) => (file ? add({ [kind]: file }) : remove(kind))}
                />
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-5">
              <SitePicker
                value={site}
                onChange={(next) => {
                  analysis.reset()
                  setSite(next)
                }}
              />
              <p className="min-w-0 flex-1 basis-48 text-xs text-pretty text-ink-secondary">
                {hasFile ? "The site is used to check range, altitude and habitat." : "Add a recording or a photo to start."}
              </p>
              <Button type="submit" size="lg" variant={status === "success" ? "secondary" : "primary"} disabled={!hasFile || pending} className="max-sm:w-full">
                <ScanSearch aria-hidden />
                {pending ? "Analyzing" : status === "success" ? "Analyze again" : "Analyze"}
              </Button>
            </div>
          </fieldset>
        </form>
      </Card>

      {/* Beside the form on wide screens. Below xl, the samples come first until there is something to show. */}
      <section
        ref={results}
        tabIndex={-1}
        aria-label="Result"
        className={`min-w-0 scroll-mt-36 outline-none xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:scroll-mt-20 ${status === "idle" ? "max-xl:order-last" : ""}`}
      >
        {status === "pending" ? (
          <Running input={input} onCancel={cancel} />
        ) : status === "success" ? (
          <Result observation={analysis.data} onReset={reset} />
        ) : status === "error" ? (
          <ErrorState {...analysisFailure(error instanceof ApiError ? error.status : undefined)} onRetry={run} className="min-h-80" />
        ) : (
          <Outcomes />
        )}
      </section>

      <Samples
        disabled={pending}
        onPick={(sample, sampleSite) => {
          analysis.reset()
          setProblems({})
          setFiles(sample)
          setSite(sampleSite)
        }}
      />
    </div>
  )
}
