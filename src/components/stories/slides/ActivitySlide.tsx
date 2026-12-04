"use client";

import {
  CalendarDays,
  CircleDot,
  Eye,
  Flame,
  GitCommitHorizontal,
  GitPullRequest,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { AnimatedCounter } from "@/components/stories/AnimatedCounter";
import type { WrappedData } from "@/types/wrapped";

interface ActivitySlideProps {
  data: WrappedData;
}

export function ActivitySlide({ data }: ActivitySlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const { stats, copy } = data;

  const breakdown = [
    {
      label: "Commits",
      value: stats.totalCommits,
      icon: GitCommitHorizontal,
    },
    {
      label: "Pull Requests",
      value: stats.totalPRs,
      icon: GitPullRequest,
    },
    {
      label: "Issues",
      value: stats.totalIssues,
      icon: CircleDot,
    },
    {
      label: "Reviews",
      value: stats.totalReviews,
      icon: Eye,
    },
  ] as const;

  const enter = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="flex h-full flex-col justify-between gap-2 overflow-y-auto px-5 pt-2.5 pb-4 sm:gap-3 sm:px-6 sm:pt-4 sm:pb-6">
      {/* Section Header */}
      <motion.div {...enter(0.05)} className="space-y-1">
        <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#ffb020] uppercase">
          01 / The Output
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          You showed up and shipped.
        </h2>
      </motion.div>

      {/* Hero Contribution Counter */}
      <motion.div {...enter(0.14)} className="my-1 text-center sm:my-2">
        <div className="font-mono text-[3.4rem] leading-none font-bold tracking-tight text-[#ffb020] drop-shadow-[0_0_32px_rgba(255,176,32,0.3)] sm:text-[4.6rem]">
          <AnimatedCounter value={stats.totalContributions} />
        </div>
        <p className="mt-1.5 font-mono text-xs tracking-[0.18em] text-white/60 uppercase">
          Total Contributions in {stats.year}
        </p>
      </motion.div>

      {/* 2x2 Breakdown Pills */}
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        {breakdown.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              {...enter(0.22 + idx * 0.06)}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.045] p-3 backdrop-blur-md sm:p-3.5"
            >
              <div className="flex items-center justify-between text-white/60">
                <span className="text-xs font-medium">{item.label}</span>
                <Icon className="h-4 w-4 text-[#ffb020]" aria-hidden="true" />
              </div>
              <p className="mt-1.5 font-mono text-2xl font-bold text-white tabular-nums sm:mt-2">
                <AnimatedCounter value={item.value} duration={0.95} />
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Streak & Busiest Month Highlight Strip */}
      <motion.div
        {...enter(0.46)}
        className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#ffb020]/25 bg-[#ffb020]/10 p-3 sm:p-3.5"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ffb020]/20 text-[#ffb020]">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
              Longest Streak
            </p>
            <p className="truncate font-mono text-base font-bold text-white tabular-nums">
              {stats.longestStreak} {stats.longestStreak === 1 ? "day" : "days"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ff5a1f]/20 text-[#ff8652]">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
              Peak Month
            </p>
            <p className="truncate font-mono text-base font-bold text-white tabular-nums">
              {stats.busiestMonth.contributions > 0 ? (
                <>
                  {stats.busiestMonth.label}{" "}
                  <span className="text-xs font-medium text-white/65">
                    ({stats.busiestMonth.contributions})
                  </span>
                </>
              ) : (
                "—"
              )}
            </p>
          </div>
        </div>
      </motion.div>

      {/* Roast Callout */}
      <motion.p
        {...enter(0.56)}
        className="rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs leading-relaxed text-white/85 sm:px-4 sm:py-3 sm:text-sm"
      >
        {copy.activityRoast}
      </motion.p>
    </div>
  );
}
