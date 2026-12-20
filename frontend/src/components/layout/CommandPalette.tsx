import { useRef, useState } from "react"
import { AudioLines, RotateCw } from "lucide-react"
import { useNavigate } from "react-router"
import { useObservations } from "@/api/hooks"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Skeleton } from "@/components/ui/skeleton"
import { NAV_ITEMS } from "@/lib/nav"
import { matches, searchObservations } from "@/lib/search"
import { displayName, scientificName } from "@/lib/species"

type Props = { open: boolean; onOpenChange: (open: boolean) => void }

export function CommandPalette({ open, onOpenChange }: Props) {
  const opener = useRef<Element | null>(null)
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Jump to a page, find an observation or start an analysis"
      // Also opened by keyboard, so put focus back where it was rather than on a fixed trigger.
      onOpenAutoFocus={() => {
        opener.current = document.activeElement
      }}
      onCloseAutoFocus={(event) => {
        event.preventDefault()
        if (opener.current instanceof HTMLElement) opener.current.focus()
      }}
    >
      <Results onDone={() => onOpenChange(false)} />
    </CommandDialog>
  )
}

/** Mounted only while open, so each search starts empty. */
function Results({ onDone }: { onDone: () => void }) {
  const [query, setQuery] = useState("")
  const navigate = useNavigate()
  const observations = useObservations()

  const go = (path: string) => {
    onDone()
    void navigate({ pathname: path, search: window.location.search })
  }

  const showAnalyze = matches(query.trim(), "Analyze new recording")
  const pages = NAV_ITEMS.filter(({ label, title }) => matches(query.trim(), label, title))
  const found = searchObservations(observations.data ?? [], query)
  const searching = query.trim() !== ""
  const nothing = searching && observations.isSuccess && !showAnalyze && !pages.length && !found.length

  return (
    // Filtering happens above, so the list can search scientific names and cap its length.
    <Command shouldFilter={false} loop label="Search">
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search pages, species or IDs"
        aria-label="Search pages, species or IDs"
      />
      <CommandList>
        {showAnalyze && (
          <CommandGroup heading="Actions">
            <CommandItem value="analyze-new" onSelect={() => go("/analyze")}>
              <AudioLines aria-hidden className="text-ink-secondary" />
              Analyze new recording
            </CommandItem>
          </CommandGroup>
        )}
        {pages.length > 0 && (
          <CommandGroup heading="Pages">
            {pages.map(({ path, label, Icon }) => (
              <CommandItem key={path} value={`page ${path}`} onSelect={() => go(path)}>
                <Icon aria-hidden className="text-ink-secondary" />
                {label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {found.length > 0 && (
          <CommandGroup heading="Observations">
            {found.map(({ id, fused }) => (
              <CommandItem key={id} value={id} onSelect={() => go(`/observations/${id}`)}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {displayName(fused.species)}
                  </span>
                  <span className="block truncate text-xs text-ink-secondary">
                    <NumText>{id}</NumText>
                    {scientificName(fused.species) && <i className="ml-2">{scientificName(fused.species)}</i>}
                  </span>
                </span>
                <OutcomeBadge outcome={fused.outcome} />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {searching && observations.isPending && (
          <div role="status" aria-label="Loading observations" className="flex flex-col gap-2 p-3">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        )}
        {searching && observations.isError && (
          <CommandGroup heading="Observations">
            <CommandItem value="retry" onSelect={() => void observations.refetch()}>
              <RotateCw aria-hidden className="text-ink-secondary" />
              Observations did not load. Try again
            </CommandItem>
          </CommandGroup>
        )}
        {nothing && (
          <p role="status" className="px-3 py-8 text-center text-sm text-ink-secondary">
            Nothing matches. Try an ID such as <span className="num">obs_0142</span>, or a species name.
          </p>
        )}
      </CommandList>
    </Command>
  )
}
