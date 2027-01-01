"""
Build programmatic H-1B Employer Wage Intelligence profiles (FY 2024 - FY 2026 Q3)
from raw DOL Form ETA-9035 (LCA) Excel disclosure files.

Uses pure Python stdlib zipfile + streaming xml.etree.ElementTree.iterparse for
fast, low-memory ingestion of 100MB+ .xlsx files without altering raw data or
the existing site/public/db/*.json employer SOC lookup shards.

Outputs
-------
- site/src/data/employers/manifest.json       (pipeline metadata & coverage stats)
- site/src/data/employers/index.json          (compact summary of top N employers)
- site/src/data/employers/profiles/{slug}.json (detailed profile data per employer)
- site/public/employer-profiles-index.json    (single lightweight lookup for LcaSearch links)
"""

from __future__ import annotations

import argparse
import gc
import glob
import json
import math
import os
import re
import shutil
import time
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW_DATA_DIR = ROOT / "data-pipeline" / "raw_data"
SITE_PUBLIC = ROOT / "site" / "public"
COUNTIES_PATH = SITE_PUBLIC / "counties.json"
WAGES_CURRENT_DIR = SITE_PUBLIC / "jobs-2026-27"
WAGES_EST_2027_DIR = SITE_PUBLIC / "jobs-2027-est"
EMPLOYERS_DATA_DIR = ROOT / "site" / "src" / "data" / "employers"
EMPLOYERS_PROFILES_DIR = EMPLOYERS_DATA_DIR / "profiles"
PUBLIC_LOOKUP_PATH = SITE_PUBLIC / "employer-profiles-index.json"

DEFAULT_TOP_N = 1000
HOURS_PER_YEAR = 2080.0
WEEKS_PER_YEAR = 52.0
BIWEEKS_PER_YEAR = 26.0
MONTHS_PER_YEAR = 12.0

# Conservative full-time annualized wage sanity bounds to filter corrupt rows
MIN_VALID_ANNUAL_WAGE = 15_000.0
MAX_VALID_ANNUAL_WAGE = 2_500_000.0

UNIT_MULTIPLIERS: dict[str, float] = {
    "YEAR": 1.0,
    "YR": 1.0,
    "ANNUAL": 1.0,
    "HOUR": HOURS_PER_YEAR,
    "HR": HOURS_PER_YEAR,
    "HOURLY": HOURS_PER_YEAR,
    "WEEK": WEEKS_PER_YEAR,
    "WK": WEEKS_PER_YEAR,
    "BI-WEEKLY": BIWEEKS_PER_YEAR,
    "BIWEEKLY": BIWEEKS_PER_YEAR,
    "MONTH": MONTHS_PER_YEAR,
    "MO": MONTHS_PER_YEAR,
}

# Pure corporate entity suffixes stripped ONLY for fallback name matching (when FEIN is missing)
# and related-entity root extraction. Never strips meaningful business words like SERVICES,
# TECHNOLOGIES, CONSULTING, TAX, WEB, BANK, USA, HOLDINGS, etc.
LEGAL_SUFFIX_TOKENS = {
    "INC",
    "INCORPORATED",
    "LLC",
    "LLP",
    "LP",
    "PC",
    "PLLC",
    "CORP",
    "CORPORATION",
    "LTD",
    "LIMITED",
    "PLC",
    "PA",
    "SC",
    "COMPANY",
    "CO",
    "THE",
}

GENERIC_ROOT_TOKENS = {
    "THE",
    "AMERICAN",
    "NATIONAL",
    "GLOBAL",
    "INTERNATIONAL",
    "FIRST",
    "NEW",
    "UNITED",
    "TECH",
    "TECHNOLOGY",
    "TECHNOLOGIES",
    "SYSTEMS",
    "SOLUTIONS",
    "SERVICES",
    "SOFTWARE",
    "GROUP",
    "DIGITAL",
    "DATA",
    "HEALTH",
    "HEALTHCARE",
    "MEDICAL",
    "BANK",
    "CAPITAL",
    "FINANCIAL",
    "CONSULTING",
    "UNIVERSITY",
    "STATE",
    "NORTH",
    "SOUTH",
    "EAST",
    "WEST",
    "USA",
    "AMERICA",
    "INFOTECH",
    "SOFT",
    "INFO",
    "NET",
    "PRO",
    "ONE",
    "CORE",
    "BLUE",
    "RED",
}

# Mirrors site/src/lib/soc.ts LEGACY_SOC_TO_2018 verbatim
LEGACY_SOC_TO_2018: dict[str, str] = {
    "15-1199.01": "15-1253",
    "15-1199.02": "15-1299",
    "15-1199.03": "15-1299",
    "15-1199.04": "15-1299",
    "15-1199.06": "15-1243",
    "15-1199.07": "15-1243",
    "15-1199.08": "15-2051",
    "15-1199.09": "15-1299",
    "15-1199.10": "13-1161",
    "29-1069.03": "29-1229",
    "29-1069.04": "29-1217",
    "15-1111": "15-1221",
    "15-1121": "15-1211",
    "15-1122": "15-1212",
    "15-1131": "15-1251",
    "15-1132": "15-1252",
    "15-1133": "15-1252",
    "15-1134": "15-1254",
    "15-1141": "15-1242",
    "15-1142": "15-1244",
    "15-1143": "15-1241",
    "15-1151": "15-1232",
    "15-1152": "15-1231",
    "15-1199": "15-1299",
    "27-3022": "27-3023",
    "29-1061": "29-1211",
    "29-1062": "29-1215",
    "29-1063": "29-1216",
    "29-1065": "29-1221",
    "29-1066": "29-1223",
    "29-1067": "29-1249",
    "29-1069": "29-1229",
    "29-1199": "29-1299",
    "29-9011": "19-5011",
    "15-1034": "15-1252",
    "15-1217": "15-1211",
    "15-1293": "15-1251",
    "15-1295": "15-1252",
    "15-1296": "15-1252",
    "17-2053": "17-2051",
    "17-2074": "17-2071",
    "17-2076": "17-2072",
    "17-2143": "17-2141",
    "17-2144": "17-2141",
}

TARGET_COLUMNS: dict[str, list[str]] = {
    "status": ["CASE_STATUS", "STATUS"],
    "visa_class": ["VISA_CLASS"],
    "employer_name": ["EMPLOYER_NAME", "EMPLOYER_LEGAL_BUSINESS_NAME"],
    "employer_city": ["EMPLOYER_CITY"],
    "employer_state": ["EMPLOYER_STATE"],
    "employer_fein": ["EMPLOYER_FEIN"],
    "naics": ["NAICS_CODE"],
    "soc_code": ["SOC_CODE"],
    "soc_title": ["SOC_TITLE", "SOC_NAME"],
    "full_time": ["FULL_TIME_POSITION"],
    "total_workers": ["TOTAL_WORKER_POSITIONS", "TOTAL_WORKERS"],
    "new_employment": ["NEW_EMPLOYMENT"],
    "continued_employment": ["CONTINUED_EMPLOYMENT"],
    "change_previous_employment": ["CHANGE_PREVIOUS_EMPLOYMENT"],
    "new_concurrent_employment": ["NEW_CONCURRENT_EMPLOYMENT"],
    "change_employer": ["CHANGE_EMPLOYER"],
    "amended_petition": ["AMENDED_PETITION"],
    "secondary_entity": ["SECONDARY_ENTITY"],
    "secondary_entity_name": ["SECONDARY_ENTITY_BUSINESS_NAME"],
    "worksite_county": ["WORKSITE_COUNTY"],
    "worksite_state": ["WORKSITE_STATE"],
    "total_worksite_locations": ["TOTAL_WORKSITE_LOCATIONS"],
    "wage_from": ["WAGE_RATE_OF_PAY_FROM"],
    "wage_to": ["WAGE_RATE_OF_PAY_TO"],
    "wage_unit": ["WAGE_UNIT_OF_PAY"],
    "prevailing_wage": ["PREVAILING_WAGE"],
    "pw_unit": ["PW_UNIT_OF_PAY"],
    "pw_level": ["PW_WAGE_LEVEL"],
    "pw_other_source": ["PW_OTHER_SOURCE"],
    "pw_survey_name": ["PW_SURVEY_NAME"],
    "pw_survey_publisher": ["PW_SURVEY_PUBLISHER"],
    "h1b_dependent": ["H_1B_DEPENDENT", "H-1B_DEPENDENT"],
    "willful_violator": ["WILLFUL_VIOLATOR"],
}

COUNTY_SUFFIXES = (
    " CITY AND BOROUGH",
    " CENSUS AREA",
    " MUNICIPALITY",
    " BOROUGH",
    " PARISH",
    " COUNTY",
    " CITY",
)

NYC_BOROUGH_ALIASES: dict[str, str] = {
    "MANHATTAN": "NEW YORK",
    "BROOKLYN": "KINGS",
    "STATEN ISLAND": "RICHMOND",
    "NEW YORK CITY": "NEW YORK",
}

US_STATE_CODES = {
    "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID",
    "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO",
    "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA",
    "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
}

EXPECTED_QUARTER_LABELS = [
    "FY2024 Q1", "FY2024 Q2", "FY2024 Q3", "FY2024 Q4",
    "FY2025 Q1", "FY2025 Q2", "FY2025 Q3", "FY2025 Q4",
    "FY2026 Q1", "FY2026 Q2", "FY2026 Q3",
]


def repair_and_ascii_upper(text: str) -> str:
    if not text:
        return ""
    repaired = text.replace("\u00a0", " ")
    if "Ã" in repaired:
        try:
            repaired = repaired.encode("latin-1").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    normalized = unicodedata.normalize("NFKD", repaired)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"\s+", " ", ascii_text).strip().upper()


def clean_lookup_key(name: str) -> str:
    """Matches process_lca.py clean_text() for linking back to site/public/db/*.json."""
    if not isinstance(name, str):
        return ""
    collapsed = re.sub(r"\s+", " ", name.replace("\u00a0", " "))
    return collapsed.upper().strip().replace(".", "").replace(",", "")


def normalize_company_core_name(name: str) -> str:
    """
    Conservative legal-name normalization for fallback grouping (missing FEIN only).
    Collapses punctuation/case/diacritics and strips trailing pure legal suffixes.
    """
    s = repair_and_ascii_upper(name)
    if not s:
        return ""
    s = s.replace("&", " AND ")
    s = re.sub(r"['\"`]", "", s)
    s = re.sub(r"[^A-Z0-9]+", " ", s)
    tokens = [tok for tok in s.split() if tok]
    # Remove trailing pure corporate-form suffixes (e.g. "GOOGLE LLC" -> "GOOGLE")
    while len(tokens) > 1 and tokens[-1] in LEGAL_SUFFIX_TOKENS:
        tokens.pop()
    # Collapse spaced initials like "L L C" -> "LLC" check again
    joined_tail = "".join(tokens[-3:]) if len(tokens) >= 3 else ""
    if joined_tail in {"LLC", "LLP"} and len(tokens) > 3:
        tokens = tokens[:-3]
    elif len(tokens) >= 2 and "".join(tokens[-2:]) in {"LP", "PC", "PA", "SC"} and len(tokens) > 2:
        tokens = tokens[:-2]
    while len(tokens) > 1 and tokens[-1] in LEGAL_SUFFIX_TOKENS:
        tokens.pop()
    return " ".join(tokens)


def normalize_fein(raw: str | None) -> str:
    """Returns canonical 9-digit FEIN string or '' if missing/invalid/placeholder."""
    if not raw:
        return ""
    digits = re.sub(r"\D", "", str(raw))
    if len(digits) != 9:
        return ""
    if len(set(digits)) == 1:  # Reject 000000000, 999999999, etc.
        return ""
    return digits


def entity_group_key(name: str, fein: str | None) -> tuple[str, str]:
    """
    Returns (group_key, method) where method is 'fein' or 'name_fallback'.
    Exact valid 9-digit FEIN merges legal name variants conservatively.
    Without a valid FEIN, falls back to conservative normalized core legal name.
    """
    clean_fein = normalize_fein(fein)
    if clean_fein:
        return (f"fein:{clean_fein}", "fein")
    core = normalize_company_core_name(name)
    return (f"name:{core}", "name_fallback")


def choose_display_name(variant_counts: Counter[str]) -> str:
    """Pick the most frequent legal name variant, formatted nicely if ALL CAPS."""
    if not variant_counts:
        return ""
    best_raw, _ = variant_counts.most_common(1)[0]
    cleaned = re.sub(r"\s+", " ", best_raw.replace("\u00a0", " ")).strip()
    # Keep mixed-case legal names verbatim (e.g., "Meta Platforms, Inc.")
    if cleaned != cleaned.upper():
        return cleaned
    # Title-case ALL CAPS legal names while preserving common acronyms
    preserve_upper = {
        "LLC", "LLP", "LP", "PC", "PLLC", "INC", "USA", "US", "UK", "IT", "IBM", "AMD",
        "AT&T", "EY", "PWC", "KPMG", "CGI", "HCL", "TCS", "SAP", "ADP", "CVS", "JPM",
        "HP", "GE", "GM", "BMW", "UPS", "AI", "AWS", "NA", "PA", "SC", "CO", "MD",
        "MIT", "NYU", "UCLA", "USC", "UT", "MS", "R&D", "LLC.", "INC.", "LLP.", "CORP.",
    }
    words = []
    for i, w in enumerate(cleaned.split(" ")):
        stripped = w.strip(".,()")
        if stripped in preserve_upper or w in preserve_upper:
            words.append(w)
        elif "/" in w:
            words.append("/".join(p if p in preserve_upper else p.title() for p in w.split("/")))
        elif i > 0 and stripped.lower() in {"of", "and", "the", "for", "in", "at", "by", "to"}:
            words.append(w.lower())
        else:
            words.append(w.title())
    return " ".join(words)


def slugify_employer(name: str) -> str:
    s = repair_and_ascii_upper(name).lower()
    s = s.replace("&", " and ")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    s = re.sub(r"-{2,}", "-", s)
    if len(s) > 76:
        s = s[:76].rsplit("-", 1)[0] or s[:76]
    return s or "employer"


def extract_root_token(core_name: str) -> str:
    """Returns a distinctive brand root for cross-linking related FEIN entities."""
    tokens = [t for t in core_name.split() if t and t not in LEGAL_SUFFIX_TOKENS]
    if not tokens:
        return ""
    first = tokens[0]
    if len(first) < 4 or first in GENERIC_ROOT_TOKENS:
        if len(tokens) >= 2 and len(tokens[1]) >= 4 and tokens[1] not in GENERIC_ROOT_TOKENS:
            return f"{first} {tokens[1]}"
        return ""
    return first


def clean_soc_code(value: Any) -> str:
    raw = str(value or "").strip()
    if not raw:
        return ""
    date_match = re.match(r"^(\d{4})-(\d{2})-01(?:\s+00:00:00(?:\.0+)?)?$", raw)
    if date_match:
        return f"{date_match.group(2)}-{date_match.group(1)}"
    return raw.strip()


def resolve_base_soc_2018(raw_soc: str) -> tuple[str, str]:
    """
    Returns (display_soc_6_digit, map_soc_6_digit_2018).
    Repairs Excel date corruption and applies the BLS 2010 -> 2018 crosswalk.
    """
    cleaned = clean_soc_code(raw_soc)
    if not cleaned:
        return ("", "")
    # Validate basic XX-XXXX or XX-XXXX.XX format
    m = re.match(r"^(\d{2}-\d{4})(?:\.(\d{2}))?$", cleaned)
    if not m:
        return ("", "")
    base = m.group(1)
    detailed = f"{base}.{m.group(2)}" if m.group(2) else base
    mapped = LEGACY_SOC_TO_2018.get(detailed) or LEGACY_SOC_TO_2018.get(base) or base
    return (base, mapped)


def parse_float(raw: Any) -> float | None:
    if raw is None or raw == "":
        return None
    if isinstance(raw, (int, float)):
        val = float(raw)
        return val if math.isfinite(val) else None
    cleaned = str(raw).replace(",", "").replace("$", "").strip()
    if not cleaned:
        return None
    try:
        val = float(cleaned)
        return val if math.isfinite(val) else None
    except ValueError:
        return None


def parse_int(raw: Any, default: int = 0) -> int:
    val = parse_float(raw)
    if val is None or val < 0:
        return default
    return int(round(val))


def normalize_wage_to_annual(amount: float | None, unit: str | None) -> float | None:
    """Converts a raw DOL wage rate + unit to annual USD equivalent (2,080 hrs/yr)."""
    if amount is None or amount <= 0:
        return None
    unit_key = str(unit or "").strip().upper()
    mult = UNIT_MULTIPLIERS.get(unit_key)
    if mult is None:
        return None
    return amount * mult


def is_valid_annual_wage(annual_wage: float | None) -> bool:
    if annual_wage is None or not math.isfinite(annual_wage):
        return False
    return MIN_VALID_ANNUAL_WAGE <= annual_wage <= MAX_VALID_ANNUAL_WAGE


def normalize_pw_level(raw: str | None) -> str:
    val = str(raw or "").strip().upper()
    if val in {"I", "1", "LEVEL I", "LEVEL 1"}:
        return "I"
    if val in {"II", "2", "LEVEL II", "LEVEL 2"}:
        return "II"
    if val in {"III", "3", "LEVEL III", "LEVEL 3"}:
        return "III"
    if val in {"IV", "4", "LEVEL IV", "LEVEL 4"}:
        return "IV"
    return "NA"


def normalize_survey_name(raw: str | None) -> str:
    if not raw:
        return ""
    s = re.sub(r"\s+", " ", str(raw)).strip()
    if not s or s.upper() in {"N/A", "NONE", "NA"}:
        return ""
    # Lightly normalize common capitalization variants
    s_up = s.upper()
    if "RADFORD" in s_up and "GLOBAL TECHNOLOGY" in s_up:
        return "Radford Global Technology Survey"
    if "RADFORD" in s_up and "GLOBAL COMPENSATION" in s_up:
        return "Radford Global Compensation Database"
    if "WILLIS TOWERS WATSON" in s_up or "WTW" in s_up:
        if "HIGH TECH" in s_up:
            return "Willis Towers Watson High Tech Survey"
        return s.title() if s == s_up else s
    return s.title() if s == s_up else s


def normalize_county_name(raw: str) -> str:
    s = repair_and_ascii_upper(raw)
    if not s:
        return ""
    s = s.replace(".", " ").replace("'", "").replace("-", " ")
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\bST\s+", "SAINT ", s)
    s = re.sub(r"\bSTE\s+", "SAINTE ", s)
    s = re.sub(r"\s*\([^)]*\)", "", s).strip()
    return s


def strip_county_suffix(normalized: str) -> str:
    for suffix in COUNTY_SUFFIXES:
        if normalized.endswith(suffix) and len(normalized) > len(suffix):
            return normalized[: -len(suffix)].strip()
    return normalized


class CountyLookup:
    """Maps (WORKSITE_COUNTY, WORKSITE_STATE) -> 5-digit FIPS using site/public/counties.json."""

    def __init__(self, counties: dict[str, list[str]]) -> None:
        self.counties = counties
        self.exact: dict[tuple[str, str], str] = {}
        self.stripped: dict[tuple[str, str], str] = {}
        self.compact: dict[tuple[str, str], str] = {}

        for fips, meta in counties.items():
            name, st = meta[0], meta[1].upper()
            norm = normalize_county_name(name)
            self.exact[(st, norm)] = fips
            base = strip_county_suffix(norm)
            # Keep county over independent city when stripped names collide (e.g. VA Fairfax)
            if (st, base) not in self.stripped or norm.endswith("COUNTY"):
                self.stripped[(st, base)] = fips
            compact_key = re.sub(r"\s+", "", base)
            if (st, compact_key) not in self.compact or norm.endswith("COUNTY"):
                self.compact[(st, compact_key)] = fips

    def resolve(self, raw_county: str | None, raw_state: str | None) -> str:
        st = str(raw_state or "").strip().upper()
        if st not in US_STATE_CODES:
            return ""
        if st == "DC":
            return "11001" if "11001" in self.counties else ""
        norm = normalize_county_name(str(raw_county or ""))
        if not norm:
            return ""
        if st == "NY" and norm in NYC_BOROUGH_ALIASES:
            norm = NYC_BOROUGH_ALIASES[norm]
        # 1. Exact match (handles "FAIRFAX CITY" vs "FAIRFAX COUNTY" accurately)
        hit = self.exact.get((st, norm))
        if hit:
            return hit
        # 2. Stripped suffix match (handles "DALLAS COUNTY" vs "DALLAS")
        base = strip_county_suffix(norm)
        if st == "NY" and base in NYC_BOROUGH_ALIASES:
            base = NYC_BOROUGH_ALIASES[base]
        hit = self.stripped.get((st, base))
        if hit:
            return hit
        # 3. Space-collapsed match (handles "DE KALB" vs "DEKALB", "DU PAGE" vs "DUPAGE")
        compact_key = re.sub(r"\s+", "", base)
        return self.compact.get((st, compact_key), "")


def get_wage_level_num(salary: float, thresholds: list[int] | tuple[int, int, int, int]) -> int:
    l1, l2, l3, l4 = thresholds
    if l1 <= 0 or l2 < l1 or l3 < l2 or l4 < l3 or salary <= 0:
        return 0
    if salary >= l4:
        return 4
    if salary >= l3:
        return 3
    if salary >= l2:
        return 2
    if salary >= l1:
        return 1
    return 0


def compute_quantile(sorted_vals: list[float], q: float) -> int:
    if not sorted_vals:
        return 0
    if len(sorted_vals) == 1:
        return int(round(sorted_vals[0]))
    pos = (len(sorted_vals) - 1) * q
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    if lo == hi:
        return int(round(sorted_vals[lo]))
    frac = pos - lo
    return int(round(sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac))


def excel_col_to_index(col_letters: str) -> int:
    idx = 0
    for ch in col_letters:
        idx = idx * 26 + (ord(ch) - 64)
    return idx - 1


def extract_fy_quarter(filename: str) -> tuple[str, str]:
    m = re.search(r"FY(\d{4})_?(Q[1-4])", filename, re.IGNORECASE)
    if m:
        return (m.group(1), m.group(2).upper())
    m2 = re.search(r"FY(\d{4})", filename, re.IGNORECASE)
    return (m2.group(1), "Q0") if m2 else ("0", "Q0")


def stream_xlsx_rows(xlsx_path: Path, target_columns: dict[str, list[str]]):
    """
    Fast stdlib streaming reader for large single-sheet DOL .xlsx files.
    Yields dicts containing only the requested logical column keys.
    """
    col_letter_cache: dict[str, int] = {}

    with zipfile.ZipFile(xlsx_path) as z:
        sst: list[str] = []
        if "xl/sharedStrings.xml" in z.namelist():
            with z.open("xl/sharedStrings.xml") as f:
                for _, el in ET.iterparse(f, events=("end",)):
                    if el.tag.endswith("}si"):
                        parts = [t.text for t in el.iter() if t.tag.endswith("}t") and t.text]
                        sst.append("".join(parts))
                        el.clear()

        sheet_name = "xl/worksheets/sheet1.xml"
        if sheet_name not in z.namelist():
            sheets = sorted(n for n in z.namelist() if n.startswith("xl/worksheets/sheet") and n.endswith(".xml"))
            if not sheets:
                raise ValueError(f"No worksheet XML found in {xlsx_path}")
            sheet_name = sheets[0]

        with z.open(sheet_name) as f:
            row_idx = 0
            needed_indices: dict[int, str] = {}
            max_needed_idx = -1

            for _, el in ET.iterparse(f, events=("end",)):
                if not el.tag.endswith("}row"):
                    continue

                if row_idx == 0:
                    header_map: dict[str, int] = {}
                    for c in el:
                        if not c.tag.endswith("}c"):
                            continue
                        ref = c.attrib.get("r", "")
                        m = re.match(r"^([A-Z]+)", ref)
                        if not m:
                            continue
                        letters = m.group(1)
                        ci = col_letter_cache.get(letters)
                        if ci is None:
                            ci = excel_col_to_index(letters)
                            col_letter_cache[letters] = ci
                        t = c.attrib.get("t", "")
                        val = _extract_cell_text(c, t, sst)
                        if val:
                            header_map[val.strip().upper()] = ci

                    for logical, aliases in target_columns.items():
                        for alias in aliases:
                            idx = header_map.get(alias.upper())
                            if idx is not None:
                                needed_indices[idx] = logical
                                break
                    max_needed_idx = max(needed_indices) if needed_indices else -1
                    row_idx += 1
                    el.clear()
                    continue

                row: dict[str, str] = {}
                for c in el:
                    if not c.tag.endswith("}c"):
                        continue
                    ref = c.attrib.get("r", "")
                    i = 0
                    while i < len(ref) and "A" <= ref[i] <= "Z":
                        i += 1
                    letters = ref[:i]
                    ci = col_letter_cache.get(letters)
                    if ci is None:
                        ci = excel_col_to_index(letters)
                        col_letter_cache[letters] = ci
                    if ci > max_needed_idx:
                        break
                    logical = needed_indices.get(ci)
                    if logical is None:
                        continue
                    val = _extract_cell_text(c, c.attrib.get("t", ""), sst)
                    if val:
                        row[logical] = val

                row_idx += 1
                el.clear()
                yield row


def _extract_cell_text(c: ET.Element, cell_type: str, sst: list[str]) -> str:
    if cell_type == "s":
        for child in c:
            if child.tag.endswith("}v") and child.text:
                idx = int(child.text)
                return sst[idx] if 0 <= idx < len(sst) else ""
        return ""
    if cell_type == "inlineStr":
        for child in c:
            if child.tag.endswith("}is"):
                return "".join(x.text for x in child.iter() if x.tag.endswith("}t") and x.text)
        return ""
    for child in c:
        if child.tag.endswith("}v") and child.text:
            return child.text
    return ""


class WageLookup:
    """Lazy-loading lookup for active 2026-27 and estimated Feb 2027 county OFLC tuples."""

    def __init__(self, current_dir: Path, est_dir: Path) -> None:
        self.current_dir = current_dir
        self.est_dir = est_dir
        self._cur_cache: dict[str, dict[str, list[int]] | None] = {}
        self._est_cache: dict[str, dict[str, list[int]] | None] = {}
        self.soc_titles: dict[str, str] = {}
        index_path = current_dir / "job-index.json"
        if index_path.exists():
            for item in json.loads(index_path.read_text()):
                self.soc_titles[str(item["soc"])] = str(item["title"])

    def get_pair(self, base_soc_2018: str, fips: str) -> tuple[list[int] | None, list[int] | None]:
        if base_soc_2018 not in self._cur_cache:
            cur_path = self.current_dir / f"{base_soc_2018}.json"
            self._cur_cache[base_soc_2018] = json.loads(cur_path.read_text()) if cur_path.exists() else None
        if base_soc_2018 not in self._est_cache:
            est_path = self.est_dir / f"{base_soc_2018}.json"
            self._est_cache[base_soc_2018] = json.loads(est_path.read_text()) if est_path.exists() else None
        cur_map = self._cur_cache[base_soc_2018]
        est_map = self._est_cache[base_soc_2018]
        if not cur_map:
            return (None, None)
        return (cur_map.get(fips), est_map.get(fips) if est_map else None)


def new_employer_acc() -> dict[str, Any]:
    return {
        "methods": Counter(),
        "variants": Counter(),
        "lookup_names": Counter(),
        "naics": Counter(),
        "hq": Counter(),
        "status": Counter(),
        "cert_count": 0,
        "workers_cert": 0,
        "full_time": 0,
        "part_time": 0,
        "single_worksite": 0,
        "multi_worksite": 0,
        "valid_wage": 0,
        "outlier_wage": 0,
        "excluded_wage": 0,
        "range_offer": 0,
        "matched_oflc": 0,
        "unmatched_county": 0,
        "unmatched_soc": 0,
        "missing_cur_oflc": 0,
        "pw_level": Counter(),
        "pw_source": Counter(),
        "surveys": Counter(),
        "sec_yes": 0,
        "sec_no": 0,
        "sec_unknown": 0,
        "clients": Counter(),
        "dep_yes": 0,
        "dep_no": 0,
        "dep_na": 0,
        "dep_unknown": 0,
        "viol_yes": 0,
        "viol_no": 0,
        "viol_unknown": 0,
        "intent": Counter(),
        "years": defaultdict(lambda: {
            "certified": 0,
            "certifiedWithdrawn": 0,
            "withdrawn": 0,
            "denied": 0,
            "l1": 0,
            "l2": 0,
            "l3": 0,
            "l4": 0,
            "salaries": [],
        }),
        "salaries": [],
        "salaries_to": [],
        "spread_vs_filed_pw": [],
        "above_filed_pw": 0,
        "filed_pw_compared": 0,
        "spread_vs_2026_oflc": [],
        "at_or_below_2026_oflc": 0,
        "oflc_level_compared": 0,
        "exp_modeled": 0,
        "exp_single_ws": 0,
        "exp_multi_ws": 0,
        "exp_below_est_l1": 0,
        "exp_below_cur_l1": 0,
        "exp_tier": Counter(),
        "exp_by_filed": defaultdict(lambda: {
            "modeled": 0,
            "meets_same": 0,
            "drops_lower": 0,
            "below_l1": 0,
            "gaps": [],
        }),
        "recent_modeled": 0,
        "recent_below_est_l1": 0,
        "recent_salaries": [],
        "excl_part_time": 0,
        "excl_invalid_wage": 0,
        "excl_unmatched_county": 0,
        "excl_unmatched_soc": 0,
        "excl_missing_oflc": 0,
        "roles": defaultdict(lambda: {
            "cert": 0,
            "map_soc": "",
            "title": "",
            "salaries": [],
            "l1": 0,
            "l2": 0,
            "l3": 0,
            "l4": 0,
            "modeled": 0,
            "below_l1": 0,
        }),
        "counties": defaultdict(lambda: {
            "cert": 0,
            "salaries": [],
            "l1": 0,
            "l2": 0,
            "l3": 0,
            "l4": 0,
            "modeled": 0,
            "below_l1": 0,
        }),
        "states": defaultdict(lambda: {"cert": 0, "salaries": []}),
    }


def evaluate_exposure_record(
    annual_from: float,
    cur_tuple: list[int],
    est_tuple: list[int],
    filed_level: str,
) -> dict[str, Any]:
    """
    Pure helper evaluating a single full-time certified H-1B offered base wage
    against active 2026-27 OFLC and modeled Est. Feb 9, 2027 thresholds.
    """
    cur_lvl = get_wage_level_num(annual_from, cur_tuple)
    est_lvl = get_wage_level_num(annual_from, est_tuple)
    if cur_lvl == 0:
        bucket = "belowCurrentL1"
    elif est_lvl == 0:
        bucket = "dropsBelowL1"
    elif est_lvl >= cur_lvl:
        bucket = "holds"
    elif cur_lvl - est_lvl == 1:
        bucket = "drop1"
    else:
        bucket = "drop2plus"

    filed_num = {"I": 1, "II": 2, "III": 3, "IV": 4}.get(filed_level, 0)
    filed_gap = None
    if filed_num > 0:
        target = est_tuple[filed_num - 1]
        if target > 0:
            filed_gap = max(0.0, target - annual_from)

    return {
        "cur_lvl": cur_lvl,
        "est_lvl": est_lvl,
        "bucket": bucket,
        "below_cur_l1": cur_lvl == 0,
        "below_est_l1": est_lvl == 0,
        "filed_num": filed_num,
        "filed_gap": filed_gap,
    }


def process_row(
    row: dict[str, str],
    year: str,
    acc_map: dict[str, dict[str, Any]],
    county_lookup: CountyLookup,
    wage_lookup: WageLookup,
    record_details: bool = True,
    allowed_keys: set[str] | None = None,
) -> str:
    """Process one parsed Excel row into acc_map. Returns 'skipped_visa', 'skipped_empty', or group_key."""
    visa = row.get("visa_class", "").strip().upper()
    if visa != "H-1B":
        return "skipped_visa"

    raw_name = row.get("employer_name", "").strip()
    if not raw_name:
        return "skipped_empty"

    gkey, method = entity_group_key(raw_name, row.get("employer_fein"))
    if allowed_keys is not None and gkey not in allowed_keys:
        return "skipped_not_top"

    acc = acc_map.get(gkey)
    if acc is None:
        acc = new_employer_acc()
        acc_map[gkey] = acc

    acc["methods"][method] += 1
    acc["variants"][raw_name] += 1

    raw_status = row.get("status", "").strip().upper()
    if raw_status == "CERTIFIED":
        status_key = "certified"
    elif "CERTIFIED" in raw_status and "WITHDRAWN" in raw_status:
        status_key = "certifiedWithdrawn"
    elif raw_status == "WITHDRAWN":
        status_key = "withdrawn"
    elif raw_status == "DENIED":
        status_key = "denied"
    else:
        status_key = "other"

    acc["status"][status_key] += 1
    yr_rec = acc["years"][year]
    if status_key in yr_rec:
        yr_rec[status_key] += 1

    if status_key != "certified":
        return gkey

    acc["cert_count"] += 1
    if not record_details:
        return gkey

    # Lookup name for LcaSearch cross-link
    lk = clean_lookup_key(raw_name)
    if lk:
        acc["lookup_names"][lk] += 1

    naics = re.sub(r"\D", "", row.get("naics", ""))[:6]
    if len(naics) == 6:
        acc["naics"][naics] += 1

    hq_city = re.sub(r"\s+", " ", row.get("employer_city", "")).strip().rstrip(",").title()
    hq_state = row.get("employer_state", "").strip().upper()
    if hq_city and hq_state in US_STATE_CODES:
        acc["hq"][f"{hq_city}|{hq_state}"] += 1

    acc["workers_cert"] += max(1, parse_int(row.get("total_workers"), default=1))

    # Full-time vs part-time
    ft = row.get("full_time", "").strip().upper()
    is_full_time = ft in {"Y", "YES", ""}
    if is_full_time:
        acc["full_time"] += 1
    else:
        acc["part_time"] += 1

    # Worksite count
    total_ws = parse_int(row.get("total_worksite_locations"), default=1)
    is_multi_ws = total_ws > 1
    if is_multi_ws:
        acc["multi_worksite"] += 1
    else:
        acc["single_worksite"] += 1

    # Filing intent (note: Form ETA-9035 allows >0 on multiple intent fields simultaneously)
    for field in (
        "new_employment",
        "continued_employment",
        "change_previous_employment",
        "new_concurrent_employment",
        "change_employer",
        "amended_petition",
    ):
        if parse_int(row.get(field), 0) > 0:
            acc["intent"][field] += 1

    # Secondary entity (third-party placement)
    sec = row.get("secondary_entity", "").strip().upper()
    if sec in {"Y", "YES"}:
        acc["sec_yes"] += 1
        client_name = re.sub(r"\s+", " ", row.get("secondary_entity_name", "")).strip()
        if client_name and client_name.upper() not in {"N/A", "NONE", "NA", "NON APPLICABLE", "NOT APPLICABLE"}:
            acc["clients"][client_name.title() if client_name == client_name.upper() else client_name] += 1
    elif sec in {"N", "NO"}:
        acc["sec_no"] += 1
    else:
        acc["sec_unknown"] += 1

    # H-1B dependency
    dep = row.get("h1b_dependent", "").strip().upper()
    if dep in {"Y", "YES"}:
        acc["dep_yes"] += 1
    elif dep in {"N", "NO"}:
        acc["dep_no"] += 1
    elif dep in {"N/A", "NA"}:
        acc["dep_na"] += 1
    else:
        acc["dep_unknown"] += 1

    # Willful violator
    viol = row.get("willful_violator", "").strip().upper()
    if viol in {"Y", "YES"}:
        acc["viol_yes"] += 1
    elif viol in {"N", "NO"}:
        acc["viol_no"] += 1
    else:
        acc["viol_unknown"] += 1

    # Prevailing wage source & level
    pw_other = row.get("pw_other_source", "").strip().upper()
    if not pw_other:
        acc["pw_source"]["oews"] += 1
    elif "SURVEY" in pw_other:
        acc["pw_source"]["survey"] += 1
        sname = normalize_survey_name(row.get("pw_survey_name") or row.get("pw_survey_publisher"))
        if sname:
            acc["surveys"][sname] += 1
    elif "CBA" in pw_other:
        acc["pw_source"]["cba"] += 1
    elif "SCA" in pw_other:
        acc["pw_source"]["sca"] += 1
    elif "DBA" in pw_other:
        acc["pw_source"]["dba"] += 1
    else:
        acc["pw_source"]["other"] += 1

    lvl = normalize_pw_level(row.get("pw_level"))
    acc["pw_level"][lvl] += 1
    if lvl in {"I", "II", "III", "IV"}:
        yr_rec[f"l{ {'I':1,'II':2,'III':3,'IV':4}[lvl] }"] += 1

    # Wages (annualize conservatively)
    raw_from = parse_float(row.get("wage_from"))
    raw_to = parse_float(row.get("wage_to"))
    wage_unit = row.get("wage_unit")
    ann_from = normalize_wage_to_annual(raw_from, wage_unit)
    ann_to = normalize_wage_to_annual(raw_to, wage_unit)

    valid_ft_wage = False
    if not is_full_time:
        acc["excl_part_time"] += 1
    elif ann_from is None:
        acc["excluded_wage"] += 1
        acc["excl_invalid_wage"] += 1
    elif not is_valid_annual_wage(ann_from):
        acc["outlier_wage"] += 1
        acc["excl_invalid_wage"] += 1
    else:
        valid_ft_wage = True
        acc["valid_wage"] += 1
        acc["salaries"].append(ann_from)
        yr_rec["salaries"].append(ann_from)
        if ann_to is not None and is_valid_annual_wage(ann_to) and ann_to > ann_from:
            acc["range_offer"] += 1
            acc["salaries_to"].append(ann_to)

        # Spread vs filed prevailing wage (same filing year)
        raw_pw = parse_float(row.get("prevailing_wage"))
        ann_pw = normalize_wage_to_annual(raw_pw, row.get("pw_unit"))
        if ann_pw is not None and is_valid_annual_wage(ann_pw) and ann_pw > 0:
            spread = (ann_from - ann_pw) / ann_pw
            acc["spread_vs_filed_pw"].append(spread)
            acc["filed_pw_compared"] += 1
            if ann_from > ann_pw:
                acc["above_filed_pw"] += 1

    # SOC & county mapping
    disp_soc, map_soc = resolve_base_soc_2018(row.get("soc_code", ""))
    worksite_state = row.get("worksite_state", "").strip().upper()
    fips = county_lookup.resolve(row.get("worksite_county"), worksite_state)

    if worksite_state in US_STATE_CODES:
        st_rec = acc["states"][worksite_state]
        st_rec["cert"] += 1
        if valid_ft_wage and ann_from is not None:
            st_rec["salaries"].append(ann_from)

    if disp_soc:
        r_rec = acc["roles"][disp_soc]
        r_rec["cert"] += 1
        r_rec["map_soc"] = map_soc
        if not r_rec["title"]:
            r_rec["title"] = wage_lookup.soc_titles.get(map_soc) or row.get("soc_title", "").strip()
        if valid_ft_wage and ann_from is not None:
            r_rec["salaries"].append(ann_from)
        if lvl in {"I", "II", "III", "IV"}:
            r_rec[f"l{ {'I':1,'II':2,'III':3,'IV':4}[lvl] }"] += 1

    if fips:
        c_rec = acc["counties"][fips]
        c_rec["cert"] += 1
        if valid_ft_wage and ann_from is not None:
            c_rec["salaries"].append(ann_from)
        if lvl in {"I", "II", "III", "IV"}:
            c_rec[f"l{ {'I':1,'II':2,'III':3,'IV':4}[lvl] }"] += 1

    # Track OFLC / Feb 2027 exposure (full-time valid base wage + matched SOC + matched county)
    if valid_ft_wage and ann_from is not None:
        if not map_soc:
            acc["unmatched_soc"] += 1
            acc["excl_unmatched_soc"] += 1
        elif not fips:
            acc["unmatched_county"] += 1
            acc["excl_unmatched_county"] += 1
        else:
            cur_tuple, est_tuple = wage_lookup.get_pair(map_soc, fips)
            if not cur_tuple or not est_tuple or cur_tuple[0] <= 0 or est_tuple[0] <= 0:
                acc["missing_cur_oflc"] += 1
                acc["excl_missing_oflc"] += 1
            else:
                acc["matched_oflc"] += 1
                exp = evaluate_exposure_record(ann_from, cur_tuple, est_tuple, lvl)

                acc["exp_modeled"] += 1
                if is_multi_ws:
                    acc["exp_multi_ws"] += 1
                else:
                    acc["exp_single_ws"] += 1
                acc["exp_tier"][exp["bucket"]] += 1
                if exp["below_est_l1"]:
                    acc["exp_below_est_l1"] += 1
                if exp["below_cur_l1"]:
                    acc["exp_below_cur_l1"] += 1

                # Spread vs active 2026-27 OFLC same-level floor (or L1 if blank/survey)
                ref_idx = (exp["filed_num"] - 1) if exp["filed_num"] > 0 else 0
                ref_floor = cur_tuple[ref_idx]
                if ref_floor > 0:
                    acc["spread_vs_2026_oflc"].append((ann_from - ref_floor) / ref_floor)
                    acc["oflc_level_compared"] += 1
                    if ann_from <= ref_floor:
                        acc["at_or_below_2026_oflc"] += 1

                if exp["filed_num"] > 0:
                    f_rec = acc["exp_by_filed"][lvl]
                    f_rec["modeled"] += 1
                    if exp["est_lvl"] >= exp["filed_num"]:
                        f_rec["meets_same"] += 1
                    else:
                        f_rec["drops_lower"] += 1
                    if exp["below_est_l1"]:
                        f_rec["below_l1"] += 1
                    if exp["filed_gap"] is not None:
                        f_rec["gaps"].append(exp["filed_gap"])

                if year in {"2025", "2026"}:
                    acc["recent_modeled"] += 1
                    acc["recent_salaries"].append(ann_from)
                    if exp["below_est_l1"]:
                        acc["recent_below_est_l1"] += 1

                if disp_soc:
                    acc["roles"][disp_soc]["modeled"] += 1
                    if exp["below_est_l1"]:
                        acc["roles"][disp_soc]["below_l1"] += 1
                if fips:
                    acc["counties"][fips]["modeled"] += 1
                    if exp["below_est_l1"]:
                        acc["counties"][fips]["below_l1"] += 1

    return gkey


def pct(num: int, den: int) -> float:
    return round((num / den) * 100.0, 1) if den > 0 else 0.0


def build_profile_json(
    gkey: str,
    rank: int,
    slug: str,
    acc: dict[str, Any],
    counties_meta: dict[str, list[str]],
    quarters_included: list[str],
    quarters_missing: list[str],
) -> dict[str, Any]:
    display_name = choose_display_name(acc["variants"])
    cert = acc["cert_count"]
    salaries_sorted = sorted(acc["salaries"])
    salaries_to_sorted = sorted(acc["salaries_to"])
    spread_pw_sorted = sorted(acc["spread_vs_filed_pw"])
    spread_26_sorted = sorted(acc["spread_vs_2026_oflc"])
    recent_sal_sorted = sorted(acc["recent_salaries"])

    hq_city, hq_state = "", ""
    if acc["hq"]:
        hq_top = acc["hq"].most_common(1)[0][0]
        hq_city, hq_state = hq_top.split("|", 1)

    primary_naics = acc["naics"].most_common(1)[0][0] if acc["naics"] else ""
    dedup_method = "fein" if gkey.startswith("fein:") else "name_fallback"

    variants = [
        {"name": re.sub(r"\s+", " ", v_name).strip(), "count": cnt}
        for v_name, cnt in acc["variants"].most_common(8)
    ]

    # Yearly trend sorted chronologically
    yearly_trend = []
    for yr in sorted(acc["years"].keys()):
        yd = acc["years"][yr]
        ys = sorted(yd["salaries"])
        yearly_trend.append({
            "year": yr,
            "certified": yd["certified"],
            "certifiedWithdrawn": yd["certifiedWithdrawn"],
            "withdrawn": yd["withdrawn"],
            "denied": yd["denied"],
            "l1": yd["l1"],
            "l2": yd["l2"],
            "l3": yd["l3"],
            "l4": yd["l4"],
            "medianSalary": compute_quantile(ys, 0.5) if ys else 0,
        })

    # Wage levels
    l1 = acc["pw_level"]["I"]
    l2 = acc["pw_level"]["II"]
    l3 = acc["pw_level"]["III"]
    l4 = acc["pw_level"]["IV"]
    oews_total = l1 + l2 + l3 + l4
    pw_na = acc["pw_level"]["NA"]

    # Wage source
    ws_oews = acc["pw_source"]["oews"]
    ws_survey = acc["pw_source"]["survey"]
    ws_cba = acc["pw_source"]["cba"]
    ws_sca = acc["pw_source"]["sca"]
    ws_dba = acc["pw_source"]["dba"]
    ws_other = acc["pw_source"]["other"]

    # Secondary entity
    sec_yes, sec_no, sec_unk = acc["sec_yes"], acc["sec_no"], acc["sec_unknown"]
    sec_known = sec_yes + sec_no

    # H-1B dependency
    dep_yes, dep_no, dep_na, dep_unk = acc["dep_yes"], acc["dep_no"], acc["dep_na"], acc["dep_unknown"]
    dep_known = dep_yes + dep_no
    if dep_known == 0:
        dep_label = "Not Reported"
    elif dep_yes / dep_known >= 0.5:
        dep_label = "H-1B Dependent"
    elif dep_yes > 0:
        dep_label = "Mixed Filings"
    else:
        dep_label = "Not H-1B Dependent"

    # Exposure by filed level
    by_filed_level = []
    for lvl_code in ("I", "II", "III", "IV"):
        f_rec = acc["exp_by_filed"][lvl_code]
        m_cnt = f_rec["modeled"]
        gaps_sorted = sorted(f_rec["gaps"])
        by_filed_level.append({
            "filedLevel": lvl_code,
            "modeledCount": m_cnt,
            "meetsEstSameTierPct": pct(f_rec["meets_same"], m_cnt),
            "dropsToLowerTierPct": pct(f_rec["drops_lower"], m_cnt),
            "belowEstL1Pct": pct(f_rec["below_l1"], m_cnt),
            "medianGapToKeepTier": compute_quantile(gaps_sorted, 0.5) if gaps_sorted else 0,
        })

    # Top roles
    top_roles = []
    for soc_code, r in sorted(acc["roles"].items(), key=lambda kv: (-kv[1]["cert"], kv[0]))[:12]:
        rs = sorted(r["salaries"])
        top_roles.append({
            "soc": soc_code,
            "mapSoc": r["map_soc"],
            "title": r["title"],
            "certified": r["cert"],
            "sharePct": pct(r["cert"], cert),
            "medianSalary": compute_quantile(rs, 0.5) if rs else 0,
            "l1": r["l1"],
            "l2": r["l2"],
            "l3": r["l3"],
            "l4": r["l4"],
            "modeledCount": r["modeled"],
            "belowEst2027L1Pct": pct(r["below_l1"], r["modeled"]),
        })

    # Top counties
    top_counties = []
    for fips, c in sorted(acc["counties"].items(), key=lambda kv: (-kv[1]["cert"], kv[0]))[:10]:
        meta = counties_meta.get(fips, [fips, ""])
        cs = sorted(c["salaries"])
        top_counties.append({
            "fips": fips,
            "county": meta[0],
            "state": meta[1],
            "certified": c["cert"],
            "sharePct": pct(c["cert"], cert),
            "medianSalary": compute_quantile(cs, 0.5) if cs else 0,
            "l1": c["l1"],
            "l2": c["l2"],
            "l3": c["l3"],
            "l4": c["l4"],
            "modeledCount": c["modeled"],
            "belowEst2027L1Pct": pct(c["below_l1"], c["modeled"]),
        })

    # Top states
    top_states = []
    for st, s in sorted(acc["states"].items(), key=lambda kv: (-kv[1]["cert"], kv[0]))[:8]:
        ss = sorted(s["salaries"])
        top_states.append({
            "state": st,
            "certified": s["cert"],
            "sharePct": pct(s["cert"], cert),
            "medianSalary": compute_quantile(ss, 0.5) if ss else 0,
        })

    exp_modeled = acc["exp_modeled"]
    lookup_names = [k for k, _ in acc["lookup_names"].most_common(6)]

    return {
        "slug": slug,
        "rank": rank,
        "name": display_name,
        "primaryLookupName": lookup_names[0] if lookup_names else clean_lookup_key(display_name),
        "lookupNames": lookup_names,
        "naics": primary_naics,
        "hqCity": hq_city,
        "hqState": hq_state,
        "entityConsolidation": {
            "method": dedup_method,
            "variantCount": len(acc["variants"]),
            "variants": variants,
        },
        "relatedEntities": [],  # Filled in post-pass
        "coverage": {
            "periodLabel": "FY 2024 – FY 2026 Q3",
            "quartersIncluded": quarters_included,
            "quartersMissing": quarters_missing,
            "visaClass": "H-1B",
            "totalRows": sum(acc["status"].values()),
            "certifiedCount": cert,
            "workerPositionsCertified": acc["workers_cert"],
            "fullTimeCertified": acc["full_time"],
            "partTimeCertified": acc["part_time"],
            "singleWorksiteCertified": acc["single_worksite"],
            "multiWorksiteCertified": acc["multi_worksite"],
            "validWageCount": acc["valid_wage"],
            "outlierWageCount": acc["outlier_wage"],
            "excludedWageCount": acc["excluded_wage"],
            "rangeOfferCount": acc["range_offer"],
            "matchedOflcCount": acc["matched_oflc"],
            "unmatchedCountyCount": acc["unmatched_county"],
            "unmatchedSocCount": acc["unmatched_soc"],
        },
        "statusBreakdown": {
            "certified": acc["status"]["certified"],
            "certifiedWithdrawn": acc["status"]["certifiedWithdrawn"],
            "withdrawn": acc["status"]["withdrawn"],
            "denied": acc["status"]["denied"],
            "other": acc["status"]["other"],
        },
        "yearlyTrend": yearly_trend,
        "wageLevels": {
            "l1": l1,
            "l2": l2,
            "l3": l3,
            "l4": l4,
            "oewsTotal": oews_total,
            "notApplicableOrBlank": pw_na,
        },
        "salary": {
            "count": len(salaries_sorted),
            "median": compute_quantile(salaries_sorted, 0.5),
            "p10": compute_quantile(salaries_sorted, 0.1),
            "p25": compute_quantile(salaries_sorted, 0.25),
            "p75": compute_quantile(salaries_sorted, 0.75),
            "p90": compute_quantile(salaries_sorted, 0.9),
            "medianUpperRange": compute_quantile(salaries_to_sorted, 0.5) if salaries_to_sorted else 0,
            "rangeOfferPct": pct(acc["range_offer"], acc["valid_wage"]),
            "filedPwCompared": acc["filed_pw_compared"],
            "medianSpreadVsFiledPwPct": round(
                (spread_pw_sorted[len(spread_pw_sorted) // 2] * 100.0), 1
            ) if spread_pw_sorted else 0.0,
            "aboveFiledPwPct": pct(acc["above_filed_pw"], acc["filed_pw_compared"]),
            "oflc2026Compared": acc["oflc_level_compared"],
            "medianSpreadVs2026OflcPct": round(
                (spread_26_sorted[len(spread_26_sorted) // 2] * 100.0), 1
            ) if spread_26_sorted else 0.0,
            "atOrBelow2026OflcPct": pct(acc["at_or_below_2026_oflc"], acc["oflc_level_compared"]),
        },
        "filingIntent": {
            "newEmployment": acc["intent"]["new_employment"],
            "continuedEmployment": acc["intent"]["continued_employment"],
            "changePreviousEmployment": acc["intent"]["change_previous_employment"],
            "newConcurrentEmployment": acc["intent"]["new_concurrent_employment"],
            "changeEmployer": acc["intent"]["change_employer"],
            "amendedPetition": acc["intent"]["amended_petition"],
            "totalCertified": cert,
        },
        "compliance": {
            "secondaryEntity": {
                "yes": sec_yes,
                "no": sec_no,
                "unknown": sec_unk,
                "yesPct": pct(sec_yes, sec_known),
                "topClients": [
                    {"name": n, "count": c} for n, c in acc["clients"].most_common(5)
                ],
            },
            "h1bDependent": {
                "yes": dep_yes,
                "no": dep_no,
                "na": dep_na,
                "unknown": dep_unk,
                "yesPct": pct(dep_yes, dep_known),
                "statusLabel": dep_label,
            },
            "willfulViolator": {
                "yes": acc["viol_yes"],
                "no": acc["viol_no"],
                "unknown": acc["viol_unknown"],
            },
        },
        "wageSource": {
            "oews": ws_oews,
            "survey": ws_survey,
            "cba": ws_cba,
            "sca": ws_sca,
            "dba": ws_dba,
            "other": ws_other,
            "surveyPct": pct(ws_survey, cert),
            "topSurveys": [
                {"name": n, "count": c} for n, c in acc["surveys"].most_common(5)
            ],
        },
        "exposure2027": {
            "modeledCount": exp_modeled,
            "coveragePctOfCertified": pct(exp_modeled, cert),
            "singleWorksiteModeled": acc["exp_single_ws"],
            "multiWorksiteModeled": acc["exp_multi_ws"],
            "excludedReasons": {
                "partTime": acc["excl_part_time"],
                "missingOrInvalidWage": acc["excl_invalid_wage"],
                "unmatchedCounty": acc["excl_unmatched_county"],
                "unmatchedSoc": acc["excl_unmatched_soc"],
                "missingCurrentOflc": acc["excl_missing_oflc"],
            },
            "belowEst2027L1Count": acc["exp_below_est_l1"],
            "belowEst2027L1Pct": pct(acc["exp_below_est_l1"], exp_modeled),
            "belowCurrent2026L1Count": acc["exp_below_cur_l1"],
            "belowCurrent2026L1Pct": pct(acc["exp_below_cur_l1"], exp_modeled),
            "tierImpact": {
                "holds": acc["exp_tier"]["holds"],
                "drop1": acc["exp_tier"]["drop1"],
                "drop2plus": acc["exp_tier"]["drop2plus"],
                "dropsBelowL1": acc["exp_tier"]["dropsBelowL1"],
                "belowCurrentL1": acc["exp_tier"]["belowCurrentL1"],
            },
            "byFiledLevel": by_filed_level,
            "recentSubset": {
                "periodLabel": "FY 2025 – FY 2026 Q3",
                "modeledCount": acc["recent_modeled"],
                "belowEst2027L1Pct": pct(acc["recent_below_est_l1"], acc["recent_modeled"]),
                "medianSalary": compute_quantile(recent_sal_sorted, 0.5) if recent_sal_sorted else 0,
            },
        },
        "topRoles": top_roles,
        "topLocations": top_counties,
        "topStates": top_states,
    }


def assign_unique_slugs(ranked_items: list[tuple[str, dict[str, Any]]]) -> list[tuple[str, str, dict[str, Any]]]:
    used: set[str] = set()
    assigned: list[tuple[str, str, dict[str, Any]]] = []
    for gkey, acc in ranked_items:
        display = choose_display_name(acc["variants"])
        base_slug = slugify_employer(display)
        slug = base_slug
        suffix = 2
        while slug in used:
            slug = f"{base_slug}-{suffix}"
            suffix += 1
        used.add(slug)
        assigned.append((gkey, slug, acc))
    return assigned


def link_related_entities(profiles: list[dict[str, Any]]) -> None:
    by_root: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for p in profiles:
        root = extract_root_token(normalize_company_core_name(p["name"]))
        if root:
            by_root[root].append(p)
    for p in profiles:
        root = extract_root_token(normalize_company_core_name(p["name"]))
        if not root:
            continue
        siblings = [
            {
                "slug": sib["slug"],
                "name": sib["name"],
                "certifiedCount": sib["coverage"]["certifiedCount"],
            }
            for sib in by_root[root]
            if sib["slug"] != p["slug"]
        ]
        siblings.sort(key=lambda x: -x["certifiedCount"])
        p["relatedEntities"] = siblings[:6]


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate H-1B Employer Wage Intelligence profiles.")
    parser.add_argument("--top-n", type=int, default=DEFAULT_TOP_N, help="Number of top employers to export.")
    args = parser.parse_args()

    t0 = time.time()
    files = sorted(glob.glob(str(RAW_DATA_DIR / "LCA_Disclosure_Data_FY202[456]*.xlsx")))
    if not files:
        raise SystemExit(f"No FY2024–FY2026 Excel files found in {RAW_DATA_DIR}")

    quarters_included: list[str] = []
    for f in files:
        yr, q = extract_fy_quarter(os.path.basename(f))
        quarters_included.append(f"FY{yr} {q}")
    quarters_included = sorted(set(quarters_included))
    quarters_missing = [q for q in EXPECTED_QUARTER_LABELS if q not in quarters_included]

    print(f"Found {len(files)} FY2024–2026 LCA files: {', '.join(quarters_included)}")
    if quarters_missing:
        print(f"Note missing quarters on disk: {', '.join(quarters_missing)}")

    counties_meta = json.loads(COUNTIES_PATH.read_text())
    county_lookup = CountyLookup(counties_meta)
    wage_lookup = WageLookup(WAGES_CURRENT_DIR, WAGES_EST_2027_DIR)

    # Pass 1: fast count of H-1B certified LCAs per entity to select exact top N
    # (keeps peak memory tiny by not storing salary lists for 100k+ long-tail employers!)
    print("\nPass 1/2: Ranking H-1B entities by certified LCA filings...")
    rank_cols = {
        "status": TARGET_COLUMNS["status"],
        "visa_class": TARGET_COLUMNS["visa_class"],
        "employer_name": TARGET_COLUMNS["employer_name"],
        "employer_fein": TARGET_COLUMNS["employer_fein"],
    }
    rank_acc: dict[str, dict[str, Any]] = {}
    total_rows_scanned = 0
    total_h1b_rows = 0

    for f in files:
        ft0 = time.time()
        yr, q = extract_fy_quarter(os.path.basename(f))
        file_rows = 0
        for row in stream_xlsx_rows(Path(f), rank_cols):
            file_rows += 1
            res = process_row(row, yr, rank_acc, county_lookup, wage_lookup, record_details=False)
            if res not in {"skipped_visa", "skipped_empty"}:
                total_h1b_rows += 1
        total_rows_scanned += file_rows
        print(f"  {os.path.basename(f)}: {file_rows:,} rows ({time.time() - ft0:.1f}s)")

    sorted_entities = sorted(
        rank_acc.items(),
        key=lambda kv: (-kv[1]["cert_count"], kv[0]),
    )
    top_slice = sorted_entities[: args.top_n]
    top_keys = {k for k, _ in top_slice}
    total_unique_entities = len(sorted_entities)
    total_certified_all = sum(a["cert_count"] for _, a in sorted_entities)
    total_certified_top = sum(a["cert_count"] for _, a in top_slice)
    fein_merged_entities = sum(1 for k, a in top_slice if k.startswith("fein:") and len(a["variants"]) > 1)
    fallback_entities = sum(1 for k, _ in top_slice if not k.startswith("fein:"))
    print(
        f"Pass 1 done in {time.time() - t0:.1f}s | {total_unique_entities:,} unique H-1B entities | "
        f"Top {len(top_slice)} cover {total_certified_top:,}/{total_certified_all:,} certified LCAs "
        f"({pct(total_certified_top, total_certified_all)}%)"
    )
    del rank_acc, sorted_entities
    gc.collect()

    # Pass 2: detailed aggregation ONLY for the top N entities
    print(f"\nPass 2/2: Extracting full wage, level, intent, compliance & Feb 2027 exposure for top {len(top_keys)}...")
    t2 = time.time()
    detail_acc: dict[str, dict[str, Any]] = {}
    for f in files:
        ft0 = time.time()
        yr, _ = extract_fy_quarter(os.path.basename(f))
        file_rows = 0
        for row in stream_xlsx_rows(Path(f), TARGET_COLUMNS):
            file_rows += 1
            process_row(row, yr, detail_acc, county_lookup, wage_lookup, record_details=True, allowed_keys=top_keys)
        print(f"  {os.path.basename(f)}: {file_rows:,} rows ({time.time() - ft0:.1f}s)")
    print(f"Pass 2 done in {time.time() - t2:.1f}s")

    ranked_details = sorted(
        detail_acc.items(),
        key=lambda kv: (-kv[1]["cert_count"], kv[0]),
    )
    assigned = assign_unique_slugs(ranked_details)

    if EMPLOYERS_PROFILES_DIR.exists():
        shutil.rmtree(EMPLOYERS_PROFILES_DIR)
    EMPLOYERS_PROFILES_DIR.mkdir(parents=True, exist_ok=True)

    profiles: list[dict[str, Any]] = []
    for rank, (gkey, slug, acc) in enumerate(assigned, start=1):
        prof = build_profile_json(gkey, rank, slug, acc, counties_meta, quarters_included, quarters_missing)
        profiles.append(prof)

    link_related_entities(profiles)

    index_entries: list[dict[str, Any]] = []
    public_lookup: dict[str, dict[str, Any]] = {}

    for prof in profiles:
        slug = prof["slug"]
        (EMPLOYERS_PROFILES_DIR / f"{slug}.json").write_text(
            json.dumps(prof, separators=(",", ":"))
        )
        wl = prof["wageLevels"]
        oews_tot = wl["oewsTotal"]
        index_entries.append({
            "slug": slug,
            "rank": prof["rank"],
            "name": prof["name"],
            "hqState": prof["hqState"],
            "certified": prof["coverage"]["certifiedCount"],
            "medianSalary": prof["salary"]["median"],
            "l1Pct": pct(wl["l1"], oews_tot),
            "l2Pct": pct(wl["l2"], oews_tot),
            "l3Pct": pct(wl["l3"], oews_tot),
            "l4Pct": pct(wl["l4"], oews_tot),
            "surveyPct": prof["wageSource"]["surveyPct"],
            "secondaryYesPct": prof["compliance"]["secondaryEntity"]["yesPct"],
            "h1bDependent": prof["compliance"]["h1bDependent"]["statusLabel"],
            "belowEst2027L1Pct": prof["exposure2027"]["belowEst2027L1Pct"],
            "modeledCount": prof["exposure2027"]["modeledCount"],
            "topSoc": prof["topRoles"][0]["soc"] if prof["topRoles"] else "",
            "topSocTitle": prof["topRoles"][0]["title"] if prof["topRoles"] else "",
            "variantCount": prof["entityConsolidation"]["variantCount"],
        })
        for lk in prof["lookupNames"]:
            # Only set if not claimed by a higher-volume employer
            if lk not in public_lookup:
                public_lookup[lk] = {
                    "slug": slug,
                    "name": prof["name"],
                    "cert": prof["coverage"]["certifiedCount"],
                }

    (EMPLOYERS_DATA_DIR / "index.json").write_text(
        json.dumps(index_entries, separators=(",", ":"))
    )
    PUBLIC_LOOKUP_PATH.write_text(
        json.dumps(public_lookup, separators=(",", ":"))
    )

    manifest = {
        "dataset": "H-1B Employer Wage Intelligence Profiles",
        "periodLabel": "FY 2024 – FY 2026 Q3",
        "quartersIncluded": quarters_included,
        "quartersMissing": quarters_missing,
        "visaClassFilter": "H-1B",
        "statusFilterForMetrics": "Certified",
        "rawFilesProcessed": len(files),
        "totalRawRowsScanned": total_rows_scanned,
        "totalH1bRows": total_h1b_rows,
        "totalUniqueH1bEntities": total_unique_entities,
        "totalCertifiedH1bAll": total_certified_all,
        "topNExported": len(profiles),
        "totalCertifiedTopN": total_certified_top,
        "shareOfCertifiedPct": pct(total_certified_top, total_certified_all),
        "entityConsolidation": {
            "primaryMethod": "EMPLOYER_FEIN (exact 9-digit)",
            "fallbackMethod": "Normalized legal name (excluding pure corporate suffixes)",
            "topNFeinMergedMultiVariant": fein_merged_entities,
            "topNNameFallback": fallback_entities,
        },
        "wageNormalization": {
            "hourToYear": int(HOURS_PER_YEAR),
            "weekToYear": int(WEEKS_PER_YEAR),
            "biweekToYear": int(BIWEEKS_PER_YEAR),
            "monthToYear": int(MONTHS_PER_YEAR),
            "minValidAnnual": int(MIN_VALID_ANNUAL_WAGE),
            "maxValidAnnual": int(MAX_VALID_ANNUAL_WAGE),
            "partTimeExcludedFromAnnualStats": True,
        },
        "generatedAtUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    (EMPLOYERS_DATA_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2))

    print(
        f"\nDONE in {time.time() - t0:.1f}s! Wrote {len(profiles)} profiles to {EMPLOYERS_PROFILES_DIR}"
    )
    print(f"Public search cross-link index: {PUBLIC_LOOKUP_PATH} ({len(public_lookup):,} lookup keys)")
    print(f"Top 10 employers preview:")
    for e in index_entries[:10]:
        print(
            f"  #{e['rank']:2d} {e['name']:<38} cert={e['certified']:>6,} "
            f"med=${e['medianSalary']:>7,} L1={e['l1Pct']:>4.1f}% L4={e['l4Pct']:>4.1f}% "
            f"surv={e['surveyPct']:>4.1f}% sec={e['secondaryYesPct']:>4.1f}% "
            f"2027<L1={e['belowEst2027L1Pct']:>4.1f}% slug={e['slug']}"
        )


if __name__ == "__main__":
    main()
