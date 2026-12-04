"use client";

import { Clock, Flame, Play, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";

const SAMPLE_BARS = [42, 34, 22, 12, 8, 6, 9, 18, 28, 36, 46, 54, 48, 64, 78, 92, 100, 84];

export function PreviewShowcase() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[360px]">
      {/* Ambient Halo Behind Card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 -z-10 rounded-full opacity-75 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 30% 25%, rgba(184, 255, 59, 0.25), transparent 55%), radial-gradient(circle at 75% 75%, rgba(168, 85, 247, 0.28), transparent 55%)",
        }}
      />

      {/* Interactive Mini Story Card */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-b from-[#131420]/95 via-[#0b0b14]/95 to-[#090910] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-xl"
      >
        {/* Mock 7-segment Story Progress Bar */}
        <div className="mb-4 flex items-center gap-1" aria-hidden="true">
          {[100, 100, 100, 68, 0, 0, 0].map((fill, index) => (
            <div
              key={index}
              className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${fill}%`,
                  backgroundColor: index === 3 ? "#b8ff3b" : "#ffffff",
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-semibold text-white/75">
            @octodev
          </span>
          <span className="rounded-full border border-[#b8ff3b]/30 bg-[#b8ff3b]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#b8ff3b]">
            {DEFAULT_WRAPPED_YEAR}
          </span>
        </div>

        {/* Archetype Preview */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fb7185]/30 to-[#a855f7]/25 text-2xl">
              <span role="img" aria-label="Owl">
                🦉
              </span>
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#fb7185] uppercase">
                Archetype
              </p>
              <p className="text-lg font-bold tracking-tight text-white">
                The Midnight Merger
              </p>
            </div>
          </div>
        </div>

        {/* Mini Metrics Row */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
            <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
              Contributions
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#ffb020] tabular-nums">
              1,818
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] tracking-wider text-white/50 uppercase">
                Streak
              </p>
              <Flame className="h-3.5 w-3.5 text-[#ffb020]" aria-hidden="true" />
            </div>
            <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
              23d
            </p>
          </div>
        </div>

        {/* Mini Coding Clock Preview */}
        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3.5">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-white/55">
            <span className="inline-flex items-center gap-1 uppercase">
              <Clock className="h-3 w-3 text-[#818cf8]" aria-hidden="true" />
              Peak 11 PM
            </span>
            <span className="text-[#c084fc]">TypeScript 56%</span>
          </div>
          <div className="flex h-12 items-end gap-1" aria-hidden="true">
            {SAMPLE_BARS.map((height, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t-sm"
                style={{
                  height: `${height}%`,
                  background:
                    height === 100
                      ? "linear-gradient(180deg, #b8ff3b 0%, #22d3ee 100%)"
                      : "rgba(129, 140, 248, 0.42)",
                }}
              />
            ))}
          </div>
        </div>

        {/* Preview Link Footer */}
        <Link
          href="/demo"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#b8ff3b]/30 bg-[#b8ff3b]/12 py-2.5 font-mono text-xs font-semibold text-[#b8ff3b] transition hover:bg-[#b8ff3b]/20"
        >
          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
          Preview all 7 interactive slides
        </Link>
      </motion.div>

      {/* Subtle Floating Badge */}
      <motion.div
        animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-3 -right-3 hidden items-center gap-1.5 rounded-full border border-[#a855f7]/40 bg-[#140e24]/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-[#e9d5ff] shadow-lg backdrop-blur-md sm:inline-flex"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#c084fc]" aria-hidden="true" />
        AI Roast Included
      </motion.div>
    </div>
  );
}
