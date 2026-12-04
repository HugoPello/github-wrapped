import type { WrappedApiError, WrappedErrorCode } from "@/types/wrapped";

/** GitHub username rules: alphanumerics and single hyphens, max 39 chars, no leading/trailing hyphen. */
export const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

export function isValidGitHubUsername(username: string): boolean {
  return GITHUB_USERNAME_REGEX.test(username);
}

/** Trims whitespace and an optional leading `@` from user input. */
export function normalizeUsernameInput(raw: string): string {
  return raw.trim().replace(/^@/, "");
}

const DEFAULT_MESSAGES: Record<WrappedErrorCode, string> = {
  USER_NOT_FOUND: "We couldn't find that GitHub user. Double-check the username and try again.",
  NO_ACTIVITY: "No public contributions found for this year. Nothing to wrap… yet!",
  RATE_LIMITED: "GitHub is rate limiting us right now. Please try again in a few minutes.",
  INVALID_USERNAME: "That doesn't look like a valid GitHub username.",
  MISSING_TOKEN: "The server is missing a valid GitHub token, so live data is unavailable. Try demo mode!",
  INTERNAL_ERROR: "Something went wrong while talking to GitHub. Please try again.",
};

export interface GitHubServiceErrorOptions {
  message?: string;
  retryAfterSeconds?: number;
  cause?: unknown;
}

/** Typed error raised by the GitHub layer, mapped 1:1 onto {@link WrappedErrorCode}. */
export class GitHubServiceError extends Error {
  readonly code: WrappedErrorCode;
  readonly retryAfterSeconds?: number;

  constructor(code: WrappedErrorCode, options: GitHubServiceErrorOptions = {}) {
    super(options.message ?? DEFAULT_MESSAGES[code], { cause: options.cause });
    this.name = "GitHubServiceError";
    this.code = code;
    if (options.retryAfterSeconds !== undefined) {
      this.retryAfterSeconds = Math.max(0, Math.ceil(options.retryAfterSeconds));
    }
  }

  toApiError(): WrappedApiError {
    return {
      code: this.code,
      message: this.message,
      ...(this.retryAfterSeconds !== undefined ? { retryAfterSeconds: this.retryAfterSeconds } : {}),
    };
  }
}

export function isGitHubServiceError(error: unknown): error is GitHubServiceError {
  return error instanceof GitHubServiceError;
}

export function defaultErrorMessage(code: WrappedErrorCode): string {
  return DEFAULT_MESSAGES[code];
}

/**
 * Seconds to wait before retrying, derived from GitHub's `retry-after` or
 * `x-ratelimit-reset` (epoch seconds) headers. Returns `undefined` when neither
 * is present or parseable.
 */
export function parseRetryAfterSeconds(headers: Headers, nowMs: number = Date.now()): number | undefined {
  const retryAfter = headers.get("retry-after")?.trim();
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
    const dateMs = Date.parse(retryAfter);
    if (!Number.isNaN(dateMs)) return Math.max(0, Math.ceil((dateMs - nowMs) / 1000));
  }

  const reset = headers.get("x-ratelimit-reset")?.trim();
  if (reset) {
    const resetSeconds = Number(reset);
    if (Number.isFinite(resetSeconds) && resetSeconds > 0) {
      return Math.max(0, Math.ceil(resetSeconds - nowMs / 1000));
    }
  }
  return undefined;
}
