/**
 * Realistic, internally consistent demo data for GitHub Wrapped.
 *
 * Invariants kept by this mock (and checked by its unit tests):
 * - monthly and weekday contributions both sum to `totalContributions`;
 * - `totalContributions` = commits + PRs + issues + reviews;
 * - hourly commits sum to `sampledCommitCount`;
 * - `lateNightPercentage` and `weekendPercentage` are derived from those arrays;
 * - language percentages sum to ~100.
 */
import {
  DEFAULT_WRAPPED_YEAR,
  MONTH_LABELS,
  WEEKDAY_LABELS,
  type HourlyActivity,
  type LanguageStat,
  type MonthlyActivity,
  type RepoHighlight,
  type WeekdayActivity,
  type WrappedCopy,
  type WrappedData,
} from "@/types/wrapped";

export const DEMO_USERNAME = "octodev";

const DEMO_AVATAR_URL = "https://avatars.githubusercontent.com/u/583231?v=4";
const DEMO_GENERATED_AT = "2026-12-04T12:00:00Z";

/** Contributions per month, Jan → Dec (December is still in progress). */
const MONTHLY_CONTRIBUTIONS = [142, 118, 176, 203, 161, 97, 84, 129, 214, 247, 189, 58] as const;

/** Contributions per weekday, Sun → Sat. */
const WEEKDAY_CONTRIBUTIONS = [168, 271, 312, 298, 305, 246, 218] as const;

/** Sampled commits per hour of day, 00:00 → 23:00. Very much a night owl. */
const HOURLY_COMMITS = [
  58, 47, 31, 14, 6, 3, 2, 5, 9, 18, 27, 31, 22, 26, 34, 38, 41, 36, 29, 33, 45, 57, 68, 72,
] as const;

const LATE_NIGHT_HOURS: ReadonlySet<number> = new Set([22, 23, 0, 1, 2, 3, 4]);

const sum = (values: readonly number[]): number => values.reduce((acc, value) => acc + value, 0);
const roundTo1 = (value: number): number => Math.round(value * 10) / 10;

function buildMonthlyActivity(): MonthlyActivity[] {
  return MONTH_LABELS.map((label, month) => ({
    month,
    label,
    contributions: MONTHLY_CONTRIBUTIONS[month] ?? 0,
  }));
}

function buildWeekdayActivity(): WeekdayActivity[] {
  return WEEKDAY_LABELS.map((label, day) => ({
    day,
    label,
    contributions: WEEKDAY_CONTRIBUTIONS[day] ?? 0,
  }));
}

function buildHourlyActivity(): HourlyActivity[] {
  return HOURLY_COMMITS.map((commits, hour) => ({ hour, commits }));
}

function pickMax<T>(items: readonly T[], score: (item: T) => number): T {
  const [first, ...rest] = items;
  if (first === undefined) {
    throw new Error("pickMax requires at least one item");
  }
  return rest.reduce((best, item) => (score(item) > score(best) ? item : best), first);
}

function buildLanguages(): LanguageStat[] {
  const languages = [
    { name: "TypeScript", color: "#3178c6", bytes: 1_284_000 },
    { name: "Rust", color: "#dea584", bytes: 512_000 },
    { name: "Python", color: "#3572a5", bytes: 298_000 },
    { name: "CSS", color: "#663399", bytes: 146_000 },
    { name: "Shell", color: "#89e051", bytes: 40_000 },
  ];
  const totalBytes = sum(languages.map((language) => language.bytes));
  return languages.map((language) => ({
    ...language,
    percentage: roundTo1((language.bytes / totalBytes) * 100),
  }));
}

function buildRepos(username: string): RepoHighlight[] {
  const repo = (
    name: string,
    details: Omit<RepoHighlight, "name" | "fullName" | "url">,
  ): RepoHighlight => ({
    name,
    fullName: `${username}/${name}`,
    url: `https://github.com/${username}/${name}`,
    ...details,
  });

  return [
    repo("nightshift", {
      description: "A terminal-first task runner for people who refuse to go to bed.",
      stars: 1284,
      forks: 96,
      primaryLanguage: "TypeScript",
      primaryLanguageColor: "#3178c6",
      commitsInYear: 412,
    }),
    repo("ferris-cache", {
      description: "A blazingly fast (citation needed) LRU cache written in Rust.",
      stars: 342,
      forks: 21,
      primaryLanguage: "Rust",
      primaryLanguageColor: "#dea584",
      commitsInYear: 187,
    }),
    repo("coffee-graph", {
      description: "Correlates commit frequency with caffeine intake. Results: alarming.",
      stars: 89,
      forks: 7,
      primaryLanguage: "Python",
      primaryLanguageColor: "#3572a5",
      commitsInYear: 96,
    }),
  ];
}

function buildCopy(username: string, year: number): WrappedCopy {
  return {
    archetypeTitle: "The Midnight Merger",
    archetypeSubtitle: "Ships features while the rest of the world ships zzz's.",
    archetypeEmoji: "🦉",
    introLine: `${year} was a big year, @${username}. Your keyboard would like a word.`,
    activityRoast:
      "1,818 contributions and a 23-day streak. Touching grass was apparently not on the roadmap.",
    languageRoast:
      "56% TypeScript, 22% Rust: you like your types strict and your compile times long.",
    repoRoast:
      "412 commits to nightshift. At this point it's less a side project and more a roommate.",
    clockRoast:
      "Your peak hour is 11 PM and 39% of your commits land after 10 PM. Sleep is just a suggestion.",
    finalVerdict:
      "Chaotic, caffeinated, and somehow still green on CI. Never change (but maybe go to bed).",
    shareQuote: `I'm a Midnight Merger 🦉 — my ${year} on GitHub, wrapped.`,
    generatedBy: "fallback",
  };
}

function buildWrappedData(username: string, year: number): WrappedData {
  const monthlyActivity = buildMonthlyActivity();
  const weekdayActivity = buildWeekdayActivity();
  const hourlyActivity = buildHourlyActivity();
  const topRepos = buildRepos(username);

  const totalContributions = sum(MONTHLY_CONTRIBUTIONS);
  const sampledCommitCount = sum(HOURLY_COMMITS);
  const lateNightCommits = sum(
    hourlyActivity.filter(({ hour }) => LATE_NIGHT_HOURS.has(hour)).map(({ commits }) => commits),
  );
  const weekendContributions = (WEEKDAY_CONTRIBUTIONS[0] ?? 0) + (WEEKDAY_CONTRIBUTIONS[6] ?? 0);

  const totalPRs = 187;
  const totalIssues = 64;
  const totalReviews = 225;

  return {
    user: {
      username,
      name: username === DEMO_USERNAME ? "Octo Dev" : null,
      avatarUrl: DEMO_AVATAR_URL,
      bio: "Writes code at night, regrets it in the morning. Rust curious, TypeScript committed.",
      followers: 842,
      following: 113,
      publicRepos: 57,
      createdAt: "2017-04-12T08:31:00Z",
      profileUrl: `https://github.com/${username}`,
    },
    stats: {
      year,
      totalContributions,
      totalCommits: totalContributions - totalPRs - totalIssues - totalReviews,
      totalPRs,
      totalIssues,
      totalReviews,
      longestStreak: 23,
      longestStreakRange: { start: `${year}-09-28`, end: `${year}-10-20` },
      currentStreak: 4,
      activeDays: 271,
      busiestDay: { date: `${year}-10-14`, count: 41 },
      busiestWeekday: pickMax(weekdayActivity, (entry) => entry.contributions),
      busiestMonth: pickMax(monthlyActivity, (entry) => entry.contributions),
      monthlyActivity,
      weekdayActivity,
      hourlyActivity,
      sampledCommitCount,
      timeOfDayProfile: "night-owl",
      lateNightPercentage: roundTo1((lateNightCommits / sampledCommitCount) * 100),
      weekendPercentage: roundTo1((weekendContributions / totalContributions) * 100),
      topLanguages: buildLanguages(),
      favoriteRepo: topRepos[0] ?? null,
      topRepos,
      totalStarsEarned: 1847,
    },
    copy: buildCopy(username, year),
    generatedAt: DEMO_GENERATED_AT,
    isDemo: true,
  };
}

/** Canonical demo payload for {@link DEMO_USERNAME} in {@link DEFAULT_WRAPPED_YEAR}. */
export const MOCK_WRAPPED_DATA: WrappedData = buildWrappedData(DEMO_USERNAME, DEFAULT_WRAPPED_YEAR);

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

/**
 * Returns a fresh copy of the demo payload customized for the given username and year.
 * Blank or invalid GitHub usernames fall back to {@link DEMO_USERNAME}; non-integer or
 * out-of-range years (< 2008) fall back to {@link DEFAULT_WRAPPED_YEAR}.
 * The result is always flagged with `isDemo: true`.
 */
export function getMockWrappedData(username?: string, year?: number): WrappedData {
  const candidate = username?.trim().replace(/^@/, "") ?? "";
  const resolvedUsername = GITHUB_USERNAME_REGEX.test(candidate) ? candidate : DEMO_USERNAME;
  const resolvedYear =
    year !== undefined && Number.isInteger(year) && year >= 2008 && year <= DEFAULT_WRAPPED_YEAR + 1
      ? year
      : DEFAULT_WRAPPED_YEAR;
  return buildWrappedData(resolvedUsername, resolvedYear);
}
