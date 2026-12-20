import { cn } from "cn"
import { ArrowDown, ArrowUp, Minus, Sparkles } from "lucide-react"
import { Area, AreaChart, YAxis } from "recharts"
import { chartMotion } from "@/components/shared/chart"
import { NumText } from "@/components/shared/NumText"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { Kpi, kpis } from "@/lib/briefing"

type KpiKey = keyof ReturnType<typeof kpis>

const CARDS: { key: KpiKey; label: string; colour: string; unit?: string; changeUnit?: string; hero?: boolean }[] = [
  { key: "processed", label: "Observations processed", colour: "var(--ink-secondary)" },
  { key: "species", label: "Known species detected", colour: "var(--known)" },
  { key: "clusters", label: "Unknown clusters", colour: "var(--unknown)", hero: true },
  { key: "review", label: "Awaiting review", colour: "var(--ink-secondary)" },
  { key: "noise", label: "Noise filtered", colour: "var(--noise)", unit: "%", changeUnit: " pts" },
]

function Sparkline({ trend, colour }: { trend: number[]; colour: string }) {
  return (
    <div aria-hidden className="h-8 w-20 min-w-0">
      <AreaChart
        responsive
        accessibilityLayer={false}
        data={trend.map((value) => ({ value }))}
        margin={{ top: 2, right: 0, bottom: 1, left: 0 }}
        className="pointer-events-none size-full"
      >
        <YAxis hide domain={[0, (max: number) => Math.max(max, 1)]} />
        <Area dataKey="value" type="monotone" stroke={colour} strokeWidth={1.5} fill={colour} fillOpacity={0.12} {...chartMotion} />
      </AreaChart>
    </div>
  )
}

/** Neutral on purpose: more noise is not good news and more unknowns is not bad news. */
function Change({ change, unit = "", versus }: { change: number | null; unit?: string; versus: string }) {
  if (change === null) return <span>No earlier records</span>
  const Icon = change > 0 ? ArrowUp : change < 0 ? ArrowDown : Minus
  return (
    <span className="inline-flex items-center gap-1">
      <Icon aria-hidden className="size-3.5 text-ink" />
      <span>
        {change === 0 ? "Same as" : <NumText>{`${change > 0 ? "+" : "−"}${Math.abs(change)}${unit} vs`}</NumText>} {versus}
      </span>
    </span>
  )
}

export function KpiRow({ data, versus }: { data: Record<KpiKey, Kpi> | null; versus: string }) {
  return (
    <ul
      key={data ? "ready" : "pending"}
      aria-label="Headline numbers"
      aria-busy={!data}
      className="stagger-in grid grid-cols-2 gap-3 md:grid-cols-6 md:gap-4 xl:grid-cols-5"
    >
      {CARDS.map(({ key, label, colour, unit, changeUnit, hero }) => (
        <li
          key={key}
          className={cn("md:col-span-2 md:nth-[n+4]:col-span-3 xl:col-span-1 xl:nth-[n+4]:col-span-1", hero && "max-md:order-first max-md:col-span-2")}
        >
          <Card
            data-testid={`kpi-${key}`}
            className={cn("flex h-full flex-col p-4", hero && "border-unknown/60 shadow-glow-unknown")}
          >
            <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
              {hero && <Sparkles aria-hidden className="size-4 text-unknown" />}
              {label}
            </p>
            {data ? (
              <>
                <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                  <p className="num shrink-0 text-title font-semibold text-ink">
                    {data[key].value.toLocaleString("en-GB")}
                    {unit}
                  </p>
                  <Sparkline trend={data[key].trend} colour={colour} />
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  <Change change={data[key].change} unit={changeUnit} versus={versus} />
                </p>
              </>
            ) : (
              <>
                <Skeleton className="mt-auto h-8 w-24" />
                <Skeleton className="mt-3 h-3 w-28" />
              </>
            )}
          </Card>
        </li>
      ))}
    </ul>
  )
}
