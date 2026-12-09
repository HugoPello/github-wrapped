/**
 * Server-side orchestration for building a {@link WrappedData} payload.
 *
 * Shared by the JSON API route, the `/[username]` Server Component and the
 * Open Graph image route so every entry point gets identical validation,
 * demo handling, caching and in-flight request deduplication.
 */
import { generateWrappedCopy } from "@/lib/ai";
import { buildCacheKey, getWrappedCache } from "@/lib/cache";
import {
  GitHubServiceError,
  defaultErrorMessage,
  fetchGitHubYearData,
  isValidGitHubUsername,
  normalizeUsernameInput,
} from "@/lib/github";
import { getMockWrappedData } from "@/lib/mocks";
import { computeWrappedStats } from "@/lib/stats";
import {
  DEFAULT_WRAPPED_YEAR,
  WrappedDataSchema,
  type WrappedApiError,
  type WrappedData,
  type WrappedErrorCode,
} from "@/types/wrapped";

export const MIN_WRAPPED_YEAR = 2008;

export const WRAPPED_STATUS_BY_CODE: Record<WrappedErrorCode, number> = {
  INVALID_USERNAME: 400,
  USER_NOT_FOUND: 404,
  NO_ACTIVITY: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  MISSING_TOKEN: 503,
};

export interface GetWrappedOptions {
  /** Serve deterministic mock data instead of calling GitHub. */
  demo?: boolean;
}

export type WrappedResult =
  | { ok: true; data: WrappedData; cached: boolean }
  | { ok: false; error: WrappedApiError; status: number };

/** Parses a `?year=` value. Empty/missing → default year; malformed/out of range → `null`. */
export function parseWrappedYear(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw.trim() === "") return DEFAULT_WRAPPED_YEAR;
  if (!/^\d{4}$/.test(raw.trim())) return null;
  const year = Number(raw);
  return year >= MIN_WRAPPED_YEAR && year <= DEFAULT_WRAPPED_YEAR ? year : null;
}

/** `?demo=true` and `?demo=1` both enable demo mode. */
export function isDemoFlag(raw: string | null | undefined): boolean {
  return raw === "true" || raw === "1";
}

function failure(error: WrappedApiError): WrappedResult {
  return { ok: false, error, status: WRAPPED_STATUS_BY_CODE[error.code] };
}

const PAST_YEAR_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function isOptedOutUsername(username: string): boolean {
  const raw = process.env.OPT_OUT_USERNAMES;
  if (!raw) return false;
  const normalized = username.toLowerCase();
  return raw
    .split(",")
    .map((entry) => entry.trim().replace(/^@+/, "").toLowerCase())
    .some((entry) => entry.length > 0 && entry === normalized);
}

/** Concurrent requests for the same `(username, year)` share one in-flight build. */
const inFlight = new Map<string, Promise<WrappedData>>();

async function buildWrapped(username: string, year: number): Promise<WrappedData> {
  const { profile, statsInput } = await fetchGitHubYearData(username, year);
  const stats = computeWrappedStats(statsInput);
  const copy = await generateWrappedCopy(profile, stats, {
    onFallback: (reason) => console.warn("[wrapped] Gemini copy failed, using fallback copy:", reason),
  });
  return WrappedDataSchema.parse({
    user: profile,
    stats,
    copy,
    generatedAt: new Date().toISOString(),
    isDemo: false,
  });
}

async function getOrBuildWrapped(
  username: string,
  year: number,
): Promise<{ data: WrappedData; cached: boolean }> {
  const cache = getWrappedCache();
  const hit = await cache.get(username, year);
  if (hit) return { data: hit, cached: true };

  const key = buildCacheKey(username, year);
  const pending = inFlight.get(key);
  if (pending) return { data: await pending, cached: false };

  const promise = buildWrapped(username, year)
    .then(async (data) => {
      const ttlMs = year < DEFAULT_WRAPPED_YEAR ? PAST_YEAR_CACHE_TTL_MS : undefined;
      await cache.set(username, year, data, ttlMs);
      return data;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return { data: await promise, cached: false };
}

/**
 * Resolves a Wrapped payload for raw (untrusted) username/year input.
 * Never throws: every failure is mapped to a typed {@link WrappedApiError}.
 */
export async function getWrappedResult(
  rawUsername: string,
  rawYear: string | null | undefined,
  options: GetWrappedOptions = {},
): Promise<WrappedResult> {
  const username = normalizeUsernameInput(rawUsername);

  if (options.demo) {
    const demoYear = parseWrappedYear(rawYear) ?? DEFAULT_WRAPPED_YEAR;
    return { ok: true, data: getMockWrappedData(username, demoYear), cached: false };
  }

  if (!isValidGitHubUsername(username)) {
    return failure({ code: "INVALID_USERNAME", message: defaultErrorMessage("INVALID_USERNAME") });
  }

  if (isOptedOutUsername(username)) {
    return failure({ code: "USER_NOT_FOUND", message: defaultErrorMessage("USER_NOT_FOUND") });
  }

  const year = parseWrappedYear(rawYear);
  if (year === null) {
    return failure({
      code: "INVALID_USERNAME",
      message: `Year must be a whole number between ${MIN_WRAPPED_YEAR} and ${DEFAULT_WRAPPED_YEAR}.`,
    });
  }

  try {
    const { data, cached } = await getOrBuildWrapped(username, year);
    return { ok: true, data, cached };
  } catch (error) {
    if (error instanceof GitHubServiceError) {
      if (error.code === "INTERNAL_ERROR") console.error("[wrapped] GitHub error:", error.cause ?? error);
      return failure(error.toApiError());
    }
    console.error("[wrapped] Unexpected error:", error);
    return failure({ code: "INTERNAL_ERROR", message: defaultErrorMessage("INTERNAL_ERROR") });
  }
}
