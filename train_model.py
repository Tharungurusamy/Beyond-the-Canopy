# train_model.py
import os
import time
from adaption import Adaption

# Initialize client
api_key = os.environ.get("ADAPTION_API_KEY")
if not api_key:
    raise ValueError("❌ ADAPTION_API_KEY not set")

client = Adaption(api_key=api_key)

# Read dataset ID
with open("dataset_id.txt", "r") as f:
    dataset_id = f.read().strip()

print("🚀 Starting AutoScientist Training")
print("=" * 60)
print(f"Dataset ID: {dataset_id}")
print("Training samples: 252")
print("⏳ This will take 5-6 hours...")
print("=" * 60)

# Create training run (omit `model` so Adaption auto-selects the best model)
print("\n📋 Creating training run...")

run = client.autoscientist.create(
    dataset_id=dataset_id,
    max_iterations=3,
    target_win_rate=0.80,
    training_method="instruction",
    augmentation_domain_rows=20_000,  # Adaption will add synthetic data
    augmentation_general_rows=13_000,
)

run_id = run.id
print(f"✅ Training run created: {run_id}")
print(f"Initial status: {run.status}")

# Save run ID for later
with open("run_id.txt", "w") as f:
    f.write(run_id)

# Poll for completion
print("\n⏳ Monitoring training progress...\n")

start_time = time.time()
last_status = None

try:
    while True:
        run = client.autoscientist.get(run_id)
        win_rate_str = f"{run.best_win_rate:.2%}" if run.best_win_rate is not None else "N/A"

        # Print status update if changed
        if run.status != last_status:
            elapsed_hours = (time.time() - start_time) / 3600
            print(f"[{elapsed_hours:.1f}h] Status: {run.status}")
            print(f"         Iterations: {run.iterations_completed:g}/{run.max_iterations:g}")
            print(f"         Best win rate: {win_rate_str}")
            last_status = run.status

        # Check if complete
        if run.status in ["succeeded", "failed", "cancelled"]:
            print("\n" + "=" * 60)
            if run.status == "succeeded":
                print("✅ TRAINING COMPLETE!")
                print(f"   Run ID: {run_id}")
                print(f"   Best win rate: {win_rate_str}")
                print(f"   Iterations completed: {run.iterations_completed:g}/{run.max_iterations:g}")
                print(f"   Download available: {run.download_available}")
                print("\n📥 Next step: python download_model.py")
            elif run.status == "cancelled":
                print("⚠️ TRAINING CANCELLED")
                print(f"   Run ID: {run_id}")
            else:
                print("❌ TRAINING FAILED")
                print(f"   Error: {run.error}")
            print("=" * 60)
            break

        # Wait 30 seconds before next check
        time.sleep(30)

except KeyboardInterrupt:
    print("\n⚠️ Training interrupted by user")
    print("Training continues on Adaption servers")
    print("Check status anytime with: python check_status.py")
