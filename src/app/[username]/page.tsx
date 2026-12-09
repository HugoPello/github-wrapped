import type { Metadata } from "next";
import { cache } from "react";
import { ShareActions } from "@/components/share/ShareActions";
import { StoryPlayer } from "@/components/stories/StoryPlayer";
import { WrappedErrorView } from "@/components/stories/WrappedErrorView";
import { normalizeUsernameInput } from "@/lib/github";
import { getWrappedResult, isDemoFlag, parseWrappedYear } from "@/lib/wrapped";
import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type SearchParamValue = string | string[] | undefined;

interface WrappedPageProps {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, SearchParamValue>>;
}

interface ResolvedRequest {
  username: string;
  rawYear: string | undefined;
  year: number;
  isDemo: boolean;
}

function first(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function resolveRequest({ params, searchParams }: WrappedPageProps): Promise<ResolvedRequest> {
  const [{ username: rawUsername }, query] = await Promise.all([params, searchParams]);
  const rawYear = first(query.year);
  return {
    username: normalizeUsernameInput(safeDecode(rawUsername)),
    rawYear,
    year: parseWrappedYear(rawYear) ?? DEFAULT_WRAPPED_YEAR,
    isDemo: isDemoFlag(first(query.demo)),
  };
}

/** Dedupes the service call within a single render pass. */
const loadWrapped = cache((username: string, rawYear: string | undefined, isDemo: boolean) =>
  getWrappedResult(username, rawYear, { demo: isDemo }),
);

export async function generateMetadata(props: WrappedPageProps): Promise<Metadata> {
  const { username, year, isDemo } = await resolveRequest(props);
  const handle = username || "developer";
  const title = `@${handle}'s GitHub Wrapped ${year}`;
  const description = `Unwrap @${handle}'s ${year} on GitHub: contributions, streaks, top languages, coding clock, and an AI-roasted developer archetype.`;
  const ogImage = {
    url: `/api/og/${encodeURIComponent(handle)}?year=${year}${isDemo ? "&demo=true" : ""}`,
    width: 1200,
    height: 630,
    alt: `GitHub Wrapped ${year} card for @${handle}`,
  };

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", images: [ogImage] },
    twitter: { card: "summary_large_image", title, description, images: [ogImage.url] },
  };
}

export default async function WrappedPage(props: WrappedPageProps) {
  const { username, rawYear, year, isDemo } = await resolveRequest(props);
  const result = await loadWrapped(username, rawYear, isDemo);

  if (!result.ok) {
    return <WrappedErrorView error={result.error} username={username} year={year} />;
  }

  return <StoryPlayer data={result.data} shareActions={<ShareActions data={result.data} />} />;
}
