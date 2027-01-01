import fs from "node:fs";
import path from "node:path";
import type {
  EmployerIndexEntry,
  EmployerManifest,
  EmployerProfile,
} from "./employerHelpers";

export * from "./employerHelpers";

const EMPLOYERS_DIR = path.join(process.cwd(), "src", "data", "employers");
const PROFILES_DIR = path.join(EMPLOYERS_DIR, "profiles");

let cachedIndex: EmployerIndexEntry[] | null = null;
let cachedManifest: EmployerManifest | null = null;

export function hasEmployerDataset(): boolean {
  return fs.existsSync(path.join(EMPLOYERS_DIR, "index.json"));
}

export function getEmployerManifest(): EmployerManifest | null {
  if (cachedManifest) return cachedManifest;
  const filePath = path.join(EMPLOYERS_DIR, "manifest.json");
  if (!fs.existsSync(filePath)) return null;
  cachedManifest = JSON.parse(fs.readFileSync(filePath, "utf8")) as EmployerManifest;
  return cachedManifest;
}

export function getEmployerIndex(): EmployerIndexEntry[] {
  if (cachedIndex) return cachedIndex;
  const filePath = path.join(EMPLOYERS_DIR, "index.json");
  if (!fs.existsSync(filePath)) return [];
  cachedIndex = JSON.parse(fs.readFileSync(filePath, "utf8")) as EmployerIndexEntry[];
  return cachedIndex;
}

export function getAllEmployerSlugs(): string[] {
  return getEmployerIndex().map((entry) => entry.slug);
}

export function getEmployerProfile(slug: string): EmployerProfile | null {
  // Defend against path traversal even though dynamicParams = false
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const filePath = path.join(PROFILES_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as EmployerProfile;
}
