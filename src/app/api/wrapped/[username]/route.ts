/**
 * GET /api/wrapped/[username]?year=2026&demo=true
 *
 * Thin HTTP adapter over the shared wrapped service (GitHub GraphQL → pure
 * stats → Gemini or fallback copy, with a per-`(username, year)` cache).
 */
import { getWrappedResult, isDemoFlag } from "@/lib/wrapped";
import type { WrappedApiError, WrappedData } from "@/types/wrapped";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const SUCCESS_CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";

interface RouteContext {
  params: Promise<{ username: string }>;
}

function successResponse(data: WrappedData): Response {
  return Response.json(data, { status: 200, headers: { "Cache-Control": SUCCESS_CACHE_CONTROL } });
}

function errorResponse(error: WrappedApiError, status: number): Response {
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (error.retryAfterSeconds !== undefined) headers["Retry-After"] = String(error.retryAfterSeconds);
  return Response.json(error, { status, headers });
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const { username } = await context.params;
  const { searchParams } = new URL(request.url);
  const result = await getWrappedResult(username, searchParams.get("year"), {
    demo: isDemoFlag(searchParams.get("demo")),
  });
  return result.ok ? successResponse(result.data) : errorResponse(result.error, result.status);
}
