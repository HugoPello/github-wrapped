# AGENTS.md — GitHub Wrapped

This document defines the rules, architecture, agent roles, and workflow for building **github-wrapped** (a "Spotify Wrapped" for your year on GitHub). Every agent working in this repository MUST read this file and `PROJECT-STATUS.md` before making any changes.

---

## 1. Product Overview & Scope

- **Goal:** Enter any public GitHub username and generate an animated, Spotify Wrapped–style story presentation of their year (default: current year `2026`), complete with humorous LLM-generated personality copy and shareable visuals.
- **UI & Copy Language:** **English** (all UI labels, slides, LLM prompts, fallback copy, and error messages must be in English).
- **MVP Scope:**
  - Public GitHub profiles only (no GitHub OAuth or database in v1).
  - Server-side GitHub GraphQL API consumption using `GITHUB_TOKEN`.
  - Commit hour-of-day distribution computed from commit history across the user's top ~10–15 active repositories of the year.
  - Humorous personality archetype & roast generated via **Gemini API** (`@ai-sdk/google` + Vercel AI SDK `ai`) with strict **Zod** validation and a **deterministic fallback** when the key is missing or rate-limited.
  - Caching per `(username, year)` to protect API quotas and handle viral spikes.
  - **Demo mode** (`?demo=true` / sample user button on landing) powered by realistic mocks so the app works without API keys.
  - **Shareability:** Dynamic Open Graph image (`/api/og/[username]`) via `next/og`, shareable `/[username]` URLs, and downloadable PNG summary card.
- **Explicitly Out of Scope (v2):** GitHub OAuth for private repos, persistent SQL/NoSQL database, licensed background music.

---

## 2. Tech Stack

- **Framework:** Next.js (App Router) + TypeScript (strict mode)
- **Styling & Motion:** Tailwind CSS v4 + Framer Motion (`motion`)
- **Validation:** Zod
- **LLM:** Vercel AI SDK (`ai` + `@ai-sdk/google`, Gemini Flash)
- **Testing:** Vitest (+ React Testing Library where useful)
- **Package Manager:** `npm` (Node v24+)
- **Deployment Target:** Vercel

---

## 3. Architecture & Directory Structure

```text
src/
├── app/
│   ├── layout.tsx                   # Root layout, fonts, global metadata
│   ├── globals.css                  # Tailwind v4 theme & animations
│   ├── page.tsx                     # Landing page (username input, year selector, demo CTA)
│   ├── [username]/
│   │   └── page.tsx                 # Wrapped Story viewer + dynamic OG metadata
│   └── api/
│       ├── wrapped/[username]/
│       │   └── route.ts             # Orchestrates GitHub GraphQL + Stats + Gemini + Cache
│       └── og/[username]/
│           └── route.tsx            # Dynamic Open Graph image (next/og)
├── types/
│   └── wrapped.ts                   # Shared domain contracts (SINGLE SOURCE OF TRUTH)
├── lib/
│   ├── github/                      # GraphQL client, queries, normalization, error/rate-limit handling
│   ├── stats/                       # Pure deterministic analytics (streaks, hours, languages, top repo)
│   ├── ai/                          # Gemini copywriter + Zod schema + deterministic fallback
│   ├── cache/                       # Caching layer keyed by (username, year)
│   └── mocks/                       # Realistic mock WrappedData for parallel UI dev & Demo mode
└── components/
    ├── landing/                     # Landing hero, username form, year picker
    ├── stories/                     # StoryPlayer engine + 7 animated slide components
    └── share/                       # Exportable PNG summary card + share/copy actions
```

### Architectural Rules
1. **Shared Contracts First:** `src/types/wrapped.ts` is the single source of truth between backend and frontend. Once frozen in `PROJECT-STATUS.md`, do not break or rename fields without orchestrator approval.
2. **Keep Secrets Server-Side:** `GITHUB_TOKEN` and `GOOGLE_GENERATIVE_AI_API_KEY` must ONLY be accessed in server-side code (`src/lib/*`, `src/app/api/*`, Server Components). Never prefix them with `NEXT_PUBLIC_`.
3. **Pure Stats Engine:** `src/lib/stats/` must contain pure, deterministic TypeScript functions with zero network or side-effect dependencies, covered by Vitest unit tests.
4. **Graceful Degradation:** If Gemini API fails, times out, or has no API key configured, `src/lib/ai/` MUST seamlessly return deterministic, witty fallback copy matching the exact same Zod schema.
5. **Strict Typing:** No `any`, no `@ts-ignore`, no unchecked external API payloads. Validate external boundaries with Zod.

---

## 4. Agent Roles & Model Assignment

Implementers run with **medium effort** (`effort: "medium"` for Claude, `thought_level: "medium"` for Gemini). Cross-model reviewers run with **high effort** (`thought_level: "high"` for Gemini 4 Hydrogen, `effort: "high"` for Claude Haiku 5.5).

| Role | Model / Provider | Responsibilities |
|---|---|---|
| **Orchestrator** | **Gemini 4 Neon** | Planning, defining contracts, launching subagents in worktrees, updating `PROJECT-STATUS.md`, synthesizing reviews, reporting progress to the user (including exact Git commit/push/merge/cleanup commands at the end of every phase). |
| **Backend / Data / APIs / Tests** | **Claude Opus 5.5** (`claudeAgent`, `effort: "medium"`) | Scaffolding, shared types, GitHub GraphQL client, stats engine, Gemini AI integration, caching, API routes, OG image route, unit tests. |
| **Frontend / Design / Motion** | **Gemini 4 Neon** (`antigravity`, `thought_level: "medium"`) | Visual design system, landing page, interactive `StoryPlayer`, 7 animated Framer Motion slides, downloadable share card, responsive polish. |
| **Cross-Model Reviewers** | **Gemini 4 Hydrogen** (`antigravity`, `thought_level: "high"`) & **Claude Haiku 5.5** (`claudeAgent`, `effort: "high"`) | Faster, token-efficient cross-model review with deep reasoning (`high` effort) after every completed phase before handing back to the user:<br>- Work by **Claude Opus 5.5** → reviewed by **Gemini 4 Hydrogen (`high`)**.<br>- Work by **Gemini 4 Neon** → reviewed by **Claude Haiku 5.5 (`high`)**.<br>- Critical/integration phases → double review (**Gemini 4 Hydrogen (`high`)** + **Claude Haiku 5.5 (`high`)**). |

---

## 5. Git, Worktrees & Human-in-the-Loop Rules

**CRITICAL — NEVER VIOLATE THESE RULES:**
1. **NO `git commit`, NO `git push`, NO PR merges by agents.** The user owns all commits, pushes, and PR merges.
2. **Worktrees per Phase:** Each implementation phase runs in its own git worktree branched from `main`. Parallel phases (e.g., Phase 2A and Phase 2B) MUST stay strictly within their assigned directories to avoid merge conflicts.
3. **Read `PROJECT-STATUS.md` First:** Before editing any file, check `PROJECT-STATUS.md` to confirm:
   - Which phase is active.
   - Which files/contracts are **FROZEN (DO NOT TOUCH)**.
   - Which files belong to your current task.
4. **Verification Before Handoff:** Every implementer must run relevant checks (`npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` where applicable) before reporting completion.
5. **Review Gate:** After an implementer finishes, the orchestrator launches a cross-model reviewer. Small, obvious findings are fixed before presenting the phase summary to the user.

---

## 6. Coding Conventions

- **Components:** Functional React components, TypeScript interfaces/types exported cleanly. Use `'use client'` only where interactivity/Framer Motion requires it.
- **Formatting & Imports:** Use `@/*` path aliases (`src/*`). Keep files focused and modular (avoid monolithic 600-line files).
- **Accessibility & UX:**
  - Support keyboard navigation (`ArrowLeft`, `ArrowRight`, `Space` to pause/resume) in `StoryPlayer`.
  - Respect `prefers-reduced-motion` where appropriate.
  - Design mobile-first (9:16 story experience) while looking great centered on desktop.
- **Error States:** Handle invalid usernames, private/empty profiles (0 contributions), and GitHub API rate limits with clear, friendly UI states.
