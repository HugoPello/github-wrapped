"use client";

import { ExternalLink, FolderGit2, GitCommitHorizontal, GitFork, Star } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { AnimatedCounter } from "@/components/stories/AnimatedCounter";
import type { WrappedData } from "@/types/wrapped";

interface FavoriteRepoSlideProps {
  data: WrappedData;
}

export function FavoriteRepoSlide({ data }: FavoriteRepoSlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const { stats, copy } = data;
  const favorite = stats.favoriteRepo;
  const runnersUp = stats.topRepos.slice(1, 4);

  const enter = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-4 pb-6">
      {/* Header */}
      <motion.div {...enter(0.05)} className="space-y-1">
        <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#22d3ee] uppercase">
          03 / Main Character Repo
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Where you lived all year.
        </h2>
      </motion.div>

      {/* Spotlight Card */}
      <div className="my-auto space-y-3.5 py-2">
        {favorite ? (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden rounded-3xl border border-[#22d3ee]/30 bg-gradient-to-br from-[#22d3ee]/14 via-white/[0.05] to-transparent p-5 shadow-[0_0_45px_rgba(34,211,238,0.14)] backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs text-[#22d3ee]/85">
                  {favorite.fullName}
                </p>
                <h3 className="mt-1 truncate text-2xl font-bold tracking-tight text-white">
                  {favorite.name}
                </h3>
              </div>
              <a
                href={favorite.url}
                target="_blank"
                rel="noopener noreferrer"
                data-story-interactive="true"
                aria-label={`Open ${favorite.fullName} on GitHub`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/75 transition hover:border-[#22d3ee]/50 hover:bg-[#22d3ee]/15 hover:text-[#22d3ee]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {favorite.description ? (
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-white/75">
                {favorite.description}
              </p>
            ) : null}

            {/* Primary Commit Metric */}
            <div className="mt-5 flex items-baseline gap-2 border-t border-white/10 pt-4">
              <GitCommitHorizontal className="h-5 w-5 self-center text-[#22d3ee]" aria-hidden="true" />
              <span className="font-mono text-3xl font-bold text-[#22d3ee]">
                <AnimatedCounter value={favorite.commitsInYear} duration={0.95} />
              </span>
              <span className="font-mono text-xs tracking-wider text-white/60 uppercase">
                commits in {stats.year}
              </span>
            </div>

            {/* Meta badges */}
            <div className="mt-3.5 flex flex-wrap items-center gap-3 font-mono text-xs text-white/70">
              {favorite.primaryLanguage ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: favorite.primaryLanguageColor ?? "#8b949e" }}
                    aria-hidden="true"
                  />
                  {favorite.primaryLanguage}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                {favorite.stars.toLocaleString("en-US")}
              </span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="h-3.5 w-3.5 text-white/55" aria-hidden="true" />
                {favorite.forks.toLocaleString("en-US")}
              </span>
            </div>
          </motion.div>
        ) : (
          <motion.div
            {...enter(0.16)}
            className="flex flex-col items-center gap-3 rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#22d3ee]/15 text-[#22d3ee]">
              <FolderGit2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm leading-relaxed text-white/75">
              No single public repository stole the spotlight in {stats.year}. A true
              nomad of the commit graph.
            </p>
          </motion.div>
        )}

        {/* Runner-up chips */}
        {runnersUp.length > 0 ? (
          <motion.div {...enter(0.32)} className="space-y-2">
            <p className="font-mono text-[10px] tracking-[0.18em] text-white/50 uppercase">
              Also in heavy rotation
            </p>
            <div className="flex flex-wrap gap-2">
              {runnersUp.map((repo) => (
                <a
                  key={repo.fullName}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-story-interactive="true"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-white/85 transition hover:border-[#22d3ee]/40 hover:bg-[#22d3ee]/10"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: repo.primaryLanguageColor ?? "#8b949e" }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[140px] truncate font-medium">{repo.name}</span>
                  <span className="font-mono text-[11px] text-[#22d3ee] tabular-nums">
                    {repo.commitsInYear}
                  </span>
                </a>
              ))}
            </div>
          </motion.div>
        ) : null}
      </div>

      {/* Roast Callout */}
      <motion.p
        {...enter(0.46)}
        className="rounded-2xl border border-[#22d3ee]/20 bg-black/35 px-4 py-3.5 text-sm leading-relaxed text-white/85"
      >
        {copy.repoRoast}
      </motion.p>
    </div>
  );
}
