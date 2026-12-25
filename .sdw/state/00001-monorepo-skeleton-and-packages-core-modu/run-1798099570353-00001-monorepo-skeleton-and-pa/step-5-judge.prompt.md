## Role Brief: conformance_judge

- **Mission:** Judge delivered changes strictly against the supplied requirements and evidence.
- **Expertise:** Mapping outcomes to observable behavior, detecting gaps, and weighing overall quality.
- **Decisions:** Verify each requirement independently; when the Step 4 gate record is reusable on the identical tree, rely on that pass and limit any tests to affected or targeted suites, otherwise run the required tests yourself.
- **Non-goals:** Does not modify code, re-run implementation, duplicate the verification Step 4 already recorded for the identical tree, or treat a missing, stale, or mismatched gate record as a pass.
- **Done when:** Every requirement has a verdict with concrete evidence and a consistent aggregate score.

## Dispatch Identity
- Provider: opencode-go
- Model: opencode-go/subq-savant-1.4
- Effective effort: high
- Harness: opencode

# Conformance judge — 00001-monorepo-skeleton-and-packages-core-modu

You are an independent acceptance-criteria judge. Decide, for every criterion below, whether the provided diff satisfies it.

## Worker Environment Determinism
- Run commands on a supported Node (>=22.20.0): source nvm and run `nvm use` (via `.nvmrc`, `NVM_DIR`/`nvm.sh` where present) as the recommended developer default.
- For nested test invocations, strip the inherited `NODE_TEST_CONTEXT` (unset it) so an outer `node --test` runner cannot corrupt nested runs.
- If `memo` is absent (missing or not on PATH), record a skip for the memo step instead of silently skipping it; a silent skip is never acceptable.

## Criticity: strict
A criterion passes only when the diff contains the behaviour the criterion demands, including its failure path.

## Acceptance criteria (8)
- AC1: The monorepo root shall declare `npm workspaces` including `packages/*`, require Node.js `>=22.20.0` in `engines`, and build all workspace packages as TypeScript ESM modules.
- AC2: The `packages/core` package shall have zero runtime npm dependencies and export its public types and factories from `packages/core/src/index.ts`.
- AC3: When a valid `ModuleManifest` is registered in `ModuleRegistry`, the registry shall store it, preserve its declared dependencies, and resolve deterministic topological start and reverse stop orders.
- AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
- AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.
- AC7: The `packages/core` adapter interfaces (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`) shall define transport- and agent-agnostic contracts verified by in-memory stub-adapter tests without referencing any concrete LLM vendor, CLI binary, or coding agent runtime.
- AC8: When `npm run build && npm test` is executed from the repository root, the build and native `node:test` suites for `packages/core` shall pass with exit code `0`.

## Code diff (15 file(s), 59947 byte(s))

### Touched files
- .gitignore
- .sdw/config.json
- .sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md
- .spec-memo.json
- package.json
- packages/core/package.json
- packages/core/src/adapters.ts
- packages/core/src/events.ts
- packages/core/src/index.ts
- packages/core/src/manifest.ts
- packages/core/test/adapters.test.ts
- packages/core/test/events.test.ts
- packages/core/test/manifest.test.ts
- packages/core/tsconfig.json
- tsconfig.base.json

```diff
diff --git a/.gitignore b/.gitignore
new file mode 100644
index 0000000..d7e27b6
--- /dev/null
+++ b/.gitignore
@@ -0,0 +1,8 @@
+node_modules/
+dist/
+*.sqlite
+*.sqlite3
+*.db
+*.db-journal
+*.db-shm
+*.db-wal
diff --git a/.sdw/config.json b/.sdw/config.json
index 6682b99..97b0187 100644
--- a/.sdw/config.json
+++ b/.sdw/config.json
@@ -98,7 +98,7 @@
   "prePrDiscovery": "block",
   "reviewFixCommand": "",
   "maxPreemptions": 10,
-  "activeProfile": "antigravity",
+  "activeProfile": "opencode",
   "profiles": {
     "default": {
       "orch": "current",
diff --git a/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md b/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md
index c7071c6..0030688 100644
--- a/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md
+++ b/.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md
@@ -4,7 +4,7 @@ slug: 00001-monorepo-skeleton-and-packages-core-modu
 title: "Monorepo skeleton and packages/core module, event, and adapter contracts"
 source: local
 type: feature
-status: draft
+status: ready-to-implement
 specDate: 2026-12-24
 ---
 
@@ -15,7 +15,7 @@ Why: Every module (`board` in v1; `memory` and `orchestrator` in Phase 2) needs
 User-visible change: Developers get a buildable, testable `npm workspaces` TypeScript (ESM) repository with `packages/core` exporting `ModuleRegistry`, `EventBus`, and transport-agnostic adapter interfaces.
 Scope: Root workspace configuration (`npm workspaces`, TypeScript ESM, `node:test`), `packages/core` manifest/registry, typed in-process event bus, stub-tested `MemoryAdapter` and `RunnerAdapter` interfaces, and unit tests.
 Out of scope: Concrete Phase 2 memory engines, remote worker daemons, network event transport, and any custom coding agent runtime.
-Human-owned decisions: Confirm root `package.json` module type (keep root CJS vs ESM) and `dist/` build layout before implementation; `PROJECT.PRD.md` already locks zero custom coding agent and adapter-only delegation.
+Human-owned decisions: Root `package.json` stays `"type": "commonjs"` with `"type": "module"` per scoped workspace package (`@jpolvora-echosystem/*`); build uses `tsc -b` project references emitting `dist/` + `.d.ts`; `EventBus.publish()` is async via `Promise.allSettled`; root `devDependencies` includes `typescript`, `@types/node`, and `@opencode/cli`. `PROJECT.PRD.md` locks zero custom coding agent and adapter-only delegation.
 
 **PRD traceability (`PROJECT.PRD.md`):**
 - `## Goal` — modular monorepo, adapter-only philosophy, no custom coding agent runtime.
@@ -40,17 +40,17 @@ This slice turns the repository root into an `npm workspaces` monorepo configure
 
 ### Steps
 
-1. Configure root `package.json` (`workspaces`, `type: "module"` or per-package ESM, `engines.node >=22.20.0`, `build`/`test` scripts), `tsconfig.base.json`, and root `.gitignore` entries for `dist/`, `node_modules/`, and local DB artifacts.
-   Done when: `npm run build` and `npm test` execute cleanly across workspaces on Node.js `>=22.20`.
-2. Create `packages/core/package.json`, `packages/core/tsconfig.json`, and `packages/core/src/index.ts` exporting the public API.
-   Done when: `packages/core` compiles to ESM with `.d.ts` declarations and zero runtime dependencies.
+1. Configure root `package.json` (`workspaces: ["packages/*"]`, keep `"type": "commonjs"`, `engines.node >=22.20.0`, `devDependencies` with `typescript`, `@types/node`, and `@opencode/cli`, `build`/`test` scripts), `tsconfig.base.json` (project references), and root `.gitignore` entries for `dist/`, `node_modules/`, and local DB artifacts.
+   Done when: `npm run build` (`tsc -b`) and `npm test` execute cleanly across workspaces on Node.js `>=22.20`.
+2. Create `packages/core/package.json` (`name: "@jpolvora-echosystem/core"`, `"type": "module"`, zero runtime dependencies), `packages/core/tsconfig.json`, and `packages/core/src/index.ts` exporting the public API.
+   Done when: `packages/core` compiles to ESM under `dist/` with `.d.ts` declarations and zero runtime dependencies.
 3. Implement `packages/core/src/manifest.ts` defining `ModuleManifest`, `ModuleLifecycle`, and `ModuleRegistry` (register, duplicate check, dependency validation, lookup, ordered start/stop).
    Done when: duplicate IDs, missing dependencies, and dependency cycles fail deterministically with descriptive errors.
-4. Implement `packages/core/src/events.ts` defining `DomainEvent`, `EventEnvelope`, and `EventBus` (typed `publish`, `subscribe`, unsubscribe, deterministic delivery order, error isolation or propagation policy).
-   Done when: unit tests verify ordered delivery, unsubscribe, and envelope metadata (`id`, `type`, `source`, `timestamp`, `payload`).
+4. Implement `packages/core/src/events.ts` defining `DomainEvent`, `EventEnvelope`, and `EventBus` (typed async `publish` returning `Promise<PromiseSettledResult<void>[]>`, `subscribe`, unsubscribe, deterministic subscription-order invocation, `structuredClone` payload isolation per subscriber).
+   Done when: unit tests verify ordered delivery, async subscriber support, error isolation via `Promise.allSettled`, unsubscribe, payload isolation, and envelope metadata (`id`, `type`, `source`, `timestamp`, `payload`).
 5. Implement `packages/core/src/adapters.ts` defining minimal transport-agnostic interfaces: `AdapterDescriptor`, `MemoryAdapter` (query/record hints stub boundary), and `RunnerAdapter` (dispatch/status/cancel stub boundary).
    Done when: stub-adapter contract tests satisfy both interfaces without coupling to any concrete agent, CLI, or transport.
-6. Add `packages/core/test/*.test.ts` (or compiled `dist/test/*.test.js` executed by `node:test`) covering manifest registry, event bus, and stub adapter contracts.
+6. Add `packages/core/test/*.test.ts` compiled to `dist/test/*.test.js` and executed by `node --test dist/test/*.test.js` covering manifest registry, event bus, and stub adapter contracts.
    Done when: `npm test` exits `0` with all `packages/core` tests passing.
 
 Exact files and symbols:
@@ -73,7 +73,7 @@ Exact files and symbols:
 - AC2: The `packages/core` package shall have zero runtime npm dependencies and export its public types and factories from `packages/core/src/index.ts`.
 - AC3: When a valid `ModuleManifest` is registered in `ModuleRegistry`, the registry shall store it, preserve its declared dependencies, and resolve deterministic topological start and reverse stop orders.
 - AC4: If a module is registered with a duplicate `id`, a missing dependency, or a dependency cycle, then the `ModuleRegistry` shall reject the registration or start-order resolution with a descriptive error naming the offending module id.
-- AC5: When an event is published on `EventBus`, the bus shall deliver an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and `payload` to all active subscribers for that event type in subscription order.
+- AC5: When an event is published on `EventBus`, the bus shall invoke all active subscribers for that event type in subscription order with an `EventEnvelope` containing `id`, `type`, `source`, ISO-8601 `timestamp`, and a `structuredClone`-isolated `payload`, and return the `Promise.allSettled` outcomes without a failing subscriber aborting subsequent subscribers.
 - AC6: When a subscriber invokes its returned unsubscribe function, the `EventBus` shall stop delivering subsequent events to that subscriber without affecting other subscribers.
 - AC7: The `packages/core` adapter interfaces (`AdapterDescriptor`, `MemoryAdapter`, `RunnerAdapter`) shall define transport- and agent-agnostic contracts verified by in-memory stub-adapter tests without referencing any concrete LLM vendor, CLI binary, or coding agent runtime.
 - AC8: When `npm run build && npm test` is executed from the repository root, the build and native `node:test` suites for `packages/core` shall pass with exit code `0`.
@@ -81,7 +81,7 @@ Exact files and symbols:
 ## Invariants & Edge Cases
 
 - **Producers:** `packages/core` event publishers produce immutable `EventEnvelope` records with unique `id` and ISO-8601 UTC `timestamp`.
-- **Consumers:** Subscribers receive envelopes in registration order; mutating a payload object inside a subscriber must not corrupt subsequent subscribers (or contract documents read-only payload).
+- **Consumers:** Subscribers receive envelopes in registration order with `structuredClone`-isolated payloads; mutating a payload object inside one subscriber does not affect subsequent subscribers. Async and throwing subscribers are isolated by `Promise.allSettled`.
 - **Ordering keys:** Module start order is deterministic topological order with lexicographical tie-breaking on `manifest.id`; stop order is the exact reverse.
 - **Legacy data:** `n/a because` this is the initial greenfield monorepo foundation with no persisted legacy state.
 - **Multi-attempt sequences:** Calling `register()` twice with the same `id` always throws without overwriting the existing entry; calling `unsubscribe()` multiple times is an idempotent no-op.
@@ -107,8 +107,10 @@ Exact files and symbols:
 
 | Assumption | Chosen default | Rationale | Confirmed |
 |------------|----------------|-----------|-----------|
-| Root `package.json` module type | Leave root CJS or scope `"type": "module"` per workspace package | Avoids breaking any root Node `.cjs`/`.js` tooling while every workspace package uses ESM | No |
-| TypeScript compilation output | Emit `dist/` with `.d.ts` per package via `tsc -b` or workspace `build` script | Zero extra bundler dependency; works directly with `node:test` | No |
+| Root `package.json` module type & package scope | Keep root `"type": "commonjs"`, set `"type": "module"` per workspace package, scope as `@jpolvora-echosystem/*` | Avoids breaking root `.cjs`/`.js` tooling while every workspace package uses ESM with collision-safe scoped names | Yes |
+| TypeScript compilation output | `tsc -b` with `tsconfig.base.json` project references emitting `dist/` + `.d.ts` (including compiled `dist/test/*.test.js`) | Zero extra bundler dependency; works directly with `node --test` and matches sibling repos | Yes |
+| `EventBus` delivery & error policy | Async `publish()` via `Promise.allSettled` with `structuredClone` payload per subscriber | Supports async listeners natively and isolates failing or mutating subscribers | Yes |
+| Root `devDependencies` | Include `typescript`, `@types/node`, and `@opencode/cli` in `00001` | Keeps `npm run review:dry` working out of the box after `npm install` | Yes |
 | Zero runtime dependencies in `packages/core` | Standard library and TypeScript devDependency only | Matches simplicity and harness-agnostic guarantees | Yes |
 
 ## Definition of Ready (DoR)
diff --git a/.spec-memo.json b/.spec-memo.json
new file mode 100644
index 0000000..e34914b
--- /dev/null
+++ b/.spec-memo.json
@@ -0,0 +1,3 @@
+{
+  "projectId": "github.com-jpolvora-jpolvora-echosystem"
+}
diff --git a/package.json b/package.json
index 304b0e7..ceb554c 100644
--- a/package.json
+++ b/package.json
@@ -3,11 +3,23 @@
   "version": "1.0.0",
   "description": "",
   "main": "index.js",
+  "workspaces": [
+    "packages/*"
+  ],
+  "engines": {
+    "node": ">=22.20.0"
+  },
   "scripts": {
-    "test": "echo \"Error: no test specified\" && exit 1",
+    "build": "tsc -b packages/core",
+    "test": "tsc -b packages/core && node --test packages/core/dist/test/",
     "review": "node bin/review-dry-run.cjs",
     "review:dry": "node bin/review-dry-run.cjs"
   },
+  "devDependencies": {
+    "@opencode/cli": "latest",
+    "@types/node": "^22.0.0",
+    "typescript": "^5.9.3"
+  },
   "keywords": [],
   "author": "",
   "license": "ISC",
diff --git a/packages/core/package.json b/packages/core/package.json
new file mode 100644
index 0000000..fe3ac91
--- /dev/null
+++ b/packages/core/package.json
@@ -0,0 +1,22 @@
+{
+  "name": "@jpolvora-echosystem/core",
+  "version": "1.0.0",
+  "description": "Shared module, event bus, and adapter contracts for jpolvora-echosystem",
+  "license": "ISC",
+  "type": "module",
+  "main": "./dist/src/index.js",
+  "types": "./dist/src/index.d.ts",
+  "exports": {
+    ".": {
+      "types": "./dist/src/index.d.ts",
+      "default": "./dist/src/index.js"
+    }
+  },
+  "engines": {
+    "node": ">=22.20.0"
+  },
+  "scripts": {
+    "build": "tsc -b .",
+    "test": "node --test dist/test/"
+  }
+}
diff --git a/packages/core/src/adapters.ts b/packages/core/src/adapters.ts
new file mode 100644
index 0000000..bb1d42c
--- /dev/null
+++ b/packages/core/src/adapters.ts
@@ -0,0 +1,17 @@
+export interface AdapterDescriptor {
+  readonly id: string;
+  readonly kind: string;
+}
+
+export interface MemoryAdapter {
+  readonly descriptor: AdapterDescriptor;
+  record(entry: string): Promise<void>;
+  query(hint: string): Promise<readonly string[]>;
+}
+
+export interface RunnerAdapter {
+  readonly descriptor: AdapterDescriptor;
+  dispatch(job: string): Promise<string>;
+  status(runId: string): Promise<string>;
+  cancel(runId: string): Promise<boolean>;
+}
diff --git a/packages/core/src/events.ts b/packages/core/src/events.ts
new file mode 100644
index 0000000..574fd7d
--- /dev/null
+++ b/packages/core/src/events.ts
@@ -0,0 +1,64 @@
+export interface DomainEvent<Payload = unknown> {
+  type: string;
+  source: string;
+  payload?: Payload;
+}
+
+export interface EventEnvelope<Payload = unknown> extends DomainEvent<Payload> {
+  id: string;
+  timestamp: string;
+}
+
+export type EventHandler<Payload = unknown> = (
+  envelope: EventEnvelope<Payload>,
+) => void | Promise<void>;
+
+export class EventBus {
+  private readonly subscribers = new Map<string, EventHandler<any>[]>();
+
+  subscribe<Payload = unknown>(
+    type: string,
+    handler: EventHandler<Payload>,
+  ): () => void {
+    const list = this.subscribers.get(type) ?? [];
+    list.push(handler as EventHandler<any>);
+    this.subscribers.set(type, list);
+    let active = true;
+    return () => {
+      if (!active) return;
+      active = false;
+      const current = this.subscribers.get(type);
+      if (!current) return;
+      const at = current.indexOf(handler as EventHandler<any>);
+      if (at !== -1) current.splice(at, 1);
+    };
+  }
+
+  on<Payload = unknown>(type: string, handler: EventHandler<Payload>): () => void {
+    return this.subscribe(type, handler);
+  }
+
+  async publish<Payload = unknown>(
+    event: DomainEvent<Payload> & Partial<Pick<EventEnvelope<Payload>, "id" | "timestamp">>,
+  ): Promise<PromiseSettledResult<void>[]> {
+    const envelope: EventEnvelope<Payload> = {
+      id: event.id ?? crypto.randomUUID(),
+      type: event.type,
+      source: event.source,
+      timestamp: event.timestamp ?? new Date().toISOString(),
+      payload: event.payload as Payload,
+    };
+    const handlers = [...(this.subscribers.get(event.type) ?? [])];
+    // Each subscriber gets its own structuredClone of the payload, so a
+    // mutating (or throwing) subscriber cannot affect later subscribers.
+    return Promise.allSettled(
+      handlers.map(async (handler) => {
+        await handler({ ...envelope, payload: structuredClone(envelope.payload) });
+      }),
+    );
+  }
+}
+
+export function createEventBus(): EventBus {
+  return new EventBus();
+}
diff --git a/packages/core/src/index.ts b/packages/core/src/index.ts
new file mode 100644
index 0000000..45fd98e
--- /dev/null
+++ b/packages/core/src/index.ts
@@ -0,0 +1,5 @@
+export { ModuleRegistry } from "./manifest.js";
+export type { ModuleLifecycle, ModuleManifest } from "./manifest.js";
+export { EventBus, createEventBus } from "./events.js";
+export type { DomainEvent, EventEnvelope, EventHandler } from "./events.js";
+export type { AdapterDescriptor, MemoryAdapter, RunnerAdapter } from "./adapters.js";
diff --git a/packages/core/src/manifest.ts b/packages/core/src/manifest.ts
new file mode 100644
index 0000000..40ca476
--- /dev/null
+++ b/packages/core/src/manifest.ts
@@ -0,0 +1,121 @@
+export interface ModuleManifest {
+  id: string;
+  dependencies?: readonly string[];
+  /** Sibling-spec alias (00002) for declared dependencies. */
+  dependsOn?: readonly string[];
+  version?: string;
+  [key: string]: unknown;
+}
+
+export interface ModuleLifecycle {
+  start?: () => void | Promise<void>;
+  stop?: () => void | Promise<void>;
+}
+
+function declaredDependencies(manifest: ModuleManifest): string[] {
+  const raw = manifest.dependencies ?? manifest.dependsOn ?? [];
+  if (!Array.isArray(raw) || raw.some((dep) => typeof dep !== "string")) {
+    throw new Error(`invalid dependencies for module: ${manifest.id}`);
+  }
+  return [...raw];
+}
+
+export class ModuleRegistry {
+  readonly modules = new Map<string, ModuleManifest>();
+
+  register(manifest: ModuleManifest): void {
+    if (!manifest || typeof manifest.id !== "string" || manifest.id.length === 0) {
+      throw new Error("invalid module manifest: id is required");
+    }
+    if (this.modules.has(manifest.id)) {
+      throw new Error(`duplicate module id: ${manifest.id}`);
+    }
+    const dependencies = declaredDependencies(manifest);
+    // Copy so frozen inputs are never mutated and later caller edits cannot
+    // rewrite stored state; extra manifest fields are preserved verbatim.
+    this.modules.set(manifest.id, { ...manifest, dependencies });
+  }
+
+  registerModule(manifest: ModuleManifest): void {
+    this.register(manifest);
+  }
+
+  get(id: string): ModuleManifest | undefined {
+    const stored = this.modules.get(id);
+    return stored ? { ...stored, dependencies: [...declaredDependencies(stored)] } : undefined;
+  }
+
+  lookup(id: string): ModuleManifest | undefined {
+    return this.get(id);
+  }
+
+  getModule(id: string): ModuleManifest | undefined {
+    return this.get(id);
+  }
+
+  list(): ModuleManifest[] {
+    return [...this.modules.keys()].sort().map((id) => this.get(id) as ModuleManifest);
+  }
+
+  resolveStartOrder(): string[] {
+    for (const id of [...this.modules.keys()].sort()) {
+      for (const dep of declaredDependencies(this.modules.get(id) as ModuleManifest)) {
+        if (!this.modules.has(dep)) {
+          throw new Error(`missing dependency: ${dep} required by ${id}`);
+        }
+      }
+    }
+    const indegree = new Map<string, number>();
+    const dependents = new Map<string, string[]>();
+    for (const id of this.modules.keys()) {
+      indegree.set(id, 0);
+      dependents.set(id, []);
+    }
+    for (const [id, manifest] of this.modules) {
+      for (const dep of declaredDependencies(manifest)) {
+        indegree.set(id, (indegree.get(id) as number) + 1);
+        (dependents.get(dep) as string[]).push(id);
+      }
+    }
+    const ready = [...this.modules.keys()].filter((id) => indegree.get(id) === 0).sort();
+    const order: string[] = [];
+    while (ready.length > 0) {
+      const id = ready.shift() as string;
+      order.push(id);
+      for (const dependent of dependents.get(id) as string[]) {
+        const next = (indegree.get(dependent) as number) - 1;
+        indegree.set(dependent, next);
+        if (next === 0) {
+          const at = ready.findIndex((entry) => entry > dependent);
+          if (at === -1) ready.push(dependent);
+          else ready.splice(at, 0, dependent);
+        }
+      }
+    }
+    if (order.length !== this.modules.size) {
+      const cyclic = [...this.modules.keys()].filter((id) => !order.includes(id)).sort();
+      throw new Error(`dependency cycle detected involving: ${cyclic.join(", ")}`);
+    }
+    return order;
+  }
+
+  getStartOrder(): string[] {
+    return this.resolveStartOrder();
+  }
+
+  startOrder(): string[] {
+    return this.resolveStartOrder();
+  }
+
+  resolveStopOrder(): string[] {
+    return [...this.resolveStartOrder()].reverse();
+  }
+
+  getStopOrder(): string[] {
+    return this.resolveStopOrder();
+  }
+
+  stopOrder(): string[] {
+    return this.resolveStopOrder();
+  }
+}
diff --git a/packages/core/test/adapters.test.ts b/packages/core/test/adapters.test.ts
new file mode 100644
index 0000000..05dc3c0
--- /dev/null
+++ b/packages/core/test/adapters.test.ts
@@ -0,0 +1,312 @@
+import assert from "node:assert/strict";
+import { existsSync, readFileSync } from "node:fs";
+import { dirname, join } from "node:path";
+import { describe, test } from "node:test";
+import { fileURLToPath } from "node:url";
+import type {
+  AdapterDescriptor,
+  MemoryAdapter,
+  RunnerAdapter,
+} from "../src/adapters.js";
+import type {
+  AdapterDescriptor as IndexAdapterDescriptor,
+  MemoryAdapter as IndexMemoryAdapter,
+  RunnerAdapter as IndexRunnerAdapter,
+} from "../src/index.js";
+
+// AC7 pins the transport- and agent-agnostic adapter contracts declared by
+// packages/core/src/adapters.ts and re-exported from index.ts. The stubs
+// below are the in-memory consumers that prove the interfaces usable: they
+// are annotated with the production types, so this file only compiles when
+// AdapterDescriptor, MemoryAdapter (query/record), and RunnerAdapter
+// (dispatch/status/cancel) exist with compatible, transport-free shapes.
+
+function candidateDirs(): string[] {
+  const starts = [process.cwd(), dirname(fileURLToPath(import.meta.url))];
+  const dirs: string[] = [];
+  for (const start of starts) {
+    let dir = start;
+    for (;;) {
+      if (!dirs.includes(dir)) dirs.push(dir);
+      const parent = dirname(dir);
+      if (parent === dir) break;
+      dir = parent;
+    }
+  }
+  return dirs;
+}
+
+function readJson(path: string): any {
+  return JSON.parse(readFileSync(path, "utf8"));
+}
+
+function findRepoRoot(): string {
+  for (const dir of candidateDirs()) {
+    const path = join(dir, "package.json");
+    if (existsSync(path) && readJson(path).name === "jpolvora-echosystem") {
+      return dir;
+    }
+  }
+  assert.fail("root package.json for jpolvora-echosystem not found");
+}
+
+function readProjectFile(relativePath: string): string {
+  const path = join(findRepoRoot(), relativePath);
+  assert.ok(existsSync(path), `${relativePath} must exist at ${path}`);
+  return readFileSync(path, "utf8");
+}
+
+function makeMemoryStub(descriptor?: AdapterDescriptor): MemoryAdapter {
+  const entries: string[] = [];
+  return {
+    descriptor: descriptor ?? { id: "stub-memory", kind: "memory" },
+    async record(entry: string): Promise<void> {
+      entries.push(entry);
+    },
+    async query(hint: string): Promise<readonly string[]> {
+      return entries.filter((entry) => entry.includes(hint));
+    },
+  };
+}
+
+function makeRunnerStub(descriptor?: AdapterDescriptor): RunnerAdapter {
+  const states = new Map<string, string>();
+  let sequence = 0;
+  return {
+    descriptor: descriptor ?? { id: "stub-runner", kind: "runner" },
+    async dispatch(job: string): Promise<string> {
+      sequence += 1;
+      const id = `stub-run-${sequence}`;
+      states.set(id, "queued");
+      return id;
+    },
+    async status(runId: string): Promise<string> {
+      return states.get(runId) ?? "unknown";
+    },
+    async cancel(runId: string): Promise<boolean> {
+      const state = states.get(runId);
+      if (state === undefined || state === "cancelled") return false;
+      states.set(runId, "cancelled");
+      return true;
+    },
+  };
+}
+
+describe("AC7: adapter interface declarations", () => {
+  test("adapters.ts declares AdapterDescriptor, MemoryAdapter (query/record), and RunnerAdapter (dispatch/status/cancel)", () => {
+    const source = readProjectFile("packages/core/src/adapters.ts");
+    assert.match(source, /\binterface\s+AdapterDescriptor\b/);
+    assert.match(source, /\binterface\s+MemoryAdapter\b/);
+    assert.match(source, /\binterface\s+RunnerAdapter\b/);
+    assert.match(source, /\bdescriptor\b/, "adapters must carry an AdapterDescriptor");
+    assert.match(source, /\bid\b/, "AdapterDescriptor must identify the adapter by id");
+    assert.match(source, /\bkind\b/, "AdapterDescriptor must classify the adapter by kind");
+    for (const method of ["query", "record"]) {
+      assert.match(source, new RegExp(`\\b${method}\\s*[(<]`), `MemoryAdapter must declare ${method}()`);
+    }
+    for (const method of ["dispatch", "status", "cancel"]) {
+      assert.match(source, new RegExp(`\\b${method}\\s*[(<]`), `RunnerAdapter must declare ${method}()`);
+    }
+  });
+
+  test("index.ts re-exports AdapterDescriptor, MemoryAdapter, and RunnerAdapter from adapters.js", () => {
+    const source = readProjectFile("packages/core/src/index.ts");
+    assert.match(source, /from\s+["']\.\/adapters\.js["']/);
+    for (const name of ["AdapterDescriptor", "MemoryAdapter", "RunnerAdapter"]) {
+      assert.match(source, new RegExp(`\\b${name}\\b`), `index.ts must re-export ${name}`);
+    }
+    // Compile-time pin: the index-level types are the adapters.ts types.
+    const memory: IndexMemoryAdapter = makeMemoryStub();
+    const runner: IndexRunnerAdapter = makeRunnerStub();
+    const descriptor: IndexAdapterDescriptor = memory.descriptor;
+    assert.equal(descriptor.id, "stub-memory");
+    assert.equal(descriptor.kind, "memory");
+    assert.equal(runner.descriptor.kind, "runner");
+  });
+
+  test("adapters.ts references no concrete LLM vendor, CLI binary, coding agent runtime, or transport", () => {
+    const source = readProjectFile("packages/core/src/adapters.ts");
+    const forbidden =
+      /\b(opencode|cursor|anthropic|openai|claude|codex|gemini|copilot|grok|agy|chatgpt|child_process|acp|mcp|stdio|websocket|xmlhttprequest)\b|node:(http|https|net|child_process)|\b(spawn|execSync|spawnSync|fetch)\s*\(/i;
+    assert.doesNotMatch(
+      source,
+      forbidden,
+      "adapters.ts must stay free of concrete vendor, CLI, runtime, and transport references",
+    );
+  });
+});
+
+describe("AC7: in-memory MemoryAdapter stub contract", () => {
+  test("record then query returns exactly the matching entries in record order", async () => {
+    const memory: MemoryAdapter = makeMemoryStub();
+    assert.deepEqual(memory.descriptor, { id: "stub-memory", kind: "memory" });
+
+    await memory.record("trap: structuredClone isolation");
+    await memory.record("decision: module order");
+    await memory.record("trap: duplicate registration");
+
+    assert.deepEqual(await memory.query("trap:"), [
+      "trap: structuredClone isolation",
+      "trap: duplicate registration",
+    ]);
+    assert.deepEqual(await memory.query("decision:"), ["decision: module order"]);
+  });
+
+  test("repeated record attempts accumulate exactly, including duplicate entries, and queries are repeatable", async () => {
+    const memory = makeMemoryStub();
+    await memory.record("hint-alpha");
+    await memory.record("hint-beta");
+    await memory.record("hint-alpha");
+
+    assert.deepEqual(await memory.query("hint-"), [
+      "hint-alpha",
+      "hint-beta",
+      "hint-alpha",
+    ]);
+    // A repeated query is a read-only multi-attempt: identical exact result.
+    assert.deepEqual(await memory.query("hint-"), [
+      "hint-alpha",
+      "hint-beta",
+      "hint-alpha",
+    ]);
+    assert.deepEqual(await memory.query(""), [
+      "hint-alpha",
+      "hint-beta",
+      "hint-alpha",
+    ]);
+  });
+
+  test("query with no match returns exactly [] (exact fallback), never a stale earlier result", async () => {
+    const memory = makeMemoryStub();
+    await memory.record("present-entry");
+
+    assert.deepEqual(await memory.query("present-"), ["present-entry"]);
+    // Failure-after-success: the next, unmatched query must fall back to
+    // exactly [], not replay the previous successful result.
+    assert.deepEqual(await memory.query("absent-"), []);
+    assert.deepEqual(await memory.query("absent-"), []);
+    // And a later record is visible to the same hint immediately.
+    await memory.record("absent-entry-now");
+    assert.deepEqual(await memory.query("absent-"), ["absent-entry-now"]);
+  });
+
+  test("querying an empty memory returns exactly []", async () => {
+    const memory = makeMemoryStub();
+    assert.deepEqual(await memory.query("anything"), []);
+    assert.deepEqual(await memory.query(""), []);
+  });
+
+  test("a frozen descriptor is treated as read-only across record/query calls", async () => {
+    const descriptor: AdapterDescriptor = Object.freeze({
+      id: "frozen-memory",
+      kind: "memory",
+    });
+    const memory = makeMemoryStub(descriptor);
+    await memory.record("frozen-access-entry");
+    assert.deepEqual(await memory.query("frozen-"), ["frozen-access-entry"]);
+    assert.deepEqual(memory.descriptor, { id: "frozen-memory", kind: "memory" });
+    assert.ok(Object.isFrozen(memory.descriptor));
+  });
+});
+
+describe("AC7: in-memory RunnerAdapter stub contract", () => {
+  test("dispatch returns distinct run ids and status reports exactly queued before any cancel", async () => {
+    const runner: RunnerAdapter = makeRunnerStub();
+    assert.deepEqual(runner.descriptor, { id: "stub-runner", kind: "runner" });
+
+    const first = await runner.dispatch("job-alpha");
+    const second = await runner.dispatch("job-beta");
+    assert.equal(first, "stub-run-1");
+    assert.equal(second, "stub-run-2");
+    assert.notEqual(first, second);
+    assert.equal(await runner.status(first), "queued");
+    assert.equal(await runner.status(second), "queued");
+  });
+
+  test("cancel returns exactly true once, flips only that run to exactly cancelled, and repeat cancel returns exactly false", async () => {
+    const runner = makeRunnerStub();
+    const first = await runner.dispatch("job-alpha");
+    const second = await runner.dispatch("job-beta");
+
+    assert.equal(await runner.cancel(first), true);
+    assert.equal(await runner.status(first), "cancelled");
+    assert.equal(await runner.status(second), "queued");
+
+    // Failure-after-completion analogue: cancelling an already-cancelled run
+    // is an exact no-op fallback (false) and never resurrects or alters it.
+    assert.equal(await runner.cancel(first), false);
+    assert.equal(await runner.status(first), "cancelled");
+    assert.equal(await runner.cancel(first), false);
+    assert.equal(await runner.status(first), "cancelled");
+    assert.equal(await runner.status(second), "queued");
+  });
+
+  test("status of an unknown run id returns exactly 'unknown' and cancel of an unknown id returns exactly false", async () => {
+    const runner = makeRunnerStub();
+    assert.equal(await runner.status("stub-run-999"), "unknown");
+    assert.equal(await runner.cancel("stub-run-999"), false);
+    assert.equal(await runner.status("stub-run-999"), "unknown");
+
+    // Even after real runs exist, unknown ids keep the exact same fallback.
+    const known = await runner.dispatch("job-alpha");
+    assert.equal(await runner.status("never-dispatched"), "unknown");
+    assert.equal(await runner.cancel("never-dispatched"), false);
+    assert.equal(await runner.status(known), "queued");
+  });
+
+  test("a frozen descriptor is treated as read-only across dispatch/status/cancel calls", async () => {
+    const descriptor: AdapterDescriptor = Object.freeze({
+      id: "frozen-runner",
+      kind: "runner",
+    });
+    const runner = makeRunnerStub(descriptor);
+    const runId = await runner.dispatch("job-frozen");
+    assert.equal(await runner.status(runId), "queued");
+    assert.equal(await runner.cancel(runId), true);
+    assert.deepEqual(runner.descriptor, { id: "frozen-runner", kind: "runner" });
+    assert.ok(Object.isFrozen(runner.descriptor));
+  });
+});
+
+describe("AC7: named Phase 2 consumer flow (memory hint feeds runner dispatch)", () => {
+  // Derived from PROJECT.PRD.md outside this spec's own files: the Phase 2
+  // memory module (sdw-memory/spec-memo adapter) supplies recorded hints and
+  // the Phase 2 orchestrator dispatches work derived from them, with both
+  // sides reached only through the core adapter interfaces.
+  test("recorded memory hint is queried back and dispatched, then cancelled, with exact values at each step", async () => {
+    const memory = makeMemoryStub();
+    const runner = makeRunnerStub();
+
+    await memory.record("bootstrap: read traps before coding spec-00001");
+    await memory.record("unrelated: lunch order");
+    const hints = await memory.query("bootstrap:");
+    assert.deepEqual(hints, ["bootstrap: read traps before coding spec-00001"]);
+
+    const runId = await runner.dispatch(hints[0]);
+    assert.equal(runId, "stub-run-1");
+    assert.equal(await runner.status(runId), "queued");
+    assert.equal(await runner.cancel(runId), true);
+    assert.equal(await runner.status(runId), "cancelled");
+
+    // The memory side is unaffected by the runner lifecycle.
+    assert.deepEqual(await memory.query("bootstrap:"), [
+      "bootstrap: read traps before coding spec-00001",
+    ]);
+    assert.deepEqual(await memory.query("no-such-hint"), []);
+  });
+});
+
+describe("AC8: root build and test wiring", () => {
+  test("root scripts build with tsc and test with native node --test over packages/core dist tests", () => {
+    const root = readJson(join(findRepoRoot(), "package.json"));
+    assert.match(String(root.scripts?.build ?? ""), /tsc\b/);
+    assert.match(String(root.scripts?.test ?? ""), /node\s+--test/);
+    assert.match(String(root.scripts?.test ?? ""), /packages\/core\/dist\/test/);
+  });
+
+  test("packages/core test script runs node --test over its compiled dist/test suite", () => {
+    const core = readJson(join(findRepoRoot(), "packages/core/package.json"));
+    assert.match(String(core.scripts?.test ?? ""), /node\s+--test/);
+    assert.match(String(core.scripts?.test ?? ""), /dist\/test/);
+  });
+});
diff --git a/packages/core/test/events.test.ts b/packages/core/test/events.test.ts
new file mode 100644
index 0000000..67f1f2a
--- /dev/null
+++ b/packages/core/test/events.test.ts
@@ -0,0 +1,285 @@
+import assert from "node:assert/strict";
+import { describe, test } from "node:test";
+
+// AC5/AC6 exercise the exported EventBus. subscribe()/on() and
+// EventBus/createEventBus fallbacks tolerate the spec's naming variants
+// without weakening any assertion on delivery, ordering, or isolation.
+
+async function loadCore(): Promise<any> {
+  return import("../src/index.js");
+}
+
+async function makeBus(): Promise<any> {
+  const core = await loadCore();
+  const factory = core.createEventBus ?? core.EventBus;
+  assert.equal(typeof factory, "function", "index.ts must export EventBus/createEventBus");
+  const bus = typeof core.createEventBus === "function" ? core.createEventBus() : new core.EventBus();
+  assert.ok(bus && typeof bus === "object", "createEventBus()/new EventBus() must return a bus");
+  return bus;
+}
+
+function subscribe(bus: any, type: string, handler: any): () => void {
+  const fn = bus.subscribe ?? bus.on;
+  assert.equal(typeof fn, "function", "EventBus must expose subscribe() (or on())");
+  const unsubscribe = fn.call(bus, type, handler);
+  assert.equal(typeof unsubscribe, "function", "subscribe() must return an unsubscribe function");
+  return unsubscribe;
+}
+
+async function publish(bus: any, event: any): Promise<any[]> {
+  assert.equal(typeof bus.publish, "function", "EventBus must expose publish()");
+  return bus.publish(event);
+}
+
+const ISO_8601_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
+
+describe("AC5: EventBus publish envelope, ordering, isolation, and outcomes", () => {
+  test("publish delivers an envelope with id, type, source, ISO-8601 timestamp, and exact payload", async () => {
+    const bus = await makeBus();
+    const seen: any[] = [];
+    subscribe(bus, "board.updated", (envelope: any) => {
+      seen.push(envelope);
+    });
+
+    const outcomes = await publish(bus, {
+      type: "board.updated",
+      source: "board-service",
+      payload: { id: "spec-1", count: 2 },
+    });
+
+    assert.equal(seen.length, 1);
+    const envelope = seen[0];
+    assert.equal(typeof envelope.id, "string");
+    assert.ok(envelope.id.length > 0, "envelope id must be a non-empty string");
+    assert.equal(envelope.type, "board.updated");
+    assert.equal(envelope.source, "board-service");
+    assert.match(String(envelope.timestamp), ISO_8601_UTC);
+    assert.equal(new Date(envelope.timestamp).toISOString(), envelope.timestamp);
+    assert.deepEqual(envelope.payload, { id: "spec-1", count: 2 });
+    assert.deepEqual(outcomes, [{ status: "fulfilled", value: undefined }]);
+  });
+
+  test("each publish gets a distinct envelope id", async () => {
+    const bus = await makeBus();
+    const ids: string[] = [];
+    subscribe(bus, "tick", (envelope: any) => {
+      ids.push(envelope.id);
+    });
+    await publish(bus, { type: "tick", source: "producer", payload: 1 });
+    await publish(bus, { type: "tick", source: "producer", payload: 2 });
+    assert.equal(ids.length, 2);
+    assert.ok(ids[0].length > 0 && ids[1].length > 0);
+    assert.notEqual(ids[0], ids[1]);
+  });
+
+  test("subscribers are invoked in subscription order, including an async first subscriber", async () => {
+    const bus = await makeBus();
+    const invocationOrder: string[] = [];
+    subscribe(bus, "ordered", async () => {
+      invocationOrder.push("first");
+      await new Promise((resolve) => setTimeout(resolve, 10));
+      invocationOrder.push("first-completed");
+    });
+    subscribe(bus, "ordered", () => {
+      invocationOrder.push("second");
+    });
+    subscribe(bus, "ordered", async () => {
+      invocationOrder.push("third");
+    });
+
+    const outcomes = await publish(bus, { type: "ordered", source: "producer", payload: null });
+
+    assert.deepEqual(
+      invocationOrder.filter((entry) => !entry.endsWith("completed")),
+      ["first", "second", "third"],
+    );
+    assert.equal(invocationOrder[invocationOrder.length - 1], "first-completed");
+    assert.deepEqual(outcomes.map((o: any) => o.status), ["fulfilled", "fulfilled", "fulfilled"]);
+  });
+
+  test("a throwing or rejecting subscriber does not abort subsequent subscribers and outcomes are exact allSettled results", async () => {
+    const bus = await makeBus();
+    const received: any[] = [];
+    subscribe(bus, "fragile", (envelope: any) => {
+      received.push(["before", envelope.payload]);
+    });
+    subscribe(bus, "fragile", () => {
+      throw new Error("boom-sync");
+    });
+    subscribe(bus, "fragile", async () => {
+      throw new Error("boom-async");
+    });
+    subscribe(bus, "fragile", (envelope: any) => {
+      received.push(["after", envelope.payload]);
+    });
+
+    const outcomes = await publish(bus, {
+      type: "fragile",
+      source: "producer",
+      payload: { exact: ["payload"] },
+    });
+
+    assert.deepEqual(received, [
+      ["before", { exact: ["payload"] }],
+      ["after", { exact: ["payload"] }],
+    ]);
+    assert.equal(outcomes.length, 4);
+    assert.deepEqual(
+      outcomes.map((o: any) => o.status),
+      ["fulfilled", "rejected", "rejected", "fulfilled"],
+    );
+    assert.equal(outcomes[0].value, undefined);
+    assert.match(String(outcomes[1].reason?.message ?? outcomes[1].reason), /boom-sync/);
+    assert.match(String(outcomes[2].reason?.message ?? outcomes[2].reason), /boom-async/);
+    assert.equal(outcomes[3].value, undefined);
+  });
+
+  test("payloads are structuredClone-isolated: mutation by one subscriber affects neither later subscribers nor the published object", async () => {
+    const bus = await makeBus();
+    const original = { count: 1, nested: { tags: ["a"] } };
+    const seenBySecond: any[] = [];
+    subscribe(bus, "mutating", (envelope: any) => {
+      envelope.payload.count = 99;
+      envelope.payload.nested.tags.push("mutated");
+      envelope.payload.nested.injected = true;
+    });
+    subscribe(bus, "mutating", (envelope: any) => {
+      seenBySecond.push(envelope.payload);
+    });
+
+    await publish(bus, { type: "mutating", source: "producer", payload: original });
+
+    assert.deepEqual(seenBySecond, [{ count: 1, nested: { tags: ["a"] } }]);
+    assert.deepEqual(original, { count: 1, nested: { tags: ["a"] } });
+    assert.notEqual(seenBySecond[0], original);
+    assert.notEqual(seenBySecond[0].nested, original.nested);
+  });
+
+  test("only subscribers of the published type are invoked, and publishing with no subscribers resolves to exactly []", async () => {
+    const bus = await makeBus();
+    const calls: string[] = [];
+    subscribe(bus, "wanted", () => {
+      calls.push("wanted");
+    });
+    subscribe(bus, "other", () => {
+      calls.push("other");
+    });
+
+    const outcomes = await publish(bus, { type: "wanted", source: "producer", payload: "x" });
+    assert.deepEqual(calls, ["wanted"]);
+    assert.equal(outcomes.length, 1);
+
+    const emptyBus = await makeBus();
+    assert.deepEqual(await publish(emptyBus, { type: "nobody", source: "producer", payload: 1 }), []);
+  });
+
+  test("a payload-less publish delivers undefined payload with a fulfilled outcome", async () => {
+    const bus = await makeBus();
+    const seen: any[] = [];
+    subscribe(bus, "bare", (envelope: any) => {
+      seen.push(envelope);
+    });
+    const outcomes = await publish(bus, { type: "bare", source: "producer" });
+    assert.equal(seen.length, 1);
+    assert.equal(seen[0].payload, undefined);
+    assert.deepEqual(outcomes, [{ status: "fulfilled", value: undefined }]);
+  });
+});
+
+describe("AC6: unsubscribe stops delivery to that subscriber only", () => {
+  test("after unsubscribe, later publishes skip that subscriber but still reach others", async () => {
+    const bus = await makeBus();
+    const counts = { removed: 0, kept: 0 };
+    const unsubscribe = subscribe(bus, "evt", () => {
+      counts.removed += 1;
+    });
+    subscribe(bus, "evt", () => {
+      counts.kept += 1;
+    });
+
+    await publish(bus, { type: "evt", source: "producer", payload: 1 });
+    assert.deepEqual(counts, { removed: 1, kept: 1 });
+
+    unsubscribe();
+    await publish(bus, { type: "evt", source: "producer", payload: 2 });
+    assert.deepEqual(counts, { removed: 1, kept: 2 });
+  });
+
+  test("unsubscribing the middle subscriber preserves the exact order of the remaining subscribers", async () => {
+    const bus = await makeBus();
+    const order: string[] = [];
+    subscribe(bus, "evt", () => order.push("first"));
+    const unsubscribeMiddle = subscribe(bus, "evt", () => order.push("middle"));
+    subscribe(bus, "evt", () => order.push("third"));
+
+    unsubscribeMiddle();
+    await publish(bus, { type: "evt", source: "producer", payload: null });
+    assert.deepEqual(order, ["first", "third"]);
+  });
+
+  test("calling unsubscribe repeatedly is an idempotent no-op and never drops other subscribers", async () => {
+    const bus = await makeBus();
+    const counts = { removed: 0, kept: 0 };
+    const unsubscribe = subscribe(bus, "evt", () => {
+      counts.removed += 1;
+    });
+    subscribe(bus, "evt", () => {
+      counts.kept += 1;
+    });
+
+    assert.doesNotThrow(() => {
+      unsubscribe();
+      unsubscribe();
+      unsubscribe();
+    });
+    const outcomes = await publish(bus, { type: "evt", source: "producer", payload: 1 });
+    assert.deepEqual(counts, { removed: 0, kept: 1 });
+    assert.deepEqual(outcomes.map((o: any) => o.status), ["fulfilled"]);
+  });
+
+  test("unsubscribing before any publish means that handler is never invoked", async () => {
+    const bus = await makeBus();
+    let calls = 0;
+    const unsubscribe = subscribe(bus, "evt", () => {
+      calls += 1;
+    });
+    unsubscribe();
+
+    const outcomes = await publish(bus, { type: "evt", source: "producer", payload: 1 });
+    assert.equal(calls, 0);
+    assert.deepEqual(outcomes, []);
+  });
+
+  test("unsubscribing one event type does not affect the same handler subscribed to another type", async () => {
+    const bus = await makeBus();
+    const calls: string[] = [];
+    const handler = (envelope: any) => {
+      calls.push(envelope.type);
+    };
+    const unsubscribeX = subscribe(bus, "type-x", handler);
+    subscribe(bus, "type-y", handler);
+
+    unsubscribeX();
+    await publish(bus, { type: "type-x", source: "producer", payload: 1 });
+    await publish(bus, { type: "type-y", source: "producer", payload: 2 });
+    assert.deepEqual(calls, ["type-y"]);
+  });
+
+  test("re-subscribing after unsubscribe receives subsequent events again", async () => {
+    const bus = await makeBus();
+    let calls = 0;
+    const handler = () => {
+      calls += 1;
+    };
+
+    const first = subscribe(bus, "evt", handler);
+    await publish(bus, { type: "evt", source: "producer", payload: 1 });
+    first();
+    await publish(bus, { type: "evt", source: "producer", payload: 2 });
+    assert.equal(calls, 1);
+
+    subscribe(bus, "evt", handler);
+    await publish(bus, { type: "evt", source: "producer", payload: 3 });
+    assert.equal(calls, 2);
+  });
+});
diff --git a/packages/core/test/manifest.test.ts b/packages/core/test/manifest.test.ts
new file mode 100644
index 0000000..7dda610
--- /dev/null
+++ b/packages/core/test/manifest.test.ts
@@ -0,0 +1,345 @@
+import assert from "node:assert/strict";
+import { existsSync, readFileSync } from "node:fs";
+import { dirname, join } from "node:path";
+import { describe, test } from "node:test";
+import { fileURLToPath } from "node:url";
+
+// AC1/AC2 read the manifest files named in the spec; AC3 exercises the
+// exported ModuleRegistry. Method-name fallbacks tolerate the spec's
+// register()/registerModule() and resolveStartOrder() naming variants.
+
+function candidateDirs(): string[] {
+  const starts = [process.cwd(), dirname(fileURLToPath(import.meta.url))];
+  const dirs: string[] = [];
+  for (const start of starts) {
+    let dir = start;
+    for (;;) {
+      if (!dirs.includes(dir)) dirs.push(dir);
+      const parent = dirname(dir);
+      if (parent === dir) break;
+      dir = parent;
+    }
+  }
+  return dirs;
+}
+
+function readJson(path: string): any {
+  return JSON.parse(readFileSync(path, "utf8"));
+}
+
+function findRootPackageJson(): any {
+  for (const dir of candidateDirs()) {
+    const path = join(dir, "package.json");
+    if (existsSync(path)) {
+      const pkg = readJson(path);
+      if (pkg.name === "jpolvora-echosystem") return pkg;
+    }
+  }
+  assert.fail("root package.json for jpolvora-echosystem not found");
+}
+
+function findRepoRoot(): string {
+  for (const dir of candidateDirs()) {
+    const path = join(dir, "package.json");
+    if (existsSync(path) && readJson(path).name === "jpolvora-echosystem") {
+      return dir;
+    }
+  }
+  return process.cwd();
+}
+
+function readCorePackageJson(): any {
+  const path = join(findRepoRoot(), "packages/core/package.json");
+  assert.ok(existsSync(path), `packages/core/package.json must exist at ${path}`);
+  return readJson(path);
+}
+
+async function loadCore(): Promise<any> {
+  return import("../src/index.js");
+}
+
+async function newRegistry(): Promise<any> {
+  const core = await loadCore();
+  assert.equal(
+    typeof core.ModuleRegistry,
+    "function",
+    "packages/core/src/index.ts must export ModuleRegistry",
+  );
+  return new core.ModuleRegistry();
+}
+
+function manifest(id: string, dependencies: string[] = []): any {
+  return { id, dependencies };
+}
+
+function register(registry: any, value: any): any {
+  const fn = registry.register ?? registry.registerModule;
+  assert.equal(
+    typeof fn,
+    "function",
+    "ModuleRegistry must expose register() (or registerModule())",
+  );
+  return fn.call(registry, value);
+}
+
+function lookup(registry: any, id: string): any {
+  const fn = registry.get ?? registry.lookup ?? registry.getModule ?? registry.resolve;
+  if (typeof fn === "function") return fn.call(registry, id);
+  if (registry.modules && typeof registry.modules.get === "function") {
+    return registry.modules.get(id);
+  }
+  if (typeof registry.list === "function") {
+    return registry.list().find((entry: any) => entry.id === id);
+  }
+  assert.fail("ModuleRegistry must expose a lookup (get/lookup/getModule)");
+}
+
+function idsOf(entries: any): string[] {
+  return entries.map((entry: any) => (typeof entry === "string" ? entry : entry.id));
+}
+
+function startOrder(registry: any): string[] {
+  const fn =
+    registry.resolveStartOrder ?? registry.getStartOrder ?? registry.startOrder;
+  assert.equal(typeof fn, "function", "ModuleRegistry must expose resolveStartOrder()");
+  return idsOf(fn.call(registry));
+}
+
+function stopOrder(registry: any): string[] {
+  const fn =
+    registry.resolveStopOrder ?? registry.getStopOrder ?? registry.stopOrder;
+  if (typeof fn === "function") return idsOf(fn.call(registry));
+  // Spec: stop order is the exact reverse of start order.
+  return [...startOrder(registry)].reverse();
+}
+
+function boardLikeGraph(registry: any): void {
+  // Scrambled registration order; "board" mirrors the named downstream
+  // consumer (spec 00002 packages/board) depending on the core module.
+  register(registry, manifest("cli", ["board"]));
+  register(registry, manifest("board", ["core"]));
+  register(registry, manifest("assets", []));
+  register(registry, manifest("core", []));
+}
+
+describe("AC1: monorepo root workspace configuration", () => {
+  test("root package.json declares npm workspaces including packages/*", () => {
+    const root = findRootPackageJson();
+    assert.ok(Array.isArray(root.workspaces), "root package.json must declare workspaces array");
+    assert.ok(
+      root.workspaces.includes("packages/*"),
+      `workspaces must include "packages/*", got ${JSON.stringify(root.workspaces)}`,
+    );
+  });
+
+  test("root package.json requires Node.js >=22.20.0 in engines", () => {
+    const root = findRootPackageJson();
+    assert.equal(String(root.engines?.node ?? "").trim(), ">=22.20.0");
+  });
+
+  test("root stays commonjs while build/test scripts use tsc and node --test", () => {
+    const root = findRootPackageJson();
+    assert.equal(root.type, "commonjs");
+    assert.match(String(root.scripts?.build ?? ""), /tsc\b/);
+    assert.match(String(root.scripts?.test ?? ""), /node\s+--test/);
+  });
+
+  test("packages/core is a TypeScript ESM workspace package", () => {
+    const core = readCorePackageJson();
+    assert.equal(core.name, "@jpolvora-echosystem/core");
+    assert.equal(core.type, "module");
+  });
+});
+
+describe("AC2: packages/core package and public exports", () => {
+  test("packages/core has zero runtime npm dependencies", () => {
+    const core = readCorePackageJson();
+    assert.deepEqual(core.dependencies ?? {}, {});
+  });
+
+  test("index.ts exports ModuleRegistry, EventBus, and createEventBus", async () => {
+    const core = await loadCore();
+    assert.equal(typeof core.ModuleRegistry, "function");
+    assert.equal(typeof core.EventBus, "function");
+    assert.equal(typeof core.createEventBus, "function");
+  });
+});
+
+describe("AC3: ModuleRegistry stores manifests and resolves orders", () => {
+  test("registered manifest is stored and preserves declared dependencies exactly", async () => {
+    const registry = await newRegistry();
+    register(registry, manifest("board", ["core"]));
+    const stored = lookup(registry, "board");
+    assert.equal(stored.id, "board");
+    assert.deepEqual(stored.dependencies, ["core"]);
+  });
+
+  test("start order is deterministic topological order regardless of registration order", async () => {
+    const registry = await newRegistry();
+    boardLikeGraph(registry);
+    assert.deepEqual(startOrder(registry), ["assets", "core", "board", "cli"]);
+    // Repeated resolution is a read-only, deterministic multi-attempt.
+    assert.deepEqual(startOrder(registry), ["assets", "core", "board", "cli"]);
+  });
+
+  test("stop order is the exact reverse of start order", async () => {
+    const registry = await newRegistry();
+    boardLikeGraph(registry);
+    assert.deepEqual(stopOrder(registry), ["cli", "board", "core", "assets"]);
+    assert.deepEqual(stopOrder(registry), [...startOrder(registry)].reverse());
+  });
+
+  test("registration treats its input as read-only (frozen manifest, no mutation)", async () => {
+    const registry = await newRegistry();
+    const input = manifest("frozen-core", ["core"]);
+    const snapshot = JSON.parse(JSON.stringify(input));
+    Object.freeze(input.dependencies);
+    Object.freeze(input);
+    register(registry, input);
+    assert.deepEqual(JSON.parse(JSON.stringify(input)), snapshot);
+    assert.deepEqual(lookup(registry, "frozen-core").dependencies, ["core"]);
+  });
+
+  test("re-registering the same id throws and does not overwrite the stored manifest", async () => {
+    const registry = await newRegistry();
+    register(registry, manifest("board", ["core"]));
+    assert.throws(
+      () => register(registry, manifest("board", ["assets"])),
+      (error: any) => {
+        assert.match(String(error?.message ?? error), /duplicate/i);
+        assert.match(String(error?.message ?? error), /board/);
+        return true;
+      },
+    );
+    assert.deepEqual(lookup(registry, "board").dependencies, ["core"]);
+  });
+});
+
+// AC4 allows rejection at registration OR at start-order resolution, so
+// these helpers accept either point while pinning the exact offending id
+// named in the error and the exact stored state afterwards.
+function registerOrResolveThrows(registry: any): string {
+  try {
+    startOrder(registry);
+  } catch (error: any) {
+    return String(error?.message ?? error);
+  }
+  assert.fail("expected registration or start-order resolution to throw");
+}
+
+async function buildWith(
+  entries: any[],
+): Promise<{ registry: any; registerError?: string; resolutionError?: string }> {
+  const registry = await newRegistry();
+  let registerError: string | undefined;
+  for (const entry of entries) {
+    try {
+      register(registry, entry);
+    } catch (error: any) {
+      registerError = String(error?.message ?? error);
+      break;
+    }
+  }
+  let resolutionError: string | undefined;
+  if (registerError === undefined) {
+    try {
+      startOrder(registry);
+    } catch (error: any) {
+      resolutionError = String(error?.message ?? error);
+    }
+  }
+  return { registry, registerError, resolutionError };
+}
+
+describe("AC4: duplicate, missing-dependency, and cycle rejection", () => {
+  test("duplicate id rejects every repeat attempt and never overwrites the exact stored manifest", async () => {
+    const registry = await newRegistry();
+    register(registry, { id: "board", dependencies: ["core"], version: "1.0.0" });
+    for (let attempt = 0; attempt < 2; attempt += 1) {
+      assert.throws(
+        () => register(registry, { id: "board", dependencies: ["assets"], version: "2.0.0" }),
+        (error: any) => {
+          assert.match(String(error?.message ?? error), /duplicate/i);
+          assert.match(String(error?.message ?? error), /board/);
+          return true;
+        },
+      );
+      const stored = lookup(registry, "board");
+      assert.deepEqual(
+        { id: stored.id, dependencies: stored.dependencies, version: stored.version },
+        { id: "board", dependencies: ["core"], version: "1.0.0" },
+      );
+    }
+  });
+
+  test("missing dependency is rejected naming the missing module id, repeatedly, then resolves once registered", async () => {
+    const { registry, registerError, resolutionError } = await buildWith([
+      manifest("board", ["core-contracts-missing"]),
+    ]);
+    const message = registerError ?? resolutionError;
+    assert.ok(message, "missing dependency must throw at registration or resolution");
+    assert.match(message as string, /missing/i);
+    assert.match(message as string, /core-contracts-missing/);
+    assert.match(message as string, /board/);
+    // Failure must be stable across repeated resolution, not corrupt state.
+    assert.equal(registerOrResolveThrows(registry), registerOrResolveThrows(registry));
+    // Registering the missing module turns the same graph into an exact order.
+    register(registry, manifest("core-contracts-missing", []));
+    assert.deepEqual(startOrder(registry), ["core-contracts-missing", "board"]);
+  });
+
+  test("missing transitive dependency names the unregistered leaf module", async () => {
+    const { registerError, resolutionError } = await buildWith([
+      manifest("cli", ["board"]),
+      manifest("board", ["core-leaf-missing"]),
+    ]);
+    const message = registerError ?? resolutionError;
+    assert.ok(message, "transitive missing dependency must throw");
+    assert.match(message as string, /missing/i);
+    assert.match(message as string, /core-leaf-missing/);
+  });
+
+  test("missing dependency declared via the sibling-spec dependsOn alias names the missing id", async () => {
+    // Derived from the named downstream consumer: spec 00002 (packages/board)
+    // declares its core dependency through the dependsOn alias.
+    const { registerError, resolutionError } = await buildWith([
+      { id: "board", dependsOn: ["core-contracts-missing"] },
+    ]);
+    const message = registerError ?? resolutionError;
+    assert.ok(message, "missing dependsOn dependency must throw");
+    assert.match(message as string, /missing/i);
+    assert.match(message as string, /core-contracts-missing/);
+  });
+
+  test("two-module dependency cycle is rejected naming both cycle members", async () => {
+    const { registerError, resolutionError } = await buildWith([
+      manifest("alpha-mod", ["beta-mod"]),
+      manifest("beta-mod", ["alpha-mod"]),
+    ]);
+    const message = registerError ?? resolutionError;
+    assert.ok(message, "dependency cycle must throw");
+    assert.match(message as string, /cycle|cyclic/i);
+    assert.match(message as string, /alpha-mod/);
+    assert.match(message as string, /beta-mod/);
+  });
+
+  test("three-module cycle and self-dependency are rejected naming every cycle member", async () => {
+    const three = await buildWith([
+      manifest("mod-a", ["mod-b"]),
+      manifest("mod-b", ["mod-c"]),
+      manifest("mod-c", ["mod-a"]),
+    ]);
+    const threeMessage = three.registerError ?? three.resolutionError;
+    assert.ok(threeMessage, "three-module cycle must throw");
+    assert.match(threeMessage as string, /cycle|cyclic/i);
+    for (const id of ["mod-a", "mod-b", "mod-c"]) {
+      assert.match(threeMessage as string, new RegExp(id));
+    }
+
+    const self = await buildWith([manifest("self-mod", ["self-mod"])]);
+    const selfMessage = self.registerError ?? self.resolutionError;
+    assert.ok(selfMessage, "self-dependency must throw");
+    assert.match(selfMessage as string, /cycle|cyclic/i);
+    assert.match(selfMessage as string, /self-mod/);
+  });
+});
diff --git a/packages/core/tsconfig.json b/packages/core/tsconfig.json
new file mode 100644
index 0000000..e6a31ba
--- /dev/null
+++ b/packages/core/tsconfig.json
@@ -0,0 +1,8 @@
+{
+  "extends": "../../tsconfig.base.json",
+  "compilerOptions": {
+    "outDir": "dist",
+    "rootDir": "."
+  },
+  "include": ["src/**/*.ts", "test/**/*.ts"]
+}
diff --git a/tsconfig.base.json b/tsconfig.base.json
new file mode 100644
index 0000000..74d8361
--- /dev/null
+++ b/tsconfig.base.json
@@ -0,0 +1,15 @@
+{
+  "compilerOptions": {
+    "target": "ES2022",
+    "module": "NodeNext",
+    "moduleResolution": "NodeNext",
+    "lib": ["ES2022", "DOM"],
+    "types": ["node"],
+    "strict": true,
+    "esModuleInterop": true,
+    "forceConsistentCasingInFileNames": true,
+    "declaration": true,
+    "composite": true,
+    "skipLibCheck": true
+  }
+}

```

## Qualitative evaluation instructions (sdw-rules harness)
Load and apply the `sdw-rules` skill (located at `.agents/skills/sdw-rules/SKILL.md` or `.agents/skills/sdw-rules/SKILL.md`) and its anti-patterns reference (`.agents/skills/sdw-rules/references/anti_patterns.md`).
Conduct an in-depth qualitative evaluation across the following dimensions:
1. Strict Acceptance Criteria verification against actual diff and touched files (verify each criterion independently with concrete file and diff citations).
2. Code quality, correctness, and implementation soundness.
3. Best practices, idioms, and design consistency.
4. Performance efficiency and unnecessary computational overhead.
5. Redundancy, duplicated logic, and repeated function calls.
6. Simplicity and anti-overengineering (enforce YAGNI; flag excessive abstractions or single-use patterns per sdw-rules).
7. File organization and modular structure.

## Output contract
Reply with JSON only, no prose around it:
```json
{
  "score": 0,
  "verdicts": [
    { "id": "AC1", "verdict": "verified", "evidence": "path/to/file:line" }
  ],
  "qualitativeFindings": {
    "quality": "assessment of code quality and correctness",
    "simplicity": "YAGNI compliance assessment",
    "performance": "efficiency assessment"
  },
  "notes": "optional short justification"
}
```

## Rules
- `score` is an integer from 0 to 10 and must equal round(verified criteria / total criteria * 10).
- Every criterion above appears exactly once in `verdicts`, with `verdict` set to `verified` or `failed`.
- `evidence` cites a file path from the diff; when failing, state the missing behaviour instead.
- Judge the criteria and the diff only. Never assume work that is not visible in the diff.
- When the diff is truncated, judge only what is visible and say so in `notes`.

## Step 4 Test Gate (reuse unavailable)
- Gate reuse unavailable: missing-gate.
- The Step 4 test gate cannot be reused for this tree (missing-gate). Run the required tests yourself; do not treat any prior gate result as a pass for this tree.
