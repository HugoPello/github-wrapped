import { describe, expect, it } from "vitest";
import { DEMO_USERNAME, MOCK_WRAPPED_DATA, getMockWrappedData } from "@/lib/mocks";
import {
  DEFAULT_WRAPPED_YEAR,
  MONTH_LABELS,
  WEEKDAY_LABELS,
  WrappedDataSchema,
  type WrappedData,
} from "@/types/wrapped";

const sum = (values: readonly number[]): number => values.reduce((acc, value) => acc + value, 0);

function expectConsistent(data: WrappedData): void {
  const { stats } = data;

  expect(stats.monthlyActivity).toHaveLength(12);
  expect(stats.monthlyActivity.map((entry) => entry.month)).toEqual([...Array(12).keys()]);
  expect(stats.monthlyActivity.map((entry) => entry.label)).toEqual([...MONTH_LABELS]);

  expect(stats.weekdayActivity).toHaveLength(7);
  expect(stats.weekdayActivity.map((entry) => entry.day)).toEqual([...Array(7).keys()]);
  expect(stats.weekdayActivity.map((entry) => entry.label)).toEqual([...WEEKDAY_LABELS]);

  expect(stats.hourlyActivity).toHaveLength(24);
  expect(stats.hourlyActivity.map((entry) => entry.hour)).toEqual([...Array(24).keys()]);

  const monthlyTotal = sum(stats.monthlyActivity.map((entry) => entry.contributions));
  const weekdayTotal = sum(stats.weekdayActivity.map((entry) => entry.contributions));
  expect(monthlyTotal).toBe(stats.totalContributions);
  expect(weekdayTotal).toBe(stats.totalContributions);
  expect(stats.totalCommits + stats.totalPRs + stats.totalIssues + stats.totalReviews).toBe(
    stats.totalContributions,
  );
  expect(sum(stats.hourlyActivity.map((entry) => entry.commits))).toBe(stats.sampledCommitCount);

  const languageTotal = sum(stats.topLanguages.map((language) => language.percentage));
  expect(languageTotal).toBeGreaterThanOrEqual(99);
  expect(languageTotal).toBeLessThanOrEqual(101);

  const maxMonth = Math.max(...stats.monthlyActivity.map((entry) => entry.contributions));
  const maxWeekday = Math.max(...stats.weekdayActivity.map((entry) => entry.contributions));
  expect(stats.busiestMonth.contributions).toBe(maxMonth);
  expect(stats.busiestWeekday.contributions).toBe(maxWeekday);

  const weekend =
    ((stats.weekdayActivity[0]?.contributions ?? 0) + (stats.weekdayActivity[6]?.contributions ?? 0)) /
    stats.totalContributions;
  expect(stats.weekendPercentage).toBeCloseTo(weekend * 100, 0);

  expect(stats.activeDays).toBeLessThanOrEqual(366);
  expect(stats.longestStreak).toBeGreaterThanOrEqual(stats.currentStreak);
  expect(stats.longestStreakRange?.start.startsWith(String(stats.year))).toBe(true);
  expect(stats.busiestDay?.date.startsWith(String(stats.year))).toBe(true);
  expect(stats.favoriteRepo).toEqual(stats.topRepos[0]);
  expect(data.isDemo).toBe(true);
}

describe("MOCK_WRAPPED_DATA", () => {
  it("matches WrappedDataSchema", () => {
    expect(WrappedDataSchema.safeParse(MOCK_WRAPPED_DATA).success).toBe(true);
  });

  it("is internally consistent", () => {
    expectConsistent(MOCK_WRAPPED_DATA);
    expect(MOCK_WRAPPED_DATA.user.username).toBe(DEMO_USERNAME);
    expect(MOCK_WRAPPED_DATA.stats.year).toBe(DEFAULT_WRAPPED_YEAR);
    expect(MOCK_WRAPPED_DATA.stats.timeOfDayProfile).toBe("night-owl");
  });
});

describe("getMockWrappedData", () => {
  it("customizes username and year and stays schema-valid", () => {
    const data = getMockWrappedData("alice", 2025);

    expect(WrappedDataSchema.safeParse(data).success).toBe(true);
    expectConsistent(data);
    expect(data.user.username).toBe("alice");
    expect(data.user.profileUrl).toBe("https://github.com/alice");
    expect(data.stats.year).toBe(2025);
    expect(data.stats.topRepos.every((repo) => repo.fullName.startsWith("alice/"))).toBe(true);
    expect(data.copy.introLine).toContain("@alice");
    expect(data.copy.introLine).toContain("2025");
  });

  it("returns a fresh copy that does not mutate the canonical mock", () => {
    const data = getMockWrappedData();
    data.stats.totalCommits = 0;
    data.stats.monthlyActivity[0]!.contributions = 0;

    expect(MOCK_WRAPPED_DATA.stats.totalCommits).not.toBe(0);
    expect(MOCK_WRAPPED_DATA.stats.monthlyActivity[0]?.contributions).not.toBe(0);
  });

  it("falls back to demo defaults for blank or invalid input", () => {
    const blank = getMockWrappedData("  ", Number.NaN);
    expect(blank.user.username).toBe(DEMO_USERNAME);
    expect(blank.stats.year).toBe(DEFAULT_WRAPPED_YEAR);

    const invalid = getMockWrappedData("alice bob/../../", 1999);
    expect(WrappedDataSchema.safeParse(invalid).success).toBe(true);
    expect(invalid.user.username).toBe(DEMO_USERNAME);
    expect(invalid.stats.year).toBe(DEFAULT_WRAPPED_YEAR);
  });
});
