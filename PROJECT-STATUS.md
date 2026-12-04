# PROJECT-STATUS.md — GitHub Wrapped

> **Single source of truth for all agents.** Read this file together with `AGENTS.md` before starting any task. Only the Orchestrator (Gemini 4 Neon) updates this file at phase transitions.

---

## Current Status

- **Current Phase:** `Phase 1 — Scaffolding & Shared Contracts` (Completed & Approved by Gemini 4 Hydrogen — Awaiting User Commit & Merge)
- **Active Worktrees:** `C:\Users\hugop\.t3\worktrees\github-wrapped\t3-095405ea-dfd88674ccb6a028` (branch `t3/scaffold-contracts-and-mocks`)
- **Next Action:** User commits & merges `t3/scaffold-contracts-and-mocks` (and Phase 0 docs) into `main`, then approves launching **Phase 2A** (`Claude Opus 5.5`) and **Phase 2B** (`Gemini 4 Neon`) in parallel worktrees.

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
| **Phase 1** | `t3/scaffold-contracts-and-mocks` | Claude Opus 5.5 (`medium`) | Gemini 4 Hydrogen (`medium`) | Next.js scaffold, Tailwind v4, Framer Motion, Zod, Vitest, `src/types/wrapped.ts`, `src/lib/mocks/*`, `.env.example` | **Completed — Approved (Awaiting Merge)** |
| **Phase 2A** *(parallel)* | `phase-2a-data-engine` | Claude Opus 5.5 (`medium`) | Gemini 4 Hydrogen (`high`) | `src/lib/github/*`, `src/lib/stats/*`, `src/lib/ai/*`, `src/lib/cache/*`, `src/app/api/wrapped/[username]/route.ts`, unit tests | Pending |
| **Phase 2B** *(parallel)* | `phase-2b-stories-ui` | Gemini 4 Neon (`medium`) | Claude Haiku 5.5 (`high`) | `src/app/page.tsx`, `src/app/globals.css`, `src/app/layout.tsx`, `src/components/landing/*`, `src/components/stories/*` (using mocks) | Pending |
| **Phase 3** | `phase-3-integration` | Claude Opus 5.5 + Gemini 4 Neon (`medium`) | Gemini 4 Hydrogen + Claude Haiku 5.5 (`high`) | `src/app/[username]/page.tsx`, `src/app/api/og/[username]/route.tsx`, `src/components/share/*`, real API wiring, error/loading states | Pending |
| **Phase 4** | `phase-4-polish` | TBD based on QA findings | Gemini 4 Hydrogen / Claude Haiku 5.5 (`high`) | Responsive & a11y audit, SEO/OG verification, build/test gate, `README.md` Vercel deploy guide | Pending |

---

## Completed Log

- **2026-12-04 (Phase 0):** Initialized git repository on `main`; created `AGENTS.md`, `PROJECT-STATUS.md`, and `.gitignore`.
- **2026-12-04 (Phase 1):** Claude Opus 5.5 (`medium`) scaffolded Next.js 16 + React 19 + TS 6 + Tailwind v4 + Motion + Zod v4 + Vercel AI SDK + Vitest, defined `src/types/wrapped.ts` and `src/lib/mocks/*` in worktree `t3/scaffold-contracts-and-mocks`. Gemini 4 Hydrogen (`medium`) reviewed and approved; minor input-bound hardening applied to `getMockWrappedData`.
