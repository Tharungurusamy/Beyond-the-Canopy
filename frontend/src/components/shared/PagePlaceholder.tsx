import type { ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"
import type { LucideIcon } from "lucide-react"
import { NumText } from "@/components/shared/NumText"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { Skeleton } from "@/components/ui/skeleton"

const frame = "min-h-96 flex-1"

export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-1 flex-col">
      <Skeleton className={`${frame} rounded-card`} />
    </div>
  )
}

/** Stands in for a page until it is built, with the page's real query behind it. */
export function PagePlaceholder<T>({
  query,
  title,
  ...props
}: {
  icon: LucideIcon
  query: UseQueryResult<T>
  title: string | ((data: T) => string)
  description: string
  action?: ReactNode
}) {
  if (query.isPending) return <PageSkeleton />
  if (query.isError) {
    return (
      <ErrorState
        title="This page did not load"
        description="The analysis server is not responding. Check that it is running, then try again."
        onRetry={() => void query.refetch()}
        className={frame}
      />
    )
  }
  const text = typeof title === "string" ? title : title(query.data)
  return <EmptyState title={<NumText>{text}</NumText>} className={frame} {...props} />
}
