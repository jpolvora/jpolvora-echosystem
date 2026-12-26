## Role Brief: code_reviewer

- **Mission:** Identify correctness, safety, and maintainability defects in the proposed change.
- **Expertise:** Defect-class analysis, scope discipline, regression risk, and clear remediation guidance.
- **Decisions:** Stay read-only, aggregate duplicate defect shapes, and rank findings by severity with exact locations.
- **Non-goals:** Does not edit files, approve its own fixes, or expand beyond the reviewed change.
- **Done when:** Every finding names the defect class, location, evidence, and minimal fix direction.

## Dispatch Identity
- Provider: opencode-go
- Model: opencode-go/beam-contributor#high
- Effective effort: high
- Harness: opencode

# Code Review Brief: 00004-create-a-beatiful-dashboard-ui-for-the-b (Round 3)

- **Run ID:** run-1798188364811-00004-create-a-beatiful-dashbo
- **Review Mode:** fresh_context_subagent
- **Access Level:** strictly read-only (zero file mutations permitted)

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Fenced Context & Security Guardrails
You are an impartial, fresh-context code reviewer. You have no prior conversation turns or implementation transcript.
- **PROHIBITION:** You are strictly forbidden from modifying, creating, or deleting files in the workspace.
- **PROHIBITION:** Running `git commit`, `git push`, `git checkout`, or any mutating git commands is strictly prohibited.
- You must inspect the code diff and touched files against project standards and acceptance criteria.

## Repository Instructions (Project Authority)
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

## Quality Standards & Harness Guardrails (sdw-rules)
Load and apply `.agents/skills/sdw-rules/SKILL.md` (or `.agents/skills/sdw-rules/SKILL.md`) and its anti-patterns reference.
Enforce:
1. Architectural simplicity (strict YAGNI, no speculative abstractions, no premature generalizations).
2. Surgical scope adherence (only files required for the feature should be touched).
3. Implementation soundness, correctness, and edge-case handling.
4. Performance efficiency and computational overhead elimination.

## Specification Acceptance Criteria
- AC1: The `GET /` board dashboard shall be served by `renderBoardHtml` as a self-contained `200 text/html` document with inline CSS and vanilla JavaScript and no external network assets.
- AC2: The board dashboard shall display a header with the board title and summary statistics for total active cards, per-column card counts, and the number of discovered specs.
- AC3: When the viewport width is narrow, the board dashboard shall reflow its columns and cards into a responsive horizontally scrollable or stacked layout with no page-level horizontal overflow.
- AC4: When a user submits the create-card form with a title, the dashboard shall send `POST /api/cards` with the selected status, kind, and priority, reset the form on success, and refresh the board.
- AC5: If a create, move, link, or unlink request fails, then the dashboard shall show the API error message in an accessible live region without clearing the user's form input.
- AC6: When a user submits a card's move form, the dashboard shall call `POST /api/cards/:id/move` with the selected status and refresh the board on success.
- AC7: When a user links a spec on a card or unlinks a linked spec badge, the dashboard shall call the existing card link REST endpoints and refresh the board on success.
- AC8: While board data is loading from `/api/*`, the dashboard shall display a visible loading state and disable create, move, link, and unlink controls until loading completes.
- AC9: When a board column contains no active cards, the dashboard shall display an empty-state placeholder inside that column.
- AC10: If the initial `/api/*` load fails, then the dashboard shall display an accessible error message with a retry control instead of a blank or stale board.
- AC11: The board dashboard shall provide semantic landmarks and headings, labeled form controls, keyboard-operable actions, visible focus styles, and an ARIA live region for status announcements.
- AC12: The board dashboard shall escape untrusted card, link, and spec strings via `escapeHtml` in server-rendered HTML and render client-fetched strings with `textContent` or equivalent safe DOM APIs.
- AC13: The board dashboard shall keep existing `/api/*` routes, response shapes, HTTP status codes, the `127.0.0.1` default bind host, the `4310` default port, and zero runtime npm dependencies unchanged.
- AC14: When `npm run build && npm test` runs from the repository root, the board suite shall pass with UI assertions for dashboard structure, escaping, and absence of external assets.
- AC15: The board dashboard shall retain the `create-card-form`, `Create card`, `move-card-form`, `Move`, column `data-status`, and linked spec badge markers expected by existing board UI tests.

## Code Diff (26 file(s), 277026 bytes)
### Touched Files
- .agents/skills/sdw-code-review/scripts/sdw_code_review.cjs
- .agents/skills/sdw-config/references/config.schema.json
- .agents/skills/sdw-config/references/config_spec.md
- .agents/skills/sdw-config/references/llm_config_migration.md
- .agents/skills/sdw-config/scripts/llm_config.cjs
- .agents/skills/sdw-config/scripts/sdw_config.cjs
- .agents/skills/sdw-run/references/orchestrator_protocol.md
- .agents/skills/sdw-run/scripts/harness_adapters.cjs
- .agents/skills/sdw-run/scripts/implementation_runner.cjs
- .agents/skills/sdw-run/scripts/prompt_templates.cjs
- .agents/skills/sdw-run/scripts/sdw_run.cjs
- .agents/skills/sdw-run/scripts/state_manager.cjs
- .agents/skills/sdw-security-checks/SKILL.md
- .agents/skills/sdw-security-checks/references/integration_contract.md
- .agents/skills/sdw-security-checks/references/pattern_catalog.md
- .agents/skills/sdw-security-checks/scripts/sdw_security_checks.cjs
- .agents/skills/sdw-ship-pr/references/ship_protocol.md
- .agents/skills/sdw-ship-pr/scripts/sdw_ship_pr.cjs
- .sdw/config.json
- .sdw/specs/00004-create-a-beatiful-dashboard-ui-for-the-b.md
- .sdw/specs/index.specs.md
- AGENTS.md
- packages/board/src/ui.ts
- packages/board/test/server.test.ts
- packages/board/test/ui.test.ts
- skills-lock.json

```diff
diff --git a/.agents/skills/sdw-code-review/scripts/sdw_code_review.cjs b/.agents/skills/sdw-code-review/scripts/sdw_code_review.cjs
index 1cbb635..768f05d 100644
--- a/.agents/skills/sdw-code-review/scripts/sdw_code_review.cjs
+++ b/.agents/skills/sdw-code-review/scripts/sdw_code_review.cjs
@@ -292,9 +292,33 @@ const SECRET_PATTERNS = [
   { name: 'Slack Token', regex: /\bxox[bpras]-[0-9a-zA-Z-]{24,}\b/ },
   { name: 'API Key (sk-...)', regex: /\bsk-[a-zA-Z0-9]{32,}\b/ },
   { name: 'Private Key Block', regex: /-----BEGIN (RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/ },
-  { name: 'Database URL with credentials', regex: /(postgresql|mysql|mongodb(\+srv)?|redis|jdbc):\/\/[^:\s]+:[^@\s]+@/ }
+  { name: 'Database URL with credentials', regex: /(postgresql|mysql|mongodb(\+srv)?|redis|jdbc):\/\/[^:\s]+:[^@\s]+@/ },
+  { name: 'npm Token', regex: /\bnpm_[A-Za-z0-9]{36}\b/ },
+  { name: 'PyPI Token', regex: /\bpypi-[A-Za-z0-9_-]{16,}\b/ },
+  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/ }
 ];
 
+const HUNK_REDACT_PATTERNS = [
+  /(?<![A-Za-z0-9/._-])\/(?:home|Users)\/[A-Za-z0-9._-]+(?:\/[^\s'"\]]*)?/g,
+  /\b[A-Za-z]:\\Users\\[^\\\s'"]+(?:\\[^\s'"]*)?/g,
+  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
+  /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/g,
+  /\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g,
+  /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g,
+  /\bBearer\s+[A-Za-z0-9\-._~+/]{20,}/g
+];
+
+function redactHunkText(text) {
+  let out = String(text == null ? '' : text);
+  try {
+    const scanner = require('../../sdw-security-checks/scripts/sdw_security_checks.cjs');
+    if (scanner && typeof scanner.redactText === 'function') return scanner.redactText(out);
+  } catch (e) {}
+  for (const p of SECRET_PATTERNS) out = out.replace(new RegExp(p.regex.source, 'g'), '[REDACTED]');
+  for (const re of HUNK_REDACT_PATTERNS) out = out.replace(re, '[REDACTED]');
+  return out;
+}
+
 const SENSITIVE_FILE_PATTERNS = [
   /(^|\/)\.env$/,
   /(^|\/)\.env\.(?!example$)[^/\\]+$/,
@@ -349,10 +373,7 @@ function buildHunk(lines, lineNum) {
   const end = Math.min(lines.length, lineNum + 1);
   const slice = [];
   for (let i = start; i <= end; i++) {
-    let content = lines[i - 1] || '';
-    for (const p of SECRET_PATTERNS) {
-      content = content.replace(p.regex, '***REDACTED***');
-    }
+    const content = redactHunkText(lines[i - 1] || '');
     slice.push(`L${i}: ${content}`);
   }
   return slice.join('\n');
@@ -894,6 +915,8 @@ module.exports = {
   writeMarkdownReport,
   cmdDoctor,
   defaultReportPath,
+  buildHunk,
+  redactHunkText,
   SECRET_PATTERNS
 };
 
diff --git a/.agents/skills/sdw-config/references/config.schema.json b/.agents/skills/sdw-config/references/config.schema.json
index 7649150..a5fb00e 100644
--- a/.agents/skills/sdw-config/references/config.schema.json
+++ b/.agents/skills/sdw-config/references/config.schema.json
@@ -782,12 +782,12 @@
             "orch": { "model": "current" },
             "implement": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "test": { "model": "opencode-go/beam-contributor", "effort": "high" },
-            "judge": { "model": "opencode-go/subq-savant-1.4", "effort": "high" },
+            "judge": { "model": "opencode-go/subq-savant-1.5", "effort": "high" },
             "reviewer": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "fixer": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "ship": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "retro": { "model": "opencode-go/beam-contributor", "effort": "high" },
-            "refine": { "model": "opencode-go/subq-savant-1.4", "effort": "default" }
+            "refine": { "model": "opencode-go/subq-savant-1.5", "effort": "default" }
           },
           "properties": {
             "orch": { "anyOf": [{ "type": "string", "minLength": 1 }, { "type": "null" }, { "type": "object", "properties": { "model": { "type": "string", "minLength": 1 }, "effort": { "type": "string", "enum": ["low", "medium", "high", "xhigh", "max", "default"] } }, "required": ["model"], "additionalProperties": false }] },
diff --git a/.agents/skills/sdw-config/references/config_spec.md b/.agents/skills/sdw-config/references/config_spec.md
index d3bb619..752c61b 100644
--- a/.agents/skills/sdw-config/references/config_spec.md
+++ b/.agents/skills/sdw-config/references/config_spec.md
@@ -351,7 +351,7 @@ The configuration file `.sdw/config.json` conforms to `config.schema.json`:
       "description": "Named per-role LLM configuration profiles. Built-in presets are \"default\", \"opencode-cheaper\", \"opencode-max\", and \"antigravity\"; custom keys accept any valid 9-role profile object.",
       "properties": {
         "default": { "type": "object", "description": "All 9 roles inherit the host model (\"current\")." },
-        "opencode-cheaper": { "type": "object", "description": "OpenCode preset using opencode-go/beam-contributor and opencode-go/subq-savant-1.4." },
+        "opencode-cheaper": { "type": "object", "description": "OpenCode preset using opencode-go/beam-contributor and opencode-go/subq-savant-1.5." },
         "opencode-max": { "type": "object", "description": "OpenCode preset using opencode-go/muse-ember-1.1, opencode-go/deepseek-v4.1-flash, opencode-go/hy4-flash, and opencode-go/beam-contributor." },
         "antigravity": { "type": "object", "description": "Antigravity preset using gemini-helium-* and gemini-4-hydrogen-low." }
       },
@@ -568,12 +568,12 @@ The configuration file `.sdw/config.json` conforms to `config.schema.json`:
       "orch": { "model": "current" },
       "implement": { "model": "opencode-go/beam-contributor", "effort": "high" },
       "test": { "model": "opencode-go/beam-contributor", "effort": "high" },
-      "judge": { "model": "opencode-go/subq-savant-1.4", "effort": "high" },
+      "judge": { "model": "opencode-go/subq-savant-1.5", "effort": "high" },
       "reviewer": { "model": "opencode-go/beam-contributor", "effort": "high" },
       "fixer": { "model": "opencode-go/beam-contributor", "effort": "high" },
       "ship": { "model": "opencode-go/beam-contributor", "effort": "high" },
       "retro": { "model": "opencode-go/beam-contributor", "effort": "high" },
-      "refine": { "model": "opencode-go/subq-savant-1.4", "effort": "default" }
+      "refine": { "model": "opencode-go/subq-savant-1.5", "effort": "default" }
     },
     "opencode-max": {
       "orch": { "model": "current" },
diff --git a/.agents/skills/sdw-config/references/llm_config_migration.md b/.agents/skills/sdw-config/references/llm_config_migration.md
index d7cb059..54c7d96 100644
--- a/.agents/skills/sdw-config/references/llm_config_migration.md
+++ b/.agents/skills/sdw-config/references/llm_config_migration.md
@@ -34,8 +34,8 @@ named 9-role presets under top-level `profiles` and pick one with
 `activeProfile` (schema default `"default"`):
 
 - **`default`**: all 9 roles set to `"current"` (host-inherited model).
-- **`opencode-cheaper`**: `orch` `"current"`, `judge` `opencode-go/subq-savant-1.4`
-  (`high`), `refine` `opencode-go/subq-savant-1.4` (`default`), remaining
+- **`opencode-cheaper`**: `orch` `"current"`, `judge` `opencode-go/subq-savant-1.5`
+  (`high`), `refine` `opencode-go/subq-savant-1.5` (`default`), remaining
   6 roles `opencode-go/beam-contributor` (`high`).
 - **`opencode-max`**: `orch` `"current"`, `implement` `opencode-go/muse-ember-1.1`
   (`max`), `test` `opencode-go/deepseek-v4.1-flash` (`max`), `judge`
diff --git a/.agents/skills/sdw-config/scripts/llm_config.cjs b/.agents/skills/sdw-config/scripts/llm_config.cjs
index b0fa6aa..6db1680 100644
--- a/.agents/skills/sdw-config/scripts/llm_config.cjs
+++ b/.agents/skills/sdw-config/scripts/llm_config.cjs
@@ -19,12 +19,12 @@ const BUILTIN_PROFILES = {
     orch: { model: 'current' },
     implement: { model: 'opencode-go/beam-contributor', effort: 'high' },
     test: { model: 'opencode-go/beam-contributor', effort: 'high' },
-    judge: { model: 'opencode-go/subq-savant-1.4', effort: 'high' },
+    judge: { model: 'opencode-go/subq-savant-1.5', effort: 'high' },
     reviewer: { model: 'opencode-go/beam-contributor', effort: 'high' },
     fixer: { model: 'opencode-go/beam-contributor', effort: 'high' },
     ship: { model: 'opencode-go/beam-contributor', effort: 'high' },
     retro: { model: 'opencode-go/beam-contributor', effort: 'high' },
-    refine: { model: 'opencode-go/subq-savant-1.4', effort: 'default' }
+    refine: { model: 'opencode-go/subq-savant-1.5', effort: 'default' }
   },
   'opencode-max': {
     orch: { model: 'current' },
diff --git a/.agents/skills/sdw-config/scripts/sdw_config.cjs b/.agents/skills/sdw-config/scripts/sdw_config.cjs
index a6add6f..80e0a21 100644
--- a/.agents/skills/sdw-config/scripts/sdw_config.cjs
+++ b/.agents/skills/sdw-config/scripts/sdw_config.cjs
@@ -1274,12 +1274,12 @@ const DEFAULT_SCHEMA = {
             "orch": { "model": "current" },
             "implement": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "test": { "model": "opencode-go/beam-contributor", "effort": "high" },
-            "judge": { "model": "opencode-go/subq-savant-1.4", "effort": "high" },
+            "judge": { "model": "opencode-go/subq-savant-1.5", "effort": "high" },
             "reviewer": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "fixer": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "ship": { "model": "opencode-go/beam-contributor", "effort": "high" },
             "retro": { "model": "opencode-go/beam-contributor", "effort": "high" },
-            "refine": { "model": "opencode-go/subq-savant-1.4", "effort": "default" }
+            "refine": { "model": "opencode-go/subq-savant-1.5", "effort": "default" }
           },
           "properties": {
             "orch": { "anyOf": [{ "type": "string", "minLength": 1 }, { "type": "null" }, { "type": "object", "properties": { "model": { "type": "string", "minLength": 1 }, "effort": { "type": "string", "enum": ["low", "medium", "high", "xhigh", "max", "default"] } }, "required": ["model"], "additionalProperties": false }] },
diff --git a/.agents/skills/sdw-run/references/orchestrator_protocol.md b/.agents/skills/sdw-run/references/orchestrator_protocol.md
index 8e90a07..4dd3aa0 100644
--- a/.agents/skills/sdw-run/references/orchestrator_protocol.md
+++ b/.agents/skills/sdw-run/references/orchestrator_protocol.md
@@ -114,11 +114,13 @@ Configurable feature branch activation and per-task isolated git worktrees:
 
 ### Per-Task Worktree Lifecycle (`useWorktrees: true` and `--worktrees`)
 - **Policy:** One recorded `worktreePolicy` `{ effective, source, skipReason, root }` applies to sequential subagent, parallel-DAG subagent, command, turbo, and second-pass runs. Effective means `useWorktrees: true` or `--worktrees`; `--no-worktrees`, disabled/absent config, `--sandbox` (`skipReason: "sandbox"`), and `--dry-run` (`skipReason: "dry-run"`) use the primary tree without creating worktrees. Single-unit, low-complexity, sequential-subagent, and turbo runs never skip effective worktrees.
-- **Preconditions (fail closed):** Verifies git availability, repository initialization, writability of `.sdw/worktrees/`, and absence of a worktree path or task-branch collision before dispatch. Any failure exits non-zero with an actionable error and creates no worktree, branch, or active dispatch; pre-existing paths, branches, and primary files are never deleted or overwritten.
+- **Preconditions (fail closed):** Verifies git availability, repository initialization, writability of `.sdw/worktrees/`, and absence of a worktree path or task-branch collision before dispatch. The workspace root must equal the git repository toplevel: the canonical (realpath) workspace root is compared with the canonical `git rev-parse --show-toplevel` result, and a mismatch fails with an actionable non-git-workspace error before any branch creation, worktree creation, or task dispatch (legitimate repository roots and linked git worktrees whose toplevel equals their own root pass). Any failure exits non-zero with an actionable error and creates no worktree, branch, or active dispatch; pre-existing paths, branches, and primary files are never deleted or overwritten.
+- **Command-mode preflight (spec 00387):** In command mode with effective worktrees, Step 4 preflights git availability, repository-root identity (workspace root equals `git rev-parse --show-toplevel`, spec 00390) and writability, and the worktree path and branch of *every* incomplete task, then creates all command-mode leases, before executing the first task command, commit, or completion record. Subagent dispatch applies the same shared root identity check before dispatch, including reused-lease redispatch. A path or branch collision on any later task therefore fails closed before task-1 runs, preserving pre-existing paths, branches, and primary working-tree changes. Each task still branches from the latest integrated primary `HEAD` when its turn comes (a still-clean pre-created lease is refreshed from `HEAD`), preserving sequential command-mode branching semantics.
 - **Creation:** For each dispatched task, creates an exclusive worktree and branch:
   `git worktree add .sdw/worktrees/{runId}/{taskId} -b task/{runId}/{taskId} HEAD`
-  Worktrees apply in every execution mode when effective; parallel wave creation is all-or-nothing, removing only freshly created empty worktrees and their branches on failure and recording the cleanup outcome on `state.parallelDag.worktreeCleanup` before failing closed.
+  Worktrees apply in every execution mode when effective; parallel wave creation is all-or-nothing, removing only freshly created empty worktrees and their branches on failure and recording the cleanup outcome on `state.parallelDag.worktreeCleanup` before failing closed. Command-mode partial lease creation failure likewise removes only freshly created clean worktrees and branches, records the outcome on `steps[4].worktreeCleanup` (also in the Step 4 failure output and `state.parallelDag.worktreeCleanup`), and exits non-zero before any task command.
 - **Execution & Integration:** Subagent or command worker implements in the worktree. Changes are committed inside the worktree (`task({specSlug}): {taskId}`) and integrated into the primary working tree via `git cherry-pick <commitSha>` one task at a time in finish-invocation order. The integration commit is tagged `sdw-checkpoint-{runId}-{taskId}`; no second checkpoint commit is created.
+- **Prompt path anchoring (spec 00389):** Worktree-mode subagent prompts and dispatch envelopes display the prompt and evidence destinations as absolute paths under the primary project state directory, so resolving the evidence path from the stated worktree working directory or from the primary root reaches the same primary state file. Prompt, evidence, and run-state files stay outside the worktree write fence while task edits remain inside the worktree; `resume` re-emits the same anchored evidence, prompt, and working-directory paths for an in-flight worktree task. Non-worktree prompt rendering keeps its relative paths, and command-mode environment paths (`SDW_EVIDENCE_FILE`, `SDW_PROMPT_FILE`, `SDW_WORKING_DIR`) stay absolute as before.
 - **Conflict Handling:** Cherry-pick conflicts halt execution with exit code 1; the conflicted worktree is preserved for operator inspection and no checkpoint is written for that task.
 - **Clean Removal:** Once integrated, removes the worktree via `git worktree remove` and deletes the actual task branch created for the task (`task/{runId}/{taskId}`, or the recorded `worktreeBranch`) via `git branch -D`, so a later re-dispatch is not blocked by a stale branch.
 - **Overrides:** `--worktrees` enables worktrees for the current run even when config is false; `--no-worktrees` and `--no-feature-branch` override configuration for the current run.
@@ -179,16 +181,18 @@ Step 4 turns each DAG task into a dispatched worker. Sequencing is sequential by
 - **Dispatch:** `node skills/sdw-run/scripts/sdw_run.cjs task next --run-id <runId> [--json]`
   - Rejects a second dispatch while a wave or task is in flight, naming the active task(s).
   - When parallel DAG dispatch is effective, accepts the ready wave tasks that are pairwise disjoint in files and ACs, are dependency-free relative to each other, share no generated/index file, and are not a test/implementation pair; emits one envelope per task, each bound to its own worktree under `.sdw/worktrees/{runId}/{taskId}` with branch `task/{runId}/{taskId}`.
+  - Parallel rejoin (spec 00391): when dispatch rejoins an active wave, the new task worktree branches from the recorded shared `baseCommit` of the active wave leases, never from current primary `HEAD` that sibling integrations may have advanced; the resolved base is recorded on the new lease, the task record, and the envelope `baseCommit`. Recorded active leases with conflicting or missing `baseCommit` values fail closed with recovery guidance (reconcile the leases to the single shared base or abandon the active wave, then retry) before any new worktree is created. A new wave with no active leases still branches from current primary `HEAD`.
   - Falls back to sequential dispatch with a named `fallbackReason` (`small-work`, `sandbox`, `turbo`, `no-worktrees`, `no-git`) when parallel dispatch cannot run; worktree path/branch/environment preflight failures fail closed before dispatch, and cleanup results for freshly created worktrees are recorded on `state.parallelDag.worktreeCleanup`.
   - Rejects dispatch when every pending task is blocked, naming the missing dependency.
   - Reports exhaustion (and prints the `resume` command) once every task is `completed`.
-- **Envelope:** `runId`, `specSlug`, `taskId`, `title`, `status`, `sequence`, `promptFile`, `promptBytes`, `evidenceFile`, `specPath`, `workingDir`, `acIds`, `dependencies`, `harness` (adapter, resolved model, `effort` as the effective value plus `requestedEffort`/`effectiveEffort`), `subagentBrief`, `finishCommand`, plus optional `worktree`, `worktreeBranch`, and `fallbackReason`. The spawn instruction's `use effort "<effort>"` text names the effective effort.
+- **Envelope:** `runId`, `specSlug`, `taskId`, `title`, `status`, `sequence`, `promptFile`, `promptBytes`, `evidenceFile`, `specPath`, `workingDir`, `acIds`, `dependencies`, `harness` (adapter, resolved model, `effort` as the effective value plus `requestedEffort`/`effectiveEffort`), `subagentBrief`, `finishCommand`, plus optional `worktree`, `worktreeBranch`, `baseCommit`, and `fallbackReason`. The spawn instruction's `use effort "<effort>"` text names the effective effort.
 - **Abandon:** `node skills/sdw-run/scripts/sdw_run.cjs task abandon --run-id <runId> --task <taskId> --reason "<why>"`
   - Returns the named task to `pending`, appends to `steps["4"].dispatch.abandonments`, removes only that task from the active set, and advances or clears the primary active id when the set empties.
 
 ### Task Finish Subcommand
 - **Command:** `node skills/sdw-run/scripts/sdw_run.cjs task finish --run-id <runId> --task <taskId> --evidence <evidencePath>`
 - **Dispatch Gate:** Only a task in the active set may be finished; a non-active id is rejected with code 1 naming the active task(s). Any active wave task may finish first, and integration is serialized one task at a time in finish-invocation order.
+- **Worktree Lease Gate (fail closed):** When worktrees are effective and a recorded active lease (or recorded task worktree) exists, `task finish` validates it with `validateActiveWorktreeLease` before evidence validation, security scanning, integration, checkpoint tagging, or task completion; the command-mode integration path shares this guard. A missing worktree (status `missing`), a corrupt or unreadable worktree (status `corrupt`), or a branch mismatch (status `mismatch`) rejects with exit `1`, names the recorded worktree path, expected branch, validation status, and recovery guidance (restore the recorded worktree at that path or abandon the task with `task abandon`, then retry), and leaves the task dispatched with the recorded path and task branch preserved and unowned primary working-tree changes untouched; no primary-tree evidence validation, commit, cherry-pick, or checkpoint tag occurs. Runs without a recorded worktree lease keep primary-tree behavior, and a valid recorded worktree retains the existing validation, security, integration, tag, and cleanup behavior.
 - **Validation Rules:**
   - `taskId`: Must match target DAG task.
   - `status`: Required; `success`, `partial`, `failed`, or `blocked`. Only `success` is accepted.
@@ -197,7 +201,7 @@ Step 4 turns each DAG task into a dispatched worker. Sequencing is sequential by
   - Write-set gate: `filesChanged` must stay inside the task write set derived from the dispatched task's `targetFiles` (test-pattern files allowed only for roles that may write tests, never implementation). A file outside the write set is accepted only when the specification references it in a normative section and the evidence declares it with a non-empty reason via `writeSetDeclarations: [{ path, reason }]`; such a file is recorded as `writeSetExtensions` on the completed task and is included in the checkpoint commit. Every other out-of-set entry is rejected naming the path and the task stays dispatched. Each Exact-files path inside the write set that evidence neither changed nor waived with a reason is flagged and rejected.
   - `tests`: Optional or empty array `[]` for non-testable tasks (e.g. docs, configs). Each entry is `{ name, status, command, result }`; `name` must be a non-empty string and `status` must be one of `passed`, `failed`, `skipped`. For a turbo task whose specification declares regression test files, each declared file needs at least one `passed` entry whose `name` or `command` names that declared file; otherwise the evidence is rejected naming the file and the passing-entry requirement, and the task stays dispatched.
   - `summary`: Non-empty string.
-- **Change Corroboration:** Dispatch records a baseline of the already-dirty paths with a SHA-256 of each. In the primary tree, at least one `filesChanged` path must be dirty now and either clean at dispatch or with different content, so edits inherited from an earlier task never corroborate. Non-git workspaces fall back to existence. Empty worktrees in worktree mode are rejected with code 1, except an explicit `noChange` completion (validated per the `filesChanged` rule above): it is accepted without corroboration and its task worktree and branch are removed (or recorded under `state.worktrees` for pruning when git refuses).
+- **Change Corroboration:** Dispatch records a baseline of the already-dirty paths with a SHA-256 of each. In the primary tree, at least one `filesChanged` path must be dirty now and either clean at dispatch or with different content, so edits inherited from an earlier task never corroborate. Non-git workspaces fall back to existence. Empty worktrees in worktree mode are rejected with code 1, except an explicit `noChange` completion (validated per the `filesChanged` rule above): it is accepted without corroboration and its task worktree and branch are removed (or recorded under `state.worktrees` for pruning when git refuses). Worktree `noChange` corroboration (spec 00388, shared by `task finish` and command-mode completion) checks the recorded lease `baseCommit`, never current primary HEAD: a clean porcelain worktree whose HEAD equals that base commit is accepted even after sibling integrations advance primary HEAD, and only that clean base worktree and matching base branch are removed; uncommitted changes, untracked files, or commits beyond the base reject the claim and preserve the worktree and branch. Primary-tree `noChange` corroboration stays against the dispatch baseline unchanged.
 - **DAG Dependency Gate:** Rejects completion if upstream DAG dependencies are not yet completed.
 
 ### Per-Task Checkpoint Save
@@ -234,7 +238,7 @@ Prohibitions carried by every prompt: no `git commit`/`push`/`branch`/`checkout`
 
 ### Worktree Integration (All Execution Modes)
 - Task worktrees are created for every dispatched task in sequential subagent, parallel-DAG subagent, command, turbo, and second-pass modes when worktrees are effective (`useWorktrees: true` or `--worktrees`); `--no-worktrees`, `--sandbox`, and `--dry-run` create none and record the disabled source or skip reason (`sandbox` or `dry-run`).
-- In command mode, task worktrees branch sequentially from latest primary tree `HEAD`. In parallel-DAG subagent mode, each co-dispatchable wave task gets its own worktree at dispatch time and the primary tree is reserved for orchestration, integration, and state.
+- In command mode, every incomplete task is preflighted and its lease created before the first task command runs (spec 00387), and task worktrees branch sequentially from latest primary tree `HEAD` when each task's turn comes. In parallel-DAG subagent mode, each co-dispatchable wave task gets its own worktree at dispatch time and the primary tree is reserved for orchestration, integration, and state; a rejoin dispatch branches from the active wave's recorded shared lease `baseCommit` (fail-closed on conflicting or missing recorded bases), while a fresh wave branches from current primary `HEAD` (spec 00391).
 - Task changes are committed inside the worktree (`task({specSlug}): {taskId}`).
 - The commit is cherry-picked into the primary tree one integration at a time, serialized in finish-invocation order; wave tasks are file- and AC-disjoint, so the resulting tree is order-independent.
 - On success, the worktree and the actual created branch (`task/{runId}/{taskId}`, or the recorded `worktreeBranch`) are removed (`git worktree remove` and `git branch -D`).
diff --git a/.agents/skills/sdw-run/scripts/harness_adapters.cjs b/.agents/skills/sdw-run/scripts/harness_adapters.cjs
index 3908853..22a2351 100644
--- a/.agents/skills/sdw-run/scripts/harness_adapters.cjs
+++ b/.agents/skills/sdw-run/scripts/harness_adapters.cjs
@@ -273,6 +273,24 @@ function resolveEffectiveEffort(requestedEffort, model, config) {
   };
 }
 
+/**
+ * Encodes a resolved effective effort into the spawn model reference as
+ * `provider/model#variant` (spec 00398). Only real ranked efforts suffix;
+ * absent, `default`, invalid, and `current` models keep the plain reference
+ * so the host default applies and no effort is invented. An existing
+ * `#variant` suffix is replaced by the effective effort. Never throws.
+ */
+function encodeModelReference(model, effort) {
+  if (typeof model !== 'string') return model === undefined ? null : model;
+  const trimmed = model.trim();
+  if (!trimmed) return trimmed;
+  const base = trimmed.split('#')[0];
+  if (!base || base === 'current') return base || trimmed;
+  const eff = typeof effort === 'string' ? effort.trim().toLowerCase() : '';
+  if (!EFFORT_RANK.includes(eff)) return base;
+  return `${base}#${eff}`;
+}
+
 function resolveDispatchModel(taskContext = {}, options = {}) {
   const subagentDefaults = (options.config && options.config.harness && options.config.harness.subagent) || {};
   const llmRole = taskRoleToLlmRole(taskContext.role);
@@ -313,6 +331,7 @@ function resolveDispatchModel(taskContext = {}, options = {}) {
   const resolved = resolveEffectiveEffort(requestedEffort, model, options.config || {});
   return {
     model,
+    modelRef: encodeModelReference(model, resolved.effectiveEffort),
     effort: resolved.effectiveEffort,
     requestedEffort: resolved.requestedEffort,
     effectiveEffort: resolved.effectiveEffort,
@@ -346,7 +365,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
   const promptText = promptFile
     ? `Read ${promptFile} and execute it exactly as written, then report back per its report contract.`
     : (taskContext.promptContent || '');
-  const { model, effort, requestedEffort, effectiveEffort, llmRole } = resolveDispatchModel(taskContext, options);
+  const { model, modelRef, effort, requestedEffort, effectiveEffort, llmRole } = resolveDispatchModel(taskContext, options);
   // Escape order matters: backslash first, then the characters that stay
   // shell-active inside double quotes (" $ `), so the quoted argument is inert.
   const escapedPromptText = promptText
@@ -377,6 +396,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         mode: 'cli',
         command,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -393,6 +413,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         mode: 'cli',
         command,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -406,6 +427,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         mode: 'cli',
         command,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -420,6 +442,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         mode: 'cli',
         command,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -435,6 +458,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         mode: 'cli',
         command,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -451,6 +475,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         mode: 'cli',
         command,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -467,6 +492,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         instruction,
         promptFile,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -484,6 +510,7 @@ function formatDispatch(adapterName, taskContext = {}, options = {}) {
         instruction,
         promptFile,
         model,
+        modelRef,
         effort,
         requestedEffort,
         effectiveEffort
@@ -539,6 +566,7 @@ module.exports = {
   ADAPTER_ALIASES,
   resolveCanonicalAdapter,
   resolveEffectiveEffort,
+  encodeModelReference,
   resolveDispatchModel,
   isSessionEvidence,
   detectHarness,
diff --git a/.agents/skills/sdw-run/scripts/implementation_runner.cjs b/.agents/skills/sdw-run/scripts/implementation_runner.cjs
index 77fb373..76125ab 100644
--- a/.agents/skills/sdw-run/scripts/implementation_runner.cjs
+++ b/.agents/skills/sdw-run/scripts/implementation_runner.cjs
@@ -169,8 +169,14 @@ function renderTaskPrompt(options) {
   const evidenceFileRel = normalizePath(path.relative(root, evidenceFileAbs));
 
   const workingDirRel = (useWorktrees && taskWorktreeRel) ? normalizePath(taskWorktreeRel) : '.';
+  // Spec 00389: in worktree mode the worker's working directory is the task
+  // worktree, so a relative evidence destination would resolve inside the
+  // worktree state tree. Anchor the evidence destination (and, via the
+  // dispatch envelope, the prompt destination) to the absolute primary
+  // project state path. Non-worktree rendering stays relative (AC5).
+  const worktreeAnchoredPaths = Boolean(useWorktrees && taskWorktreeRel);
   const workingDirDisplay = absolutePaths ? normalizePath(root) : workingDirRel;
-  const evidenceDisplay = absolutePaths ? normalizePath(evidenceFileAbs) : evidenceFileRel;
+  const evidenceDisplay = (absolutePaths || worktreeAnchoredPaths) ? normalizePath(evidenceFileAbs) : evidenceFileRel;
 
   const coveredAcs = Array.isArray(task.coveredAcs) ? task.coveredAcs : [];
   const normalizedAcs = Array.isArray(specAcs)
@@ -420,7 +426,7 @@ function renderTaskPrompt(options) {
   } else {
     prompt += `Run this once the evidence file exists:\n`;
     prompt += `\`\`\`bash\n`;
-    prompt += `node "${normalizePath(path.join(__dirname, 'sdw_run.cjs'))}" task finish --run-id ${runId} --task ${task.id} --evidence ${absolutePaths ? `"${evidenceDisplay}"` : evidenceFileRel}${absolutePaths ? ` --root "${normalizePath(root)}"` : ''}\n`;
+    prompt += `node "${normalizePath(path.join(__dirname, 'sdw_run.cjs'))}" task finish --run-id ${runId} --task ${task.id} --evidence ${(absolutePaths || worktreeAnchoredPaths) ? `"${evidenceDisplay}"` : evidenceFileRel}${(absolutePaths || worktreeAnchoredPaths) ? ` --root "${normalizePath(root)}"` : ''}\n`;
     prompt += `\`\`\`\n`;
   }
 
@@ -506,9 +512,10 @@ function checkTaskDependencies(dagPlan, taskId, completedTaskIds = new Set()) {
  * Preflights the git/worktree environment before any worktree write.
  *
  * Fails closed with an actionable error naming the exact condition: git
- * unavailable, workspace not a git repository, worktree root not a writable
- * directory, or an existing worktree path/branch collision. Never creates,
- * moves, or deletes anything.
+ * unavailable, workspace not a git repository, workspace root differing from
+ * the git repository toplevel (nested non-git workspace), worktree root not
+ * a writable directory, or an existing worktree path/branch collision.
+ * Never creates, moves, or deletes anything.
  */
 function preflightWorktreeEnvironment(targetRoot) {
   const root = targetRoot ? path.resolve(targetRoot) : process.cwd();
@@ -527,6 +534,38 @@ function preflightWorktreeEnvironment(targetRoot) {
     throw new Error(`Cannot create git worktree: workspace at "${normalizePath(root)}" is not a git repository.`);
   }
 
+  // Spec 00390: the workspace root must be its own git repository root.
+  // `git rev-parse --is-inside-work-tree` also succeeds for a directory
+  // nested inside a parent repository, which would otherwise create task
+  // branches in that parent repository. Compare canonical (realpath) paths
+  // so legitimate repository roots, linked worktrees, and symlinked roots
+  // whose toplevel equals their own root still pass.
+  const topProc = spawnSync('git', ['rev-parse', '--show-toplevel'], {
+    cwd: root,
+    encoding: 'utf8',
+    stdio: ['ignore', 'pipe', 'ignore']
+  });
+  const toplevel = topProc.error || topProc.status !== 0 ? '' : String(topProc.stdout || '').trim();
+  if (!toplevel) {
+    throw new Error(`Cannot create git worktree: workspace at "${normalizePath(root)}" is not a git repository root; git could not resolve its repository toplevel.`);
+  }
+  const canonicalPath = (value) => {
+    const resolved = path.resolve(value);
+    try {
+      return normalizePath(fs.realpathSync(resolved));
+    } catch (e) {
+      return normalizePath(resolved);
+    }
+  };
+  const canonicalRoot = canonicalPath(root);
+  const canonicalTop = canonicalPath(path.resolve(root, toplevel));
+  const samePath = process.platform === 'win32'
+    ? canonicalRoot.toLowerCase() === canonicalTop.toLowerCase()
+    : canonicalRoot === canonicalTop;
+  if (!samePath) {
+    throw new Error(`Cannot create git worktree: workspace at "${normalizePath(root)}" is a nested non-git workspace (non-git-workspace): git resolves its repository toplevel to "${canonicalTop}", not to the workspace root; initialize the workspace as its own git repository (git init) or run sdw-run from the repository root "${canonicalTop}".`);
+  }
+
   const worktreeRootAbs = path.join(root, '.sdw', 'worktrees');
   if (fs.existsSync(worktreeRootAbs)) {
     let stat;
@@ -722,26 +761,42 @@ function hasNewTrackedChanges(root, baseline) {
 /**
  * Whether a task worktree carries changes a no-change claim must not skip
  * (spec 00123 review): any `git status --porcelain` entry (tracked edits,
- * staged files, untracked files) or a worktree HEAD that has diverged from
- * the primary HEAD through commits made inside the worktree. A status or
- * rev-parse that cannot run fails closed with true.
+ * staged files, untracked files) or commits made inside the worktree past
+ * its recorded lease base commit. When a base commit is known the worktree
+ * HEAD is compared to it, so a clean worktree still at its base is accepted
+ * even after a sibling integration advances the primary HEAD (spec 00388);
+ * without one the legacy conservative comparison to the primary HEAD applies.
+ * A status or rev-parse that cannot run fails closed with true.
  */
-function hasWorktreeChanges(worktreeAbs, primaryRoot) {
+function hasWorktreeChanges(worktreeAbs, primaryRoot, baseCommit) {
+  let primary = primaryRoot;
+  let expectedBase = typeof baseCommit === 'string' && baseCommit.trim() ? baseCommit.trim() : null;
+  if (primaryRoot && typeof primaryRoot === 'object') {
+    primary = primaryRoot.primaryRoot || null;
+    if (!expectedBase && typeof primaryRoot.baseCommit === 'string' && primaryRoot.baseCommit.trim()) {
+      expectedBase = primaryRoot.baseCommit.trim();
+    }
+  }
   if (!worktreeAbs || !fs.existsSync(worktreeAbs)) return false;
-  const statusProc = spawnSync('git', ['status', '--porcelain'], {
+  const statusProc = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], {
     cwd: worktreeAbs,
     encoding: 'utf8',
     stdio: ['ignore', 'pipe', 'ignore']
   });
   if (statusProc.status !== 0) return true;
   if (String(statusProc.stdout || '').trim()) return true;
-  if (primaryRoot) {
-    const revParse = (cwd) => {
-      const proc = spawnSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
-      return proc.status === 0 && proc.stdout ? proc.stdout.trim() : null;
-    };
+  const revParse = (cwd) => {
+    const proc = spawnSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
+    return proc.status === 0 && proc.stdout ? proc.stdout.trim() : null;
+  };
+  if (expectedBase) {
+    const worktreeHead = revParse(worktreeAbs);
+    if (!worktreeHead) return true;
+    return worktreeHead !== expectedBase;
+  }
+  if (primary) {
     const worktreeHead = revParse(worktreeAbs);
-    const primaryHead = revParse(primaryRoot);
+    const primaryHead = revParse(primary);
     if (!worktreeHead || !primaryHead) return true;
     if (worktreeHead !== primaryHead) return true;
   }
diff --git a/.agents/skills/sdw-run/scripts/prompt_templates.cjs b/.agents/skills/sdw-run/scripts/prompt_templates.cjs
index 092f702..6fed85e 100644
--- a/.agents/skills/sdw-run/scripts/prompt_templates.cjs
+++ b/.agents/skills/sdw-run/scripts/prompt_templates.cjs
@@ -109,6 +109,24 @@ function resolvedIdentityValue(value) {
   return text;
 }
 
+function encodeModelReference(model, effort) {
+  const text = resolvedIdentityValue(model);
+  if (!text) return text;
+  try {
+    const harnessMod = require('./harness_adapters.cjs');
+    if (harnessMod && typeof harnessMod.encodeModelReference === 'function') {
+      return harnessMod.encodeModelReference(text, resolvedIdentityValue(effort));
+    }
+  } catch (_) {
+    // fall through to the local encoding rule below
+  }
+  const base = text.split('#')[0];
+  if (!base || base === 'current') return base || text;
+  const eff = resolvedIdentityValue(effort);
+  if (!eff || !['low', 'medium', 'high', 'xhigh', 'max'].includes(eff.toLowerCase())) return base;
+  return `${base}#${eff.toLowerCase()}`;
+}
+
 function renderDispatchIdentity(options = {}) {
   const opts = options || {};
   const provider = resolvedIdentityValue(opts.provider);
@@ -117,10 +135,11 @@ function renderDispatchIdentity(options = {}) {
   const requestedEffort = resolvedIdentityValue(opts.requestedEffort);
   const effectiveEffort = resolvedIdentityValue(
     opts.effectiveEffort !== undefined ? opts.effectiveEffort : opts.effort);
+  const modelRef = resolvedIdentityValue(opts.modelRef) || encodeModelReference(model, effectiveEffort);
   const lines = [
     '## Dispatch Identity',
     `- Provider: ${provider || 'unresolved'}`,
-    `- Model: ${model || 'unresolved'}`,
+    `- Model: ${modelRef || 'unresolved'}`,
     `- Effective effort: ${effectiveEffort || 'unresolved'}`,
     `- Harness: ${harness || 'unresolved'}`
   ];
@@ -308,10 +327,12 @@ function resolveDispatchIdentity(role, options = {}) {
     }
   }
 
+  const modelRef = firstIdentityOption(opts.modelRef, model ? encodeModelReference(model, effectiveEffort) : null);
   return {
     role: roleId,
     provider,
     model,
+    modelRef,
     requestedEffort,
     effectiveEffort,
     harness
@@ -326,6 +347,7 @@ module.exports = {
   ROLE_LLM_ROLES,
   loadRoleBriefs,
   resolveDispatchIdentity,
+  encodeModelReference,
   renderDispatchIdentity,
   renderRoleBriefBlock,
   prependRoleBrief
diff --git a/.agents/skills/sdw-run/scripts/sdw_run.cjs b/.agents/skills/sdw-run/scripts/sdw_run.cjs
index 23c0a71..afc2548 100644
--- a/.agents/skills/sdw-run/scripts/sdw_run.cjs
+++ b/.agents/skills/sdw-run/scripts/sdw_run.cjs
@@ -2524,6 +2524,22 @@ function cmdRun(options) {
   let activeBranch = currentBranch;
   let branchReused = false;
 
+  // Spec 00390: when worktrees are effective, the shared root identity
+  // preflight (workspace root must equal the git toplevel) runs before any
+  // feature-branch activation, so a nested non-git workspace fails closed
+  // with no branch creation, worktree creation, or dispatch. Dry-run has
+  // already returned above; sandbox runs execute in a clone that is its own
+  // repository root and never create worktrees.
+  if (useWorktrees && !options.sandbox && startStep <= 4) {
+    try {
+      implementationRunner.preflightWorktreeEnvironment(targetRoot);
+    } catch (wtErr) {
+      console.error(`[sdw-run] ${wtErr.message}`);
+      options._runResult = { error: wtErr.message };
+      return 1;
+    }
+  }
+
   // Feature branch activation before step 1 (AC6, AC8)
   // Dirty working trees are allowed: execution proceeds independently of git
   // state and delivery commits stage only tracked spec files (scoped commits).
@@ -3158,20 +3174,90 @@ function cmdRun(options) {
       // AC21: execute implementation.command once per DAG task
       console.log(`[Step 4: Implementation] Running in command mode for ${dagPlan.tasks.length} task(s)...`);
 
+      const completedTaskIds = new Set(
+        Object.keys(state.steps[4].tasks || {}).filter(k => state.steps[4].tasks[k].status === 'completed')
+      );
+
+      // Spec 00387 AC1-AC4: when worktrees are effective, preflight every
+      // incomplete task (git availability, repository root, writability, and
+      // each task worktree path and branch) and create all leases before the
+      // first task command executes, commits, or records completion. A
+      // later-task collision therefore fails closed with no task executed.
+      // Partial lease creation removes only freshly created clean leases and
+      // records the cleanup outcome; pre-existing paths, branches, and
+      // primary working-tree changes are never touched.
+      const commandWorktreeLeases = new Map();
       if (useWorktrees) {
-        const gitCheck = spawnSync('git', ['--version'], { cwd: targetRoot, encoding: 'utf8' });
-        const hasGitDir = fs.existsSync(path.join(targetRoot, '.git'));
-        if (gitCheck.status !== 0 || !hasGitDir) {
-          console.error('[Step 4: Worktree] Git unavailable or not a git repository for worktree operations.');
-          state = stateManager.updateStepState(targetRoot, state.runId, 4, 'worktree_failure', { error: 'Git unavailable' });
+        const pendingTasks = dagPlan.tasks.filter(task => !completedTaskIds.has(task.id));
+        try {
+          // Spec 00390: the shared root identity check runs before any
+          // command-mode lease creation or task command execution.
+          implementationRunner.preflightWorktreeEnvironment(targetRoot);
+          for (const task of pendingTasks) {
+            implementationRunner.preflightTaskWorktree(targetRoot, state.runId, task.id);
+          }
+          const sharedBaseCommit = getBaseCommit(targetRoot) || null;
+          for (const task of pendingTasks) {
+            const wtInfo = implementationRunner.createTaskWorktree(
+              targetRoot, state.runId, task.id,
+              sharedBaseCommit ? { baseCommit: sharedBaseCommit } : {}
+            );
+            commandWorktreeLeases.set(task.id, wtInfo);
+            recordWorktreeLease(state, {
+              taskId: task.id,
+              path: wtInfo.worktreeRel,
+              worktreeRel: wtInfo.worktreeRel,
+              branch: wtInfo.branch,
+              baseCommit: wtInfo.baseCommit,
+              status: 'active'
+            });
+          }
+          if (pendingTasks.length > 0) {
+            state = stateManager.saveRunState(targetRoot, state);
+          }
+        } catch (wtErr) {
+          const worktreeCleanup = [];
+          for (const [taskId, wtInfo] of commandWorktreeLeases) {
+            const cleaned = cleanupNoChangeTaskWorktree(targetRoot, {
+              worktreeRel: wtInfo.worktreeRel,
+              branches: [wtInfo.branch],
+              baseCommit: wtInfo.baseCommit
+            });
+            worktreeCleanup.push({
+              taskId,
+              worktreeRel: wtInfo.worktreeRel,
+              worktreeRemoved: cleaned.worktreeRemoved,
+              branchesDeleted: cleaned.branchesDeleted,
+              branchesRemaining: cleaned.branchesRemaining,
+              pruneRequired: cleaned.pruneRequired
+            });
+            recordWorktreeLease(state, {
+              taskId,
+              path: wtInfo.worktreeRel,
+              worktreeRel: wtInfo.worktreeRel,
+              branch: wtInfo.branch,
+              baseCommit: wtInfo.baseCommit,
+              status: cleaned.pruneRequired ? 'prune_required_partial_creation_cleanup' : 'removed_partial_creation_cleanup',
+              cleanup: cleaned
+            });
+          }
+          if (worktreeCleanup.length > 0) {
+            state.steps[4].worktreeCleanup = worktreeCleanup;
+            state.parallelDag = {
+              ...(state.parallelDag && typeof state.parallelDag === 'object' ? state.parallelDag : {}),
+              worktreeCleanup
+            };
+            stateManager.saveRunState(targetRoot, state);
+          }
+          console.error(`[Step 4: Worktree] Error creating worktree: ${wtErr.message}`);
+          state = stateManager.updateStepState(targetRoot, state.runId, 4, 'worktree_failure', {
+            error: wtErr.message,
+            ...(worktreeCleanup.length > 0 ? { worktreeCleanup } : {})
+          });
           return 1;
         }
       }
 
-      const completedTaskIds = new Set(
-        Object.keys(state.steps[4].tasks || {}).filter(k => state.steps[4].tasks[k].status === 'completed')
-      );
-
       for (const task of dagPlan.tasks) {
         if (completedTaskIds.has(task.id)) {
           console.log(`  + [${task.id}] Already completed.`);
@@ -3189,24 +3275,63 @@ function cmdRun(options) {
 
         let wtInfo = null;
         if (useWorktrees) {
-          // AC1/AC4: branch from latest integrated commit of primary tree,
-          // failing closed on git/collision/writability preflight errors.
-          try {
-            wtInfo = implementationRunner.createTaskWorktree(targetRoot, state.runId, task.id);
-            state.worktrees = Array.isArray(state.worktrees) ? state.worktrees : [];
-            recordWorktreeLease(state, {
-              taskId: task.id,
-              path: wtInfo.worktreeRel,
-              worktreeRel: wtInfo.worktreeRel,
-              branch: wtInfo.branch,
-              baseCommit: wtInfo.baseCommit,
-              status: 'active'
-            });
-            state = stateManager.saveRunState(targetRoot, state);
-          } catch (wtErr) {
-            console.error(`[Step 4: Worktree] Error creating worktree: ${wtErr.message}`);
-            state = stateManager.updateStepState(targetRoot, state.runId, 4, 'worktree_failure', { error: wtErr.message });
-            return 1;
+          // Spec 00387: use the lease preflighted and created before the
+          // first task command. Preserve sequential command-mode branching:
+          // when an earlier task integrated and HEAD moved past this lease's
+          // base, replace the still-clean lease from the latest HEAD before
+          // this task's command runs.
+          wtInfo = commandWorktreeLeases.get(task.id) || null;
+          if (!wtInfo) {
+            try {
+              wtInfo = implementationRunner.createTaskWorktree(targetRoot, state.runId, task.id);
+              commandWorktreeLeases.set(task.id, wtInfo);
+              state.worktrees = Array.isArray(state.worktrees) ? state.worktrees : [];
+              recordWorktreeLease(state, {
+                taskId: task.id,
+                path: wtInfo.worktreeRel,
+                worktreeRel: wtInfo.worktreeRel,
+                branch: wtInfo.branch,
+                baseCommit: wtInfo.baseCommit,
+                status: 'active'
+              });
+              state = stateManager.saveRunState(targetRoot, state);
+            } catch (wtErr) {
+              console.error(`[Step 4: Worktree] Error creating worktree: ${wtErr.message}`);
+              state = stateManager.updateStepState(targetRoot, state.runId, 4, 'worktree_failure', { error: wtErr.message });
+              return 1;
+            }
+          } else {
+            const currentHead = getBaseCommit(targetRoot);
+            if (currentHead && wtInfo.baseCommit && currentHead !== wtInfo.baseCommit) {
+              const cleaned = cleanupNoChangeTaskWorktree(targetRoot, {
+                worktreeRel: wtInfo.worktreeRel,
+                branches: [wtInfo.branch],
+                baseCommit: wtInfo.baseCommit
+              });
+              if (!cleaned.worktreeRemoved || cleaned.pruneRequired) {
+                const errMsg = `Cannot refresh command-mode worktree lease for ${task.id} from the latest HEAD: the pre-created lease at ${wtInfo.worktreeRel} is not a clean removable worktree; refusing to proceed.`;
+                console.error(`[Step 4: Worktree] ${errMsg}`);
+                state = stateManager.updateStepState(targetRoot, state.runId, 4, 'worktree_failure', { error: errMsg });
+                return 1;
+              }
+              try {
+                wtInfo = implementationRunner.createTaskWorktree(targetRoot, state.runId, task.id);
+                commandWorktreeLeases.set(task.id, wtInfo);
+                recordWorktreeLease(state, {
+                  taskId: task.id,
+                  path: wtInfo.worktreeRel,
+                  worktreeRel: wtInfo.worktreeRel,
+                  branch: wtInfo.branch,
+                  baseCommit: wtInfo.baseCommit,
+                  status: 'active'
+                });
+                state = stateManager.saveRunState(targetRoot, state);
+              } catch (wtErr) {
+                console.error(`[Step 4: Worktree] Error creating worktree: ${wtErr.message}`);
+                state = stateManager.updateStepState(targetRoot, state.runId, 4, 'worktree_failure', { error: wtErr.message });
+                return 1;
+              }
+            }
           }
         }
 
@@ -3249,6 +3374,25 @@ function cmdRun(options) {
           return 1;
         }
 
+        // Spec 00386 step 2: command-mode integration shares the task-finish
+        // fail-closed lease guard. Validate the just-created lease before
+        // evidence validation or integration so a worker-deleted, corrupt,
+        // or branch-switched worktree cannot fall back to the primary tree.
+        if (useWorktrees && wtInfo) {
+          const commandLeaseValidation = validateActiveWorktreeLease(targetRoot, {
+            taskId: task.id,
+            path: wtInfo.worktreeRel,
+            worktreeRel: wtInfo.worktreeRel,
+            branch: wtInfo.branch
+          });
+          if (!commandLeaseValidation.ok) {
+            const errMsg = commandLeaseValidation.reason;
+            console.error(`[Step 4: Implementation] ${errMsg}`);
+            state = stateManager.updateStepState(targetRoot, state.runId, 4, 'failed', { error: errMsg, task: task.id });
+            return 1;
+          }
+        }
+
         // Validate evidence file. Mirror cmdTaskFinish: ordered-step units
         // carry their orderedStepNumber as the coverage key and overflow
         // units (coveredAcs []) use the 0 sentinel, so empty acIds is valid
@@ -3314,10 +3458,12 @@ function cmdRun(options) {
         // Corroborate the empty claim against the tree (spec 00123 review),
         // mirroring `task finish`: reject when tracked changes were made
         // since the command baseline so the edits are never accepted
-        // unattributed or orphaned in the task worktree.
+        // unattributed or orphaned in the task worktree. Worktree mode
+        // compares against the lease base commit (spec 00388), so a clean
+        // worktree at its base is accepted after primary HEAD advanced.
         if (commandNoChange) {
           const unattributedChanges = useWorktrees && wtInfo
-            ? implementationRunner.hasWorktreeChanges(wtInfo.worktreeAbs, targetRoot)
+            ? implementationRunner.hasWorktreeChanges(wtInfo.worktreeAbs, targetRoot, wtInfo.baseCommit || null)
             : implementationRunner.hasNewTrackedChanges(targetRoot, commandBaseline);
           if (unattributedChanges) {
             const errMsg = `Task ${task.id} claims no change but the ${useWorktrees && wtInfo ? 'task working tree' : 'primary working tree'} contains tracked changes made since dispatch; refusing the no-change completion.`;
@@ -3824,7 +3970,7 @@ function cmdRun(options) {
         if (isSubagent) {
           console.log(`\n[Step 5: Conformance Scoring] Dispatched fresh-context judge subagent [mode: subagent, criticity: ${judgeBundle.criticity}].`);
           console.log(`Judge envelope: ${JSON.stringify(envelope, null, 2)}`);
-          const judgeModelEffort = formatModelEffortInstruction((envelope && envelope.model) || judgeMeta.model, (envelope && envelope.effort) || judgeMeta.effort);
+          const judgeModelEffort = formatModelEffortInstruction((envelope && envelope.model) || judgeMeta.model, (envelope && envelope.effort) || judgeMeta.effort, envelope && envelope.modelRef);
           console.log(`Spawn one fresh-context subagent to evaluate conformance against ${judgePaths.promptFileRel}${judgeModelEffort ? ` ${judgeModelEffort}` : ''}`);
           console.log(`When the judge subagent completes, submit the verdict JSON with:`);
           console.log(`  node "${runCommandPath()}" score submit --run-id ${state.runId} --verdict ${judgePaths.verdictFileRel}${followUpRootFlag(targetRoot)}`);
@@ -4352,7 +4498,7 @@ function cmdRun(options) {
 
       console.log(`\n[Step 7: Delegated Review] Dispatched fresh-context reviewer subagent [round: ${currentRound}/${reviewConfig.maxIterations}, mode: subagent]`);
       console.log(`Reviewer envelope: ${JSON.stringify(envelope, null, 2)}`);
-      const reviewerModelEffort = formatModelEffortInstruction(envelope && envelope.model, envelope && envelope.effort);
+      const reviewerModelEffort = formatModelEffortInstruction(envelope && envelope.model, envelope && envelope.effort, envelope && envelope.modelRef);
       console.log(`Spawn one fresh-context reviewer subagent to evaluate code changes against ${reviewPaths.promptFileRel}${reviewerModelEffort ? ` ${reviewerModelEffort}` : ''}`);
       console.log(`When review completes, submit report JSON with:`);
       console.log(`  node "${runCommandPath()}" review submit --run-id ${state.runId} --report ${reviewPaths.reportFileRel}${followUpRootFlag(targetRoot)}`);
@@ -5435,10 +5581,17 @@ function readSpecAcsForState(targetRoot, state) {
   }
 }
 
-function formatModelEffortInstruction(model, effort) {
+function formatModelEffortInstruction(model, effort, modelRef) {
   const parts = [];
-  if (model === 'current') {
+  const encoded = typeof modelRef === 'string' && modelRef.trim()
+    ? modelRef.trim()
+    : (typeof harnessAdapters.encodeModelReference === 'function'
+      ? harnessAdapters.encodeModelReference(model, effort)
+      : model);
+  if (model === 'current' || encoded === 'current') {
     parts.push('Use model "current": inherit the current host model');
+  } else if (encoded) {
+    parts.push(`Use model "${encoded}"`);
   } else if (model) {
     parts.push(`Use model "${model}"`);
   }
@@ -5887,6 +6040,54 @@ function dispatchNextTask(context) {
 
   let worktrees = new Map();
   if (worktreesEffective) {
+    // Spec 00390: the shared root identity check runs on every subagent
+    // dispatch, including reused-lease redispatch, before any worktree or
+    // branch creation and before the task is recorded as dispatched.
+    try {
+      implementationRunner.preflightWorktreeEnvironment(targetRoot);
+    } catch (wtErr) {
+      return { ok: false, state, reason: wtErr.message };
+    }
+    // Spec 00391: a parallel rejoin branches from the active wave's recorded
+    // shared lease baseCommit, not current primary HEAD (which sibling
+    // integrations may have advanced). Recorded active leases that conflict
+    // or lack a baseCommit fail closed before any worktree creation; with no
+    // recorded active leases, legacy resume behavior falls back to HEAD.
+    let rejoinBaseCommit = null;
+    if (rejoinCandidate) {
+      const activeLeaseIds = Array.from(new Set(
+        [...activeIds, dispatch.activeTaskId].filter(Boolean)
+      ));
+      const recordedActiveLeases = [];
+      for (const lease of (Array.isArray(state.worktrees) ? state.worktrees : [])) {
+        if (!lease || !activeLeaseIds.includes(lease.taskId)) continue;
+        if (lease.status && lease.status !== 'active') continue;
+        recordedActiveLeases.push({
+          taskId: lease.taskId,
+          baseCommit: typeof lease.baseCommit === 'string' && lease.baseCommit.trim()
+            ? lease.baseCommit.trim()
+            : null
+        });
+      }
+      if (recordedActiveLeases.length > 0) {
+        const missing = recordedActiveLeases.filter((entry) => !entry.baseCommit);
+        const distinct = Array.from(new Set(
+          recordedActiveLeases.map((entry) => entry.baseCommit).filter(Boolean)
+        ));
+        if (missing.length > 0 || distinct.length !== 1) {
+          const detail = recordedActiveLeases
+            .map((entry) => `${entry.taskId}=${entry.baseCommit || 'missing'}`)
+            .join(', ');
+          return {
+            ok: false,
+            state,
+            reason: `Cannot rejoin active parallel wave for task ${rejoinCandidate.id}: active worktree leases have conflicting or missing baseCommit values (${detail}). `
+              + `Recover by reconciling the active wave worktree leases to the single shared baseCommit they branched from, or abandon the active wave tasks, then retry. No worktree was created for ${rejoinCandidate.id}.`
+          };
+        }
+        rejoinBaseCommit = distinct[0];
+      }
+    }
     const reusedLeases = new Map();
     for (const task of selected) {
       const lease = findRecordedWorktreeLease(state, task.id);
@@ -5908,7 +6109,7 @@ function dispatchNextTask(context) {
     }
     const createdFresh = [];
     try {
-      const sharedBaseCommit = getBaseCommit(targetRoot) || null;
+      const sharedBaseCommit = rejoinBaseCommit || getBaseCommit(targetRoot) || null;
       for (const task of selected) {
         if (!reusedLeases.has(task.id)) {
           implementationRunner.preflightTaskWorktree(targetRoot, state.runId, task.id);
@@ -6046,11 +6247,17 @@ function dispatchNextTask(context) {
       projectContext: buildProjectContextSection(targetRoot, [specSlug, readyTask.id, readyTask.title, ...(Array.isArray(readyTask.targetFiles) ? readyTask.targetFiles : [])].join(' '))
     });
 
-    const displayPrompt = sandboxed ? normalizePath(rendered.promptFileAbs) : rendered.promptFileRel;
-    const displayEvidence = sandboxed ? normalizePath(rendered.evidenceFileAbs) : rendered.evidenceFileRel;
+    // Spec 00389: worktree-bound subagent dispatches anchor the prompt and
+    // evidence destinations to the absolute primary state paths so they
+    // resolve identically from the worktree working directory and the
+    // primary root. workingDir stays the relative worktree path; sandbox
+    // dispatch keeps its absolute clone-root working directory.
+    const anchoredPaths = sandboxed || Boolean(wtInfo);
+    const displayPrompt = anchoredPaths ? normalizePath(rendered.promptFileAbs) : rendered.promptFileRel;
+    const displayEvidence = anchoredPaths ? normalizePath(rendered.evidenceFileAbs) : rendered.evidenceFileRel;
     const displayWorkingDir = sandboxed ? normalizePath(targetRoot) : rendered.workingDirRel;
-    const evidenceArg = sandboxed ? `"${displayEvidence}"` : displayEvidence;
-    const rootFlag = sandboxed ? ` --root "${normalizePath(targetRoot)}"` : '';
+    const evidenceArg = anchoredPaths ? `"${displayEvidence}"` : displayEvidence;
+    const rootFlag = anchoredPaths ? ` --root "${normalizePath(targetRoot)}"` : '';
 
     const previous = tasks[readyTask.id] || {};
     dispatch.sequence = (dispatch.sequence || 0) + 1;
@@ -6073,6 +6280,7 @@ function dispatchNextTask(context) {
     if (wtInfo) {
       tasks[readyTask.id].worktree = wtInfo.worktreeRel;
       tasks[readyTask.id].worktreeBranch = wtInfo.branch;
+      if (wtInfo.baseCommit) tasks[readyTask.id].baseCommit = wtInfo.baseCommit;
     }
 
     const dispatchPayload = harnessAdapters.formatDispatch(adapterName, {
@@ -6090,7 +6298,7 @@ function dispatchNextTask(context) {
     tasks[readyTask.id].effort = dispatchPayload.effort;
     tasks[readyTask.id].requestedEffort = dispatchPayload.requestedEffort;
     tasks[readyTask.id].effectiveEffort = dispatchPayload.effectiveEffort;
-    const taskModelEffort = formatModelEffortInstruction(dispatchPayload.model, dispatchPayload.effort);
+    const taskModelEffort = formatModelEffortInstruction(dispatchPayload.model, dispatchPayload.effort, dispatchPayload.modelRef);
 
     const envelope = {
       runId: state.runId,
@@ -6108,12 +6316,13 @@ function dispatchNextTask(context) {
       acIds: readyTask.coveredAcs || [],
       dependencies: readyTask.dependencies || [],
       harness: dispatchPayload,
-      subagentBrief: `Spawn one subagent for this task only. Give it: read ${sandboxed ? `"${displayPrompt}"` : displayPrompt} and execute it exactly as written, then report back per its report contract.${taskModelEffort ? ` ${taskModelEffort}` : ''}${sandboxed ? ` Run every command with cwd "${displayWorkingDir}". Sandbox fence: exclusive write directory and working directory "${displayWorkingDir}"; never write outside the fence, to the source workspace, OS locations, or through the linked node_modules junction.` : ''}`,
+      subagentBrief: `Spawn one subagent for this task only. Give it: read ${anchoredPaths ? `"${displayPrompt}"` : displayPrompt} and execute it exactly as written, then report back per its report contract.${taskModelEffort ? ` ${taskModelEffort}` : ''}${sandboxed ? ` Run every command with cwd "${displayWorkingDir}". Sandbox fence: exclusive write directory and working directory "${displayWorkingDir}"; never write outside the fence, to the source workspace, OS locations, or through the linked node_modules junction.` : ''}`,
       finishCommand: `node "${runCommandPath()}" task finish --run-id ${state.runId} --task ${readyTask.id} --evidence ${evidenceArg}${rootFlag}`
     };
     if (wtInfo) {
       envelope.worktree = wtInfo.worktreeRel;
       envelope.worktreeBranch = wtInfo.branch;
+      if (wtInfo.baseCommit) envelope.baseCommit = wtInfo.baseCommit;
     }
     envelope.worktreePolicy = (taskWorktreePolicy.effective === true && !wtInfo)
       ? { ...taskWorktreePolicy, effective: false, skipReason: 'no-worktree-lease' }
@@ -6647,6 +6856,31 @@ function runTaskFinishUnlocked(options) {
     ? normalizePath(recordedWorktreeTask.worktree.trim())
     : `.sdw/worktrees/${state.runId}/${taskId}`;
   const taskWorktreeAbs = path.resolve(targetRoot, taskWorktreeRel);
+  // Spec 00386: fail closed on a missing, corrupt, or branch-mismatched
+  // recorded worktree before evidence validation, security scanning,
+  // integration, checkpoint tagging, or task completion. Legacy runs with no
+  // recorded lease or task worktree keep primary-tree behavior below; when
+  // the synthesized task worktree path itself exists, validate it too.
+  const recordedActiveLease = findRecordedWorktreeLease(state, taskId);
+  const hasRecordedWorktree = Boolean(recordedActiveLease
+    || recordedWorktreeTask.worktree || recordedWorktreeTask.worktreeBranch);
+  if (useWorktrees && (hasRecordedWorktree || fs.existsSync(taskWorktreeAbs))) {
+    const leasePath = recordedActiveLease
+      ? normalizePath(recordedActiveLease.path || recordedActiveLease.worktreeRel || taskWorktreeRel)
+      : taskWorktreeRel;
+    const leaseBranch = (recordedActiveLease && recordedActiveLease.branch) || taskBranch;
+    const leaseValidation = validateActiveWorktreeLease(targetRoot, {
+      ...(recordedActiveLease || {}),
+      taskId,
+      path: leasePath,
+      worktreeRel: leasePath,
+      branch: leaseBranch
+    });
+    if (!leaseValidation.ok) {
+      console.error(`Error: ${leaseValidation.reason} The task stays dispatched; no evidence validation, commit, cherry-pick, checkpoint tag, or task completion was performed, and the recorded worktree path and task branch are preserved.`);
+      return 1;
+    }
+  }
   const worktreeExists = useWorktrees && fs.existsSync(taskWorktreeAbs);
   const effectiveUseWorktrees = useWorktrees && worktreeExists;
   const validationRoot = effectiveUseWorktrees ? taskWorktreeAbs : targetRoot;
@@ -6813,14 +7047,20 @@ function runTaskFinishUnlocked(options) {
   // Corroborate the empty claim against the tree (spec 00123 review): a
   // no-change or refine-empty completion is accepted only when no tracked
   // change was made since dispatch. Worktree mode rejects any porcelain
-  // entry or worktree commit; primary mode rejects tracked paths that are
-  // new or hash-changed versus the dispatch baseline (inherited baseline
-  // dirt with an unchanged hash stays accepted, untracked files are
-  // ignored). On rejection the task stays dispatched so the edits are
-  // attributed by a retry or block delivery, never shipped unattributed.
+  // entry or a worktree HEAD past its recorded lease base commit (spec
+  // 00388: clean at the recorded base suffices even when sibling
+  // integrations advanced primary HEAD; a lease without a base commit falls
+  // back to the run base, then the legacy primary-HEAD comparison, and
+  // cleanup below refuses removal without a matching base); primary mode
+  // rejects tracked paths that are new or hash-changed versus the dispatch
+  // baseline (inherited baseline dirt with an unchanged hash stays accepted,
+  // untracked files are ignored). On rejection the task stays dispatched so
+  // the edits are attributed by a retry or block delivery, never shipped
+  // unattributed.
   if (refineNoChange || noChangeCompletion) {
+    const worktreeNoChangeBaseCommit = (recordedActiveLease && recordedActiveLease.baseCommit) || state.baseCommit || null;
     const unattributedChanges = effectiveUseWorktrees
-      ? implementationRunner.hasWorktreeChanges(taskWorktreeAbs, targetRoot)
+      ? implementationRunner.hasWorktreeChanges(taskWorktreeAbs, targetRoot, worktreeNoChangeBaseCommit)
       : implementationRunner.hasNewTrackedChanges(targetRoot, dispatch.baseline);
     if (unattributedChanges) {
       console.error(`Error: Task "${taskId}" claims no change, but the ${effectiveUseWorktrees ? 'task working tree' : 'primary working tree'} contains tracked changes made since dispatch. The task stays dispatched; list the changed files in "filesChanged" and retry, or revert the changes and retry the no-change completion.`);
@@ -7214,16 +7454,28 @@ function cmdResume(options) {
               || activeRecord.effort
               || activeTask.effort
               || resumeSpecFrontmatter.effort;
+            const resumeWorkingDir = recordedWorktreeRel || activeRecord.workingDir || '.';
+            // Spec 00389 (AC4): a worktree resume re-emits the same anchored
+            // primary-state prompt/evidence destinations as the initial
+            // dispatch. Recorded absolute values pass through; legacy
+            // recorded relative values anchor under the primary root.
+            const resumeAnchoredPaths = resumeSandboxed || Boolean(recordedWorktreeRel);
+            const anchorResumePath = (recordedPath) => {
+              if (!recordedPath) return null;
+              if (!resumeAnchoredPaths) return recordedPath;
+              return normalizePath(path.isAbsolute(recordedPath) ? recordedPath : path.resolve(targetRoot, recordedPath));
+            };
+            const resumePromptFile = anchorResumePath(activeRecord.promptPath);
+            const resumeEvidenceFile = anchorResumePath(activeRecord.evidencePath);
             const resumeDispatch = harnessAdapters.formatDispatch(resumeAdapter, {
               taskId: activeTaskId,
               role: activeRecord.role || activeTask.role || inferTaskRoleFromId(activeTaskId),
               title: activeRecord.title || activeTask.title || activeTaskId,
-              promptFile: activeRecord.promptPath || null,
+              promptFile: resumePromptFile,
               model: resumeModel,
               effort: resumeEffort
             }, { config: resumeConfig, env: options && options.env ? options.env : process.env, availableModels: (options && options.availableModels) || resumeConfig.availableModels });
-            const resumeModelEffort = formatModelEffortInstruction(resumeDispatch.model, resumeDispatch.effort);
-            const resumeWorkingDir = recordedWorktreeRel || activeRecord.workingDir || '.';
+            const resumeModelEffort = formatModelEffortInstruction(resumeDispatch.model, resumeDispatch.effort, resumeDispatch.modelRef);
 
             const envelope = {
               runId: state.runId,
@@ -7232,16 +7484,16 @@ function cmdResume(options) {
               title: activeRecord.title || activeTask.title || activeTaskId,
               status: 'dispatched',
               sequence: dispatch.sequence,
-              promptFile: activeRecord.promptPath || null,
+              promptFile: resumePromptFile,
               promptBytes: null,
-              evidenceFile: activeRecord.evidencePath || null,
+              evidenceFile: resumeEvidenceFile,
               specPath: state.specPath,
               workingDir: resumeWorkingDir,
               acIds: activeRecord.coveredAcs || activeTask.coveredAcs || [],
               dependencies: activeRecord.dependencies || activeTask.dependencies || [],
               harness: resumeDispatch,
-              subagentBrief: `Spawn one subagent for this task only. Give it: read ${activeRecord.promptPath} and execute it exactly as written, then report back per its report contract.${resumeModelEffort ? ` ${resumeModelEffort}` : ''}${resumeSandboxed ? ` Run every command with cwd "${resumeWorkingDir}". Sandbox fence: exclusive write directory and working directory "${resumeWorkingDir}"; never write outside the fence, to the source workspace, OS locations, or through the linked node_modules junction.` : ''}`,
-              finishCommand: `node "${runCommandPath()}" task finish --run-id ${state.runId} --task ${activeTaskId} --evidence ${resumeSandboxed ? `"${activeRecord.evidencePath}"` : activeRecord.evidencePath}${followUpRootFlag(targetRoot)}`
+              subagentBrief: `Spawn one subagent for this task only. Give it: read ${resumeAnchoredPaths ? `"${resumePromptFile}"` : resumePromptFile} and execute it exactly as written, then report back per its report contract.${resumeModelEffort ? ` ${resumeModelEffort}` : ''}${resumeSandboxed ? ` Run every command with cwd "${resumeWorkingDir}". Sandbox fence: exclusive write directory and working directory "${resumeWorkingDir}"; never write outside the fence, to the source workspace, OS locations, or through the linked node_modules junction.` : ''}`,
+              finishCommand: `node "${runCommandPath()}" task finish --run-id ${state.runId} --task ${activeTaskId} --evidence ${resumeAnchoredPaths ? `"${resumeEvidenceFile}"` : resumeEvidenceFile}${resumeAnchoredPaths ? ` --root "${normalizePath(targetRoot)}"` : followUpRootFlag(targetRoot)}`
             };
             if (recordedWorktreeRel) {
               envelope.worktree = recordedWorktreeRel;
@@ -8005,7 +8257,7 @@ function cmdReviewSubmit(options) {
   console.log(`[sdw-run review submit] ${validation.data.blockingCount} blocking finding(s) identified in round ${currentRound}.`);
   console.log(`Initiating remediation round ${currentRound}/${maxIterations}.`);
   console.log(`Fixer envelope: ${JSON.stringify(fixerEnvelope, null, 2)}`);
-  const fixerModelEffort = formatModelEffortInstruction(fixerEnvelope.model, fixerEnvelope.effort);
+  const fixerModelEffort = formatModelEffortInstruction(fixerEnvelope.model, fixerEnvelope.effort, fixerEnvelope.modelRef);
   console.log(`Spawn fresh fixer subagent scoped to: ${fixerEnvelope.targetFiles.join(', ')}${fixerModelEffort ? ` ${fixerModelEffort}` : ''}`);
   console.log(`When fix is applied, submit fix evidence with:`);
   console.log(`  node "${runCommandPath()}" review fix-finish --run-id ${state.runId} --evidence ${paths.fixEvidenceFileRel}${followUpRootFlag(targetRoot)}`);
diff --git a/.agents/skills/sdw-run/scripts/state_manager.cjs b/.agents/skills/sdw-run/scripts/state_manager.cjs
index 337c03f..0af6180 100644
--- a/.agents/skills/sdw-run/scripts/state_manager.cjs
+++ b/.agents/skills/sdw-run/scripts/state_manager.cjs
@@ -1,6 +1,7 @@
 'use strict';
 
 const fs = require('fs');
+const os = require('os');
 const path = require('path');
 
 let emitMonitorErrorEvent = () => false;
@@ -12,7 +13,88 @@ try {
 } catch {}
 
 function normalizePath(p) {
-  return p.replace(/\\/g, '/');
+  return String(p || '').replace(/\\/g, '/');
+}
+
+function getHomeDir() {
+  try { return os.homedir() || ''; } catch (e) { return ''; }
+}
+
+function isUnderHomeDir(value) {
+  const home = getHomeDir();
+  if (!home || value == null) return false;
+  const abs = normalizePath(path.resolve(String(value)));
+  const homeNorm = normalizePath(path.resolve(home));
+  const lowerAbs = abs.toLowerCase();
+  const lowerHome = homeNorm.toLowerCase();
+  return lowerAbs === lowerHome || lowerAbs.startsWith(lowerHome + '/');
+}
+
+function redactStateText(text, targetRoot) {
+  let out = String(text == null ? '' : text);
+  const root = targetRoot ? normalizePath(path.resolve(targetRoot)) : '';
+  // Only developer-machine roots (under the current user's home) are
+  // tokenized. Project roots outside home (e.g. /tmp test roots) keep their
+  // absolute anchored paths, which existing contracts (submit commands,
+  // retroCommand, state.projectRoot) rely on verbatim.
+  const underHome = Boolean(root && isUnderHomeDir(root));
+  if (underHome) {
+    out = out.split(root + '/').join('{projectRoot}/').split(root).join('{projectRoot}');
+  }
+  try {
+    const scanner = require('../../sdw-security-checks/scripts/sdw_security_checks.cjs');
+    if (underHome && scanner && typeof scanner.redactText === 'function') {
+      out = scanner.redactText(out);
+    } else if (scanner && Array.isArray(scanner.SECRET_PATTERNS)) {
+      // Non-home roots keep absolute anchored paths and command strings
+      // verbatim (existing state contracts); only credential-shaped values
+      // are redacted, never home paths/emails in anchored commands.
+      for (const pat of scanner.SECRET_PATTERNS) {
+        out = out.replace(new RegExp(pat.regex.source, 'g'), '[REDACTED]');
+      }
+    }
+  } catch (e) {
+    if (underHome) {
+      out = out
+        .replace(/(?<![A-Za-z0-9/._-])\/(?:home|Users)\/[A-Za-z0-9._-]+(?:\/[^\s'"]*)?/g, '[REDACTED]')
+        .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED]');
+    }
+  }
+  return out;
+}
+
+function toPortablePath(value, targetRoot) {
+  if (value == null) return value;
+  const root = targetRoot ? path.resolve(targetRoot) : process.cwd();
+  const text = String(value);
+  if (text === '{projectRoot}' || text.startsWith('{projectRoot}/')) return normalizePath(text);
+  if (path.isAbsolute(text) || /^[A-Za-z]:[\\/]/.test(text)) {
+    const abs = path.resolve(text);
+    // Non-home roots (e.g. /tmp test projects) keep absolute anchored paths.
+    if (!isUnderHomeDir(root)) return normalizePath(abs);
+    const rel = normalizePath(path.relative(root, abs));
+    if (rel && rel !== '..' && !rel.startsWith('../')) return rel;
+    if (!rel) return '{projectRoot}';
+    return redactStateText(text, root);
+  }
+  return normalizePath(text);
+}
+
+function sanitizeForPersist(value, targetRoot) {
+  if (typeof value === 'string') {
+    // Path-like values become project-relative or {projectRoot} tokens;
+    // other strings still get shared secret/privacy redaction.
+    const looksPath = value.startsWith('/') || /^[A-Za-z]:[\\/]/.test(value) || value.includes('/.sdw/');
+    const normalized = looksPath ? toPortablePath(value, targetRoot) : value;
+    return redactStateText(normalized, targetRoot);
+  }
+  if (Array.isArray(value)) return value.map(item => sanitizeForPersist(item, targetRoot));
+  if (value && typeof value === 'object') {
+    const out = {};
+    for (const [k, v] of Object.entries(value)) out[k] = sanitizeForPersist(v, targetRoot);
+    return out;
+  }
+  return value;
 }
 
 function resolveStateDirPath(targetRoot) {
@@ -88,7 +170,7 @@ function resolveDagSnapshot(dag) {
 
 function createRunState(options) {
   const targetRoot = options.root ? path.resolve(options.root) : process.cwd();
-  const specPath = options.specPath ? normalizePath(path.resolve(targetRoot, options.specPath)) : null;
+  const specPath = options.specPath ? toPortablePath(path.resolve(targetRoot, options.specPath), targetRoot) : null;
   const specSlug = options.slug || (specPath ? path.basename(specPath, path.extname(specPath)).replace(/^step-\d+-/, '') : 'spec');
   const runId = options.runId || generateRunId(specSlug);
   const stateFilePath = getStateFilePath(targetRoot, runId);
@@ -113,7 +195,7 @@ function createRunState(options) {
     runId,
     specSlug,
     specPath,
-    projectRoot: normalizePath(targetRoot),
+    projectRoot: isUnderHomeDir(targetRoot) ? '{projectRoot}' : normalizePath(targetRoot),
     status: 'in_progress', // 'in_progress' | 'paused' | 'completed' | 'failed'
     currentStep: 1,
     totalSteps: 8,
@@ -158,7 +240,7 @@ function createRunState(options) {
     scoreIteration: 0,
     reviewIteration: 0,
     dagTasks: [],
-    artifactsDir: options.artifactsDir || artifactsRelDir,
+    artifactsDir: options.artifactsDir ? toPortablePath(options.artifactsDir, targetRoot) : artifactsRelDir,
     steps: {
       1: { name: 'derivation', status: 'pending', startedAt: null, completedAt: null, output: null, artifact: null },
       2: { name: 'refinement', status: 'pending', startedAt: null, completedAt: null, output: null, artifact: null },
@@ -171,7 +253,7 @@ function createRunState(options) {
     },
     errors: []
   };
-  fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2) + '\n', 'utf8');
+  fs.writeFileSync(stateFilePath, JSON.stringify(sanitizeForPersist(state, targetRoot), null, 2) + '\n', 'utf8');
   return state;
 }
 
@@ -206,7 +288,7 @@ function findLatestRunState(targetRoot) {
 function saveRunState(targetRoot, state) {
   const stateFilePath = getStateFilePath(targetRoot, state.runId);
   state.updatedAt = new Date().toISOString();
-  fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2) + '\n', 'utf8');
+  fs.writeFileSync(stateFilePath, JSON.stringify(sanitizeForPersist(state, targetRoot), null, 2) + '\n', 'utf8');
   return state;
 }
 
@@ -311,7 +393,7 @@ function reconcileCompletedState(state, targetRoot) {
   const step8 = state.steps[8];
   const step8MergeOk = Boolean(step8 && step8.output && step8.output.merge && step8.output.merge.ok === true);
   if (Array.isArray(state.errors)) {
-    const effectiveRoot = targetRoot || state.projectRoot || undefined;
+    const effectiveRoot = targetRoot || (state.projectRoot && state.projectRoot !== '{projectRoot}' ? state.projectRoot : undefined);
     const rootOpt = effectiveRoot ? { root: effectiveRoot, stateDir: resolveStateDirPath(effectiveRoot) } : undefined;
     const kept = [];
     for (const entry of state.errors) {
@@ -485,6 +567,10 @@ function updateGateState(targetRoot, runId, gateName, gateState) {
 
 module.exports = {
   normalizePath,
+  isUnderHomeDir,
+  toPortablePath,
+  redactStateText,
+  sanitizeForPersist,
   resolveStateDir,
   resolveArtifactsDir,
   getArtifactsRelDir,
diff --git a/.agents/skills/sdw-security-checks/SKILL.md b/.agents/skills/sdw-security-checks/SKILL.md
index 19e12ce..352ff0d 100644
--- a/.agents/skills/sdw-security-checks/SKILL.md
+++ b/.agents/skills/sdw-security-checks/SKILL.md
@@ -23,7 +23,7 @@ Inspect project configuration (`.sdw/config.json`) for `securityChecksEnabled` (
 - If `true`, scanner enforces pre-commit inspection prior to delivery commits (Step 6) and review-fix commits (Step 7).
 - Manual audits can be executed at any time regardless of the configuration setting.
 
-Done when: Execution mode (`worktree` or `--staged`), root path, and gate configuration are identified.
+Done when: Execution mode (`worktree`, `--staged`, or branch `--base/--range`), root path, and gate configuration are identified.
 
 ### Step 2: Scanner Execution
 Run deterministic scanner helper via CLI launcher:
@@ -34,7 +34,13 @@ node skills/sdw-security-checks/scripts/sdw_security_checks.cjs scan
 # Scan staged changes only (added lines of git diff --cached)
 node skills/sdw-security-checks/scripts/sdw_security_checks.cjs scan --staged
 
-# Output machine-readable JSON report
+# Scan a branch range (added lines across its commits, incl. added-then-deleted paths)
+node skills/sdw-security-checks/scripts/sdw_security_checks.cjs scan --range develop..HEAD --metadata
+
+# Scan branch name and PR title/body inputs
+node skills/sdw-security-checks/scripts/sdw_security_checks.cjs scan --branch-name feature/x --pr-title "title" --pr-body "body"
+
+# Output machine-readable JSON report (findings carry file/line/type/severity only, never raw values)
 node skills/sdw-security-checks/scripts/sdw_security_checks.cjs scan --staged --json
 ```
 
@@ -45,8 +51,9 @@ Done when: Scanner script completes with an empirical exit code:
 
 ### Step 3: Confidence Model & Triage
 Classify detected findings:
-- **HIGH Severity (Blocks Commit):** Private keys, AWS access keys, GitHub tokens, Slack tokens, API keys (`sk-...`), database connection strings with passwords, and unencrypted sensitive files (`.env`, `credentials.json`, `id_rsa`).
-- **MEDIUM Severity (Advisory Warning):** Bearer tokens, `.pem`/`.key` certificate files. Logged as warnings; does not block commit unless `--fail-on medium` is specified.
+- **HIGH Severity (Blocks Commit):** Private keys, AWS access keys, GitHub tokens, Slack tokens, API keys (`sk-...`), database connection strings with passwords, npm/PyPI/GCP tokens, credit-card numbers (Luhn-valid), absolute home paths, and unencrypted sensitive files (`.env`, `credentials.json`, `id_rsa`, `.npmrc`, `.netrc`, `.pypirc`, kubeconfig, `*.tfstate`, service-account JSON).
+- **MEDIUM Severity (Advisory Warning):** Bearer tokens, generic credential assignments, `.pem`/`.key` certificate files, and machine/PII details on private repositories (private IPs, MAC addresses, hostnames, usernames, local git identity, email, phone, CPF/CNPJ). Does not block unless `--fail-on medium` is specified.
+- **Public-repository policy:** when SCM reports the repository as public (or `--visibility public` / `--public-repo`), the MEDIUM machine/PII types above are upgraded to HIGH and block without separate consumer configuration.
 - **Gitignore Advisories:** Tracked or untracked repository missing recommended patterns (`.env`, `*.pem`, `credentials.json`).
 
 Done when: Findings are summarized with file path, line number, pattern type, and severity without exposing raw secret values.
diff --git a/.agents/skills/sdw-security-checks/references/integration_contract.md b/.agents/skills/sdw-security-checks/references/integration_contract.md
index f6f379d..9f9545f 100644
--- a/.agents/skills/sdw-security-checks/references/integration_contract.md
+++ b/.agents/skills/sdw-security-checks/references/integration_contract.md
@@ -11,10 +11,20 @@ node skills/sdw-security-checks/scripts/sdw_security_checks.cjs scan [options]
 ### Supported Options
 
 - `--staged`: Restrict detection to added content in git index (`git diff --cached`).
+- `--base <ref> --head <ref>`: Branch-range mode over `<base>..<head>` (head defaults to `HEAD`).
+- `--range <base..head>`: Branch-range mode; scans added lines across every commit in the range (including paths added then deleted inside the range) plus sensitive files touched in the range.
+- `--metadata`: Also scan commit messages and author/committer names and emails (always included in branch-range mode). Structured author/committer identity fields are reported at their default severity even on public repositories (every commit carries an author email); commit subject/body and all content/PR findings still public-upgrade.
+- `--branch-name <name>`: Scan a branch name as an input line.
+- `--pr-title <text>`, `--pr-body <text>`: Scan pull-request title/body inputs before they are sent.
+- `--files <a,b,...>`: Scan only these project-relative files (explicit list mode for callers that scope a scan to a known change set).
+- Worktree scans skip untracked runtime artifacts under the resolved state dir (`stateDir`, default `.sdw/state`): generated prompt/state files of the current run are excluded from delivery while `includeStateArtifacts` is false and must not block checkpoint commits with pre-normalization absolute paths. Tracked legacy state artifacts remain in scope and keep being reported (AC7), as do all branch-range, commit-metadata, push, and PR gates.
+- `--visibility <public|private>`, `--public-repo`: Repository visibility policy. `public` upgrades MEDIUM machine/PII findings (home paths are already HIGH, emails, phones, CPF/CNPJ, private IPs, MACs, hostnames, usernames, git identities) to HIGH without separate consumer configuration.
 - `--json`: Emit machine-readable JSON structure on stdout.
 - `--root <path>`: Project root directory (defaults to auto-detected git or `.sdw` root).
 - `--fail-on <high|medium>`: Severity threshold triggering exit code 1 (default: `high`).
 
+Programmatic use mirrors the flags: `scan({ root, base, head, range, metadata, branchName, prTitle, prBody, visibility, publicRepo })`, plus `scanText(text, source, options)` and the shared `redactText(text)` helper. Findings contain only `file`, `line`, `type`, and `severity`; raw values never appear in reports, logs, state artifacts, or generated PR bodies. The result `root` is reported as the portable `{projectRoot}` token. Unresolvable ranges fail closed with exit code 2.
+
 ## Exit Codes
 
 - `0` (Success): No findings exceeding threshold; only advisory warnings or clean. Commit permitted.
@@ -40,6 +50,10 @@ When `securityChecksEnabled` is `true` in `.sdw/config.json`, the orchestrator r
 }
 ```
 
+`sdw-ship-pr` resolves repository visibility through the configured SCM provider (`gh repo view --json visibility,isPrivate` for GitHub) and runs the same gate over the branch range, commit metadata, branch name, and PR title/body before push and before PR creation or update; the board `security` row records the mode and visibility. While `securityChecksEnabled` is `false` (the schema default), every gate skips exactly as before.
+
+Run-state artifacts written by `state_manager` store `projectRoot` as `{projectRoot}` and project-relative paths (for example `specPath`, `artifactsDir`), and persisted strings pass through the shared redaction helper, so state files carry no absolute developer-machine paths. Existing committed absolute-path artifacts are detected by project scans and reported, never rewritten automatically.
+
 When bypassed via `--skip-security`:
 
 ```json
diff --git a/.agents/skills/sdw-security-checks/references/pattern_catalog.md b/.agents/skills/sdw-security-checks/references/pattern_catalog.md
index 6674ae5..589d9e4 100644
--- a/.agents/skills/sdw-security-checks/references/pattern_catalog.md
+++ b/.agents/skills/sdw-security-checks/references/pattern_catalog.md
@@ -15,6 +15,23 @@ Comprehensive catalog of sensitive patterns, file types, and suppression pragmas
 | `-----BEGIN (RSA \|EC \|DSA \|OPENSSH \|PGP )?PRIVATE KEY-----` | Cryptographic private key block | HIGH |
 | `(postgresql\|mysql\|mongodb(\+srv)?\|redis\|jdbc)://[^:\s]+:[^@\s]+@` | Database URI containing embedded password | HIGH |
 | `Bearer\s+[A-Za-z0-9\-._~+/]{40,}` | Generic Authorization Bearer token | MEDIUM |
+| `\bnpm_[A-Za-z0-9]{36}\b` | npm automation token | HIGH |
+| `\bpypi-[A-Za-z0-9_-]{16,}\b` | PyPI API token | HIGH |
+| `\bAIza[0-9A-Za-z\-_]{35}\b` | Google API key | HIGH |
+| `\bya29\.[0-9A-Za-z\-_]{10,}\b` | Google OAuth token | HIGH |
+| `\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b` | JWT token | HIGH |
+| `(api[_-]?key\|secret\|token\|password)\s*[:=]\s*['"][^'"]{8,}['"]` | Generic credential assignment | MEDIUM |
+
+### Developer-Machine Details
+
+| Pattern | Description | Default Severity |
+|---------|-------------|------------------|
+| `/(home\|Users)/<user>/` and `[A-Za-z]:\\Users\\<user>\\` | Absolute home path (POSIX or Windows) | HIGH |
+| `\b(10\.\|172\.(1[6-9]\|2\d\|3[01])\.\|192\.168\.)\d{1,3}\.\d{1,3}\b` | RFC 1918 private IP address | MEDIUM (HIGH on public repos) |
+| `\b([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b` | MAC address | MEDIUM (HIGH on public repos) |
+| `hostname\s*[:=]\s*\S+` | Hostname assignment | MEDIUM (HIGH on public repos) |
+| `username\s*[:=]\s*\S+`, `os.userInfo()`, `$USER`, `%USERNAME%` | OS username reference | MEDIUM (HIGH on public repos) | <!-- pragma: allowlist secret -->
+| `user.(name\|email)` assignments / `git config user.*` | Local git identity | MEDIUM (HIGH on public repos) |
 
 ### Sensitive File Types
 
@@ -27,17 +44,28 @@ Comprehensive catalog of sensitive patterns, file types, and suppression pragmas
 | `credentials\.(json\|toml)$` | Cloud or service credential manifests | HIGH |
 | `id_(rsa\|ecdsa\|ed25519)$` | SSH private keys | HIGH |
 | `\.(pem\|key)$` | Standalone certificates or keys | MEDIUM |
+| `\.npmrc$` | npm credentials file | HIGH |
+| `\.netrc$` | Netrc credentials file | HIGH |
+| `\.pypirc$` | PyPI credentials file | HIGH |
+| `kubeconfig$`, `.kube/config` | Kubernetes client configuration | HIGH |
+| `\.tfstate(\.backup)?$` | Terraform state | HIGH |
+| `service[-_]?account.*\.json$` | Cloud service-account credentials | HIGH |
+| `.aws/credentials`, `.azure/.*credentials` | Cloud CLI credential stores | HIGH |
+
+### PII Patterns
+
+| Pattern | Description | Default Severity |
+|---------|-------------|------------------|
+| `\d{3}\.?\d{3}\.?\d{3}-?\d{2}` | CPF (Brazilian Taxpayer ID) | MEDIUM (HIGH on public repos) |
+| `\d{2}\.?\d{3}\.?\d{3}/?\d{4}-?\d{2}` | CNPJ (Brazilian Company ID) | MEDIUM (HIGH on public repos) |
+| `[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}` | Email Address | MEDIUM (HIGH on public repos) |
+| `\+?\d{1,3}[\s.-]?\(?\d{2,3}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}` | Phone Number | MEDIUM (HIGH on public repos) |
+| `\b(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)\d{1,3}\.\d{1,3}\b` | RFC 1918 Private IP Address | MEDIUM (HIGH on public repos) |
+| `\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b` | Credit Card Number (Luhn-validated) | HIGH |
 
-### PII Patterns (Informational / Audit)
+Findings expose only file, line, type, and severity. Raw secret, email, home-path, IP, MAC, and card values are redacted from every report, log, state artifact, and generated PR body via the shared `redactText` helper. Existing committed artifacts with absolute paths are reported by project scans but are never rewritten automatically; remediate them by untracking or editing the artifacts in a dedicated change (history rewrite stays a human-owned decision).
 
-| Pattern | Description |
-|---------|-------------|
-| `\d{3}\.?\d{3}\.?\d{3}-?\d{2}` | CPF (Brazilian Taxpayer ID) |
-| `\d{2}\.?\d{3}\.?\d{3}/?\d{4}-?\d{2}` | CNPJ (Brazilian Company ID) |
-| `[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}` | Email Address |
-| `\+?\d{1,3}[\s.-]?\(?\d{2,3}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}` | Phone Number |
-| `\b(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)\d{1,3}\.\d{1,3}\b` | RFC 1918 Private IP Address |
-| `\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b` | Credit Card Number shape |
+Scan modes: worktree, `--staged`, branch range (`--base/--head` or `--range`), commit metadata (`--metadata`: message, author, committer), branch name (`--branch-name`), and PR metadata (`--pr-title`, `--pr-body`). Public-repo policy: `--visibility public` (or provider-reported public visibility in `sdw-ship-pr`) upgrades machine/PII MEDIUM findings to HIGH.
 
 ## .gitignore Advisories
 
diff --git a/.agents/skills/sdw-security-checks/scripts/sdw_security_checks.cjs b/.agents/skills/sdw-security-checks/scripts/sdw_security_checks.cjs
index 6b51f32..c444d28 100644
--- a/.agents/skills/sdw-security-checks/scripts/sdw_security_checks.cjs
+++ b/.agents/skills/sdw-security-checks/scripts/sdw_security_checks.cjs
@@ -3,6 +3,7 @@
 
 const fs = require('fs');
 const path = require('path');
+const os = require('os');
 const { spawnSync, execSync } = require('child_process');
 
 let emitMonitorErrorEvent = () => false;
@@ -17,6 +18,25 @@ function normalizePath(p) {
   return p.replace(/\\/g, '/');
 }
 
+function resolveStateRelDir(root) {
+  const absRoot = path.resolve(root);
+  let stateDir = path.join(absRoot, '.sdw', 'state');
+  try {
+    const cfgPath = path.join(absRoot, '.sdw', 'config.json');
+    if (fs.existsSync(cfgPath)) {
+      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
+      if (cfg && typeof cfg.stateDir === 'string' && cfg.stateDir.trim()) {
+        const expanded = cfg.stateDir.trim()
+          .replace(/\{projectRoot\}/g, absRoot)
+          .replace(/\{skillsRoot\}/g, path.join(absRoot, 'skills'));
+        stateDir = path.isAbsolute(expanded) ? path.normalize(expanded) : path.resolve(absRoot, expanded);
+      }
+    }
+  } catch (e) {}
+  const rel = normalizePath(path.relative(absRoot, stateDir));
+  return rel && rel !== '..' && !rel.startsWith('../') ? rel : null;
+}
+
 function findProjectRoot(startDir) {
   let curr = path.resolve(startDir || process.cwd());
   while (true) {
@@ -30,16 +50,121 @@ function findProjectRoot(startDir) {
   return path.resolve(startDir || process.cwd());
 }
 
+function luhnValid(value) {
+  const digits = String(value || '').replace(/\D/g, '');
+  if (digits.length < 13 || digits.length > 19) return false;
+  let sum = 0;
+  let alt = false;
+  for (let i = digits.length - 1; i >= 0; i--) {
+    let d = Number(digits[i]);
+    if (alt) { d *= 2; if (d > 9) d -= 9; }
+    sum += d;
+    alt = !alt;
+  }
+  return sum % 10 === 0;
+}
+
+const AWS_ACCESS_KEY_REGEX = /\bAKIA[0-9A-Z]{16}\b/;
+
 const SECRET_PATTERNS = [
-  { name: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/, severity: 'high' },
+  { name: 'AWS Access Key', regex: AWS_ACCESS_KEY_REGEX, severity: 'high' },
   { name: 'GitHub Token', regex: /\b(gh[ps]_[a-zA-Z0-9]{36,}|github_pat_[a-zA-Z0-9]{36,})\b/, severity: 'high' },
   { name: 'Slack Token', regex: /\bxox[bpras]-[0-9a-zA-Z-]{24,}\b/, severity: 'high' },
   { name: 'API Key (sk-...)', regex: /\bsk-[a-zA-Z0-9]{32,}\b/, severity: 'high' },
   { name: 'Private Key Block', regex: /-----BEGIN (RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/, severity: 'high' },
   { name: 'Database Connection String with Credentials', regex: /(postgresql|mysql|mongodb(\+srv)?|redis|jdbc):\/\/[^:\s]+:[^@\s]+@/, severity: 'high' },
-  { name: 'Authorization Bearer Token', regex: /Bearer\s+[A-Za-z0-9\-._~+/]{40,}/, severity: 'medium' }
+  { name: 'Authorization Bearer Token', regex: /Bearer\s+[A-Za-z0-9\-._~+/]{40,}/, severity: 'medium' },
+  { name: 'npm Token', regex: /\bnpm_[A-Za-z0-9]{36}\b/, severity: 'high' },
+  { name: 'PyPI Token', regex: /\bpypi-[A-Za-z0-9_-]{16,}\b/, severity: 'high' },
+  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/, severity: 'high' },
+  { name: 'Google OAuth Token', regex: /\bya29\.[0-9A-Za-z\-_]{10,}\b/, severity: 'high' },
+  { name: 'JWT Token', regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/, severity: 'high' },
+  { name: 'Generic Credential Assignment', regex: /\b(?:api[_-]?key|secret|token|password|passwd)\s*[:=]\s*['"][^'"\s]{8,}['"]/i, severity: 'medium' }
+];
+
+const MACHINE_PATTERNS = [
+  { name: 'Absolute home path', regex: /(?:^|[\s'"(=])\/(?:home|Users)\/[A-Za-z0-9._-]+\//, severity: 'high' },
+  { name: 'Absolute home path', regex: /\b[A-Za-z]:\\Users\\[^\\\s'"]+\\/, severity: 'high' },
+  { name: 'Private IP address', regex: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/, severity: 'medium' },
+  { name: 'MAC address', regex: /\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/, severity: 'medium' },
+  { name: 'Hostname', regex: /\bhostname\s*[:=]\s*[^\s,;'\"]+/i, severity: 'medium' },
+  { name: 'Username', regex: /(?:\b(?:username|userName)\s*[:=]\s*[^\s,;'\"]+|\bUSER\s*=\s*[^\s,;'\"]+|os\.userInfo\(\)|process\.env\.USER\b|\$USER\b|%USERNAME%)/i, severity: 'medium' }, // pragma: allowlist secret
+  { name: 'Local git identity', regex: /(?:\buser\.(?:name|email)\b\s*[:=]\s*\S+|\bgit\s+config\b[^\n]*\buser\.(?:name|email)\b)/i, severity: 'medium' }
+];
+
+const PII_PATTERNS = [
+  { name: 'Email address', regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, severity: 'medium' },
+  { name: 'Phone number', regex: /\+?\d{1,3}[\s.-]?\(?\d{2,3}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}\b/, severity: 'medium' },
+  { name: 'CPF (Brazilian Taxpayer ID)', regex: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/, severity: 'medium' },
+  { name: 'CNPJ (Brazilian Company ID)', regex: /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/, severity: 'medium' },
+  { name: 'Credit card number', regex: /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/, severity: 'high', validate: luhnValid }
+];
+
+const ALL_PATTERNS = [...SECRET_PATTERNS, ...MACHINE_PATTERNS, ...PII_PATTERNS];
+const PUBLIC_STRICT_TYPES = new Set([
+  'Absolute home path', 'Private IP address', 'MAC address', 'Hostname', 'Username',
+  'Local git identity', 'Email address', 'Phone number',
+  'CPF (Brazilian Taxpayer ID)', 'CNPJ (Brazilian Company ID)'
+]);
+
+const REDACT_PATTERNS = [
+  /(?<![A-Za-z0-9/._-])\/(?:home|Users)\/[A-Za-z0-9._-]+(?:\/[^\s'"\]]*)?/g,
+  /\b[A-Za-z]:\\Users\\[^\\\s'"]+(?:\\[^\s'"]*)?/g,
+  new RegExp(`\\b(?:${AWS_ACCESS_KEY_REGEX.source.replace(/^\\b/, '').replace(/\\b$/, '')}|gh[ps]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9]{36,}|xox[bpras]-[0-9A-Za-z-]{24,}|sk-[A-Za-z0-9]{32,}|npm_[A-Za-z0-9]{36}|AIza[0-9A-Za-z\\-_]{35}|eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+)\\b`, 'g'),
+  /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
+  /((?:postgresql|mysql|mongodb(?:\+srv)?|redis|jdbc):\/\/[^:\s/]+:)[^@\s]+@/gi,
+  /\bBearer\s+[A-Za-z0-9\-._~+/]{20,}/g,
+  /\b(api[_-]?key|secret|token|password|passwd)(\s*[:=]\s*['"])[^'"]{8,}(['"])/gi,
+  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
+  /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/g,
+  /\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g,
+  /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g,
+  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
+  /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g
 ];
 
+function redactText(text) {
+  let out = String(text == null ? '' : text);
+  for (const re of REDACT_PATTERNS) {
+    const flags = re.flags.includes('g') ? re.flags : re.flags + 'g';
+    const globalRe = new RegExp(re.source, flags);
+    out = out.replace(globalRe, (m, g1, g2, g3) => {
+      if (g3 && g2 && /[:=]/.test(g2)) return `${g1}${g2}[REDACTED]${g3}`;
+      if (g1 && String(m).includes(':') && String(m).includes('@')) return `${g1}[REDACTED]@`;
+      return '[REDACTED]';
+    });
+  }
+  try {
+    const host = os.hostname();
+    if (host && host.length > 2) {
+      const escaped = host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
+      out = out.replace(new RegExp(`\\b${escaped}\\b`, 'g'), '[REDACTED]');
+    }
+  } catch {}
+  return out;
+}
+
+function applyVisibilityPolicy(findings, visibility) {
+  if (String(visibility || '').toLowerCase() !== 'public') return findings;
+  return findings.map(f => {
+    // Structured commit author/committer identity fields (file label
+    // `(commit <sha> metadata)`) keep their private/default severity: every
+    // commit carries an author email, so upgrading it would make any
+    // public-repo delivery impossible. Commit message/body findings
+    // (`(commit <sha> message)`) and all content/PR findings still upgrade.
+    if (typeof f.file === 'string' && f.file.endsWith('metadata)')) return f;
+    return (PUBLIC_STRICT_TYPES.has(f.type) && f.severity === 'medium')
+      ? { ...f, severity: 'high' }
+      : f;
+  });
+}
+
+function resolveVisibility(options = {}) {
+  if (options.publicRepo === true || options.public === true) return 'public';
+  const v = String(options.visibility || options.repoVisibility || '').toLowerCase();
+  return v === 'public' ? 'public' : 'private';
+}
+
 const SENSITIVE_FILE_PATTERNS = [
   { name: 'Root or nested .env file', regex: /(^|\/)\.env$/, severity: 'high' },
   { name: 'Environment secrets file (.env.*)', regex: /(^|\/)\.env\.(?!example$)[^/\\]+$/, severity: 'high' },
@@ -47,7 +172,15 @@ const SENSITIVE_FILE_PATTERNS = [
   { name: 'Secrets configuration file', regex: /(^|\/)secrets\.ya?ml$/i, severity: 'high' },
   { name: 'Credentials file', regex: /(^|\/)credentials\.(json|toml)$/i, severity: 'high' },
   { name: 'SSH private key file', regex: /(^|\/)id_(rsa|ecdsa|ed25519)$/i, severity: 'high' },
-  { name: 'Certificate or key file', regex: /\.(pem|key)$/i, severity: 'medium' }
+  { name: 'Certificate or key file', regex: /\.(pem|key)$/i, severity: 'medium' },
+  { name: 'npm credentials file (.npmrc)', regex: /(^|\/)\.npmrc$/i, severity: 'high' },
+  { name: 'Netrc credentials file (.netrc)', regex: /(^|\/)\.netrc$/i, severity: 'high' },
+  { name: 'PyPI credentials file (.pypirc)', regex: /(^|\/)\.pypirc$/i, severity: 'high' },
+  { name: 'Kubeconfig file', regex: /(^|\/)kubeconfig$|(^|\/)\.kube\/config$/i, severity: 'high' },
+  { name: 'Terraform state file', regex: /\.tfstate(?:\.backup)?$/i, severity: 'high' },
+  { name: 'Service account credentials file', regex: /(service[-_]?account[^/]*|[^/]*service[-_]?account)\.json$/i, severity: 'high' },
+  { name: 'AWS credentials file', regex: /(^|\/)\.aws\/credentials$/i, severity: 'high' },
+  { name: 'Azure credentials file', regex: /(^|\/)\.azure\/.*credentials/i, severity: 'high' }
 ];
 
 const RECOMMENDED_GITIGNORE = [
@@ -56,9 +189,15 @@ const RECOMMENDED_GITIGNORE = [
   '*.pem',
   '*.key',
   '*.pfx',
+  '*.p12',
   'secrets.yml',
   'credentials.json',
-  '.aws/'
+  '.aws/',
+  '.npmrc',
+  '.netrc',
+  '.pypirc',
+  '*.tfstate',
+  '*service-account*.json'
 ];
 
 const SCANNABLE_EXTENSIONS = new Set([
@@ -73,7 +212,17 @@ function parseArgs(args) {
     staged: false,
     json: false,
     root: null,
-    failOn: 'high'
+    failOn: 'high',
+    base: null,
+    head: null,
+    range: null,
+    metadata: false,
+    branchName: null,
+    prTitle: null,
+    prBody: null,
+    visibility: null,
+    publicRepo: false,
+    files: null
   };
 
   for (let i = 0; i < args.length; i++) {
@@ -92,6 +241,43 @@ function parseArgs(args) {
       result.failOn = (args[++i] || 'high').toLowerCase();
     } else if (arg.startsWith('--fail-on=')) {
       result.failOn = arg.slice(10).toLowerCase();
+    } else if (arg === '--base') {
+      result.base = args[++i];
+    } else if (arg.startsWith('--base=')) {
+      result.base = arg.slice(7);
+    } else if (arg === '--head') {
+      result.head = args[++i];
+    } else if (arg.startsWith('--head=')) {
+      result.head = arg.slice(7);
+    } else if (arg === '--range') {
+      result.range = args[++i];
+    } else if (arg.startsWith('--range=')) {
+      result.range = arg.slice(8);
+    } else if (arg === '--metadata') {
+      result.metadata = true;
+    } else if (arg === '--branch-name' || arg === '--branch') {
+      result.branchName = args[++i];
+    } else if (arg.startsWith('--branch-name=')) {
+      result.branchName = arg.slice(14);
+    } else if (arg === '--pr-title') {
+      result.prTitle = args[++i];
+    } else if (arg.startsWith('--pr-title=')) {
+      result.prTitle = arg.slice(11);
+    } else if (arg === '--pr-body' || arg === '--body') {
+      result.prBody = args[++i];
+    } else if (arg.startsWith('--pr-body=')) {
+      result.prBody = arg.slice(10);
+    } else if (arg === '--visibility') {
+      result.visibility = args[++i];
+    } else if (arg.startsWith('--visibility=')) {
+      result.visibility = arg.slice(13);
+    } else if (arg === '--files') {
+      result.files = String(args[++i] || '').split(',').map(s => s.trim()).filter(Boolean);
+    } else if (arg.startsWith('--files=')) {
+      result.files = arg.slice(8).split(',').map(s => s.trim()).filter(Boolean);
+    } else if (arg === '--public-repo' || arg === '--public') {
+      result.publicRepo = true;
+      result.visibility = 'public';
     } else if (arg === '-h' || arg === '--help') {
       result.subcommand = 'help';
     }
@@ -100,6 +286,35 @@ function parseArgs(args) {
   return result;
 }
 
+function scanTextLines(text, sourceFile, findings, pragma, maxHits, lineOffset = 1) {
+  const lines = String(text == null ? '' : text).split('\n');
+  for (let idx = 0; idx < lines.length; idx++) {
+    if (findings.length >= maxHits) break;
+    const line = lines[idx];
+    if (line.toLowerCase().includes(pragma)) continue;
+    if (/EXAMPLE|\[REDACTED\]|wJalrXUtnFEMI\/K7MDENG/i.test(line)) continue;
+    // A line can yield multiple type findings but never raw values.
+    for (const pat of ALL_PATTERNS) {
+      const m = line.match(pat.regex);
+      if (!m) continue;
+      if (pat.validate && !pat.validate(m[0])) continue;
+      findings.push({ file: normalizePath(sourceFile || '(input)'), line: lineOffset + idx, type: pat.name, severity: pat.severity });
+      if (findings.length >= maxHits) break;
+    }
+  }
+  return findings;
+}
+
+function scanText(text, sourceFile = '(input)', options = {}) {
+  const pragma = (options.pragma || process.env.SECURITY_SCAN_IGNORE_PRAGMA || 'allowlist secret').toLowerCase();
+  const maxHits = parseInt(options.maxHits || process.env.SECURITY_SCAN_MAX_HITS || '50', 10) || 50;
+  const findings = applyVisibilityPolicy(
+    scanTextLines(text, sourceFile, [], pragma, maxHits),
+    resolveVisibility(options)
+  );
+  return findings;
+}
+
 function parseDiffHunks(diffText) {
   const lines = diffText.split('\n');
   const results = [];
@@ -145,6 +360,39 @@ function scan(options = {}) {
 
   const findings = [];
   const advisories = [];
+  const visibility = resolveVisibility(options);
+  const rangeSpec = options.range || (options.base ? `${options.base}..${options.head || 'HEAD'}` : null);
+  const rangeMode = Boolean(rangeSpec);
+  // Explicit file-list mode (task-finish gate): scan exactly the caller's
+  // changed files instead of the whole worktree, so generated run artifacts
+  // and legacy tracked files outside the change cannot block the checkpoint.
+  // Project-wide scans (no `files` option) are unchanged and still report
+  // legacy artifacts.
+  const requestedFiles = Array.isArray(options.files) ? options.files : (Array.isArray(options.fileList) ? options.fileList : null);
+  const filesMode = Boolean(requestedFiles) && !rangeMode;
+  const explicitFiles = filesMode ? [...new Set(requestedFiles
+    .filter(f => typeof f === 'string' && f.trim())
+    .map(f => {
+      const raw = normalizePath(f.trim());
+      if (path.isAbsolute(raw) || /^[A-Za-z]:[\\/]/.test(raw)) {
+        const rel = normalizePath(path.relative(root, path.resolve(raw)));
+        return rel && rel !== '..' && !rel.startsWith('../') ? rel : null;
+      }
+      const rel = raw.replace(/^\.\//, '');
+      return rel && rel !== '..' && !rel.startsWith('../') && !rel.split('/').includes('..') ? rel : null;
+    })
+    .filter(Boolean))] : [];
+  const scanModeLabel = filesMode ? 'files' : (rangeMode ? 'range' : (staged ? 'staged' : 'worktree'));
+  const addExtraInputs = () => {
+    const branchName = options.branchName || options.branch || null;
+    if (branchName && findings.length < maxHits) scanTextLines(String(branchName), '(branch name)', findings, pragma, maxHits);
+    const prTitle = options.prTitle || options.title || null;
+    if (prTitle && findings.length < maxHits) scanTextLines(String(prTitle), '(pr title)', findings, pragma, maxHits);
+    const prBody = options.prBody || options.body || null;
+    if (prBody && findings.length < maxHits) scanTextLines(String(prBody), '(pr body)', findings, pragma, maxHits);
+    const freeText = options.text || null;
+    if (freeText && findings.length < maxHits) scanTextLines(String(freeText), options.textName || '(input)', findings, pragma, maxHits);
+  };
 
   try {
     // 1. Check git availability
@@ -155,7 +403,29 @@ function scan(options = {}) {
 
     // 2. Sensitive file check
     let fileList = [];
-    if (staged) {
+    // Worktree scans skip untracked runtime artifacts under the resolved
+    // state dir (this run's prompts/state, excluded from delivery while
+    // includeStateArtifacts is false): they are generated, never committed,
+    // and pre-normalization copies carry absolute developer paths that would
+    // block every checkpoint. Tracked legacy state artifacts stay in scope
+    // and keep being reported (AC7). Staged/range/files modes are unaffected.
+    const untrackedFiles = new Set();
+    const stateRelDir = resolveStateRelDir(root);
+    const isUntrackedStateArtifact = (f) => {
+      const n = normalizePath(f);
+      return untrackedFiles.has(n) && stateRelDir && (n === stateRelDir || n.startsWith(stateRelDir + '/'));
+    };
+    if (filesMode) {
+      fileList = explicitFiles;
+    } else if (rangeMode) {
+      const rangeFiles = spawnSync('git', ['log', '--name-only', '--pretty=format:', rangeSpec], {
+        cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
+      });
+      if (rangeFiles.error || rangeFiles.status !== 0) {
+        throw new Error(`Failed to list branch-range files: ${rangeFiles.stderr || rangeFiles.error?.message}`);
+      }
+      fileList = [...new Set((rangeFiles.stdout || '').split('\n').map(l => l.trim().replace(/\r$/, '')).filter(Boolean))];
+    } else if (staged) {
       const stagedList = spawnSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], {
         cwd: root,
         encoding: 'utf8'
@@ -165,30 +435,42 @@ function scan(options = {}) {
       }
       fileList = (stagedList.stdout || '').split('\n').map(l => l.trim().replace(/\r$/, '')).filter(Boolean);
       if (fileList.length === 0) {
-        return {
-          exitCode: 0,
-          root: normalizePath(root),
-          staged: true,
-          empty: true,
-          findings: [],
-          advisories: [],
-          severityCounts: { high: 0, medium: 0, advisory: 0 },
-          message: 'No staged files. Nothing to scan.'
-        };
+        addExtraInputs();
+        if (findings.length === 0) {
+          return {
+            exitCode: 0,
+            root: '{projectRoot}',
+            staged: true,
+            empty: true,
+            visibility,
+            mode: scanModeLabel,
+            findings: [],
+            advisories: [],
+            severityCounts: { high: 0, medium: 0, advisory: 0 },
+            message: 'No staged files. Nothing to scan.'
+          };
+        }
       }
     } else {
-      const allFiles = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
-        cwd: root,
-        encoding: 'utf8',
-        maxBuffer: 64 * 1024 * 1024
-      });
-      if (allFiles.error || allFiles.status !== 0) {
-        throw new Error(`Failed to list repository files: ${allFiles.stderr || allFiles.error?.message}`);
-      }
-      fileList = (allFiles.stdout || '').split('\n').map(l => l.trim().replace(/\r$/, '')).filter(Boolean);
+      const listGitFiles = (extraArgs, label) => {
+        const proc = spawnSync('git', ['ls-files', ...extraArgs], {
+          cwd: root,
+          encoding: 'utf8',
+          maxBuffer: 64 * 1024 * 1024
+        });
+        if (proc.error || proc.status !== 0) {
+          throw new Error(`Failed to list repository files (${label}): ${proc.stderr || proc.error?.message}`);
+        }
+        return (proc.stdout || '').split('\n').map(l => l.trim().replace(/\r$/, '')).filter(Boolean);
+      };
+      const trackedList = listGitFiles(['--cached'], 'tracked');
+      const untrackedList = listGitFiles(['--others', '--exclude-standard'], 'untracked');
+      for (const f of untrackedList) untrackedFiles.add(normalizePath(f));
+      fileList = [...trackedList, ...untrackedList];
     }
 
     for (const f of fileList) {
+      if (isUntrackedStateArtifact(f)) continue;
       const normF = normalizePath(f);
       for (const pattern of SENSITIVE_FILE_PATTERNS) {
         if (pattern.regex.test(normF)) {
@@ -205,7 +487,39 @@ function scan(options = {}) {
     }
 
     // 3. Pattern scanning
-    if (staged) {
+    if (rangeMode) {
+      const rangeProc = spawnSync('git', ['log', '--patch', '-U0', '--reverse', rangeSpec], {
+        cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
+      });
+      if (rangeProc.error || rangeProc.status !== 0) {
+        throw new Error(`Failed to read branch-range diff: ${rangeProc.stderr || rangeProc.error?.message}`);
+      }
+      for (const item of parseDiffHunks(rangeProc.stdout || '')) {
+        scanTextLines(item.content, normalizePath(item.file), findings, pragma, maxHits, item.line || 1);
+        if (findings.length >= maxHits) break;
+      }
+      // Commit metadata (message, author, committer) for every commit in range.
+      const metaProc = spawnSync('git', ['log', '--reverse', `--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%s%x1f%b%x1e`, rangeSpec], {
+        cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
+      });
+      if (metaProc.error || metaProc.status !== 0) {
+        throw new Error(`Failed to read commit metadata: ${metaProc.stderr || metaProc.error?.message}`);
+      }
+      for (const record of String(metaProc.stdout || '').split('\x1e')) {
+        const parts = record.replace(/^\s+/, '').split('\x1f');
+        if (parts.length < 2) continue;
+        const short = String(parts[0] || '').slice(0, 7) || 'commit';
+        parts.slice(1).forEach((field, fieldIdx) => {
+          // Fields 0-3 are structured author/committer name+email identity;
+          // fields 4+ are subject/body (message). Visibility policy treats
+          // identity fields differently (see applyVisibilityPolicy).
+          const label = fieldIdx < 4 ? `(commit ${short} metadata)` : `(commit ${short} metadata message)`;
+          if (field && findings.length < maxHits) scanTextLines(field, label, findings, pragma, maxHits);
+        });
+        if (findings.length >= maxHits) break;
+      }
+      addExtraInputs();
+    } else if (staged && !filesMode) {
       const diffProc = spawnSync('git', ['diff', '--cached', '-U0', '--diff-filter=ACM'], {
         cwd: root,
         encoding: 'utf8',
@@ -216,60 +530,44 @@ function scan(options = {}) {
       }
       const addedLines = parseDiffHunks(diffProc.stdout || '');
       for (const item of addedLines) {
-        const text = item.content;
-        if (text.toLowerCase().includes(pragma)) continue;
-        if (/EXAMPLE|\[REDACTED\]|wJalrXUtnFEMI\/K7MDENG/i.test(text)) continue;
-
-        for (const pat of SECRET_PATTERNS) {
-          if (pat.regex.test(text)) {
-            findings.push({
-              file: normalizePath(item.file),
-              line: item.line || 1,
-              type: pat.name,
-              severity: pat.severity
-            });
-            break;
-          }
-        }
+        scanTextLines(item.content, normalizePath(item.file), findings, pragma, maxHits, item.line || 1);
         if (findings.length >= maxHits) break;
       }
+      addExtraInputs();
     } else {
       // Worktree scan
       for (const relFile of fileList) {
         if (findings.length >= maxHits) break;
+        if (isUntrackedStateArtifact(relFile)) continue;
         const ext = path.extname(relFile).toLowerCase();
         const base = path.basename(relFile).toLowerCase();
-        if (!SCANNABLE_EXTENSIONS.has(ext) && !base.startsWith('.env')) continue;
+        const dotfile = ['.env', '.npmrc', '.netrc', '.pypirc', '.gitconfig'].some(p => base.startsWith(p));
+        if (!filesMode && !SCANNABLE_EXTENSIONS.has(ext) && !dotfile && !base.endsWith('.tfstate')) continue;
 
         const fullPath = path.join(root, relFile);
         try {
           const stat = fs.statSync(fullPath);
           if (!stat.isFile() || stat.size > 512 * 1024) continue;
           const content = fs.readFileSync(fullPath, 'utf8');
-          const lines = content.split('\n');
-
-          for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
-            const line = lines[lineIdx];
-            if (line.toLowerCase().includes(pragma)) continue;
-            if (/EXAMPLE|\[REDACTED\]|wJalrXUtnFEMI\/K7MDENG/i.test(line)) continue;
-
-            for (const pat of SECRET_PATTERNS) {
-              if (pat.regex.test(line)) {
-                findings.push({
-                  file: normalizePath(relFile),
-                  line: lineIdx + 1,
-                  type: pat.name,
-                  severity: pat.severity
-                });
-                break;
-              }
-            }
-            if (findings.length >= maxHits) break;
-          }
+          if (content.includes('\0')) continue;
+          scanTextLines(content, normalizePath(relFile), findings, pragma, maxHits);
         } catch (err) {
           // File read error, skip unreadable file
         }
       }
+      if (options.metadata && findings.length < maxHits) {
+        const metaProc = spawnSync('git', ['log', '-1', '--format=%an%x1f%ae%x1f%cn%x1f%ce%x1f%s%x1f%b'], {
+          cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024
+        });
+        if (metaProc.error || metaProc.status !== 0) {
+          throw new Error(`Failed to read commit metadata: ${metaProc.stderr || metaProc.error?.message}`);
+        }
+        String(metaProc.stdout |
... [diff truncated at 120000 bytes]

```

## Defect Aggregation & Reporting Policy
Align with `.github/agentic-code-reviewers-prompt.md`:
- Aggregate all occurrences of the same underlying defect class into a single finding thread (do not duplicate issues across files).
- For each finding, name its defect class and the sibling shapes you probed in the same area, so the fixer sweep starts from your map instead of rediscovering it.
- Maximum 6 findings per review round.
- Each finding must provide: primary file:line coordinate, concrete evidence, minimal suggested fix diff, severity, and otherLocations list.
- Allowed severities: critical, warning, info ("nitpick" is accepted and normalized to info).
- Blocking semantics: critical and warning are blocking; info is non-blocking (informational only).

## Output Contract
Write your review verdict JSON to the designated report file. Output JSON only, no surrounding markdown:
```json
{
  "passed": true,
  "blockingCount": 0,
  "findings": [
    {
      "id": "CR-001",
      "defectClass": "defect-category-identifier",
      "file": "path/to/file.js",
      "line": 10,
      "evidence": "Concrete description of the failing behavior",
      "suggestedFix": "- old\n+ new",
      "otherLocations": ["path/to/sibling.js:25"],
      "severity": "critical"
    }
  ],
  "summary": "Summary of findings or clean review approval."
}
```