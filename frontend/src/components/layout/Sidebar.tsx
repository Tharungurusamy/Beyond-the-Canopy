import { useEffect, useState } from "react"
import { cn } from "cn"
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { Link, useLocation } from "react-router"
import { useObservations } from "@/api/hooks"
import { Logo } from "@/components/layout/Logo"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { awaitsReview } from "@/lib/briefing"
import { NAV, pageInfo, type NavItem } from "@/lib/nav"
import { useReviewStatus } from "@/lib/reviews"

const row =
  "focus-ring relative flex h-10 w-full items-center rounded-control text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out active:bg-overlay pointer-coarse:h-11 [&_svg]:size-[18px]"
const resting = "text-ink-secondary hover:bg-raised hover:text-ink"
const iconBox = "grid w-10 shrink-0 place-items-center"
const fade = "transition-opacity duration-150 ease-out"

function NavLinks({ collapsed = false }: { collapsed?: boolean }) {
  const { pathname, search } = useLocation()
  // Counted here rather than read from /stats, so reviews made in this visit are included.
  const statusOf = useReviewStatus()
  const queueCount = useObservations().data?.filter((observation) => awaitsReview(observation, statusOf)).length
  const { parent } = pageInfo(pathname)

  const link = ({ path, label, Icon }: NavItem) => {
    const active = pathname === path || parent?.path === path
    const count = path === "/queue" ? queueCount : undefined
    return (
      <li key={path}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              // Filters live in the URL, so carry them from page to page.
              to={{ pathname: path, search }}
              aria-current={active ? "page" : undefined}
              className={cn(
                row,
                active
                  ? "bg-raised text-ink shadow-edge before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:rounded-full before:bg-moss hover:bg-overlay"
                  : resting
              )}
            >
              <span className={iconBox}>
                <Icon aria-hidden />
              </span>
              <span className={cn(fade, collapsed && "opacity-0")}>{label}</span>
              {count !== undefined && count > 0 && (
                <span
                  className={cn(
                    "num absolute grid place-items-center rounded-full border border-line-hover bg-overlay text-ink transition-all duration-200 ease-out",
                    collapsed ? "top-0 -right-1.5 h-4 min-w-4 px-1 text-[10px]" : "top-1/2 right-2 h-5 min-w-5 -translate-y-1/2 px-1.5 text-[11px]"
                  )}
                >
                  {count}
                  <span className="sr-only"> to review</span>
                </span>
              )}
            </Link>
          </TooltipTrigger>
          {collapsed && <TooltipContent side="right">{label}</TooltipContent>}
        </Tooltip>
      </li>
    )
  }

  return (
    <nav aria-label="Main" className="flex flex-col gap-4">
      {NAV.map(({ group, items }) => (
        <div key={group}>
          <div className="relative flex h-8 items-center px-3">
            <h2 className={cn("section-label", fade, collapsed && "opacity-0")}>{group}</h2>
            <span
              aria-hidden
              className={cn("absolute inset-x-2 top-1/2 h-px bg-line-hover", fade, !collapsed && "opacity-0")}
            />
          </div>
          <ul className="flex flex-col gap-1">{items.map(link)}</ul>
        </div>
      ))}
    </nav>
  )
}

const STORAGE_KEY = "sidebar"
const readCollapsed = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "collapsed"
  } catch {
    return false
  }
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, collapsed ? "collapsed" : "expanded")
    } catch {
      // Storage can be blocked; the sidebar still works for this visit.
    }
  }, [collapsed])

  const label = collapsed ? "Expand sidebar" : "Collapse sidebar"
  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col overflow-x-hidden overflow-y-auto bg-surface px-3 transition-[width] duration-200 ease-out md:flex",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <Logo collapsed={collapsed} className="h-16 shrink-0" />
      <NavLinks collapsed={collapsed} />
      <div className="mt-auto py-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={label}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
              className={cn(row, resting)}
            >
              <span className={iconBox}>{collapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}</span>
              <span className={cn(fade, collapsed && "opacity-0")}>Collapse</span>
            </button>
          </TooltipTrigger>
          {collapsed && <TooltipContent side="right">{label}</TooltipContent>}
        </Tooltip>
      </div>
    </aside>
  )
}

/** Phone navigation. Closes itself whenever the page changes. */
export function MobileNav() {
  const { pathname } = useLocation()
  const [openOn, setOpenOn] = useState<string | null>(null)
  return (
    <Sheet open={openOn === pathname} onOpenChange={(open) => setOpenOn(open ? pathname : null)}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open navigation" className="-ml-2 md:hidden">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="overflow-y-auto px-3 pb-4">
        <SheetTitle className="flex h-17 shrink-0 items-center">
          <Logo />
        </SheetTitle>
        <SheetDescription className="sr-only">Choose a page</SheetDescription>
        <NavLinks />
      </SheetContent>
    </Sheet>
  )
}
