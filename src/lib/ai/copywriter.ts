/**
 * Gemini-powered copywriter (server-only).
 *
 * `generateWrappedCopy` never throws: on a missing API key, timeout, provider
 * error or invalid output it falls back to deterministic copy.
 */
import { createGoogleGenerativeAI, google } from "@ai-sdk/google";
import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";

import {
  WrappedCopySchema,
  type GitHubUserProfile,
  type WrappedCopy,
  type WrappedStats,
} from "@/types/wrapped";

import { buildFallbackCopy } from "./fallback";

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_COPY_TIMEOUT_MS = 9_000;

const line = (description: string) => z.string().min(1).describe(description);

/**
 * Structured-output schema sent to Gemini: the shared contract minus
 * `generatedBy` (attached server-side), with per-field guidance for the model.
 */
export const GeminiCopySchema = WrappedCopySchema.omit({ generatedBy: true }).extend({
  archetypeTitle: line('Developer archetype name, 2–5 words, e.g. "The Midnight Merger". Max 40 characters.'),
  archetypeSubtitle: line("One punchy sentence explaining the archetype. Max 90 characters."),
  archetypeEmoji: line("Exactly one emoji that represents the archetype."),
  introLine: line("Opening line greeting the user and teasing their year. Max 110 characters."),
  activityRoast: line("Roast about streaks, active days, busiest month/weekday or weekend work. Max 140 characters."),
  languageRoast: line("Roast about their top languages. Max 140 characters."),
  repoRoast: line("Roast about their favorite repository. Max 140 characters."),
  clockRoast: line("Roast about when they commit (time-of-day profile, late-night share). Max 140 characters."),
  finalVerdict: line("Affectionate closing verdict on their year. Max 140 characters."),
  shareQuote: line("First-person quote to share on social media, ending with #GitHubWrapped. Max 140 characters."),
});
export type GeminiCopy = z.infer<typeof GeminiCopySchema>;

export const COPYWRITER_INSTRUCTIONS = `You are the head writer of "GitHub Wrapped", a Spotify Wrapped-style recap of a developer's year on GitHub.
Write witty, sharp, affectionate developer-humor copy in English for short animated mobile story slides.

Rules:
- Ground every line in the provided stats. Never invent numbers, repositories, languages or facts that are not in the data.
- When you mention a number, copy it exactly as given.
- Roast with love: tease habits, never insult the person, their identity or their skills. No profanity, no politics.
- Keep lines concise and punchy (respect each field's character limit); no hashtags except in shareQuote.
- If a stat is missing (e.g. no favorite repo, no languages, no sampled commits), joke about the mystery instead of making something up.`;

/** Compact, model-friendly summary of the real stats (no raw arrays the model could misread). */
export function buildCopyFacts(user: GitHubUserProfile, stats: WrappedStats): Record<string, unknown> {
  const peakHour = stats.hourlyActivity.reduce(
    (best, hour) => (hour.commits > best.commits ? hour : best),
    stats.hourlyActivity[0] ?? { hour: 0, commits: 0 },
  );
  return {
    username: user.username,
    name: user.name,
    bio: user.bio,
    followers: user.followers,
    accountCreatedAt: user.createdAt,
    year: stats.year,
    totalContributions: stats.totalContributions,
    totalCommits: stats.totalCommits,
    totalPullRequests: stats.totalPRs,
    totalIssues: stats.totalIssues,
    totalReviews: stats.totalReviews,
    activeDays: stats.activeDays,
    longestStreakDays: stats.longestStreak,
    longestStreakRange: stats.longestStreakRange,
    currentStreakDays: stats.currentStreak,
    busiestDay: stats.busiestDay,
    busiestMonth: { month: stats.busiestMonth.label, contributions: stats.busiestMonth.contributions },
    busiestWeekday: { weekday: stats.busiestWeekday.label, contributions: stats.busiestWeekday.contributions },
    weekendPercentage: stats.weekendPercentage,
    timeOfDayProfile: stats.timeOfDayProfile,
    lateNightCommitPercentage: stats.lateNightPercentage,
    sampledCommitCount: stats.sampledCommitCount,
    peakCommitHour: stats.sampledCommitCount > 0 ? `${String(peakHour.hour).padStart(2, "0")}:00` : null,
    topLanguages: stats.topLanguages.map((language) => ({ name: language.name, percentage: language.percentage })),
    favoriteRepo: stats.favoriteRepo
      ? {
          name: stats.favoriteRepo.name,
          description: stats.favoriteRepo.description,
          stars: stats.favoriteRepo.stars,
          commitsInYear: stats.favoriteRepo.commitsInYear,
          primaryLanguage: stats.favoriteRepo.primaryLanguage,
        }
      : null,
    otherTopRepos: stats.topRepos.slice(1).map((repo) => repo.name),
    totalStarsOnOwnedRepos: stats.totalStarsEarned,
  };
}

export interface GenerateCopyOptions {
  /** Override the language model (e.g. a mock in tests). */
  model?: LanguageModel;
  /** Defaults to `process.env.GOOGLE_GENERATIVE_AI_API_KEY`. Ignored when `model` is provided. */
  apiKey?: string;
  timeoutMs?: number;
  /** Called with the underlying error when falling back (for logging). */
  onFallback?: (reason: unknown) => void;
}

function resolveModel(options: GenerateCopyOptions): LanguageModel | null {
  if (options.model) return options.model;
  const modelId = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const explicitKey = options.apiKey?.trim();
  if (explicitKey) {
    return createGoogleGenerativeAI({ apiKey: explicitKey })(modelId);
  }
  const envKey = (process.env.GOOGLE_GENERATIVE_AI_API_KEY ?? "").trim();
  if (!envKey) return null;
  return google(modelId);
}

/** Calls Gemini and returns validated copy. Throws on any failure. */
export async function generateGeminiCopy(
  user: GitHubUserProfile,
  stats: WrappedStats,
  model: LanguageModel,
  timeoutMs: number = DEFAULT_COPY_TIMEOUT_MS,
): Promise<WrappedCopy> {
  const result = await generateText({
    model,
    instructions: COPYWRITER_INSTRUCTIONS,
    prompt: `Write the GitHub Wrapped copy for this developer. Stats (JSON):\n${JSON.stringify(
      buildCopyFacts(user, stats),
      null,
      2,
    )}`,
    output: Output.object({ schema: GeminiCopySchema, name: "WrappedCopy" }),
    temperature: 0.9,
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(timeoutMs),
  });

  const parsed = GeminiCopySchema.parse(result.output);
  return WrappedCopySchema.parse({ ...parsed, generatedBy: "gemini" });
}

/** Generates copy with Gemini when configured, otherwise (or on any failure) with the deterministic fallback. */
export async function generateWrappedCopy(
  user: GitHubUserProfile,
  stats: WrappedStats,
  options: GenerateCopyOptions = {},
): Promise<WrappedCopy> {
  const model = resolveModel(options);
  if (!model) return buildFallbackCopy(user, stats);

  try {
    return await generateGeminiCopy(user, stats, model, options.timeoutMs ?? DEFAULT_COPY_TIMEOUT_MS);
  } catch (error) {
    options.onFallback?.(error);
    return buildFallbackCopy(user, stats);
  }
}
