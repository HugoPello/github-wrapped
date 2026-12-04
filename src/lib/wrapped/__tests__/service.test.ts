import { beforeEach, describe, expect, it, vi } from "vitest";

import { generateWrappedCopy } from "@/lib/ai";
import { buildFallbackCopy } from "@/lib/ai/fallback";
import { getWrappedCache } from "@/lib/cache";
import { GitHubServiceError, fetchGitHubYearData, type GitHubYearData } from "@/lib/github";
import { getMockWrappedData } from "@/lib/mocks";
import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";

import { getWrappedResult, isDemoFlag, parseWrappedYear } from "../service";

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
    totals: { contributions: 1, commits: 1, pullRequests: 0, issues: 0, reviews: 0 },
    calendar: [{ date: "2025-05-01", count: 1 }],
    repositories: [],
    commitTimestamps: [],
  },
};

beforeEach(async () => {
  vi.clearAllMocks();
  await getWrappedCache().clear();
  copyMock.mockImplementation(async (user, stats) => buildFallbackCopy(user, stats));
});

describe("parseWrappedYear", () => {
  it("defaults empty input and rejects malformed or out-of-range years", () => {
    expect(parseWrappedYear(undefined)).toBe(DEFAULT_WRAPPED_YEAR);
    expect(parseWrappedYear(null)).toBe(DEFAULT_WRAPPED_YEAR);
    expect(parseWrappedYear("  ")).toBe(DEFAULT_WRAPPED_YEAR);
    expect(parseWrappedYear("2024")).toBe(2024);
    expect(parseWrappedYear("2007")).toBeNull();
    expect(parseWrappedYear("abcd")).toBeNull();
  });
});

describe("isDemoFlag", () => {
  it("accepts only true/1", () => {
    expect(isDemoFlag("true")).toBe(true);
    expect(isDemoFlag("1")).toBe(true);
    expect(isDemoFlag("false")).toBe(false);
    expect(isDemoFlag(undefined)).toBe(false);
  });
});

describe("getWrappedResult", () => {
  it("returns demo data without calling GitHub", async () => {
    const result = await getWrappedResult("@someone", "2025", { demo: true });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.isDemo).toBe(true);
    expect(result.data.user.username).toBe("someone");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports cache hits via the cached flag", async () => {
    fetchMock.mockResolvedValue(GITHUB_DATA);
    const first = await getWrappedResult("octocat", "2025");
    const second = await getWrappedResult("octocat", "2025");
    expect(first).toMatchObject({ ok: true, cached: false });
    expect(second).toMatchObject({ ok: true, cached: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps validation and GitHub errors to typed failures", async () => {
    expect(await getWrappedResult("-bad-", null)).toMatchObject({
      ok: false,
      status: 400,
      error: { code: "INVALID_USERNAME" },
    });
    fetchMock.mockRejectedValueOnce(new GitHubServiceError("RATE_LIMITED", { retryAfterSeconds: 9 }));
    expect(await getWrappedResult("octocat", null)).toMatchObject({
      ok: false,
      status: 429,
      error: { code: "RATE_LIMITED", retryAfterSeconds: 9 },
    });
  });
});
