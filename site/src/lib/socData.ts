export interface SocSearchEntry {
  code: string;
  base_soc: string;
  title: string;
}

export interface SocFullEntry extends SocSearchEntry {
  description?: string;
  tech_examples?: string[];
}

const SOC_REQUEST_TIMEOUT_MS = 15_000;

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SOC_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

let cachedIndex: SocSearchEntry[] | null = null;
let indexRequest: Promise<SocSearchEntry[]> | null = null;

let cachedFull: SocFullEntry[] | null = null;
let fullRequest: Promise<SocFullEntry[]> | null = null;

/** Fetches and caches the compact SOC search index (~87 KB). */
export async function loadSocSearchIndex(): Promise<SocSearchEntry[]> {
  if (cachedIndex) return cachedIndex;
  if (!indexRequest) {
    indexRequest = fetchWithTimeout("/soc_search_index.json")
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
    fullRequest = fetchWithTimeout("/soc_data.json")
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load SOC details (${res.status})`);
        const data = (await res.json()) as SocFullEntry[];
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("SOC details payload is empty");
        }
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
