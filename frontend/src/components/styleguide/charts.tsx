import { Area, AreaChart, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts"
import type { Outcome } from "@/api/types"
import { chartAxis, chartGrid, chartMargin, chartTooltip } from "@/components/shared/chart"
import { OUTCOMES, OutcomeBadge } from "@/components/shared/OutcomeBadge"

const UNKNOWN_BY_HOUR = [1, 2, 6, 9, 5, 3, 2, 1, 1, 2, 3, 7, 11, 8, 4]
const hourly = [4, 11, 38, 52, 41, 27, 18, 14, 12, 15, 24, 36, 44, 21, 9].map((known, i) => ({
  hour: `${String(i + 4).padStart(2, "0")}:00`,
  known,
  unknown_biological: UNKNOWN_BY_HOUR[i],
}))

const sites = [
  { site: "Site 1", known: 84, unknown_biological: 9, uncertain: 14, implausible: 3, noise: 22 },
  { site: "Site 2", known: 61, unknown_biological: 17, uncertain: 11, implausible: 5, noise: 31 },
  { site: "Site 3", known: 97, unknown_biological: 24, uncertain: 16, implausible: 2, noise: 12 },
  { site: "Site 4", known: 45, unknown_biological: 6, uncertain: 9, implausible: 4, noise: 38 },
]

const ALL = Object.keys(OUTCOMES) as Outcome[]

function Legend({ outcomes }: { outcomes: Outcome[] }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {outcomes.map((outcome) => (
        <OutcomeBadge key={outcome} outcome={outcome} />
      ))}
    </div>
  )
}

export function HourlyChart() {
  const series: Outcome[] = ["known", "unknown_biological"]
  return (
    <>
      <AreaChart responsive data={hourly} margin={chartMargin} className="h-56 w-full">
        <CartesianGrid {...chartGrid} />
        <XAxis dataKey="hour" interval="preserveStartEnd" minTickGap={24} {...chartAxis} />
        <YAxis width={32} {...chartAxis} />
        <Tooltip {...chartTooltip} />
        {series.map((key) => {
          const colour = `var(--${OUTCOMES[key].token})`
          return (
            <Area
              key={key}
              dataKey={key}
              name={OUTCOMES[key].label}
              type="monotone"
              stroke={colour}
              strokeWidth={2}
              fill={colour}
              fillOpacity={0.12}
              activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
            />
          )
        })}
      </AreaChart>
      <Legend outcomes={series} />
    </>
  )
}

export function SiteChart() {
  return (
    <>
      <BarChart responsive data={sites} margin={chartMargin} className="h-56 w-full">
        <CartesianGrid {...chartGrid} />
        <XAxis dataKey="site" {...chartAxis} />
        <YAxis width={32} {...chartAxis} />
        <Tooltip {...chartTooltip} />
        {ALL.map((key) => (
          <Bar
            key={key}
            dataKey={key}
            name={OUTCOMES[key].label}
            stackId="outcome"
            maxBarSize={32}
            fill={`var(--${OUTCOMES[key].token})`}
            stroke="var(--surface)"
            strokeWidth={1}
          />
        ))}
      </BarChart>
      <Legend outcomes={ALL} />
    </>
  )
}
