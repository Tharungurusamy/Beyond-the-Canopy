import { ScanSearch } from "lucide-react"
import { Link, useLocation } from "react-router"
import type { Observation } from "@/api/types"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { EmptyState } from "@/components/shared/states"
import { Card } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { formatTimestamp } from "@/lib/format"
import { headline, similarTo } from "@/lib/reasoning"

export function SimilarSheet({ observation, all, open, onOpenChange }: { observation: Observation; all: Observation[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { search } = useLocation()
  const similar = similarTo(observation, all)
  const name = headline(observation)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <header className="border-b border-line p-5 pr-16">
          <SheetTitle>Similar observations</SheetTitle>
          <SheetDescription>
            <NumText>{observation.cluster_id ? `Other calls in cluster ${observation.cluster_id}` : `Others labelled ${name}`}</NumText>
          </SheetDescription>
        </header>
        <div className="flex-1 overflow-y-auto p-5">
          {similar.length === 0 ? (
            <EmptyState icon={ScanSearch} title="Nothing similar yet" description="This is the only observation of its kind so far." />
          ) : (
            <ul className="space-y-2">
              {similar.map((item) => (
                <li key={item.id}>
                  <Card asChild interactive className="p-4">
                    <Link to={{ pathname: `/observations/${item.id}`, search }} onClick={() => onOpenChange(false)}>
                      <span className="flex items-center justify-between gap-2">
                        <span className="num text-sm text-ink">{item.id}</span>
                        <OutcomeBadge outcome={item.fused.outcome} />
                      </span>
                      <span className="mt-2 block text-xs text-ink-secondary">
                        <NumText>{`${item.site.name}, ${formatTimestamp(item.timestamp)}`}</NumText>
                      </span>
                    </Link>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
