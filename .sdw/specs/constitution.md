# Product Constitution — jpolvora-echosystem
<!-- sdw-constitution:managed -->
- Updated: 2026-12-25 · Specs folded: 2 · Areas: 2

## Project summary

The product is currently delivered by 2 implemented specification(s) across 2 area(s): core-contracts, project-board.

## Project architecture

- Binding contracts: npm workspaces monorepo; per-package ESM (`"type": "module"`) with root `"type": "commonjs"`; public API via `packages/core/src/index.ts`; `ModuleManifest`/`ModuleRegistry` lifecycle contracts; `DomainEvent`/`EventEnvelope`/`EventBus` async event contract; `AdapterDescriptor`/`MemoryAdapter`/`RunnerAdapter` transport-agnostic adapter boundaries.
- Current replaceable stack: Node.js >=22.20 LTS standard library, TypeScript 5 with `tsc -b` project references emitting `dist/` + `.d.ts`, native `node:test`; no runtime npm dependencies in `packages/core`.
- No custom coding agent runtime and no vendor/harness-specific coupling; external agents/CLIs integrate only through adapters.

## Areas

### core-contracts

<!-- sdw-constitution:agent-state area:core-contracts -->
<!-- synthesized-through: 1 -->
## Current state
`jpolvora-echosystem` is an npm-workspaces TypeScript ESM monorepo on Node.js >=22.20.0. `@jpolvora-echosystem/core` is a zero-runtime-dependency package providing `ModuleRegistry`, an in-process async `EventBus`, and transport-agnostic adapter contracts (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`). No application modules (board, memory, orchestrator) are implemented yet.

## Requirements
- Root workspaces include `packages/*`; root stays CommonJS while workspace packages are ESM.
- Build uses `tsc -b` project references emitting `dist/` and `.d.ts`; tests use native `node:test`.
- `packages/core` has zero runtime npm dependencies and exports its public API from `src/index.ts`.
- Modules register manifests with dependencies; the registry rejects duplicate IDs, missing dependencies, and cycles with errors naming the offending IDs.
- `EventBus.publish()` is async, returns `Promise.allSettled` outcomes, invokes subscribers in subscription order with `structuredClone` payload isolation, and supports idempotent unsubscribe.

## Acceptance criteria
- AC1: workspaces, engines, TypeScript ESM build.
- AC2: zero runtime dependencies and public exports.
- AC3-AC4: deterministic topological start order and exact reverse stop order; duplicate/missing/cycle errors.
- AC5-AC6: envelope metadata, ordered isolated delivery, failure isolation, unsubscribe.
- AC7: adapter contracts are transport- and agent-agnostic and verified with in-memory stubs.
- AC8: `npm run build && npm test` exits 0.

## Architecture & stack
- Binding contracts: npm workspaces monorepo; per-package ESM (`"type": "module"`) with root `"type": "commonjs"`; public API via `packages/core/src/index.ts`; `ModuleManifest`/`ModuleRegistry` lifecycle contracts; `DomainEvent`/`EventEnvelope`/`EventBus` async event contract; `AdapterDescriptor`/`MemoryAdapter`/`RunnerAdapter` transport-agnostic adapter boundaries.
- Current replaceable stack: Node.js >=22.20 LTS standard library, TypeScript 5 with `tsc -b` project references emitting `dist/` + `.d.ts`, native `node:test`; no runtime npm dependencies in `packages/core`.
- No custom coding agent runtime and no vendor/harness-specific coupling; external agents/CLIs integrate only through adapters.

## Business rules
- Modules must be registered under unique IDs and may depend on other registered modules.
- Start order is deterministic topological order with lexicographical tie-breaking on module ID; stop order is the exact reverse.
- Every published event carries a unique id, type, source, ISO-8601 UTC timestamp, and isolated payload.
- A failing subscriber must not abort delivery to other subscribers.

## Features / behavior
- `ModuleRegistry` stores copied manifests, resolves start/stop order, and validates dependencies and cycles.
- `EventBus` supports `subscribe`/`on`, async `publish` with `Promise.allSettled` outcomes, unsubscribe, and per-subscriber `structuredClone` isolation.
- Adapter contracts define memory query/record and runner dispatch/status/cancel boundaries with in-memory test stubs.

## Data & state
- Registry and event bus state is in-memory only; no persisted legacy data in v1.
- Manifests are copied on register/lookup so caller mutations cannot alter stored dependencies.
- Event envelopes are immutable per-delivery records; payloads are cloned per subscriber.

## Interfaces
- `ModuleRegistry`: `register`/`registerModule`, `get`/`lookup`/`getModule`, `list`, `resolveStartOrder`/`getStartOrder`/`startOrder`, `resolveStopOrder`/`getStopOrder`/`stopOrder`; `ModuleManifest` with `id`, `dependencies`.
- `EventBus` + `createEventBus`: `subscribe`, `on`, `publish(event)` returning `Promise<PromiseSettledResult<void>[]>`.
- `AdapterDescriptor` (`id`, `kind`), `MemoryAdapter` (`descriptor`, `record`, `query`), `RunnerAdapter` (`descriptor`, `dispatch`, `status`, `cancel`).

## Configuration
- Root package manifest: workspaces packages/*, Node engine requirement at least 22.20.0, root type commonjs, build and test scripts plus review and review:dry, devDependencies typescript, @types/node, and @opencode/cli.
- Shared tsconfig.base.json: ES2022/NodeNext module settings with declaration and composite enabled; packages/core/tsconfig.json extends it with outDir set to dist and rootDir set to the package directory.
- Root ignore rules exclude node_modules/, dist/, and local SQLite/DB artifacts.

## Constraints
- `packages/core` keeps zero runtime npm dependencies.
- Never embed a coding agent runtime or bind contracts to a specific harness/vendor/CLI.
- Spec files under `.sdw/specs/` are canonical and immutable from product code; phase 2 modules stay out of v1.

## Vocabulary
- Module: a composable unit described by a `ModuleManifest` and registered in `ModuleRegistry`.
- Envelope: the immutable `EventEnvelope` record delivered to event subscribers.
- Adapter: a transport- and agent-agnostic contract boundary (`MemoryAdapter`, `RunnerAdapter`).
- Harness-agnostic: independent of any specific AI agent, LLM vendor, or CLI.

## Target files
- `package.json`
- `tsconfig.base.json`
- `.gitignore`
- `packages/core/package.json`
- `packages/core/tsconfig.json`
- `packages/core/src/index.ts`
- `packages/core/src/manifest.ts`
- `packages/core/src/events.ts`
- `packages/core/src/adapters.ts`
- `packages/core/test/manifest.test.ts`
- `packages/core/test/events.test.ts`
- `packages/core/test/adapters.test.ts`
<!-- /sdw-constitution:agent-state -->


### project-board

<!-- sdw-constitution:agent-state area:project-board -->
<!-- /sdw-constitution:agent-state -->


## Implemented specs

| Order | Prefix | Slug | Title | Area |
|---|---|---|---|---|
| 1 | 00001 | 00001-monorepo-skeleton-and-packages-core-modu | Monorepo skeleton and packages/core module, event, and adapter contracts | core-contracts |
| 2 | 00002 | 00002-packages-board-sqlite-store-api-and-sdw- | packages/board SQLite store, API, and .sdw/specs bidirectional linking | project-board |
<!-- /sdw-constitution:managed -->
