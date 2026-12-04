"use client";

import { ArrowRight, Play, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  DEFAULT_WRAPPED_YEAR,
  SUPPORTED_YEARS,
  type SupportedYear,
} from "@/types/wrapped";

const GITHUB_USERNAME_REGEX = /^(?=.{1,39}$)[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/;

function sanitizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "");
}

export function UsernameForm() {
  const router = useRouter();
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  const [input, setInput] = useState("");
  const [year, setYear] = useState<SupportedYear>(DEFAULT_WRAPPED_YEAR);
  const [error, setError] = useState<string | null>(null);
  const [submittedPathname, setSubmittedPathname] = useState<string | null>(null);
  const isSubmitting = submittedPathname === pathname;

  // Safety reset if navigation is cancelled or the user stays on this page.
  useEffect(() => {
    if (!isSubmitting) return;
    const timer = window.setTimeout(() => {
      setSubmittedPathname(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [isSubmitting]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = sanitizeUsername(input);

    if (!cleaned) {
      setError("Enter a public GitHub username to unwrap their year.");
      return;
    }

    if (!GITHUB_USERNAME_REGEX.test(cleaned)) {
      setError(
        "Use 1–39 letters, numbers, or single hyphens (cannot start or end with a hyphen).",
      );
      return;
    }

    setError(null);
    setSubmittedPathname(pathname);
    router.push(`/${encodeURIComponent(cleaned)}?year=${year}`);
  }

  return (
    <div className="w-full max-w-lg space-y-5">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Year Selector Pill Bar */}
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs tracking-[0.16em] text-white/60 uppercase">
            Select Year
          </span>
          <div
            role="group"
            aria-label="Wrapped year"
            className="inline-flex rounded-full border border-white/12 bg-white/[0.04] p-1 backdrop-blur-md"
          >
            {SUPPORTED_YEARS.map((option) => {
              const active = option === year;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setYear(option);
                    if (isSubmitting) setSubmittedPathname(null);
                  }}
                  className={`relative rounded-full px-4 py-1.5 font-mono text-xs font-semibold transition-colors ${
                    active ? "text-[#07070c]" : "text-white/65 hover:text-white"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId={prefersReducedMotion ? undefined : "year-pill-bg"}
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-full bg-[#b8ff3b]"
                    />
                  ) : null}
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        {/* Username Input + Submit */}
        <div className="space-y-2">
          <label htmlFor="github-username" className="sr-only">
            GitHub username
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 font-mono text-base font-semibold text-white/40"
              >
                @
              </span>
              <input
                id="github-username"
                name="username"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="torvalds"
                value={input}
                onChange={(event) => {
                  const value = event.target.value;
                  setInput(value.startsWith("@") ? value.slice(1) : value);
                  if (error) setError(null);
                  if (isSubmitting) setSubmittedPathname(null);
                }}
                aria-invalid={error !== null}
                aria-describedby={error ? "username-error" : undefined}
                className={`h-13 w-full rounded-2xl border bg-white/[0.05] pr-4 pl-9 font-mono text-base text-white placeholder:text-white/50 backdrop-blur-md transition focus:outline-none ${
                  error
                    ? "border-[#fb7185]/70 focus:border-[#fb7185] focus:ring-2 focus:ring-[#fb7185]/25"
                    : "border-white/15 focus:border-[#b8ff3b]/70 focus:ring-2 focus:ring-[#b8ff3b]/20"
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-13 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#b8ff3b] px-6 text-sm font-bold text-[#07070c] shadow-[0_0_32px_rgba(184,255,59,0.28)] transition hover:bg-[#c8ff64] active:scale-[0.98] disabled:opacity-70"
            >
              <span>{isSubmitting ? "Unwrapping..." : "Unwrap Year"}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {error ? (
            <p
              id="username-error"
              role="alert"
              className="pl-1 text-xs font-medium text-[#fda4af]"
            >
              {error}
            </p>
          ) : null}
        </div>
      </form>

      {/* Prominent Demo CTA */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          href="/demo"
          className="inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl border border-white/15 bg-white/[0.06] px-5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-[#b8ff3b]/45 hover:bg-white/[0.11] active:scale-[0.98]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#b8ff3b]/20 text-[#b8ff3b]">
            <Play className="h-3 w-3 translate-x-[0.5px] fill-current" aria-hidden="true" />
          </span>
          Watch Live Demo
        </Link>

        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-white/60">
          <Sparkles className="h-3.5 w-3.5 text-[#a855f7]" aria-hidden="true" />
          No sign-in or API keys needed
        </span>
      </div>
    </div>
  );
}
