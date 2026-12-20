import { Bar, BarChart, LabelList, Tooltip, XAxis, YAxis, type LabelProps } from "recharts"
import { chartAxis, chartMotion, chartTooltip } from "@/components/shared/chart"
import type { topSpecies } from "@/lib/briefing"

/** Plain text, because Recharts would wrap a long name to the width of a short bar. */
function NameLabel({ x, y, height, value }: LabelProps) {
  return (
    <text x={Number(x) + 10} y={Number(y) + Number(height) / 2} dy="0.35em" className="pointer-events-none fill-ink text-xs">
      {value}
    </text>
  )
}

export function SpeciesChart({ data }: { data: ReturnType<typeof topSpecies> }) {
  return (
    <BarChart
      responsive
      layout="vertical"
      data={data}
      margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
      barCategoryGap={3}
      aria-label="Detections of the most detected species"
      className="w-full flex-1"
      style={{ minHeight: data.length * 32 }}
    >
      <XAxis type="number" hide domain={[0, "dataMax"]} />
      <YAxis
        type="category"
        dataKey="species"
        orientation="right"
        width={32}
        interval={0}
        {...chartAxis}
        tickFormatter={(_, i) => String(data[i]?.count ?? "")}
      />
      <Tooltip {...chartTooltip} />
      <Bar dataKey="count" name="Detections" fill="var(--known)" fillOpacity={0.26} radius={[0, 4, 4, 0]} maxBarSize={32} {...chartMotion}>
        <LabelList dataKey="species" content={NameLabel} />
      </Bar>
    </BarChart>
  )
}
