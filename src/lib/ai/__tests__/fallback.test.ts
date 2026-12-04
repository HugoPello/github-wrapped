import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";

import { MOCK_WRAPPED_DATA } from "@/lib/mocks";
import { WrappedCopySchema, type WrappedStats } from "@/types/wrapped";

import { generateWrappedCopy } from "../copywriter";
import { buildFallbackCopy } from "../fallback";

const user = MOCK_WRAPPED_DATA.user;
const baseStats = MOCK_WRAPPED_DATA.stats;

const profiles: Record<string, WrappedStats> = {
  "night-owl": { ...baseStats, timeOfDayProfile: "night-owl", lateNightPercentage: 41.2 },
  "early-bird": { ...baseStats, timeOfDayProfile: "early-bird", lateNightPercentage: 2 },
  "nine-to-five": { ...baseStats, timeOfDayProfile: "nine-to-five" },
  "evening-grinder": { ...baseStats, timeOfDayProfile: "evening-grinder" },
  balanced: { ...baseStats, timeOfDayProfile: "balanced" },
  "no favorite repo": { ...baseStats, favoriteRepo: null, topRepos: [] },
  "no languages": { ...baseStats, topLanguages: [] },
  "no sampled commits": {
    ...baseStats,
    sampledCommitCount: 0,
    hourlyActivity: baseStats.hourlyActivity.map((h) => ({ ...h, commits: 0 })),
  },
  "tiny year": {
    ...baseStats,
    totalContributions: 1,
    activeDays: 1,
    longestStreak: 1,
    weekendPercentage: 0,
    topLanguages: [],
    favoriteRepo: null,
  },
};

describe("buildFallbackCopy", () => {
  it.each(Object.entries(profiles))("returns schema-valid copy for %s", (_label, stats) => {
    const copy = buildFallbackCopy(user, stats);
    expect(() => WrappedCopySchema.parse(copy)).not.toThrow();
    expect(copy.generatedBy).toBe("fallback");
    for (const value of Object.values(copy)) expect(value.length).toBeGreaterThan(0);
  });

  it("is deterministic for the same input", () => {
    expect(buildFallbackCopy(user, baseStats)).toEqual(buildFallbackCopy(user, baseStats));
  });

  it("grounds lines in real stats", () => {
    const copy = buildFallbackCopy(user, profiles["night-owl"] ?? baseStats);
    expect(copy.clockRoast).toContain("41.2%");
    expect(copy.introLine).toContain(String(baseStats.year));
    expect(copy.introLine).toContain(baseStats.totalContributions.toLocaleString("en-US"));
    expect(copy.shareQuote).toContain("#GitHubWrapped");
  });

  it("mentions the mystery when there is no favorite repo or language", () => {
    const copy = buildFallbackCopy(user, profiles["tiny year"] ?? baseStats);
    expect(copy.repoRoast).toMatch(/no favorite repo/i);
    expect(copy.languageRoast).toMatch(/no dominant language/i);
    expect(copy.introLine).toContain("1 contribution.");
  });

  it("uses a different archetype per time-of-day profile", () => {
    const titles = new Set(
      ["night-owl", "early-bird", "nine-to-five", "evening-grinder", "balanced"].map(
        (key) => buildFallbackCopy(user, profiles[key] ?? baseStats).archetypeTitle,
      ),
    );
    expect(titles.size).toBe(5);
  });
});

describe("generateWrappedCopy", () => {
  it("returns fallback copy when no API key is configured", async () => {
    const copy = await generateWrappedCopy(user, baseStats, { apiKey: "" });
    expect(copy.generatedBy).toBe("fallback");
  });

  it("falls back when the model throws", async () => {
    const onFallback = vi.fn();
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        throw new Error("boom");
      },
    });
    const copy = await generateWrappedCopy(user, baseStats, { model, onFallback });
    expect(copy.generatedBy).toBe("fallback");
    expect(onFallback).toHaveBeenCalledOnce();
  });

  it("falls back when the model returns output that fails validation", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: "text", text: JSON.stringify({ archetypeTitle: "Only one field" }) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
        warnings: [],
      }),
    });
    const copy = await generateWrappedCopy(user, baseStats, { model });
    expect(copy.generatedBy).toBe("fallback");
  });

  it("attaches generatedBy: gemini to valid model output", async () => {
    const geminiCopy = {
      archetypeTitle: "The Midnight Merger",
      archetypeSubtitle: "Ships at 2 AM, explains at 10.",
      archetypeEmoji: "🦉",
      introLine: "Hey there, let's rewind your year.",
      activityRoast: "A long streak. Grass misses you.",
      languageRoast: "TypeScript all day.",
      repoRoast: "One repo to rule them all.",
      clockRoast: "Night shift, every shift.",
      finalVerdict: "Certified menace to CI runners.",
      shareQuote: "I'm The Midnight Merger. #GitHubWrapped",
    };
    const model = new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: "text", text: JSON.stringify(geminiCopy) }],
        finishReason: { unified: "stop", raw: "stop" },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 1, text: 1, reasoning: 0 },
        },
        warnings: [],
      }),
    });
    const copy = await generateWrappedCopy(user, baseStats, { model });
    expect(copy).toEqual({ ...geminiCopy, generatedBy: "gemini" });
  });
});
