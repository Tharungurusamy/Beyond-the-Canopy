import { ArrowRight, AudioLines, Camera, Compass, FlaskConical, ListChecks, ScanSearch, Sparkles } from "lucide-react"
import type { Outcome } from "@/api/types"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PageLink } from "@/components/shared/PageLink"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { USE_MOCK } from "@/api/client"

const PIPELINE = [
  {
    step: "01",
    Icon: AudioLines,
    title: "Capture evidence",
    text: "Accepts field audio recordings, camera-trap photographs, or both paired with a recording site and local timestamp.",
  },
  {
    step: "02",
    Icon: ScanSearch,
    title: "Measure novelty & noise",
    text: "Scores acoustic background noise and measures embedding distance from known species so unfamiliar wildlife calls are surfaced instead of forced into the nearest class.",
  },
  {
    step: "03",
    Icon: Compass,
    title: "Check habitat plausibility",
    text: "Verifies each candidate match against five ecological constraints: geographic range, altitude, habitat type, season, and time of day.",
  },
  {
    step: "04",
    Icon: ListChecks,
    title: "Explain & prioritize",
    text: "Generates a plain-language Field Scientist summary, recommends a next step, and ranks ambiguous or novel detections into the human review queue.",
  },
]

const OUTCOME_GUIDE: { outcome: Outcome; description: string; action: string }[] = [
  {
    outcome: "known",
    description: "Matches a trained species with sufficient confidence and no ecological conflict.",
    action: "Logged directly; low-priority unless manually inspected.",
  },
  {
    outcome: "unknown_biological",
    description: "Biological signal detected, but acoustic distance exceeds the novelty threshold for every known species.",
    action: "Grouped into unknown clusters and elevated to the priority queue.",
  },
  {
    outcome: "uncertain",
    description: "Evidence is weak, noisy, or the recording and photograph point to different species.",
    action: "Flagged for human verification with side-by-side evidence.",
  },
  {
    outcome: "implausible",
    description: "High-confidence species prediction violates expected range, altitude, habitat, season, or activity window.",
    action: "Surfaced as a conflict so possible range shifts or false positives are reviewed.",
  },
  {
    outcome: "noise",
    description: "Wind, rain, machinery, or an empty camera-trap frame with no animal detected.",
    action: "Filtered out of species counts and discovery alerts.",
  },
]

const BANDS = [
  { band: "High", range: "≥ 85%", detail: "Strong match backed by clear evidence." },
  { band: "Medium", range: "60% – 85%", detail: "Reasonable match; review when paired with conflicts or rare sites." },
  { band: "Low", range: "< 60%", detail: "Insufficient certainty to trust without human verification." },
]

export function About() {
  return (
    <div className="stagger-in flex flex-col gap-4 md:gap-6">
      <Card className="p-6 md:p-8">
        <p className="section-label mb-3">Ooty Hacks 2026 · Mission 02</p>
        <h2 className="max-w-2xl text-2xl font-semibold text-ink md:text-title">
          Built to listen for what a classifier cannot name.
        </h2>
        <p className="mt-3 max-w-2xl text-md text-pretty text-ink-secondary">
          Standard biodiversity classifiers force every recording into a fixed species list. CanopyIQ combines wildlife
          audio, camera-trap imagery, open-set novelty scoring, and habitat checks so researchers can separate known
          species, noise, ecological anomalies, and potentially undescribed calls.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <PageLink to="/analyze" variant="primary">
            Analyze evidence
            <ArrowRight aria-hidden />
          </PageLink>
          <PageLink to="/clusters" variant="secondary">
            <Sparkles aria-hidden />
            Explore unknown clusters
          </PageLink>
        </div>
        {USE_MOCK && (
          <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-xs text-ink-secondary">
            <FlaskConical aria-hidden className="size-4 shrink-0" />
            Currently displaying sample mock data. Set <code className="num rounded-tag bg-raised px-1.5 py-0.5 text-ink">VITE_USE_MOCK=false</code>{" "}
            and <code className="num rounded-tag bg-raised px-1.5 py-0.5 text-ink">VITE_API_URL</code> in <code className="num text-ink">.env.local</code> to connect a live backend.
          </p>
        )}
      </Card>

      <section aria-labelledby="pipeline-heading">
        <h2 id="pipeline-heading" className="section-label mb-3">
          How decisions are made
        </h2>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PIPELINE.map(({ step, Icon, title, text }) => (
            <li key={step}>
              <Card className="flex h-full flex-col p-5">
                <div className="flex items-center justify-between">
                  <span className="num text-xs text-ink-secondary">{step}</span>
                  <Icon aria-hidden className="size-4 text-ink-secondary" />
                </div>
                <h3 className="mt-4 text-lg text-ink">{title}</h3>
                <p className="mt-1.5 text-sm text-pretty text-ink-secondary">{text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <Card className="max-sm:p-4">
        <CardHeader>
          <CardTitle>Five outcomes</CardTitle>
          <CardDescription>Every observation is assigned one explicit label with icon and text — never colour alone.</CardDescription>
        </CardHeader>
        <dl className="divide-y divide-line">
          {OUTCOME_GUIDE.map(({ outcome, description, action }) => (
            <div
              key={outcome}
              className="grid grid-cols-1 gap-2 py-4 first:pt-0 last:pb-0 lg:grid-cols-[12rem_minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-4"
            >
              <dt>
                <OutcomeBadge outcome={outcome} />
              </dt>
              <dd className="text-sm text-pretty text-ink">{description}</dd>
              <dd className="text-xs text-pretty text-ink-secondary">{action}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
        <Card className="max-sm:p-4">
          <CardHeader>
            <CardTitle>Confidence bands</CardTitle>
            <CardDescription>Grouped into plain bands with exact values available in tooltips.</CardDescription>
          </CardHeader>
          <dl className="divide-y divide-line">
            {BANDS.map(({ band, range, detail }) => (
              <div key={band} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <dt className="text-sm font-medium text-ink">{band}</dt>
                  <dd className="text-xs text-ink-secondary">{detail}</dd>
                </div>
                <span className="num shrink-0 rounded-tag border border-line bg-raised px-2 py-0.5 text-xs text-ink">
                  {range}
                </span>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="max-sm:p-4">
          <CardHeader>
            <CardTitle>Human-in-the-loop review</CardTitle>
            <CardDescription>Keyboard shortcuts on every observation detail page speed up triage.</CardDescription>
          </CardHeader>
          <ul className="divide-y divide-line text-sm">
            {[
              ["C", "Confirm the predicted species"],
              ["S", "Mark an unknown call as a new sonotype"],
              ["N", "Mark the recording or frame as noise"],
              ["E", "Escalate for domain expert review"],
              ["F", "Open similar observations or cluster mates"],
            ].map(([key, action]) => (
              <li key={key} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <kbd className="num grid size-6 shrink-0 place-items-center rounded-tag border border-line-hover bg-raised text-xs text-ink">
                  {key}
                </kbd>
                <span className="text-ink-secondary">{action}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-xs text-ink-secondary">
            <Camera aria-hidden className="size-4 shrink-0" />
            AI-generated explanations should always be verified before citing in field reports.
          </p>
        </Card>
      </div>
    </div>
  )
}
