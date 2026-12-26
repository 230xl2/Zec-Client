/** Browser-side reads from the public, keyless Blockchair API for Zcash mainnet. */
export class DataSourceError extends Error {}

async function request(path: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`https://api.blockchair.com/zcash/${path}`);
  } catch {
    throw new DataSourceError("Couldn't reach the live data source. Check your connection and try again.");
  }
  if (res.status === 429 || res.status === 430 || res.status === 402) {
    throw new DataSourceError(
      "The public data source is limiting requests from your connection. Try again in a minute.",
    );
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new DataSourceError(`The live data source answered with an error (${res.status}).`);
  const json = (await res.json()) as { data?: unknown };
  return json.data ?? null;
}

/** How long an answer is reused before the data source is asked again. */
export const CACHE_AGE = {
  /** Network figures and the newest headers change with every block. */
  live: 45_000,
  /** A block or transaction looked up by ID rarely changes. */
  lookup: 5 * 60_000,
  /** "Nothing found" is asked again soon: a new block takes a moment to reach the data source. */
  missing: 15_000,
} as const;

const isEmpty = (data: unknown): boolean =>
  data === null || (typeof data === "object" && Object.keys(data).length === 0);

export type Cached = {
  data: unknown;
  /** When the data source answered, in milliseconds since 1970. */
  fetchedAt: number;
  /** True when a refresh failed and an older saved answer is shown instead. */
  stale: boolean;
};

type Entry = { data: unknown; fetchedAt: number };

const PREFIX = "zec-cache:";
const KEEP_FOR = 60 * 60_000;
const memory = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry>>();

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function ourKeys(store: Storage): string[] {
  const keys: string[] = [];
  for (let i = 0; i < store.length; i += 1) {
    const key = store.key(i);
    if (key?.startsWith(PREFIX)) keys.push(key);
  }
  return keys;
}

function parseEntry(raw: string | null): Entry | null {
  if (!raw) return null;
  try {
    const entry = record(JSON.parse(raw));
    const fetchedAt = entry?.["fetchedAt"];
    return entry && typeof fetchedAt === "number" ? { data: entry["data"] ?? null, fetchedAt } : null;
  } catch {
    return null;
  }
}

function read(path: string): Entry | null {
  const held = memory.get(path);
  if (held) return held;
  let raw: string | null = null;
  try {
    raw = storage()?.getItem(PREFIX + path) ?? null;
  } catch {
    // Server runtimes can expose a localStorage stub that throws on use.
    return null;
  }
  const saved = parseEntry(raw);
  if (saved) memory.set(path, saved);
  return saved;
}

function write(path: string, entry: Entry): void {
  memory.set(path, entry);
  const store = storage();
  if (!store) return;
  try {
    for (const key of ourKeys(store)) {
      const old = parseEntry(store.getItem(key));
      if (!old || entry.fetchedAt - old.fetchedAt > KEEP_FOR) store.removeItem(key);
    }
    store.setItem(PREFIX + path, JSON.stringify(entry));
  } catch {
    // Storage is full or blocked: the in-memory copy still serves this visit.
  }
}

export function clearBlockchairCache(): void {
  memory.clear();
  inflight.clear();
  try {
    const store = storage();
    if (store) for (const key of ourKeys(store)) store.removeItem(key);
  } catch {
    // Same throwing stub as in read(): nothing persistent to clear.
  }
}

/**
 * Reads from the data source, reusing an answer younger than `maxAge` and sharing one request
 * between simultaneous callers. When a refresh fails, the last saved answer is returned as stale.
 */
export async function blockchairCached(path: string, maxAge: number = CACHE_AGE.live): Promise<Cached> {
  const saved = read(path);
  const reuseFor = saved && isEmpty(saved.data) ? Math.min(maxAge, CACHE_AGE.missing) : maxAge;
  if (saved && Date.now() - saved.fetchedAt < reuseFor) return { ...saved, stale: false };

  let pending = inflight.get(path);
  if (!pending) {
    pending = request(path)
      .then((data) => {
        const entry = { data, fetchedAt: Date.now() };
        write(path, entry);
        return entry;
      })
      .finally(() => inflight.delete(path));
    inflight.set(path, pending);
  }
  try {
    return { ...(await pending), stale: false };
  } catch (error) {
    if (saved && error instanceof DataSourceError) return { ...saved, stale: true };
    throw error;
  }
}

export async function blockchair(path: string, maxAge: number = CACHE_AGE.live): Promise<unknown> {
  return (await blockchairCached(path, maxAge)).data;
}

export const num = (value: unknown): number => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
};

export const str = (value: unknown): string => (typeof value === "string" ? value : "");

export const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
