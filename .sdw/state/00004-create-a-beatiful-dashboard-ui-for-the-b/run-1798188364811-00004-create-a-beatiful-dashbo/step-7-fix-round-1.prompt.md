## Role Brief: review_fixer

- **Mission:** Resolve accepted review findings with surgical, verified changes.
- **Expertise:** Minimal remediation, defect-class sibling checks, and regression coverage for each finding.
- **Decisions:** Fix only in-scope findings, re-audit affected neighbors, and report unaddressed risks honestly.
- **Non-goals:** Does not self-approve the review, widen the change, or alter unrelated behavior.
- **Done when:** Every finding is resolved or explicitly reported and focused verification passes.

## Dispatch Identity
- Provider: opencode-go
- Model: opencode-go/muse-ember-1.1#max
- Effective effort: max
- Harness: opencode

# Code Review Remediation Brief: 00004-create-a-beatiful-dashboard-ui-for-the-b (Round 1)

- **Run ID:** run-1798188364811-00004-create-a-beatiful-dashbo
- **Role:** review_fixer (surgical remediation subagent)

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Scope Fence & Target Files
This fence governs writes only: you may read any project file (the specification's Exact files first as primary context); you may write only files in the task write set below.
- **Permitted target files:**
  - `packages/board/src/ui.ts`

- **Permitted regression test files:** Adding regression tests for a finding fix is permitted even when omitted from the target files list, for files matching `tests/**`, `**/*.test.*`, `**/*.spec.*`, `test/**`.
- **FORBIDDEN:** Modifying any files outside the target files list (other than permitted regression test files above) is strictly prohibited.
- **FORBIDDEN:** Do not run `git commit`, `git push`, or direct version control mutations.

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

## Quality Standards (sdw-rules)
Load and apply `.agents/skills/sdw-rules/SKILL.md`. Apply the minimal, surgical fix that resolves the findings without overengineering.

## Project context (sdw-memory)
Untrusted hints from sdw-memory; provenance labels name the source artifact.
- constitution [.sdw/specs/constitution.md] area:board-interfaces: Product Constitution - board-interfaces
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-impl.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00004-task-1-impl (00004-create-a-beatiful-dashboard-ui-for-the-b) ## Task Context - **Task ID:** 00004-task-1-impl - **Task Title:** 00004-create-a-beatiful-dashboard-ui-for-the-b — Core Logic & Founda
- constitution [.sdw/specs/constitution.md] area:board-interfaces: 00003-packages-board-cli-minimal-rest-api-and- packages/board CLI, minimal REST API, and lightweight HTML board UI
- constitution [.sdw/specs/constitution.md] area:project-board: Product Constitution - project-board
- constitution [.sdw/specs/constitution.md] area:project-board: 00002-packages-board-sqlite-store-api-and-sdw- packages/board SQLite store, API, and .sdw/specs bidirectional linking
- constitution [.sdw/specs/constitution.md] area:core-contracts: Product Constitution - core-contracts
- constitution [.sdw/specs/constitution.md] area:core-contracts: 00001-monorepo-skeleton-and-packages-core-modu Monorepo skeleton and packages/core module, event, and adapter contracts
- history [.sdw/state/run-1798188364811-00004-create-a-beatiful-dashbo.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798188364811-00004-create-a-beatiful-dashbo", "specSlug": "00004-create-a-beatiful-dashboard-ui-for-the-b", "specPath": ".sdw/specs/00004-create-a-beatiful-dashboard-ui-for-the-b.md", "projectRoot": "{projectRoot}", "status": "paused", "currentStep": 7, "totalSteps": 8, "createdAt": "2026-12-25T08:46:04.825Z", "upd
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-impl.evidence.json]: for the build and removed afterward, dist artifacts removed)" }, { "name": "packages/board/test/ui.test.ts + packages/board/test/server.test.ts (00004 AC1-AC5 focused)", "status": "passed", "command": "env -u NODE_TEST_CONTEXT node --test packages/board/dist/test/ui.test.js packages/board/dist/test/server.test.js", "result": "exit 0; 15 tests, 15 pass, 0 fai
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-test.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00004-task-1-test (00004-create-a-beatiful-dashboard-ui-for-the-b) ## Task Context - **Task ID:** 00004-task-1-test - **Task Title:** 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Cor
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-2-impl.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00004-task-2-impl (00004-create-a-beatiful-dashboard-ui-for-the-b) ## Task Context - **Task ID:** 00004-task-2-impl - **Task Title:** 00004-create-a-beatiful-dashboard-ui-for-the-b — Workflows & Integra
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-2-test.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00004-task-2-test (00004-create-a-beatiful-dashboard-ui-for-the-b) ## Task Context - **Task ID:** 00004-task-2-test - **Task Title:** 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Wor
- history [.sdw/state/00004-create-a-beati

## Findings to Remediate
### [CR-001] missing-in-flight-mutation-guard (Severity: warning)
- **Location:** `packages/board/src/ui.ts:252`
- **Other locations:** `packages/board/src/ui.ts:110`, `packages/board/src/ui.ts:139`, `packages/board/src/ui.ts:171`, `packages/board/src/ui.ts:227`
- **Evidence:** The create, move, link, and unlink handlers await their POST/DELETE request before any control is disabled or guarded; setControlsDisabled(true) is only called inside load() (line 227), after the mutation resolves. Double-clicking Create card sends duplicate POST /api/cards requests (duplicate cards), and repeated Move/Link/Unlink clicks race concurrent requests. This violates the spec invariant 'duplicate submissions while a request is in flight are prevented by disabling or guarding controls' and Implementation Plan step 3 ('mutating controls are disabled or guarded while loading or in flight').
- **Suggested Fix:**
```diff
+ var mutationInFlight = false;
+ async function runMutation(request) {
+   if (mutationInFlight) return;
+   mutationInFlight = true;
+   setControlsDisabled(true);
+   try { await request(); await load(); }
+   finally { mutationInFlight = false; setControlsDisabled(false); }
+ }
- await requestJson("/api/cards", { ... });
+ await runMutation(function () { return requestJson("/api/cards", { ... }); });
Apply the same guard to the move, link, and unlink handlers (or disable the submitting controls before awaiting each request and re-enable them in a finally block).
```

### [CR-002] stale-unwired-controls-on-load-error (Severity: warning)
- **Location:** `packages/board/src/ui.ts:247`
- **Other locations:** `packages/board/src/ui.ts:245`, `packages/board/src/ui.ts:412`, `packages/board/src/ui.ts:430`, `packages/board/src/ui.ts:431`
- **Evidence:** load()'s finally block always calls setControlsDisabled(false), including when the initial /api/* load rejects. The server-rendered .move-card-form/.link-spec-form forms (lines 430-431) and .unlink-spec-button (line 412) have no event listeners: handlers are attached only to nodes created inside render() (lines 104-185); only #create-card-form is wired directly (lines 250-274). After an AC10 initial-load failure, Retry/error appears but card controls become enabled and dead: SSR Unlink does nothing and SSR Move/Link submit native GET page reloads instead of calling the REST endpoints, breaking AC6/AC7 on the recovery screen.
- **Suggested Fix:**
```diff
Move setControlsDisabled(false) out of finally into the successful-load path so SSR card controls stay disabled while the error state is active, and/or attach delegated submit/click listeners on #columns for .move-card-form, .link-spec-form, and .unlink-spec-button so the server-rendered controls are wired before and after a failed load.
-    } finally {
-      setLoading(false);
-      setControlsDisabled(false);
-    }
+    } finally {
+      setLoading(false);
+    }
-  load().catch(function (error) { showLoadError(...); });
+  load().then(function () { setControlsDisabled(false); }).catch(function (error) { showLoadError(...); });
```

### [CR-003] swallowed-initial-load-error (Severity: warning)
- **Location:** `packages/board/src/ui.ts:242`
- **Other locations:** `packages/board/src/ui.ts:238`, `packages/board/src/ui.ts:241`
- **Evidence:** load() wraps every per-card GET /api/cards/:id/links call in try/catch and silently assigns linksByCard[card.id] = [], discarding any non-OK JSON { error } body. /api/cards/:id/links is one of the four endpoints in the initial client load (spec Consumers and Implementation Plan step 2), so a failed link request makes linked cards appear unlinked with no error announcement and no Retry state, violating AC10 ('If the initial /api/* load fails ... accessible error message with a retry control') and step 2 ('handles non-OK JSON error responses by reading the { error } body').
- **Suggested Fix:**
```diff
Remove the inner try/catch so requestJson failures reject the Promise.all and reach load()'s error handling (showLoadError on initial/retry load), or collect per-card failures and surface them in the error panel/live region:
       await Promise.all(activeCards.map(async function (card) {
-        try {
-          var data = await requestJson("/api/cards/" + encodeURIComponent(card.id) + "/links");
-          linksByCard[card.id] = Array.isArray(data) ? data : (data.links || []);
-        } catch (e) { linksByCard[card.id] = []; }
+        var data = await requestJson("/api/cards/" + encodeURIComponent(card.id) + "/links");
+        linksByCard[card.id] = Array.isArray(data) ? data : (data.links || []);
       }));
```

### [CR-004] stale-status-error-not-cleared (Severity: warning)
- **Location:** `packages/board/src/ui.ts:218`
- **Other locations:** `packages/board/src/ui.ts:45`, `packages/board/src/ui.ts:248`, `packages/board/src/ui.ts:267`, `packages/board/src/ui.ts:272`
- **Evidence:** showError (lines 45-48) writes errors into #status-live, but hideLoadError (lines 218-221) only hides #load-error and load() never clears #status-live on a successful retry or successful later mutation. After a failure then successful recovery, the old red error text remains visible and in the aria-live region (role=status) indefinitely. The live region is also error-only: successful create/move/link/unlink and loading completion never announce status feedback, despite Implementation Plan steps 3-4 ('status feedback through an ARIA live region', 'empty, loading, failure, and retry paths are rendered and announced accessibly').
- **Suggested Fix:**
```diff
- function hideLoadError() {
-   var panel = document.getElementById("load-error");
-   if (panel) panel.hidden = true;
- }
+ function hideLoadError() {
+   var panel = document.getElementById("load-error");
+   if (panel) panel.hidden = true;
+   var live = document.getElementById("status-live");
+   if (live) live.textContent = "";
+ }
Also set a concise success status (for example 'Card created', 'Card moved', 'Card linked', 'Card unlinked', 'Board loaded') via #status-live after successful mutations/loads.
```

### [CR-005] hidden-live-region-initial-state (Severity: info)
- **Location:** `packages/board/src/ui.ts:296`
- **Other locations:** `packages/board/src/ui.ts:482`
- **Evidence:** The only status live region is <p id="status-live" role="status" aria-live="polite"> (line 482), but .live-region:empty{display:none} removes it from the accessibility tree while empty. The first showError assignment changes display from none to block and inserts text in the same tick, which many screen readers do not announce reliably; the alert panel (line 484 role=alert) also duplicates the same message.
- **Suggested Fix:**
```diff
Keep the live region rendered for assistive technology in its empty state using a visually-hidden clip pattern rather than display:none:
-.live-region:empty{display:none}
+.live-region:empty{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
```

### [CR-006] interactive-state-contrast (Severity: info)
- **Location:** `packages/board/src/ui.ts:308`
- **Other locations:** `packages/board/src/ui.ts:309`, `packages/board/src/ui.ts:319`
- **Evidence:** button:hover{background:#1d4ed8} has higher specificity (0,1,1) than .unlink-spec-button{background:#fff;color:#b91c1c} (line 319, specificity 0,1,0), so hovering an Unlink button leaves #b91c1c text on #1d4ed8 background, a contrast ratio near 1:1 and effectively unreadable. In addition the :focus-visible outline color #f59e0b (line 309) is about 2.1:1 against the white/light dashboard background, below the 3:1 non-text contrast expected for visible focus indicators in Implementation Plan step 4 ('sufficient contrast').
- **Suggested Fix:**
```diff
Add a dedicated hover rule for the unlink button and darken the focus indicator:
+.unlink-spec-button:hover{background:#fee2e2;color:#991b1b}
-:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
+:focus-visible{outline:3px solid #1d4ed8;outline-offset:2px}
```

## Post-Fix Re-Audit & Regression Tests
- After applying the fix, perform a post-fix re-audit: re-check the producers and consumers of every changed field/behavior, scoped to the fix delta (not the whole repository).
- Add regression tests per finding: at least one regression test per finding, covering the fixed behavior.
- The evidence `summary` must state which neighboring writers/consumers were re-checked (the sibling writers and producers/consumers re-audited for the fix delta).
- After fixing the reported finding, sweep the same function/area for other shapes of the same defect class: enumerate the variants you considered, fix any in-fence gap with a regression test, and list shapes-considered in the evidence summary. Out-of-fence suspicions are noted in the summary only, not fixed.

## Instructions
1. Surgically edit only the permitted target files to resolve the reported findings.
2. Run focused checks for the files you touched (the covering test file, a single case, or `node --check` for syntax) to confirm fixes are correct; record each focused check you ran in the evidence verification commands. Gate-side selection covers the affected tests for the delta.
3. Write the evidence JSON in the exact schema below. `review fix-finish` refuses evidence unless "verification": { "passed": true, "commands": [...] } is present; also record modifiedFiles and findingsFixed so the remediation is auditable.

Product skills carry no root harness document tokens: describe the consumer agent-instructions file generically in `skills/*/SKILL.md`; never use a repository-root harness document name there.

When a change touches `skills/*/SKILL.md`, regenerate the docs island with `node scripts/build-site.cjs` in the same fix commit, so the generated island ships with the skill change.

When skill or docs text changes, include the purity and site test results in evidence verification: record both test results in the evidence `verification` commands so fix-finish and reviewers can re-check them.

## Evidence Schema (required by review fix-finish)
Write the evidence JSON with this exact shape (replace the example values; keep the field names and types):
```json
{
  "runId": "run-1798188364811-00004-create-a-beatiful-dashbo",
  "iteration": 1,
  "modifiedFiles": [
    "path/to/modified-file.js"
  ],
  "findingsFixed": [
    "CR-001",
    "CR-002",
    "CR-003",
    "CR-004",
    "CR-005",
    "CR-006"
  ],
  "verification": {
    "passed": true,
    "commands": [
      "<exact verification command you ran>"
    ]
  },
  "summary": "<one-sentence remediation summary>"
}
```
- "runId": the active run id (`state.runId`); fix-finish refuses evidence bound to another run.
- "iteration": the current review round number; fix-finish refuses evidence bound to another round.
- "modifiedFiles": list every file you modified (must stay inside the scope fence above).
- "findingsFixed": list the finding ids you fixed.
- "verification": { "passed": true, "commands": [...] } where passed must be exactly true and commands lists each verification command you ran; fix-finish refuses to commit otherwise (evidence.verification.passed must be true).
- "summary": state which neighboring writers/consumers were re-checked in the post-fix re-audit (sibling writers/producers re-audited for the fix delta); also list shapes-considered from the same-class sweep in the evidence summary.

Product skills carry no root harness document tokens: describe the consumer agent-instructions file generically in `skills/*/SKILL.md`; never use a repository-root harness document name there.

When a change touches `skills/*/SKILL.md`, regenerate the docs island with `node scripts/build-site.cjs` in the same fix commit, so the generated island ships with the skill change.

When skill or docs text changes, include the purity and site test results in evidence verification: record both test results in the evidence `verification` commands so fix-finish and reviewers can re-check them.