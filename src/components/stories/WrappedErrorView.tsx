"use client";

import { Clock, Home, KeyRound, RefreshCw, SearchX, Sparkles, TriangleAlert, UserX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { SUPPORTED_YEARS, type WrappedApiError, type WrappedErrorCode } from "@/types/wrapped";

export interface WrappedErrorViewProps {
  error: WrappedApiError;
  username: string;
  year: number;
}

interface ErrorPresentation {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  accent: string;
  eyebrow: string;
  title: string;
}

const PRESENTATION: Record<WrappedErrorCode, ErrorPresentation> = {
  USER_NOT_FOUND: { icon: UserX, accent: "#fb7185", eyebrow: "404 · User not found", title: "Who's that coder?" },
  NO_ACTIVITY: { icon: SearchX, accent: "#ffb020", eyebrow: "Empty year", title: "Nothing to unwrap… yet" },
  RATE_LIMITED: { icon: Clock, accent: "#22d3ee", eyebrow: "Rate limited", title: "GitHub needs a breather" },
  INVALID_USERNAME: {
    icon: TriangleAlert,
    accent: "#ffb020",
    eyebrow: "Invalid input",
    title: "That handle doesn't look right",
  },
  MISSING_TOKEN: { icon: KeyRound, accent: "#a855f7", eyebrow: "Live data offline", title: "Live mode isn't configured" },
  INTERNAL_ERROR: { icon: TriangleAlert, accent: "#fb7185", eyebrow: "Unexpected error", title: "Something broke mid-unwrap" },
};

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

function demoHref(username: string, year: number): string {
  return username ? `/${encodeURIComponent(username)}?year=${year}&demo=true` : "/demo";
}

const primaryClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#b8ff3b] px-5 text-sm font-bold text-[#07070c] transition hover:bg-[#c8ff64] active:scale-[0.98]";
const secondaryClass =
  "inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white transition hover:bg-white/[0.12] active:scale-[0.98]";

function HomeLink({ label = "Try another username" }: { label?: string }) {
  return (
    <Link href="/" className={secondaryClass}>
      <Home className="h-4 w-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

function DemoLink({ username, year, label = "Try Demo" }: { username: string; year: number; label?: string }) {
  return (
    <Link href={demoHref(username, year)} className={primaryClass}>
      <Sparkles className="h-4 w-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

function describeError(
  { error, username, year }: WrappedErrorViewProps,
  onRetry: () => void,
): { body: ReactNode; actions: ReactNode } {
  const handle = username ? `@${username}` : "that user";
  switch (error.code) {
    case "USER_NOT_FOUND":
      return {
        body: (
          <p>
            We couldn&apos;t find <strong className="text-white">{handle}</strong> on GitHub. Double-check the spelling
            (usernames are case-insensitive) and try again.
          </p>
        ),
        actions: (
          <>
            <Link href="/" className={primaryClass}>
              <Home className="h-4 w-4" aria-hidden="true" />
              Try another username
            </Link>
            <Link href="/demo" className={secondaryClass}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Watch the demo
            </Link>
          </>
        ),
      };
    case "NO_ACTIVITY": {
      const otherYears = SUPPORTED_YEARS.filter((y) => y !== year);
      return {
        body: (
          <>
            <p>
              <strong className="text-white">{handle}</strong> has no public contributions in {year}. Private work
              doesn&apos;t count here — maybe another year tells a better story?
            </p>
            {otherYears.length > 0 && username ? (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {otherYears.map((y) => (
                  <Link
                    key={y}
                    href={`/${encodeURIComponent(username)}?year=${y}`}
                    className="rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 font-mono text-xs font-semibold text-white/85 transition hover:border-[#b8ff3b]/50 hover:text-[#b8ff3b]"
                  >
                    Try {y}
                  </Link>
                ))}
              </div>
            ) : null}
          </>
        ),
        actions: (
          <>
            <DemoLink username={username} year={year} />
            <HomeLink />
          </>
        ),
      };
    }
    case "RATE_LIMITED":
      return {
        body: (
          <p>
            We&apos;ve hit GitHub&apos;s API rate limit.{" "}
            {error.retryAfterSeconds !== undefined ? (
              <>
                Please try again in about{" "}
                <strong className="text-white">{formatWait(error.retryAfterSeconds)}</strong>.
              </>
            ) : (
              "Please try again in a few minutes."
            )}{" "}
            In the meantime, the demo is always available.
          </p>
        ),
        actions: (
          <>
            <button type="button" onClick={onRetry} className={primaryClass}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <Link href={demoHref(username, year)} className={secondaryClass}>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Try Demo
            </Link>
            <HomeLink label="Back home" />
          </>
        ),
      };
    case "INVALID_USERNAME":
      return {
        body: (
          <>
            <p>{error.message}</p>
            <p className="mt-2 text-white/60">
              GitHub usernames use letters, numbers, and single hyphens (max 39 characters), and can&apos;t start or
              end with a hyphen.
            </p>
          </>
        ),
        actions: (
          <Link href="/" className={primaryClass}>
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to start
          </Link>
        ),
      };
    case "MISSING_TOKEN":
      return {
        body: (
          <p>
            This server doesn&apos;t have a GitHub API token configured, so live profiles can&apos;t be fetched right
            now. The full story experience still works with realistic sample data.
          </p>
        ),
        actions: (
          <>
            <DemoLink username={username} year={year} label="Watch Live Demo" />
            <HomeLink label="Back home" />
          </>
        ),
      };
    case "INTERNAL_ERROR":
      return {
        body: <p>{error.message}</p>,
        actions: (
          <>
            <button type="button" onClick={onRetry} className={primaryClass}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <HomeLink label="Back home" />
          </>
        ),
      };
  }
}

export function WrappedErrorView(props: WrappedErrorViewProps) {
  const router = useRouter();
  const { error } = props;
  const { icon: Icon, accent, eyebrow, title } = PRESENTATION[error.code];
  const { body, actions } = describeError(props, () => router.refresh());

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#06060b] px-5 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{ background: `radial-gradient(circle at 50% 40%, ${accent}22, transparent 60%)` }}
      />
      <div aria-hidden="true" className="bg-grid-pattern pointer-events-none fixed inset-0 opacity-35" />

      <section
        role="alert"
        className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-b from-white/[0.07] via-[#0d0d16]/90 to-[#090910] p-7 text-center shadow-[0_28px_100px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-9"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#b8ff3b] via-[#22d3ee] to-[#a855f7]"
        />
        <div
          className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border"
          style={{ color: accent, borderColor: `${accent}55`, backgroundColor: `${accent}14` }}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-mono text-[11px] font-semibold tracking-[0.22em] uppercase" style={{ color: accent }}>
          {eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        <div className="mt-3 text-sm leading-relaxed text-white/70">{body}</div>
        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">{actions}</div>
        <p className="mt-6 font-mono text-[10px] tracking-wider text-white/60 uppercase">
          GitHub Wrapped {props.year} · code {error.code}
        </p>
      </section>
    </main>
  );
}
