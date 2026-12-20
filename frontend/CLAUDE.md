# CanopyIQ frontend

CanopyIQ is a biodiversity discovery dashboard (Ooty Hacks 2026, Mission 02). It analyses wildlife audio, camera-trap photos and habitat data, and labels each observation as Known species, Unknown biological, Noise, Uncertain or Implausible, with confidence, evidence and a plain-language explanation from a "Field Scientist" model. The backend is Python FastAPI, built separately. The frontend runs on mock data until USE_MOCK is set to false.

## Stack
React + Vite + TypeScript, Tailwind, shadcn/ui (restyled, never the default look), React Router, TanStack Query, TanStack Table, Recharts, wavesurfer.js v7 (Spectrogram, Regions, Timeline plugins), framer-motion, lucide-react.

## Design direction: "Canopy at Night"
Premium quality like Linear, Vercel and Raycast, themed as a dark forest research lab.
- Surfaces: bg #0B1410, surface #111C17, raised #17241E, overlay #1D2C25. Borders 1px rgba(232,239,234,0.08), hover 0.14.
- Text: primary #E8EFEA, secondary #9FB3A8, muted #6B7F74. Small text always uses secondary, never muted; muted is only for disabled states and decorative elements. Brand accent moss #8BC48A for primary actions, focus and logo only.
- Outcomes, always icon + text: Known #009E73 (check), Unknown #E69F00 (sparkles, signature colour, soft glow), Uncertain #56B4E9 (circle-dashed), Implausible #D55E00 (alert-triangle), Noise #6B7F74 (circle-slash). Cluster colours #0072B2, #CC79A7, #F0E442.
- Spectrograms and heatmaps: magma or viridis, never rainbow. wavesurfer sampleRate 32000.
- Type: Inter (headings 600, -0.02em tracking), JetBrains Mono with tabular numbers for all numbers. Section labels 11px uppercase 0.08em tracking in secondary #9FB3A8, never muted. Common name above italic scientific name.
- 4px spacing grid, 12px card radius, 8px control radius, layered surfaces with a 1px lighter top-edge highlight, no heavy shadows. One faint radial glow allowed behind heroes.
- Motion: 150-250ms ease-out, 40ms card stagger, page fade with 4px rise, respect prefers-reduced-motion.
- Confidence as bands (High >= 0.85, Medium 0.6-0.85, Low < 0.6), exact number in tooltip. Show top-3 candidates plus an Unknown bar.

## API contract (FastAPI backend)
POST /analyze -> Observation. GET /observations -> Observation[]. GET /observations/{id} -> Observation. GET /clusters -> Cluster[]. GET /clusters/{id} -> Cluster with members. GET /stats -> Stats. GET /metrics -> Metrics.

POST /analyze takes multipart/form-data with three optional fields: audio (file), image (file) and site (site name, e.g. "Site 3").

Observation:
```json
{
  "id": "obs_0142",
  "timestamp": "2026-12-19T05:42:00",
  "site": { "name": "Site 3", "altitude_m": 2100, "habitat": "montane shola forest" },
  "weather": "light rain",
  "audio": { "url": "/media/obs_0142.wav", "species": "Nilgiri Laughingthrush", "confidence": 0.82, "highlight": { "start_s": 1.2, "end_s": 2.4, "low_hz": 2000, "high_hz": 6000 } },
  "image": { "url": "/media/obs_0142.jpg", "heatmap_url": "/media/obs_0142_cam.png", "species": "Nilgiri Laughingthrush", "confidence": 0.67, "quality": "sharp" },
  "noise_score": 0.08,
  "novelty_distance": 0.31,
  "novelty_threshold": 0.60,
  "candidates": [{ "species": "Nilgiri Laughingthrush", "p": 0.79 }, { "species": "Unknown", "p": 0.12 }],
  "cluster_id": null,
  "fused": { "outcome": "known", "species": "Nilgiri Laughingthrush", "confidence": 0.79, "agreement": 3, "conflict": false },
  "plausibility": { "range": true, "altitude": true, "habitat": true, "season": true, "time_of_day": true, "notes": "" },
  "field_scientist": { "plausibility": "plausible", "confidence": "high", "explanation": "...", "priority": "low", "next_step": "..." },
  "priority_score": 0.12,
  "review_status": "unreviewed"
}
```
audio or image can be null. outcome is one of known, unknown_biological, noise, uncertain, implausible.

Allowed values:
- review_status: unreviewed, confirmed, new_sonotype, noise, needs_expert
- image.quality: sharp, blurred, empty (no animal in the frame)
- field_scientist.plausibility: plausible, uncertain, implausible
- field_scientist.confidence and field_scientist.priority: high, medium, low
- fused.species: a common name, or "Unknown" when outcome is unknown_biological, or "None" when outcome is noise

Cluster:
```json
{
  "id": "U-01",
  "label": "Falling paired whistle",
  "description": "Two clear notes at dawn, the second lower. Heard only inside the shola.",
  "size": 3,
  "mean_novelty_distance": 0.82,
  "priority_score": 0.86,
  "first_seen": "2026-12-10T05:41:29",
  "last_seen": "2026-12-16T06:39:10",
  "sites": ["Site 3"],
  "points": [{ "observation_id": "obs_0124", "x": -2.93, "y": 2.6 }]
}
```
size counts member observations. points are 2D UMAP positions, one per detected call, so an observation can appear more than once. GET /clusters/{id} returns the same fields plus "members": Observation[].

Stats:
```json
{
  "total_observations": 60,
  "by_outcome": { "known": 33, "unknown_biological": 9, "uncertain": 6, "implausible": 3, "noise": 9 },
  "species_count": 13,
  "cluster_count": 5,
  "queue_count": 16,
  "by_day": [{ "date": "2026-12-19", "known": 3, "unknown_biological": 1, "uncertain": 0, "implausible": 0, "noise": 1 }],
  "by_site": [{ "site": "Site 1", "known": 3, "unknown_biological": 0, "uncertain": 1, "implausible": 1, "noise": 1 }]
}
```
species_count counts distinct species with outcome known. queue_count counts unreviewed observations whose field_scientist.priority is medium or high. by_day has one entry per day with observations, oldest first. All five outcome counts are always present, including zeros.

Metrics:
```json
{
  "model_version": "canopy-fusion 0.4.2",
  "evaluated_at": "2026-12-17T08:31:45",
  "test_size": 600,
  "accuracy": 0.855,
  "macro_f1": 0.88,
  "unknown_recall": 0.763,
  "false_discovery_rate": 0.216,
  "per_species": [{ "species": "Nilgiri Laughingthrush", "precision": 0.94, "recall": 0.92, "f1": 0.93, "support": 52 }],
  "confusion": {
    "labels": ["known", "unknown_biological", "uncertain", "implausible", "noise"],
    "matrix": [[371, 8, 22, 5, 4], [6, 58, 9, 0, 3], [10, 4, 25, 2, 1], [2, 1, 3, 13, 0], [2, 3, 2, 0, 46]]
  },
  "calibration": [{ "confidence": 0.93, "accuracy": 0.95, "count": 188 }]
}
```
accuracy is over the five outcomes; macro_f1 is the mean of per_species f1. unknown_recall is the share of true unknowns flagged unknown; false_discovery_rate is the share of unknown flags that were wrong. confusion rows are true outcomes and columns are predicted, both in labels order. calibration has one entry per confidence bin. Rates are 0 to 1.

Example values are mock data. The TypeScript versions are in src/api/types.ts; change both together.

## Pages
Overview (/), Analyze (/analyze), Observations (/observations), Observation detail (/observations/:id, the hero page), Unknown clusters (/clusters), Priority queue (/queue), Model performance (/performance), About (/about).

## Folder structure
src/api (client.ts, types.ts, hooks.ts), src/mocks, src/components (layout, shared, overview, analyze, observation, clusters, queue, performance), src/pages, src/lib.

## Premium checklist (every phase must pass)
- Tokens only, no hardcoded colours, never the default shadcn slate look
- No emoji, no rainbow colours, no heavy shadows, no lorem ipsum
- Every number in mono; every outcome shown with icon + text
- Hover, focus-visible and active states on everything clickable
- Loading skeleton, empty state and error state on every data view
- Works at 1440px desktop and 390px mobile
