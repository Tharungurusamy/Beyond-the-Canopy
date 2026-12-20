import type { AnalyzeInput, Cluster, ClusterDetail, Metrics, Observation, ReviewStatus, Site, Stats } from "@/api/types"

/** On unless VITE_USE_MOCK is "false". */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false"
const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "")

/** Media paths in the API are relative to the server that sent them. */
export const mediaUrl = (path: string) => (USE_MOCK ? path : new URL(path, API_URL).href)

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init)
  if (!response.ok) throw new ApiError(response.status, `${init?.method ?? "GET"} ${path} returned ${response.status}`)
  return response.json() as Promise<T>
}

/** Waits 300 to 600 ms so loading states show. Imported on demand, so real builds never fetch the mocks. */
async function mock<T>(
  read: (mocks: typeof import("@/mocks")) => T | undefined,
  { delay = 300 + Math.random() * 300, signal }: { delay?: number; signal?: AbortSignal } = {}
): Promise<T> {
  const [mocks] = await Promise.all([
    import("@/mocks"),
    new Promise((resolve) => setTimeout(resolve, delay)),
  ])
  signal?.throwIfAborted()
  const result = read(mocks)
  if (result === undefined) throw new ApiError(404, "Not found")
  return structuredClone(result)
}

function upload({ audio, image, site }: AnalyzeInput): RequestInit {
  const body = new FormData()
  if (audio) body.append("audio", audio)
  if (image) body.append("image", image)
  if (site) body.append("site", site)
  return { method: "POST", body }
}

const segment = encodeURIComponent

export const api = {
  observations: () => (USE_MOCK ? mock((m) => m.observations) : request<Observation[]>("/observations")),
  observation: (id: string) =>
    USE_MOCK ? mock((m) => m.findObservation(id)) : request<Observation>(`/observations/${segment(id)}`),
  clusters: () => (USE_MOCK ? mock((m) => m.clusters()) : request<Cluster[]>("/clusters")),
  cluster: (id: string) =>
    USE_MOCK ? mock((m) => m.findCluster(id)) : request<ClusterDetail>(`/clusters/${segment(id)}`),
  stats: () => (USE_MOCK ? mock((m) => m.stats()) : request<Stats>("/stats")),
  metrics: () => (USE_MOCK ? mock((m) => m.metrics) : request<Metrics>("/metrics")),
  sites: () =>
    USE_MOCK
      ? mock((m) =>
          [...new Map(m.observations.map(({ site }) => [site.name, site])).values()].sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { numeric: true })
          )
        )
      : request<Site[]>("/sites"),
  updateReview: (id: string, review_status: ReviewStatus) =>
    USE_MOCK
      ? mock((m) => {
          const item = m.findObservation(id)
          if (!item) return undefined
          item.review_status = review_status
          return item
        })
      : request<Observation>(`/observations/${segment(id)}/review`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ review_status }),
        }),
  analyze: (input: AnalyzeInput, signal?: AbortSignal) =>
    USE_MOCK
      ? mock((m) => m.analyze(input), { delay: 2400, signal })
      : request<Observation>("/analyze", { ...upload(input), signal }),
}
