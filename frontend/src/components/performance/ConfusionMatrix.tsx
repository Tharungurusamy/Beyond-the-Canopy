import type { Metrics } from "@/api/types"
import { OUTCOMES } from "@/components/shared/OutcomeBadge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

const SHORT: Record<string, string> = {
  known: "Known",
  unknown_biological: "Unknown",
  uncertain: "Uncertain",
  implausible: "Implausible",
  noise: "Noise",
}

const MAGMA = `linear-gradient(to right, ${Array.from({ length: 9 }, (_, i) => `var(--magma-${i})`).join(", ")})`

function magmaStep(ratio: number) {
  const clamped = Math.min(Math.max(ratio, 0), 1)
  return Math.min(8, Math.round(clamped * 8))
}

export function ConfusionMatrix({ confusion }: { confusion: Metrics["confusion"] }) {
  const { labels, matrix } = confusion
  const rowTotals = matrix.map((row) => row.reduce((sum, cell) => sum + cell, 0))

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[34rem]">
        <p className="section-label mb-2 pl-28 text-center">Predicted outcome</p>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `7rem repeat(${labels.length}, minmax(0, 1fr))` }}
          role="table"
          aria-label="Confusion matrix"
        >
          <div role="columnheader" className="flex items-end pb-2 text-xs text-ink-secondary">
            True ↓
          </div>
          {labels.map((label) => {
            const { Icon, token } = OUTCOMES[label]
            return (
              <div
                key={`col-${label}`}
                role="columnheader"
                className="flex flex-col items-center justify-end gap-1 pb-2 text-xs text-ink-secondary"
              >
                <Icon aria-hidden className="size-3.5" style={{ color: `var(--${token})` }} />
                <span>{SHORT[label] ?? label}</span>
              </div>
            )
          })}

          {labels.map((trueLabel, rowIndex) => {
            const { Icon, token, label: fullTrue } = OUTCOMES[trueLabel]
            const total = rowTotals[rowIndex] || 1
            return (
              <div key={`row-${trueLabel}`} role="row" className="contents">
                <div
                  role="rowheader"
                  className="flex items-center gap-2 pr-2 text-xs font-medium text-ink"
                >
                  <Icon aria-hidden className="size-3.5 shrink-0" style={{ color: `var(--${token})` }} />
                  <span className="truncate">{SHORT[trueLabel] ?? trueLabel}</span>
                </div>
                {labels.map((predLabel, colIndex) => {
                  const count = matrix[rowIndex]?.[colIndex] ?? 0
                  const ratio = count / total
                  const step = magmaStep(ratio)
                  const lightText = step >= 6
                  const diagonal = rowIndex === colIndex
                  return (
                    <Tooltip key={`${trueLabel}-${predLabel}`}>
                      <TooltipTrigger asChild>
                        <div
                          role="cell"
                          tabIndex={0}
                          className="focus-ring flex h-14 flex-col items-center justify-center rounded-control border border-line text-center transition-transform duration-150 ease-out hover:border-line-hover"
                          style={{
                            backgroundColor: `var(--magma-${step})`,
                            color: lightText ? "var(--magma-0)" : "var(--glass-ink)",
                            outlineColor: diagonal ? "var(--moss)" : undefined,
                          }}
                        >
                          <span className="num text-sm font-semibold">{count}</span>
                          <span className="num text-[11px] opacity-80">{Math.round(ratio * 100)}%</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="font-medium text-glass-ink">
                          {fullTrue} → {OUTCOMES[predLabel].label}
                        </p>
                        <p className="num text-glass-ink-secondary">
                          {count} of {total} ({(ratio * 100).toFixed(1)}%)
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  )
                })}
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 text-xs text-ink-secondary">
          <span className="num">0%</span>
          <span aria-hidden className="h-2 w-28 rounded-full" style={{ background: MAGMA }} />
          <span className="num">100%</span>
          <span className="ml-1">of true class</span>
        </div>
      </div>
    </div>
  )
}
