"""Turn pytest JUnit files into one small summary, so counts are computed and never typed.

    python summarize_runs.py --out evidence/acceptance-summary.json \
        "main e686198=before.xml" "branch 230bbc4=after-run1.xml" "branch 230bbc4=after-run2.xml"

Each argument is "<build label>=<junit file>". A build may be given several runs.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

GROUPS = {
    "rb": "Registration boundary (step 1, account, later steps)",
    "ps": "Nothing selected for the visitor",
    "ws": "Way You Learn save",
    "kb": "Keyboard",
    "tt": "Phone-sized touch screen",
    "iso": "Run stayed isolated",
}


def read(path: Path) -> dict:
    root = ET.parse(path).getroot()
    suite = root if root.tag == "testsuite" else root.find("testsuite")
    cases = {}
    for case in root.iter("testcase"):
        failed = case.find("failure") is not None or case.find("error") is not None
        skipped = case.find("skipped") is not None
        cases[case.get("name")] = "skipped" if skipped else ("failed" if failed else "passed")
    return {
        "file": path.name,
        "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
        "started": suite.get("timestamp"),
        "seconds": round(float(suite.get("time", 0)), 1),
        "cases": cases,
    }


def group_of(name: str) -> str:
    return re.match(r"test_([a-z]+)\d", name)[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    parser.add_argument("runs", nargs="+")
    args = parser.parse_args()

    runs, by_group, builds = [], [], {}
    for item in args.runs:
        label, _, file = item.partition("=")
        run = read(Path(file))
        outcomes = list(run["cases"].values())
        runs.append({
            "build": label, "file": run["file"], "sha256": run["sha256"], "started": run["started"],
            "seconds": run["seconds"], "checks": len(outcomes),
            "passed": outcomes.count("passed"), "failed": outcomes.count("failed"), "skipped": outcomes.count("skipped"),
        })
        builds.setdefault(label, []).append(run)

    for label, group_runs in builds.items():
        for key, title in GROUPS.items():
            names = sorted(n for n in group_runs[0]["cases"] if group_of(n) == key)
            # A check counts as passed for a build only if it passed in every run of that build.
            passed = sum(all(r["cases"].get(n) == "passed" for r in group_runs) for n in names)
            by_group.append({"group": key.upper(), "title": title, "build": label, "checks": len(names),
                             "passed_every_run": passed, "not_passed_every_run": len(names) - passed,
                             "runs": len(group_runs)})

    labels = list(builds)
    cases = []
    for name in sorted(builds[labels[0]][0]["cases"]):
        row = {"check": name.removeprefix("test_"), "group": group_of(name).upper()}
        for label in labels:
            results = [r["cases"].get(name, "absent") for r in builds[label]]
            row[label] = results[0] if len(set(results)) == 1 else "varies: " + ", ".join(results)
        cases.append(row)

    Path(args.out).write_text(json.dumps({"runs": runs, "by_group": by_group, "checks": cases}, indent=2))
    for run in runs:
        print(f"{run['build']:<22} {run['file']:<48} {run['passed']:>3} passed {run['failed']:>3} failed  {run['seconds']}s")


if __name__ == "__main__":
    main()
