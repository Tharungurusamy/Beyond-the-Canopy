export type Outcome = "known" | "unknown_biological" | "noise" | "uncertain" | "implausible"
/** Also used for the Field Scientist's confidence. */
export type Level = "high" | "medium" | "low"
export type Priority = Level
export type ReviewStatus = "unreviewed" | "confirmed" | "new_sonotype" | "noise" | "needs_expert"

/* Observation follows the JSON in CLAUDE.md field for field. */

export type Site = { name: string; altitude_m: number; habitat: string }

export type AudioEvidence = {
  url: string
  species: string
  confidence: number
  highlight: { start_s: number; end_s: number; low_hz: number; high_hz: number }
}

export type ImageEvidence = {
  url: string
  heatmap_url: string
  species: string
  confidence: number
  quality: "sharp" | "blurred" | "empty"
}

export type Candidate = { species: string; p: number }

export type Observation = {
  id: string
  /** Local time at the site, without an offset. */
  timestamp: string
  site: Site
  weather: string
  audio: AudioEvidence | null
  image: ImageEvidence | null
  noise_score: number
  novelty_distance: number
  novelty_threshold: number
  candidates: Candidate[]
  cluster_id: string | null
  fused: { outcome: Outcome; species: string; confidence: number; agreement: number; conflict: boolean }
  plausibility: {
    range: boolean
    altitude: boolean
    habitat: boolean
    season: boolean
    time_of_day: boolean
    notes: string
  }
  field_scientist: {
    plausibility: "plausible" | "uncertain" | "implausible"
    confidence: Level
    explanation: string
    priority: Priority
    next_step: string
  }
  priority_score: number
  review_status: ReviewStatus
}

/* Cluster, Stats and Metrics also follow CLAUDE.md. Change both together. */

/** One detected call in UMAP space. A recording can contribute several. */
export type ClusterPoint = { observation_id: string; x: number; y: number }

export type Cluster = {
  id: string
  label: string
  description: string
  size: number
  mean_novelty_distance: number
  priority_score: number
  first_seen: string
  last_seen: string
  sites: string[]
  points: ClusterPoint[]
}

export type ClusterDetail = Cluster & { members: Observation[] }

export type OutcomeCounts = Record<Outcome, number>

export type Stats = {
  total_observations: number
  by_outcome: OutcomeCounts
  species_count: number
  cluster_count: number
  /** Unreviewed observations of medium or high priority. */
  queue_count: number
  by_day: (OutcomeCounts & { date: string })[]
  by_site: (OutcomeCounts & { site: string })[]
}

export type Metrics = {
  model_version: string
  evaluated_at: string
  test_size: number
  accuracy: number
  macro_f1: number
  unknown_recall: number
  false_discovery_rate: number
  per_species: { species: string; precision: number; recall: number; f1: number; support: number }[]
  /** Rows are true outcomes, columns are predicted, both in `labels` order. */
  confusion: { labels: Outcome[]; matrix: number[][] }
  calibration: { confidence: number; accuracy: number; count: number }[]
}

export type AnalyzeInput = { audio?: File; image?: File; site?: string }
