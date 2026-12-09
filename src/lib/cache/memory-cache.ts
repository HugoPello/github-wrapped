import type { WrappedData } from "@/types/wrapped";

export const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;
export const DEFAULT_CACHE_MAX_ENTRIES = 500;

/**
 * Cache of generated wrapped payloads keyed by `(username, year)`.
 *
 * Async on purpose so a remote store (e.g. Upstash Redis) can implement the
 * same interface without touching callers.
 */
export interface WrappedCache {
  get(username: string, year: number): Promise<WrappedData | null>;
  set(username: string, year: number, data: WrappedData, ttlMs?: number): Promise<void>;
  delete(username: string, year: number): Promise<boolean>;
  clear(): Promise<void>;
}

/** Case-insensitive cache key: GitHub logins are case-insensitive. */
export function buildCacheKey(username: string, year: number): string {
  return `${username.trim().toLowerCase()}:${year}`;
}

export interface MemoryCacheOptions {
  ttlMs?: number;
  maxEntries?: number;
  /** Injectable clock (epoch ms) for tests. */
  now?: () => number;
}

interface Entry {
  data: WrappedData;
  expiresAt: number;
}

/**
 * In-memory TTL + LRU cache. `Map` preserves insertion order, so re-inserting
 * on read moves an entry to the "most recently used" end and the first key is
 * always the least recently used one.
 */
export class MemoryWrappedCache implements WrappedCache {
  private readonly entries = new Map<string, Entry>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(options: MemoryCacheOptions = {}) {
    this.ttlMs = Math.max(0, options.ttlMs ?? DEFAULT_CACHE_TTL_MS);
    this.maxEntries = Math.max(1, Math.floor(options.maxEntries ?? DEFAULT_CACHE_MAX_ENTRIES));
    this.now = options.now ?? Date.now;
  }

  get size(): number {
    return this.entries.size;
  }

  async get(username: string, year: number): Promise<WrappedData | null> {
    const key = buildCacheKey(username, year);
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key);
      return null;
    }
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.data;
  }

  async set(username: string, year: number, data: WrappedData, ttlMs?: number): Promise<void> {
    const key = buildCacheKey(username, year);
    const effectiveTtl = ttlMs !== undefined ? Math.max(0, ttlMs) : this.ttlMs;
    this.entries.delete(key);
    this.entries.set(key, { data, expiresAt: this.now() + effectiveTtl });
    this.evict();
  }

  async delete(username: string, year: number): Promise<boolean> {
    return this.entries.delete(buildCacheKey(username, year));
  }

  async clear(): Promise<void> {
    this.entries.clear();
  }

  private evict(): void {
    const now = this.now();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
  }
}
