import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
COUNTIES_PATH = ROOT / "site" / "public" / "counties.json"
DATA_DIR = ROOT / "site" / "public" / "jobs-2026-27"
EST_DATA_DIR = ROOT / "site" / "public" / "jobs-2027-est"
REQUIRED_FIELDS = {"c", "s", "l1", "l2", "l3", "l4"}


def extract_levels(record: object, context: str) -> list[int]:
    if isinstance(record, list):
        if len(record) != 4:
            raise SystemExit(f"Invalid tuple length in {context}")
        levels = record
    elif isinstance(record, dict) and REQUIRED_FIELDS.issubset(record):
        levels = [record[field] for field in ("l1", "l2", "l3", "l4")]
    else:
        raise SystemExit(f"Invalid wage record format in {context}")

    if any(not isinstance(level, int) or level < 0 for level in levels):
        raise SystemExit(f"Invalid wage values in {context}")
    if levels != sorted(levels):
        raise SystemExit(f"Wage levels are not ordered in {context}")
    return levels


def validate_dataset(data_dir: Path, counties: dict[str, list[str]] | None) -> tuple[int, int, set[str]]:
    manifest_path = data_dir / "data-manifest.json"
    index_path = data_dir / "job-index.json"
    if not manifest_path.exists() or not index_path.exists():
        raise SystemExit(f"Missing data-manifest.json or job-index.json in {data_dir}")

    manifest = json.loads(manifest_path.read_text())
    index = json.loads(index_path.read_text())
    is_tuple_schema = manifest.get("schema") == "tuple-v1"
    if is_tuple_schema and counties is None:
        raise SystemExit(f"Missing shared counties.json required for tuple-v1 schema in {data_dir.name}")

    soc_files = sorted(data_dir.glob("*.json"))
    soc_files = [path for path in soc_files if path.name not in {"data-manifest.json", "job-index.json"}]

    expected_soc_count = int(manifest["soc_count"])
    if len(index) != expected_soc_count or len(soc_files) != expected_soc_count:
        raise SystemExit(
            f"SOC count mismatch in {data_dir.name}: manifest={expected_soc_count}, index={len(index)}, files={len(soc_files)}"
        )

    checked_records = 0
    indexed_codes = {str(item["soc"]).replace(".json", "") for item in index}
    file_codes = {path.stem for path in soc_files}
    if indexed_codes != file_codes:
        raise SystemExit(f"job-index.json does not match generated SOC files in {data_dir.name}")

    for path in soc_files:
        payload = json.loads(path.read_text())
        if not isinstance(payload, dict) or not payload:
            raise SystemExit(f"Empty or invalid wage file: {data_dir.name}/{path.name}")
        for fips, record in payload.items():
            if is_tuple_schema and counties is not None and fips not in counties:
                raise SystemExit(f"Unknown FIPS {fips} in {data_dir.name}/{path.name}")
            extract_levels(record, f"{data_dir.name}/{path.name}:{fips}")
            checked_records += 1

    print(f"Validated {data_dir.name}: {len(soc_files)} SOC files and {checked_records} county records.")
    print(f"  Dataset: {manifest['dataset']} ({manifest['effective_period']}) [schema={manifest.get('schema', 'object')}]")
    return len(soc_files), checked_records, file_codes


def main() -> None:
    counties = json.loads(COUNTIES_PATH.read_text()) if COUNTIES_PATH.exists() else None
    if counties is not None:
        for fips, meta in counties.items():
            if not isinstance(meta, list) or len(meta) != 2 or not all(isinstance(v, str) and v for v in meta):
                raise SystemExit(f"Invalid counties.json entry for {fips}: {meta}")
        print(f"Validated counties.json: {len(counties)} counties.")

    base_count, base_records, base_codes = validate_dataset(DATA_DIR, counties)

    if not EST_DATA_DIR.exists():
        print(f"Note: {EST_DATA_DIR.name} not present; skipping 2027 estimate parity check.")
        return

    est_count, est_records, est_codes = validate_dataset(EST_DATA_DIR, counties)
    if base_count != est_count or base_codes != est_codes or base_records != est_records:
        raise SystemExit(
            f"Parity mismatch between {DATA_DIR.name} ({base_count} SOC, {base_records} rows) "
            f"and {EST_DATA_DIR.name} ({est_count} SOC, {est_records} rows)"
        )

    for code in sorted(base_codes):
        base_payload = json.loads((DATA_DIR / f"{code}.json").read_text())
        est_payload = json.loads((EST_DATA_DIR / f"{code}.json").read_text())
        if set(base_payload.keys()) != set(est_payload.keys()):
            raise SystemExit(f"FIPS key mismatch in {code}.json")
        for fips, base_rec in base_payload.items():
            base_levels = extract_levels(base_rec, f"{DATA_DIR.name}/{code}.json:{fips}")
            est_levels = extract_levels(est_payload[fips], f"{EST_DATA_DIR.name}/{code}.json:{fips}")
            if base_levels[0] > 0:
                for idx, field in enumerate(("l1", "l2", "l3", "l4")):
                    if est_levels[idx] < base_levels[idx]:
                        raise SystemExit(
                            f"Projected {field} dropped below baseline in {code}.json:{fips} "
                            f"({est_levels[idx]} < {base_levels[idx]})"
                        )

    print(f"Verified parity and monotonicity between {DATA_DIR.name} and {EST_DATA_DIR.name}.")


if __name__ == "__main__":
    main()
