#!/usr/bin/env python3
"""Compile per-site listing research results into a markdown table + CSV.

Usage:
    python3 compile_report.py <results.json> <output.csv>

results.json is a list of objects:
    {"site": str, "network": str, "outcome": "listed"|"not_found"|"unable_to_verify",
     "url": str, "phone": str, "status": str, "notes": str}
"""
import csv
import json
import sys

OUTCOME_LABELS = {
    "listed": "Listed",
    "not_found": "Not found",
    "unable_to_verify": "Unable to verify",
}

FIELDS = ["site", "network", "outcome", "url", "phone", "status", "notes"]


def load_results(path):
    with open(path) as f:
        results = json.load(f)
    for row in results:
        for field in FIELDS:
            row.setdefault(field, "")
    return results


def print_markdown_table(results):
    header = ["Site", "Network", "Result", "URL", "Phone", "Status", "Notes"]
    print("| " + " | ".join(header) + " |")
    print("|" + "|".join(["---"] * len(header)) + "|")
    for row in results:
        outcome_label = OUTCOME_LABELS.get(row["outcome"], row["outcome"])
        cells = [
            row["site"],
            row["network"],
            outcome_label,
            row["url"] or "—",
            row["phone"] or "—",
            row["status"] or "—",
            row["notes"] or "—",
        ]
        print("| " + " | ".join(str(c).replace("|", "\\|") for c in cells) + " |")

    listed = sum(1 for r in results if r["outcome"] == "listed")
    not_found = sum(1 for r in results if r["outcome"] == "not_found")
    unable = sum(1 for r in results if r["outcome"] == "unable_to_verify")
    print(
        f"\n**Summary:** Listed on {listed}/{len(results)} sites, "
        f"not found on {not_found}, unable to verify {unable}."
    )


def write_csv(results, out_path):
    with open(out_path, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        for row in results:
            writer.writerow({k: row.get(k, "") for k in FIELDS})


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    results_path, out_csv = sys.argv[1], sys.argv[2]
    results = load_results(results_path)
    print_markdown_table(results)
    write_csv(results, out_csv)
    print(f"\nCSV written to {out_csv}", file=sys.stderr)


if __name__ == "__main__":
    main()
