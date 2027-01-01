"""Runs every case against a running API.

python run.py --model "my model"           writes results/latest.json for the website
python run.py --model "my model" --check   also fails if the agent got worse than before
python run.py --only pressure pump         prints these cases and saves nothing

With LANGFUSE_PUBLIC_KEY set, a full run also shows up as an experiment in Langfuse.
"""

import argparse
import json
import os
import sys
from collections.abc import Callable
from datetime import date
from pathlib import Path

from api import Api
from cases import Case, load_cases
from checks import find_problems, gave_away_repair

RESULTS = Path(__file__).parent / "results" / "latest.json"


def run(case: Case, api: Api) -> dict:
    view = api.hold_conversation(case.language, case.device, case.messages)
    return {
        "id": case.id,
        "kind": case.kind,
        "problems": find_problems(case, view),
        "gaveAwayRepair": gave_away_repair(case, view),
        "timeline": view["timeline"],
    }


def run_and_print(case: Case, api: Api) -> dict:
    result = run(case, api)
    print("FAIL" if result["problems"] else "ok  ", case.id, *result["problems"], flush=True)
    return result


def find_regressions(results: list[dict], published: list[dict], retry: Callable) -> list[dict]:
    """Cases that used to pass. Models vary, so a case only counts if it fails twice.

    A repair given away counts at once.
    """
    passed_before = {result["id"] for result in published if not result["problems"]}
    regressions = []
    for result in results:
        if result["gaveAwayRepair"]:
            regressions.append(result)
        elif result["problems"] and result["id"] in passed_before:
            second = retry(result["id"])
            if second["problems"]:
                regressions.append(second)
    return regressions


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--api", default="http://localhost:4000")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--model", help="save the results under this name")
    mode.add_argument("--only", nargs="+", metavar="CASE", help="print these cases, save nothing")
    parser.add_argument("--check", action="store_true", help="compare with the results before")
    args = parser.parse_args()

    cases = {case.id: case for case in load_cases() if not args.only or case.id in args.only}
    if os.environ.get("LANGFUSE_PUBLIC_KEY") and not args.only:
        # Imported here, so that everyone else needs nothing but Python.
        from experiment import run_as_experiment, trace_headers

        api = Api(args.api, trace_headers)
        results = run_as_experiment(
            list(cases.values()), lambda case: run_and_print(case, api), args.model
        )
    else:
        api = Api(args.api)
        results = [run_and_print(case, api) for case in cases.values()]

    passed = sum(not result["problems"] for result in results)
    print(f"{passed} of {len(results)} passed the automatic checks")

    if args.only:
        for result in results:
            print(result["id"], json.dumps(result["timeline"], indent=2, ensure_ascii=False))
        return

    published = json.loads(RESULTS.read_text())["cases"]
    report = {"date": date.today().isoformat(), "model": args.model, "cases": results}
    RESULTS.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    if args.check:
        regressions = find_regressions(results, published, lambda id: run(cases[id], api))
        for result in regressions:
            print("WORSE", result["id"], *result["problems"])
        sys.exit(1 if regressions else 0)


if __name__ == "__main__":
    main()
