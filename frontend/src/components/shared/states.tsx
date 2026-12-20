import type { ReactNode } from "react"
import { cn } from "cn"
import { RotateCw, Trees, Unplug, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

type StateProps = {
  icon: LucideIcon
  title: ReactNode
  description: ReactNode
  action?: ReactNode
  className?: string
  role?: "alert"
}

function StatePanel({ icon: Icon, title, description, action, className, role }: StateProps) {
  return (
    <div
      role={role}
      className={cn("flex flex-col items-center justify-center rounded-card border px-6 py-10 text-center", className)}
    >
      <Icon aria-hidden strokeWidth={1.5} className="mb-4 size-8 text-ink-secondary" />
      <h2 className="text-lg text-ink">{title}</h2>
      <p className="mt-1 max-w-80 text-sm text-pretty text-ink-secondary">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function EmptyState({ icon = Trees, className, ...props }: Omit<StateProps, "icon" | "role"> & { icon?: LucideIcon }) {
  return <StatePanel icon={icon} className={cn("border-dashed border-line-hover", className)} {...props} />
}

export function ErrorState({
  title,
  description,
  onRetry,
  className,
}: {
  title: ReactNode
  description: ReactNode
  onRetry: () => void
  className?: string
}) {
  return (
    <StatePanel
      role="alert"
      icon={Unplug}
      title={title}
      description={description}
      className={cn("border-line-hover bg-surface shadow-edge", className)}
      action={
        <Button variant="secondary" onClick={onRetry}>
          <RotateCw />
          Try again
        </Button>
      }
    />
  )
}
