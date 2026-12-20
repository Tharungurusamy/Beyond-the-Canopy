# augment_dataset.py
import csv
import random
import numpy as np

# Read real data
real_data = []
with open("biodiversity_training_data.csv", "r") as f:
    reader = csv.DictReader(f)
    real_data = list(reader)

print(f"📊 Real samples: {len(real_data)}")

# Species list
SPECIES = [
    "Great Hornbill", "Asian Pied Hornbill", "Wreathed Hornbill",
    "Bengal Tiger", "Asian Leopard", "Indian Elephant",
    "Indian Peafowl", "Red Junglefowl", "Crested Serpent Eagle",
    "Sloth Bear", "Clouded Leopard", "Sambar Deer",
    "Asian Wild Dog", "Gaur", "Barking Deer"
]

def generate_synthetic_sample():
    """Generate synthetic audio features"""
    mfcc_mean = np.random.uniform(20, 80)
    energy = np.random.uniform(0.3, 1.0)
    zcr = np.random.uniform(0.01, 0.05)
    spec_centroid = np.random.uniform(1000, 7000)
    spec_rolloff = np.random.uniform(2000, 8000)
    chroma = np.random.uniform(0.2, 1.0)
    tempogram = np.random.uniform(0.3, 1.0)
    
    species = random.choice(SPECIES)
    is_unknown = random.random() < 0.1  # 10% unknown
    
    prompt = f"Audio features: MFCC_mean={mfcc_mean:.2f}, Energy={energy:.2f}, ZCR={zcr:.4f}, Spectral_centroid={spec_centroid:.0f}, Spectral_rolloff={spec_rolloff:.0f}, Chroma={chroma:.2f}, Tempogram={tempogram:.2f}. Source: Synthetic recording."
    
    if is_unknown:
        confidence = random.uniform(0.3, 0.6)
        completion = f"Species: UNKNOWN, Confidence: {confidence:.2f}, Unknown: True, Explanation: Low confidence prediction. Requires expert review."
    else:
        confidence = random.uniform(0.75, 0.99)
        completion = f"Species: {species}, Confidence: {confidence:.2f}, Unknown: False, Explanation: High confidence match for {species}."
    
    return {"prompt": prompt, "completion": completion}

# Generate synthetic data
target_total = 500
synthetic_needed = max(0, target_total - len(real_data))

print(f"🎨 Generating {synthetic_needed} synthetic samples...")

augmented_data = real_data.copy()
for _ in range(synthetic_needed):
    augmented_data.append(generate_synthetic_sample())

print(f"✅ Total samples: {len(augmented_data)}")

# Save augmented dataset
csv_file = "biodiversity_training_data_augmented.csv"
with open(csv_file, "w", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=["prompt", "completion"])
    writer.writeheader()
    writer.writerows(augmented_data)

print(f"✅ Saved to {csv_file}")
