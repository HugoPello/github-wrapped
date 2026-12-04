export default function WrappedLoading() {
  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[#06060b] sm:px-6 sm:py-5">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden sm:block"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(184, 255, 59, 0.12), rgba(168, 85, 247, 0.08) 42%, transparent 72%)",
        }}
      />
      <div aria-hidden="true" className="bg-grid-pattern pointer-events-none fixed inset-0 hidden opacity-35 sm:block" />

      <section
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="relative flex h-dvh w-full flex-col overflow-hidden sm:aspect-[9/16] sm:h-[min(840px,calc(100dvh-2.5rem))] sm:w-auto sm:max-w-[460px] sm:rounded-[2rem] sm:border sm:border-white/15 sm:shadow-[0_28px_100px_rgba(0,0,0,0.75)]"
        style={{
          background:
            "radial-gradient(circle at 18% 15%, rgba(184, 255, 59, 0.18), transparent 52%), radial-gradient(circle at 85% 88%, rgba(168, 85, 247, 0.2), transparent 50%), linear-gradient(165deg, #0b0d12 0%, #07070c 58%, #0e0a16 100%)",
        }}
      >
        <div aria-hidden="true" className="bg-grain pointer-events-none absolute inset-0 opacity-[0.06]" />

        {/* Progress bar skeleton */}
        <div aria-hidden="true" className="relative z-10 flex gap-1 px-4 pt-3.5">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="block h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
              {i === 0 ? <span className="block h-full w-1/3 animate-pulse rounded-full bg-[#b8ff3b] motion-reduce:animate-none" /> : null}
            </span>
          ))}
        </div>
        <div aria-hidden="true" className="relative z-10 flex items-center gap-2.5 px-4 pt-4">
          <span className="h-8 w-8 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
          <span className="h-3 w-28 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-7 px-8 text-center">
          <div aria-hidden="true" className="relative h-24 w-24">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#b8ff3b]/20 motion-reduce:animate-none" />
            <span className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-t-[#b8ff3b] border-r-[#22d3ee] motion-reduce:animate-none" />
            <span className="absolute inset-6 flex items-center justify-center rounded-full bg-[#b8ff3b] font-mono text-xs font-black text-[#07070c]">
              GW
            </span>
          </div>
          <div className="space-y-2">
            <p className="font-mono text-[11px] font-semibold tracking-[0.25em] text-[#b8ff3b] uppercase">
              GitHub Wrapped
            </p>
            <p className="text-2xl font-bold tracking-tight text-white">Unwrapping your year in code...</p>
            <p className="text-sm text-white/55">Counting commits, streaks, and questionable 3 a.m. pushes.</p>
          </div>
          <div aria-hidden="true" className="grid w-full max-w-[280px] grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="h-16 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04] motion-reduce:animate-none" />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
