# download_model.py
import os
import tarfile
from pathlib import Path
from adaption import Adaption

api_key = os.environ.get("ADAPTION_API_KEY")
if not api_key:
    raise ValueError("❌ ADAPTION_API_KEY not set")

client = Adaption(api_key=api_key)

# Read run ID
with open("run_id.txt", "r") as f:
    run_id = f.read().strip()

print("=" * 60)
print("📥 Downloading Best Model Checkpoint")
print("=" * 60)
print(f"Run ID: {run_id}")

# Verify run succeeded
run = client.autoscientist.get(run_id)
win_rate_str = f"{run.best_win_rate:.2%}" if run.best_win_rate is not None else "N/A"
print(f"Status: {run.status}")
print(f"Best win rate: {win_rate_str}")

if run.status != "succeeded":
    raise RuntimeError(f"❌ Run did not succeed: {run.status}")

if not run.download_available:
    raise RuntimeError("❌ Checkpoint not available for download")

# Download checkpoint (or reuse if already downloaded)
archive_path = Path("best-checkpoint.tar.zst")
if not archive_path.exists():
    print("\n⏳ Downloading checkpoint (this may take a minute)...")
    with client.autoscientist.with_streaming_response.download(run.id) as response:
        response.stream_to_file(archive_path)

size_mb = archive_path.stat().st_size / (1024 * 1024)
print(f"✅ Ready: {archive_path} ({size_mb:.1f} MB)")

# Extract (auto-detecting Zstandard vs gzip and checking member paths)
extract_dir = Path("best-checkpoint").resolve()
extract_dir.mkdir(exist_ok=True)
print(f"\n📦 Extracting checkpoint to {extract_dir}...")


def safe_extract(tar_obj, dest_dir):
    for member in tar_obj.getmembers():
        target = (dest_dir / member.name).resolve()
        if not str(target).startswith(str(dest_dir) + os.sep) and target != dest_dir:
            raise RuntimeError(f"❌ Unsafe path in archive: {member.name}")
    tar_obj.extractall(dest_dir)


with open(archive_path, "rb") as f:
    magic = f.read(4)

if magic == b"\x28\xb5\x2f\xfd":
    import zstandard as zstd

    dctx = zstd.ZstdDecompressor()
    with open(archive_path, "rb") as raw_f:
        with dctx.stream_reader(raw_f) as reader:
            with tarfile.open(fileobj=reader, mode="r|") as tar:
                for member in tar:
                    target = (extract_dir / member.name).resolve()
                    if not str(target).startswith(str(extract_dir) + os.sep) and target != extract_dir:
                        raise RuntimeError(f"❌ Unsafe path in archive: {member.name}")
                    tar.extract(member, path=extract_dir)
else:
    with tarfile.open(archive_path, "r:*") as tar:
        safe_extract(tar, extract_dir)

print("✅ Extracted to ./best-checkpoint/")

# List contents
print("\n📂 Checkpoint contents:")
for root, dirs, files in os.walk(extract_dir):
    rel = Path(root).relative_to(extract_dir)
    level = len(rel.parts)
    indent = "  " * level
    print(f"{indent}{Path(root).name}/")
    subindent = "  " * (level + 1)
    for file in sorted(files):
        fpath = Path(root) / file
        fsize_mb = fpath.stat().st_size / (1024 * 1024)
        print(f"{subindent}{file} ({fsize_mb:.2f} MB)")

print("\n" + "=" * 60)
print("✅ Model ready for integration!")
print("=" * 60)
