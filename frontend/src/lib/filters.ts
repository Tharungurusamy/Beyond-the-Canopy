import { useSearchParams } from "react-router"
import type { Observation } from "@/api/types"

export const DATE_RANGES = [
  { value: "1", label: "Last 24 hours" },
  { value: "7", label: "Last 7 days" },
  { value: "14", label: "Last 14 days" },
  { value: "all", label: "All dates" },
] as const

export type DateRange = (typeof DATE_RANGES)[number]["value"]
export type Filters = { site: string | null; range: DateRange }

const DEFAULT_RANGE: DateRange = "14"

/** Filters live in the URL, so a filtered view can be shared or reloaded. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const filters: Filters = {
    site: params.get("site"),
    range: DATE_RANGES.find(({ value }) => value === params.get("range"))?.value ?? DEFAULT_RANGE,
  }
  const setFilters = (next: Partial<Filters>) =>
    setParams(
      (current) => {
        const { site, range } = { ...filters, ...next }
        if (site) current.set("site", site)
        else current.delete("site")
        if (range !== DEFAULT_RANGE) current.set("range", range)
        else current.delete("range")
        return current
      },
      { replace: true }
    )
  return { filters, setFilters }
}

export function applyFilters(observations: Observation[], { site, range }: Filters, now = Date.now()) {
  const oldest = range === "all" ? -Infinity : now - Number(range) * 86_400_000
  return observations.filter(
    (observation) => (!site || observation.site.name === site) && new Date(observation.timestamp).getTime() >= oldest
  )
}
