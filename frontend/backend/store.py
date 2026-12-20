"""SQLite persistence for observations, clusters, stats, and evaluation metrics."""

from __future__ import annotations

import json
import math
import sqlite3
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Any

from . import config

OUTCOMES = ("known", "unknown_biological", "uncertain", "implausible", "noise")
VALID_REVIEWS = {"unreviewed", "confirmed", "new_sonotype", "noise", "needs_expert"}


class Store:
    def __init__(self, db_path: Path = config.DB_PATH) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS observations (
                    id TEXT PRIMARY KEY,
                    timestamp TEXT NOT NULL,
                    site_name TEXT NOT NULL,
                    outcome TEXT NOT NULL,
                    review_status TEXT NOT NULL,
                    priority_score REAL NOT NULL,
                    cluster_id TEXT,
                    payload TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS feature_vectors (
                    observation_id TEXT PRIMARY KEY,
                    vector TEXT NOT NULL,
                    FOREIGN KEY (observation_id) REFERENCES observations(id) ON DELETE CASCADE
                )
                """
            )

    def next_observation_id(self) -> str:
        with self._connect() as conn:
            rows = conn.execute("SELECT id FROM observations").fetchall()
        max_num = 0
        for row in rows:
            raw = str(row["id"])
            if raw.startswith("obs_") and raw[4:].isdigit():
                max_num = max(max_num, int(raw[4:]))
        return f"obs_{max_num + 1:04d}"

    def save_observation(self, obs: dict[str, Any], vector: list[float] | None = None) -> dict[str, Any]:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO observations
                    (id, timestamp, site_name, outcome, review_status, priority_score, cluster_id, payload)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    obs["id"],
                    obs["timestamp"],
                    obs["site"]["name"],
                    obs["fused"]["outcome"],
                    obs["review_status"],
                    float(obs["priority_score"]),
                    obs.get("cluster_id"),
                    json.dumps(obs),
                ),
            )
            if vector is not None:
                conn.execute(
                    "INSERT OR REPLACE INTO feature_vectors (observation_id, vector) VALUES (?, ?)",
                    (obs["id"], json.dumps(vector)),
                )
        return obs

    def list_observations(self) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute("SELECT payload FROM observations ORDER BY timestamp DESC").fetchall()
        return [json.loads(row["payload"]) for row in rows]

    def get_observation(self, obs_id: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute("SELECT payload FROM observations WHERE id = ?", (obs_id,)).fetchone()
        return json.loads(row["payload"]) if row else None

    def update_review(self, obs_id: str, review_status: str) -> dict[str, Any] | None:
        if review_status not in VALID_REVIEWS:
            raise ValueError(f"Unsupported review_status: {review_status}")
        obs = self.get_observation(obs_id)
        if obs is None:
            return None
        obs["review_status"] = review_status
        with self._connect() as conn:
            conn.execute(
                "UPDATE observations SET review_status = ?, payload = ? WHERE id = ?",
                (review_status, json.dumps(obs), obs_id),
            )
        return obs

    def assign_cluster(self, obs_id: str, vector: list[float]) -> str:
        """Assign an unknown_biological observation to the nearest existing cluster or create a new one."""
        clusters = self.list_clusters(include_members=True)
        with self._connect() as conn:
            vec_rows = conn.execute("SELECT observation_id, vector FROM feature_vectors").fetchall()
        vectors = {row["observation_id"]: json.loads(row["vector"]) for row in vec_rows}

        best_cluster_id: str | None = None
        best_dist = float("inf")
        for cluster in clusters:
            member_vecs = [vectors[m["id"]] for m in cluster["members"] if m["id"] in vectors]
            if not member_vecs:
                continue
            centroid = [sum(col) / len(member_vecs) for col in zip(*member_vecs)]
            norm_sq = sum(((a - b) / (abs(b) + 1.0)) ** 2 for a, b in zip(vector, centroid))
            dist = math.sqrt(norm_sq / max(len(vector), 1))
            if dist < best_dist:
                best_dist = dist
                best_cluster_id = cluster["id"]

        if best_cluster_id is not None and best_dist <= 0.65:
            return best_cluster_id
        return f"U-{len(clusters) + 1:02d}"

    def list_clusters(self, include_members: bool = False) -> list[dict[str, Any]]:
        grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for obs in self.list_observations():
            cid = obs.get("cluster_id")
            if cid:
                grouped[str(cid)].append(obs)

        clusters: list[dict[str, Any]] = []
        for idx, (cid, members) in enumerate(sorted(grouped.items())):
            times = sorted(m["timestamp"] for m in members)
            sites = sorted({m["site"]["name"] for m in members})
            mean_novelty = round(sum(float(m["novelty_distance"]) for m in members) / len(members), 2)
            max_priority = round(max(float(m["priority_score"]) for m in members), 2)

            # Deterministic 2D scatter coordinates around a golden-angle cluster center.
            base_angle = idx * 1.25
            cx = round(math.cos(base_angle) * 3.4, 2)
            cy = round(math.sin(base_angle) * 3.0, 2)
            points = []
            for p_idx, member in enumerate(members):
                angle = p_idx * 2.39996
                radius = 0.4 * math.sqrt(p_idx + 0.5)
                points.append(
                    {
                        "observation_id": member["id"],
                        "x": round(cx + radius * math.cos(angle), 2),
                        "y": round(cy + radius * math.sin(angle), 2),
                    }
                )

            item: dict[str, Any] = {
                "id": cid,
                "label": f"Unknown call group {cid}",
                "description": (
                    f"Grouped unrecognized biological calls recorded across {', '.join(sites)}. "
                    f"Review member spectrograms to confirm whether they represent a distinct sonotype."
                ),
                "size": len(members),
                "mean_novelty_distance": mean_novelty,
                "priority_score": max_priority,
                "first_seen": times[0],
                "last_seen": times[-1],
                "sites": sites,
                "points": points,
            }
            if include_members:
                item["members"] = members
            clusters.append(item)
        return clusters

    def get_cluster(self, cluster_id: str) -> dict[str, Any] | None:
        for cluster in self.list_clusters(include_members=True):
            if cluster["id"] == cluster_id:
                return cluster
        return None

    def compute_stats(self) -> dict[str, Any]:
        observations = self.list_observations()
        by_outcome = {k: 0 for k in OUTCOMES}
        known_species: set[str] = set()
        cluster_ids: set[str] = set()
        by_day_map: dict[str, dict[str, int]] = defaultdict(lambda: {k: 0 for k in OUTCOMES})
        by_site_map: dict[str, dict[str, int]] = defaultdict(lambda: {k: 0 for k in OUTCOMES})
        queue_count = 0

        for obs in observations:
            outcome = obs["fused"]["outcome"]
            by_outcome[outcome] = by_outcome.get(outcome, 0) + 1
            if outcome == "known":
                known_species.add(obs["fused"]["species"])
            if obs.get("cluster_id"):
                cluster_ids.add(obs["cluster_id"])
            if obs["review_status"] == "unreviewed" and obs["field_scientist"]["priority"] in {"medium", "high"}:
                queue_count += 1
            day = obs["timestamp"][:10]
            by_day_map[day][outcome] += 1
            by_site_map[obs["site"]["name"]][outcome] += 1

        by_day = [{"date": day, **by_day_map[day]} for day in sorted(by_day_map)]
        by_site = [{"site": site, **by_site_map[site]} for site in sorted(by_site_map)]

        return {
            "total_observations": len(observations),
            "by_outcome": by_outcome,
            "species_count": len(known_species),
            "cluster_count": len(cluster_ids),
            "queue_count": queue_count,
            "by_day": by_day,
            "by_site": by_site,
        }

    def get_metrics(self, model_version: str, species_list: list[str]) -> dict[str, Any]:
        metrics_file = config.DATA_DIR / "metrics.json"
        if metrics_file.exists():
            return json.loads(metrics_file.read_text(encoding="utf-8"))

        # Honest empty/baseline payload until a holdout evaluation writes backend/data/metrics.json.
        return {
            "model_version": model_version,
            "evaluated_at": datetime.now().replace(microsecond=0).isoformat(),
            "test_size": 0,
            "accuracy": 0.0,
            "macro_f1": 0.0,
            "unknown_recall": 0.0,
            "false_discovery_rate": 0.0,
            "per_species": [
                {"species": name, "precision": 0.0, "recall": 0.0, "f1": 0.0, "support": 0}
                for name in species_list
            ],
            "confusion": {
                "labels": list(OUTCOMES),
                "matrix": [[0] * len(OUTCOMES) for _ in OUTCOMES],
            },
            "calibration": [],
        }
