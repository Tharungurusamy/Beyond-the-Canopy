import { cn } from "cn"
import type { TooltipContentProps } from "recharts"
import type { Outcome } from "@/api/types"
import { OUTCOMES } from "@/components/shared/OutcomeBadge"
import { glass } from "@/components/ui/tooltip"

/* Spread these onto Recharts parts: <CartesianGrid {...chartGrid} />. */

export const chartGrid = { stroke: "var(--line)", vertical: false } as const

export const chartAxis = {
  axisLine: false,
  tickLine: false,
  tickMargin: 8,
  tick: { fill: "var(--ink-secondary)", fontSize: 11, fontFamily: "var(--font-mono)" },
} as const

export const chartMargin = { top: 8, right: 20, bottom: 0, left: 0 }

/** Recharts skips this by itself when the reader prefers reduced motion. */
export const chartMotion = { animationDuration: 250, animationEasing: "ease-out" } as const

/** Use as `<Tooltip {...chartTooltip} />`. */
export const chartTooltip = {
  content: ChartTooltip,
  cursor: { stroke: "var(--line-hover)", fill: "var(--line)" },
  isAnimationActive: false,
}

type TooltipRow = { dataKey?: unknown; name?: unknown; value?: unknown; color?: string }

const outcomeOf = (key: unknown) => (typeof key === "string" && key in OUTCOMES ? OUTCOMES[key as Outcome] : undefined)

/** Outcomes keep their icon here too. Anything else gets a short line in its own colour. */
export function ChartTooltip({ active, payload, label }: { active?: TooltipContentProps["active"]; payload?: readonly TooltipRow[]; label?: TooltipContentProps["label"] }) {
  if (!active || !payload?.length) return null
  return (
    // The glass is dark in both themes, so the marks use the dark theme's colours.
    <div data-testid="chart-tooltip" className={cn("dark min-w-40", glass)}>
      <p className="num mb-1 text-glass-ink-secondary">{label}</p>
      {payload.map(({ dataKey, name, value, color }) => {
        const Icon = outcomeOf(dataKey)?.Icon
        return (
          <p key={String(dataKey)} className="flex items-center gap-2">
            {Icon ? (
              <Icon aria-hidden className="size-3.5" style={{ color }} />
            ) : (
              <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: color }} />
            )}
            <span className="text-glass-ink-secondary">{String(name)}</span>
            <span className="num ml-auto pl-4 text-glass-ink">{String(value)}</span>
          </p>
        )
      })}
    </div>
  )
}

/** Quiet key for charts, where a row of full badges would outweigh the data. */
export function OutcomeLegend({ outcomes }: { outcomes: Outcome[] }) {
  return (
    <ul aria-label="Colour key" className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
      {outcomes.map((outcome) => {
        const { label, Icon, token } = OUTCOMES[outcome]
        return (
          <li key={outcome} className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <Icon aria-hidden className="size-3.5" style={{ color: `var(--${token})` }} />
            {label}
          </li>
        )
      })}
    </ul>
  )
}
