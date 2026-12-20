import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts"
import { chartAxis, chartGrid, chartMargin, chartMotion, chartTooltip, OutcomeLegend } from "@/components/shared/chart"
import { OUTCOMES } from "@/components/shared/OutcomeBadge"
import { OUTCOME_ORDER, type outcomesByDay } from "@/lib/briefing"

export function OutcomesChart({ data }: { data: ReturnType<typeof outcomesByDay> }) {
  return (
    <>
      <AreaChart responsive data={data} margin={chartMargin} aria-label="Observations per day, stacked by outcome" className="h-72 w-full">
        <CartesianGrid {...chartGrid} />
        <XAxis dataKey="day" interval="preserveStartEnd" minTickGap={24} {...chartAxis} />
        <YAxis width={28} allowDecimals={false} {...chartAxis} />
        <Tooltip {...chartTooltip} />
        {OUTCOME_ORDER.map((outcome) => {
          const colour = `var(--${OUTCOMES[outcome].token})`
          return (
            <Area
              key={outcome}
              dataKey={outcome}
              name={OUTCOMES[outcome].label}
              stackId="outcome"
              type="monotone"
              stroke={colour}
              strokeWidth={1.5}
              fill={colour}
              fillOpacity={0.2}
              activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
              {...chartMotion}
            />
          )
        })}
      </AreaChart>
      <OutcomeLegend outcomes={OUTCOME_ORDER} />
    </>
  )
}
