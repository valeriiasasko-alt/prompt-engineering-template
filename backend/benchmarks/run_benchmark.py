#!/usr/bin/env python3
"""Run SmartChef recipe-generation cases against the local backend."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

SCRIPT_DIR = Path(__file__).resolve().parent
REPOSITORY_ROOT = SCRIPT_DIR.parents[1]
DATASET_PATH = SCRIPT_DIR / "golden_dataset.json"
OUTPUT_EVALUATOR_PATH = (
    REPOSITORY_ROOT / ".agents" / "skills" / "backend" / "scripts" / "eval_prompt.js"
)


def parse_json(raw: bytes) -> dict[str, Any]:
    try:
        value = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError(f"Backend returned invalid JSON: {error}") from error
    if not isinstance(value, dict):
        raise TypeError("Backend response must be a JSON object")
    return value


def post_generation(
    endpoint: str,
    payload: dict[str, Any],
    timeout: float,
) -> tuple[int, dict[str, Any]]:
    request = Request(
        endpoint,
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=timeout) as response:
            return response.status, parse_json(response.read())
    except HTTPError as error:
        return error.code, parse_json(error.read())
    except (TimeoutError, URLError) as error:
        raise RuntimeError(f"Backend request failed: {error}") from error


def evaluate_generated_output(
    recipes: dict[str, Any],
    node_executable: str,
) -> list[str]:
    try:
        result = subprocess.run(
            [node_executable, str(OUTPUT_EVALUATOR_PATH), "--stdin"],
            input=json.dumps(recipes, ensure_ascii=False),
            capture_output=True,
            check=False,
            encoding="utf-8",
            timeout=15,
        )
    except subprocess.TimeoutExpired:
        return ["SmartChef output evaluation exceeded 15 seconds"]
    if result.returncode == 0:
        return []

    details = [line.strip() for line in (result.stdout + result.stderr).splitlines()]
    return [line for line in details if line]


def evaluate_case(
    case: dict[str, Any],
    endpoint: str,
    timeout: float,
    node_executable: str,
) -> list[str]:
    case_id = str(case.get("id", "unnamed"))
    expected_status = case.get("expected_status")
    try:
        status_code, response = post_generation(endpoint, case["request"], timeout)
    except (KeyError, RuntimeError, TypeError, ValueError) as error:
        return [f"{case_id}: {error}"]

    if status_code != expected_status:
        detail = response.get("detail", "no error detail")
        message = (
            f"{case_id}: expected HTTP {expected_status}, received "
            f"HTTP {status_code} ({detail})"
        )
        return [message]

    if status_code != 200:
        detail = response.get("detail")
        searchable_error = str(detail).casefold()
        missing = [
            keyword
            for keyword in case.get("expected_error_keywords", [])
            if keyword.casefold() not in searchable_error
        ]
        if missing:
            message = (
                f"{case_id}: rejection did not mention expected terms: "
                f"{', '.join(missing)}"
            )
            return [message]
        return []

    recipes = response.get("recipes")
    if not isinstance(recipes, list):
        return [f"{case_id}: response is missing the recipes array"]

    issues: list[str] = []
    expected_diet = case["request"]["diet_type"]
    wrong_diets = []
    for recipe in recipes:
        if not isinstance(recipe, dict):
            wrong_diets.append("invalid recipe object")
        elif recipe.get("diet_type") != expected_diet:
            wrong_diets.append(str(recipe.get("diet_type")))
    if wrong_diets:
        issues.append(
            f"expected every recipe diet_type to be {expected_diet!r}, "
            f"received {', '.join(wrong_diets)}"
        )

    recipe_text = json.dumps(response, ensure_ascii=False).casefold()
    for alternatives in case.get("expected_keyword_groups", []):
        if not any(keyword.casefold() in recipe_text for keyword in alternatives):
            issues.append(
                "missing expected keyword (one of: " + ", ".join(alternatives) + ")"
            )

    if not issues:
        issues.extend(evaluate_generated_output(response, node_executable))
    return [f"{case_id}: {issue}" for issue in issues]


def load_dataset() -> list[dict[str, Any]]:
    try:
        dataset = json.loads(DATASET_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError(f"Unable to load benchmark dataset: {error}") from error
    if not isinstance(dataset, list) or not all(
        isinstance(case, dict) for case in dataset
    ):
        raise ValueError("Benchmark dataset must be a JSON array of case objects")
    return dataset


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--base-url",
        default="http://127.0.0.1:8001",
        help="Backend base URL (default: http://127.0.0.1:8001)",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=40.0,
        help="Request timeout in seconds (default: 40)",
    )
    args = parser.parse_args()
    if args.timeout <= 0:
        parser.error("--timeout must be greater than zero")

    node_executable = shutil.which("node")
    if node_executable is None or not OUTPUT_EVALUATOR_PATH.is_file():
        print(
            "The SmartChef output evaluator or Node.js runtime is unavailable.",
            file=sys.stderr,
        )
        return 2

    try:
        cases = load_dataset()
    except ValueError as error:
        print(error, file=sys.stderr)
        return 2

    endpoint = f"{args.base_url.rstrip('/')}/api/recipes/generate"
    failures: list[str] = []
    passed = 0
    print(f"SmartChef recipe benchmark: {len(cases)} cases")
    print(f"Endpoint: {endpoint}")

    for case in cases:
        issues = evaluate_case(case, endpoint, args.timeout, node_executable)
        if issues:
            print(f"[FAIL] {case.get('id', 'unnamed')}")
            for issue in issues:
                print(f"  - {issue}")
            failures.extend(issues)
        else:
            passed += 1
            print(f"[PASS] {case.get('id', 'unnamed')}")

    total = len(cases)
    percentage = passed / total * 100 if total else 0
    print(
        f"\nSummary: {passed}/{total} passed ({percentage:.0f}%), {len(failures)} failed"
    )
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
