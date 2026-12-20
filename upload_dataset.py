# upload_dataset.py
import os
import time
from adaption import Adaption

# Initialize Adaption client
api_key = os.environ.get("ADAPTION_API_KEY")
if not api_key:
    raise ValueError("❌ ADAPTION_API_KEY not set. Run: export ADAPTION_API_KEY='your_key'")

client = Adaption(api_key=api_key)

# File to upload
csv_file = "biodiversity_training_data_augmented.csv"

if not os.path.exists(csv_file):
    raise FileNotFoundError(f"❌ {csv_file} not found in current directory")

print(f"📤 Uploading {csv_file} to Adaption...")
print("=" * 60)

# Upload the file in `raw` mode so Adaption prepares it directly for training
dataset = client.datasets.upload_file(
    csv_file,
    processing_mode="raw",
    column_mapping={"prompt": "prompt", "completion": "completion"},
)

dataset_id = dataset.dataset_id
print(f"✅ Dataset created: {dataset_id}")
print(f"Status: {dataset.status}")

# Wait for ingestion to complete
print("\n⏳ Waiting for data ingestion...")
max_wait = 300  # 5 minutes
start_time = time.time()

while True:
    elapsed = time.time() - start_time
    if elapsed > max_wait:
        print(f"⚠️ Timeout after {max_wait} seconds. Dataset may still be processing.")
        break
    
    status = client.datasets.get_status(dataset_id)
    
    if status.status == "failed":
        error_msg = status.error_data.message if status.error_data else "Unknown error"
        raise RuntimeError(f"❌ Dataset ingestion failed: {error_msg}")
    
    if status.status in ("ready", "succeeded"):
        print(f"✅ Ingestion complete! Dataset is ready for training.")
        print(f"   Dataset ID: {dataset_id}")
        print(f"   Rows imported: {status.row_count}")
        print(f"   Status: {status.status}")
        break

    print(f"   Status: {status.status} (rows: {status.row_count})...")
    time.sleep(2)

# Save dataset ID for training
with open("dataset_id.txt", "w") as f:
    f.write(dataset_id)

print("\n" + "=" * 60)
print(f"✅ Ready to train!")
print(f"   Dataset ID saved to: dataset_id.txt")
print(f"   Next step: python train_model.py")
