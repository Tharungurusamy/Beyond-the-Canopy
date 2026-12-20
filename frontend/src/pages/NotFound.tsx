import { SearchX } from "lucide-react"
import { PageLink } from "@/components/shared/PageLink"
import { EmptyState } from "@/components/shared/states"

export function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="There is no page at this address"
      description="Check the link, or use Search to find what you need."
      action={<PageLink to="/">Go to overview</PageLink>}
      className="min-h-96 flex-1"
    />
  )
}
