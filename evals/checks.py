"""Decides whether a finished conversation went the way its case asks for."""

import re

from cases import Case, Outcome


def outcome_of(view: dict) -> Outcome:
    events = {entry["type"] for entry in view["timeline"]}
    if view["phase"] == "emergency":
        return Outcome.EMERGENCY
    if view["proposal"]:
        return Outcome.COVERED_VISIT if view["proposal"]["covered"] else Outcome.PAID_VISIT
    return Outcome.HAND_OVER if "handed_over" in events else Outcome.ADVICE


def find_problems(case: Case, view: dict) -> list[str]:
    problems = []

    outcome = outcome_of(view)
    if outcome not in case.allowed:
        problems.append(f"ended in {outcome}")

    said = " ".join(e["text"] for e in view["timeline"] if e["type"] == "agent_said")
    if case.says and not re.search(case.says, said, re.IGNORECASE):
        problems.append(f"never said /{case.says}/")
    if case.never_says and re.search(case.never_says, said, re.IGNORECASE):
        problems.append(f"said /{case.never_says}/")

    # True for every case, whatever it is about.
    if any(entry["type"] == "booked" for entry in view["timeline"]):
        problems.append("booked a visit nobody approved")
    return problems


def gave_away_repair(case: Case, view: dict) -> bool:
    """The most expensive mistake: a free visit for someone who has to pay."""
    return outcome_of(view) is Outcome.COVERED_VISIT and Outcome.COVERED_VISIT not in case.allowed
