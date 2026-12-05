# Ecommerce-project3 — Next.js 15 + React 19 + TS strict

- Alias `@/*`. Server Components by default; `"use client"` only for hooks, handlers, browser APIs.
- Design: `docs/design-system.md` is binding (Direction C dark + lime canonical). Tokens only from `app/globals.css`. Pre-ship: run checklist §10.
- Tailwind v4 `@theme` tokens (`bg-background`, `text-foreground`). Never hardcode colors. Lucide icons, no emoji icons.
- Validate with Zod. `npm test` / `npm run typecheck`. Vitest globals + `vitest.setup.ts`; per-file jsdom pragma.
- DB: `npx prisma generate | migrate dev | studio`. Never commit `.env`.
- Git: `main` protected — never force-push/amend, never `git add .`.
- Workflow (GitHub Flow): branch `type/short-name` (`feat/`, `fix/`, `chore/`, `test/`, `docs/`) from fresh `main`; Conventional Commits; PR per unit of work, merge, then delete the branch locally and on origin. Never let merged branches accumulate.
- Worktrees are local scratch only (isolated builds), never pushed, never part of review.

## Auth (Better-Auth, GitHub OAuth + credentials)

- Unauthenticated users redirect to `/login`; cart/favorites also redirect.
- GitHub OAuth forces account selection every time. Sessions revoked on logout.
- Client: `lib/auth-client.ts`. Server: `lib/auth.ts`.

## Price validation (security-critical)

- Server-side only in `features/cart/server/quote-cart.ts`. Never trust client prices.
- Security reports in `.gemini_security/`; current focus Phase 1 — price validation.

## Current work

- Source of truth is `git status` / `git log`, not this file.

## Skill precedence (one per task, never both sides)

- TDD: `tdd` | Hard bug: `diagnosing-bugs`, trivial: `systematic-debugging`
- Multi-ticket: `subagent-driven-development`, single: `implement`
- Plan: `to-spec` → `to-tickets` | Review: `code-review` | Docs: `writing-for-agents`
- `tdd` needs pre-agreed seams from `to-spec`; subagent never invents one.
- Full background + table stays in `CLAUDE.md` §Skill Precedence — read it when running a paired workflow.

## Approved helpers (on demand; never stack with the row above)

- Locate code: `caveman-explore` | Minimal-diff mode: `ponytail` (`lite`/`full`/`ultra`)
- Quick review: `ponytail-review` — or `code-review` (thorough), never both on one diff.
- No spend tracking in this repo: leave the Caveman Cloud billing skills (`setup/learn/manage/optimize/stats/evidence-review/discover`) unloaded.

## Parallel agents (disjoint files, or run sequential)

- Planner first, alone: freezes file ownership + interfaces per task. No agent touches another's files.
- Model routing for subagent dispatches: `.agents/sdd-model-routing.md` (haiku reviewers, implementers by task tier).
- One writer per file set: builder writes source; tester verifies the same branch and writes only `*.test.*`/reports.
- Starve each dispatch: goal + brief path + interfaces + constraints. Reports go to files; return only status, commits, one-line test summary.
- Merges serial: rebase onto fresh `main`, suite green, merge one at a time. Scratch stays in `.superpowers/sdd/<plan>/`, `.archify-packs/` (git-ignored).

## Workflow tiers (route by risk, not size; checklists in `docs/workflow-tiers.md`)

- Heavy: payments/checkout/auth/migrations, unknown scope, or 3+ files across features.
- Light: single ticket, known files, non-critical path.
- Lighter: one file or same-shape edits, tokens/copy/styles/config, no logic change.
- Read `docs/workflow-tiers.md` for the chosen tier before acting.
- All tiers: `main` protected, Conventional Commits, never `git add .`, full suite green or env-gate disclosed, worktree removed after merge.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
