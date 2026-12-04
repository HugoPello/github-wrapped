import { MemoryWrappedCache, type WrappedCache } from "./memory-cache";

export {
  DEFAULT_CACHE_MAX_ENTRIES,
  DEFAULT_CACHE_TTL_MS,
  MemoryWrappedCache,
  buildCacheKey,
} from "./memory-cache";
export type { MemoryCacheOptions, WrappedCache } from "./memory-cache";

const globalForCache = globalThis as typeof globalThis & { __githubWrappedCache?: WrappedCache };

/**
 * Process-wide cache singleton (kept on `globalThis` so it survives dev hot reloads).
 * Swap the implementation here to move to a shared store such as Upstash Redis.
 */
export function getWrappedCache(): WrappedCache {
  globalForCache.__githubWrappedCache ??= new MemoryWrappedCache();
  return globalForCache.__githubWrappedCache;
}
