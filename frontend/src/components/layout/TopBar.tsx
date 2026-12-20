import { FlaskConical, Search } from "lucide-react"
import { Link, useLocation } from "react-router"
import { USE_MOCK } from "@/api/client"
import { FilterPills } from "@/components/layout/FilterPills"
import { MobileNav } from "@/components/layout/Sidebar"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { NumText } from "@/components/shared/NumText"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { PageInfo } from "@/lib/nav"

function Heading({ title, group, parent }: PageInfo) {
  const { search } = useLocation()
  return (
    <div className="min-w-0 flex-1">
      {group && (
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-xs text-ink-secondary">
            <li>{group}</li>
            {parent && (
              <>
                <li aria-hidden>/</li>
                <li>
                  <Link
                    to={{ pathname: parent.path, search }}
                    className="focus-ring -my-1 inline-flex h-6 items-center rounded-tag transition-colors duration-150 ease-out hover:text-ink active:text-ink-secondary"
                  >
                    {parent.label}
                  </Link>
                </li>
              </>
            )}
          </ol>
        </nav>
      )}
      <h1 className="truncate text-lg text-ink">
        <NumText>{title}</NumText>
      </h1>
    </div>
  )
}

export function TopBar({ page, onSearch }: { page: PageInfo; onSearch: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-2 gap-y-3 border-b border-line bg-canvas px-4 py-3 md:px-6 xl:h-16 xl:flex-nowrap xl:py-0">
      <MobileNav />
      <Heading {...page} />
      <div className="order-last flex w-full flex-wrap items-center gap-2 xl:order-none xl:w-auto xl:flex-nowrap">
        <FilterPills />
        {USE_MOCK && (
          <Badge className="border-unknown/50 bg-unknown/12 [&_svg]:text-unknown xl:order-first">
            <FlaskConical aria-hidden />
            Mock data
          </Badge>
        )}
      </div>
      <Button
        variant="secondary"
        size="sm"
        aria-keyshortcuts="Meta+K Control+K"
        onClick={onSearch}
        className="text-ink-secondary hover:text-ink max-sm:w-9 max-sm:px-0 pointer-coarse:min-w-11 sm:w-48 sm:justify-start"
      >
        <Search aria-hidden />
        <span className="max-sm:sr-only">Search</span>
        <kbd aria-hidden className="ml-auto rounded-tag border border-line-hover px-1.5 font-sans text-xs max-sm:hidden">⌘K</kbd>
      </Button>
      <ThemeToggle />
    </header>
  )
}
