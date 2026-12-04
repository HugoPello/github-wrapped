import { describe, expect, it, vi } from "vitest";

import { computeWrappedStats } from "@/lib/stats";
import { GitHubUserProfileSchema, WrappedStatsSchema } from "@/types/wrapped";

import { fetchGitHubYearData, resolveYearWindow } from "../client";
import { GitHubServiceError, isValidGitHubUsername, parseRetryAfterSeconds } from "../errors";

const now = () => new Date("2026-06-15T12:00:00Z");

function rawRepo(overrides: Record<string, unknown> = {}) {
  return {
    id: "R_1",
    name: "app",
    nameWithOwner: "octocat/app",
    description: "An app",
    url: "https://github.com/octocat/app",
    stargazerCount: 42,
    forkCount: 3,
    isPrivate: false,
    isFork: false,
    owner: { login: "octocat" },
    primaryLanguage: { name: "TypeScript", color: "#3178c6" },
    languages: {
      edges: [
        { size: 1000, node: { name: "TypeScript", color: "#3178c6" } },
        { size: 100, node: { name: "Dockerfile", color: null } },
      ],
    },
    ...overrides,
  };
}

function userPayload(totalContributions = 3) {
  return {
    data: {
      user: {
        id: "U_1",
        login: "octocat",
        name: "The Octocat",
        avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
        bio: null,
        url: "https://github.com/octocat",
        createdAt: "2011-01-25T18:44:36Z",
        followers: { totalCount: 10 },
        following: { totalCount: 1 },
        publicRepositories: { totalCount: 8 },
        ownedRepositories: { nodes: [rawRepo(), rawRepo({ id: "R_2", name: "old", nameWithOwner: "octocat/old" })] },
        contributionsCollection: {
          totalCommitContributions: 3,
          totalIssueContributions: 0,
          totalPullRequestContributions: 0,
          totalPullRequestReviewContributions: 0,
          contributionCalendar: {
            totalContributions,
            weeks: [
              {
                contributionDays: [
                  { date: "2026-06-13", contributionCount: 1 },
                  { date: "2026-06-14", contributionCount: 2 },
                  { date: "2026-06-15", contributionCount: 0 },
                ],
              },
            ],
          },
          commitContributionsByRepository: [
            { contributions: { totalCount: 3 }, repository: rawRepo() },
            {
              contributions: { totalCount: 9 },
              repository: rawRepo({ id: "R_SECRET", nameWithOwner: "octocat/secret", isPrivate: true }),
            },
          ],
        },
      },
    },
  };
}

const historyPayload = {
  data: {
    nodes: [
      {
        nameWithOwner: "octocat/app",
        defaultBranchRef: {
          target: {
            history: { nodes: [{ authoredDate: "2026-06-13T23:10:00Z" }, { authoredDate: "2026-06-14T02:00:00Z" }] },
          },
        },
      },
      { nameWithOwner: "octocat/empty", defaultBranchRef: null },
      null,
    ],
  },
};

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });

describe("username validation", () => {
  it.each(["octocat", "a", "a-b-c", "A1", "x".repeat(39)])("accepts %s", (name) => {
    expect(isValidGitHubUsername(name)).toBe(true);
  });
  it.each(["", "-a", "a-", "a_b", "x".repeat(40), "a b", "../etc"])("rejects %s", (name) => {
    expect(isValidGitHubUsername(name)).toBe(false);
  });
});

describe("parseRetryAfterSeconds", () => {
  it("prefers retry-after, then x-ratelimit-reset", () => {
    expect(parseRetryAfterSeconds(new Headers({ "retry-after": "30" }))).toBe(30);
    expect(parseRetryAfterSeconds(new Headers({ "x-ratelimit-reset": "1100" }), 1_000_000)).toBe(100);
    expect(parseRetryAfterSeconds(new Headers())).toBeUndefined();
  });
});

describe("resolveYearWindow", () => {
  it("clamps the current year to now and rejects future years", () => {
    expect(resolveYearWindow(2026, now())).toEqual({
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-06-15T12:00:00.000Z",
      asOf: "2026-06-15",
    });
    expect(resolveYearWindow(2025, now())?.asOf).toBe("2025-12-31");
    expect(resolveYearWindow(2027, now())).toBeNull();
  });
});

describe("fetchGitHubYearData", () => {
  it("fetches, validates and normalizes both queries", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValueOnce(json(userPayload())).mockResolvedValueOnce(json(historyPayload));
    const result = await fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl, now });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(String(fetchImpl.mock.calls[1]?.[1]?.body)) as { variables: { ids: string[] } };
    expect(secondBody.variables.ids).toEqual(["R_1"]); // private repo excluded from sampling

    expect(() => GitHubUserProfileSchema.parse(result.profile)).not.toThrow();
    expect(result.statsInput.commitTimestamps).toHaveLength(2);
    expect(result.statsInput.repositories.map((r) => r.fullName)).toEqual(["octocat/app", "octocat/old"]);

    const stats = computeWrappedStats(result.statsInput);
    expect(() => WrappedStatsSchema.parse(stats)).not.toThrow();
    expect(stats.currentStreak).toBe(2);
    expect(stats.topLanguages.find((l) => l.name === "Dockerfile")?.color).toBe("#8b949e");
  });

  it("throws MISSING_TOKEN without a token", async () => {
    await expect(fetchGitHubYearData("octocat", 2026, { token: "", fetchImpl: vi.fn(), now })).rejects.toMatchObject({
      code: "MISSING_TOKEN",
    });
  });

  it("throws INVALID_USERNAME before calling GitHub", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    await expect(fetchGitHubYearData("bad_name", 2026, { token: "t", fetchImpl, now })).rejects.toMatchObject({
      code: "INVALID_USERNAME",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("maps GraphQL NOT_FOUND to USER_NOT_FOUND", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      json({ data: { user: null }, errors: [{ type: "NOT_FOUND", path: ["user"], message: "Could not resolve" }] }),
    );
    await expect(fetchGitHubYearData("ghost", 2026, { token: "t", fetchImpl, now })).rejects.toMatchObject({
      code: "USER_NOT_FOUND",
    });
  });

  it("throws NO_ACTIVITY for zero contributions without sampling commits", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json(userPayload(0)));
    await expect(fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl, now })).rejects.toMatchObject({
      code: "NO_ACTIVITY",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each([
    [429, { "retry-after": "17" }, 17],
    [403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 120) }, 120],
  ])("maps HTTP %i rate limits to RATE_LIMITED", async (status, headers, retryAfter) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("limited", { status, headers }));
    const error = await fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl, now }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubServiceError);
    expect((error as GitHubServiceError).code).toBe("RATE_LIMITED");
    expect((error as GitHubServiceError).retryAfterSeconds).toBeGreaterThanOrEqual(retryAfter - 1);
    expect((error as GitHubServiceError).retryAfterSeconds).toBeLessThanOrEqual(retryAfter);
  });

  it("maps GraphQL RATE_LIMITED errors", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      json({ errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded" }] }),
    );
    await expect(fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl, now })).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });

  it("maps HTTP 401 to MISSING_TOKEN and malformed payloads to INTERNAL_ERROR", async () => {
    const unauthorized = vi.fn<typeof fetch>().mockResolvedValue(new Response("Bad credentials", { status: 401 }));
    await expect(
      fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl: unauthorized, now }),
    ).rejects.toMatchObject({ code: "MISSING_TOKEN" });

    const malformed = vi.fn<typeof fetch>().mockResolvedValue(json({ data: { user: { login: 42 } } }));
    await expect(fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl: malformed, now })).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
    });
  });

  it("degrades to an empty commit sample when the history query fails", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(userPayload()))
      .mockResolvedValueOnce(new Response("oops", { status: 502 }));
    const result = await fetchGitHubYearData("octocat", 2026, { token: "t", fetchImpl, now });
    expect(result.statsInput.commitTimestamps).toEqual([]);
  });
});
