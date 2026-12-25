# Step 2 Artifact: Refinement Result

- **Specification Slug:** 00001-monorepo-skeleton-and-packages-core-modu
- **Run ID:** run-1798099570353-00001-monorepo-skeleton-and-pa
- **Step:** 2 (Refinement)
- **Status:** completed
- **Generated At:** 2026-12-24T08:06:12.059Z

## Decision Gaps & Resolutions

| Dimension | Question | Resolution | Source |
|---|---|---|---|
| state_persistence | Where should session state be persisted across runs? | (Recommended) Persist to .sdw/state/{runId}.state.json | Recommended default |

## Decision Tree Walk

- **Total Dimensions Checked:** 4
- **Covered Dimensions:** 3
- **Gaps Resolved:** 1

## Technical Blueprint

- **Architectural Approach:** Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.
- **Test Plan:** Registering two modules with identical `id` throws a duplicate-module error.
- **Target Files:**
  - `packages/core/package.json`
  - `packages/core/tsconfig.json`
  - `packages/core/src/index.ts`
  - `packages/core/src/manifest.ts`
  - `packages/core/src/events.ts`
  - `packages/core/src/adapters.ts`
  - `packages/core/test/manifest.test.ts`
  - `packages/core/test/events.test.ts`
  - `packages/core/test/adapters.test.ts`
  - `.agents/skills/sdw-spec/scripts/validate_spec.cjs`

## Refined Spec Snapshot

```markdown
---
id: null
slug: 00001-monorepo-skeleton-and-packages-core-modu
title: "Monorepo skeleton and packages/core module, event, and adapter contracts"
source: local
type: feature
status: ready-to-implement
specDate: 2026-12-24
---

# Monorepo skeleton and packages/core module, event, and adapter contracts

Goal: Establish the `npm workspaces` monorepo skeleton for `jpolvora-echosystem` and deliver `packages/core`, the minimal shared foundation that keeps every module flexibly composable and strictly harness- and agent-agnostic.
Why: Every module (`board` in v1; `memory` and `orchestrator` in Phase 2) needs one lightweight, shared contract for registration, lifecycle events, and adapter boundaries without duplicating plumbing or binding to a specific coding agent.
User-visible change: Developers get a buildable, testable `npm workspaces` TypeScript (ESM) repository with `packages/core` exporting `ModuleRegistry`, `EventBus`, and transport-agnostic adapter interfaces.
Scope: Root workspace configuration (`npm workspaces`, TypeScript ESM, `node:test`), `packages/core` manifest/registry, typed in-process event bus, stub-tested `MemoryAdapter` and `RunnerAdapter` interfaces, and unit tests.
Out of scope: Concrete Phase 2 memory engines, remote worker daemons, network event transport, and any custom coding agent runtime.
Human-owned decisions: Root `package.json` stays `"type": "commonjs"` with `"type": "module"` per scoped workspace package (`@jpolvora-echosystem/*`); build uses `tsc -b` project references emitting `dist/` + `.d.ts`; `EventBus.publish()` is async via `Promise.allSettled`; root `devDependencies` includes `typescript`, `@types/node`, and `@opencode/cli`. `PROJECT.PRD.md` locks zero custom coding agent and adapter-only delegation.

**PRD traceability (`PROJECT.PRD.md`):**
- `## Goal` — modular monorepo, adapter-only philosophy, no custom coding agent runtime.
- `## Primary users` — solo/small-team AI-assisted developers and their AI coding agents.
- `## Scope in/out` — In scope (v1): `npm workspaces` skeleton + `packages/core` contracts.
- `## Candidate capability areas` — `core-contracts`.
- `## Stack` — Binding contracts: `npm workspaces`, TypeScript (ESM), Node.js `>=22.20` LTS, native `node:test`.
- `## Constraints` — harness/agent agnosticism, no custom agent, integration boundary between modules.
- `## Success criteria` — monorepo builds cleanly, `packages/core` verified by unit and stub-adapter contract tests.

## Description

This slice turns the repository root into an `npm workspaces` monorepo configured for TypeScript (ESM) on Node.js `>=22.20` and native `node:test`, and introduces `packages/core` with three small contracts: a module manifest and in-memory registry, a typed in-process event bus, and transport-agnostic adapter/service interfaces so future Phase 2 modules (`spec-memo` memory adapter and `orchestrator` distributed runner with hybrid REST/WS + ACP delegation) can plug in without modifying `packages/board`.

### Design Intent

- Keep `packages/core` zero-runtime-dependency (standard library TypeScript compiled to ESM) so every package stays lightweight.
- Never embed a coding agent runtime or bind contracts to a specific harness (`opencode`, `cursor`, `agy`, `grok`, `dsh`, etc.).
- Validate adapter boundaries in v1 with small in-memory stub adapters inside tests rather than speculative Phase 2 implementations.

## Implementation Plan

### Steps

1. Configure root `package.json` (`workspaces: ["packages/*"]`, keep `"type": "commonjs"`, `engines.node >=22.20.0`, `devDependencies` with `typescript`, `@types/node`, and `@opencode/cli`, `build`/`test` scripts), `tsconfig.base.json` (project references), and root `.gitignore` entries for `dist/`, `node_modules/`, and local DB artifacts.
   Done when: `npm run build` (`tsc -b`) and `npm test` execute cleanly across workspaces on Node.js `>=22.20`.
2. Create `packages/core/package.json` (`name: "@jpolvora-echosystem/core"`, `"type": "module"`, zero runtime dependencies), `packages/core/tsconfig.json`, and `packages/core/src/index.ts` exporting the public API.
   Done when: `packages/core` compiles to ESM under `dist/` with `.d.ts` declarations and zero runtime dependencies.
3. Implement `packages/core/src/manifest.ts` defining `ModuleManifest`, `ModuleLifecycle`, and `ModuleRegistry` (register, duplicate check, dependency validation, lookup, ordered start/stop).
   Done when: duplicate IDs, missing dependencies, and dependency cycles fail deterministically with descriptive errors.
4. Implement `packages/core/src/events.ts` defining `DomainEvent`, `EventEnvelope`, and `EventBus` (typed async `publish` returning `Promise<PromiseSettledResult<void>[]>`, `subscribe`, unsubscribe, deterministic subscription-order invocation, `structuredClone` payload isolation per subscriber).
   Done when: unit tests verify ordered delivery, async subscriber support, error isolation via `Promise.allSettled`, unsubscribe, payload isolation, and envelope metadata (`id`, `type`, `source`, `timestamp`, `payload`).
5. Implement `packages/core/src/adapters.ts` defining minimal transport-agnostic interfaces: `AdapterDescriptor`, `MemoryAdapter` (query/record hints stub boundary), and `RunnerAdapter` (dispatch/status/cancel stub boundary).
   Done when: stub-adapter contract tests satisfy both interfaces without coupling to any concrete agent, CLI, or transport.
6. Add `packages/core/test/*.test.ts` compiled to `dist/test/*.test.js` and executed by `node --test dist/test/*.test.js` covering manifest registry, event bus, and stub adapter contracts.
   Done when: `npm test` exits `0` with all `packages/core` tests passing.

Exact files and symbols:
- `package.json` (root `workspaces`, `engines.node`, `scripts.build`, `scripts.test`)
- `tsconfig.base.json`
- `.gitignore`
- `packages/core/package.json`
- `packages/core/tsconfig.json`
- `packages/core/src/manifest.ts` (`ModuleManifest`, `ModuleRegistry`, `registerModule`, `resolveStartOrder`)
- `packages/core/src/events.ts` (`EventEnvelope`, `EventBus`, `createEventBus`)
- `packages/core/src/adapters.ts` (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`)
- `packages/core/src/index.ts` (re-exports)
- `packages/core/test/manifest.test.ts`
- `packages/core/test/events.test.ts`
- `packages/core/test/adapters.test.ts`

## Acceptance Criteria

- AC1: The monorepo root shall declare `npm workspaces` including `packages/*`, require Node.js `>=22.20.0` in `engines`, and build all workspace packages as TypeScript ESM modules.
- AC2: The `packages/core` package shall have zero runtime npm dependencies and export its public types and factories from `packages/core/src/index.ts`.
- AC3: When a valid `ModuleManifest` is registered in `ModuleRegistry`, the registry shall store it, preserve its declared dependencies, and resolve deterministic topological start and reverse stop orders.
- AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
- AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.
- AC7: The `packages/core` adapter interfaces (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`) shall define transport- and agent-agnostic contracts verified by in-memory stub-adapter tests without referencing any concrete LLM vendor, CLI binary, or coding agent runtime.
- AC8: When `npm run build && npm test` is executed from the repository root, the build and native `node:test` suites for `packages/core` shall pass with exit code `0`.

## Invariants & Edge Cases

- **Producers:** `packages/core` event publishers produce immutable `EventEnvelope` records with unique `id` and ISO-8601 UTC `timestamp`.
- **Consumers:** Subscribers receive envelopes in registration order with `structuredClone`-isolated payloads; mutating a payload object inside one subscriber does not affect subsequent subscribers. Async and throwing subscribers are isolated by `Promise.allSettled`.
- **Ordering keys:** Module start order is deterministic topological order with lexicographical tie-breaking on `manifest.id`; stop order is the exact reverse.
- **Legacy data:** `n/a because` this is the initial greenfield monorepo foundation with no persisted legacy state.
- **Multi-attempt sequences:** Calling `register()` twice with the same `id` always throws without overwriting the existing entry; calling `unsubscribe()` multiple times is an idempotent no-op.
- **Root `package.json` compatibility:** Keep repository metadata (`name: "jpolvora-echosystem"`, `license: "ISC"`) intact when adding `workspaces` and TypeScript scripts; coordinate with root `type` so any CommonJS `.cjs` SDW scripts continue to run unchanged.

## Notes

- Area: core-contracts
- Traces to `PROJECT.PRD.md`: `## Goal`, `## Scope in/out` (In scope v1), `## Candidate capability areas` (`core-contracts`), `## Stack`, `## Constraints`, `## Success criteria`.
- Sibling specifications: `00002-packages-board-sqlite-store-api-and-sdw-` (depends on `packages/core`), `00003-packages-board-cli-minimal-rest-api-and-` (depends on `00002`).
- Existing `.agents/skills/` scripts are `.cjs` and remain unaffected by TypeScript ESM workspaces.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Phase 2 `spec-memo` vendoring or concrete `MemoryAdapter` implementation | Deferred to Phase 2 in `PROJECT.PRD.md` (`## Scope in/out`) |
| Phase 2 `orchestrator` server/worker or ACP/`RunnerAdapter` implementation | Deferred to Phase 2 in `PROJECT.PRD.md` (`## Scope in/out`) |
| Custom coding agent or LLM runtime | Explicitly prohibited in `PROJECT.PRD.md` (`## Scope in/out`, `## Constraints`) |
| Distributed network transport (REST/WS/MCP) for the event bus | Deferred until Phase 2 modules require remote delivery |

## Assumptions & Open Questions
| state_persistence | Persist to .sdw/state/{runId}.state.json | Grilling decision confirmed | y |


| Assumption | Chosen default | Rationale | Confirmed |
|------------|----------------|-----------|-----------|
| Root `package.json` module type & package scope | Keep root `"type": "commonjs"`, set `"type": "module"` per workspace package, scope as `@jpolvora-echosystem/*` | Avoids breaking root `.cjs`/`.js` tooling while every workspace package uses ESM with collision-safe scoped names | Yes |
| TypeScript compilation output | `tsc -b` with `tsconfig.base.json` project references emitting `dist/` + `.d.ts` (including compiled `dist/test/*.test.js`) | Zero extra bundler dependency; works directly with `node --test` and matches sibling repos | Yes |
| `EventBus` delivery & error policy | Async `publish()` via `Promise.allSettled` with `structuredClone` payload per subscriber | Supports async listeners natively and isolates failing or mutating subscribers | Yes |
| Root `devDependencies` | Include `typescript`, `@types/node`, and `@opencode/cli` in `00001` | Keeps `npm run review:dry` working out of the box after `npm install` | Yes |
| Zero runtime dependencies in `packages/core` | Standard library and TypeScript devDependency only | Matches simplicity and harness-agnostic guarantees | Yes |

## Definition of Ready (DoR)

| Readiness Item | Requirement | Verification Method |
|----------------|-------------|---------------------|
| Specification schema | YAML frontmatter, canonical sections, and EARS acceptance criteria valid | Run `validate_spec.cjs --mode=authoring` |
| PRD traceability | Every requirement traces to approved `PROJECT.PRD.md` | Cross-check `## Notes` and PRD traceability paragraph |
| Node runtime available | Node.js `>=22.20.0` installed on host | Run `node -v` |
| Focus check | Single area (`core-contracts`), 8 ACs (<= 15) | Inspect `## Acceptance Criteria` count |

## Validation & Observation Notes

### Telemetry & Observable Signals

- `npm run build` outputs workspace build completion with exit code `0`.
- `npm test` outputs native `node:test` TAP/spec summary with zero failures and exit code `0`.
- `ModuleRegistry` and `EventBus` validation errors include the offending module id or event type.

### Negative & Failing Test Scenarios

- Registering two modules with identical `id` throws a duplicate-module error.
- Resolving start order when module A depends on unregistered module B throws a missing-dependency error naming `B`.
- Resolving start order when module A depends on B and B depends on A throws a cycle-detected error naming the cycle members.
- Calling `unsubscribe()` twice does not throw and does not drop unrelated subscribers.
- Publishing an event with no subscribers completes cleanly without throwing.

### Validation commands

- `node .agents/skills/sdw-spec/scripts/validate_spec.cjs --mode=authoring .sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md`
- `npm run build && npm test` (after implementation)

## Memory Reconciliation

- Consulted: `n/a because` `sdw-memory query` returned 0 hints (new empty repository; no traps, constitution entries, or history exist yet).
- Fixed by this spec: `n/a because` no prior memory traps exist to fix.
- Not fixed: `n/a because` no prior memory traps exist.
```
