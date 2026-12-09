import { Clock, Code2, Flame, Layers, Share2, Sparkles } from "lucide-react";
import Link from "next/link";
import { PreviewShowcase } from "@/components/landing/PreviewShowcase";
import { UsernameForm } from "@/components/landing/UsernameForm";
import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";

const HIGHLIGHTS = [
  {
    icon: Layers,
    label: "7 Animated Chapters",
    accent: "text-[#b8ff3b]",
  },
  {
    icon: Flame,
    label: "Streaks & Peaks",
    accent: "text-[#ffb020]",
  },
  {
    icon: Code2,
    label: "Language Breakdown",
    accent: "text-[#c084fc]",
  },
  {
    icon: Clock,
    label: "24h Coding Clock",
    accent: "text-[#818cf8]",
  },
  {
    icon: Sparkles,
    label: "AI Archetype Roast",
    accent: "text-[#fb7185]",
  },
  {
    icon: Share2,
    label: "Shareable Card",
    accent: "text-[#22d3ee]",
  },
] as const;

export default function HomePage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#07070c]">
      {/* Ambient Background Layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 12% 14%, rgba(184, 255, 59, 0.12), transparent 42%), radial-gradient(circle at 86% 24%, rgba(168, 85, 247, 0.14), transparent 44%), radial-gradient(circle at 52% 92%, rgba(34, 211, 238, 0.1), transparent 46%)",
        }}
      />
      <div
        aria-hidden="true"
        className="bg-grid-pattern pointer-events-none fixed inset-0 -z-10 opacity-45"
      />
      <div
        aria-hidden="true"
        className="bg-grain pointer-events-none fixed inset-0 -z-10 opacity-[0.045]"
      />

      {/* Minimal Header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 font-mono text-sm font-bold tracking-tight text-white"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#b8ff3b] font-mono text-xs font-black text-[#07070c]">
            GW
          </span>
          <span>github-wrapped</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-semibold text-white/70 sm:inline-flex">
            {DEFAULT_WRAPPED_YEAR} Edition
          </span>
          <Link
            href="/demo"
            className="rounded-full border border-[#b8ff3b]/35 bg-[#b8ff3b]/10 px-3.5 py-1.5 font-mono text-xs font-semibold text-[#b8ff3b] transition hover:bg-[#b8ff3b]/20"
          >
            Live Demo
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-8 sm:py-12">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* Left Column: Copy & Form */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#b8ff3b]/30 bg-[#b8ff3b]/10 px-3.5 py-1 font-mono text-xs font-semibold tracking-wider text-[#b8ff3b] uppercase">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Year in Code — Story Edition
              </div>

              <h1 className="max-w-[14ch] text-5xl leading-[0.98] font-bold tracking-tight text-white sm:text-6xl lg:text-[4.25rem]">
                Your Year in Code,{" "}
                <span className="bg-gradient-to-r from-[#b8ff3b] via-[#22d3ee] to-[#c084fc] bg-clip-text text-transparent">
                  Unwrapped.
                </span>
              </h1>

              <p className="max-w-lg text-base leading-relaxed text-white/70 sm:text-lg">
                Drop any public GitHub handle to generate a 7-slide animated story
                of your commits, language obsession, late-night coding clock, and an
                uncomfortably accurate developer archetype.
              </p>
            </div>

            <UsernameForm />
          </div>

          {/* Right Column: Animated Preview Card */}
          <div className="flex justify-center lg:justify-end">
            <PreviewShowcase />
          </div>
        </div>

        {/* Feature Pill Strip */}
        <section
          aria-label="What is inside your Wrapped"
          className="mt-14 border-t border-white/10 pt-8"
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3 backdrop-blur-sm"
                >
                  <Icon className={`h-4 w-4 shrink-0 ${item.accent}`} aria-hidden="true" />
                  <span className="text-xs font-medium text-white/80">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 font-mono text-xs text-white/60">
        <p>
          Independent project, not affiliated with GitHub, Inc. Public GitHub
          stats may be processed via Google Gemini API for humorous copy.
        </p>
        <p>Zero OAuth, zero tracking · Tap, hold, or use arrow keys.</p>
      </footer>
    </div>
  );
}
