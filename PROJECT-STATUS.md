# PROJECT-STATUS.md — GitHub Wrapped

> **Single source of truth for all agents.** Read this file together with `AGENTS.md` before starting any task. Only the Orchestrator (Gemini 4 Neon) updates this file at phase transitions.

---

## Current Status

- **Current Phase:** `Phase 4 — Final Polish, QA & Vercel Deploy Ready` (Completed & Reviewed — Awaiting Final User Commit, Merge & Cleanup)
- **Active Worktrees:** `C:\Users\hugop\.t3\worktrees\github-wrapped\t3-4cd0bc91-2a0e7d2fb40535c3` (branch `t3/final-polish-a11y-readme`)
- **Next Action:** User commits, merges `t3/final-polish-a11y-readme` into `main`, pushes, removes the worktree/branch, and deploys to Vercel!

---

## Locked Decisions (Do Not Change Without User Approval)

- **App Language:** English (UI, slides, LLM prompts, deterministic fallback copy).
- **Framework:** Next.js (App Router) + TypeScript (strict) + Tailwind CSS v4 + Framer Motion (`motion`).
- **Package Manager:** `npm` (Node v24+).
- **LLM Provider:** Gemini API (`@ai-sdk/google` + `ai`, Gemini Flash) with Zod schema validation and deterministic fallback.
- **MVP Features Included:** Public GitHub profiles via GraphQL (`GITHUB_TOKEN`), commit hour-of-day distribution from top active repos, Demo mode (`?demo=true`), per-`(username, year)` caching, dynamic Open Graph image (`/api/og/[username]`), downloadable PNG summary card.
- **Out of Scope (v2):** GitHub OAuth / private repos, persistent database, licensed audio.
- **Agent Effort Policy:** Implementers run at **medium** effort (`effort: "medium"` for Claude Opus 5.5, `thought_level: "medium"` for Gemini 4 Neon). Cross-model reviewers run at **high** effort (`thought_level: "high"` for Gemini 4 Hydrogen, `effort: "high"` for Claude Haiku 5.5).
- **Git Policy:** Agents NEVER commit, push, or merge PRs. The user handles all Git commits, pushes, merges, and worktree/branch cleanups using the exact commands provided by the orchestrator at the end of each phase.

---

## Frozen Files & Contracts (DO NOT TOUCH)

Once `t3/scaffold-contracts-and-mocks` is merged into `main`, the following files are **FROZEN** for Phase 2A and Phase 2B:
- `src/types/wrapped.ts` — Shared Zod schemas and TypeScript contracts (single source of truth).
- `src/lib/mocks/*` — Canonical demo dataset and `getMockWrappedData()` helper.

### Phase 2A Implementation Notes (from Gemini 4 Hydrogen review)
- `LanguageStatSchema.color` is non-nullable hex; normalize nullable GitHub GraphQL `Language.color` to a default hex (e.g. `#8b949e`).
- `WrappedCopySchema` includes `generatedBy`; omit `generatedBy` from the Gemini structured output schema and attach `"gemini"` server-side.

---

## Roadmap & Phase Tracker

| Phase | Worktree / Branch | Implementer | Reviewer(s) | Scope / Owned Paths | Status |
|---|---|---|---|---|---|
| **Phase 0** | `main` (root) | Orchestrator (Gemini 4 Neon) | User | `AGENTS.md`, `PROJECT-STATUS.md`, `.gitignore` | **Completed — Awaiting User Commit** |
| **Phase 1** | `t3/scaffold-contracts-and-mocks` | Claude Opus 5.5 (`medium`) | Gemini 4 Hydrogen (`medium`) | Next.js scaffold, Tailwind v4, Framer Motion, Zod, Vitest, `src/types/wrapped.ts`, `src/lib/mocks/*`, `.env.example` | **Merged to `main`** |
| **Phase 2A** *(parallel)* | `t3/backend-data-engine-wrapped-api` | Claude Opus 5.5 (`medium`) | Gemini 4 Hydrogen (`high`) | `src/lib/github/*`, `src/lib/stats/*`, `src/lib/ai/*`, `src/lib/cache/*`, `src/app/api/wrapped/[username]/route.ts`, unit tests | **Merged to `main`** |
| **Phase 2B** *(parallel)* | `t3/landing-page-story-player` | Gemini 4 Neon (`medium`) | Claude Haiku 5.5 (`high`) | `src/app/page.tsx`, `src/app/demo/page.tsx`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/landing/*`, `src/components/stories/*` (using mocks) | **Merged to `main`** |
| **Phase 3** | `t3/story-viewer-og-share-card` | Claude Opus 5.5 (`medium`) | Gemini 4 Hydrogen + Claude Haiku 5.5 (`high`) | `src/lib/wrapped/*`, `src/app/[username]/page.tsx`, `src/app/[username]/loading.tsx`, `src/app/api/og/[username]/route.tsx`, `src/components/share/*`, real API wiring, error/loading states | **Merged to `main`** |
| **Phase 4** | `t3/final-polish-a11y-readme` | Gemini 4 Neon (`medium`) | Claude Haiku 5.5 (`high`) | Responsive & a11y polish, Canvas font/layout polish + helper tests, `.env.example`, `README.md` Vercel deploy guide | **Completed — Verified (Awaiting Final Merge)** |

---

## Completed Log

- **2026-12-04 (Phase 0):** Initialized git repository on `main`; created `AGENTS.md`, `PROJECT-STATUS.md`, and `.gitignore`.
- **2026-12-04 (Phase 1):** Claude Opus 5.5 (`medium`) scaffolded Next.js 16 + React 19 + TS 6 + Tailwind v4 + Motion + Zod v4 + Vercel AI SDK + Vitest, defined `src/types/wrapped.ts` and `src/lib/mocks/*` in worktree `t3/scaffold-contracts-and-mocks`. Gemini 4 Hydrogen (`medium`) reviewed and approved; minor input-bound hardening applied to `getMockWrappedData`.
- **2026-12-04 (Phase 2A):** Claude Opus 5.5 (`medium`) built GitHub GraphQL client, pure stats engine, Gemini AI copywriter + deterministic fallback, LRU/TTL cache, `/api/wrapped/[username]`, and 95 passing unit tests. Gemini 4 Hydrogen (`high`) reviewed (`APPROVE WITH MINOR FIXES`); applied `createGoogleGenerativeAI` explicit key fix, `gemini-2.5-flash` default, and GraphQL `Retry-After` preservation.
- **2026-12-04 (Phase 2B):** Gemini 4 Neon (`medium`) built dark kinetic design system, Landing page, `/demo` viewer, `StoryPlayer`, and 7 animated Framer Motion slides. Claude Haiku 5.5 (`high`) reviewed (`APPROVE WITH MINOR FIXES`); changed `renderShareActions` to serializable `shareActions?: ReactNode`, added `id="wrapped-summary-card"`, fixed rAF tab-resume clamping, keyboard modifiers/repeat guards, `AnimatedCounter` SSR hydration, `SummarySlide` timer cleanup, and a11y polish.
- **2026-12-04 (Phase 3):** Claude Opus 5.5 (`medium`) built shared server service (`src/lib/wrapped/service.ts`), `/[username]` viewer + `generateMetadata` + loading skeleton + 6-state `WrappedErrorView`, dynamic `/api/og/[username]` (1200×630 `next/og`), and pure Canvas 2D 1080×1920 PNG exporter + `ShareActions` (103/103 tests). Double-reviewed in `high` effort by Gemini 4 Hydrogen (`APPROVE`) and Claude Haiku 5.5 (`APPROVE WITH MINOR FIXES`); applied empty-env guard in `getSiteUrl`, OG flex wrapping, Safari native-share fallback & 10s blob revoke, `motion-reduce:animate-none` in `loading.tsx`, and footer WCAG AA contrast.
- **2026-12-04 (Phase 4):** Gemini 4 Neon (`medium`) polished mobile overflow & WCAG AA contrast across slides/landing/loading/error views, added explicit Canvas font loading + emoji/legend bounds + 13 unit tests (116/116 total), updated `.env.example`, and wrote `README.md` with Vercel deploy guide. Claude Haiku 5.5 (`high`) caught scrollbar-click story-advance and UTF-16 `README.md`; both blocking fixes plus `role="alert"` restoration and Node 24+ docs applied and verified.
