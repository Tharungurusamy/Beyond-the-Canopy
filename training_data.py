# generate_training_data.py
import csv
import random
import numpy as np
from datetime import datetime, timedelta

# Define species for Mission 02
SPECIES = [
    "Great Hornbill", "Asian Pied Hornbill", "Wreathed Hornbill",
    "Bengal Tiger", "Asian Leopard", "Indian Elephant",
    "Indian Peafowl", "Red Junglefowl", "Crested Serpent Eagle",
    "Sloth Bear", "Clouded Leopard", "Sambar Deer",
    "Asian Wild Dog", "Gaur", "Barking Deer"
]

HABITATS = ["tropical_forest", "temperate_forest", "grassland", "wetland", "urban", "mountain"]
TIMES = ["dawn", "morning", "afternoon", "dusk", "night"]
WEATHER = ["clear", "cloudy", "rainy", "foggy"]

def generate_audio_features():
    """Generate realistic audio feature vector (simulating spectrogram + MFCC)"""
    # 13 MFCC coefficients + energy + zero crossing rate
    features = {
        "mfcc_mean": np.random.uniform(0, 100),
        "mfcc_std": np.random.uniform(0, 50),
        "energy": np.random.uniform(0, 1),
        "zero_crossing_rate": np.random.uniform(0, 0.5),
        "spectral_centroid": np.random.uniform(0, 8000),
        "spectral_rolloff": np.random.uniform(0, 8000),
        "chroma_mean": np.random.uniform(0, 1),
    }
    return features

def generate_image_features():
    """Generate realistic image feature vector (simulating visual embeddings)"""
    # Simulating 128-dim visual embedding
    features = {
        "brightness": np.random.uniform(0, 1),
        "contrast": np.random.uniform(0, 1),
        "edge_density": np.random.uniform(0, 1),
        "color_variance": np.random.uniform(0, 1),
        "object_size": np.random.uniform(0, 1),
    }
    return features

def generate_training_sample():
    """Generate one training sample"""
    
    # Decide: known species or unknown?
    is_unknown = random.random() < 0.15  # 15% unknown samples
    
    # Generate features
    audio_features = generate_audio_features()
    image_features = generate_image_features()
    
    habitat = random.choice(HABITATS)
    time_of_day = random.choice(TIMES)
    weather = random.choice(WEATHER)
    
    # Generate prompt (input)
    prompt = f"Audio: MFCC_mean={audio_features['mfcc_mean']:.2f}, Energy={audio_features['energy']:.2f}, Spectral_centroid={audio_features['spectral_centroid']:.0f}. Image: Brightness={image_features['brightness']:.2f}, Contrast={image_features['contrast']:.2f}, Object_size={image_features['object_size']:.2f}. Metadata: Habitat={habitat}, Time={time_of_day}, Weather={weather}."
    
    # Generate completion (output)
    if is_unknown:
        # Unknown species
        confidence = random.uniform(0.3, 0.6)
        completion = f"Species: UNKNOWN, Confidence: {confidence:.2f}, Unknown: True, Explanation: Low confidence prediction. Requires expert review."
    else:
        # Known species
        species = random.choice(SPECIES)
        confidence = random.uniform(0.75, 0.99)
        completion = f"Species: {species}, Confidence: {confidence:.2f}, Unknown: False, Explanation: High confidence match for {species} based on acoustic and visual features."
    
    return prompt, completion

def generate_dataset(num_samples=500):
    """Generate full training dataset"""
    print(f"🔄 Generating {num_samples} synthetic training samples...")
    
    rows = []
    for i in range(num_samples):
        prompt, completion = generate_training_sample()
        rows.append({"prompt": prompt, "completion": completion})
        
        if (i + 1) % 100 == 0:
            print(f"  Generated {i + 1}/{num_samples} samples...")
    
    # Write to CSV
    csv_file = "biodiversity_training_data.csv"
    with open(csv_file, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=["prompt", "completion"])
        writer.writeheader()
        writer.writerows(rows)
    
    print(f"✅ Dataset saved to {csv_file}")
    print(f"   Total rows: {len(rows)}")
    print(f"\nFirst 3 samples:")
    for i, row in enumerate(rows[:3]):
        print(f"\n--- Sample {i+1} ---")
        print(f"Prompt: {row['prompt']}")
        print(f"Completion: {row['completion']}")
    
    return csv_file

if __name__ == "__main__":
    csv_file = generate_dataset(num_samples=500)
    print(f"\n🎯 Ready to upload: {csv_file}")