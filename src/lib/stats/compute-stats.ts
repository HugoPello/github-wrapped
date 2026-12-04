/**
 * Pure, deterministic analytics for GitHub Wrapped.
 *
 * Every function in this module is side-effect free: no network, no clock, no
 * randomness. Given the same {@link StatsInput} it always returns the same
 * {@link WrappedStats}.
 */
import {
  MONTH_LABELS,
  WEEKDAY_LABELS,
  type BusiestDay,
  type DateRange,
  type HourlyActivity,
  type LanguageStat,
  type MonthlyActivity,
  type RepoHighlight,
  type TimeOfDayProfile,
  type WeekdayActivity,
  type WrappedStats,
} from "@/types/wrapped";

import type { ContributionDayInput, RepositoryInput, StatsInput } from "./types";

/** Fallback color for languages GitHub returns without a linguist color. */
export const DEFAULT_LANGUAGE_COLOR = "#8b949e";
export const MAX_TOP_LANGUAGES = 6;
export const MAX_TOP_REPOS = 5;

/** Hours counted as "late night": 22:00 – 04:59. */
export const LATE_NIGHT_HOURS: ReadonlySet<number> = new Set([22, 23, 0, 1, 2, 3, 4]);

const DAY_MS = 86_400_000;
const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

const sum = (values: readonly number[]): number => values.reduce((acc, value) => acc + value, 0);

export const roundTo1 = (value: number): number => Math.round(value * 10) / 10;

/** `part / total` as a 0–100 percentage rounded to one decimal (0 when `total` is 0). */
export function toPercentage(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, roundTo1((part / total) * 100)));
}

const safeCount = (value: number): number =>
  Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;

/** Parses `YYYY-MM-DD` into a UTC epoch-ms timestamp (midnight), or `null`. */
function parseIsoDate(date: string): number | null {
  const match = ISO_DATE_REGEX.exec(date);
  if (!match) return null;
  const [, y, m, d] = match;
  const ms = Date.UTC(Number(y), Number(m) - 1, Number(d));
  // Reject impossible dates such as 2026-02-30 (Date.UTC silently rolls them over).
  return formatIsoDate(ms) === date ? ms : null;
}

function formatIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Normalizes a GitHub linguist color into a valid hex color. */
export function normalizeLanguageColor(color: string | null | undefined): string {
  return color && HEX_COLOR_REGEX.test(color) ? color : DEFAULT_LANGUAGE_COLOR;
}

/** Index of the first maximum value (ties resolve to the earliest index). */
function indexOfMax(values: readonly number[]): number {
  let best = 0;
  for (let i = 1; i < values.length; i += 1) {
    if ((values[i] ?? 0) > (values[best] ?? 0)) best = i;
  }
  return best;
}

/* -------------------------------------------------------------------------- */
/*                               Calendar series                              */
/* -------------------------------------------------------------------------- */

export interface YearDay {
  date: string;
  /** UTC epoch ms at midnight. */
  ms: number;
  count: number;
}

/**
 * Expands the (possibly sparse or padded) contribution calendar into one entry
 * per day from Jan 1 to `asOf` (clamped to Dec 31) of `year`. Days outside the
 * year are ignored; missing days count as zero.
 */
export function buildYearSeries(
  year: number,
  calendar: readonly ContributionDayInput[],
  asOf?: string,
): YearDay[] {
  const counts = new Map<string, number>();
  for (const day of calendar) {
    if (parseIsoDate(day.date) === null) continue;
    counts.set(day.date, (counts.get(day.date) ?? 0) + safeCount(day.count));
  }

  const start = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year, 11, 31);
  const asOfMs = asOf ? parseIsoDate(asOf) : null;
  const end = asOfMs === null ? yearEnd : Math.min(yearEnd, asOfMs);

  const series: YearDay[] = [];
  for (let ms = start; ms <= end; ms += DAY_MS) {
    const date = formatIsoDate(ms);
    series.push({ date, ms, count: counts.get(date) ?? 0 });
  }
  return series;
}

export interface StreakResult {
  longestStreak: number;
  longestStreakRange: DateRange | null;
  currentStreak: number;
}

/**
 * Longest run of consecutive active days, plus the streak ending on the last
 * day of the series. When the series ends "today" (`isInProgress`) and today has
 * no contributions yet, the current streak is still alive if yesterday was active.
 */
export function computeStreaks(series: readonly YearDay[], isInProgress = false): StreakResult {
  let longest = 0;
  let longestStart = -1;
  let longestEnd = -1;
  let run = 0;

  series.forEach((day, index) => {
    if (day.count > 0) {
      run += 1;
      if (run > longest) {
        longest = run;
        longestEnd = index;
        longestStart = index - run + 1;
      }
    } else {
      run = 0;
    }
  });

  let current = 0;
  let cursor = series.length - 1;
  if (isInProgress && cursor >= 0 && (series[cursor]?.count ?? 0) === 0) cursor -= 1;
  while (cursor >= 0 && (series[cursor]?.count ?? 0) > 0) {
    current += 1;
    cursor -= 1;
  }

  const startDay = series[longestStart];
  const endDay = series[longestEnd];
  return {
    longestStreak: longest,
    longestStreakRange: longest > 0 && startDay && endDay ? { start: startDay.date, end: endDay.date } : null,
    currentStreak: current,
  };
}

export function computeBusiestDay(series: readonly YearDay[]): BusiestDay | null {
  let best: YearDay | null = null;
  for (const day of series) {
    if (day.count > 0 && (best === null || day.count > best.count)) best = day;
  }
  return best ? { date: best.date, count: best.count } : null;
}

export function computeMonthlyActivity(series: readonly YearDay[]): MonthlyActivity[] {
  const totals = new Array<number>(12).fill(0);
  for (const day of series) {
    const month = new Date(day.ms).getUTCMonth();
    totals[month] = (totals[month] ?? 0) + day.count;
  }
  return MONTH_LABELS.map((label, month) => ({ month, label, contributions: totals[month] ?? 0 }));
}

export function computeWeekdayActivity(series: readonly YearDay[]): WeekdayActivity[] {
  const totals = new Array<number>(7).fill(0);
  for (const day of series) {
    const weekday = new Date(day.ms).getUTCDay();
    totals[weekday] = (totals[weekday] ?? 0) + day.count;
  }
  return WEEKDAY_LABELS.map((label, day) => ({ day, label, contributions: totals[day] ?? 0 }));
}

/* -------------------------------------------------------------------------- */
/*                                 Clock stats                                */
/* -------------------------------------------------------------------------- */

const TIMESTAMP_REGEX = /^\d{4}-\d{2}-\d{2}T(\d{2}):\d{2}(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Best-guess local hour (0–23) of an ISO 8601 timestamp.
 *
 * Timestamps with an explicit offset (`+02:00`) are already in the author's
 * local time, so their wall-clock hour is used as-is. UTC (`Z`) timestamps are
 * shifted by `utcOffsetMinutes`. Returns `null` for unparseable input.
 */
export function localHourOf(timestamp: string, utcOffsetMinutes = 0): number | null {
  const match = TIMESTAMP_REGEX.exec(timestamp.trim());
  if (!match) return null;
  const [, hourText, zone] = match;
  const hour = Number(hourText);
  if (!Number.isInteger(hour) || hour > 23) return null;
  if (zone?.toUpperCase() !== "Z") return hour;

  const ms = Date.parse(timestamp);
  if (Number.isNaN(ms)) return null;
  return new Date(ms + utcOffsetMinutes * 60_000).getUTCHours();
}

export function computeHourlyActivity(
  timestamps: readonly string[],
  utcOffsetMinutes = 0,
): { hourlyActivity: HourlyActivity[]; sampledCommitCount: number } {
  const counts = new Array<number>(24).fill(0);
  let sampled = 0;
  for (const timestamp of timestamps) {
    const hour = localHourOf(timestamp, utcOffsetMinutes);
    if (hour === null) continue;
    counts[hour] = (counts[hour] ?? 0) + 1;
    sampled += 1;
  }
  return {
    hourlyActivity: counts.map((commits, hour) => ({ hour, commits })),
    sampledCommitCount: sampled,
  };
}

export function computeLateNightPercentage(hourly: readonly HourlyActivity[]): number {
  const total = sum(hourly.map((h) => h.commits));
  const lateNight = sum(hourly.filter((h) => LATE_NIGHT_HOURS.has(h.hour)).map((h) => h.commits));
  return toPercentage(lateNight, total);
}

/**
 * Time-of-day buckets and the share of sampled commits each one needs to
 * define the user's profile. The bucket that exceeds its threshold by the
 * widest margin wins; if none qualifies, the user is `balanced`.
 */
const TIME_OF_DAY_RULES: ReadonlyArray<{
  profile: Exclude<TimeOfDayProfile, "balanced">;
  hours: readonly number[];
  threshold: number;
}> = [
  { profile: "night-owl", hours: [22, 23, 0, 1, 2, 3, 4], threshold: 0.3 },
  { profile: "early-bird", hours: [5, 6, 7, 8], threshold: 0.2 },
  { profile: "nine-to-five", hours: [9, 10, 11, 12, 13, 14, 15, 16], threshold: 0.6 },
  { profile: "evening-grinder", hours: [17, 18, 19, 20, 21], threshold: 0.35 },
];

/** Minimum sample size before we dare to label someone's clock. */
export const MIN_COMMITS_FOR_PROFILE = 10;

export function classifyTimeOfDay(hourly: readonly HourlyActivity[]): TimeOfDayProfile {
  const total = sum(hourly.map((h) => h.commits));
  if (total < MIN_COMMITS_FOR_PROFILE) return "balanced";

  const byHour = new Map(hourly.map((h) => [h.hour, h.commits]));
  let winner: TimeOfDayProfile = "balanced";
  let bestScore = 1;
  for (const rule of TIME_OF_DAY_RULES) {
    const share = sum(rule.hours.map((hour) => byHour.get(hour) ?? 0)) / total;
    const score = share / rule.threshold;
    if (score >= bestScore && (winner === "balanced" || score > bestScore)) {
      winner = rule.profile;
      bestScore = score;
    }
  }
  return winner;
}

/* -------------------------------------------------------------------------- */
/*                             Languages & repos                              */
/* -------------------------------------------------------------------------- */

/**
 * Aggregates language bytes across the repositories the user committed to this
 * year (or, if none, every repository provided). Returns up to
 * {@link MAX_TOP_LANGUAGES} languages; percentages are relative to those top
 * languages and rounded to one decimal.
 */
export function computeTopLanguages(repositories: readonly RepositoryInput[]): LanguageStat[] {
  const active = repositories.filter((repo) => repo.commitsInYear > 0);
  const source = active.length > 0 ? active : repositories;

  const totals = new Map<string, { name: string; color: string | null; bytes: number }>();
  for (const repo of source) {
    for (const language of repo.languages) {
      const bytes = safeCount(language.bytes);
      if (!language.name || bytes === 0) continue;
      const entry = totals.get(language.name);
      if (entry) {
        entry.bytes += bytes;
        entry.color ??= language.color;
      } else {
        totals.set(language.name, { name: language.name, color: language.color, bytes });
      }
    }
  }

  const top = [...totals.values()]
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
    .slice(0, MAX_TOP_LANGUAGES);
  const topBytes = sum(top.map((language) => language.bytes));

  return top.map((language) => ({
    name: language.name,
    color: normalizeLanguageColor(language.color),
    bytes: language.bytes,
    percentage: toPercentage(language.bytes, topBytes),
  }));
}

function toRepoHighlight(repo: RepositoryInput): RepoHighlight {
  return {
    name: repo.name,
    fullName: repo.fullName,
    description: repo.description,
    url: repo.url,
    stars: safeCount(repo.stars),
    forks: safeCount(repo.forks),
    primaryLanguage: repo.primaryLanguage?.name ?? null,
    primaryLanguageColor: repo.primaryLanguage ? normalizeLanguageColor(repo.primaryLanguage.color) : null,
    commitsInYear: safeCount(repo.commitsInYear),
  };
}

/** Up to {@link MAX_TOP_REPOS} repositories sorted by commits in year, then stars. */
export function computeTopRepos(repositories: readonly RepositoryInput[]): RepoHighlight[] {
  const unique = new Map<string, RepositoryInput>();
  for (const repo of repositories) {
    const key = repo.fullName.toLowerCase();
    const existing = unique.get(key);
    if (!existing || repo.commitsInYear > existing.commitsInYear) unique.set(key, repo);
  }
  return [...unique.values()]
    .sort(
      (a, b) =>
        b.commitsInYear - a.commitsInYear || b.stars - a.stars || a.fullName.localeCompare(b.fullName),
    )
    .slice(0, MAX_TOP_REPOS)
    .map(toRepoHighlight);
}

/** Total stars across the (de-duplicated) repositories the user owns. */
export function computeTotalStars(repositories: readonly RepositoryInput[]): number {
  const seen = new Set<string>();
  let total = 0;
  for (const repo of repositories) {
    const key = repo.fullName.toLowerCase();
    if (!repo.isOwnedByUser || seen.has(key)) continue;
    seen.add(key);
    total += safeCount(repo.stars);
  }
  return total;
}

/* -------------------------------------------------------------------------- */
/*                                Entry point                                 */
/* -------------------------------------------------------------------------- */

export function computeWrappedStats(input: StatsInput): WrappedStats {
  const { year } = input;
  const yearEnd = `${year}-12-31`;
  const series = buildYearSeries(year, input.calendar, input.asOf);
  const isInProgress = input.asOf < yearEnd;

  const streaks = computeStreaks(series, isInProgress);
  const monthlyActivity = computeMonthlyActivity(series);
  const weekdayActivity = computeWeekdayActivity(series);
  const calendarTotal = sum(series.map((day) => day.count));
  const weekendTotal = (weekdayActivity[0]?.contributions ?? 0) + (weekdayActivity[6]?.contributions ?? 0);

  const { hourlyActivity, sampledCommitCount } = computeHourlyActivity(
    input.commitTimestamps,
    input.utcOffsetMinutes ?? 0,
  );

  const topRepos = computeTopRepos(input.repositories);

  // Fallbacks keep the tuple-typed arrays non-empty for the type checker.
  const busiestMonth = monthlyActivity[indexOfMax(monthlyActivity.map((m) => m.contributions))] ?? {
    month: 0,
    label: MONTH_LABELS[0],
    contributions: 0,
  };
  const busiestWeekday = weekdayActivity[indexOfMax(weekdayActivity.map((d) => d.contributions))] ?? {
    day: 0,
    label: WEEKDAY_LABELS[0],
    contributions: 0,
  };

  return {
    year,
    totalContributions: safeCount(input.totals.contributions),
    totalCommits: safeCount(input.totals.commits),
    totalPRs: safeCount(input.totals.pullRequests),
    totalIssues: safeCount(input.totals.issues),
    totalReviews: safeCount(input.totals.reviews),

    longestStreak: streaks.longestStreak,
    longestStreakRange: streaks.longestStreakRange,
    currentStreak: streaks.currentStreak,
    activeDays: series.filter((day) => day.count > 0).length,
    busiestDay: computeBusiestDay(series),
    busiestWeekday,
    busiestMonth,

    monthlyActivity,
    weekdayActivity,
    hourlyActivity,
    sampledCommitCount,
    timeOfDayProfile: classifyTimeOfDay(hourlyActivity),
    lateNightPercentage: computeLateNightPercentage(hourlyActivity),
    weekendPercentage: toPercentage(weekendTotal, calendarTotal),

    topLanguages: computeTopLanguages(input.repositories),
    favoriteRepo: topRepos[0] ?? null,
    topRepos,
    totalStarsEarned: computeTotalStars(input.repositories),
  };
}
