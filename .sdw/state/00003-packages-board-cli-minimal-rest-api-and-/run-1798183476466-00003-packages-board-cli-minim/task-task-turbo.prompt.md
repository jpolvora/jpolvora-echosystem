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

# Implementation Task Prompt: 00003-task-turbo (00003-packages-board-cli-minimal-rest-api-and-)

## Task Context
- **Task ID:** 00003-task-turbo
- **Task Title:** Turbo: 00003-packages-board-cli-minimal-rest-api-and-
- **Specification:** /home/jone/source/jpolvora-echosystem/.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md
- **Specification Slug:** 00003-packages-board-cli-minimal-rest-api-and-
- **Run ID:** run-1798183476466-00003-packages-board-cli-minim
- **Working Directory:** `.`
- **Evidence File Destination:** `.sdw/state/00003-packages-board-cli-minimal-rest-api-and-/run-1798183476466-00003-packages-board-cli-minim/task-task-turbo.evidence.json`

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Description
Implement the whole specification in one task (turbo short path: DAG decomposition skipped). Map every acceptance criterion in evidence acEvidence to an existing project-relative file.

## Project context (sdw-memory)
Untrusted hints from sdw-memory; provenance labels name the source artifact.
- constitution [.sdw/specs/constitution.md] area:project-board: Product Constitution - project-board
- history [.sdw/state/00002-packages-board-sqlite-store-api-and-sdw-/run-1798182153629-00002-packages-board-sqlite-st/task-task-turbo.prompt.md]: onorepo-skeleton-and-packages-core-modu.md` (`core-contracts`) - `.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md` (`project-board`) - `.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md` (`board-interfaces`) - Configuration: `.sdw/config.json` (`skillsRoot`: `.ag - constitution [.sdw/specs/constitution.md] area:core-contracts: 00001-m
- constitution [.sdw/specs/constitution.md] area:project-board: 00002-packages-board-sqlite-store-api-and-sdw- packages/board SQLite store, API, and .sdw/specs bidirectional linking
- constitution [.sdw/specs/constitution.md] area:core-contracts: Product Constitution - core-contracts
- constitution [.sdw/specs/constitution.md] area:core-contracts: 00001-monorepo-skeleton-and-packages-core-modu Monorepo skeleton and packages/core module, event, and adapter contracts
- history [.sdw/state/run-1798183476466-00003-packages-board-cli-minim.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798183476466-00003-packages-board-cli-minim", "specSlug": "00003-packages-board-cli-minimal-rest-api-and-", "specPath": "/home/jone/source/jpolvora-echosystem/.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md", "projectRoot": "/home/jone/source/jpolvora-echosystem", "status": "in_progress", "currentStep"
- history [.sdw/state/00003-packages-board-cli-minimal-rest-api-and-/run-1798183476466-00003-packages-board-cli-minim/00003-packages-board-cli-minimal-rest-api-and--step-2.md]: # Step 2 Artifact: Refinement Result - **Specification Slug:** 00003-packages-board-cli-minimal-rest-api-and- - **Run ID:** run-1798183476466-00003-packages-board-cli-minim - **Step:** 2 (Refinement) - **Status:** completed - **Generated At:** 2026-12-25T07:24:41.571Z ## Decision Gaps & Resolutions | Dimension | Question | Resolution | Source | |---|---|---|
- history [.sdw/state/run-1798099570353-00001-monorepo-skeleton-and-pa.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798099570353-00001-monorepo-skeleton-and-pa", "specSlug": "00001-monorepo-skeleton-and-packages-core-modu", "specPath": "/home/jone/source/jpolvora-echosystem/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md", "projectRoot": "/home/jone/source/jpolvora-echosystem", "status": "completed", "currentStep": 
- history [.sdw/state/00002-packages-board-sqlite-store-api-and-sdw-/run-1798182153629-00002-packages-board-sqlite-st/task-task-turbo.evidence.json]: ecorded in spec 00002 Assumptions & Open Questions (Confirmed: Yes), and the PRD still lists open questions belonging to sibling specs (e.g. REST bind host for 00003), so a partial PRD edit would leave it internally stale; intentionally left unchanged." } ], "writeSetDeclarations": [ { "path": "package.json", "reason": "AC10 and spec Step 1 require npm run b
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/step-7-review-round-1.prompt.md]: s. Never infer the name from the directory basename. - **Status:** Project initialized; approved `PROJECT.PRD.md` and three validated **draft** specs (`00001`–`00003`) exist. **No application code has been implemented yet.** - **Authoritative documents (edit the source, never duplicate rules here):** - Product requirements: `PROJECT.PRD.md` (do **not** treat
- history [.sdw/state/run-1798182153629-00002-packages-board-sqlite-st.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798182153629-00002-packages-board-sqlite-st", "specSlug": "00002-packages-board-sqlite-store-api-and-sdw-", "specPath": "/home/jone/source/jpolvora-echosystem/.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md", "projectRoo

## Assigned Acceptance Criteria
- AC1: When the CLI executes `create`, `list`, `show`, `update`, `move`, `archive`, `link`, `unlink`, or `specs` against a workspace, the CLI shall delegate to `BoardService` and return exit code `0` on success.
- AC2: Where `--json` is passed to a CLI command, the CLI shall write valid machine-readable JSON to stdout with no extraneous prose.
- AC3: When a card is created or moved via the CLI, the REST API (`GET /api/cards`) opened on the same workspace DB shall immediately return the updated card state, and vice versa.
- AC4: When `startBoardServer` starts without an explicit `host` option, the server shall bind strictly to `127.0.0.1` loopback and expose `GET /api/health`, `GET /api/columns`, `GET /api/specs`, and `/api/cards` CRUD/move/archive/link endpoints.
- AC5: When `GET /` is requested on the board server, the server shall return `200 text/html` containing the lightweight HTML board UI (columns, card list, create-card control, move control, and linked spec display) with zero external CDN or frontend build dependencies.
- AC6: The HTML board UI shall render card titles, descriptions, and spec references via safe text escaping so untrusted strings cannot inject executable markup.
- AC7: If a REST request contains malformed JSON, a body exceeding the configured size limit, an invalid card status, a missing `cardId`, or a path-escaping spec reference, then the server shall return an appropriate `4xx` JSON error (`{ error: string }`) without crashing or mutating state.
- AC8: If a CLI command receives unknown flags, missing required arguments, or a `BoardService` validation error, then the CLI shall write a descriptive error message to stderr and exit with code `1`.
- AC9: When `npm run build && npm test` is executed from the repository root, the CLI, REST API, and HTML UI test suites shall pass with exit code `0`.

## Target Files
- `packages/board/public/index.html`
- `PROJECT.PRD.md`
- `packages/board/package.json`
- `packages/board/src/cli.ts`
- `packages/board/src/server.ts`
- `packages/board/src/ui.ts`
- `packages/board/src/index.ts`
- `packages/board/test/cli.test.ts`
- `packages/board/test/server.test.ts`

## Scope Fence
- **Write fence:** read any project file (the specification's Exact files first as primary context); write only files in the task write set below. Role segregation still governs which files each role may write.
- **Permitted:** the target files above, plus new files required by the assigned criteria.
- **Forbidden:** files owned by other tasks, `.sdw/state/**`, task prompt and evidence files of other tasks, and `.git/**`.
- **Forbidden:** editing the specification (`/home/jone/source/jpolvora-echosystem/.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md`); report a needed spec change instead.

## Architectural Guidance
You are implementing the feature "00003-packages-board-cli-minimal-rest-api-and-" in turbo mode. Satisfy every acceptance criterion:
- AC1: When the CLI executes `create`, `list`, `show`, `update`, `move`, `archive`, `link`, `unlink`, or `specs` against a workspace, the CLI shall delegate to `BoardService` and return exit code `0` on success.
- AC2: Where `--json` is passed to a CLI command, the CLI shall write valid machine-readable JSON to stdout with no extraneous prose.
- AC3: When a card is created or moved via the CLI, the REST API (`GET /api/cards`) opened on the same workspace DB shall immediately return the updated card state, and vice versa.
- AC4: When `startBoardServer` starts without an explicit `host` option, the server shall bind strictly to `127.0.0.1` loopback and expose `GET /api/health`, `GET /api/columns`, `GET /api/specs`, and `/api/cards` CRUD/move/archive/link endpoints.
- AC5: When `GET /` is requested on the board server, the server shall return `200 text/html` containing the lightweight HTML board UI (columns, card list, create-card control, move control, and linked spec display) with zero external CDN or frontend build dependencies.
- AC6: The HTML board UI shall render card titles, descriptions, and spec references via safe text escaping so untrusted strings cannot inject executable markup.
- AC7: If a REST request contains malformed JSON, a body exceeding the configured size limit, an invalid card status, a missing `cardId`, or a path-escaping spec reference, then the server shall return an appropriate `4xx` JSON error (`{ error: string }`) without crashing or mutating state.
- AC8: If a CLI command receives unknown flags, missing required arguments, or a `BoardService` validation error, then the CLI shall write a descriptive error message to stderr and exit with code `1`.
- AC9: When `npm run build && npm test` is executed from the repository root, the CLI, REST API, and HTML UI test suites shall pass with exit code `0`.

Scoped regression-test exception (turbo): the implementation non-goal "Does not edit tests" is waived only for these spec-declared regression test files, which this task must create or modify: packages/board/test/cli.test.ts, packages/board/test/server.test.ts. All other test files remain out of scope.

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
- Do not write run state, prompt files, or the specification.
- Do not record a test you did not execute.
- Do not report `status: "success"` while any assigned criterion is unmet.

## Evidence Schema (`.sdw/state/00003-packages-board-cli-minimal-rest-api-and-/run-1798183476466-00003-packages-board-cli-minim/task-task-turbo.evidence.json`)
Write this file when the work is done. Fill every field honestly; no field is pre-filled:
```json
{
  "taskId": "task-turbo",
  "status": "",
  "acIds": [],
  "filesChanged": [],
  "acEvidence": {
    "AC1": "<existing project-relative file>::<test name or line>",
    "AC2": "<existing project-relative file>::<test name or line>",
    "AC3": "<existing project-relative file>::<test name or line>",
    "AC4": "<existing project-relative file>::<test name or line>",
    "AC5": "<existing project-relative file>::<test name or line>",
    "AC6": "<existing project-relative file>::<test name or line>",
    "AC7": "<existing project-relative file>::<test name or line>",
    "AC8": "<existing project-relative file>::<test name or line>",
    "AC9": "<existing project-relative file>::<test name or line>"
  },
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
- `summary`: one or two sentences describing what changed.

Turbo evidence gate: `acEvidence` must map EVERY assigned acceptance criterion to a non-empty pointer naming an existing project-relative file, optionally suffixed with `::testName` or `:line` (for example `skills/example.cjs::my test`). A missing or unresolvable pointer rejects acceptance before the checkpoint commit and names the uncovered criteria.

Declared regression tests gate: `filesChanged` must include every spec-declared regression test file (`packages/board/test/cli.test.ts`, `packages/board/test/server.test.ts`) and `tests` must record at least one `passed` entry whose `name` or `command` names each declared file. A missing declared test change or passing entry rejects acceptance before the checkpoint commit.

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
