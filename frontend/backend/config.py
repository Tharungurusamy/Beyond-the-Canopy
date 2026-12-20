"""Runtime configuration loaded from environment variables."""

from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
_MERGED_ROOT = BASE_DIR.parent.parent
DEFAULT_ADAPTION_DIR = (
    _MERGED_ROOT
    if (_MERGED_ROOT / "biodiversity_training_data_augmented.csv").exists()
    or (_MERGED_ROOT / "best-checkpoint").exists()
    else _MERGED_ROOT.parent / "adaption "
)

# One of: "remote" (HTTP endpoint), "local" (GPU transformers+peft), "heuristic" (CSV centroid fallback)
MODEL_BACKEND = os.getenv("MODEL_BACKEND", "heuristic").strip().lower()

# Remote OpenAI-compatible inference endpoint (for MODEL_BACKEND=remote)
MODEL_API_URL = os.getenv("MODEL_API_URL", "").strip().rstrip("/")
MODEL_API_KEY = os.getenv("MODEL_API_KEY", "").strip()
MODEL_NAME = os.getenv("MODEL_NAME", "nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16").strip()
MODEL_TIMEOUT_S = float(os.getenv("MODEL_TIMEOUT_S", "90"))

# Local HuggingFace + PEFT LoRA checkpoint (for MODEL_BACKEND=local)
BASE_MODEL_NAME = os.getenv(
    "BASE_MODEL_NAME",
    "nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16",
).strip()
ADAPTER_PATH = Path(os.getenv("ADAPTER_PATH", str(DEFAULT_ADAPTION_DIR / "best-checkpoint")))

# Training CSV used both for the local acoustic centroid fallback and reference stats.
TRAINING_CSV_PATH = Path(
    os.getenv("TRAINING_CSV_PATH", str(DEFAULT_ADAPTION_DIR / "biodiversity_training_data_augmented.csv"))
)

# Thresholds aligned with CanopyIQ frontend defaults (CLAUDE.md).
NOVELTY_THRESHOLD = float(os.getenv("NOVELTY_THRESHOLD", "0.60"))
NOISE_SCORE_THRESHOLD = float(os.getenv("NOISE_SCORE_THRESHOLD", "0.72"))

DATA_DIR = Path(os.getenv("DATA_DIR", str(BASE_DIR / "data")))
MEDIA_DIR = Path(os.getenv("MEDIA_DIR", str(BASE_DIR / "media")))
DB_PATH = DATA_DIR / "canopyiq.db"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]
CORS_ORIGIN_REGEX = os.getenv("CORS_ORIGIN_REGEX", "").strip() or None

DATA_DIR.mkdir(parents=True, exist_ok=True)
MEDIA_DIR.mkdir(parents=True, exist_ok=True)
