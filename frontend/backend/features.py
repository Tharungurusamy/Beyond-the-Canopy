"""Audio & image feature extraction matching adaption/extract_audio_features.py."""

from __future__ import annotations

import os
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path

import librosa
import numpy as np
from PIL import Image

SAMPLE_RATE = 16000


@dataclass
class AudioFeatures:
    mfcc_mean: float
    mfcc_std: float
    energy: float
    zcr: float
    spectral_centroid: float
    spectral_rolloff: float
    chroma: float
    tempogram: float
    duration_s: float
    noise_score: float
    highlight: dict[str, float | int]

    def to_vector(self) -> np.ndarray:
        return np.array(
            [
                self.mfcc_mean,
                self.mfcc_std,
                self.energy,
                self.zcr,
                self.spectral_centroid,
                self.spectral_rolloff,
                self.chroma,
                self.tempogram,
            ],
            dtype=np.float64,
        )

    def to_prompt(self, location: str = "Nilgiri Hills", observed_on: str = "unknown", quality: str = "research") -> str:
        """Exact prompt format used when fine-tuning the Adaption LoRA adapter."""
        audio_features_str = (
            f"MFCC_mean={self.mfcc_mean:.2f}, MFCC_std={self.mfcc_std:.2f}, "
            f"Energy={self.energy:.4f}, ZCR={self.zcr:.4f}, "
            f"Spectral_centroid={self.spectral_centroid:.0f}, "
            f"Spectral_rolloff={self.spectral_rolloff:.0f}, "
            f"Chroma={self.chroma:.2f}, Tempogram={self.tempogram:.2f}"
        )
        return (
            f"Audio features: {audio_features_str}. "
            f"Location: {location}. Date: {observed_on}. "
            f"Quality: {quality}."
        )


def _load_with_afconvert(audio_path: Path, sr: int = SAMPLE_RATE) -> tuple[np.ndarray, int]:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        subprocess.run(
            [
                "/usr/bin/afconvert",
                "-f", "WAVE",
                "-d", f"LEI16@{sr}",
                "-c", "1",
                str(audio_path),
                str(tmp_wav),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        y, out_sr = librosa.load(str(tmp_wav), sr=sr)
        return y, int(out_sr)
    finally:
        if tmp_wav.exists():
            tmp_wav.unlink()


def load_audio(audio_path: Path, sr: int = SAMPLE_RATE) -> tuple[np.ndarray, int]:
    """Load audio mono at 16 kHz, using macOS afconvert directly for .m4a or fallback."""
    if audio_path.suffix.lower() == ".m4a" and os.path.exists("/usr/bin/afconvert"):
        return _load_with_afconvert(audio_path, sr=sr)
    try:
        y, out_sr = librosa.load(str(audio_path), sr=sr)
        return y, int(out_sr)
    except Exception:
        if os.path.exists("/usr/bin/afconvert"):
            return _load_with_afconvert(audio_path, sr=sr)
        raise


def _estimate_highlight(y: np.ndarray, sr: int) -> dict[str, float | int]:
    """Find the highest-energy segment and dominant frequency band for the spectrogram box."""
    duration_s = max(float(len(y) / sr), 0.1)
    hop = 512
    rms = librosa.feature.rms(y=y, hop_length=hop)[0]
    if rms.size == 0:
        return {"start_s": 0.0, "end_s": round(duration_s, 2), "low_hz": 500, "high_hz": 4000}

    win_frames = max(1, int(round(min(1.5, duration_s * 0.4) * sr / hop)))
    if len(rms) <= win_frames:
        start_frame = 0
        end_frame = len(rms)
    else:
        kernel = np.ones(win_frames, dtype=np.float64) / win_frames
        smoothed = np.convolve(rms, kernel, mode="valid")
        start_frame = int(np.argmax(smoothed))
        end_frame = start_frame + win_frames

    start_s = round(max(0.0, float(start_frame * hop / sr)), 2)
    end_s = round(min(duration_s, max(start_s + 0.25, float(end_frame * hop / sr))), 2)

    s_idx = int(start_s * sr)
    e_idx = max(s_idx + 256, int(end_s * sr))
    seg = y[s_idx:e_idx]
    if seg.size < 256:
        return {"start_s": start_s, "end_s": end_s, "low_hz": 500, "high_hz": 4000}

    spectrum = np.abs(np.fft.rfft(seg))
    freqs = np.fft.rfftfreq(seg.size, d=1.0 / sr)
    total = float(np.sum(spectrum))
    if total <= 1e-9:
        return {"start_s": start_s, "end_s": end_s, "low_hz": 500, "high_hz": 4000}

    cdf = np.cumsum(spectrum) / total
    low_hz = int(np.clip(np.interp(0.15, cdf, freqs), 100, sr / 2 - 400))
    high_hz = int(np.clip(np.interp(0.88, cdf, freqs), low_hz + 300, sr / 2))
    return {"start_s": start_s, "end_s": end_s, "low_hz": low_hz, "high_hz": high_hz}


def _estimate_noise_score(y: np.ndarray, energy: float, zcr: float, spectral_flatness: float) -> float:
    """Rough acoustic noise score in [0, 1] (high for silence, broadband rain/wind/engine)."""
    if y.size == 0 or energy < 0.0025:
        return 0.90
    silence_penalty = float(np.clip((0.012 - energy) / 0.012, 0.0, 1.0)) * 0.45
    flatness_score = float(np.clip(spectral_flatness / 0.35, 0.0, 1.0)) * 0.55
    zcr_score = float(np.clip((zcr - 0.25) / 0.35, 0.0, 1.0)) * 0.25
    return round(float(np.clip(silence_penalty + flatness_score + zcr_score, 0.02, 0.98)), 2)


def extract_audio_features(audio_path: Path) -> AudioFeatures:
    """Extract the 8 features expected by the Adaption model plus display metadata."""
    y, sr = load_audio(audio_path, sr=SAMPLE_RATE)
    if len(y) == 0:
        raise ValueError("Uploaded audio file is empty")

    duration_s = float(len(y) / sr)
    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
    mfcc_mean = float(np.mean(mfcc, axis=1)[0])
    mfcc_std = float(np.std(mfcc, axis=1)[0])
    energy = float(np.sqrt(np.mean(y**2)))
    zcr_mean = float(np.mean(librosa.feature.zero_crossing_rate(y)[0]))
    spec_centroid = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)[0]))
    spec_rolloff = float(np.mean(librosa.feature.spectral_rolloff(y=y, sr=sr)[0]))
    flatness = float(np.mean(librosa.feature.spectral_flatness(y=y)[0]))

    try:
        chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
    except Exception:
        chroma = librosa.feature.chroma_stft(y=y, sr=sr)
    chroma_mean = float(np.mean(chroma))

    onset_env = librosa.onset.onset_strength(y=y, sr=sr)
    tempogram = librosa.feature.tempogram(onset_envelope=onset_env, sr=sr)
    tempogram_mean = float(np.mean(tempogram))

    highlight = _estimate_highlight(y, sr)
    noise_score = _estimate_noise_score(y, energy, zcr_mean, flatness)

    return AudioFeatures(
        mfcc_mean=mfcc_mean,
        mfcc_std=mfcc_std,
        energy=energy,
        zcr=zcr_mean,
        spectral_centroid=spec_centroid,
        spectral_rolloff=spec_rolloff,
        chroma=chroma_mean,
        tempogram=tempogram_mean,
        duration_s=duration_s,
        noise_score=noise_score,
        highlight=highlight,
    )


def estimate_image_quality(image_path: Path) -> str:
    """Lightweight sharpness check returning sharp | blurred | empty."""
    with Image.open(image_path) as img:
        gray = np.asarray(img.convert("L").resize((256, 256)), dtype=np.float64)
    std = float(np.std(gray))
    if std < 10.0:
        return "empty"
    laplacian = (
        -4.0 * gray[1:-1, 1:-1]
        + gray[:-2, 1:-1]
        + gray[2:, 1:-1]
        + gray[1:-1, :-2]
        + gray[1:-1, 2:]
    )
    variance = float(np.var(laplacian))
    return "sharp" if variance >= 180.0 else "blurred"
