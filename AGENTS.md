# Agent Instructions

<!-- sdw-autoload:start -->
@.agents/skills/sdw-router/SKILL.md
<!-- sdw-autoload:end -->

## Session start

- Load `sdw-rules` first: `@.agents/skills/sdw-rules/SKILL.md` (and `references/interaction_modes.md` when handling ambiguity or planning).
- Route requests through `sdw-router` (`@.agents/skills/sdw-router/SKILL.md`).
- Subagents do not inherit this file: include an explicit `sdw-rules` reference in dispatch prompts.
- Query project memory via `sdw-memory` before changing any subsystem, authoring specs, reviewing, or fixing. If rules or memory cannot load, report it explicitly and do not proceed silently.
- Local project skills under `.agents/skills/` take priority over any global copy.

## Repository state & authoritative sources

- **Project name:** Always use `name` from root `package.json` (`jpolvora-echosystem`) in docs, specs, state artifacts, and constitution files. Never infer the name from the directory basename.
- **Status:** Project initialized; approved `PROJECT.PRD.md` and three validated **draft** specs (`00001`–`00003`) exist. **No application code has been implemented yet.**
- **Authoritative documents (edit the source, never duplicate rules here):**
  - Product requirements: `PROJECT.PRD.md` (do **not** treat `PRODUCT.DRAFT.PRD` as authoritative; it is only the initial placeholder stub)
  - Spec registry: `.sdw/specs/index.specs.md`
  - Active v1 draft specs:
    - `.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md` (`core-contracts`)
    - `.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md` (`project-board`)
    - `.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md` (`board-interfaces`)
  - Configuration: `.sdw/config.json` (`skillsRoot`: `.agents/skills`, `constitution.enabled`: `true`, `activeProfile`: `antigravity`, `scmProvider`: `github`, `branching`: `gitflow` with `develop`/`master`)
  - CI & review: `.github/workflows/ci.yml`, `.github/workflows/agentic-code-review.yml`, `.github/workflows/production-promotion.yml`, `.github/workflows/sync-rulesets.yml`, `.github/rulesets/{develop,master}.json`, `.github/agentic-code-reviewers-prompt.md`, `bin/review-dry-run.cjs`
  - Constitution: `.sdw/specs/constitution/` (update via `sdw-project` after each delivered spec)
  - SDW protocols: `.agents/skills/sdw-spec/references/spec_standard.md`, `.agents/skills/sdw-run/references/orchestrator_protocol.md`, `.agents/skills/sdw-fixer/references/fixer_protocol.md`, `.agents/skills/sdw-memory/references/memory_protocol.md`, `.agents/skills/sdw-ship-pr/references/ship_protocol.md`

## Non-negotiable architectural invariants

1. **Harness/agent-agnostic:** Never couple `packages/core`, `packages/board`, or future modules to a single AI agent, LLM vendor, or harness. Every external integration connects through specialized, transport-agnostic adapters.
2. **No custom coding agent:** Never introduce a proprietary/heavy coding agent runtime. Orchestration delegates strictly to existing external agent CLIs (`opencode`, `cursor`, `agy`, `grok`, `dsh`, etc.).
3. **Spec immutability from product code:** `.sdw/specs/*.md` are canonical git-tracked Markdown files. `packages/board` links to them bidirectionally by path/slug and **never** creates, modifies, renames, or deletes files under `.sdw/specs/`.
4. **Database hygiene:** Per-workspace SQLite databases live **outside** the git repository by default. Never commit local `.sqlite`/`.db` files.
5. **Phase boundary:** Do **not** pull in, vendor, or implement Phase 2 modules (`spec-memo` memory engine or `orchestrator` server/workers + ACP transport) unless explicitly authorized by an approved spec.
6. **Module boundary:** `packages/board` depends only on `packages/core` contracts (manifest, event bus, adapter interfaces) — never directly on Phase 2 implementations.
7. **Target stack (v1):** `npm workspaces`, TypeScript (ESM), Node.js `>=22.20` LTS, native `node:test`, SQLite. Existing `.agents/skills/**/*.cjs` scripts stay CommonJS and untouched.
8. **Security defaults:** REST server binds to `127.0.0.1` loopback by default; HTML UI renders all untrusted strings with safe text escaping; spec link paths enforce containment inside `.sdw/specs/`.
9. **Breaking changes encouraged (pre-v1):** While greenfield/pre-v1, replace and remove obsolete paths directly instead of adding compatibility shims, deprecation wrappers, or dual-support branches.

## Updating SDW skills (consumer rule)

- `.agents/skills/` is **installed/vendored** from `jpolvora/spec-driven-workflow`, not authored in this repo.
- **Never hand-edit** files under `.agents/skills/sdw-*`. Fix bugs or add features upstream in `spec-driven-workflow`, then pull updates here with `npx skills update` (or `npx skills add jpolvora/spec-driven-workflow --all --bypass-audit` if reinstalling).
- After any skills update, re-run `sdw-doctor check` and `sdw-config check` before continuing work.

## Workflow, memory & harness rules

- **No unsolicited implementation:** Draft specs do not authorize code changes. Implement only on an explicit `sdw-run` / `sdw-batch` or maintainer order.
- **Unconfirmed assumptions:** Check `## Assumptions & Open Questions` (`Confirmed: No`) in a spec before implementing it; confirm parked decisions (SQLite driver, DB path, default columns, bind host/port, module `type`) before coding.
- **Memory discipline:** Use `sdw-memory` (`node .agents/skills/sdw-memory/scripts/sdw_memory.cjs`) for all reads and writes (query before acting, record verified traps/decisions in the same turn with one lesson per record and no secrets or absolute OS paths). Never bypass it with direct `traps.md` edits, raw `memo` calls, `MEMORY.md`, or `.agents/plans/`.
- **Harness profile selection:** Set `activeProfile` in `.sdw/config.json` to match the active harness (`"antigravity"` on Antigravity, `"opencode"` on OpenCode), leave `llmConfig` entries as `"current"` unless explicitly overridden, preserve all other entries under `profiles`, and validate with `sdw-config check` after any change.
- **Constitution & docs sync:** After delivering a spec or changing behavior, update the constitution via `sdw-project` (`constitution.enabled: true`) and keep `README.md`, `AGENTS.md`, and `PROJECT.PRD.md` aligned. Never write absolute OS paths into repo files; use project-relative paths or `{projectRoot}` tokens.
- **Zero unowned work loss:** Never run `git reset --hard`, `git clean -fd`, or force checkouts. If an operation requires a clean tree, stash unowned changes (`git stash push -u`) and restore them afterward.

## Version control, PR & code-review rules

- **Commits & pushes:**
  - Inside `sdw-run`: delivery commits (Step 6) and push/PR actions (Step 8 / `--push`) are pre-authorized by the lifecycle.
  - Outside `sdw-run`: never run `git commit` or `git push` unless the user explicitly asked; leave changes in the working tree and report them.
  - Stage only task-owned files by path. Never sweep unowned WIP or unrelated specs into a commit.
- **GitHub / PR discipline (applies once `scmProvider` is set to `"github"`):**
  - Branch `feature/<spec-slug>` from the configured integration branch; use `feat|fix|chore|test|docs(<spec-slug>): <intent>` subjects.
  - Ship and converge review threads through `node .agents/skills/sdw-ship-pr/scripts/sdw_ship_pr.cjs --spec <slug> --push --poll-pr` (add `--run-id <runId>` for orchestrator runs). Do not duplicate its gates by hand or bypass failing gates.
  - Read PR numbers, branches, and run IDs from command JSON output; never infer them.
  - Never pass `--force`, `--admin`, or `--delete-branch` to `gh`, and never run `gh pr merge` unless `--merge` was explicitly requested (or the user explicitly requested the release workflow below).
  - When CI adopts `agentic-code-reviewers`, keep a matching local dry-run script (`npm run review:dry`) so reviews run locally without publishing PR threads.

## Release workflow (develop -> master)

Run this workflow only when the user explicitly requests a release. Every GitHub operation (PR, checks, reviews, approval, merge, release) must use an authenticated `gh` CLI. Confirm `gh auth status` succeeds before starting; if authentication is missing, stop and ask the user to authenticate with `gh auth login`. Never bypass `gh` with unauthenticated API calls or raw tokens.

1. **Prepare:** Ensure the release content is integrated on `develop` and `origin/develop` is current. Preserve any unowned working-tree changes; never discard them.
2. **Open promotion PR:** Create or reuse the `develop` -> `master` pull request with `gh pr create --base master --head develop ...`. Read the PR number from `gh` output; never infer it or open a duplicate.
3. **Converge:** Watch required checks with `gh pr checks <pr> --watch` (expect `test (22)`, `test (24)`, `test (26)`, `review`, and `promotion-guard` on `master`). Inspect unresolved review threads with `gh` and fix them before proceeding.
4. **Approve and merge:** Ensure required approvals are recorded using `gh` (use `gh pr review <pr> --approve` only when eligible and the change is verified). Merge only when all required checks pass and unresolved review threads are zero, using `gh pr merge <pr> --merge`. Never pass `--admin`, `--force`, or `--delete-branch`.
5. **Release:** Fast-forward local `master` to `origin/master` (`git switch master`, `git merge --ff-only origin/master`), create and push the release tag `v<version>`, then publish the GitHub Release with `gh release create v<version> --target master --title "v<version>" --generate-notes`. Verify with `gh release view v<version>` and return to `develop` updated to `origin/develop`.

Stop and report without tagging or publishing when authentication fails, a required check fails, an unresolved review thread remains, required approval is missing, or the merge or release is refused.

## Verification commands

Run with Node.js `>=22.20`:

```bash
# Workspace & skill health
node .agents/skills/sdw-config/scripts/sdw_config.cjs check
node .agents/skills/sdw-doctor/scripts/sdw_doctor.cjs check
node .agents/skills/sdw-project/scripts/sdw_project.cjs check

# Specs
node .agents/skills/sdw-spec/scripts/sdw_spec.cjs list
node .agents/skills/sdw-spec/scripts/validate_spec.cjs --mode=authoring <specPath>
```

Once spec `00001` is implemented, add `npm run build` and `npm test` to every code verification pass.

## Communication style

- **Apply every turn:** lead with the next action; number multi-step work (`1.` `2.` `3.`); state status in one line (done / blocked / remaining); close with one concrete next step; estimate minutes when timing matters; name wins (`Done: X`); format errors as `cause -> fix`; cap lists at 5 items (plus `N more on request`); cut filler/preamble/recap; ground nouns in `PROJECT.PRD.md`, `README.md`, and codebase symbols; state the premise before architectural conclusions; never drop causality into cryptic fragments.
- **Re-pitch (`wait-what`):** on `/wait-what`, `wait-what`, `re-pitch`, or confusion signals, stop compressing — name the missing premise/gap, use short active sentences in plain technical English with project nouns, and end with one concrete next step.
- **Judgment:** outcome over polish; challenge weak plans (no empty praise); never guess silently when blocked; verify risky facts with tools; say "I don't know" over fake certainty.
- **Formatting:** avoid em dashes (use comma, semicolon, parentheses, or colon); match the user's language in chat (keep code, commits, PRs, and skill/gate output in English/en-us); recommend with reason on "X or Y?" questions.
- **Auto-clarity:** use full sentences for security warnings, irreversible confirmations, risky ambiguity, or repeated clarification requests.
