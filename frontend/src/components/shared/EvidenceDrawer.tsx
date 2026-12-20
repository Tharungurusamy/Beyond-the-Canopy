import type { ReactNode } from "react"
import type { Outcome } from "@/api/types"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

type EvidenceDrawerProps = {
  trigger?: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  commonName: string
  scientificName?: string
  outcome: Outcome
  confidence: number
  children: ReactNode
  footer?: ReactNode
}

export function EvidenceDrawer({
  trigger,
  open,
  onOpenChange,
  commonName,
  scientificName,
  outcome,
  confidence,
  children,
  footer,
}: EvidenceDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
      <SheetContent>
        <header className="border-b border-line p-5 pr-16">
          <SheetTitle>{commonName}</SheetTitle>
          <SheetDescription>
            {scientificName ? <i>{scientificName}</i> : "No scientific name assigned"}
          </SheetDescription>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <OutcomeBadge outcome={outcome} />
            <ConfidenceBand value={confidence} />
          </div>
        </header>
        <div className="flex-1 divide-y divide-line overflow-y-auto px-5">{children}</div>
        {footer && <footer className="flex gap-2 border-t border-line p-5">{footer}</footer>}
      </SheetContent>
    </Sheet>
  )
}

export function EvidenceSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="py-5">
      <h3 className="section-label mb-3">{title}</h3>
      {children}
    </section>
  )
}
