import { describe, expect, it } from "vitest";

import { getMockWrappedData } from "@/lib/mocks";

import { getWrappedCache } from "..";
import { MemoryWrappedCache, buildCacheKey } from "../memory-cache";

function createClock(start = 1_000_000) {
  let now = start;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

const data = getMockWrappedData("octocat", 2025);

describe("MemoryWrappedCache", () => {
  it("builds case-insensitive keys", () => {
    expect(buildCacheKey("OctoCat", 2025)).toBe("octocat:2025");
    expect(buildCacheKey(" octocat ", 2025)).toBe("octocat:2025");
  });

  it("returns cached entries and misses unknown keys", async () => {
    const cache = new MemoryWrappedCache();
    expect(await cache.get("octocat", 2025)).toBeNull();
    await cache.set("octocat", 2025, data);
    expect(await cache.get("octocat", 2025)).toBe(data);
    expect(await cache.get("octocat", 2024)).toBeNull();
  });

  it("treats usernames case-insensitively", async () => {
    const cache = new MemoryWrappedCache();
    await cache.set("OctoCat", 2025, data);
    expect(await cache.get("octocat", 2025)).toBe(data);
    expect(await cache.get("OCTOCAT", 2025)).toBe(data);
  });

  it("expires entries after the TTL", async () => {
    const clock = createClock();
    const cache = new MemoryWrappedCache({ ttlMs: 1000, now: clock.now });
    await cache.set("octocat", 2025, data);
    clock.advance(999);
    expect(await cache.get("octocat", 2025)).toBe(data);
    clock.advance(1);
    expect(await cache.get("octocat", 2025)).toBeNull();
    expect(cache.size).toBe(0);
  });

  it("evicts the least recently used entry beyond maxEntries", async () => {
    const cache = new MemoryWrappedCache({ maxEntries: 2 });
    await cache.set("a", 2025, data);
    await cache.set("b", 2025, data);
    await cache.get("a", 2025); // "a" is now most recently used
    await cache.set("c", 2025, data);
    expect(cache.size).toBe(2);
    expect(await cache.get("b", 2025)).toBeNull();
    expect(await cache.get("a", 2025)).toBe(data);
    expect(await cache.get("c", 2025)).toBe(data);
  });

  it("deletes and clears entries", async () => {
    const cache = new MemoryWrappedCache();
    await cache.set("a", 2025, data);
    await cache.set("b", 2025, data);
    expect(await cache.delete("A", 2025)).toBe(true);
    expect(await cache.delete("a", 2025)).toBe(false);
    await cache.clear();
    expect(cache.size).toBe(0);
  });

  it("exposes a process-wide singleton", () => {
    expect(getWrappedCache()).toBe(getWrappedCache());
  });
});
