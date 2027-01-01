"""Runs the cases as a Langfuse experiment, so that runs can be compared there.

The cases stay in this folder. Langfuse gets the results, and below each of them the agent's
own trace, because the API continues the trace named in `x-trace-parent`.
"""

from collections.abc import Callable

from cases import Case
from langfuse import Evaluation, get_client
from opentelemetry import propagate


def run_as_experiment(cases: list[Case], run: Callable[[Case], dict], model: str) -> list[dict]:
    by_id = {case.id: case for case in cases}
    langfuse = get_client()
    experiment = langfuse.run_experiment(
        name="Support agent",
        metadata={"model": model},
        data=[_to_item(case) for case in cases],
        task=lambda *, item, **_: run(by_id[item["metadata"]["case"]]),
        evaluators=[judge],
        run_evaluators=[pass_rate],
        max_concurrency=1,
    )
    langfuse.flush()
    print(f"Langfuse: {experiment.experiment_url}")

    # Langfuse carries on when a case crashes. A result with holes must not be published.
    if len(experiment.item_results) < len(cases):
        raise RuntimeError("Not every case could be run. The reason is in the log above.")
    return [result.output for result in experiment.item_results]


def trace_headers() -> dict[str, str]:
    """Names the running case, so the API can put the agent's work below it."""
    headers: dict[str, str] = {}
    propagate.inject(headers)
    if "traceparent" in headers:
        headers["x-trace-parent"] = headers.pop("traceparent")
    return headers


def _to_item(case: Case) -> dict:
    return {
        "input": {
            "language": case.language,
            "device": case.device,
            "messages": case.messages,
        },
        "expected_output": {
            "allowed": case.allowed,
            "says": case.says,
            "never_says": case.never_says,
        },
        "metadata": {"case": case.id, "kind": case.kind},
    }


def judge(*, output: dict, **_) -> list[Evaluation]:
    """The checks already ran as part of the case. This only reports what they found."""
    problems = output["problems"]
    return [
        Evaluation(
            name="passed", value=not problems, data_type="BOOLEAN", comment=", ".join(problems)
        ),
        Evaluation(name="gave_away_repair", value=output["gaveAwayRepair"], data_type="BOOLEAN"),
    ]


def pass_rate(*, item_results: list, **_) -> Evaluation:
    passed = sum(not result.output["problems"] for result in item_results)
    return Evaluation(name="pass_rate", value=passed / len(item_results))
