import { CircleCheck, CircleDot, CircleSlash, GraduationCap, Sparkles, type LucideIcon } from "lucide-react"
import type { ReviewStatus } from "@/api/types"
import { Badge } from "@/components/ui/badge"

export const REVIEWS: Record<ReviewStatus, { label: string; Icon: LucideIcon }> = {
  unreviewed: { label: "Unreviewed", Icon: CircleDot },
  confirmed: { label: "Confirmed", Icon: CircleCheck },
  new_sonotype: { label: "New sonotype", Icon: Sparkles },
  noise: { label: "Marked as noise", Icon: CircleSlash },
  needs_expert: { label: "Needs expert", Icon: GraduationCap },
}

/** Neutral, so a reviewer's decision never looks like the model's outcome. */
export function ReviewChip({ status, className }: { status: ReviewStatus; className?: string }) {
  const { label, Icon } = REVIEWS[status]
  return (
    <Badge variant={status === "unreviewed" ? "outline" : "solid"} className={className}>
      <Icon aria-hidden />
      {label}
    </Badge>
  )
}
