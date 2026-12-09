/**
 * Server-only GitHub GraphQL client.
 *
 * Reads `GITHUB_TOKEN` from the environment — never import this module from
 * client components.
 */
import type { z } from "zod";

import type { StatsInput } from "@/lib/stats/types";
import type { GitHubUserProfile } from "@/types/wrapped";

import { GitHubServiceError, isValidGitHubUsername, parseRetryAfterSeconds } from "./errors";
import {
  extractCommitTimestamps,
  normalizeProfile,
  normalizeStatsInput,
  selectSampleRepositoryIds,
} from "./normalize";
import { COMMIT_HISTORY_QUERY, USER_YEAR_QUERY } from "./queries";
import {
  CommitHistoryDataSchema,
  GraphQLEnvelopeSchema,
  UserYearDataSchema,
  type GraphQLError,
  type RawUserYear,
} from "./schemas";

export const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const DEFAULT_TIMEOUT_MS = 10_000;

export interface GitHubClientOptions {
  /** Defaults to `process.env.GITHUB_TOKEN`. */
  token?: string;
  /** Injectable for tests. Defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Per-request timeout. Defaults to 10s. */
  timeoutMs?: number;
  /** Injectable clock for tests. */
  now?: () => Date;
}

/** Everything the rest of the app needs from GitHub for one `(username, year)`. */
export interface GitHubYearData {
  profile: GitHubUserProfile;
  statsInput: StatsInput;
}

interface GraphQLRequest<T> {
  query: string;
  variables: Record<string, unknown>;
  dataSchema: z.ZodType<T>;
  /** Accept `data` even when GraphQL also reports (non-fatal) errors. */
  allowPartial?: boolean;
}

function resolveToken(options: GitHubClientOptions): string {
  const token = (options.token ?? process.env.GITHUB_TOKEN ?? "").trim();
  if (!token) throw new GitHubServiceError("MISSING_TOKEN");
  return token;
}

function mapGraphQLErrors(
  errors: readonly GraphQLError[],
  headers: Headers,
): GitHubServiceError | null {
  if (errors.some((error) => error.type === "RATE_LIMITED" || /rate limit/i.test(error.message))) {
    const retryAfterSeconds = parseRetryAfterSeconds(headers);
    return new GitHubServiceError("RATE_LIMITED", { retryAfterSeconds });
  }
  if (errors.some((error) => error.type === "NOT_FOUND" && error.path?.[0] === "user")) {
    return new GitHubServiceError("USER_NOT_FOUND");
  }
  return null;
}

async function mapHttpError(response: Response): Promise<GitHubServiceError> {
  const { status, headers } = response;
  const body = await response.text().catch(() => "");
  const retryAfterSeconds = parseRetryAfterSeconds(headers);
  const isRateLimited =
    status === 429 ||
    (status === 403 &&
      (headers.get("x-ratelimit-remaining") === "0" ||
        headers.has("retry-after") ||
        /rate limit/i.test(body)));

  if (isRateLimited) {
    return new GitHubServiceError("RATE_LIMITED", { retryAfterSeconds: retryAfterSeconds ?? 60 });
  }
  if (status === 401) {
    return new GitHubServiceError("MISSING_TOKEN", {
      message: "The server's GitHub token was rejected, so live data is unavailable. Try demo mode!",
    });
  }
  return new GitHubServiceError("INTERNAL_ERROR", {
    message: `GitHub responded with HTTP ${status}. Please try again.`,
  });
}

async function executeGraphQL<T>(request: GraphQLRequest<T>, options: GitHubClientOptions): Promise<T> {
  const token = resolveToken(options);
  const fetchImpl = options.fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await fetchImpl(GITHUB_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/vnd.github+json",
        "User-Agent": process.env.GITHUB_USER_AGENT?.trim() || "github-wrapped/1.0 (+https://github.com)",
      },
      body: JSON.stringify({ query: request.query, variables: request.variables }),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (cause) {
    throw new GitHubServiceError("INTERNAL_ERROR", {
      message: "We couldn't reach GitHub in time. Please try again.",
      cause,
    });
  }

  if (!response.ok) throw await mapHttpError(response);

  let json: unknown;
  try {
    json = await response.json();
  } catch (cause) {
    throw new GitHubServiceError("INTERNAL_ERROR", { message: "GitHub returned an unreadable response.", cause });
  }

  const envelope = GraphQLEnvelopeSchema.safeParse(json);
  if (!envelope.success) {
    throw new GitHubServiceError("INTERNAL_ERROR", {
      message: "GitHub returned an unexpected response.",
      cause: envelope.error,
    });
  }

  const errors = envelope.data.errors ?? [];
  const mapped = mapGraphQLErrors(errors, response.headers);
  if (mapped) throw mapped;
  if (errors.length > 0 && !request.allowPartial) {
    throw new GitHubServiceError("INTERNAL_ERROR", {
      message: "GitHub reported an error while building your wrapped.",
      cause: errors,
    });
  }

  const data = request.dataSchema.safeParse(envelope.data.data);
  if (!data.success) {
    throw new GitHubServiceError("INTERNAL_ERROR", {
      message: "GitHub returned data in an unexpected shape.",
      cause: data.error,
    });
  }
  return data.data;
}

/** UTC time window covered by a wrapped year (clamped to "now" for the year in progress). */
export function resolveYearWindow(year: number, now: Date): { from: string; to: string; asOf: string } | null {
  const fromMs = Date.UTC(year, 0, 1);
  const toMs = Math.min(Date.UTC(year, 11, 31, 23, 59, 59), now.getTime());
  if (toMs < fromMs) return null;
  const to = new Date(toMs).toISOString();
  return { from: new Date(fromMs).toISOString(), to, asOf: to.slice(0, 10) };
}

/** Query 1: profile, totals, calendar and repositories. */
export async function fetchUserYear(
  username: string,
  window: { from: string; to: string },
  options: GitHubClientOptions = {},
): Promise<RawUserYear> {
  const data = await executeGraphQL(
    {
      query: USER_YEAR_QUERY,
      variables: { login: username, from: window.from, to: window.to },
      dataSchema: UserYearDataSchema,
    },
    options,
  );
  if (!data.user) throw new GitHubServiceError("USER_NOT_FOUND");
  return data.user;
}

/**
 * Query 2: commit timestamps authored by the user across the given repositories.
 * Non-fatal problems (partial errors, empty repos) degrade to a smaller sample;
 * only rate limits and auth failures propagate.
 */
export async function fetchCommitTimestamps(
  userId: string,
  repositoryIds: readonly string[],
  window: { from: string; to: string },
  options: GitHubClientOptions = {},
): Promise<string[]> {
  if (repositoryIds.length === 0) return [];
  try {
    const data = await executeGraphQL(
      {
        query: COMMIT_HISTORY_QUERY,
        variables: { ids: repositoryIds, authorId: userId, since: window.from, until: window.to },
        dataSchema: CommitHistoryDataSchema,
        allowPartial: true,
      },
      options,
    );
    return extractCommitTimestamps(data);
  } catch (error) {
    if (error instanceof GitHubServiceError && error.code !== "INTERNAL_ERROR") throw error;
    return [];
  }
}

/**
 * Fetches and normalizes everything needed to compute a user's wrapped stats.
 *
 * @throws {GitHubServiceError} `INVALID_USERNAME`, `MISSING_TOKEN`, `USER_NOT_FOUND`,
 * `NO_ACTIVITY`, `RATE_LIMITED` or `INTERNAL_ERROR`.
 */
export async function fetchGitHubYearData(
  username: string,
  year: number,
  options: GitHubClientOptions = {},
): Promise<GitHubYearData> {
  if (!isValidGitHubUsername(username)) throw new GitHubServiceError("INVALID_USERNAME");

  const window = resolveYearWindow(year, options.now?.() ?? new Date());
  if (!window) throw new GitHubServiceError("NO_ACTIVITY");

  const user = await fetchUserYear(username, window, options);
  if (user.contributionsCollection.contributionCalendar.totalContributions === 0) {
    throw new GitHubServiceError("NO_ACTIVITY");
  }

  const commitTimestamps = await fetchCommitTimestamps(user.id, selectSampleRepositoryIds(user), window, options);

  return {
    profile: normalizeProfile(user),
    statsInput: normalizeStatsInput(user, year, window.asOf, commitTimestamps),
  };
}
