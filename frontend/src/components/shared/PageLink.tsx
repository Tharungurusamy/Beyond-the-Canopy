import type { ComponentProps, ReactNode } from "react"
import { Link, useLocation } from "react-router"
import { Button } from "@/components/ui/button"

/** A link styled as a button that keeps the current filters. */
export function PageLink({
  to,
  children,
  variant = "secondary",
  size,
}: { to: string; children: ReactNode } & Pick<ComponentProps<typeof Button>, "variant" | "size">) {
  const { search } = useLocation()
  return (
    <Button variant={variant} size={size} asChild>
      <Link to={{ pathname: to, search }}>{children}</Link>
    </Button>
  )
}
