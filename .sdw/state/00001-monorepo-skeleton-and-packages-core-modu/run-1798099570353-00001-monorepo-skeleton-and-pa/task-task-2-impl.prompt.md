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

# Implementation Task Prompt: 00001-task-2-impl (00001-monorepo-skeleton-and-packages-core-modu)

## Task Context
- **Task ID:** 00001-task-2-impl
- **Task Title:** 00001-monorepo-skeleton-and-packages-core-modu — Workflows & Integration
- **Specification:** /home/jone/source/jpolvora-echosystem/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md
- **Specification Slug:** 00001-monorepo-skeleton-and-packages-core-modu
- **Run ID:** run-1798099570353-00001-monorepo-skeleton-and-pa
- **Working Directory:** `.`
- **Evidence File Destination:** `.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-2-impl.evidence.json`

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Description
Execute implementation to satisfy the test suite for assigned acceptance criteria without modifying test files.

## Project context (sdw-memory)
Untrusted hints from sdw-memory; provenance labels name the source artifact.
- constitution: constitution:consult-skipped
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-2-test.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00001-task-2-test (00001-monorepo-skeleton-and-packages-core-modu) ## Task Context - **Task ID:** 00001-task-2-test - **Task Title:** 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Wor
- history [.sdw/state/run-1798099570353-00001-monorepo-skeleton-and-pa.state.json]: { "orchestrator": "sdw-run", "runId": "run-1798099570353-00001-monorepo-skeleton-and-pa", "specSlug": "00001-monorepo-skeleton-and-packages-core-modu", "specPath": "/home/jone/source/jpolvora-echosystem/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md", "projectRoot": "/home/jone/source/jpolvora-echosystem", "status": "paused", "currentStep": 3, 
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-1-impl.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00001-task-1-impl (00001-monorepo-skeleton-and-packages-core-modu) ## Task Context - **Task ID:** 00001-task-1-impl - **Task Title:** 00001-monorepo-skeleton-and-packages-core-modu — Core Logic & Founda
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/00001-monorepo-skeleton-and-packages-core-modu-step-3.md]: # Step 3 Artifact: DAG Plan - **Specification Slug:** 00001-monorepo-skeleton-and-packages-core-modu - **Run ID:** run-1798099570353-00001-monorepo-skeleton-and-pa - **Step:** 3 (DAG Generation) - **Status:** completed - **Exec Mode:** sequential - **Generated At:** 2026-12-24T08:06:13.293Z ## Complexity Analysis - **Level:** complex - **Acceptance Criteria 
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-1-test.prompt.md]: . ## Dispatch Identity - Provider: opencode-go - Model: opencode-go/muse-ember-1.1 - Effective effort: high - Harness: opencode # Implementation Task Prompt: 00001-task-1-test (00001-monorepo-skeleton-and-packages-core-modu) ## Task Context - **Task ID:** 00001-task-1-test - **Task Title:** 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Cor
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-1-impl.evidence.json]: { "taskId": "task-1-impl", "status": "success", "acIds": ["AC1", "AC2", "AC3"], "filesChanged": [ "package.json", "packages/core/package.json", "packages/core/tsconfig.json", "packages/core/src/index.ts", "packages/core/src/manifest.ts", "packages/core/src/events.ts" ], "exactFileWaivers": [], "writeSetDeclarations": [ { "path": "package.json", "reason": "AC
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/00001-monorepo-skeleton-and-packages-core-modu-step-2.md]: # Step 2 Artifact: Refinement Result - **Specification Slug:** 00001-monorepo-skeleton-and-packages-core-modu - **Run ID:** run-1798099570353-00001-monorepo-skeleton-and-pa - **Step:** 2 (Refinement) - **Status:** completed - **Generated At:** 2026-12-24T08:06:12.059Z ## Decision Gaps & Resolutions | Dimension | Question | Resolution | Source | |---|---|---|
- history [.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-1-test.evidence.json]: { "taskId": "task-1-test", "status": "success", "acIds": [ "AC1", "AC2", "AC3" ], "filesChanged": [ "packages/core/test/manifest.test.ts"

## Assigned Acceptance Criteria
- AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
- AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.

## Remaining Acceptance Criteria (do not regress)
Other tasks own these criteria. Do not claim them and do not break them:
- AC1
- AC2
- AC3
- AC7
- AC8

## Target Files
- `packages/core/src/manifest.ts`
- `packages/core/src/events.ts`

## Scope Fence
- **Write fence:** read any project file (the specification's Exact files first as primary context); write only files in the task write set below. Role segregation still governs which files each role may write.
- **Permitted:** only production code files (the target files above, plus new production files required by the assigned criteria). All test files are explicitly excluded.
- **Forbidden:** modifying test files matching configured test file patterns (tests/**, **/*.test.*, **/*.spec.*). Test file modifications are strictly prohibited.
- **Forbidden:** files owned by other tasks, `.sdw/state/**`, task prompt and evidence files of other tasks, and `.git/**`.
- **Forbidden:** editing the specification (`/home/jone/source/jpolvora-echosystem/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md`); report a needed spec change instead.

## Dependency Context
Previously accepted tasks this task builds on:
- task-2-test: Extended packages/core/test/manifest.test.ts with AC4 negative tests (repeat duplicate attempts never overwriting the exact stored manifest, missing and transitive missing dependencies naming the missing id and resolving once registered, missing dependsOn from sibling spec 00002, two/three-module and self cycles naming all members) and created packages/core/test/events.test.ts pinning AC5 (envelope id/type/source/ISO-8601 timestamp, distinct ids, subscription-order invocation with async subscriber, exact Promise.allSettled outcomes with sync/async failure isolation, structuredClone payload isolation, type filtering, empty publish) and AC6 (unsubscribe stops only that subscriber, middle-unsubscribe order, idempotent repeat unsubscribe, unsubscribe-before-publish, per-type independence, re-subscribe). No production code modified; adapters.test.ts waived to the AC7 owner. — files: packages/core/test/manifest.test.ts, packages/core/test/events.test.ts

## Architectural Guidance
You are implementing Task 2 for "00001-monorepo-skeleton-and-packages-core-modu". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
- AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.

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

## Evidence Schema (`.sdw/state/00001-monorepo-skeleton-and-packages-core-modu/run-1798099570353-00001-monorepo-skeleton-and-pa/task-task-2-impl.evidence.json`)
Write this file when the work is done. Fill every field honestly; no field is pre-filled:
```json
{
  "taskId": "task-2-impl",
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
