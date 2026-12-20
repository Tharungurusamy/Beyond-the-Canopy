import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse

import requests

# Create audio folder
AUDIO_DIR = Path("bird_audio")
AUDIO_DIR.mkdir(exist_ok=True)

# Mission 02 species mapped to scientific names for iNaturalist's public API
SPECIES_TO_DOWNLOAD = {
    "Great Hornbill": "Buceros bicornis",
    "Asian Pied Hornbill": "Anthracoceros albirostris",
    "Wreathed Hornbill": "Rhyticeros undulatus",
    "Bengal Tiger": "Panthera tigris",
    "Asian Leopard": "Panthera pardus",
    "Indian Elephant": "Elephas maximus",
    "Indian Peafowl": "Pavo cristatus",
    "Red Junglefowl": "Gallus gallus",
    "Crested Serpent Eagle": "Spilornis cheela",
    "Sloth Bear": "Melursus ursinus",
    "Clouded Leopard": "Neofelis nebulosa",
    "Sambar Deer": "Rusa unicolor",
    "Asian Wild Dog": "Cuon alpinus",
    "Gaur": "Bos gaurus",
    "Barking Deer": "Muntiacus",
}

CC_LICENSES = "cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd"
ALLOWED_LICENSES = set(CC_LICENSES.split(","))
USER_AGENT = "BiodiversityTrainer/1.0 (educational project)"
MAX_PER_SPECIES = 3
API_DELAY_SECONDS = 1.0

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})


def search_inaturalist(scientific_name, limit=10, quality_grade=None):
    """Search iNaturalist public API for CC-licensed audio observations."""
    url = "https://api.inaturalist.org/v1/observations"
    params = {
        "taxon_name": scientific_name,
        "sounds": "true",
        "sound_license": CC_LICENSES,
        "per_page": limit,
        "order_by": "votes",
        "order": "desc",
    }
    if quality_grade:
        params["quality_grade"] = quality_grade

    try:
        response = SESSION.get(url, params=params, timeout=15)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f"   ❌ Error searching iNaturalist for {scientific_name}: {e}")
        return None


def get_audio_extension(audio_url, content_type=None):
    """Infer file extension from audio URL or Content-Type header."""
    ext = Path(urlparse(audio_url).path).suffix.lower()
    if ext in {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac", ".webm"}:
        return ext
    ct = (content_type or "").split(";")[0].strip().lower()
    return {
        "audio/mpeg": ".mp3",
        "audio/mp3": ".mp3",
        "audio/wav": ".wav",
        "audio/x-wav": ".wav",
        "audio/mp4": ".m4a",
        "audio/x-m4a": ".m4a",
        "audio/ogg": ".ogg",
        "audio/flac": ".flac",
        "audio/aac": ".aac",
        "audio/webm": ".webm",
    }.get(ct, ".audio")


def download_audio(audio_url, base_path):
    """Download a CC-licensed audio file from iNaturalist, using URL or Content-Type for extension."""
    filename = None
    try:
        with SESSION.get(audio_url, stream=True, timeout=30) as response:
            response.raise_for_status()
            ext = get_audio_extension(audio_url, response.headers.get("Content-Type"))
            filename = Path(f"{base_path}{ext}")
            with open(filename, "wb") as f:
                for chunk in response.iter_content(chunk_size=8192):
                    if chunk:
                        f.write(chunk)
        return filename
    except Exception as e:
        print(f"       ❌ Error downloading {audio_url}: {e}")
        if filename and filename.exists():
            filename.unlink()
        return None


def collect_candidates(scientific_name, target_count):
    """Prefer research-grade CC-licensed recordings, then fall back to any CC-licensed."""
    candidates = []
    seen_sound_ids = set()

    for grade in ("research", None):
        if len(candidates) >= target_count:
            break
        data = search_inaturalist(scientific_name, limit=15, quality_grade=grade)
        time.sleep(API_DELAY_SECONDS)
        if not data:
            continue
        for obs in data.get("results", []):
            for sound in obs.get("sounds", []):
                sound_id = sound.get("id")
                lic = (sound.get("license_code") or "").lower()
                file_url = sound.get("file_url")
                if not file_url or not sound_id or sound_id in seen_sound_ids:
                    continue
                if lic not in ALLOWED_LICENSES:
                    continue
                seen_sound_ids.add(sound_id)
                candidates.append({
                    "observation_id": obs.get("id"),
                    "sound_id": sound_id,
                    "quality_grade": obs.get("quality_grade"),
                    "license": lic,
                    "attribution": sound.get("attribution") or obs.get("user", {}).get("login"),
                    "source_url": obs.get("uri"),
                    "audio_url": file_url,
                    "observed_on": obs.get("observed_on"),
                    "place_guess": obs.get("place_guess"),
                })
                if len(candidates) >= target_count:
                    break
            if len(candidates) >= target_count:
                break

    return candidates


def main():
    print("🎵 Downloading CC-licensed wildlife audio from iNaturalist...")
    print("=" * 60)

    all_recordings = []
    missing_species = []

    for species, scientific_name in SPECIES_TO_DOWNLOAD.items():
        print(f"\n🔍 Searching for: {species} ({scientific_name})")
        candidates = collect_candidates(scientific_name, MAX_PER_SPECIES)

        if not candidates:
            print("   ⚠️ No CC-licensed audio recordings found")
            missing_species.append(species)
            continue

        print(f"   Found {len(candidates)} CC-licensed recording(s)")

        for i, item in enumerate(candidates, 1):
            base_path = AUDIO_DIR / f"{species.replace(' ', '_')}_{i}"
            print(f"   [{i}] {item['quality_grade']} | {item['license']} -> {base_path}.*")

            saved_path = download_audio(item["audio_url"], base_path)
            if saved_path:
                print(f"       ✅ Downloaded to {saved_path}")
                record = {
                    "species": species,
                    "scientific_name": scientific_name,
                    "filename": str(saved_path),
                    **item,
                }
                all_recordings.append(record)
            else:
                print("       ❌ Failed to download")

    metadata_file = "bird_audio_metadata.json"
    with open(metadata_file, "w") as f:
        json.dump(all_recordings, f, indent=2)

    print("\n" + "=" * 60)
    print(f"✅ Downloaded {len(all_recordings)} CC-licensed audio file(s)")
    print(f"   Location: ./{AUDIO_DIR}/")
    print(f"   Metadata & attribution: {metadata_file}")
    if missing_species:
        print(f"   No CC-licensed audio on iNaturalist for: {', '.join(missing_species)}")


if __name__ == "__main__":
    main()
