"use client";

import { ChevronLeft, ChevronRight, Home, Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ActivitySlide } from "@/components/stories/slides/ActivitySlide";
import { ArchetypeSlide } from "@/components/stories/slides/ArchetypeSlide";
import { CodingClockSlide } from "@/components/stories/slides/CodingClockSlide";
import { FavoriteRepoSlide } from "@/components/stories/slides/FavoriteRepoSlide";
import { IntroSlide } from "@/components/stories/slides/IntroSlide";
import { LanguagesSlide } from "@/components/stories/slides/LanguagesSlide";
import { SummarySlide } from "@/components/stories/slides/SummarySlide";
import { SLIDE_THEMES, TOTAL_SLIDES } from "@/components/stories/themes";
import type { WrappedData } from "@/types/wrapped";

export interface StoryPlayerProps {
  data: WrappedData;
  onReplay?: () => void;
  shareActions?: ReactNode;
}

const HOLD_THRESHOLD_MS = 180;
const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, [role="button"], [data-story-interactive="true"]';

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return target.closest(INTERACTIVE_SELECTOR) !== null;
}

function isScrollbarClick(event: ReactPointerEvent<HTMLDivElement>): boolean {
  let node: Element | null = event.target instanceof Element ? event.target : null;
  while (node && node !== event.currentTarget) {
    if (node instanceof HTMLElement && node.scrollHeight > node.clientHeight) {
      const rect = node.getBoundingClientRect();
      if (event.clientX - rect.left >= node.clientWidth) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

export function StoryPlayer({
  data,
  onReplay,
  shareActions,
}: StoryPlayerProps) {
  const prefersReducedMotion = useReducedMotion();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isHolding, setIsHolding] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeBarRef = useRef<HTMLSpanElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const pointerDownActiveRef = useRef(false);
  const heldLongEnoughRef = useRef(false);
  const progressRef = useRef(0);

  const activeTheme = SLIDE_THEMES[currentIndex] ?? SLIDE_THEMES[0]!;
  const isFinalSlide = currentIndex === TOTAL_SLIDES - 1;
  const effectivelyPaused = isPaused || isHolding || isFinalSlide;

  const resetActiveBar = useCallback(() => {
    progressRef.current = 0;
    if (activeBarRef.current) {
      activeBarRef.current.style.transform = "scaleX(0)";
    }
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      setCurrentIndex((prev) => {
        const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, nextIndex));
        if (clamped !== prev) {
          setDirection(clamped > prev ? 1 : -1);
        }
        return clamped;
      });
      resetActiveBar();
    },
    [resetActiveBar],
  );

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev >= TOTAL_SLIDES - 1) return prev;
      setDirection(1);
      return prev + 1;
    });
    resetActiveBar();
  }, [resetActiveBar]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev <= 0) return prev;
      setDirection(-1);
      return prev - 1;
    });
    resetActiveBar();
  }, [resetActiveBar]);

  const handleReplay = useCallback(() => {
    setDirection(-1);
    setCurrentIndex(0);
    resetActiveBar();
    setIsPaused(false);
    onReplay?.();
  }, [onReplay, resetActiveBar]);

  // Smooth requestAnimationFrame progress bar with auto-advance (zero React re-renders per frame)
  useEffect(() => {
    if (activeBarRef.current && !isFinalSlide) {
      activeBarRef.current.style.transform = `scaleX(${progressRef.current})`;
    }

    if (effectivelyPaused || activeTheme.durationMs <= 0) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const delta = Math.max(0, Math.min(now - lastTime, 250));
      lastTime = now;

      const next = progressRef.current + delta / activeTheme.durationMs;
      if (next >= 1) {
        progressRef.current = 0;
        if (activeBarRef.current) {
          activeBarRef.current.style.transform = "scaleX(1)";
        }
        goNext();
        return;
      }

      progressRef.current = next;
      if (activeBarRef.current) {
        activeBarRef.current.style.transform = `scaleX(${next})`;
      }
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [effectivelyPaused, isFinalSlide, activeTheme.durationMs, currentIndex, goNext]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "Home") {
        event.preventDefault();
        goToSlide(0);
      } else if (event.key === "End") {
        event.preventDefault();
        goToSlide(TOTAL_SLIDES - 1);
      } else if (event.key === " " || event.code === "Space") {
        if (event.repeat) return;
        // Don't hijack Space when a focused button/link handles it natively
        if (
          target instanceof HTMLElement &&
          (target.tagName === "BUTTON" || target.tagName === "A")
        ) {
          return;
        }
        event.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrev, goToSlide]);

  // Cleanup hold timer on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const clearHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    pointerDownActiveRef.current = false;
    setIsHolding(false);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if (isInteractiveTarget(event.target) || isScrollbarClick(event)) return;

    pointerDownActiveRef.current = true;
    heldLongEnoughRef.current = false;

    holdTimerRef.current = window.setTimeout(() => {
      heldLongEnoughRef.current = true;
      setIsHolding(true);
    }, HOLD_THRESHOLD_MS);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointerDownActiveRef.current) return;
    const wasHeld = heldLongEnoughRef.current;
    clearHold();

    if (wasHeld || isInteractiveTarget(event.target) || isScrollbarClick(event)) {
      return;
    }

    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;

    const relativeX = (event.clientX - rect.left) / rect.width;
    if (relativeX < 0.3) {
      goPrev();
    } else {
      goNext();
    }
  };

  const renderSlide = () => {
    switch (activeTheme.id) {
      case "intro":
        return <IntroSlide data={data} />;
      case "activity":
        return <ActivitySlide data={data} />;
      case "languages":
        return <LanguagesSlide data={data} />;
      case "repo":
        return <FavoriteRepoSlide data={data} />;
      case "clock":
        return <CodingClockSlide data={data} />;
      case "archetype":
        return <ArchetypeSlide data={data} />;
      case "summary":
        return (
          <SummarySlide
            data={data}
            onReplay={handleReplay}
            shareActions={shareActions}
          />
        );
    }
  };

  const slideVariants = {
    enter: (dir: 1 | -1) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? 44 : -44, scale: 0.97 },
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (dir: 1 | -1) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? -44 : 44, scale: 0.97 },
  };

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#06060b] sm:px-6 sm:py-5">
      {/* Desktop Ambient Color Backdrop */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden transition-opacity duration-700 sm:block"
        animate={{ background: activeTheme.ambientBackdrop }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.7 }}
      />
      <div
        aria-hidden="true"
        className="bg-grid-pattern pointer-events-none fixed inset-0 hidden opacity-35 sm:block"
      />

      {/* Desktop Previous Slide Button */}
      <button
        type="button"
        onClick={goPrev}
        disabled={currentIndex === 0}
        aria-label="Previous slide"
        className="z-20 mr-5 hidden h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-white/80 backdrop-blur-md transition hover:border-white/25 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-25 md:inline-flex"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* Main 9:16 Story Stage */}
      <section
        ref={stageRef}
        aria-roledescription="carousel"
        aria-label={`GitHub Wrapped ${data.stats.year} story for ${data.user.username}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={clearHold}
        onPointerLeave={clearHold}
        style={{ background: activeTheme.stageBackground }}
        className="relative flex h-dvh w-full flex-col overflow-hidden select-none sm:aspect-[9/16] sm:h-[min(840px,calc(100dvh-2.5rem))] sm:w-auto sm:max-w-[460px] sm:rounded-[2rem] sm:border sm:border-white/15 sm:shadow-[0_28px_100px_rgba(0,0,0,0.75)]"
      >
        {/* Subtle Grain Texture Inside Stage */}
        <div
          aria-hidden="true"
          className="bg-grain pointer-events-none absolute inset-0 z-0 opacity-[0.06]"
        />

        {/* Top Chrome: Segmented Progress Bar + Header Controls */}
        <header
          data-story-interactive="true"
          className="relative z-20 flex flex-col gap-3 px-4 pt-3.5 pb-1"
        >
          {/* 7-Segment Progress Bar */}
          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="Story slides"
          >
            {SLIDE_THEMES.map((theme, index) => {
              const isActiveProgress = index === currentIndex && !isFinalSlide;
              const staticScale =
                index < currentIndex || (index === currentIndex && isFinalSlide) ? 1 : 0;

              return (
                <button
                  key={theme.id}
                  type="button"
                  role="tab"
                  aria-selected={index === currentIndex}
                  aria-label={`Go to slide ${index + 1}: ${theme.label}`}
                  onClick={() => goToSlide(index)}
                  className="group relative flex h-6 flex-1 cursor-pointer items-center rounded-sm focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
                >
                  <span className="block h-[3px] w-full overflow-hidden rounded-full bg-white/20">
                    <span
                      ref={isActiveProgress ? activeBarRef : undefined}
                      className={`block h-full w-full origin-left rounded-full ${
                        isActiveProgress ? "scale-x-0 will-change-transform" : ""
                      }`}
                      style={{
                        backgroundColor:
                          index === currentIndex ? activeTheme.accent : "#ffffff",
                        ...(isActiveProgress ? {} : { transform: `scaleX(${staticScale})` }),
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Top Bar Controls */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Link
                href="/"
                aria-label="Back to home"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-black/35 text-white/80 backdrop-blur-md transition hover:border-white/25 hover:bg-black/55 hover:text-white"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>

              {data.isDemo ? (
                <span className="rounded-full border border-[#b8ff3b]/35 bg-[#b8ff3b]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#b8ff3b] uppercase backdrop-blur-md">
                  Demo Mode
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-white/65 tabular-nums">
                {currentIndex + 1} / {TOTAL_SLIDES}
              </span>

              {!isFinalSlide ? (
                <button
                  type="button"
                  onClick={() => setIsPaused((prev) => !prev)}
                  aria-label={isPaused || isHolding ? "Resume story" : "Pause story"}
                  aria-pressed={isPaused || isHolding}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-black/35 text-white/80 backdrop-blur-md transition hover:border-white/25 hover:bg-black/55 hover:text-white"
                >
                  {isPaused || isHolding ? (
                    <Play className="h-3.5 w-3.5 translate-x-[0.5px]" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </header>

        {/* Animated Slide Viewport */}
        <div className="relative z-10 min-h-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={activeTheme.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                duration: prefersReducedMotion ? 0.15 : 0.34,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="h-full w-full"
            >
              {renderSlide()}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Desktop Next Slide Button */}
      <button
        type="button"
        onClick={goNext}
        disabled={isFinalSlide}
        aria-label="Next slide"
        className="z-20 ml-5 hidden h-12 w-12 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] text-white/80 backdrop-blur-md transition hover:border-white/25 hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-25 md:inline-flex"
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
