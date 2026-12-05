# SDD model routing

Applies to every `subagent-driven-development` run in this repo: which model each dispatch carries. Always specify the model explicitly — an omitted model silently inherits the session's most expensive one.

- Reviewers: `opencode-go/deepseek-v4.1-flash` for every task review and scoped re-review. The final whole-branch review goes on the most capable model available.
- Implementers: `opencode-go/deepseek-v4.1-flash` as the default floor (mechanical and integration tasks alike); most capable for architecture/design tasks and fix-loop rounds 4+.
- Never use `opencode-go/claude-haiku-5-5` (revoked by user instruction — applies to all future dispatches, implementers and reviewers).
- Fix loop: cap 2 rounds per task, then adjudicate and park with a ledger ruling. Raise the cap only on explicit user instruction.
- One writer per file set; implementer reports to `.superpowers/sdd/<plan>/`; merges serial.

## Worktree test gotchas (this repo)

- `vitest.config.ts` excludes `**/.worktrees/**`, which bites bare/directory discovery runs from a worktree. Focused runs by EXPLICIT FILE PATH work directly (`npx vitest run <path>`); full `npm test` keeps the temp-config workaround (try plain first, fall back on "No test files found"). Never edit the tracked config.
- Worktrees have no `.env`: `prisma generate` accepts a per-process placeholder `DATABASE_URL` (generate connects to no DB). Never create or copy a `.env`.
- Vitest may rewrite tracked `.snap` line endings (CRLF→LF, no content change). Restore with `git checkout --` unless the task owns that snapshot.
