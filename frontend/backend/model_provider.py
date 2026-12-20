"""Pluggable model providers: remote GPU endpoint, local LoRA checkpoint, or CSV centroid fallback."""

from __future__ import annotations

import csv
import math
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import httpx
import numpy as np

from . import config
from .features import AudioFeatures
from .parser import parse_model_completion

FEATURE_KEYS = (
    "MFCC_mean",
    "MFCC_std",
    "Energy",
    "ZCR",
    "Spectral_centroid",
    "Spectral_rolloff",
    "Chroma",
    "Tempogram",
)
PROMPT_FEATURE_RE = {
    key: re.compile(rf"{key}=(-?[0-9]*\.?[0-9]+)") for key in FEATURE_KEYS
}
SPECIES_LABEL_RE = re.compile(r"Species:\s*([^,]+)")
SYSTEM_PROMPT = (
    "You are CanopyIQ's wildlife acoustic classifier. Respond strictly in this format: "
    "Species: <name>, Confidence: <0.00-1.00>, Unknown: <True|False>, Explanation: <short reason>."
)


@dataclass
class Prediction:
    species: str
    confidence: float
    is_unknown: bool
    explanation: str
    candidates: list[dict[str, float | str]]
    novelty_distance: float
    model_version: str


class ModelProvider(Protocol):
    version: str
    backend: str
    species_list: list[str]

    def predict(self, features: AudioFeatures, prompt: str) -> Prediction: ...


class AcousticCentroidProvider:
    """Transparent local fallback scored against the 252 rows of biodiversity_training_data_augmented.csv."""

    backend = "heuristic"
    version = "acoustic-centroid-fallback 0.1.0"

    def __init__(self, csv_path: Path) -> None:
        self.csv_path = csv_path
        rows_by_species: dict[str, list[np.ndarray]] = {}
        all_vectors: list[np.ndarray] = []

        if csv_path.exists():
            with csv_path.open("r", encoding="utf-8") as fh:
                for row in csv.DictReader(fh):
                    prompt = row.get("prompt", "")
                    completion = row.get("completion", "")
                    match = SPECIES_LABEL_RE.search(completion)
                    if not match:
                        continue
                    species = match.group(1).strip()
                    vec = []
                    valid = True
                    for key in FEATURE_KEYS:
                        fm = PROMPT_FEATURE_RE[key].search(prompt)
                        if not fm:
                            valid = False
                            break
                        vec.append(float(fm.group(1)))
                    if not valid:
                        continue
                    arr = np.array(vec, dtype=np.float64)
                    rows_by_species.setdefault(species, []).append(arr)
                    all_vectors.append(arr)

        if not all_vectors:
            self.mean = np.zeros(len(FEATURE_KEYS), dtype=np.float64)
            self.std = np.ones(len(FEATURE_KEYS), dtype=np.float64)
            self.centroids: dict[str, np.ndarray] = {}
            self.species_list = []
            return

        stacked = np.vstack(all_vectors)
        self.mean = stacked.mean(axis=0)
        self.std = np.where(stacked.std(axis=0) > 1e-6, stacked.std(axis=0), 1.0)
        self.centroids = {
            species: ((np.vstack(vecs).mean(axis=0)) - self.mean) / self.std
            for species, vecs in rows_by_species.items()
        }
        self.species_list = sorted(self.centroids.keys())

    def predict(self, features: AudioFeatures, prompt: str) -> Prediction:
        if not self.centroids:
            return Prediction(
                species="Unknown",
                confidence=0.25,
                is_unknown=True,
                explanation="No training reference CSV was loaded, so the recording could not be matched.",
                candidates=[{"species": "Unknown", "p": 0.75}],
                novelty_distance=0.92,
                model_version=self.version,
            )

        z = (features.to_vector() - self.mean) / self.std
        distances = {
            species: float(np.linalg.norm(z - centroid) / math.sqrt(len(FEATURE_KEYS)))
            for species, centroid in self.centroids.items()
        }
        ranked = sorted(distances.items(), key=lambda item: item[1])
        best_species, best_dist = ranked[0]

        # Convert standardized distance to a bounded novelty score in [0, 1].
        novelty_distance = round(float(1.0 - math.exp(-0.55 * best_dist)), 2)

        # Softmax over negative distances + an explicit Unknown mass tied to novelty.
        logits = np.array([-1.6 * d for _, d in ranked], dtype=np.float64)
        logits -= logits.max()
        exp_scores = np.exp(logits)
        probs = exp_scores / exp_scores.sum()

        unknown_prob = float(np.clip(novelty_distance**1.4, 0.04, 0.90))
        scale = 1.0 - unknown_prob
        candidates: list[dict[str, float | str]] = [
            {"species": species, "p": round(float(prob * scale), 3)}
            for (species, _), prob in zip(ranked[:3], probs[:3])
        ]
        candidates.append({"species": "Unknown", "p": round(unknown_prob, 3)})

        is_unknown = novelty_distance >= config.NOVELTY_THRESHOLD
        confidence = round(float(candidates[0]["p"]) if not is_unknown else unknown_prob, 3)

        if is_unknown:
            explanation = (
                f"Acoustic features fall far from all {len(self.species_list)} trained species "
                f"(closest centroid: {best_species}, novelty distance {novelty_distance:.2f}). "
                f"Served by local centroid fallback because no hosted 30B model endpoint is configured."
            )
            species = "Unknown"
        else:
            explanation = (
                f"Acoustic features are closest to {best_species} across the 8 librosa descriptors "
                f"(MFCC mean {features.mfcc_mean:.1f}, spectral centroid {features.spectral_centroid:.0f} Hz). "
                f"Served by local centroid fallback because no hosted 30B model endpoint is configured."
            )
            species = best_species

        return Prediction(
            species=species,
            confidence=confidence,
            is_unknown=is_unknown,
            explanation=explanation,
            candidates=candidates,
            novelty_distance=novelty_distance,
            model_version=self.version,
        )


class RemoteModelProvider:
    """Calls an OpenAI-compatible HTTP endpoint hosting Nemotron 30B + Adaption LoRA."""

    backend = "remote"
    version = "nemotron-3-nano-omni-30b-lora (remote)"

    def __init__(self, base_url: str, api_key: str, model_name: str, fallback: AcousticCentroidProvider) -> None:
        if not base_url:
            raise ValueError("MODEL_API_URL is required when MODEL_BACKEND=remote")
        self.base_url = base_url
        self.api_key = api_key
        self.model_name = model_name
        self.fallback = fallback
        self.species_list = fallback.species_list

    def predict(self, features: AudioFeatures, prompt: str) -> Prediction:
        url = self.base_url if self.base_url.endswith("/chat/completions") else f"{self.base_url}/v1/chat/completions"
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"

        payload = {
            "model": self.model_name,
            "temperature": 0.1,
            "max_tokens": 180,
            "messages": [
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT,
                },
                {"role": "user", "content": prompt},
            ],
        }
        payload["max_tokens"] = 256
        with httpx.Client(timeout=config.MODEL_TIMEOUT_S) as client:
            resp = client.post(url, headers=headers, json=payload)
            resp.raise_for_status()
            data = resp.json()

        content = data["choices"][0]["message"]["content"]
        parsed = parse_model_completion(content)
        ref = self.fallback.predict(features, prompt)
        novelty_distance = ref.novelty_distance
        if parsed.is_unknown:
            novelty_distance = max(novelty_distance, config.NOVELTY_THRESHOLD + 0.08)

        other_prob = max(0.0, 1.0 - parsed.confidence)
        unknown_prob = parsed.confidence if parsed.is_unknown else round(min(other_prob, novelty_distance * 0.5), 3)
        candidates: list[dict[str, float | str]] = []
        if not parsed.is_unknown:
            candidates.append({"species": parsed.species, "p": round(parsed.confidence, 3)})
        for item in ref.candidates:
            if item["species"] not in {parsed.species, "Unknown"} and len(candidates) < 3:
                candidates.append({"species": item["species"], "p": round(float(item["p"]) * 0.5, 3)})
        candidates.append({"species": "Unknown", "p": round(unknown_prob, 3)})

        return Prediction(
            species=parsed.species,
            confidence=parsed.confidence,
            is_unknown=parsed.is_unknown,
            explanation=parsed.explanation,
            candidates=candidates,
            novelty_distance=round(novelty_distance, 2),
            model_version=self.version,
        )


class LocalLoraProvider:
    """Loads Nemotron 30B base model + best-checkpoint LoRA adapter on a GPU host."""

    backend = "local"
    version = "nemotron-3-nano-omni-30b-lora (local)"

    def __init__(self, base_model_name: str, adapter_path: Path, fallback: AcousticCentroidProvider) -> None:
        try:
            import json
            import torch
            from peft import LoraConfig, PeftModel
            from transformers import AutoModelForCausalLM, AutoTokenizer
        except ImportError as exc:
            raise RuntimeError(
                "Local GPU dependencies are missing. Install backend/requirements-gpu.txt on a GPU host."
            ) from exc

        if not adapter_path.exists():
            raise FileNotFoundError(f"LoRA adapter directory not found: {adapter_path}")

        self.fallback = fallback
        self.species_list = fallback.species_list
        self.tokenizer = AutoTokenizer.from_pretrained(str(adapter_path), trust_remote_code=True)
        base = AutoModelForCausalLM.from_pretrained(
            base_model_name,
            torch_dtype=torch.bfloat16,
            device_map="auto",
            trust_remote_code=True,
        )
        try:
            self.model = PeftModel.from_pretrained(base, str(adapter_path))
        except TypeError as exc:
            # Handle custom trainer keys (e.g. moe_hybrid_shared_lora) present in Adaption's adapter_config.json.
            cfg_file = adapter_path / "adapter_config.json"
            if not cfg_file.exists():
                raise
            raw_cfg = json.loads(cfg_file.read_text(encoding="utf-8"))
            allowed_keys = set(LoraConfig.__dataclass_fields__.keys())
            filtered_cfg = {k: v for k, v in raw_cfg.items() if k in allowed_keys}
            peft_cfg = LoraConfig(**filtered_cfg)
            self.model = PeftModel.from_pretrained(base, str(adapter_path), config=peft_cfg)
            _ = exc
        self.model.eval()
        self.torch = torch

    def predict(self, features: AudioFeatures, prompt: str) -> Prediction:
        messages = [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ]
        if hasattr(self.tokenizer, "apply_chat_template"):
            try:
                formatted_prompt = self.tokenizer.apply_chat_template(
                    messages,
                    tokenize=False,
                    add_generation_prompt=True,
                    enable_thinking=False,
                )
            except TypeError:
                formatted_prompt = self.tokenizer.apply_chat_template(
                    messages,
                    tokenize=False,
                    add_generation_prompt=True,
                )
        else:
            formatted_prompt = prompt

        inputs = self.tokenizer(formatted_prompt, return_tensors="pt").to(self.model.device)
        with self.torch.no_grad():
            output = self.model.generate(**inputs, max_new_tokens=200, do_sample=False)
        generated = self.tokenizer.decode(output[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
        parsed = parse_model_completion(generated)
        ref = self.fallback.predict(features, prompt)
        novelty_distance = ref.novelty_distance
        if parsed.is_unknown:
            novelty_distance = max(novelty_distance, config.NOVELTY_THRESHOLD + 0.08)

        candidates: list[dict[str, float | str]] = []
        if not parsed.is_unknown:
            candidates.append({"species": parsed.species, "p": round(parsed.confidence, 3)})
        for item in ref.candidates:
            if item["species"] not in {parsed.species, "Unknown"} and len(candidates) < 3:
                candidates.append({"species": item["species"], "p": round(float(item["p"]) * 0.5, 3)})
        unknown_prob = parsed.confidence if parsed.is_unknown else round(min(1.0 - parsed.confidence, novelty_distance * 0.5), 3)
        candidates.append({"species": "Unknown", "p": round(unknown_prob, 3)})

        return Prediction(
            species=parsed.species,
            confidence=parsed.confidence,
            is_unknown=parsed.is_unknown,
            explanation=parsed.explanation,
            candidates=candidates,
            novelty_distance=round(novelty_distance, 2),
            model_version=self.version,
        )


def build_provider() -> ModelProvider:
    fallback = AcousticCentroidProvider(config.TRAINING_CSV_PATH)
    if config.MODEL_BACKEND == "remote":
        return RemoteModelProvider(config.MODEL_API_URL, config.MODEL_API_KEY, config.MODEL_NAME, fallback)
    if config.MODEL_BACKEND == "local":
        return LocalLoraProvider(config.BASE_MODEL_NAME, config.ADAPTER_PATH, fallback)
    return fallback
