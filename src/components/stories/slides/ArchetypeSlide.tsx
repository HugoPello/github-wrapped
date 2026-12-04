"use client";

import { Cpu, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { WrappedData } from "@/types/wrapped";

interface ArchetypeSlideProps {
  data: WrappedData;
}

export function ArchetypeSlide({ data }: ArchetypeSlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const { copy, stats } = data;
  const isGemini = copy.generatedBy === "gemini";

  const enter = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-5 pb-6 text-center">
      {/* Header */}
      <motion.div {...enter(0.05)} className="space-y-1">
        <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#fb7185] uppercase">
          05 / Your {stats.year} Archetype
        </p>
        <p className="text-sm text-white/60">The algorithm has spoken.</p>
      </motion.div>

      {/* Dramatic Center Reveal */}
      <div className="my-auto flex flex-col items-center py-3">
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 0, scale: 0.45, rotate: -10 }
          }
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 240,
            damping: 18,
            delay: 0.14,
          }}
          className="relative mb-5 flex h-28 w-28 items-center justify-center rounded-[2rem] border border-[#fb7185]/35 bg-gradient-to-br from-[#fb7185]/25 via-[#f97316]/15 to-transparent shadow-[0_0_60px_rgba(251,113,133,0.3)]"
        >
          <span className="text-6xl leading-none select-none" role="img" aria-label={copy.archetypeTitle}>
            {copy.archetypeEmoji}
          </span>
        </motion.div>

        <motion.h2
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[14ch] bg-gradient-to-b from-white via-white to-[#fda4af] bg-clip-text text-4xl leading-[1.06] font-bold tracking-tight text-transparent"
        >
          {copy.archetypeTitle}
        </motion.h2>

        <motion.p
          {...enter(0.4)}
          className="mt-3 max-w-[30ch] text-base leading-snug font-medium text-[#fecdd3]/90"
        >
          {copy.archetypeSubtitle}
        </motion.p>

        {/* Final Verdict Quote */}
        <motion.blockquote
          {...enter(0.54)}
          className="mt-6 w-full rounded-2xl border border-[#fb7185]/25 bg-black/40 px-4 py-4 text-sm leading-relaxed text-white/85 backdrop-blur-md"
        >
          &ldquo;{copy.finalVerdict}&rdquo;
        </motion.blockquote>
      </div>

      {/* Provenance Badge */}
      <motion.div {...enter(0.66)} className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 font-mono text-[10px] tracking-wider text-white/60 uppercase">
          {isGemini ? (
            <>
              <Sparkles className="h-3 w-3 text-[#fb7185]" aria-hidden="true" />
              Crafted by Gemini AI
            </>
          ) : (
            <>
              <Cpu className="h-3 w-3 text-white/55" aria-hidden="true" />
              Classic Edition
            </>
          )}
        </span>
      </motion.div>
    </div>
  );
}
