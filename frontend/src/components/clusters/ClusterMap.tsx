import { cn } from "cn"
import { CartesianGrid, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts"
import type { Cluster } from "@/api/types"
import { chartAxis, chartMotion } from "@/components/shared/chart"
import { glass } from "@/components/ui/tooltip"

/** Colourblind-safe cluster palette pulled strictly from Canopy at Night tokens. */
export const CLUSTER_TOKENS = ["unknown", "cluster-1", "cluster-2", "cluster-3", "uncertain"] as const
export const clusterColor = (index: number) => `var(--${CLUSTER_TOKENS[index % CLUSTER_TOKENS.length]})`

type PointDatum = { x: number; y: number; clusterId: string; clusterLabel: string; observationId: string; color: string }

function MapTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: readonly { payload?: PointDatum }[]
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className={cn("dark min-w-44", glass)}>
      <p className="flex items-center gap-2 font-medium text-glass-ink">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: point.color }} />
        <span className="num">{point.clusterId}</span>
        <span className="truncate">{point.clusterLabel}</span>
      </p>
      <p className="num mt-1 text-glass-ink-secondary">
        {point.observationId} · ({point.x.toFixed(2)}, {point.y.toFixed(2)})
      </p>
    </div>
  )
}

export function ClusterMap({
  clusters,
  activeId,
  hoveredId,
  onSelect,
  onHover,
}: {
  clusters: Cluster[]
  activeId: string | null
  hoveredId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
}) {
  const focusId = hoveredId ?? activeId
  return (
    <div className="h-80 w-full min-w-0 md:h-96" data-testid="cluster-map">
      <ScatterChart responsive margin={{ top: 16, right: 20, bottom: 8, left: 0 }} className="size-full">
        <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
        <XAxis type="number" dataKey="x" name="UMAP 1" {...chartAxis} tickFormatter={(v: number) => v.toFixed(0)} />
        <YAxis type="number" dataKey="y" name="UMAP 2" width={36} {...chartAxis} tickFormatter={(v: number) => v.toFixed(0)} />
        <ZAxis range={[64, 64]} />
        <Tooltip content={MapTooltip} cursor={{ stroke: "var(--line-hover)", strokeDasharray: "3 3" }} isAnimationActive={false} />
        {clusters.map((cluster, index) => {
          const color = clusterColor(index)
          const dimmed = focusId !== null && focusId !== cluster.id
          const data: PointDatum[] = cluster.points.map((point) => ({
            x: point.x,
            y: point.y,
            clusterId: cluster.id,
            clusterLabel: cluster.label,
            observationId: point.observation_id,
            color,
          }))
          return (
            <Scatter
              key={cluster.id}
              name={`${cluster.id} ${cluster.label}`}
              data={data}
              fill={color}
              fillOpacity={dimmed ? 0.2 : 0.85}
              stroke={color}
              strokeOpacity={dimmed ? 0.3 : 1}
              strokeWidth={1.5}
              className="cursor-pointer transition-opacity duration-150 ease-out"
              onClick={() => onSelect(cluster.id)}
              onMouseEnter={() => onHover(cluster.id)}
              onMouseLeave={() => onHover(null)}
              {...chartMotion}
            />
          )
        })}
      </ScatterChart>
    </div>
  )
}
