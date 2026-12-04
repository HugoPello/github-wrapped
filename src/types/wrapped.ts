/**
 * Shared domain contracts for GitHub Wrapped.
 *
 * This module is the single source of truth shared by the data/AI backend and
 * the stories UI. Every payload crossing that boundary is described here as a
 * Zod schema, and every TypeScript type is inferred from its schema so the two
 * can never drift apart.
 */
import { z } from "zod";

/* -------------------------------------------------------------------------- */
/*                                  Constants                                 */
/* -------------------------------------------------------------------------- */

export const DEFAULT_WRAPPED_YEAR = 2026;
export const SUPPORTED_YEARS = [2026, 2025, 2024] as const;
export type SupportedYear = (typeof SUPPORTED_YEARS)[number];

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/* -------------------------------------------------------------------------- */
/*                               Primitive helpers                            */
/* -------------------------------------------------------------------------- */

const count = z.number().int().nonnegative();
const percentage = z.number().min(0).max(100);
/** Hex color such as `#3178c6` (3, 6 or 8 hex digits). */
const hexColor = z
  .string()
  .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/, "Expected a hex color");
/** Calendar date in `YYYY-MM-DD` format (UTC). */
const isoDate = z.iso.date();
/** ISO 8601 timestamp, e.g. `2026-12-04T10:00:00Z`. */
const isoDateTime = z.iso.datetime({ offset: true });

export const MonthLabelSchema = z.enum(MONTH_LABELS);
export type MonthLabel = z.infer<typeof MonthLabelSchema>;

export const WeekdayLabelSchema = z.enum(WEEKDAY_LABELS);
export type WeekdayLabel = z.infer<typeof WeekdayLabelSchema>;

export const DateRangeSchema = z.object({
  start: isoDate,
  end: isoDate,
});
export type DateRange = z.infer<typeof DateRangeSchema>;

/* -------------------------------------------------------------------------- */
/*                                 User profile                               */
/* -------------------------------------------------------------------------- */

export const GitHubUserProfileSchema = z.object({
  username: z.string().min(1),
  name: z.string().nullable(),
  avatarUrl: z.url(),
  bio: z.string().nullable(),
  followers: count,
  following: count,
  publicRepos: count,
  /** Account creation timestamp (ISO 8601). */
  createdAt: isoDateTime,
  profileUrl: z.url(),
});
export type GitHubUserProfile = z.infer<typeof GitHubUserProfileSchema>;

/* -------------------------------------------------------------------------- */
/*                               Stat building blocks                         */
/* -------------------------------------------------------------------------- */

export const LanguageStatSchema = z.object({
  name: z.string().min(1),
  color: hexColor,
  bytes: count,
  /** Share of total bytes across the user's top languages (0–100). */
  percentage,
});
export type LanguageStat = z.infer<typeof LanguageStatSchema>;

export const RepoHighlightSchema = z.object({
  name: z.string().min(1),
  /** `owner/name`. */
  fullName: z.string().min(1),
  description: z.string().nullable(),
  url: z.url(),
  stars: count,
  forks: count,
  primaryLanguage: z.string().nullable(),
  primaryLanguageColor: hexColor.nullable(),
  /** Commits authored by the user in this repo during the wrapped year. */
  commitsInYear: count,
});
export type RepoHighlight = z.infer<typeof RepoHighlightSchema>;

export const MonthlyActivitySchema = z.object({
  /** 0 = January … 11 = December. */
  month: z.number().int().min(0).max(11),
  label: MonthLabelSchema,
  contributions: count,
});
export type MonthlyActivity = z.infer<typeof MonthlyActivitySchema>;

export const WeekdayActivitySchema = z.object({
  /** 0 = Sunday … 6 = Saturday. */
  day: z.number().int().min(0).max(6),
  label: WeekdayLabelSchema,
  contributions: count,
});
export type WeekdayActivity = z.infer<typeof WeekdayActivitySchema>;

export const HourlyActivitySchema = z.object({
  /** 0–23, in the user's best-guess local time. */
  hour: z.number().int().min(0).max(23),
  commits: count,
});
export type HourlyActivity = z.infer<typeof HourlyActivitySchema>;

export const TimeOfDayProfileSchema = z.enum([
  "night-owl",
  "early-bird",
  "nine-to-five",
  "evening-grinder",
  "balanced",
]);
export type TimeOfDayProfile = z.infer<typeof TimeOfDayProfileSchema>;

export const BusiestDaySchema = z.object({
  date: isoDate,
  count,
});
export type BusiestDay = z.infer<typeof BusiestDaySchema>;

/* -------------------------------------------------------------------------- */
/*                                 Wrapped stats                              */
/* -------------------------------------------------------------------------- */

export const WrappedStatsSchema = z.object({
  year: z.number().int().min(2008),

  totalContributions: count,
  totalCommits: count,
  totalPRs: count,
  totalIssues: count,
  totalReviews: count,

  /** Longest run of consecutive days with at least one contribution. */
  longestStreak: count,
  longestStreakRange: DateRangeSchema.nullable(),
  /** Streak ending on the last day of the year (or today, for the current year). */
  currentStreak: count,
  activeDays: count,
  busiestDay: BusiestDaySchema.nullable(),
  busiestWeekday: WeekdayActivitySchema,
  busiestMonth: MonthlyActivitySchema,

  monthlyActivity: z.array(MonthlyActivitySchema).length(12),
  weekdayActivity: z.array(WeekdayActivitySchema).length(7),
  hourlyActivity: z.array(HourlyActivitySchema).length(24),
  /** Number of commits whose timestamps were sampled to build `hourlyActivity`. */
  sampledCommitCount: count,
  timeOfDayProfile: TimeOfDayProfileSchema,
  /** Share of sampled commits made between 22:00 and 04:59 (0–100). */
  lateNightPercentage: percentage,
  /** Share of contributions made on Saturday or Sunday (0–100). */
  weekendPercentage: percentage,

  topLanguages: z.array(LanguageStatSchema),
  favoriteRepo: RepoHighlightSchema.nullable(),
  topRepos: z.array(RepoHighlightSchema),
  totalStarsEarned: count,
});
export type WrappedStats = z.infer<typeof WrappedStatsSchema>;

/* -------------------------------------------------------------------------- */
/*                                 Wrapped copy                               */
/* -------------------------------------------------------------------------- */

export const CopyGeneratorSchema = z.enum(["gemini", "fallback"]);
export type CopyGenerator = z.infer<typeof CopyGeneratorSchema>;

const copyLine = z.string().min(1);

export const WrappedCopySchema = z.object({
  archetypeTitle: copyLine,
  archetypeSubtitle: copyLine,
  archetypeEmoji: copyLine,
  introLine: copyLine,
  activityRoast: copyLine,
  languageRoast: copyLine,
  repoRoast: copyLine,
  clockRoast: copyLine,
  finalVerdict: copyLine,
  shareQuote: copyLine,
  generatedBy: CopyGeneratorSchema,
});
export type WrappedCopy = z.infer<typeof WrappedCopySchema>;

/* -------------------------------------------------------------------------- */
/*                                Wrapped payload                             */
/* -------------------------------------------------------------------------- */

export const WrappedDataSchema = z.object({
  user: GitHubUserProfileSchema,
  stats: WrappedStatsSchema,
  copy: WrappedCopySchema,
  /** When this payload was generated (ISO 8601). */
  generatedAt: isoDateTime,
  /** `true` when the payload comes from mock/demo data rather than the GitHub API. */
  isDemo: z.boolean(),
});
export type WrappedData = z.infer<typeof WrappedDataSchema>;

/* -------------------------------------------------------------------------- */
/*                                   API errors                               */
/* -------------------------------------------------------------------------- */

export const WrappedErrorCodeSchema = z.enum([
  "USER_NOT_FOUND",
  "NO_ACTIVITY",
  "RATE_LIMITED",
  "INVALID_USERNAME",
  "MISSING_TOKEN",
  "INTERNAL_ERROR",
]);
export type WrappedErrorCode = z.infer<typeof WrappedErrorCodeSchema>;

export const WrappedApiErrorSchema = z.object({
  code: WrappedErrorCodeSchema,
  message: z.string().min(1),
  retryAfterSeconds: z.number().int().nonnegative().optional(),
});
export type WrappedApiError = z.infer<typeof WrappedApiErrorSchema>;
