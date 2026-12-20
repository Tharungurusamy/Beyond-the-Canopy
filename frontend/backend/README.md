# CanopyIQ FastAPI Backend

Bridges the CanopyIQ React frontend to your Adaption-trained LoRA model (`nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16` + `best-checkpoint/`).

## Why there are 3 model modes (`MODEL_BACKEND`)

Your downloaded checkpoint in `adaption /best-checkpoint/` is a **LoRA adapter only** (`692 MB`) for a **30B BF16** base model (~60 GB weights), which cannot fit in memory on a 24 GB Mac. So this server supports:

1. **`heuristic` (default local dev fallback):** Computes the exact 8 `librosa` features from `adaption /extract_audio_features.py` and classifies uploaded audio against the real species centroids in `biodiversity_training_data_augmented.csv` (12 species, 252 rows). Lets you run and verify the entire end-to-end pipeline locally right now. Clearly reports `acoustic-centroid-fallback 0.1.0` in `/health` and `/metrics`.
2. **`remote` (recommended for production / demos):** Sends the extracted feature prompt to any OpenAI-compatible `/v1/chat/completions` endpoint hosting the 30B base model + your LoRA adapter.
3. **`local` (GPU server only):** Loads `BASE_MODEL_NAME` + `ADAPTER_PATH` directly via `transformers` + `peft`. Install `requirements-gpu.txt` on a machine with 64+ GB VRAM.

## Run locally (macOS / Linux)

```bash
uv venv --python 3.12 backend/.venv
uv pip install --python backend/.venv/bin/python -r backend/requirements.txt
backend/.venv/bin/uvicorn backend.main:app --reload --port 8000
```

Check health:

```bash
curl http://localhost:8000/health
```

## Connect the frontend

Create `.env.local` in the project root:

```env
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:8000
```

Then restart `npm run dev`.

## Switch to the real trained 30B model

### Option A: Remote GPU endpoint (`MODEL_BACKEND=remote`)

```bash
export MODEL_BACKEND=remote
export MODEL_API_URL=https://your-gpu-endpoint.example.com
export MODEL_API_KEY=your_token
backend/.venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

### Option B: Directly on a 64+ GB GPU VM (`MODEL_BACKEND=local`)

```bash
pip install -r backend/requirements.txt -r backend/requirements-gpu.txt
export MODEL_BACKEND=local
export ADAPTER_PATH=/path/to/best-checkpoint
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Active model backend, version, and species list |
| `GET` | `/sites` | Available recording sites |
| `POST` | `/analyze` | `multipart/form-data` (`audio`, `image`, `site`) -> `Observation` |
| `GET` | `/observations` | All analyzed observations (newest first) |
| `GET` | `/observations/{id}` | Single observation |
| `PATCH` | `/observations/{id}/review` | Persist human review status (`{ "review_status": "..." }`) |
| `GET` | `/clusters` | Unknown biological call clusters |
| `GET` | `/clusters/{id}` | Single cluster with member observations |
| `GET` | `/stats` | Live aggregate counts |
| `GET` | `/metrics` | Evaluation metrics from `backend/data/metrics.json` (or baseline stub) |
| `GET` | `/media/{file}` | Uploaded audio and images |
