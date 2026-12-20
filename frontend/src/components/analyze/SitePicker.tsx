import { ChevronDown, MapPin } from "lucide-react"
import { useObservations, useSites } from "@/api/hooks"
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

const NONE = "none"

/** Uses /sites when available, and falls back to sites seen in observations. */
export function SitePicker({ value, onChange }: { value: string | null; onChange: (site: string | null) => void }) {
  const sitesQuery = useSites()
  const observationsQuery = useObservations()
  const fromSites = sitesQuery.data?.map((site) => [site.name, site.habitat] as const)
  const fromObservations = observationsQuery.data
    ? [...new Map(observationsQuery.data.map(({ site }) => [site.name, site.habitat]))]
    : undefined
  const sites = [...(fromSites?.length ? fromSites : fromObservations ?? [])].sort(([a], [b]) =>
    a.localeCompare(b, undefined, { numeric: true })
  )
  const isPending = sitesQuery.isPending && observationsQuery.isPending
  const isError = sitesQuery.isError && observationsQuery.isError && sites.length === 0
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" className="min-w-44 justify-start data-[state=open]:border-line-hover data-[state=open]:bg-overlay">
          <MapPin aria-hidden />
          <span className="sr-only">Site: </span>
          <span className={value ? "" : "text-ink-secondary"}>
            <NumText>{value ?? "Choose a site"}</NumText>
          </span>
          <ChevronDown aria-hidden className="-mr-1 ml-auto" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup value={value ?? NONE} onValueChange={(site) => onChange(site === NONE ? null : site)}>
          <DropdownMenuRadioItem value={NONE}>Not set</DropdownMenuRadioItem>
          {sites.map(([name, habitat]) => (
            <DropdownMenuRadioItem key={name} value={name}>
              <NumText>{name}</NumText>
              <span className="ml-2 text-xs text-ink-secondary">{habitat}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {isPending && <DropdownMenuItem disabled>Loading sites</DropdownMenuItem>}
        {isError && (
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault()
              void sitesQuery.refetch()
              void observationsQuery.refetch()
            }}
          >
            Sites did not load. Try again
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
