import { beforeEach, describe, expect, it, vi } from "vitest";

import { getWrappedCache } from "@/lib/cache";
import { GitHubServiceError, fetchGitHubYearData } from "@/lib/github";

import { GET } from "../route";

vi.mock("@/lib/github", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/github")>()),
  fetchGitHubYearData: vi.fn(),
}));

const fetchMock = vi.mocked(fetchGitHubYearData);
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

function call(username: string, query = ""): Promise<Response> {
  const request = new Request(`http://localhost/api/og/${username}${query}`);
  return GET(request, { params: Promise.resolve({ username }) });
}

async function expectPng(response: Response): Promise<void> {
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/png");
  const bytes = new Uint8Array(await response.arrayBuffer());
  expect(Array.from(bytes.slice(0, 4))).toEqual(PNG_SIGNATURE);
}

beforeEach(async () => {
  vi.clearAllMocks();
  await getWrappedCache().clear();
});

describe("GET /api/og/[username]", () => {
  it("renders a PNG card for demo mode with long-lived caching", async () => {
    const response = await call("octocat", "?demo=true&year=2025");
    await expectPng(response);
    expect(response.headers.get("cache-control")).toBe("public, s-maxage=3600, stale-while-revalidate=86400");
    expect(fetchMock).not.toHaveBeenCalled();
  }, 30_000);

  it("serves the branded fallback card (200) when the wrapped build fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockRejectedValue(new GitHubServiceError("USER_NOT_FOUND"));
    const response = await call("ghost-user");
    await expectPng(response);
    expect(response.headers.get("cache-control")).not.toContain("s-maxage=3600");
  }, 30_000);

  it("serves the fallback card for invalid usernames without calling GitHub", async () => {
    const response = await call("-bad--user-");
    await expectPng(response);
    expect(fetchMock).not.toHaveBeenCalled();
  }, 30_000);
});
