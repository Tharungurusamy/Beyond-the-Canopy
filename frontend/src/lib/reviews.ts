import { useSyncExternalStore } from "react"
import { toast } from "sonner"
import { api, USE_MOCK } from "@/api/client"
import type { Observation, ReviewStatus } from "@/api/types"

/** Optimistic local cache so review badges and queue counts update immediately. */
let reviews: ReadonlyMap<string, ReviewStatus> = new Map()
const listeners = new Set<() => void>()

function emit(id: string, status: ReviewStatus | undefined) {
  const next = new Map(reviews)
  if (status === undefined) next.delete(id)
  else next.set(id, status)
  reviews = next
  listeners.forEach((notify) => notify())
}

export function setReview(id: string, status: ReviewStatus) {
  const previous = reviews.get(id)
  emit(id, status)
  if (!USE_MOCK) {
    void api.updateReview(id, status).catch(() => {
      emit(id, previous)
      toast("Review was not saved", {
        description: "The analysis server could not record your decision. Try again.",
      })
    })
  }
}

/** Looks up the reviewer's choice first, then the status that came with the observation. */
export function useReviewStatus() {
  const current = useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => reviews
  )
  return ({ id, review_status }: Observation) => current.get(id) ?? review_status
}
