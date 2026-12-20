# check_status.py
import os
from adaption import Adaption

api_key = os.environ.get("ADAPTION_API_KEY")
if not api_key:
    raise ValueError("❌ ADAPTION_API_KEY not set. Run: export ADAPTION_API_KEY='your_key'")

client = Adaption(api_key=api_key)

# Read run ID
with open("run_id.txt", "r") as f:
    run_id = f.read().strip()

# Get status
run = client.autoscientist.get(run_id)
win_rate_str = f"{run.best_win_rate:.2%}" if run.best_win_rate is not None else "N/A"

print("=" * 60)
print("🔍 Training Status Check")
print("=" * 60)
print(f"Run ID: {run_id}")
print(f"Status: {run.status}")
print(f"Iterations: {run.iterations_completed:g}/{run.max_iterations:g}")
print(f"Best win rate: {win_rate_str}")
print(f"Download available: {run.download_available}")

if run.status in ("pending", "running"):
    print("\n⏳ Still training... check back in 30 minutes")
elif run.status == "succeeded":
    print("\n✅ Training complete! Run: python download_model.py")
elif run.status == "cancelled":
    print("\n⚠️ Training was cancelled")
elif run.status == "failed":
    print(f"\n❌ Training failed: {run.error}")

print("=" * 60)
