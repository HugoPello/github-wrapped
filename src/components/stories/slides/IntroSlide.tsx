"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import type { WrappedData } from "@/types/wrapped";

interface IntroSlideProps {
  data: WrappedData;
}

export function IntroSlide({ data }: IntroSlideProps) {
  const prefersReducedMotion = useReducedMotion();
  const { user, stats, copy } = data;

  const fadeUp = (delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
        };

  return (
    <div className="flex h-full flex-col justify-between px-6 pt-5 pb-7">
      {/* Top badge */}
      <motion.div {...fadeUp(0.05)} className="flex items-center justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b8ff3b]/30 bg-[#b8ff3b]/10 px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#b8ff3b] uppercase">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          GitHub Wrapped
        </span>
      </motion.div>

      {/* Center hero */}
      <div className="my-auto flex flex-col items-center text-center">
        {/* Giant year typography */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative mb-5 select-none"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(184, 255, 59, 0.38) 0%, transparent 70%)",
            }}
          />
          <h1 className="font-mono text-[5.25rem] leading-none font-bold tracking-tighter text-[#b8ff3b] sm:text-[5.75rem]">
            {stats.year}
          </h1>
        </motion.div>

        {/* Avatar with glowing ring */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative mb-4"
        >
          <div className="rounded-full bg-gradient-to-tr from-[#b8ff3b] via-emerald-400 to-teal-300 p-[3px] shadow-[0_0_40px_rgba(184,255,59,0.28)]">
            <div className="overflow-hidden rounded-full bg-[#07070c] p-0.5">
              <Image
                src={user.avatarUrl}
                alt={`${user.username}'s GitHub avatar`}
                width={96}
                height={96}
                priority
                className="h-24 w-24 rounded-full object-cover"
              />
            </div>
          </div>
        </motion.div>

        {/* Handle & Display Name */}
        <motion.div {...fadeUp(0.32)} className="w-full max-w-full space-y-1">
          <p className="truncate font-mono text-lg font-semibold tracking-tight text-white">
            @{user.username}
          </p>
          {user.name ? (
            <p className="text-sm font-medium text-white/60">{user.name}</p>
          ) : null}
        </motion.div>

        {/* Intro roast / tagline */}
        <motion.p
          {...fadeUp(0.45)}
          className="mt-6 max-w-[30ch] rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-base leading-relaxed font-medium text-white/90 backdrop-blur-md"
        >
          {copy.introLine}
        </motion.p>
      </div>

      {/* Bottom cue */}
      <motion.div
        {...fadeUp(0.6)}
        className="flex items-center justify-center gap-2 font-mono text-xs tracking-wide text-white/55"
      >
        <span>Tap or press</span>
        <motion.span
          animate={prefersReducedMotion ? undefined : { x: [0, 4, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex items-center rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[#b8ff3b]"
        >
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </motion.span>
      </motion.div>
    </div>
  );
}
