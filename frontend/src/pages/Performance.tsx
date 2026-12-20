import { useMemo, useState } from "react"
import { ArrowDown, ArrowUp, ArrowUpDown, Gauge } from "lucide-react"
import { useMetrics } from "@/api/hooks"
import type { Metrics } from "@/api/types"
import { CalibrationChart } from "@/components/performance/CalibrationChart"
import { ConfusionMatrix } from "@/components/performance/ConfusionMatrix"
import { NumText } from "@/components/shared/NumText"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatTimestamp } from "@/lib/format"
import { scientificName } from "@/lib/species"

type SortKey = "species" | "precision" | "recall" | "f1" | "support"
const pct = (value: number) => `${(value * 100).toFixed(1)}%`

function SpeciesTable({ rows }: { rows: Metrics["per_species"] }) {
  const [sortKey, setSortKey] = useState<SortKey>("f1")
  const [dir, setDir] = useState<"asc" | "desc">("desc")

  const sorted = useMemo(() => {
    const copy = [...rows]
    copy.sort((a, b) => {
      const result = sortKey === "species" ? a.species.localeCompare(b.species) : a[sortKey] - b[sortKey]
      return dir === "asc" ? result : -result
    })
    return copy
  }, [rows, sortKey, dir])

  const toggle = (key: SortKey) => {
    if (sortKey === key) setDir((prev) => (prev === "asc" ? "desc" : "asc"))
    else {
      setSortKey(key)
      setDir(key === "species" ? "asc" : "desc")
    }
  }

  const sortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown aria-hidden className="size-3.5 text-ink-muted" />
    return dir === "asc" ? <ArrowUp aria-hidden className="size-3.5 text-ink" /> : <ArrowDown aria-hidden className="size-3.5 text-ink" />
  }

  const headerBtn = (key: SortKey, label: string, align: "left" | "right" = "right") => (
    <button
      type="button"
      onClick={() => toggle(key)}
      className={`focus-ring inline-flex items-center gap-1 rounded-tag px-1 py-0.5 transition-colors duration-150 ease-out hover:text-ink ${align === "right" ? "ml-auto" : ""}`}
    >
      <span>{label}</span>
      {sortIcon(key)}
    </button>
  )

  return (
    <div className="overflow-x-auto rounded-card border border-line bg-surface shadow-edge">
      <table className="w-full min-w-[38rem] text-left text-sm">
        <thead className="border-b border-line">
          <tr>
            <th scope="col" className="px-4 py-3 section-label font-medium">
              {headerBtn("species", "Species", "left")}
            </th>
            <th scope="col" className="px-4 py-3 text-right section-label font-medium">
              {headerBtn("precision", "Precision")}
            </th>
            <th scope="col" className="px-4 py-3 text-right section-label font-medium">
              {headerBtn("recall", "Recall")}
            </th>
            <th scope="col" className="w-44 px-4 py-3 text-right section-label font-medium">
              {headerBtn("f1", "F1 score")}
            </th>
            <th scope="col" className="px-4 py-3 text-right section-label font-medium">
              {headerBtn("support", "Support")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sorted.map((row) => {
            const latin = scientificName(row.species)
            return (
              <tr key={row.species} className="transition-colors duration-150 ease-out hover:bg-raised">
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{row.species}</p>
                  {latin && <p className="text-xs text-ink-secondary italic">{latin}</p>}
                </td>
                <td className="num px-4 py-3 text-right text-ink-secondary">{pct(row.precision)}</td>
                <td className="num px-4 py-3 text-right text-ink-secondary">{pct(row.recall)}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <span aria-hidden className="h-1.5 w-20 overflow-hidden rounded-full bg-overlay">
                      <span
                        className="block h-full rounded-full bg-known"
                        style={{ width: `${Math.min(Math.max(row.f1, 0), 1) * 100}%` }}
                      />
                    </span>
                    <span className="num w-14 text-ink">{pct(row.f1)}</span>
                  </div>
                </td>
                <td className="num px-4 py-3 text-right text-ink-secondary">{row.support}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Performance() {
  const query = useMetrics()

  if (query.isPending) {
    return (
      <div role="status" aria-label="Loading model performance" className="flex flex-col gap-4 md:gap-6">
        <Skeleton className="h-12 w-full rounded-card" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-96 rounded-card" />
        </div>
        <Skeleton className="h-80 rounded-card" />
      </div>
    )
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Model metrics did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className="min-h-96 flex-1"
      />
    )
  }

  const metrics = query.data
  if (!metrics.test_size) {
    return (
      <EmptyState
        icon={Gauge}
        title="No evaluation run yet"
        description="Once the model is evaluated against a labelled holdout set, metrics will appear here."
        className="min-h-96 flex-1"
      />
    )
  }

  const kpis = [
    { label: "Overall accuracy", value: pct(metrics.accuracy), note: "Across all five outcomes" },
    { label: "Macro F1", value: pct(metrics.macro_f1), note: "Unweighted mean across species" },
    { label: "Unknown recall", value: pct(metrics.unknown_recall), note: "Share of true unknowns caught", accent: true },
    { label: "False discovery rate", value: pct(metrics.false_discovery_rate), note: "Share of unknown flags that were wrong" },
  ]

  return (
    <div className="stagger-in flex flex-col gap-4 md:gap-6">
      <Card className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <p className="text-sm text-ink">
          Model version <span className="num ml-1 rounded-tag border border-line bg-raised px-2 py-0.5 text-xs">{metrics.model_version}</span>
        </p>
        <p className="text-xs text-ink-secondary">
          Evaluated <span className="num text-ink">{formatTimestamp(metrics.evaluated_at)}</span> on{" "}
          <NumText>{`${metrics.test_size.toLocaleString("en-GB")} held-out recordings`}</NumText>
        </p>
      </Card>

      <ul aria-label="Evaluation metrics" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {kpis.map(({ label, value, note, accent }) => (
          <li key={label}>
            <Card className={`h-full p-4 ${accent ? "border-unknown/50 shadow-glow-unknown" : ""}`}>
              <p className="text-sm text-ink-secondary">{label}</p>
              <p className="num mt-2 text-title font-semibold text-ink">{value}</p>
              <p className="mt-1 text-xs text-ink-secondary">{note}</p>
            </Card>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-4 md:gap-6 xl:grid-cols-2">
        <Card className="max-sm:p-4">
          <CardHeader>
            <CardTitle>Confusion matrix</CardTitle>
            <CardDescription>True outcomes (rows) compared with predicted outcomes (columns).</CardDescription>
          </CardHeader>
          <ConfusionMatrix confusion={metrics.confusion} />
        </Card>

        <Card className="max-sm:p-4">
          <CardHeader>
            <CardTitle>Confidence calibration</CardTitle>
            <CardDescription>How closely predicted confidence matches observed accuracy in each bin.</CardDescription>
          </CardHeader>
          <CalibrationChart data={metrics.calibration} />
        </Card>
      </div>

      <section aria-labelledby="per-species-heading">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="per-species-heading" className="section-label">
            Performance by species
          </h2>
          <p className="num text-xs text-ink-secondary">{metrics.per_species.length} species</p>
        </div>
        <SpeciesTable rows={metrics.per_species} />
      </section>
    </div>
  )
}
