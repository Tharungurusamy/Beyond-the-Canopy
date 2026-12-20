import { useEffect, useId, useRef, useState } from "react"
import { cn } from "cn"
import { AudioLines, Camera, ImageOff, TriangleAlert, X } from "lucide-react"
import { NumText } from "@/components/shared/NumText"
import { SpectrogramPreview } from "@/components/shared/SpectrogramPreview"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { accept, formatBytes, UPLOADS, type EvidenceKind } from "@/lib/upload"

const COPY = {
  audio: { title: "Recording", add: "Add a recording", Icon: AudioLines },
  image: { title: "Camera-trap photo", add: "Add a photo", Icon: Camera },
}

/** A temporary address for a chosen file, released when the file changes. */
function useObjectUrl(file: File) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    const created = URL.createObjectURL(file)
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [file])
  return url
}

function Preview({ kind, file }: { kind: EvidenceKind; file: File }) {
  const url = useObjectUrl(file)
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [file])
  if (!url) return <Skeleton className="h-44 rounded-control" />
  if (kind === "audio") {
    return <SpectrogramPreview url={url} label={`Spectrogram of ${file.name}`} playable errorText="This browser cannot preview the file. It can still be analyzed." />
  }
  if (broken) {
    return (
      <p className="flex h-44 flex-col items-center justify-center gap-2 rounded-control border border-line px-6 text-center text-sm text-pretty text-ink-secondary">
        <ImageOff aria-hidden className="size-5" />
        This browser cannot preview the file. It can still be analyzed.
      </p>
    )
  }
  return <img src={url} alt={`Preview of ${file.name}`} onError={() => setBroken(true)} className="h-44 w-full rounded-control bg-canvas object-contain" />
}

export function EvidenceSlot({
  kind,
  file,
  problem,
  dragging,
  disabled,
  onFile,
}: {
  kind: EvidenceKind
  file?: File
  problem?: string
  dragging: boolean
  disabled: boolean
  onFile: (file: File | undefined) => void
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const { title, add, Icon } = COPY[kind]
  return (
    <div className="flex min-w-0 flex-col">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-sm text-ink">{title}</h4>
          {file && (
            <p title={file.name} className="flex gap-2 text-xs text-ink-secondary">
              <span className="num truncate">{file.name}</span>
              <span className="num shrink-0">{formatBytes(file.size)}</span>
            </p>
          )}
        </div>
        {file && (
          <span className="flex shrink-0 items-center gap-1">
            <label
              htmlFor={id}
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "cursor-pointer", disabled && "pointer-events-none text-ink-muted")}
            >
              Replace
            </label>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${title.toLowerCase()}`}
              onClick={() => {
                onFile(undefined)
                input.current?.focus() // this button is about to disappear
              }}
            >
              <X />
            </Button>
          </span>
        )}
      </div>
      <div
        className={cn(
          "flex flex-1 flex-col rounded-card outline-offset-2 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-moss",
          file && dragging && "outline-2 outline-dashed outline-moss"
        )}
      >
        {/* Always present, so focus and the Replace label have somewhere to point. */}
        <input
          ref={input}
          id={id}
          type="file"
          accept={accept(kind)}
          aria-label={file ? `Replace ${title.toLowerCase()}` : add}
          aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={(event) => {
            const chosen = event.target.files?.[0]
            if (chosen) onFile(chosen)
            event.target.value = "" // so the same file can be chosen again
          }}
          className="sr-only"
        />
        {file ? (
          <Preview kind={kind} file={file} />
        ) : (
          <label
            htmlFor={id}
            className={cn(
              "flex min-h-44 flex-1 cursor-pointer flex-col items-center justify-center rounded-card border border-dashed px-5 py-6 text-center transition-colors duration-150 ease-out hover:border-ink-secondary hover:bg-raised active:bg-overlay",
              dragging ? "border-moss bg-raised" : "border-line-hover",
              disabled && "pointer-events-none"
            )}
          >
            <Icon aria-hidden strokeWidth={1.5} className="mb-3 size-7 text-ink-secondary" />
            <span className="text-base font-medium text-ink">{dragging ? "Drop to add" : add}</span>
            <span className="mt-1 text-xs text-pretty text-ink-secondary">
              <NumText>{UPLOADS[kind].formats}</NumText>
            </span>
          </label>
        )}
      </div>
      {problem && (
        <p id={`${id}-problem`} role="alert" className="mt-2 flex items-start gap-2 text-sm text-ink">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
          <span className="min-w-0 text-pretty break-words">
            <NumText>{problem}</NumText>
          </span>
        </p>
      )}
    </div>
  )
}
