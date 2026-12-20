import type { ReactNode } from "react"
import { cn } from "cn"
import { CalendarDays, ChevronDown, MapPin, type LucideIcon } from "lucide-react"
import { useStats } from "@/api/hooks"
import { NumText } from "@/components/shared/NumText"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DATE_RANGES, useFilters, type DateRange } from "@/lib/filters"

function Pill({ name, value, active, Icon, children }: { name: string; value: string; active: boolean; Icon: LucideIcon; children: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          aria-label={`${name}: ${value}`}
          className={cn(
            "rounded-full data-[state=open]:border-line-hover data-[state=open]:bg-overlay",
            active ? "border-line-hover bg-overlay" : "text-ink-secondary hover:text-ink"
          )}
        >
          <Icon aria-hidden className="max-sm:hidden" />
          <span>
            <NumText>{value}</NumText>
          </span>
          <ChevronDown aria-hidden className="-mr-1" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}

const ALL_SITES = "all"

export function FilterPills() {
  const { filters, setFilters } = useFilters()
  const stats = useStats()
  const range = DATE_RANGES.find(({ value }) => value === filters.range)!
  return (
    <>
      <Pill name="Site" value={filters.site ?? "All sites"} active={filters.site !== null} Icon={MapPin}>
        <DropdownMenuRadioGroup
          value={filters.site ?? ALL_SITES}
          onValueChange={(site) => setFilters({ site: site === ALL_SITES ? null : site })}
        >
          <DropdownMenuRadioItem value={ALL_SITES}>All sites</DropdownMenuRadioItem>
          {stats.data?.by_site.map(({ site }) => (
            <DropdownMenuRadioItem key={site} value={site}>
              <NumText>{site}</NumText>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {stats.isPending && <DropdownMenuItem disabled>Loading sites</DropdownMenuItem>}
        {stats.isError && (
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault()
              void stats.refetch()
            }}
          >
            Sites did not load. Try again
          </DropdownMenuItem>
        )}
      </Pill>
      <Pill name="Dates" value={range.label} active={filters.range !== "14"} Icon={CalendarDays}>
        <DropdownMenuRadioGroup value={filters.range} onValueChange={(value) => setFilters({ range: value as DateRange })}>
          {DATE_RANGES.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <NumText>{label}</NumText>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </Pill>
    </>
  )
}
