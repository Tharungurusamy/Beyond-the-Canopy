import type { ReactNode } from "react"
import { cn } from "cn"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

/** A titled card that always has a loading and an empty state. `bodyClass` holds the height steady across all three. */
export function Panel({
  title,
  description,
  action,
  pending,
  empty,
  bodyClass,
  children,
}: {
  title: string
  description: ReactNode
  action?: ReactNode
  pending: boolean
  /** Shown instead of the content when set. */
  empty: string | false
  bodyClass: string
  children: ReactNode
}) {
  return (
    <Card asChild className="flex flex-col max-sm:p-4">
      <section aria-busy={pending}>
        <header className="mb-4 flex items-start justify-between gap-4">
          <div className="grid gap-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {action}
        </header>
        {pending ? (
          <Skeleton className={cn("flex-1 rounded-control", bodyClass)} />
        ) : empty ? (
          <p className={cn("grid flex-1 place-items-center rounded-control border border-dashed border-line-hover px-6 text-center text-sm text-ink-secondary", bodyClass)}>
            <span className="max-w-80 text-pretty">{empty}</span>
          </p>
        ) : (
          children
        )}
      </section>
    </Card>
  )
}
