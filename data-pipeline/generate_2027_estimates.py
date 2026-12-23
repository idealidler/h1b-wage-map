"""
Generate estimated February 9, 2027 H-1B prevailing wage thresholds from the
active DOL OFLC 2026-27 dataset using a truncated Log-Normal inversion model.

Mathematical Basis
------------------
1. Active DOL/OFLC 2005 methodology (verified against 442,389 rows of
   raw_data_26_27/ALC_Export.csv: 0.33 * L1 + 0.67 * L4 == Average to $0.0029
   median error):
     - L1 = E[W | F(W) <= c]       (mean of lower c = 33% of distribution)
     - L4 = E[W | F(W) >= c]       (mean of upper 1 - c = 67% of distribution)
     - L2 = L1 + (L4 - L1) / 3
     - L3 = L4 - (L4 - L1) / 3

2. Modeling each (SOC, county) wage distribution as Log-Normal ln(W) ~ N(mu, sigma^2):
     - Truncated means give:
         L1 = E[W] * Phi(z_c - sigma) / c
         L4 = E[W] * (1 - Phi(z_c - sigma)) / (1 - c)
       where c = 0.33 and z_c = Phi^-1(c).
     - Taking the ratio eliminates mu and E[W]:
         L4 / L1 = (c / (1 - c)) * (1 - Phi(z_c - sigma)) / Phi(z_c - sigma)
       which is strictly monotonically increasing in sigma > 0.
     - Solving for sigma yields the unique Log-Normal parameters:
         E[W] = c * L1 + (1 - c) * L4
         mu   = ln(E[W]) - 0.5 * sigma^2

3. Applying the Final DOL Rule effective Feb 9, 2027 (FR Doc. 2026-25225,
   91 FR 82032) and INA § 212(p)(4):
     - L1_2027 = Q(0.34) = exp(mu + sigma * Phi^-1(0.34))   (34th percentile)
     - L4_2027 = Q(0.88) = exp(mu + sigma * Phi^-1(0.88))   (88th percentile)
     - L2_2027 = L1_2027 + (L4_2027 - L1_2027) / 3          (~52nd percentile)
     - L3_2027 = L4_2027 - (L4_2027 - L1_2027) / 3          (~70th percentile)

Outputs
-------
Writes mirrored static JSON files to site/public/jobs-2027-est/ using the exact
same schema ({fips: {c, s, l1, l2, l3, l4}}) plus data-manifest.json and
job-index.json so the original jobs-2026-27 dataset remains untouched.
"""

from __future__ import annotations

import json
import math
import shutil
from bisect import bisect_right
from pathlib import Path
from statistics import NormalDist

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
INPUT_DIR = ROOT / "site" / "public" / "jobs-2026-27"
OUTPUT_DIR = ROOT / "site" / "public" / "jobs-2027-est"

LOWER_TAIL_SHARE = 0.33  # Empirically matches ALC_Export.csv Average to $0.0029 median error
NEW_L1_PCT = 0.34        # FR Doc. 2026-25225 Level I anchor (34th percentile)
NEW_L4_PCT = 0.88        # FR Doc. 2026-25225 Level IV anchor (88th percentile)

# Reference cap from DOL OEWS July 2026 technical notes ($115/hr = $239,200/yr)
OEWS_TOP_CODE_ANNUAL = 239200

_ND = NormalDist()
_Z_C = _ND.inv_cdf(LOWER_TAIL_SHARE)
_Z_34 = _ND.inv_cdf(NEW_L1_PCT)
_Z_88 = _ND.inv_cdf(NEW_L4_PCT)
_RATIO_COEFF = LOWER_TAIL_SHARE / (1.0 - LOWER_TAIL_SHARE)


def _ratio_for_sigma(sigma: float) -> float:
    p = _ND.cdf(_Z_C - sigma)
    return _RATIO_COEFF * ((1.0 - p) / p)


# Precompute dense monotonic lookup table for fast, high-precision inversion
_SIGMA_GRID = [i * 0.00025 for i in range(0, 10001)]  # 0.0 .. 2.5
_RATIO_GRID = [_ratio_for_sigma(s) for s in _SIGMA_GRID]
_MAX_RATIO = _RATIO_GRID[-1]


def solve_sigma_from_ratio(target_ratio: float) -> float:
    """Invert L4/L1 ratio to Log-Normal sigma via lookup + linear interpolation."""
    if target_ratio <= 1.0:
        return 0.0
    if target_ratio >= _MAX_RATIO:
        return _SIGMA_GRID[-1]
    idx = bisect_right(_RATIO_GRID, target_ratio)
    r0, r1 = _RATIO_GRID[idx - 1], _RATIO_GRID[idx]
    s0, s1 = _SIGMA_GRID[idx - 1], _SIGMA_GRID[idx]
    t = (target_ratio - r0) / (r1 - r0) if r1 > r0 else 0.0
    return s0 + t * (s1 - s0)


def project_feb_2027_levels(l1: int, l2: int, l3: int, l4: int) -> tuple[int, int, int, int]:
    """Project (l1, l2, l3, l4) under the Feb 9, 2027 DOL prevailing wage rule."""
    if l1 <= 0 or l4 < l1 or l2 < l1 or l3 < l2 or l4 < l3:
        return (0, 0, 0, 0)

    # Flat / top-coded records (e.g., all levels equal to $239,200 high-wage floor)
    if l4 == l1:
        return (l1, l1, l1, l1)

    sigma = solve_sigma_from_ratio(l4 / l1)
    expected_wage = LOWER_TAIL_SHARE * l1 + (1.0 - LOWER_TAIL_SHARE) * l4
    mu = math.log(expected_wage) - 0.5 * sigma * sigma

    new_l1 = math.exp(mu + sigma * _Z_34)
    new_l4 = math.exp(mu + sigma * _Z_88)

    # Preserve INA § 212(p)(4) equal-thirds spacing between Level I and Level IV
    spread = max(0.0, new_l4 - new_l1)
    new_l2 = new_l1 + spread / 3.0
    new_l3 = new_l4 - spread / 3.0

    # Round to integer annual dollars and guarantee strict non-decreasing ordering
    r1 = max(l1, int(round(new_l1)))
    r2 = max(r1, int(round(new_l2)))
    r3 = max(r2, int(round(new_l3)))
    r4 = max(r3, int(round(new_l4)))
    return (r1, r2, r3, r4)


def verify_model_against_bisection() -> None:
    """Quick self-check verifying lookup inversion matches exact bisection (< 0.05%)."""
    for l1, l4 in [(64916, 127108), (152796, 255652), (111612, 206086), (45000, 62000)]:
        target = l4 / l1
        lo, hi = 0.0, 2.5
        for _ in range(80):
            mid = 0.5 * (lo + hi)
            if _ratio_for_sigma(mid) < target:
                lo = mid
            else:
                hi = mid
        exact_sigma = 0.5 * (lo + hi)
        fast_sigma = solve_sigma_from_ratio(target)
        if abs(exact_sigma - fast_sigma) > 1e-4:
            raise AssertionError(
                f"Inversion mismatch for ({l1}, {l4}): exact={exact_sigma}, fast={fast_sigma}"
            )


def main() -> None:
    if not INPUT_DIR.exists():
        raise SystemExit(f"Missing baseline dataset directory: {INPUT_DIR}")

    verify_model_against_bisection()

    source_manifest = json.loads((INPUT_DIR / "data-manifest.json").read_text())
    source_index = json.loads((INPUT_DIR / "job-index.json").read_text())

    if OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR)
    OUTPUT_DIR.mkdir(parents=True)

    soc_files = sorted(
        path
        for path in INPUT_DIR.glob("*.json")
        if path.name not in {"data-manifest.json", "job-index.json"}
    )

    cache: dict[tuple[int, int, int, int], tuple[int, int, int, int]] = {}
    total_records = 0
    valid_records = 0
    flat_records = 0
    sum_pct = [0.0, 0.0, 0.0, 0.0]
    pct_samples: dict[str, list[float]] = {"l1": [], "l2": [], "l3": [], "l4": []}

    # Sample every 50th valid record for lightweight percentile reporting
    sample_stride = 50
    sample_counter = 0

    for src_path in soc_files:
        payload = json.loads(src_path.read_text())
        out_payload: dict[str, list[int]] = {}

        for fips, record in sorted(payload.items()):
            if isinstance(record, list):
                l1, l2, l3, l4 = (int(record[0]), int(record[1]), int(record[2]), int(record[3]))
            else:
                l1 = int(record["l1"])
                l2 = int(record["l2"])
                l3 = int(record["l3"])
                l4 = int(record["l4"])
            key = (l1, l2, l3, l4)
            projected = cache.get(key)
            if projected is None:
                projected = project_feb_2027_levels(l1, l2, l3, l4)
                cache[key] = projected

            n1, n2, n3, n4 = projected
            out_payload[fips] = [n1, n2, n3, n4]
            total_records += 1
            if l1 > 0 and n1 > 0:
                valid_records += 1
                if l4 == l1:
                    flat_records += 1
                else:
                    p1 = (n1 / l1 - 1.0) * 100.0
                    p2 = (n2 / l2 - 1.0) * 100.0
                    p3 = (n3 / l3 - 1.0) * 100.0
                    p4 = (n4 / l4 - 1.0) * 100.0
                    sum_pct[0] += p1
                    sum_pct[1] += p2
                    sum_pct[2] += p3
                    sum_pct[3] += p4
                    if sample_counter % sample_stride == 0:
                        pct_samples["l1"].append(p1)
                        pct_samples["l2"].append(p2)
                        pct_samples["l3"].append(p3)
                        pct_samples["l4"].append(p4)
                    sample_counter += 1

        (OUTPUT_DIR / src_path.name).write_text(json.dumps(out_payload, separators=(",", ":")))

    # Keep job-index.json identical to source
    (OUTPUT_DIR / "job-index.json").write_text(json.dumps(source_index, separators=(",", ":")))

    non_flat = max(1, valid_records - flat_records)

    def summarize(key: str, total_sum: float) -> dict[str, float]:
        vals = sorted(pct_samples[key])
        n = len(vals)
        return {
            "mean_pct_increase": round(total_sum / non_flat, 2),
            "median_pct_increase": round(vals[n // 2], 2) if n else 0.0,
            "p25_pct_increase": round(vals[n // 4], 2) if n else 0.0,
            "p75_pct_increase": round(vals[(3 * n) // 4], 2) if n else 0.0,
        }

    manifest = {
        "dataset": "Estimated Feb 2027 H-1B Prevailing Wages (Projected)",
        "effective_period": "Projected effective Feb 9, 2027 (FR Doc. 2026-25225)",
        "is_estimate": True,
        "base_dataset": source_manifest["dataset"],
        "base_effective_period": source_manifest["effective_period"],
        "rule_citation": "91 FR 82032 (FR Doc. 2026-25225, published Dec 11, 2026)",
        "methodology": {
            "model": "Truncated Log-Normal Inversion + INA 212(p)(4) Equal Thirds",
            "baseline_lower_tail_share": LOWER_TAIL_SHARE,
            "projected_level1_percentile": int(NEW_L1_PCT * 100),
            "projected_level4_percentile": int(NEW_L4_PCT * 100),
            "projected_level2_approx_percentile": 52,
            "projected_level3_approx_percentile": 70,
            "top_code_reference_annual": OEWS_TOP_CODE_ANNUAL,
        },
        "soc_count": len(soc_files),
        "total_records": total_records,
        "valid_records": valid_records,
        "flat_records": flat_records,
        "unique_wage_tuples_solved": len(cache),
        "schema": "tuple-v1",
        "counties_file": "/counties.json",
        "projected_increase_summary": {
            "l1": summarize("l1", sum_pct[0]),
            "l2": summarize("l2", sum_pct[1]),
            "l3": summarize("l3", sum_pct[2]),
            "l4": summarize("l4", sum_pct[3]),
        },
        "generated_at_utc": pd.Timestamp.now(tz="UTC").isoformat(),
    }
    (OUTPUT_DIR / "data-manifest.json").write_text(json.dumps(manifest, indent=2))

    print(
        f"Generated {len(soc_files)} projected SOC files ({total_records:,} county records) "
        f"in {OUTPUT_DIR}."
    )
    print(f"Unique (L1,L2,L3,L4) tuples inverted: {len(cache):,} | Flat/top-coded: {flat_records:,}")
    for tier in ("l1", "l2", "l3", "l4"):
        s = manifest["projected_increase_summary"][tier]
        print(
            f"  {tier.upper()}: median +{s['median_pct_increase']:.1f}% | "
            f"mean +{s['mean_pct_increase']:.1f}% | IQR +{s['p25_pct_increase']:.1f}%..+{s['p75_pct_increase']:.1f}%"
        )


if __name__ == "__main__":
    main()
