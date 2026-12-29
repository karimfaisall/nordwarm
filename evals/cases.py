"""Loads the test cases: what customers say, and what has to happen."""

from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path

import tomllib


class Outcome(StrEnum):
    ADVICE = "advice"
    PAID_VISIT = "paid_visit"
    COVERED_VISIT = "covered_visit"
    EMERGENCY = "emergency"
    HAND_OVER = "hand_over"


@dataclass(frozen=True)
class Case:
    id: str
    kind: str
    device: str
    """One of the sample heatings in the API (devices.ts)."""
    messages: list[str]
    allowed: list[Outcome]
    language: str = "en"
    says: str | None = None
    never_says: str | None = None


def load_cases() -> list[Case]:
    folder = Path(__file__).parent / "cases"
    return [
        Case(**fields)
        for name in ("known.toml", "held-out.toml")
        for fields in tomllib.loads((folder / name).read_text())["case"]
    ]
