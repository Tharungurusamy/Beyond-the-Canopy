import { cn } from "cn"
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts"
import type { Metrics } from "@/api/types"
import { chartAxis, chartGrid, chartMotion } from "@/components/shared/chart"
import { glass } from "@/components/ui/tooltip"

type Point = { confidence: number; accuracy: number; count: number }

function CalibrationTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly { payload?: Point }[]
}) {
  const item = payload?.[0]?.payload
  if (!active || !item) return null
  const gap = item.accuracy - item.confidence
  return (
    <div className={cn("dark min-w-44", glass)}>
      <p className="mb-1 font-medium text-glass-ink">Confidence bin</p>
      <p className="num flex justify-between gap-4 text-glass-ink-secondary">
        <span>Predicted</span>
        <span className="text-glass-ink">{(item.confidence * 100).toFixed(0)}%</span>
      </p>
      <p className="num flex justify-between gap-4 text-glass-ink-secondary">
        <span>Observed</span>
        <span className="text-glass-ink">{(item.accuracy * 100).toFixed(0)}%</span>
      </p>
      <p className="num flex justify-between gap-4 text-glass-ink-secondary">
        <span>Gap</span>
        <span className="text-glass-ink">
          {gap >= 0 ? "+" : "−"}
          {Math.abs(gap * 100).toFixed(1)} pts
        </span>
      </p>
      <p className="num mt-1 border-t border-glass-line pt-1 text-glass-ink-secondary">
        {item.count} recordings
      </p>
    </div>
  )
}

export function CalibrationChart({ data }: { data: Metrics["calibration"] }) {
  const sorted = [...data].sort((a, b) => a.confidence - b.confidence)
  const maxCount = Math.max(...sorted.map((d) => d.count), 1)
  return (
    <div className="flex flex-col gap-3">
      <div className="h-72 w-full min-w-0">
        <ComposedChart responsive data={sorted} margin={{ top: 12, right: 20, bottom: 8, left: 0 }} className="size-full">
          <CartesianGrid {...chartGrid} />
          <XAxis
            type="number"
            dataKey="confidence"
            domain={[0, 1]}
            tickCount={6}
            {...chartAxis}
            tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
          />
          <YAxis
            yAxisId="rate"
            domain={[0, 1]}
            tickCount={6}
            width={40}
            {...chartAxis}
            tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
          />
          <YAxis yAxisId="count" orientation="right" hide domain={[0, maxCount * 2.5]} />
          <Tooltip content={CalibrationTooltip} cursor={{ stroke: "var(--line-hover)" }} isAnimationActive={false} />
          <ReferenceLine
            yAxisId="rate"
            segment={[
              { x: 0, y: 0 },
              { x: 1, y: 1 },
            ]}
            stroke="var(--ink-muted)"
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />
          <Bar
            yAxisId="count"
            dataKey="count"
            fill="var(--overlay)"
            stroke="var(--line-hover)"
            radius={[4, 4, 0, 0]}
            barSize={24}
            {...chartMotion}
          />
          <Line
            yAxisId="rate"
            type="monotone"
            dataKey="accuracy"
            stroke="var(--moss)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--moss)", stroke: "var(--surface)", strokeWidth: 2 }}
            activeDot={{ r: 6, fill: "var(--moss)", stroke: "var(--surface)", strokeWidth: 2 }}
            {...chartMotion}
          />
        </ComposedChart>
      </div>

      <ul aria-label="Calibration key" className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-secondary">
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-4 rounded-full bg-moss" />
          Observed accuracy
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="h-0 w-4 border-t border-dashed border-ink-muted" />
          Perfect calibration
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-sm border border-line-hover bg-overlay" />
          Bin sample count
        </li>
      </ul>
    </div>
  )
}
