import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/api/client"
import type { AnalyzeInput, ReviewStatus } from "@/api/types"

export const useObservations = () => useQuery({ queryKey: ["observations"], queryFn: api.observations })

export const useObservation = (id: string) =>
  useQuery({ queryKey: ["observations", id], queryFn: () => api.observation(id) })

export const useClusters = () => useQuery({ queryKey: ["clusters"], queryFn: api.clusters })

export const useCluster = (id: string) =>
  useQuery({ queryKey: ["clusters", id], queryFn: () => api.cluster(id), enabled: Boolean(id) })

export const useSites = () => useQuery({ queryKey: ["sites"], queryFn: api.sites })

export const useStats = () => useQuery({ queryKey: ["stats"], queryFn: api.stats })

export const useMetrics = () => useQuery({ queryKey: ["metrics"], queryFn: api.metrics })

export function useUpdateReview() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, review_status }: { id: string; review_status: ReviewStatus }) =>
      api.updateReview(id, review_status),
    onSuccess: (observation) => {
      client.setQueryData(["observations", observation.id], observation)
      for (const key of ["observations", "clusters", "stats"]) void client.invalidateQueries({ queryKey: [key] })
    },
  })
}

export function useAnalyze() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ signal, ...input }: AnalyzeInput & { signal?: AbortSignal }) => api.analyze(input, signal),
    onSuccess: (observation) => {
      // Lists and counts changed, and a new unknown may have joined a cluster.
      for (const key of ["observations", "clusters", "stats"]) void client.invalidateQueries({ queryKey: [key] })
      client.setQueryData(["observations", observation.id], observation)
    },
  })
}
