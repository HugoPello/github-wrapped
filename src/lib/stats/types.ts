/**
 * Input contracts for the pure stats engine.
 *
 * These are intentionally decoupled from raw GitHub GraphQL payloads: the GitHub
 * layer normalizes its responses into this shape, so the stats engine never
 * depends on network code or API quirks.
 */

/** One day of the contribution calendar. */
export interface ContributionDayInput {
  /** `YYYY-MM-DD` (UTC calendar date). */
  date: string;
  count: number;
}

export interface LanguageInput {
  name: string;
  /** GitHub linguist color; GitHub returns `null` for some languages. */
  color: string | null;
  /** Bytes of code in this language within the repository. */
  bytes: number;
}

export interface RepositoryInput {
  name: string;
  /** `owner/name`. */
  fullName: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  primaryLanguage: { name: string; color: string | null } | null;
  languages: LanguageInput[];
  /** Commits authored by the user in this repo during the wrapped year. */
  commitsInYear: number;
  /** `true` when the user owns the repository (counts towards stars earned). */
  isOwnedByUser: boolean;
}

export interface ContributionTotalsInput {
  contributions: number;
  commits: number;
  pullRequests: number;
  issues: number;
  reviews: number;
}

export interface StatsInput {
  year: number;
  /**
   * Last calendar day (`YYYY-MM-DD`) covered by the data: Dec 31 for past years,
   * or "today" for the year in progress. Used to compute `currentStreak`.
   */
  asOf: string;
  totals: ContributionTotalsInput;
  calendar: ContributionDayInput[];
  repositories: RepositoryInput[];
  /** ISO 8601 commit timestamps sampled from the user's most active repos. */
  commitTimestamps: string[];
  /**
   * Offset (in minutes) applied to UTC (`Z`) timestamps to approximate the
   * user's local time. Timestamps carrying an explicit offset keep their local
   * wall-clock hour. Defaults to `0` (UTC).
   */
  utcOffsetMinutes?: number;
}
