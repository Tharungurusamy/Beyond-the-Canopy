# Beyond the Canopy

Acoustic biodiversity species-classification pipeline built with iNaturalist audio recordings, `librosa` feature extraction, waveform augmentation, and Adaption AutoScientist fine-tuning.

## Pipeline Overview

1. **`bird_audio.py`** — Downloads Creative Commons-licensed audio recordings for 15 target Asian wildlife species from the public iNaturalist API into `bird_audio/` and records full attribution metadata in `bird_audio_metadata.json` (12 of 15 species had CC-licensed recordings available; Sloth Bear, Clouded Leopard, and Gaur had none).
2. **`extract_audio_features.py`** — Extracts MFCC, RMS energy, zero-crossing rate, spectral centroid/rolloff, chroma, and tempogram features into `biodiversity_training_data.csv` (36 real samples).
3. **`proper_augment_dataset.py`** — Augments the real audio waveforms (`original`, `noise`, `noise_heavy`, `time_stretch`, `pitch_shift`, `gain`, `gain_low`) and re-extracts consistent features into `biodiversity_training_data_augmented.csv` (252 rows).
4. **`upload_dataset.py`** — Uploads the CSV to Adaption in `processing_mode="raw"` with prompt/completion column mapping and saves the dataset ID to `dataset_id.txt`.
5. **`train_model.py`** — Launches an Adaption AutoScientist instruction fine-tuning run (`max_iterations=3`, `target_win_rate=0.80`) and saves the run ID to `run_id.txt`.
6. **`check_status.py`** — Checks the training run status and win rate.
7. **`download_model.py`** — Streams the trained checkpoint archive (auto-detecting Zstandard `.tar.zst` vs. gzip) and extracts it safely to `best-checkpoint/`.

*(Also included: `training_data.py` and `augment_dataset.py` from earlier synthetic-data experiments.)*

## Training Run Results

- **Run ID:** `ae486af5-e3db-45e4-bc7b-0dbabba4e5d0`
- **Dataset ID:** `5cb2af26-4402-4dfb-863a-31f1758a6bf0` (252 rows)
- **Base model:** `nvidia/Nemotron-3-Nano-Omni-30B-A3B-Reasoning-BF16`
- **Method:** LoRA (`r=16`, `alpha=16`, `dropout=0.05`, `w_up,w_down`, `lr=5e-5`, cosine schedule, `n_epochs=1`)
- **Iterations:** `3/3`
- **Best win rate:** `62.57%` (up from `47.47%` on iteration 1)
- **Status:** `succeeded`

## Setup & Usage

```bash
pip install -r requirements.txt
export ADAPTION_API_KEY="your_adaption_api_key"

python bird_audio.py
python extract_audio_features.py
python proper_augment_dataset.py
python upload_dataset.py
python train_model.py
python check_status.py
python download_model.py
```

## Notes

- **Large files excluded from Git:** `bird_audio/` (~80 MB), `best-checkpoint.tar.zst` (~631 MB), and `best-checkpoint/` (`adapter_model.safetensors`, ~675 MB) are gitignored. Re-run `bird_audio.py` to fetch the CC-licensed audio (with observer attribution preserved in `bird_audio_metadata.json`) and `download_model.py` to retrieve the LoRA adapter from Adaption.
- **macOS `.m4a` support:** `extract_audio_features.py` and `proper_augment_dataset.py` fall back to `/usr/bin/afconvert` when `ffmpeg` is not installed.
- **License note:** Recordings listed in `bird_audio_metadata.json` carry individual Creative Commons licenses (mostly `CC BY-NC`); review each entry's `license` and `attribution` fields before redistributing or using commercially.
