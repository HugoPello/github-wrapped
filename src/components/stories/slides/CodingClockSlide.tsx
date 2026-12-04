"use client";

import { Briefcase, Clock, Moon, Sunrise, Sunset } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { TimeOfDayProfile, WrappedData } from "@/types/wrapped";

interface CodingClockSlideProps {
  data: WrappedData;
}

const PROFILE_META: Record<
  TimeOfDayProfile,
  { label: string; icon: typeof Moon }
> = {
  "night-owl": { label: "Night Owl", icon: Moon },
  "early-bird": { label: "Early Bird", icon: Sunrise },
  "nine-to-five": { label: "9-to-5 Builder", icon: Briefcase },
  "evening-grinder": { label: "Evening Grinder", icon: Sunset },
  balanced: { label: "Balanced Coder", icon: Clock },
};

const LATE_NIGHT_HOURS = new Set([22, 23, 0, 1, 2, 3, 4]);

function formatHour(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  if (normalized === 0) return "12 AM";
  if (normalized === 12) return "12 PM";
  return normalized < 12 ? `${normalized} AM` : `${normalized - 12} PM`;
}

export function CodingClockSlide({ data }: CodingClockSlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const { stats, copy } = data;
  const profile = PROFILE_META[stats.timeOfDayProfile];
  const ProfileIcon = profile.icon;

  const maxCommits = stats.hourlyActivity.reduce(
    (max, entry) => (entry.commits > max ? entry.commits : max),
    0,
  );
  const peakEntry = stats.hourlyActivity.reduce(
    (best, entry) => (entry.commits > best.commits ? entry : best),
    stats.hourlyActivity[0] ?? { hour: 0, commits: 0 },
  );

  const enter = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-4 pb-6">
      {/* Header + Profile Badge */}
      <motion.div {...enter(0.05)} className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#818cf8] uppercase">
            04 / Coding Clock
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#818cf8]/35 bg-[#818cf8]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#c7d2fe]">
            <ProfileIcon className="h-3.5 w-3.5 text-[#818cf8]" aria-hidden="true" />
            {profile.label}
          </span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          {maxCommits > 0 ? (
            <>
              Peak output hits at{" "}
              <span className="text-[#a5b4fc]">{formatHour(peakEntry.hour)}</span>.
            </>
          ) : (
            "Your 24-hour commit rhythm."
          )}
        </h2>
      </motion.div>

      {/* 24-Hour Bar Chart */}
      <motion.div
        {...enter(0.16)}
        className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md"
      >
        <div className="mb-3 flex items-center justify-between font-mono text-[10px] tracking-wider text-white/50 uppercase">
          <span>24h Commit Pulse</span>
          <span>
            {stats.sampledCommitCount > 0
              ? `${stats.sampledCommitCount.toLocaleString("en-US")} sampled`
              : "No timestamp data"}
          </span>
        </div>

        <div
          className="flex h-36 items-end gap-[3px] pt-2"
          role="img"
          aria-label={
            maxCommits > 0
              ? `24-hour commit activity chart peaking at ${formatHour(peakEntry.hour)} with ${peakEntry.commits} commits`
              : "24-hour commit activity chart with no sampled commits"
          }
        >
          {stats.hourlyActivity.map((entry, idx) => {
            const ratio = maxCommits > 0 ? entry.commits / maxCommits : 0;
            const heightPercent = maxCommits > 0 ? Math.max(Math.round(ratio * 100), 6) : 8;
            const isPeak = maxCommits > 0 && entry.hour === peakEntry.hour;
            const isLateNight = LATE_NIGHT_HOURS.has(entry.hour);

            return (
              <div
                key={entry.hour}
                className="flex h-full flex-1 flex-col justify-end"
                title={`${formatHour(entry.hour)}: ${entry.commits} commits`}
              >
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? { height: `${heightPercent}%` }
                      : { height: "4%" }
                  }
                  animate={{ height: `${heightPercent}%` }}
                  transition={{
                    duration: 0.65,
                    delay: 0.2 + idx * 0.018,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="w-full rounded-t-sm"
                  style={{
                    background: isPeak
                      ? "linear-gradient(180deg, #e879f9 0%, #818cf8 100%)"
                      : isLateNight
                        ? "rgba(165, 180, 252, 0.72)"
                        : "rgba(129, 140, 248, 0.36)",
                    boxShadow: isPeak ? "0 0 14px rgba(232, 121, 249, 0.7)" : undefined,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Hour Axis Labels */}
        <div className="mt-2 flex justify-between font-mono text-[10px] text-white/45">
          <span>12a</span>
          <span>6a</span>
          <span>12p</span>
          <span>6p</span>
          <span>11p</span>
        </div>
      </motion.div>

      {/* Late Night & Weekend Callouts */}
      <div className="grid grid-cols-2 gap-2.5">
        <motion.div
          {...enter(0.36)}
          className="rounded-2xl border border-[#818cf8]/25 bg-[#818cf8]/10 p-3.5"
        >
          <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
            Late Night
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#c7d2fe] tabular-nums">
            {stats.lateNightPercentage.toFixed(0)}%
          </p>
          <p className="mt-0.5 text-[11px] text-white/55">10 PM – 5 AM</p>
        </motion.div>

        <motion.div
          {...enter(0.42)}
          className="rounded-2xl border border-[#e879f9]/25 bg-[#e879f9]/10 p-3.5"
        >
          <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
            Weekend Push
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#f5d0fe] tabular-nums">
            {stats.weekendPercentage.toFixed(0)}%
          </p>
          <p className="mt-0.5 text-[11px] text-white/55">Sat &amp; Sun</p>
        </motion.div>
      </div>

      {/* Roast Callout */}
      <motion.p
        {...enter(0.52)}
        className="rounded-2xl border border-[#818cf8]/20 bg-black/35 px-4 py-3.5 text-sm leading-relaxed text-white/85"
      >
        {copy.clockRoast}
      </motion.p>
    </div>
  );
}
