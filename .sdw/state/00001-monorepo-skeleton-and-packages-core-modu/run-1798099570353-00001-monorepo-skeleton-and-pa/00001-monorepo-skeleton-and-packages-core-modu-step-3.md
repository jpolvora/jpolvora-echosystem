# Step 3 Artifact: DAG Plan

- **Specification Slug:** 00001-monorepo-skeleton-and-packages-core-modu
- **Run ID:** run-1798099570353-00001-monorepo-skeleton-and-pa
- **Step:** 3 (DAG Generation)
- **Status:** completed
- **Exec Mode:** sequential
- **Generated At:** 2026-12-24T08:06:13.293Z

## Complexity Analysis

- **Level:** complex
- **Acceptance Criteria Count:** 8
- **Detected Touchpoints:** cli, state, vcs, pr, ui

## Task Decomposition

| Task ID | Title | Dependencies | Covered ACs | Target Files |
|---|---|---|---|---|
| task-1-test | 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Core Logic & Foundation) | none | AC1, AC2, AC3 | `packages/core/test/manifest.test.ts`<br>`packages/core/test/events.test.ts`<br>`packages/core/test/adapters.test.ts` |
| task-1-impl | 00001-monorepo-skeleton-and-packages-core-modu — Core Logic & Foundation | task-1-test | AC1, AC2, AC3 | `packages/core/package.json`<br>`packages/core/tsconfig.json`<br>`packages/core/src/index.ts`<br>`packages/core/src/manifest.ts`<br>`packages/core/src/events.ts` |
| task-2-test | 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Workflows & Integration) | task-1-impl | AC4, AC5, AC6 | inferred |
| task-2-impl | 00001-monorepo-skeleton-and-packages-core-modu — Workflows & Integration | task-2-test | AC4, AC5, AC6 | `packages/core/src/adapters.ts` |
| task-3-test | 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Task 3) | task-2-impl | AC7, AC8 | inferred |
| task-3-impl | 00001-monorepo-skeleton-and-packages-core-modu — Task 3 | task-3-test | AC7, AC8 | `PROJECT.PRD.md` |
| task-4-impl | 00001-monorepo-skeleton-and-packages-core-modu — Exact Files Overflow | task-3-impl | all | `package.json` |

## Exact Files Coverage

| Path | Assigning Tasks | Status | Waiver Reason |
|---|---|---|---|
| `package.json` | task-4-impl | assigned | - |
| `packages/core/package.json` | task-1-impl | assigned | - |
| `packages/core/tsconfig.json` | task-1-impl | assigned | - |
| `packages/core/src/manifest.ts` | task-1-impl | assigned | - |
| `packages/core/src/events.ts` | task-1-impl | assigned | - |
| `packages/core/src/adapters.ts` | task-2-impl | assigned | - |
| `packages/core/src/index.ts` | task-1-impl | assigned | - |
| `packages/core/test/manifest.test.ts` | task-1-test | assigned | - |
| `packages/core/test/events.test.ts` | task-1-test | assigned | - |
| `packages/core/test/adapters.test.ts` | task-1-test | assigned | - |

## Task Context Prompts

### Context Prompt: `00001-task-1-test` — 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Core Logic & Foundation)

```markdown
You are authoring tests for Task 1 of "00001-monorepo-skeleton-and-packages-core-modu". Write failing tests strictly asserting assigned acceptance criteria without modifying production code:
- AC1: The monorepo root shall declare `npm workspaces` including `packages/*`, require Node.js `>=22.20.0` in `engines`, and build all workspace packages as TypeScript ESM modules.
- AC2: The `packages/core` package shall have zero runtime npm dependencies and export its public types and factories from `packages/core/src/index.ts`.
- AC3: When a valid `ModuleManifest` is registered in `ModuleRegistry`, the registry shall store it, preserve its declared dependencies, and resolve deterministic topological start and reverse stop orders.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

### Context Prompt: `00001-task-1-impl` — 00001-monorepo-skeleton-and-packages-core-modu — Core Logic & Foundation

```markdown
You are implementing Task 1 for "00001-monorepo-skeleton-and-packages-core-modu". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC1: The monorepo root shall declare `npm workspaces` including `packages/*`, require Node.js `>=22.20.0` in `engines`, and build all workspace packages as TypeScript ESM modules.
- AC2: The `packages/core` package shall have zero runtime npm dependencies and export its public types and factories from `packages/core/src/index.ts`.
- AC3: When a valid `ModuleManifest` is registered in `ModuleRegistry`, the registry shall store it, preserve its declared dependencies, and resolve deterministic topological start and reverse stop orders.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

### Context Prompt: `00001-task-2-test` — 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Workflows & Integration)

```markdown
You are authoring tests for Task 2 of "00001-monorepo-skeleton-and-packages-core-modu". Write failing tests strictly asserting assigned acceptance criteria without modifying production code:
- AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
- AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

### Context Prompt: `00001-task-2-impl` — 00001-monorepo-skeleton-and-packages-core-modu — Workflows & Integration

```markdown
You are implementing Task 2 for "00001-monorepo-skeleton-and-packages-core-modu". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
- AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

### Context Prompt: `00001-task-3-test` — 00001-monorepo-skeleton-and-packages-core-modu — Test Authoring (Task 3)

```markdown
You are authoring tests for Task 3 of "00001-monorepo-skeleton-and-packages-core-modu". Write failing tests strictly asserting assigned acceptance criteria without modifying production code:
- AC7: The `packages/core` adapter interfaces (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`) shall define transport- and agent-agnostic contracts verified by in-memory stub-adapter tests without referencing any concrete LLM vendor, CLI binary, or coding agent runtime.
- AC8: When `npm run build && npm test` is executed from the repository root, the build and native `node:test` suites for `packages/core` shall pass with exit code `0`.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

### Context Prompt: `00001-task-3-impl` — 00001-monorepo-skeleton-and-packages-core-modu — Task 3

```markdown
You are implementing Task 3 for "00001-monorepo-skeleton-and-packages-core-modu". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC7: The `packages/core` adapter interfaces (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`) shall define transport- and agent-agnostic contracts verified by in-memory stub-adapter tests without referencing any concrete LLM vendor, CLI binary, or coding agent runtime.
- AC8: When `npm run build && npm test` is executed from the repository root, the build and native `node:test` suites for `packages/core` shall pass with exit code `0`.

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

### Context Prompt: `00001-task-4-impl` — 00001-monorepo-skeleton-and-packages-core-modu — Exact Files Overflow

```markdown
You are implementing the declared Exact files assigned to the overflow task for "00001-monorepo-skeleton-and-packages-core-modu": package.json

Architectural Approach:
Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.

Test Plan:
Registering two modules with identical `id` throws a duplicate-module error.
```

