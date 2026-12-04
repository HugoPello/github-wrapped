"use client";

import { Check, Copy, Flame, FolderGit2, RotateCcw, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { WrappedData } from "@/types/wrapped";

interface SummarySlideProps {
  data: WrappedData;
  onReplay: () => void;
  shareActions?: ReactNode;
}

export function SummarySlide({
  data,
  onReplay,
  shareActions,
}: SummarySlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const { user, stats, copy } = data;
  const topLang = stats.topLanguages[0] ?? null;
  const topThreeLangs = stats.topLanguages.slice(0, 3);

  async function handleCopyLink() {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2200);
    } catch {
      setCopied(false);
    }
  }

  const enter = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="flex h-full flex-col justify-between gap-2.5 overflow-y-auto px-4 pt-2 pb-4 sm:gap-3.5 sm:px-5 sm:pt-3 sm:pb-5">
      {/* Screenshot-Worthy Bento Summary Card */}
      <motion.div
        id="wrapped-summary-card"
        {...enter(0.06)}
        className="relative flex shrink-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-white/[0.08] via-[#0d0d16]/90 to-[#090910] p-3.5 shadow-[0_18px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:flex-1 sm:p-4"
      >
        {/* Decorative top accent hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#b8ff3b] via-[#22d3ee] to-[#a855f7]"
        />

        {/* Identity Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0 overflow-hidden rounded-full border border-[#b8ff3b]/50 p-0.5">
              <Image
                src={user.avatarUrl}
                alt={`${user.username}'s GitHub avatar`}
                width={44}
                height={44}
                className="h-11 w-11 rounded-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-mono text-sm font-bold text-white">
                @{user.username}
              </p>
              <p className="truncate text-xs text-white/60">
                {user.name ?? "GitHub Developer"}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[#b8ff3b]/35 bg-[#b8ff3b]/12 px-2.5 py-1 font-mono text-xs font-bold text-[#b8ff3b]">
            {stats.year}
          </span>
        </div>

        {/* Archetype Banner */}
        <div className="mt-2.5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] px-3 py-2.5 sm:mt-3.5 sm:px-3.5 sm:py-3">
          <span className="text-3xl leading-none select-none" aria-hidden="true">
            {copy.archetypeEmoji}
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.16em] text-[#b8ff3b] uppercase">
              Developer Archetype
            </p>
            <p className="truncate text-lg font-bold tracking-tight text-white">
              {copy.archetypeTitle}
            </p>
          </div>
        </div>

        {/* 2x2 Compact Bento Metrics */}
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-3">
          <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-2.5 sm:p-3">
            <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
              Contributions
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-[#b8ff3b] tabular-nums">
              {stats.totalContributions.toLocaleString("en-US")}
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-2.5 sm:p-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
                Top Streak
              </p>
              <Flame className="h-3.5 w-3.5 text-[#ffb020]" aria-hidden="true" />
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
              {stats.longestStreak}d
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-2.5 sm:p-3">
            <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
              Top Language
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              {topLang ? (
                <>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: topLang.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-bold text-white">
                    {topLang.name}
                  </span>
                </>
              ) : (
                <span className="text-sm font-semibold text-white/60">Polyglot</span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/8 bg-white/[0.035] p-2.5 sm:p-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
                Top Repo
              </p>
              <FolderGit2 className="h-3.5 w-3.5 text-[#22d3ee]" aria-hidden="true" />
            </div>
            <p className="mt-1 truncate text-sm font-bold text-white">
              {stats.favoriteRepo ? stats.favoriteRepo.name : `${stats.activeDays} active days`}
            </p>
          </div>
        </div>

        {/* Mini Language Color Strip */}
        {topThreeLangs.length > 0 ? (
          <div className="mt-2.5 space-y-1.5 sm:mt-3">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
              {topThreeLangs.map((lang) => (
                <div
                  key={lang.name}
                  style={{
                    width: `${Math.max(lang.percentage, 6)}%`,
                    backgroundColor: lang.color,
                  }}
                  title={`${lang.name}: ${lang.percentage.toFixed(1)}%`}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-white/60">
              {topThreeLangs.map((lang) => (
                <span key={lang.name} className="inline-flex items-center gap-1">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: lang.color }}
                    aria-hidden="true"
                  />
                  {lang.name} {lang.percentage.toFixed(0)}%
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {/* Share Quote Footer */}
        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-white/8 bg-black/40 px-3 py-2 sm:mt-3.5 sm:py-2.5">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b8ff3b]" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-white/80">{copy.shareQuote}</p>
        </div>
      </motion.div>

      {/* Interactive Share & Replay Controls */}
      <motion.div
        {...enter(0.24)}
        data-story-interactive="true"
        className="flex shrink-0 flex-col gap-2"
      >
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            data-story-interactive="true"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#b8ff3b] px-4 text-sm font-bold text-[#07070c] transition hover:bg-[#c8ff64] active:scale-[0.98]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy Link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReplay}
            data-story-interactive="true"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white transition hover:bg-white/[0.12] active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Replay
          </button>
        </div>

        {/* Optional slot for Phase 3 PNG exporter / extra share actions */}
        {shareActions ? (
          <div data-story-interactive="true">{shareActions}</div>
        ) : null}
      </motion.div>
    </div>
  );
}
