"""Site definitions and ecological plausibility rules for the 12 Adaption species."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

DEFAULT_SITES: list[dict[str, Any]] = [
    {"name": "Site 1", "altitude_m": 1150, "habitat": "moist deciduous forest"},
    {"name": "Site 2", "altitude_m": 1480, "habitat": "evergreen forest"},
    {"name": "Site 3", "altitude_m": 2100, "habitat": "montane shola forest"},
    {"name": "Site 4", "altitude_m": 1950, "habitat": "montane grassland"},
    {"name": "Site 5", "altitude_m": 920, "habitat": "forest edge and tea"},
    {"name": "Site 6", "altitude_m": 650, "habitat": "riparian woodland"},
]


def resolve_site(site_name: str | None) -> dict[str, Any]:
    if site_name:
        for site in DEFAULT_SITES:
            if site["name"].lower() == site_name.strip().lower():
                return dict(site)
        return {"name": site_name.strip(), "altitude_m": 1400, "habitat": "forest"}
    return dict(DEFAULT_SITES[0])


@dataclass(frozen=True)
class SpeciesProfile:
    min_alt: int
    max_alt: int
    habitats: tuple[str, ...]
    active_hours: tuple[int, int]  # (start_hour, end_hour), wraps if start > end
    months: tuple[int, ...] = tuple(range(1, 13))
    range_note: str = "Recorded across tropical and subtropical Asian forest habitats."


SPECIES_PROFILES: dict[str, SpeciesProfile] = {
    "Great Hornbill": SpeciesProfile(0, 2000, ("evergreen", "moist deciduous", "riparian"), (5, 19)),
    "Asian Pied Hornbill": SpeciesProfile(0, 1400, ("deciduous", "riparian", "edge", "forest"), (5, 19)),
    "Wreathed Hornbill": SpeciesProfile(0, 1800, ("evergreen", "shola", "forest"), (5, 19)),
    "Bengal Tiger": SpeciesProfile(0, 3000, ("deciduous", "evergreen", "grassland", "riparian", "forest"), (17, 8)),
    "Asian Leopard": SpeciesProfile(0, 3500, ("deciduous", "evergreen", "shola", "edge", "grassland", "forest"), (18, 7)),
    "Indian Elephant": SpeciesProfile(0, 2400, ("deciduous", "evergreen", "grassland", "riparian", "forest"), (0, 23)),
    "Indian Peafowl": SpeciesProfile(0, 1500, ("deciduous", "edge", "grassland", "riparian"), (5, 19)),
    "Red Junglefowl": SpeciesProfile(0, 1800, ("deciduous", "evergreen", "edge", "forest"), (5, 18)),
    "Crested Serpent Eagle": SpeciesProfile(0, 2200, ("evergreen", "deciduous", "shola", "riparian", "forest"), (7, 18)),
    "Sambar Deer": SpeciesProfile(0, 3000, ("deciduous", "evergreen", "shola", "grassland", "forest"), (17, 8)),
    "Barking Deer": SpeciesProfile(0, 2500, ("deciduous", "evergreen", "shola", "edge", "forest"), (5, 20)),
    "Asian Wild Dog": SpeciesProfile(0, 3000, ("deciduous", "evergreen", "grassland", "forest"), (5, 19)),
}


def _hour_in_window(hour: int, start: int, end: int) -> bool:
    if start <= end:
        return start <= hour <= end
    return hour >= start or hour <= end


def check_plausibility(species: str, site: dict[str, Any], hour: int, month: int) -> dict[str, Any]:
    """Return the 5 plausibility booleans + notes expected by CanopyIQ."""
    profile = SPECIES_PROFILES.get(species)
    if profile is None:
        return {
            "range": True,
            "altitude": True,
            "habitat": True,
            "season": True,
            "time_of_day": True,
            "notes": "" if species in {"Unknown", "None"} else f"No ecological profile configured for {species}.",
        }

    alt = int(site.get("altitude_m", 1400))
    habitat = str(site.get("habitat", "")).lower()

    altitude_ok = profile.min_alt <= alt <= profile.max_alt
    habitat_ok = any(key in habitat for key in profile.habitats)
    season_ok = month in profile.months
    time_ok = _hour_in_window(hour, profile.active_hours[0], profile.active_hours[1])
    range_ok = True

    issues: list[str] = []
    if not altitude_ok:
        issues.append(f"Typically recorded between {profile.min_alt} and {profile.max_alt} m (site is {alt} m).")
    if not habitat_ok:
        issues.append(f"Habitat '{site.get('habitat')}' is outside its usual preference.")
    if not time_ok:
        issues.append(f"Detections at {hour:02d}:00 are outside its usual activity window.")

    return {
        "range": range_ok,
        "altitude": altitude_ok,
        "habitat": habitat_ok,
        "season": season_ok,
        "time_of_day": time_ok,
        "notes": " ".join(issues) if issues else "",
    }
