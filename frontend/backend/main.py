"""CanopyIQ FastAPI backend bridging uploaded evidence to the Adaption-trained model."""

from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import config
from .features import estimate_image_quality, extract_audio_features
from .model_provider import ModelProvider, build_provider
from .plausibility import DEFAULT_SITES, check_plausibility, resolve_site
from .store import Store

app = FastAPI(title="CanopyIQ API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_origin_regex=config.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/media", StaticFiles(directory=str(config.MEDIA_DIR)), name="media")

store = Store()
provider: ModelProvider | None = None


def get_provider() -> ModelProvider:
    global provider
    if provider is None:
        provider = build_provider()
    return provider


class ReviewUpdate(BaseModel):
    review_status: Literal["unreviewed", "confirmed", "new_sonotype", "noise", "needs_expert"]


def _save_upload(upload: UploadFile, obs_id: str, suffix_fallback: str) -> Path:
    ext = Path(upload.filename or "").suffix.lower() or suffix_fallback
    dest = config.MEDIA_DIR / f"{obs_id}{ext}"
    with dest.open("wb") as out:
        shutil.copyfileobj(upload.file, out)
    return dest


def _decide_outcome(
    noise_score: float,
    novelty_distance: float,
    confidence: float,
    is_unknown: bool,
    plausibility: dict[str, Any],
    image_quality: str | None,
    has_audio: bool,
) -> tuple[str, bool, int, str]:
    """Return (outcome, conflict, agreement, priority)."""
    if has_audio and noise_score >= config.NOISE_SCORE_THRESHOLD:
        return "noise", False, 0, "low"
    if not has_audio and image_quality == "empty":
        return "noise", False, 0, "low"

    if is_unknown or novelty_distance >= config.NOVELTY_THRESHOLD:
        return "unknown_biological", False, 1, "high"

    checks_failed = sum(
        1 for key in ("range", "altitude", "habitat", "season", "time_of_day") if not plausibility[key]
    )
    if checks_failed > 0 and confidence >= 0.6:
        return "implausible", True, 1, "high"

    if confidence < 0.6:
        return "uncertain", checks_failed > 0, 1, "medium"

    agreement = 3 if (has_audio and image_quality is not None) else 2
    return "known", False, agreement, "low"


@app.get("/health")
def health() -> dict[str, Any]:
    active = get_provider()
    return {
        "status": "ok",
        "model_backend": active.backend,
        "model_version": active.version,
        "species_count": len(active.species_list),
        "species": active.species_list,
    }


@app.get("/sites")
def list_sites() -> list[dict[str, Any]]:
    return DEFAULT_SITES


@app.get("/observations")
def list_observations() -> list[dict[str, Any]]:
    return store.list_observations()


@app.get("/observations/{obs_id}")
def get_observation(obs_id: str) -> dict[str, Any]:
    obs = store.get_observation(obs_id)
    if obs is None:
        raise HTTPException(status_code=404, detail=f"Observation {obs_id} not found")
    return obs


@app.patch("/observations/{obs_id}/review")
def update_review(obs_id: str, body: ReviewUpdate) -> dict[str, Any]:
    updated = store.update_review(obs_id, body.review_status)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Observation {obs_id} not found")
    return updated


@app.get("/clusters")
def list_clusters() -> list[dict[str, Any]]:
    return store.list_clusters(include_members=False)


@app.get("/clusters/{cluster_id}")
def get_cluster(cluster_id: str) -> dict[str, Any]:
    cluster = store.get_cluster(cluster_id)
    if cluster is None:
        raise HTTPException(status_code=404, detail=f"Cluster {cluster_id} not found")
    return cluster


@app.get("/stats")
def get_stats() -> dict[str, Any]:
    return store.compute_stats()


@app.get("/metrics")
def get_metrics() -> dict[str, Any]:
    active = get_provider()
    return store.get_metrics(active.version, active.species_list)


@app.post("/analyze")
def analyze(
    audio: UploadFile | None = File(default=None),
    image: UploadFile | None = File(default=None),
    site: str | None = Form(default=None),
) -> dict[str, Any]:
    if audio is None and image is None:
        raise HTTPException(status_code=400, detail="Provide at least one audio or image file.")

    obs_id = store.next_observation_id()
    now = datetime.now().replace(microsecond=0)
    resolved_site = resolve_site(site)

    audio_payload: dict[str, Any] | None = None
    image_payload: dict[str, Any] | None = None
    features = None
    image_quality: str | None = None

    if audio is not None:
        audio_path = _save_upload(audio, obs_id, ".wav")
        try:
            features = extract_audio_features(audio_path)
        except Exception as exc:
            raise HTTPException(status_code=422, detail=f"Could not read audio file: {exc}") from exc

    if image is not None:
        image_path = _save_upload(image, obs_id, ".jpg")
        try:
            image_quality = estimate_image_quality(image_path)
        except Exception as exc:
            raise HTTPException(status_code=422, detail=f"Could not read image file: {exc}") from exc
        image_payload = {
            "url": f"/media/{image_path.name}",
            # No vision heatmap model is wired yet; frontend gracefully falls back to photo-only view.
            "heatmap_url": f"/media/heatmaps/{obs_id}.png",
            "species": "Unknown",
            "confidence": 0.0,
            "quality": image_quality,
        }

    if features is not None:
        active = get_provider()
        prompt = features.to_prompt(
            location=resolved_site["name"],
            observed_on=now.date().isoformat(),
            quality="research" if features.noise_score < 0.45 else "needs_id",
        )
        try:
            pred = active.predict(features, prompt)
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Model inference failed: {exc}") from exc

        plausibility = check_plausibility(pred.species, resolved_site, now.hour, now.month)
        outcome, conflict, agreement, priority = _decide_outcome(
            noise_score=features.noise_score,
            novelty_distance=pred.novelty_distance,
            confidence=pred.confidence,
            is_unknown=pred.is_unknown,
            plausibility=plausibility,
            image_quality=image_quality,
            has_audio=True,
        )

        fused_species = "None" if outcome == "noise" else "Unknown" if outcome == "unknown_biological" else pred.species
        audio_payload = {
            "url": f"/media/{audio_path.name}",
            "species": fused_species,
            "confidence": round(pred.confidence, 3),
            "highlight": features.highlight,
        }
        noise_score = features.noise_score
        novelty_distance = pred.novelty_distance
        candidates = pred.candidates
        explanation = pred.explanation
        vector = features.to_vector().tolist()
    else:
        # Image-only fallback: the Adaption model was trained on audio features only.
        plausibility = check_plausibility("Unknown", resolved_site, now.hour, now.month)
        outcome = "noise" if image_quality == "empty" else "uncertain"
        conflict = False
        agreement = 0 if outcome == "noise" else 1
        priority = "low" if outcome == "noise" else "medium"
        fused_species = "None" if outcome == "noise" else "Unknown"
        noise_score = 0.90 if outcome == "noise" else 0.25
        novelty_distance = 0.45
        candidates = [{"species": "Unknown", "p": 0.72 if outcome != "noise" else 0.15}]
        explanation = (
            "No animal was detected in this frame."
            if outcome == "noise"
            else "The Adaption-trained model accepts audio features only; attach a recording for species classification."
        )
        vector = None

    confidence_val = float(audio_payload["confidence"]) if audio_payload else 0.35
    if outcome == "noise":
        fs_plausibility = "plausible"
        next_step = "No action required; kept out of species counts."
        priority_score = 0.08
    elif outcome == "unknown_biological":
        fs_plausibility = "uncertain"
        next_step = "Inspect the spectrogram and compare against other calls in its cluster."
        priority_score = round(min(0.99, 0.55 + novelty_distance * 0.45), 2)
    elif outcome == "implausible":
        fs_plausibility = "implausible"
        next_step = "Verify species identity and check whether this site sits outside its known range."
        priority_score = 0.78
    elif outcome == "uncertain":
        fs_plausibility = "uncertain"
        next_step = "Review manually or attach an audio recording from the same event."
        priority_score = 0.56
    else:
        fs_plausibility = "plausible"
        next_step = "Confirm if part of a benchmark transect, otherwise no follow-up needed."
        priority_score = round(max(0.05, 0.45 - confidence_val * 0.35), 2)

    conf_level = "high" if confidence_val >= 0.85 else "medium" if confidence_val >= 0.6 else "low"
    cluster_id = store.assign_cluster(obs_id, vector) if outcome == "unknown_biological" and vector is not None else None

    observation: dict[str, Any] = {
        "id": obs_id,
        "timestamp": now.isoformat(),
        "site": resolved_site,
        "weather": "unknown",
        "audio": audio_payload,
        "image": image_payload,
        "noise_score": round(noise_score, 2),
        "novelty_distance": round(novelty_distance, 2),
        "novelty_threshold": config.NOVELTY_THRESHOLD,
        "candidates": candidates,
        "cluster_id": cluster_id,
        "fused": {
            "outcome": outcome,
            "species": fused_species,
            "confidence": round(confidence_val, 3),
            "agreement": agreement,
            "conflict": conflict,
        },
        "plausibility": plausibility,
        "field_scientist": {
            "plausibility": fs_plausibility,
            "confidence": conf_level,
            "explanation": explanation,
            "priority": priority,
            "next_step": next_step,
        },
        "priority_score": priority_score,
        "review_status": "unreviewed",
    }

    store.save_observation(observation, vector=vector)
    return observation
