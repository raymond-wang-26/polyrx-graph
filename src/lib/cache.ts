interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 1000 * 60 * 30; // 30 minutes
const MAX_ENTRIES = 200;

const globalStore = globalThis as typeof globalThis & {
  __polyrxCache?: Map<string, CacheEntry<unknown>>;
};

function getStore(): Map<string, CacheEntry<unknown>> {
  if (!globalStore.__polyrxCache) {
    globalStore.__polyrxCache = new Map();
  }
  return globalStore.__polyrxCache;
}

export function normalizeCacheKey(items: string[], context: string[] = []): string {
  const sortedItems = [...new Set(items.map((i) => i.trim().toLowerCase()))]
    .filter(Boolean)
    .sort();
  const sortedContext = [...new Set(context.map((c) => c.trim().toLowerCase()))]
    .filter(Boolean)
    .sort();
  return `${sortedItems.join("|")}::${sortedContext.join("|")}`;
}

export function getCached<T>(key: string): T | null {
  const store = getStore();
  const entry = store.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }

  // Refresh insertion order for basic LRU eviction
  store.delete(key);
  store.set(key, entry);
  return entry.value as T;
}

export function setCached<T>(
  key: string,
  value: T,
  ttlMs: number = DEFAULT_TTL_MS
): void {
  const store = getStore();
  if (store.has(key)) {
    store.delete(key);
  } else if (store.size >= MAX_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

export function makeDrugId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
