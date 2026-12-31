import pandas as pd
import glob
import os
import json
import gc
import re
import shutil
import unicodedata

# --- CONFIGURATION ---
RAW_DATA_PATH = "raw_data/*.xlsx"
# We now output to a FOLDER, not a single file
OUTPUT_DIR = "../site/public/db" 

# --- O*NET INTELLIGENCE MAP (Keep exactly as before) ---
ONET_MAP = {
    "15-1252": ["15-1252.00: Software Developers"],
    "15-1253": ["15-1253.00: Software Quality Assurance Analysts and Testers"],
    "15-1299": ["15-1299.08: Computer Systems Engineers/Architects", "15-1299.09: IT Project Managers"],
    "15-1211": ["15-1211.00: Computer Systems Analysts"],
    "15-1212": ["15-1212.00: Information Security Analysts"],
    "15-1231": ["15-1231.00: Computer Network Support Specialists"],
    "15-1241": ["15-1241.00: Computer Network Architects"],
    "15-1242": ["15-1242.00: Database Administrators"],
    "15-1243": ["15-1243.00: Database Architects"],
    "15-2051": ["15-2051.01: Business Intelligence Analysts", "15-2051.02: Clinical Data Managers", "15-2051.00: Data Scientists"],
    "15-2031": ["15-2031.00: Operations Research Analysts"],
    "15-2041": ["15-2041.00: Statisticians"],
    "15-2011": ["15-2011.00: Actuaries"],
    "17-2071": ["17-2071.00: Electrical Engineers"],
    "17-2072": ["17-2072.00: Electronics Engineers, Except Computer"],
    "17-2141": ["17-2141.00: Mechanical Engineers"],
    "17-2061": ["17-2061.00: Computer Hardware Engineers"],
    "17-2051": ["17-2051.00: Civil Engineers"],
    "17-2112": ["17-2112.00: Industrial Engineers"],
    "13-1111": ["13-1111.00: Management Analysts"],
    "13-2011": ["13-2011.00: Accountants and Auditors"],
    "13-2051": ["13-2051.00: Financial Analysts"],
    "13-1161": ["13-1161.00: Market Research Analysts and Marketing Specialists"],
    "13-1081": ["13-1081.01: Logistics Engineers", "13-1081.02: Logistics Analysts"],
    "11-3021": ["11-3021.00: Computer and Information Systems Managers"],
    "11-2021": ["11-2021.00: Marketing Managers"],
    "19-1029": ["19-1029.01: Bioinformatics Scientists"],
    "19-1042": ["19-1042.00: Medical Scientists, Except Epidemiologists"]
}

# --- COLUMN MAPPING ---
TARGET_COLS = {
    'status': ['CASE_STATUS', 'STATUS'],
    'company': ['EMPLOYER_NAME', 'EMPLOYER_LEGAL_BUSINESS_NAME'],
    'title': ['JOB_TITLE'],
    'soc_code': ['SOC_CODE'],
    'soc_title': ['SOC_TITLE', 'SOC_NAME'] 
}

def clean_text(text):
    if not isinstance(text, str):
        return ""
    collapsed = re.sub(r"\s+", " ", text.replace("\u00a0", " "))
    return collapsed.upper().strip().replace(".", "").replace(",", "")


def clean_soc_code(value):
    """Repairs Excel date-corrupted SOC codes like '3021-11-01 00:00:00' -> '11-3021'."""
    raw = str(value).strip()
    date_match = re.match(r"^(\d{4})-(\d{2})-01(?:\s+00:00:00(?:\.0+)?)?$", raw)
    if date_match:
        return f"{date_match.group(2)}-{date_match.group(1)}"
    return raw.replace(".00", "")

def extract_year_from_filename(filename):
    match = re.search(r"FY(\d{4})", filename, re.IGNORECASE)
    if match:
        return int(match.group(1))
    return 0

def get_columns_to_load(header_row):
    clean_headers = [h.strip().upper() for h in header_row]
    cols_to_use = []
    rename_map = {}
    
    for standard_name, possible_names in TARGET_COLS.items():
        found = False
        for possible in possible_names:
            possible_clean = possible.strip().upper()
            if possible_clean in clean_headers:
                idx = clean_headers.index(possible_clean)
                original_name = header_row[idx]
                cols_to_use.append(original_name)
                rename_map[original_name] = standard_name
                found = True
                break
        if not found:
            return None, None
    return cols_to_use, rename_map

def fold_to_ascii_upper(text):
    """Repairs common UTF-8/Latin-1 mojibake and folds diacritics to ASCII uppercase."""
    if not isinstance(text, str):
        return ""
    repaired = text
    try:
        if "Ã" in text:
            repaired = text.encode("latin-1").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        repaired = text
    normalized = unicodedata.normalize("NFKD", repaired)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii")
    return ascii_text.upper()


def get_shard_key(company_name):
    """
    Returns a 2-character ASCII key for the shard file name.
    e.g. "GOOGLE" -> "GO"
    e.g. "KÖRBER PHARMA INC" -> "KO"
    e.g. "123 INC" -> "00" (Special bucket for numbers)
    """
    if not company_name:
        return "ZZ"

    prefix = fold_to_ascii_upper(company_name.strip())[:2]
    if not prefix:
        return "00"

    if len(prefix) == 2 and prefix.isascii() and prefix.isalpha():
        return prefix
    if prefix[0].isascii() and prefix[0].isalpha():
        return prefix[0] + "_"
    return "00"

def process_files():
    # 1. Setup Output Directory
    if os.path.exists(OUTPUT_DIR):
        print(f"🧹 Cleaning old database at {OUTPUT_DIR}...")
        shutil.rmtree(OUTPUT_DIR)
    os.makedirs(OUTPUT_DIR)

    # 2. Process Data (Same as before)
    all_files = glob.glob(RAW_DATA_PATH)
    print(f"🏭 Found {len(all_files)} raw files.")
    
    master_counts = {}

    for filename in all_files:
        print(f"\n📄 Reading: {os.path.basename(filename)}...")
        year = extract_year_from_filename(os.path.basename(filename))
        
        try:
            header_df = pd.read_excel(filename, nrows=0)
            cols_to_use, rename_map = get_columns_to_load(list(header_df.columns))
            if not cols_to_use: continue
                
            df = pd.read_excel(filename, usecols=cols_to_use)
            df = df.rename(columns=rename_map)
            
            df['status'] = df['status'].astype(str).str.upper().str.strip()
            df = df[df['status'] == 'CERTIFIED']
            
            if len(df) == 0: continue

            df = df.dropna(subset=['company', 'title', 'soc_code'])
            df['company'] = df['company'].apply(clean_text)
            df = df[df['company'] != '']
            df['title'] = df['title'].apply(clean_text)
            df['soc_code'] = df['soc_code'].apply(clean_soc_code)

            grouped = df.groupby(['company', 'title', 'soc_code', 'soc_title']).size().reset_index(name='count')
            print(f"   📉 Found {len(grouped)} unique patterns.")

            for _, row in grouped.iterrows():
                key = (row['company'], row['title'])
                soc_key = str(row['soc_code'])
                
                if key not in master_counts: master_counts[key] = {}
                if soc_key not in master_counts[key]:
                    master_counts[key][soc_key] = {
                        'name': str(row['soc_title']),
                        'count': 0,
                        'years': set(),
                        'year_counts': {},
                    }
                
                row_count = int(row['count'])
                master_counts[key][soc_key]['count'] += row_count
                master_counts[key][soc_key]['years'].add(year)
                year_key = str(year)
                master_counts[key][soc_key]['year_counts'][year_key] = (
                    master_counts[key][soc_key]['year_counts'].get(year_key, 0) + row_count
                )
            
            del df; del grouped; gc.collect()

        except Exception as e:
            print(f"   ❌ Error: {e}")

    print("\n🏁 Splitting & Saving Shards...")

    # 3. SHARDING LOGIC
    # We group the final big dictionary into smaller dictionaries based on prefix
    shards = {} 

    for (company, title), soc_candidates in master_counts.items():
        
        candidate_list = []
        for code, data in soc_candidates.items():
            # Omit unused "o" O*NET display list to shrink shard payloads (~21% smaller on ER.json).
            candidate_list.append({
                "s": code,
                "t": data['name'],
                "n": data['count'],
                "y": sorted(list(data['years'])),
                "yc": {k: data['year_counts'][k] for k in sorted(data['year_counts'])},
            })
        
        candidate_list.sort(key=lambda x: x['n'], reverse=True)
        filtered = [c for c in candidate_list if c['n'] >= 3 or len(candidate_list) == 1][:3]
        if not filtered: continue
        
        # Determine which file this belongs to
        shard_key = get_shard_key(company)
        
        if shard_key not in shards:
            shards[shard_key] = {}
        
        if company not in shards[shard_key]:
            shards[shard_key][company] = {}
            
        shards[shard_key][company][title] = filtered

    # 4. Save each shard as a separate file
    count = 0
    for key, data in shards.items():
        with open(f'{OUTPUT_DIR}/{key}.json', 'w') as f:
            json.dump(data, f, separators=(',', ':'))
        count += 1
        
    print(f"✅ DONE! Created {count} database shards in {OUTPUT_DIR}")
    print("   (Each file is now tiny and Git-safe!)")

if __name__ == "__main__":
    process_files()