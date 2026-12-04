export type SlideId =
  | "intro"
  | "activity"
  | "languages"
  | "repo"
  | "clock"
  | "archetype"
  | "summary";

export interface SlideTheme {
  id: SlideId;
  label: string;
  durationMs: number;
  /** Primary vibrant accent hex */
  accent: string;
  /** Secondary ambient accent hex */
  secondary: string;
  /** Deep canvas tint */
  surface: string;
  /** CSS radial gradient backdrop inside the 9:16 stage */
  stageBackground: string;
  /** CSS radial gradient behind the desktop 9:16 stage */
  ambientBackdrop: string;
}

export const SLIDE_THEMES: readonly SlideTheme[] = [
  {
    id: "intro",
    label: "Intro",
    durationMs: 7000,
    accent: "#b8ff3b",
    secondary: "#10b981",
    surface: "#08120c",
    stageBackground:
      "radial-gradient(circle at 18% 15%, rgba(184, 255, 59, 0.24), transparent 52%), radial-gradient(circle at 85% 88%, rgba(16, 185, 129, 0.22), transparent 50%), linear-gradient(165deg, #09130d 0%, #07090e 58%, #0a140d 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(184, 255, 59, 0.16), rgba(16, 185, 129, 0.08) 42%, transparent 72%)",
  },
  {
    id: "activity",
    label: "Activity",
    durationMs: 7500,
    accent: "#ffb020",
    secondary: "#ff5a1f",
    surface: "#140c06",
    stageBackground:
      "radial-gradient(circle at 82% 16%, rgba(255, 176, 32, 0.26), transparent 50%), radial-gradient(circle at 14% 84%, rgba(255, 90, 31, 0.22), transparent 52%), linear-gradient(165deg, #160e07 0%, #0a080c 58%, #150b07 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(255, 176, 32, 0.16), rgba(255, 90, 31, 0.08) 42%, transparent 72%)",
  },
  {
    id: "languages",
    label: "Languages",
    durationMs: 7500,
    accent: "#c084fc",
    secondary: "#6366f1",
    surface: "#0f0918",
    stageBackground:
      "radial-gradient(circle at 20% 20%, rgba(168, 85, 247, 0.28), transparent 52%), radial-gradient(circle at 84% 80%, rgba(99, 102, 241, 0.24), transparent 52%), linear-gradient(165deg, #120b1e 0%, #090811 58%, #0e0b1c 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(168, 85, 247, 0.18), rgba(99, 102, 241, 0.08) 42%, transparent 72%)",
  },
  {
    id: "repo",
    label: "Top Repo",
    durationMs: 7500,
    accent: "#22d3ee",
    secondary: "#0ea5e9",
    surface: "#061117",
    stageBackground:
      "radial-gradient(circle at 80% 18%, rgba(34, 211, 238, 0.25), transparent 50%), radial-gradient(circle at 18% 82%, rgba(14, 165, 233, 0.22), transparent 52%), linear-gradient(165deg, #07131a 0%, #070910 58%, #08121a 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(34, 211, 238, 0.16), rgba(14, 165, 233, 0.08) 42%, transparent 72%)",
  },
  {
    id: "clock",
    label: "Coding Clock",
    durationMs: 8000,
    accent: "#818cf8",
    secondary: "#e879f9",
    surface: "#090a1a",
    stageBackground:
      "radial-gradient(circle at 24% 16%, rgba(129, 140, 248, 0.28), transparent 52%), radial-gradient(circle at 80% 84%, rgba(232, 121, 249, 0.2), transparent 52%), linear-gradient(165deg, #0b0c20 0%, #070812 58%, #100a1d 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(129, 140, 248, 0.18), rgba(232, 121, 249, 0.08) 42%, transparent 72%)",
  },
  {
    id: "archetype",
    label: "Archetype",
    durationMs: 8000,
    accent: "#fb7185",
    secondary: "#f97316",
    surface: "#18080f",
    stageBackground:
      "radial-gradient(circle at 50% 24%, rgba(251, 113, 133, 0.3), transparent 52%), radial-gradient(circle at 20% 85%, rgba(249, 115, 22, 0.2), transparent 50%), linear-gradient(165deg, #1b0a12 0%, #0a070d 58%, #170a10 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(251, 113, 133, 0.2), rgba(249, 115, 22, 0.08) 42%, transparent 72%)",
  },
  {
    id: "summary",
    label: "Summary",
    durationMs: 0, // Paused on final summary slide
    accent: "#b8ff3b",
    secondary: "#a855f7",
    surface: "#090910",
    stageBackground:
      "radial-gradient(circle at 14% 12%, rgba(184, 255, 59, 0.2), transparent 46%), radial-gradient(circle at 88% 82%, rgba(168, 85, 247, 0.24), transparent 52%), linear-gradient(165deg, #0c0d14 0%, #07070c 58%, #0e0a16 100%)",
    ambientBackdrop:
      "radial-gradient(circle at 50% 45%, rgba(184, 255, 59, 0.14), rgba(168, 85, 247, 0.1) 42%, transparent 72%)",
  },
] as const;

export const TOTAL_SLIDES = SLIDE_THEMES.length;
