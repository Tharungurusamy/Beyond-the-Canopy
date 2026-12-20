import { cn } from "cn"
import { Check, CircleDashed, CircleSlash, Sparkles, TriangleAlert, type LucideIcon } from "lucide-react"
import type { Outcome } from "@/api/types"
import { Badge } from "@/components/ui/badge"

export const OUTCOMES: Record<Outcome, { label: string; Icon: LucideIcon; token: string; className: string }> = {
  known: {
    label: "Known species",
    Icon: Check,
    token: "known",
    className: "border-known/40 bg-known/12 [&_svg]:text-known",
  },
  unknown_biological: {
    label: "Unknown biological",
    Icon: Sparkles,
    token: "unknown",
    className: "border-unknown/50 bg-unknown/12 shadow-glow-unknown [&_svg]:text-unknown",
  },
  uncertain: {
    label: "Uncertain",
    Icon: CircleDashed,
    token: "uncertain",
    className: "border-uncertain/40 bg-uncertain/12 [&_svg]:text-uncertain",
  },
  implausible: {
    label: "Implausible",
    Icon: TriangleAlert,
    token: "implausible",
    className: "border-implausible/50 bg-implausible/12 [&_svg]:text-implausible",
  },
  noise: {
    label: "Noise",
    Icon: CircleSlash,
    token: "noise",
    className: "border-noise/40 bg-noise/12 [&_svg]:text-noise",
  },
}

/** The label stays in ink because several outcome hues are too dark for small text. */
export function OutcomeBadge({ outcome, className }: { outcome: Outcome; className?: string }) {
  const { label, Icon, className: tone } = OUTCOMES[outcome]
  return (
    <Badge className={cn(tone, className)}>
      <Icon aria-hidden />
      {label}
    </Badge>
  )
}
