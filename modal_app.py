"""Serverless GPU deployment for CanopyIQ FastAPI backend + Adaption Nemotron-3 30B LoRA.

Deploys with min_containers=0 so it scales to zero ($0 when idle) on Modal's Starter plan.

One-time setup:
    pip install modal
    modal setup
    modal volume create canopyiq-adapter
    modal volume put canopyiq-adapter best-checkpoint /best-checkpoint
    modal deploy modal_app.py
"""

from __future__ import annotations

import os
from pathlib import Path

import modal

APP_NAME = "canopyiq-api"
REPO_ROOT = Path(__file__).resolve().parent

# Persistent volumes:
# - adapter_vol: holds best-checkpoint/ (~692 MB LoRA weights)
# - hf_cache_vol: caches the ~60 GB base model weights across cold starts
# - data_vol: persists SQLite observations DB and uploaded media across restarts
adapter_vol = modal.Volume.from_name("canopyiq-adapter", create_if_missing=True)
hf_cache_vol = modal.Volume.from_name("canopyiq-hf-cache", create_if_missing=True)
data_vol = modal.Volume.from_name("canopyiq-data", create_if_missing=True)

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg", "libsndfile1")
    .pip_install(
        "fastapi>=0.115.0",
        "uvicorn[standard]>=0.32.0",
        "python-multipart>=0.0.12",
        "pydantic>=2.9.0",
        "numpy>=1.26.0",
        "librosa>=0.10.2",
        "soundfile>=0.12.1",
        "pillow>=10.4.0",
        "httpx>=0.27.0",
        "torch>=2.4.0",
        "torchvision>=0.19.0",
        "transformers>=4.55.4",
        "peft>=0.13.0",
        "accelerate>=1.0.0",
        "safetensors>=0.4.5",
        "huggingface_hub>=0.25.0",
    )
    .add_local_dir(
        REPO_ROOT / "frontend" / "backend",
        remote_path="/app/backend",
        ignore=[".venv", "__pycache__", "data", "media", "*.pyc"],
    )
    .add_local_file(
        REPO_ROOT / "biodiversity_training_data_augmented.csv",
        remote_path="/app/biodiversity_training_data_augmented.csv",
    )
)

app = modal.App(APP_NAME, image=image)


@app.function(
    gpu="A100-80GB",
    memory=65536,
    cpu=4.0,
    timeout=300,
    scaledown_window=120,
    min_containers=0,
    volumes={
        "/adapter": adapter_vol,
        "/root/.cache/huggingface": hf_cache_vol,
        "/data": data_vol,
    },
    env={
        "MODEL_BACKEND": "local",
        "BASE_MODEL_NAME": "nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16",
        "ADAPTER_PATH": "/adapter/best-checkpoint",
        "TRAINING_CSV_PATH": "/app/biodiversity_training_data_augmented.csv",
        "DATA_DIR": "/data/db",
        "MEDIA_DIR": "/data/media",
        "CORS_ORIGINS": "http://localhost:5173,http://127.0.0.1:5173",
        "CORS_ORIGIN_REGEX": r"^https://.*\.vercel\.app$",
        "HF_HUB_ENABLE_HF_TRANSFER": "0",
    },
)
@modal.asgi_app()
def fastapi_app():
    import sys

    if "/app" not in sys.path:
        sys.path.insert(0, "/app")

    os.makedirs("/data/db", exist_ok=True)
    os.makedirs("/data/media", exist_ok=True)

    # Ensure newly uploaded adapter files are visible
    adapter_vol.reload()

    from backend.main import app as web_app

    return web_app
