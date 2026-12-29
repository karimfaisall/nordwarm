"""Runs every case against a running API and writes results/latest.json for the website.

python run.py --api http://localhost:4000 --model "Gemma 4 26B"
"""

import argparse
import json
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


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api", default="http://localhost:4000")
    parser.add_argument("--model", required=True, help="shown next to the results")
    parser.add_argument("--only", nargs="*", help="case ids; prints without saving")
    args = parser.parse_args()

    selected = [case for case in load_cases() if not args.only or case.id in args.only]
    api = Api(args.api)
    results = []
    for case in selected:
        result = run(case, api)
        results.append(result)
        print("FAIL" if result["problems"] else "ok  ", case.id, *result["problems"], flush=True)
        if args.only:
            print(json.dumps(result["timeline"], indent=2, ensure_ascii=False))

    passed = sum(not result["problems"] for result in results)
    print(f"{passed} of {len(results)} passed the automatic checks")
    if not args.only:
        report = {"date": date.today().isoformat(), "model": args.model, "cases": results}
        RESULTS.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
