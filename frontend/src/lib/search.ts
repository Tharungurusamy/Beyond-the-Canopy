import type { Observation } from "@/api/types"
import { scientificName } from "./species.ts"

/** Every word must appear somewhere, in any order. */
export function matches(query: string, ...fields: (string | undefined)[]) {
  const text = fields.filter(Boolean).join(" ").toLowerCase()
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}

/** By ID or by species, common or scientific. */
export function searchObservations(observations: Observation[], query: string, limit = 8) {
  if (!query.trim()) return []
  return observations
    .filter(({ id, fused }) => matches(query.trim(), id, fused.species, scientificName(fused.species)))
    .slice(0, limit)
}
