export interface SocSearchEntry {
  code: string;
  base_soc: string;
  title: string;
}

export interface SocFullEntry extends SocSearchEntry {
  description?: string;
  tech_examples?: string[];
}

let cachedIndex: SocSearchEntry[] | null = null;
let indexRequest: Promise<SocSearchEntry[]> | null = null;

let cachedFull: SocFullEntry[] | null = null;
let fullRequest: Promise<SocFullEntry[]> | null = null;

/** Fetches and caches the compact SOC search index (~87 KB). */
export async function loadSocSearchIndex(): Promise<SocSearchEntry[]> {
  if (cachedIndex) return cachedIndex;
  if (!indexRequest) {
    indexRequest = fetch("/soc_search_index.json")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load SOC index (${res.status})`);
        const data = (await res.json()) as SocSearchEntry[];
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("SOC search index is empty");
        }
        cachedIndex = data;
        return data;
      })
      .catch((error) => {
        indexRequest = null;
        throw error;
      });
  }
  return indexRequest;
}

/** Lazy-fetches and caches the full SOC metadata (~912 KB) only when requested. */
export async function loadSocFullData(): Promise<SocFullEntry[]> {
  if (cachedFull) return cachedFull;
  if (!fullRequest) {
    fullRequest = fetch("/soc_data.json")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load SOC details (${res.status})`);
        const data = (await res.json()) as SocFullEntry[];
        if (!Array.isArray(data)) throw new Error("Invalid SOC details payload");
        cachedFull = data;
        return data;
      })
      .catch((error) => {
        fullRequest = null;
        throw error;
      });
  }
  return fullRequest;
}
