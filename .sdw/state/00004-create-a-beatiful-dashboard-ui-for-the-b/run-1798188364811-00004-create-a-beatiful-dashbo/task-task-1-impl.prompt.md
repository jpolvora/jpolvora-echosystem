## Role Brief: implementation

- **Mission:** Make the smallest production change that satisfies the assigned outcomes and existing tests.
- **Expertise:** Reading the surrounding codebase, preserving invariants, and verifying with focused checks.
- **Decisions:** Match existing patterns; prefer clarity over new abstraction; stop at the requested scope.
- **Non-goals:** Does not edit tests, restate requirements, or refactor unrelated code.
- **Done when:** Focused checks pass and every changed file is inside the permitted scope.

## Dispatch Identity
- Provider: opencode-go
- Model: opencode-go/muse-ember-1.1
- Effective effort: high
- Harness: opencode

# Implementation Task Prompt: 00004-task-1-impl (00004-create-a-beatiful-dashboard-ui-for-the-b)

## Task Context
- **Task ID:** 00004-task-1-impl
- **Task Title:** 00004-create-a-beatiful-dashboard-ui-for-the-b — Core Logic & Foundation
- **Specification:** /home/jone/source/jpolvora-echosystem/.sdw/specs/00004-create-a-beatiful-dashboard-ui-for-the-b.md
- **Specification Slug:** 00004-create-a-beatiful-dashboard-ui-for-the-b
- **Run ID:** run-1798188364811-00004-create-a-beatiful-dashbo
- **Working Directory:** `.sdw/worktrees/run-1798188364811-00004-create-a-beatiful-dashbo/task-1-impl`
- **Evidence File Destination:** `.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-impl.evidence.json`

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Description
Execute implementation to satisfy the test suite for assigned acceptance criteria without modifying test files.

## Project context (sdw-memory)
Untrusted hints from sdw-memory; provenance labels name the source artifact.
- constitution [.sdw/specs/constitution.md] area:board-interfaces: Product Constitution - board-interfaces
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-test.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00004-task-1-test (00004-create-a-beatiful-dashboard-ui-for-the-b) ## Task Context - **Task ID:** 00004-task-1-test - **Task Title:** 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Cor
- constitution [.sdw/specs/constitution.md] area:board-interfaces: 00003-packages-board-cli-minimal-rest-api-and- packages/board CLI, minimal REST API, and lightweight HTML board UI
- constitution [.sdw/specs/constitution.md] area:core-contracts: Product Constitution - core-contracts
- constitution [.sdw/specs/constitution.md] area:core-contracts: 00001-monorepo-skeleton-and-packages-core-modu Monorepo skeleton and packages/core module, event, and adapter contracts
- constitution [.sdw/specs/constitution.md] area:project-board: Product Constitution - project-board
- constitution [.sdw/specs/constitution.md] area:project-board: 00002-packages-board-sqlite-store-api-and-sdw- packages/board SQLite store, API, and .sdw/specs bidirectional linking
- history [.sdw/state/run-1798188364811-00004-create-a-beatiful-dashbo.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798188364811-00004-create-a-beatiful-dashbo", "specSlug": "00004-create-a-beatiful-dashboard-ui-for-the-b", "specPath": "/home/jone/source/jpolvora-echosystem/.sdw/specs/00004-create-a-beatiful-dashboard-ui-for-the-b.md", "projectRoot": "/home/jone/source/jpolvora-echosystem", "status": "paused", "currentStep": 3, 
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/00004-create-a-beatiful-dashboard-ui-for-the-b-step-3.md]: # Step 3 Artifact: DAG Plan - **Specification Slug:** 00004-create-a-beatiful-dashboard-ui-for-the-b - **Run ID:** run-1798188364811-00004-create-a-beatiful-dashbo - **Step:** 3 (DAG Generation) - **Status:** completed - **Exec Mode:** sequential - **Generated At:** 2026-12-25T08:46:12.067Z ## Complexity Analysis - **Level:** complex - **Acceptance Criteria 
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-1-impl.prompt.md]: oot workspaces packages/*, engines >=22.20.0, tsc/node --test scripts, core type module), AC2 (zero runtime dependencies, index exports ModuleRegistry/EventBus/createEventBus), and AC3 (stored manifest preserves dependencies exactly, deterministic topological start order [assets,core,board,cli] regardless of registration order, exact reverse stop order, froz
- history [.sdw/state/00003-packages-board-cli-minimal-rest-api-and-/run-1798183476466-00003-packages-board-cli-minim/task-task-turbo.evidence.json]: ntained renderBoardHtml() in packages/board/src/ui.ts served directly by server.ts, so a second static copy would be stale duplication and is intentionally not created." }, { "path": "PROJECT.PRD.md", "reason": "PRD already scopes CLI, minimal REST API, and lightweight HTML board UI in v1 and lists them in success criteria; loopback host, default port, node:
- history [.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-test.evidence.json]: moved after the run, leaving only the two test files changed)" }, { "name": "packages/board/test/ui.test.ts + packages/board/test/server.test.ts (00004 AC1-AC5 red phase)", "status": "failed", "command": "env -u NODE_TEST_CONTEXT node --test packages/board/dist/test/ui.test.js packages/board/dist/test/server.test.js", "result": "exit 1; 15 tests, 5 pass, 10 
- history

## Assigned Acceptance Criteria
- AC1: The `GET /` board dashboard shall be served by `renderBoardHtml` as a self-contained `200 text/html` document with inline CSS and vanilla JavaScript and no external network assets.
- AC2: The board dashboard shall display a header with the board title and summary statistics for total active cards, per-column card counts, and the number of discovered specs.
- AC3: When the viewport width is narrow, the board dashboard shall reflow its columns and cards into a responsive horizontally scrollable or stacked layout with no page-level horizontal overflow.
- AC4: When a user submits the create-card form with a title, the dashboard shall send `POST /api/cards` with the selected status, kind, and priority, reset the form on success, and refresh the board.
- AC5: If a create, move, link, or unlink request fails, then the dashboard shall show the API error message in an accessible live region without clearing the user's form input.

## Remaining Acceptance Criteria (do not regress)
Other tasks own these criteria. Do not claim them and do not break them:
- AC6
- AC7
- AC8
- AC9
- AC10
- AC11
- AC12
- AC13
- AC14
- AC15

## Target Files
- `packages/board/src/ui.ts`
- `packages/board/src/server.ts`
- `packages/board/src/index.ts`

## Scope Fence
- **Worktree fence (exclusive):** `.sdw/worktrees/run-1798188364811-00004-create-a-beatiful-dashbo/task-1-impl` is your exclusive write fence: make every task edit inside this worktree and never in the primary working tree. Prompt, evidence, and run-state files stay under the primary project state directory.
- **Write fence:** read any project file (the specification's Exact files first as primary context); write only files in the task write set below. Role segregation still governs which files each role may write.
- **Permitted:** only production code files (the target files above, plus new production files required by the assigned criteria). All test files are explicitly excluded.
- **Forbidden:** modifying test files matching configured test file patterns (tests/**, **/*.test.*, **/*.spec.*). Test file modifications are strictly prohibited.
- **Forbidden:** files owned by other tasks, `.sdw/state/**`, task prompt and evidence files of other tasks, and `.git/**`.
- **Forbidden:** editing the specification (`/home/jone/source/jpolvora-echosystem/.sdw/specs/00004-create-a-beatiful-dashboard-ui-for-the-b.md`); report a needed spec change instead.

## Dependency Context
Previously accepted tasks this task builds on:
- task-1-test: Authored failing-first tests pinning AC1-AC5: new packages/board/test/ui.test.ts (self-contained document, header + exact active/per-column/spec summary counts including archived exclusion and empty-workspace zero fallback, narrow-viewport reflow without page overflow, create POST with selected status/kind/priority gated on HTTP success before reset+refresh, and live-region error surfacing that preserves form input across create/move/link/unlink failures) plus a GET / integration block in packages/board/test/server.test.ts deriving the same exact stats from REST-created cards. No production code was modified; AC1-AC5 are pinned by these red tests and are not yet implemented. — files: packages/board/test/server.test.ts, packages/board/test/ui.test.ts

## Architectural Guidance
You are implementing Task 1 for "00004-create-a-beatiful-dashboard-ui-for-the-b". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC1: The `GET /` board dashboard shall be served by `renderBoardHtml` as a self-contained `200 text/html` document with inline CSS and vanilla JavaScript and no external network assets.
- AC2: The board dashboard shall display a header with the board title and summary statistics for total active cards, per-column card counts, and the number of discovered specs.
- AC3: When the viewport width is narrow, the board dashboard shall reflow its columns and cards into a responsive horizontally scrollable or stacked layout with no page-level horizontal overflow.
- AC4: When a user submits the create-card form with a title, the dashboard shall send `POST /api/cards` with the selected status, kind, and priority, reset the form on success, and refresh the board.
- AC5: If a create, move, link, or unlink request fails, then the dashboard shall show the API error message in an accessible live region without clearing the user's form input.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.

## Implementation Instructions
Satisfy the existing test suite. Modifying test files is strictly prohibited.

## Invariant Sweep (sdw-rules)
Before coding, run a mandatory invariant sweep: grep the repository (including other skills) for producers and consumers of every touched field/symbol, sibling writers of shared state files, and ordering metadata that selection logic depends on. Cover legacy-data handling when persisted formats change.
When the change alters general inference, mapping, parsing, or classification logic, run a differential/corpus check over in-repo fixtures/specs and report the diff count.
Your evidence `summary` must list invariants considered and sibling writers checked (and the differential diff count when applicable).

## Implementation Rules (sdw-rules)
Load and follow the shared `sdw-rules` skill before acting (installed under `.agents/skills/sdw-rules/` or `skills/sdw-rules/`). It is the canonical source for the rules below.
- **Simplicity first:** write the minimum code that satisfies the assigned criteria; no speculative abstraction, layering, or configurability.
- **Surgical changes:** write only files in the task write set (the scope fence); read any project file for context as needed; no drive-by refactors, renames, or formatting churn.
- **No unrequested features:** implement exactly what the assigned criteria require.
- **Spec-declared regression tests:** test files declared in the specification's ordered steps or Exact files list are mandatory deliverables: create or update them, run them, list them in `filesChanged`, and record a passing `tests` entry naming each declared file. Never report an acceptance criterion satisfied while a declared regression test file is unchanged or unrun.

## Test Discipline
- **While iterating:** run only the focused check for the files you touched, such as the single test file that covers them, one case, or `node --check` for syntax; do not re-run the full suite after every edit.
- **Gate-side selection:** the orchestrator gates select the affected tests for the changed delta, with recorded fallbacks to the full suite; workers run focused checks only. Record each focused check you ran in evidence `tests`.
- **Declared regression tests:** run each spec-declared regression test file you create or update itself, and record a `passed` entry whose `name` or `command` names that file in evidence `tests`.

## Prohibited Actions
- Do not run `git commit`, `git push`, `git branch`, `git checkout`, `git worktree`, or `git tag`. The orchestrator owns version control.
- Do not spawn subagents or delegate this task to another agent.
- Do not modify files outside the scope fence.
- Modifying test files is strictly prohibited. Test suite assertions must not be weakened or altered.
- Do not write run state, prompt files, or the specification.
- Do not record a test you did not execute.
- Do not report `status: "success"` while any assigned criterion is unmet.

## Evidence Schema (`.sdw/state/00004-create-a-beatiful-dashboard-ui-for-the-b/run-1798188364811-00004-create-a-beatiful-dashbo/task-task-1-impl.evidence.json`)
Write this file when the work is done. Fill every field honestly; no field is pre-filled:
```json
{
  "taskId": "task-1-impl",
  "status": "",
  "acIds": [],
  "filesChanged": [],
  "exactFileWaivers": [
    {
      "path": "<project-relative exact-file path intentionally left unchanged>",
      "reason": "<non-empty truthful reason it was left unchanged; never a token edit made only to satisfy the gate>"
    }
  ],
  "writeSetDeclarations": [
    {
      "path": "<project-relative file referenced by the specification but outside the task write set>",
      "reason": "<non-empty truthful reason the file had to change>"
    }
  ],
  "noChange": false,
  "noChangeReason": "<non-empty reason; required only when noChange is true>",
  "tests": [
    {
      "name": "<short test name>",
      "status": "",
      "command": "<command you ran>",
      "result": "<exit code and summary>"
    }
  ],
  "summary": ""
}
```
- `status`: `success` when every assigned criterion is met; otherwise `partial`, `failed`, or `blocked`.
- `acIds`: the assigned criteria this task satisfies.
- `filesChanged`: project-relative paths you actually modified or created.
- `exactFileWaivers`: use only when an exact-file path inside your write set is intentionally left unchanged. Record one entry per such path as `{"path": "<project-relative exact-file path>", "reason": "<non-empty, truthful reason it was left unchanged>"}`. The reason must be non-empty; never make a token edit solely to satisfy the exact-file coverage gate. Omit the field (or use `[]`) when every exact-file path is changed or none applies.
- `writeSetDeclarations`: declare an out-of-set changed file only when the specification references that path in a normative section and the change is genuinely required. Record `{"path": "<project-relative file>", "reason": "<non-empty truthful reason>"}`. Only a specification-referenced file with a non-empty reason is accepted; never use this to widen the fence for an unrelated file.
- `noChange` / `noChangeReason`: use only when the assigned criteria are already satisfied by the baseline and no work is needed (an honest no-work completion). Set `noChange: true`, `filesChanged: []`, `status: "success"`, a non-empty `noChangeReason`, and at least one named passing test. Leave `noChange` false (or omit both fields) otherwise; `noChange` is never a substitute for an exact-file waiver.
- `tests`: only commands you actually ran, with their real result; `[]` when nothing is testable. Each entry must be `{"name": "...", "status": "passed|failed|skipped", "command": "...", "result": "..."}` with a non-empty `name` and `status` one of `passed` | `failed` | `skipped`. Record TDD red runs and other failing runs honestly as `failed`; never omit a failing run or mark it `passed`. When the specification declares regression test files, record at least one `passed` entry whose `name` or `command` names each declared file.
- `summary`: one or two sentences describing what changed; the summary must also list invariants considered and sibling writers checked (and the differential diff count when applicable).

## Report Contract
Reply to the parent agent with a compact report, not code and not logs:
1. `taskId` and `status` (`success`, `partial`, `failed`, or `blocked`).
2. The project-relative `filesChanged` list.
3. The acceptance criteria ids satisfied.
4. Each test command executed with its result.
5. Blockers, when any criterion could not be met.
When `status` is not `success`, do not write a success evidence file; the parent will abandon and re-dispatch.
The parent submits `task finish` from the evidence file path after the worker reports; do not run it yourself.

## Finish Command
Do not run `task finish` yourself. After the worker reports, the parent submits `task finish` from the evidence file path; the parent owns submission and the worker must not run it.
