/**
 * GET /api/wrapped/[username]?year=2026&demo=true
 *
 * Orchestrates GitHub GraphQL → pure stats → Gemini (or fallback) copy, with a
 * per-`(username, year)` cache in front.
 */
import { generateWrappedCopy } from "@/lib/ai";
import { getWrappedCache, buildCacheKey } from "@/lib/cache";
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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MIN_YEAR = 2008;
const SUCCESS_CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";

const STATUS_BY_CODE: Record<WrappedErrorCode, number> = {
  INVALID_USERNAME: 400,
  USER_NOT_FOUND: 404,
  NO_ACTIVITY: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  MISSING_TOKEN: 503,
};

interface RouteContext {
  params: Promise<{ username: string }>;
}

/** Concurrent requests for the same `(username, year)` share one in-flight build. */
const inFlight = new Map<string, Promise<WrappedData>>();

function successResponse(data: WrappedData): Response {
  return Response.json(data, { status: 200, headers: { "Cache-Control": SUCCESS_CACHE_CONTROL } });
}

function errorResponse(error: WrappedApiError): Response {
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (error.retryAfterSeconds !== undefined) headers["Retry-After"] = String(error.retryAfterSeconds);
  return Response.json(error, { status: STATUS_BY_CODE[error.code], headers });
}

function parseYear(raw: string | null): number | null {
  if (raw === null || raw.trim() === "") return DEFAULT_WRAPPED_YEAR;
  if (!/^\d{4}$/.test(raw.trim())) return null;
  const year = Number(raw);
  return year >= MIN_YEAR && year <= DEFAULT_WRAPPED_YEAR ? year : null;
}

function isDemoRequested(raw: string | null): boolean {
  return raw === "true" || raw === "1";
}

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

async function getOrBuildWrapped(username: string, year: number): Promise<WrappedData> {
  const cache = getWrappedCache();
  const cached = await cache.get(username, year);
  if (cached) return cached;

  const key = buildCacheKey(username, year);
  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = buildWrapped(username, year)
    .then(async (data) => {
      await cache.set(username, year, data);
      return data;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const { username: rawUsername } = await context.params;
  const username = normalizeUsernameInput(rawUsername);
  const { searchParams } = new URL(request.url);
  const yearParam = searchParams.get("year");

  if (isDemoRequested(searchParams.get("demo"))) {
    const demoYear = parseYear(yearParam) ?? DEFAULT_WRAPPED_YEAR;
    return successResponse(getMockWrappedData(username, demoYear));
  }

  if (!isValidGitHubUsername(username)) {
    return errorResponse({ code: "INVALID_USERNAME", message: defaultErrorMessage("INVALID_USERNAME") });
  }

  const year = parseYear(yearParam);
  if (year === null) {
    return errorResponse({
      code: "INVALID_USERNAME",
      message: `Year must be a whole number between ${MIN_YEAR} and ${DEFAULT_WRAPPED_YEAR}.`,
    });
  }

  try {
    return successResponse(await getOrBuildWrapped(username, year));
  } catch (error) {
    if (error instanceof GitHubServiceError) {
      if (error.code === "INTERNAL_ERROR") console.error("[wrapped] GitHub error:", error.cause ?? error);
      return errorResponse(error.toApiError());
    }
    console.error("[wrapped] Unexpected error:", error);
    return errorResponse({ code: "INTERNAL_ERROR", message: defaultErrorMessage("INTERNAL_ERROR") });
  }
}
