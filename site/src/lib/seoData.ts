import fs from "fs";
import path from "path";
import topSocsData from "./topSocs.json";

export const US_STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "District of Columbia",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

export interface TopSocEntry {
  soc: string;
  title: string;
  filings: number;
}

export const TOP_SOCS: TopSocEntry[] = topSocsData as TopSocEntry[];

export const ALL_STATE_CODES = Object.keys(US_STATE_NAMES).sort();

export type TupleWagePayload = Record<string, [number, number, number, number]>;
export type CountiesMetadata = Record<string, [string, string]>;

const PUBLIC_DIR = path.join(process.cwd(), "public");

export function readCountiesMetadata(): CountiesMetadata {
  const filePath = path.join(PUBLIC_DIR, "counties.json");
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as CountiesMetadata;
}

export function readWageDataset(baseSoc: string, kind: "current" | "projected" = "current"): TupleWagePayload {
  const dir = kind === "current" ? "jobs-2026-27" : "jobs-2027-est";
  const filePath = path.join(PUBLIC_DIR, dir, `${baseSoc}.json`);
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as TupleWagePayload;
}

export function medianNumber(values: number[]): number {
  const valid = values.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 === 1 ? valid[mid] : Math.round((valid[mid - 1] + valid[mid]) / 2);
}

export interface StateCountyWageRow {
  fips: string;
  county: string;
  l1: number;
  l2: number;
  l3: number;
  l4: number;
  projL2: number;
}

export function getStateBenchmarkRows(stateCode: string, baseSoc = "15-1252"): StateCountyWageRow[] {
  const counties = readCountiesMetadata();
  const wages = readWageDataset(baseSoc, "current");
  const projected = readWageDataset(baseSoc, "projected");
  const rows: StateCountyWageRow[] = [];

  for (const [fips, [county, st]] of Object.entries(counties)) {
    if (st !== stateCode) continue;
    const tuple = wages[fips];
    if (!tuple || tuple[0] <= 0) continue;
    const projTuple = projected[fips];
    rows.push({
      fips,
      county,
      l1: tuple[0],
      l2: tuple[1],
      l3: tuple[2],
      l4: tuple[3],
      projL2: projTuple && projTuple[1] > 0 ? projTuple[1] : 0,
    });
  }

  return rows.sort((a, b) => b.l2 - a.l2 || a.county.localeCompare(b.county));
}

export interface StateSocSummary {
  soc: string;
  title: string;
  filings: number;
  medianL1: number;
  medianL2: number;
  medianL3: number;
  medianL4: number;
  projectedMedianL2: number;
  countyCount: number;
}

export function getStateTopSocSummaries(stateCode: string, limit = 15): StateSocSummary[] {
  const counties = readCountiesMetadata();
  const stateFips = Object.entries(counties)
    .filter(([, [, st]]) => st === stateCode)
    .map(([fips]) => fips);

  return TOP_SOCS.slice(0, limit).map((item) => {
    const wages = readWageDataset(item.soc, "current");
    const projected = readWageDataset(item.soc, "projected");
    const l1s: number[] = [];
    const l2s: number[] = [];
    const l3s: number[] = [];
    const l4s: number[] = [];
    const projL2s: number[] = [];
    for (const fips of stateFips) {
      const tuple = wages[fips];
      if (!tuple || tuple[0] <= 0) continue;
      l1s.push(tuple[0]);
      l2s.push(tuple[1]);
      l3s.push(tuple[2]);
      l4s.push(tuple[3]);
      const pTuple = projected[fips];
      if (pTuple && pTuple[1] > 0) projL2s.push(pTuple[1]);
    }
    return {
      soc: item.soc,
      title: item.title,
      filings: item.filings,
      medianL1: medianNumber(l1s),
      medianL2: medianNumber(l2s),
      medianL3: medianNumber(l3s),
      medianL4: medianNumber(l4s),
      projectedMedianL2: medianNumber(projL2s),
      countyCount: l1s.length,
    };
  });
}

export interface SocStateSummaryRow {
  state: string;
  stateName: string;
  counties: number;
  medianL1: number;
  medianL2: number;
  medianL3: number;
  medianL4: number;
  projectedMedianL2: number;
  highestL2County: string;
  highestL2Fips: string;
  highestL2Value: number;
}

export interface SocPageData {
  soc: string;
  title: string;
  filings: number;
  totalValidCounties: number;
  nationalMedian: [number, number, number, number];
  projectedMedian: [number, number, number, number];
  stateRows: SocStateSummaryRow[];
  topCounties: {
    fips: string;
    county: string;
    state: string;
    l1: number;
    l2: number;
    l3: number;
    l4: number;
    projL2: number;
  }[];
}

export function getSocPageData(baseSoc: string): SocPageData | null {
  const entry = TOP_SOCS.find((item) => item.soc === baseSoc);
  if (!entry) return null;

  const counties = readCountiesMetadata();
  const current = readWageDataset(baseSoc, "current");
  const projected = readWageDataset(baseSoc, "projected");

  const byState: Record<
    string,
    { fips: string; county: string; tuple: [number, number, number, number]; projL2: number }[]
  > = {};
  const allCurrent: [number, number, number, number][] = [];
  const allProjected: [number, number, number, number][] = [];
  const allCountyRows: {
    fips: string;
    county: string;
    state: string;
    l1: number;
    l2: number;
    l3: number;
    l4: number;
    projL2: number;
  }[] = [];

  for (const [fips, [county, st]] of Object.entries(counties)) {
    if (!US_STATE_NAMES[st]) continue;
    const tuple = current[fips];
    if (!tuple || tuple[0] <= 0) continue;
    allCurrent.push(tuple);
    const projTuple = projected[fips];
    if (projTuple && projTuple[0] > 0) allProjected.push(projTuple);
    const projL2 = projTuple && projTuple[1] > 0 ? projTuple[1] : 0;

    if (!byState[st]) byState[st] = [];
    byState[st].push({ fips, county, tuple, projL2 });
    allCountyRows.push({
      fips,
      county,
      state: st,
      l1: tuple[0],
      l2: tuple[1],
      l3: tuple[2],
      l4: tuple[3],
      projL2,
    });
  }

  const stateRows: SocStateSummaryRow[] = Object.entries(byState)
    .map(([state, list]) => {
      const highest = [...list].sort((a, b) => b.tuple[1] - a.tuple[1])[0];
      return {
        state,
        stateName: US_STATE_NAMES[state],
        counties: list.length,
        medianL1: medianNumber(list.map((i) => i.tuple[0])),
        medianL2: medianNumber(list.map((i) => i.tuple[1])),
        medianL3: medianNumber(list.map((i) => i.tuple[2])),
        medianL4: medianNumber(list.map((i) => i.tuple[3])),
        projectedMedianL2: medianNumber(list.map((i) => i.projL2)),
        highestL2County: highest.county,
        highestL2Fips: highest.fips,
        highestL2Value: highest.tuple[1],
      };
    })
    .sort((a, b) => b.medianL2 - a.medianL2);

  const topCounties = [...allCountyRows].sort((a, b) => b.l2 - a.l2).slice(0, 15);

  return {
    soc: entry.soc,
    title: entry.title,
    filings: entry.filings,
    totalValidCounties: allCurrent.length,
    nationalMedian: [
      medianNumber(allCurrent.map((t) => t[0])),
      medianNumber(allCurrent.map((t) => t[1])),
      medianNumber(allCurrent.map((t) => t[2])),
      medianNumber(allCurrent.map((t) => t[3])),
    ],
    projectedMedian: [
      medianNumber(allProjected.map((t) => t[0])),
      medianNumber(allProjected.map((t) => t[1])),
      medianNumber(allProjected.map((t) => t[2])),
      medianNumber(allProjected.map((t) => t[3])),
    ],
    stateRows,
    topCounties,
  };
}
