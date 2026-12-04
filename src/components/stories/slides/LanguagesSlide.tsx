"use client";

import { Code2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { WrappedData } from "@/types/wrapped";

interface LanguagesSlideProps {
  data: WrappedData;
}

export function LanguagesSlide({ data }: LanguagesSlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const { stats, copy } = data;
  const languages = stats.topLanguages.slice(0, 5);
  const topLanguage = languages[0];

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
      {/* Header */}
      <motion.div {...enter(0.05)} className="space-y-1.5">
        <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#c084fc] uppercase">
          02 / Your Stack
        </p>
        <h2 className="text-3xl leading-tight font-bold tracking-tight text-white">
          {topLanguage ? (
            <>
              Fluent in{" "}
              <span style={{ color: topLanguage.color }}>{topLanguage.name}</span>.
            </>
          ) : (
            "A stack of mystery."
          )}
        </h2>
      </motion.div>

      {/* Ranked Language Bars */}
      <div className="my-auto flex flex-col gap-3.5 py-3">
        {languages.length === 0 ? (
          <motion.div
            {...enter(0.18)}
            className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#c084fc]/15 text-[#c084fc]">
              <Code2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-sm leading-relaxed text-white/75">
              No public language breakdown was detected for {stats.year}. Either you live
              in Markdown or your code is top secret.
            </p>
          </motion.div>
        ) : (
          languages.map((lang, index) => {
            const barWidth = Math.max(lang.percentage, 4);
            return (
              <motion.div
                key={lang.name}
                {...enter(0.14 + index * 0.08)}
                className="space-y-1.5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-white/40 tabular-nums">
                      0{index + 1}
                    </span>
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: lang.color,
                        boxShadow: `0 0 10px ${lang.color}88`,
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-base font-semibold text-white">
                      {lang.name}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold text-white/90 tabular-nums">
                    {lang.percentage.toFixed(1)}%
                  </span>
                </div>

                <div className="h-3 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    initial={prefersReducedMotion ? { width: `${barWidth}%` } : { width: 0 }}
                    animate={{ width: `${barWidth}%` }}
                    transition={{
                      duration: 0.85,
                      delay: 0.25 + index * 0.09,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: lang.color,
                      boxShadow: `0 0 18px ${lang.color}66`,
                    }}
                  />
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Roast Callout */}
      <motion.p
        {...enter(0.58)}
        className="rounded-2xl border border-[#c084fc]/20 bg-black/35 px-4 py-3.5 text-sm leading-relaxed text-white/85"
      >
        {copy.languageRoast}
      </motion.p>
    </div>
  );
}
