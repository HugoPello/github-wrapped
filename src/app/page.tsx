import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
        GitHub Wrapped {DEFAULT_WRAPPED_YEAR}
      </h1>
      <p className="max-w-md text-base text-white/70">
        Your year on GitHub, wrapped up as an animated story. Coming soon.
      </p>
    </main>
  );
}
