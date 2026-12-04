import { beforeEach, describe, expect, it, vi } from "vitest";

import { generateWrappedCopy } from "@/lib/ai";
import { buildFallbackCopy } from "@/lib/ai/fallback";
import { getWrappedCache } from "@/lib/cache";
import { GitHubServiceError, fetchGitHubYearData, type GitHubYearData } from "@/lib/github";
import { getMockWrappedData } from "@/lib/mocks";
import { DEFAULT_WRAPPED_YEAR, WrappedApiErrorSchema, WrappedDataSchema } from "@/types/wrapped";

import { GET } from "../route";

vi.mock("@/lib/github", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/github")>()),
  fetchGitHubYearData: vi.fn(),
}));

vi.mock("@/lib/ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai")>()),
  generateWrappedCopy: vi.fn(),
}));

const fetchMock = vi.mocked(fetchGitHubYearData);
const copyMock = vi.mocked(generateWrappedCopy);

const GITHUB_DATA: GitHubYearData = {
  profile: getMockWrappedData("octocat", 2025).user,
  statsInput: {
    year: 2025,
    asOf: "2025-12-31",
    totals: { contributions: 3, commits: 3, pullRequests: 0, issues: 0, reviews: 0 },
    calendar: [
      { date: "2025-05-01", count: 1 },
      { date: "2025-05-02", count: 2 },
    ],
    repositories: [],
    commitTimestamps: ["2025-05-01T23:00:00Z"],
  },
};

function call(username: string, query = ""): Promise<Response> {
  const request = new Request(`http://localhost/api/wrapped/${username}${query}`);
  return GET(request, { params: Promise.resolve({ username }) });
}

beforeEach(async () => {
  vi.clearAllMocks();
  await getWrappedCache().clear();
  copyMock.mockImplementation(async (user, stats) => buildFallbackCopy(user, stats));
});

describe("GET /api/wrapped/[username]", () => {
  it("returns mock data in demo mode without touching GitHub", async () => {
    for (const flag of ["true", "1"]) {
      const response = await call("someone", `?demo=${flag}&year=2025`);
      expect(response.status).toBe(200);
      const body = WrappedDataSchema.parse(await response.json());
      expect(body.isDemo).toBe(true);
      expect(body.user.username).toBe("someone");
      expect(body.stats.year).toBe(2025);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid usernames with 400", async () => {
    const response = await call("-bad--user-");
    expect(response.status).toBe(400);
    const body = WrappedApiErrorSchema.parse(await response.json());
    expect(body.code).toBe("INVALID_USERNAME");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["2007", "2099", "20x5", "2025.5"])("rejects invalid year %s with 400", async (year) => {
    const response = await call("octocat", `?year=${year}`);
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("INVALID_USERNAME");
  });

  it("builds, validates and caches live data", async () => {
    fetchMock.mockResolvedValue(GITHUB_DATA);
    const response = await call("OctoCat", "?year=2025");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, s-maxage=3600, stale-while-revalidate=86400");
    const body = WrappedDataSchema.parse(await response.json());
    expect(body.isDemo).toBe(false);
    expect(body.stats.totalContributions).toBe(3);
    expect(body.stats.longestStreak).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith("OctoCat", 2025);

    // Second request (different casing) is served from cache.
    const cached = await call("octocat", "?year=2025");
    expect(cached.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(copyMock).toHaveBeenCalledTimes(1);
  });

  it("serves cache hits without calling GitHub", async () => {
    const data = { ...getMockWrappedData("octocat", DEFAULT_WRAPPED_YEAR), isDemo: false };
    await getWrappedCache().set("octocat", DEFAULT_WRAPPED_YEAR, data);
    const response = await call("octocat");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(data);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deduplicates concurrent requests for the same user and year", async () => {
    fetchMock.mockResolvedValue(GITHUB_DATA);
    const responses = await Promise.all([call("octocat", "?year=2025"), call("octocat", "?year=2025")]);
    expect(responses.map((r) => r.status)).toEqual([200, 200]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["USER_NOT_FOUND", 404],
    ["NO_ACTIVITY", 422],
    ["MISSING_TOKEN", 503],
    ["INTERNAL_ERROR", 500],
  ] as const)("maps %s to HTTP %i", async (code, status) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockRejectedValue(new GitHubServiceError(code));
    const response = await call("octocat");
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = WrappedApiErrorSchema.parse(await response.json());
    expect(body.code).toBe(code);
  });

  it("maps RATE_LIMITED to 429 with a Retry-After header", async () => {
    fetchMock.mockRejectedValue(new GitHubServiceError("RATE_LIMITED", { retryAfterSeconds: 42 }));
    const response = await call("octocat");
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("42");
    expect(await response.json()).toMatchObject({ code: "RATE_LIMITED", retryAfterSeconds: 42 });
  });

  it("maps unexpected errors to 500 and does not cache failures", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockRejectedValueOnce(new Error("kaboom"));
    const response = await call("octocat");
    expect(response.status).toBe(500);
    expect((await response.json()).code).toBe("INTERNAL_ERROR");
    expect(await getWrappedCache().get("octocat", DEFAULT_WRAPPED_YEAR)).toBeNull();
  });
});
