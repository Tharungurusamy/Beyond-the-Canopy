export type Band = "High" | "Medium" | "Low"

export function confidenceBand(value: number): Band {
  if (value >= 0.85) return "High"
  if (value >= 0.6) return "Medium"
  return "Low"
}
