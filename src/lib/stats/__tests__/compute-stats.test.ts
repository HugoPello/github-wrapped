import { describe, expect, it } from "vitest";

import { WrappedStatsSchema, type HourlyActivity } from "@/types/wrapped";

import {
  DEFAULT_LANGUAGE_COLOR,
  buildYearSeries,
  classifyTimeOfDay,
  computeHourlyActivity,
  computeStreaks,
  computeTopLanguages,
  computeTopRepos,
  computeTotalStars,
  computeWrappedStats,
  localHourOf,
  normalizeLanguageColor,
} from "../compute-stats";
import type { ContributionDayInput, RepositoryInput, StatsInput } from "../types";

const days = (entries: Record<string, number>): ContributionDayInput[] =>
  Object.entries(entries).map(([date, count]) => ({ date, count }));

function repo(overrides: Partial<RepositoryInput> & { fullName: string }): RepositoryInput {
  const name = overrides.fullName.split("/")[1] ?? overrides.fullName;
  return {
    name,
    description: null,
    url: `https://github.com/${overrides.fullName}`,
    stars: 0,
    forks: 0,
    primaryLanguage: null,
    languages: [],
    commitsInYear: 0,
    isOwnedByUser: true,
    ...overrides,
  };
}

/** Builds hourly activity from a sparse `{ hour: commits }` map. */
function hourly(map: Record<number, number>): HourlyActivity[] {
  return Array.from({ length: 24 }, (_, hour) => ({ hour, commits: map[hour] ?? 0 }));
}

function baseInput(overrides: Partial<StatsInput> = {}): StatsInput {
  return {
    year: 2025,
    asOf: "2025-12-31",
    totals: { contributions: 0, commits: 0, pullRequests: 0, issues: 0, reviews: 0 },
    calendar: [],
    repositories: [],
    commitTimestamps: [],
    ...overrides,
  };
}

describe("buildYearSeries", () => {
  it("covers every day of a regular year and a leap year", () => {
    expect(buildYearSeries(2025, [])).toHaveLength(365);
    expect(buildYearSeries(2024, [])).toHaveLength(366);
    expect(buildYearSeries(2024, []).some((day) => day.date === "2024-02-29")).toBe(true);
  });

  it("ignores days outside the year and clamps to asOf", () => {
    const series = buildYearSeries(
      2025,
      days({ "2024-12-31": 5, "2025-01-01": 2, "2025-03-10": 4, "2026-01-01": 9 }),
      "2025-03-01",
    );
    expect(series).toHaveLength(31 + 28 + 1);
    expect(series.reduce((acc, day) => acc + day.count, 0)).toBe(2);
    expect(series.at(-1)?.date).toBe("2025-03-01");
  });
});

describe("computeStreaks", () => {
  it("finds the longest streak and its range across a month boundary", () => {
    const series = buildYearSeries(
      2025,
      days({ "2025-01-30": 1, "2025-01-31": 3, "2025-02-01": 1, "2025-02-02": 2, "2025-03-01": 1 }),
    );
    const result = computeStreaks(series);
    expect(result.longestStreak).toBe(4);
    expect(result.longestStreakRange).toEqual({ start: "2025-01-30", end: "2025-02-02" });
    expect(result.currentStreak).toBe(0);
  });

  it("handles Feb 29 in leap years as part of a streak", () => {
    const series = buildYearSeries(2024, days({ "2024-02-28": 1, "2024-02-29": 1, "2024-03-01": 1 }));
    expect(computeStreaks(series).longestStreak).toBe(3);
  });

  it("counts a streak running into Dec 31 as the current streak", () => {
    const series = buildYearSeries(2025, days({ "2025-12-29": 1, "2025-12-30": 1, "2025-12-31": 1 }));
    const result = computeStreaks(series);
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreakRange).toEqual({ start: "2025-12-29", end: "2025-12-31" });
  });

  it("keeps the current streak alive when today has no contributions yet", () => {
    const series = buildYearSeries(2026, days({ "2026-06-08": 1, "2026-06-09": 1 }), "2026-06-10");
    expect(computeStreaks(series, true).currentStreak).toBe(2);
    expect(computeStreaks(series, false).currentStreak).toBe(0);
  });

  it("returns zeros and a null range without activity", () => {
    expect(computeStreaks(buildYearSeries(2025, []))).toEqual({
      longestStreak: 0,
      longestStreakRange: null,
      currentStreak: 0,
    });
  });
});

describe("hour-of-day sampling", () => {
  it("uses the wall-clock hour for timestamps with explicit offsets", () => {
    expect(localHourOf("2025-03-01T23:15:00+02:00")).toBe(23);
    expect(localHourOf("2025-03-01T01:00:00-05:00")).toBe(1);
  });

  it("shifts UTC timestamps by the configured offset", () => {
    expect(localHourOf("2025-03-01T23:30:00Z")).toBe(23);
    expect(localHourOf("2025-03-01T23:30:00Z", 120)).toBe(1);
    expect(localHourOf("2025-03-01T01:30:00Z", -180)).toBe(22);
  });

  it("returns null for garbage", () => {
    expect(localHourOf("not-a-date")).toBeNull();
    expect(localHourOf("2025-03-01")).toBeNull();
  });

  it("produces 24 zero buckets when no commits were sampled", () => {
    const { hourlyActivity, sampledCommitCount } = computeHourlyActivity([]);
    expect(hourlyActivity).toHaveLength(24);
    expect(hourlyActivity.every((h) => h.commits === 0)).toBe(true);
    expect(sampledCommitCount).toBe(0);
  });

  it("skips invalid timestamps when counting the sample", () => {
    const result = computeHourlyActivity(["2025-01-01T10:00:00Z", "bogus", "2025-01-02T10:59:59Z"]);
    expect(result.sampledCommitCount).toBe(2);
    expect(result.hourlyActivity[10]?.commits).toBe(2);
  });
});

describe("classifyTimeOfDay", () => {
  it("detects night owls", () => {
    expect(classifyTimeOfDay(hourly({ 23: 10, 0: 8, 1: 5, 14: 10 }))).toBe("night-owl");
  });

  it("detects early birds", () => {
    expect(classifyTimeOfDay(hourly({ 6: 6, 7: 6, 12: 10, 15: 8 }))).toBe("early-bird");
  });

  it("detects nine-to-fivers", () => {
    expect(classifyTimeOfDay(hourly({ 9: 10, 11: 10, 14: 10, 16: 10, 20: 4 }))).toBe("nine-to-five");
  });

  it("detects evening grinders", () => {
    expect(classifyTimeOfDay(hourly({ 18: 10, 19: 10, 20: 5, 11: 10, 14: 5 }))).toBe("evening-grinder");
  });

  it("falls back to balanced for spread-out or tiny samples", () => {
    expect(classifyTimeOfDay(hourly(Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h, 2]))))).toBe(
      "balanced",
    );
    expect(classifyTimeOfDay(hourly({ 2: 3 }))).toBe("balanced");
    expect(classifyTimeOfDay(hourly({}))).toBe("balanced");
  });
});

describe("languages", () => {
  it("normalizes nullable or invalid colors", () => {
    expect(normalizeLanguageColor(null)).toBe(DEFAULT_LANGUAGE_COLOR);
    expect(normalizeLanguageColor("blue")).toBe(DEFAULT_LANGUAGE_COLOR);
    expect(normalizeLanguageColor("#3178c6")).toBe("#3178c6");
  });

  it("aggregates bytes across active repos, caps at 6 and rounds percentages", () => {
    const repositories = [
      repo({
        fullName: "me/a",
        commitsInYear: 10,
        languages: [
          { name: "TypeScript", color: "#3178c6", bytes: 2000 },
          { name: "Shell", color: null, bytes: 100 },
          { name: "L1", color: "#111111", bytes: 50 },
          { name: "L2", color: "#222222", bytes: 40 },
        ],
      }),
      repo({
        fullName: "me/b",
        commitsInYear: 1,
        languages: [
          { name: "TypeScript", color: "#3178c6", bytes: 1000 },
          { name: "L3", color: "#333333", bytes: 30 },
          { name: "L4", color: "#444444", bytes: 20 },
        ],
      }),
      // Not active this year: ignored because active repos exist.
      repo({ fullName: "me/old", languages: [{ name: "COBOL", color: "#000000", bytes: 999_999 }] }),
    ];
    const languages = computeTopLanguages(repositories);
    expect(languages).toHaveLength(6);
    expect(languages.map((l) => l.name)).not.toContain("COBOL");
    expect(languages[0]).toMatchObject({ name: "TypeScript", bytes: 3000 });
    expect(languages.find((l) => l.name === "Shell")?.color).toBe(DEFAULT_LANGUAGE_COLOR);
    for (const language of languages) {
      expect(Math.round(language.percentage * 10)).toBe(language.percentage * 10);
    }
    const total = languages.reduce((acc, l) => acc + l.percentage, 0);
    expect(total).toBeGreaterThan(99.5);
    expect(total).toBeLessThan(100.5);
  });

  it("falls back to all repos when none were active, and handles no languages", () => {
    const fallback = computeTopLanguages([
      repo({ fullName: "me/old", languages: [{ name: "Go", color: null, bytes: 10 }] }),
    ]);
    expect(fallback).toEqual([{ name: "Go", color: DEFAULT_LANGUAGE_COLOR, bytes: 10, percentage: 100 }]);
    expect(computeTopLanguages([])).toEqual([]);
  });
});

describe("repos & stars", () => {
  const repositories = [
    repo({ fullName: "me/stars", stars: 500, commitsInYear: 3 }),
    repo({ fullName: "me/busy", stars: 1, commitsInYear: 90, primaryLanguage: { name: "Rust", color: null } }),
    repo({ fullName: "me/tie", stars: 50, commitsInYear: 3 }),
    repo({ fullName: "other/lib", stars: 10_000, commitsInYear: 20, isOwnedByUser: false }),
    repo({ fullName: "me/x", commitsInYear: 1 }),
    repo({ fullName: "me/y", commitsInYear: 0, stars: 7 }),
  ];

  it("sorts by commits in year, then stars, and caps at 5", () => {
    const top = computeTopRepos(repositories);
    expect(top.map((r) => r.fullName)).toEqual(["me/busy", "other/lib", "me/stars", "me/tie", "me/x"]);
    expect(top[0]?.primaryLanguageColor).toBe(DEFAULT_LANGUAGE_COLOR);
    expect(top[1]?.primaryLanguageColor).toBeNull();
  });

  it("sums stars only for owned repositories", () => {
    expect(computeTotalStars(repositories)).toBe(500 + 1 + 50 + 0 + 7);
  });
});

describe("computeWrappedStats", () => {
  const input = baseInput({
    year: 2024,
    asOf: "2024-12-31",
    totals: { contributions: 20, commits: 15, pullRequests: 3, issues: 1, reviews: 1 },
    calendar: days({
      "2024-01-06": 4, // Saturday
      "2024-01-07": 6, // Sunday
      "2024-01-08": 2, // Monday
      "2024-02-29": 8, // Thursday (leap day)
    }),
    repositories: [
      repo({
        fullName: "me/app",
        stars: 12,
        commitsInYear: 15,
        primaryLanguage: { name: "TypeScript", color: "#3178c6" },
        languages: [{ name: "TypeScript", color: "#3178c6", bytes: 100 }],
      }),
    ],
    commitTimestamps: [
      "2024-01-06T23:00:00Z",
      "2024-01-07T01:00:00Z",
      "2024-01-08T02:00:00Z",
      "2024-01-08T12:00:00Z",
    ],
  });

  it("produces stats that satisfy WrappedStatsSchema", () => {
    const stats = computeWrappedStats(input);
    expect(() => WrappedStatsSchema.parse(stats)).not.toThrow();
    expect(stats.monthlyActivity).toHaveLength(12);
    expect(stats.weekdayActivity).toHaveLength(7);
    expect(stats.hourlyActivity).toHaveLength(24);
  });

  it("computes calendar-derived stats", () => {
    const stats = computeWrappedStats(input);
    expect(stats.activeDays).toBe(4);
    expect(stats.longestStreak).toBe(3);
    expect(stats.longestStreakRange).toEqual({ start: "2024-01-06", end: "2024-01-08" });
    expect(stats.currentStreak).toBe(0);
    expect(stats.busiestDay).toEqual({ date: "2024-02-29", count: 8 });
    expect(stats.busiestMonth).toEqual({ month: 0, label: "Jan", contributions: 12 });
    expect(stats.busiestWeekday).toEqual({ day: 4, label: "Thu", contributions: 8 });
    expect(stats.weekendPercentage).toBe(50);
  });

  it("computes clock and repo stats", () => {
    const stats = computeWrappedStats(input);
    expect(stats.sampledCommitCount).toBe(4);
    expect(stats.lateNightPercentage).toBe(75);
    expect(stats.timeOfDayProfile).toBe("balanced"); // fewer than 10 sampled commits
    expect(stats.favoriteRepo?.fullName).toBe("me/app");
    expect(stats.totalStarsEarned).toBe(12);
    expect(stats.topLanguages).toEqual([{ name: "TypeScript", color: "#3178c6", bytes: 100, percentage: 100 }]);
  });

  it("handles an empty year without breaking the schema", () => {
    const stats = computeWrappedStats(baseInput());
    expect(() => WrappedStatsSchema.parse(stats)).not.toThrow();
    expect(stats.busiestDay).toBeNull();
    expect(stats.longestStreakRange).toBeNull();
    expect(stats.favoriteRepo).toBeNull();
    expect(stats.weekendPercentage).toBe(0);
    expect(stats.lateNightPercentage).toBe(0);
    expect(stats.busiestMonth.label).toBe("Jan");
  });

  it("is deterministic", () => {
    expect(computeWrappedStats(input)).toEqual(computeWrappedStats(input));
  });
});
