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

# Implementation Task Prompt: 00002-task-turbo (00002-packages-board-sqlite-store-api-and-sdw-)

## Task Context
- **Task ID:** 00002-task-turbo
- **Task Title:** Turbo: 00002-packages-board-sqlite-store-api-and-sdw-
- **Specification:** /home/jone/source/jpolvora-echosystem/.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md
- **Specification Slug:** 00002-packages-board-sqlite-store-api-and-sdw-
- **Run ID:** run-1798182153629-00002-packages-board-sqlite-st
- **Working Directory:** `.`
- **Evidence File Destination:** `.sdw/state/00002-packages-board-sqlite-store-api-and-sdw-/run-1798182153629-00002-packages-board-sqlite-st/task-task-turbo.evidence.json`

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Description
Implement the whole specification in one task (turbo short path: DAG decomposition skipped). Map every acceptance criterion in evidence acEvidence to an existing project-relative file.

## Project context (sdw-memory)
Untrusted hints from sdw-memory; provenance labels name the source artifact.
- constitution [.sdw/specs/constitution.md] area:core-contracts: Product Constitution - core-contracts
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/step-7-review-round-1.prompt.md]: .sdw/specs/index.specs.md` - Active v1 draft specs: - `.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md` (`core-contracts`) - `.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md` (`project-board`) - `.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md` (`board-interfaces`) - Configuration: `.sdw/config.json` (`skillsRoot`: `.ag
- constitution [.sdw/specs/constitution.md] area:core-contracts: 00001-monorepo-skeleton-and-packages-core-modu Monorepo skeleton and packages/core module, event, and adapter contracts
- history [.sdw/state/run-1798182153629-00002-packages-board-sqlite-st.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798182153629-00002-packages-board-sqlite-st", "specSlug": "00002-packages-board-sqlite-store-api-and-sdw-", "specPath": "/home/jone/source/jpolvora-echosystem/.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md", "projectRoot": "/home/jone/source/jpolvora-echosystem", "status": "in_progress", "currentStep"
- history [.sdw/state/run-1798099570353-00001-monorepo-skeleton-and-pa.state.json]: only/deterministic; sibling writers/consumers checked by repo grep for ModuleRegistry/ModuleManifest/EventBus/dependsOn (only manifest.test.ts and sibling spec 00002, whose dependsOn alias is accepted alongside dependencies; no other writers of shared state exist). Differential/corpus check: n/a, no general inference/mapping/classification logic changed (dif
- history [.sdw/state/00002-packages-board-sqlite-store-api-and-sdw-/run-1798182153629-00002-packages-board-sqlite-st/00002-packages-board-sqlite-store-api-and-sdw--step-2.md]: # Step 2 Artifact: Refinement Result - **Specification Slug:** 00002-packages-board-sqlite-store-api-and-sdw- - **Run ID:** run-1798182153629-00002-packages-board-sqlite-st - **Step:** 2 (Refinement) - **Status:** completed - **Generated At:** 2026-12-25T07:02:42.308Z ## Decision Gaps & Resolutions | Dimension | Question | Resolution | Source | |---|---|---|
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/00001-monorepo-skeleton-and-packages-core-modu-step-2.md]: cope in/out` (In scope v1), `## Candidate capability areas` (`core-contracts`), `## Stack`, `## Constraints`, `## Success criteria`. - Sibling specifications: `00002-packages-board-sqlite-store-api-and-sdw-` (depends on `packages/core`), `00003-packages-board-cli-minimal-rest-api-and-` (depends on `00002`). - Existing `.agents/skills/` scripts are `.cjs` and
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/step-5-judge.diff.txt]: ckages/core/src/manifest.ts @@ -0,0 +1,121 @@ +export interface ModuleManifest { + id: string; + dependencies?: readonly string[]; + /** Sibling-spec alias (00002) for declared dependencies. */ + dependsOn?: readonly string[]; + version?: string; + [key: string]: unknown; +} + +export interface ModuleLifecycle { + start?: () => void | Promise<void>; + stop?:
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/step-5-judge.prompt.md]: ckages/core/src/manifest.ts @@ -0,0 +1,121 @@ +export interface ModuleManifest { + id: string; + dependencies?: readonly string[]; + /** Sibling-spec alias (00002) for declared dependencies. */ + dependsOn?: readonly string[]; + version?: string; + [key: string]: unknown; +} + +export interface ModuleLifecycle { + start?: () => void | Promise<void>; + stop?:
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa

## Assigned Acceptance Criteria
- AC1: When `resolveDefaultDbPath(workspaceRoot)` is called without an explicit override, the system shall return a SQLite file path outside the workspace git repository (under an OS user-data directory keyed by a deterministic workspace hash).
- AC2: When `openBoardDb` initializes a new or existing database, the system shall apply schema migrations idempotently with foreign keys enabled so reopening the same DB preserves all cards and spec links.
- AC3: When `createCard`, `updateCard`, `moveCard`, or `archiveCard` succeeds, the `BoardService` shall persist the updated row with UTC timestamps, increment a deterministic column position on create/move, and publish the matching typed `board.card.*` event through the `packages/core` `EventBus`.
- AC4: When `listCards` is called with optional filters (`status`, `kind`, `priority`, `specSlug`, `includeArchived`), the `BoardService` shall return matching cards ordered deterministically by column order, `position` ascending, and `createdAt` ascending.
- AC5: When `linkSpec(cardId, specRef)` is called with a valid spec under `.sdw/specs/`, the `BoardService` shall store the bidirectional link, emit `board.spec.linked`, and make the association queryable from both `getSpecsForCard(cardId)` and `getCardsForSpec(specSlug)`.
- AC6: While linking, querying, or discovering specifications, the `packages/board` module shall never create, modify, rename, or delete any file under `.sdw/specs/`.
- AC7: If `linkSpec` receives a path escaping `.sdw/specs/` (e.g., `../secret.md`), an unknown spec file, or a missing `cardId`, then the `BoardService` shall reject the call with a descriptive error and write no database row or event.
- AC8: If `moveCard` receives an invalid status not in the board's configured columns, then the `BoardService` shall reject the transition without altering the card or emitting an event.
- AC9: When `packages/board` is registered via `boardManifest` in `packages/core`'s `ModuleRegistry`, the module shall start cleanly with zero hard dependencies on any Phase 2 memory or orchestrator package.
- AC10: When `npm run build && npm test` is executed from the repository root, the `packages/board` test suite shall pass with exit code `0`.

## Target Files
- `PROJECT.PRD.md`
- `packages/board/package.json`
- `packages/board/tsconfig.json`
- `packages/board/src/types.ts`
- `packages/board/src/db.ts`
- `packages/board/src/spec-links.ts`
- `packages/board/src/service.ts`
- `packages/board/src/module.ts`
- `packages/board/src/index.ts`
- `packages/board/test/db.test.ts`
- `packages/board/test/service.test.ts`
- `packages/board/test/spec-links.test.ts`

## Scope Fence
- **Write fence:** read any project file (the specification's Exact files first as primary context); write only files in the task write set below. Role segregation still governs which files each role may write.
- **Permitted:** the target files above, plus new files required by the assigned criteria.
- **Forbidden:** files owned by other tasks, `.sdw/state/**`, task prompt and evidence files of other tasks, and `.git/**`.
- **Forbidden:** editing the specification (`/home/jone/source/jpolvora-echosystem/.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md`); report a needed spec change instead.

## Architectural Guidance
You are implementing the feature "00002-packages-board-sqlite-store-api-and-sdw-" in turbo mode. Satisfy every acceptance criterion:
- AC1: When `resolveDefaultDbPath(workspaceRoot)` is called without an explicit override, the system shall return a SQLite file path outside the workspace git repository (under an OS user-data directory keyed by a deterministic workspace hash).
- AC2: When `openBoardDb` initializes a new or existing database, the system shall apply schema migrations idempotently with foreign keys enabled so reopening the same DB preserves all cards and spec links.
- AC3: When `createCard`, `updateCard`, `moveCard`, or `archiveCard` succeeds, the `BoardService` shall persist the updated row with UTC timestamps, increment a deterministic column position on create/move, and publish the matching typed `board.card.*` event through the `packages/core` `EventBus`.
- AC4: When `listCards` is called with optional filters (`status`, `kind`, `priority`, `specSlug`, `includeArchived`), the `BoardService` shall return matching cards ordered deterministically by column order, `position` ascending, and `createdAt` ascending.
- AC5: When `linkSpec(cardId, specRef)` is called with a valid spec under `.sdw/specs/`, the `BoardService` shall store the bidirectional link, emit `board.spec.linked`, and make the association queryable from both `getSpecsForCard(cardId)` and `getCardsForSpec(specSlug)`.
- AC6: While linking, querying, or discovering specifications, the `packages/board` module shall never create, modify, rename, or delete any file under `.sdw/specs/`.
- AC7: If `linkSpec` receives a path escaping `.sdw/specs/` (e.g., `../secret.md`), an unknown spec file, or a missing `cardId`, then the `BoardService` shall reject the call with a descriptive error and write no database row or event.
- AC8: If `moveCard` receives an invalid status not in the board's configured columns, then the `BoardService` shall reject the transition without altering the card or emitting an event.
- AC9: When `packages/board` is registered via `boardManifest` in `packages/core`'s `ModuleRegistry`, the module shall start cleanly with zero hard dependencies on any Phase 2 memory or orchestrator package.
- AC10: When `npm run build && npm test` is executed from the repository root, the `packages/board` test suite shall pass with exit code `0`.

Scoped regression-test exception (turbo): the implementation non-goal "Does not edit tests" is waived only for these spec-declared regression test files, which this task must create or modify: packages/board/test/db.test.ts, packages/board/test/service.test.ts, packages/board/test/spec-links.test.ts. All other test files remain out of scope.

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

## Evidence Schema (`.sdw/state/00002-packages-board-sqlite-store-api-and-sdw-/run-1798182153629-00002-packages-board-sqlite-st/task-task-turbo.evidence.json`)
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
    "AC9": "<existing project-relative file>::<test name or line>",
    "AC10": "<existing project-relative file>::<test name or line>"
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

Declared regression tests gate: `filesChanged` must include every spec-declared regression test file (`packages/board/test/db.test.ts`, `packages/board/test/service.test.ts`, `packages/board/test/spec-links.test.ts`) and `tests` must record at least one `passed` entry whose `name` or `command` names each declared file. A missing declared test change or passing entry rejects acceptance before the checkpoint commit.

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
