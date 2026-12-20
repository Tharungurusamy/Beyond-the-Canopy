# extract_audio_features.py
import csv
import json
import os
import subprocess
import tempfile
from pathlib import Path

import librosa
import numpy as np
from tqdm import tqdm


def load_audio(audio_path, sr=16000):
    """Load audio via librosa, using macOS afconvert directly for .m4a (or as fallback)."""
    ext = Path(audio_path).suffix.lower()
    if ext == ".m4a" and os.path.exists("/usr/bin/afconvert"):
        return _load_with_afconvert(audio_path, sr=sr)
    try:
        return librosa.load(audio_path, sr=sr)
    except Exception:
        if os.path.exists("/usr/bin/afconvert"):
            return _load_with_afconvert(audio_path, sr=sr)
        raise


def _load_with_afconvert(audio_path, sr=16000):
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = tmp.name
    try:
        subprocess.run(
            [
                "/usr/bin/afconvert",
                "-f", "WAVE",
                "-d", f"LEI16@{sr}",
                "-c", "1",
                audio_path,
                tmp_wav,
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return librosa.load(tmp_wav, sr=sr)
    finally:
        if os.path.exists(tmp_wav):
            os.remove(tmp_wav)


def main():
    metadata_path = Path("bird_audio_metadata.json")
    with open(metadata_path, "r") as f:
        metadata = json.load(f)

    print(f"📊 Processing {len(metadata)} audio files...")
    print("=" * 60)

    training_data = []

    for record in tqdm(metadata):
        audio_path = record["filename"]
        species = record["species"]

        if not os.path.exists(audio_path):
            print(f"⚠️ File not found: {audio_path}")
            continue

        try:
            # Load audio file at 16 kHz mono
            y, sr = load_audio(audio_path, sr=16000)
            if len(y) == 0:
                print(f"⚠️ Empty audio file: {audio_path}")
                continue

            # MFCC (Mel-frequency cepstral coefficients)
            mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
            mfcc_mean = np.mean(mfcc, axis=1)
            mfcc_std = np.std(mfcc, axis=1)

            # RMS Energy
            energy = float(np.sqrt(np.mean(y**2)))

            # Zero crossing rate
            zcr_mean = float(np.mean(librosa.feature.zero_crossing_rate(y)[0]))

            # Spectral features
            spec_centroid_mean = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)[0]))
            spec_rolloff_mean = float(np.mean(librosa.feature.spectral_rolloff(y=y, sr=sr)[0]))

            # Chroma features (fall back to chroma_stft if clip is too short for CQT)
            try:
                chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
            except Exception:
                chroma = librosa.feature.chroma_stft(y=y, sr=sr)
            chroma_mean = float(np.mean(chroma))

            # Tempogram (rhythm)
            onset_env = librosa.onset.onset_strength(y=y, sr=sr)
            tempogram = librosa.feature.tempogram(onset_envelope=onset_env, sr=sr)
            tempogram_mean = float(np.mean(tempogram))

            # Metadata from iNaturalist
            quality_grade = record.get("quality_grade", "unknown")
            license_code = record.get("license", "unknown")
            place = record.get("place_guess") or "unknown"
            observed_on = record.get("observed_on") or "unknown"
            source_label = f"iNaturalist observation {record.get('observation_id', 'unknown')}"
            confidence = {"research": 0.95, "needs_id": 0.75, "casual": 0.65}.get(quality_grade, 0.70)

            audio_features_str = (
                f"MFCC_mean={mfcc_mean[0]:.2f}, MFCC_std={mfcc_std[0]:.2f}, "
                f"Energy={energy:.4f}, ZCR={zcr_mean:.4f}, "
                f"Spectral_centroid={spec_centroid_mean:.0f}, "
                f"Spectral_rolloff={spec_rolloff_mean:.0f}, "
                f"Chroma={chroma_mean:.2f}, Tempogram={tempogram_mean:.2f}"
            )

            prompt = (
                f"Audio features: {audio_features_str}. "
                f"Location: {place}. Date: {observed_on}. "
                f"Quality: {quality_grade}."
            )
            completion = (
                f"Species: {species}, Confidence: {confidence:.2f}, Unknown: False, "
                f"Explanation: Recording of {species} from {source_label} "
                f"(quality: {quality_grade}, license: {license_code})."
            )

            training_data.append({
                "prompt": prompt,
                "completion": completion,
                "species": species,
                "audio_path": audio_path,
                "quality_grade": quality_grade,
                "license": license_code,
            })

        except Exception as e:
            print(f"❌ Error processing {audio_path}: {e}")
            continue

    print(f"\n✅ Extracted features from {len(training_data)} audio files")

    # Save to CSV (prompt/completion format)
    csv_file = "biodiversity_training_data.csv"
    with open(csv_file, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["prompt", "completion"])
        writer.writeheader()
        for row in training_data:
            writer.writerow({
                "prompt": row["prompt"],
                "completion": row["completion"],
            })

    print(f"✅ Saved to {csv_file}")
    print("\nFirst 3 training samples:")
    for i, row in enumerate(training_data[:3]):
        print(f"\n--- Sample {i + 1} ---")
        print(f"Prompt: {row['prompt']}")
        print(f"Completion: {row['completion']}")


if __name__ == "__main__":
    main()
