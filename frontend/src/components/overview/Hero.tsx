import { NumText } from "@/components/shared/NumText"
import { Skeleton } from "@/components/ui/skeleton"

const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

export function Hero({ now, parts }: { now: number; parts: string[] | null }) {
  return (
    <header className="relative isolate">
      {/* Reaches the edges of the page padding, and stops with this row. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-4 -top-4 -bottom-4 -z-10 bg-radial-[ellipse_60%_100%_at_20%_0%] from-moss/14 to-transparent md:-inset-x-6 md:-top-6"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="section-label">Canopy briefing</p>
        <time dateTime={new Date(now).toISOString().slice(0, 10)} className="num text-xs text-ink-secondary">
          {today.format(now)}
        </time>
      </div>
      {parts ? (
        <h2 className="mt-2 flex flex-wrap gap-x-2.5 text-xl text-ink xl:text-2xl">
          {parts.map((part, i) => (
            <span key={i}>
              <NumText>{part}</NumText>
              {i < parts.length - 1 && <span className="ml-2.5 font-normal text-ink-secondary">·</span>}
            </span>
          ))}
        </h2>
      ) : (
        <div role="status" aria-label="Loading the briefing" className="mt-2 flex h-7 items-center xl:h-9">
          <Skeleton className="h-6 w-full max-w-3xl" />
        </div>
      )}
    </header>
  )
}
