import { Moon, Sun, Sunrise } from "lucide-react"
import { Pie, PieChart, Sector, Tooltip, type PieSectorShapeProps, type TooltipContentProps } from "recharts"
import { ChartTooltip, chartTooltip, OutcomeLegend } from "@/components/shared/chart"
import { NumText } from "@/components/shared/NumText"
import { OUTCOMES } from "@/components/shared/OutcomeBadge"
import { clock, DETECTIONS, PARTS_OF_DAY, partOfDay, type Hour } from "@/lib/briefing"

const SIZE = 264
const INNER = 44
const OUTER = 108
const ICONS = { Dawn: Sunrise, Day: Sun, Night: Moon }

/** One hour: the full-length track, then a segment for each outcome outwards from the centre. */
function HourSector({ cx = 0, cy = 0, startAngle = 0, endAngle = 0, payload, isActive, max }: PieSectorShapeProps & { max: number }) {
  const row = payload as Hour
  const arc = { cx, cy, startAngle, endAngle }
  const scale = (OUTER - INNER) / max
  const angle = (-startAngle * Math.PI) / 180
  let from = INNER
  return (
    <g data-hour={row.hour}>
      <Sector
        {...arc}
        innerRadius={INNER}
        outerRadius={OUTER}
        stroke="var(--line)"
        fill={isActive ? "var(--overlay)" : partOfDay(row.hour) === "Night" ? "var(--canvas)" : "var(--raised)"}
      />
      {DETECTIONS.map((outcome) => {
        if (!row[outcome]) return null
        const innerRadius = from
        from += row[outcome] * scale
        return (
          <Sector
            key={outcome}
            {...arc}
            innerRadius={innerRadius}
            outerRadius={from}
            fill={`var(--${OUTCOMES[outcome].token})`}
            stroke="var(--surface)"
            strokeWidth={1.5}
          />
        )
      })}
      {row.hour % 6 === 0 && (
        <text
          x={cx + (OUTER + 14) * Math.cos(angle)}
          y={cy + (OUTER + 14) * Math.sin(angle)}
          dy="0.35em"
          textAnchor="middle"
          className="num fill-ink-secondary text-[11px]"
        >
          {String(row.hour).padStart(2, "0")}
        </text>
      )}
    </g>
  )
}

function HourTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as Hour | undefined
  if (!row) return null
  const found = DETECTIONS.filter((outcome) => row[outcome] > 0)
  return (
    <ChartTooltip
      active={active}
      label={`${clock(row.hour)} to ${clock(row.hour + 1)}`}
      payload={
        found.length
          ? found.map((outcome) => ({
              dataKey: outcome,
              name: OUTCOMES[outcome].label,
              value: row[outcome],
              color: `var(--${OUTCOMES[outcome].token})`,
            }))
          : [{ dataKey: "total", name: "Detections", value: 0, color: "var(--ink-secondary)" }]
      }
    />
  )
}

export function ActivityChart({ data }: { data: Hour[] }) {
  const busiest = data.reduce((best, row) => (row.total > best.total ? row : best))
  const parts = PARTS_OF_DAY.map(({ name, from, to }) => ({
    name,
    hours: `${clock(from)} to ${clock(to)}`,
    total: data.filter(({ hour }) => partOfDay(hour) === name).reduce((sum, row) => sum + row.total, 0),
  }))
  return (
    <>
      <div className="flex flex-1 flex-wrap items-center justify-center gap-x-10 gap-y-4">
        <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
          {/* Before the chart, so a tooltip covers it. */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="num text-lg font-semibold text-ink">{clock(busiest.hour)}</span>
            <span className="text-xs text-ink-secondary">busiest</span>
          </div>
          <PieChart width={SIZE} height={SIZE} aria-label={`Detections by hour of the day. The busiest hour starts at ${clock(busiest.hour)}.`}>
            <Tooltip {...chartTooltip} content={HourTooltip} />
            <Pie
              data={data}
              dataKey="slice"
              nameKey="hour"
              cx="50%"
              cy="50%"
              innerRadius={INNER}
              outerRadius={OUTER}
              // Clockwise from midnight at the top, like a clock face.
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
              shape={(props: PieSectorShapeProps) => <HourSector {...props} max={busiest.total} />}
            />
          </PieChart>
        </div>
        <dl className="grid grow grid-cols-1 gap-3 sm:max-w-56">
          {parts.map(({ name, hours, total }) => {
            const Icon = ICONS[name]
            return (
              <div key={name} className="flex items-center gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
                <Icon aria-hidden className="size-4 shrink-0 text-ink-secondary" />
                <dt className="min-w-0 flex-1 text-sm text-ink">
                  {name}
                  <span className="block text-xs text-ink-secondary">
                    <NumText>{hours}</NumText>
                  </span>
                </dt>
                <dd className="num text-lg text-ink">{total}</dd>
              </div>
            )
          })}
        </dl>
      </div>
      <OutcomeLegend outcomes={DETECTIONS} />
    </>
  )
}
