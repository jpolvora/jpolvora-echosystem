# Product Constitution — jpolvora-echosystem
<!-- sdw-constitution:managed -->
- Updated: 2026-12-26 · Specs folded: 4 · Areas: 3

## Project summary

The product is currently delivered by 4 implemented specification(s) across 3 area(s): core-contracts, project-board, board-interfaces.

## Project architecture

- Binding contracts: npm workspaces monorepo; per-package ESM (`"type": "module"`) with root `"type": "commonjs"`; public API via `packages/core/src/index.ts`; `ModuleManifest`/`ModuleRegistry` lifecycle contracts; `DomainEvent`/`EventEnvelope`/`EventBus` async event contract; `AdapterDescriptor`/`MemoryAdapter`/`RunnerAdapter` transport-agnostic adapter boundaries.
- Current replaceable stack: Node.js >=22.20 LTS standard library, TypeScript 5 with `tsc -b` project references emitting `dist/` + `.d.ts`, native `node:test`; no runtime npm dependencies in `packages/core`.
- No custom coding agent runtime and no vendor/harness-specific coupling; external agents/CLIs integrate only through adapters.
- Binding contracts: `@jpolvora-echosystem/board` exports public types and functions from `packages/board/src/index.ts` as ESM, imports only `@jpolvora-echosystem/core` plus Node.js built-ins, and exposes `boardManifest` with `id: "board"` and empty dependencies.
- Current replaceable stack: TypeScript 5 project references (`tsc -b`), Node.js built-in `node:sqlite` (`DatabaseSync`), `node:test`; no extra runtime dependencies.
- SQLite is the system of record for cards and links; `EventBus` carries typed domain events (`board.card.*`, `board.spec.*`) to consumers.
- Binding contracts: package exports from `packages/board/src/index.ts` expose `runCli`, `createBoardServer`, `startBoardServer`, `renderBoardHtml`, and `escapeHtml`; package `bin` entry exposes `board`.
- Current replaceable stack: Node.js built-ins only (`node:util` `parseArgs`, `node:http`, `node:url`, `node:path`); inline HTML/CSS/vanilla JS; native `node:test`; no frontend bundler or runtime dependency added.
- Interfaces are thin adapters: CLI and REST call `BoardService` methods directly, and the UI fetches `/api/*` endpoints.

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
<!-- synthesized-through: 2 -->
## Current state
`@jpolvora-echosystem/board` (`packages/board`) is a TypeScript ESM module providing a per-workspace SQLite-backed card board, programmatic `BoardService`, typed `board.*` events on the `packages/core` `EventBus`, read-only bidirectional links to `.sdw/specs/*.md`, and zero-dependency module registration (`boardManifest`, `id: "board"`, `dependsOn: []`). It uses Node.js built-in `node:sqlite` and stores each workspace database outside the git repository by default.

## Requirements
- `packages/board` depends only on `@jpolvora-echosystem/core` and Node.js >=22.20 built-ins, with no extra SQLite driver or Phase 2 dependency.
- The default SQLite path resolves outside the workspace git repository under the OS user-data directory, keyed deterministically by workspace path, with explicit path and `ECHO_BOARD_DB` overrides.
- Card mutations persist in SQLite with UTC timestamps and deterministic positions, and emit typed lifecycle events only after commit.
- Spec references resolve inside `.sdw/specs/`, reject escapes or unknown specs, and never create, modify, rename, or delete spec files.
- The board module registers cleanly in `ModuleRegistry` with no Phase 2 memory or orchestrator dependency.

## Acceptance criteria
- AC1: default DB path resolves outside the workspace git repo under an OS user-data directory keyed by a deterministic workspace hash.
- AC2: new and existing databases apply idempotent schema migrations with foreign keys enabled and preserve cards and links on reopen.
- AC3: card create, update, move, and archive persist UTC timestamps, deterministic positions, and post-commit typed events.
- AC4: card listing filters by status, kind, priority, spec slug, and archived state, ordered deterministically by column order, position, creation time, and id.
- AC5: spec linking stores bidirectional links, emits `board.spec.linked`, and supports queries from both card and spec sides.
- AC6: spec linking, querying, and discovery never mutate files under `.sdw/specs/`.
- AC7: escaping, unknown, or missing-card spec links reject without writing rows or emitting events.
- AC8: invalid target statuses reject without altering cards or emitting events.
- AC9: module registration starts cleanly with zero Phase 2 dependencies.
- AC10: root `npm run build && npm test` compiles and passes the board suite.

## Architecture & stack
- Binding contracts: `@jpolvora-echosystem/board` exports public types and functions from `packages/board/src/index.ts` as ESM, imports only `@jpolvora-echosystem/core` plus Node.js built-ins, and exposes `boardManifest` with `id: "board"` and empty dependencies.
- Current replaceable stack: TypeScript 5 project references (`tsc -b`), Node.js built-in `node:sqlite` (`DatabaseSync`), `node:test`; no extra runtime dependencies.
- SQLite is the system of record for cards and links; `EventBus` carries typed domain events (`board.card.*`, `board.spec.*`) to consumers.

## Business rules
- Default board columns are `backlog`, `ready`, `in_progress`, `review`, `done`, configurable per service instance.
- Cards use UTC ISO-8601 timestamps; positions increment deterministically per column on create and move.
- Events are emitted only after the SQLite write commits and use typed event names from `BOARD_EVENTS`.
- Invalid status values, missing cards, escaping spec paths, and unknown spec files fail closed with descriptive errors and no state mutation or event.
- Duplicate spec links are idempotent no-ops returning the existing link without duplicate events.
- Specification files are canonical read-only inputs; board code never modifies them.

## Features / behavior
- Schema migrations create `schema_migrations`, `cards`, and `card_spec_links` with foreign keys and cascade deletion, WAL enabled where supported.
- `BoardService` supports card create, get, list, update, move, archive, and bidirectional spec link/unlink operations.
- List filtering supports status/column, kind, priority, spec slug, and archived inclusion with deterministic ordering.
- Spec helpers resolve paths with containment checks, read frontmatter summaries read-only, and discover available specs without writes.
- Module factory creates the service lazily, registers the manifest, and closes the database on stop.

## Data & state
- Per-workspace SQLite DB defaults to `$XDG_DATA_HOME/jpolvora-echosystem/boards/<hash>.sqlite` (with platform user-data fallbacks) and refuses default paths inside the workspace repo.
- Tables: `cards` stores card fields and archive metadata; `card_spec_links` stores normalized forward-slash spec paths and cached read-only title/status; `schema_migrations` tracks schema versions.
- Spec discovery and summary reads are best-effort and read-only; unreadable entries are skipped.
- Events carry cloned payloads through the core event bus and are never used as durable storage.

## Interfaces
- Database helpers: `resolveDefaultDbPath`, `openBoardDb`, `migrateBoardDb`.
- Service API: `BoardService`, `createBoardService` with `createCard`, `getCard`, `listCards`, `updateCard`, `moveCard`, `archiveCard`, `linkSpec`, `unlinkSpec`, `getSpecsForCard`, `getCardsForSpec`, `listColumns`, `discoverSpecs`, `listSpecs`, `close`, and `dispose`.
- Spec helpers: `resolveSpecPath`, `resolveExistingSpecPath`, `readSpecSummary`, `discoverSpecsReadOnly`, and `discoverSpecs`.
- Module API: `boardManifest`, `createBoardModule`, `registerBoardModule`, and `BoardModule`.
- Types/constants: `Card`, `CardStatus`, `CardKind`, `CardPriority`, `SpecLink`, `SpecSummary`, `CreateCardInput`, `UpdateCardInput`, `CardFilter`, `DEFAULT_COLUMNS`, `BOARD_EVENTS`, and board event payload types.

## Configuration
- `ECHO_BOARD_DB`: environment override for the board database path; explicit `dbPath` options take precedence.
- `XDG_DATA_HOME`: base user-data directory on Linux for the default outside-git DB path, with platform fallbacks.
- `DEFAULT_COLUMNS`: default ordered board columns.
- Root build and test scripts compile and execute both `packages/core` and `packages/board`.

## Constraints
- `packages/board` keeps no runtime dependency beyond `@jpolvora-echosystem/core` and Node.js standard built-ins.
- Never couple board code to a specific harness, AI agent, or vendor; integrate through core contracts and typed events.
- Never write to `.sdw/specs/` from board code; enforce containment for all spec references.
- Phase 2 memory and orchestrator modules remain out of scope.
- Keep card transitions deterministic and validate configured columns before mutation.

## Vocabulary
- Card: a board item representing an issue, ticket, spec, or task in a column.
- Spec link: a stored association between a card and a read-only specification file/slug.
- Board column: an ordered status bucket from the configured columns list.
- Event envelope: the typed event emitted via the core `EventBus` after a committed change.

## Target files
- `package.json`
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
<!-- /sdw-constitution:agent-state -->


### board-interfaces

<!-- sdw-constitution:agent-state area:board-interfaces -->
<!-- synthesized-through: 4 -->
## Current state
`packages/board` exposes three thin interfaces over `BoardService` against the same per-workspace SQLite database: a deterministic CLI (`runCli` with a `board` bin), a minimal `node:http` REST server (`createBoardServer`, `startBoardServer`) that binds to loopback `127.0.0.1` by default on port `4310`, and a dependency-free inline HTML dashboard UI (`renderBoardHtml`, `escapeHtml`). The dashboard is a single self-contained HTML/CSS/vanilla-JS document with a header and summary statistics (total active cards, per-column counts, discovered specs), responsive columns without page-level horizontal overflow, accessible landmarks/labels/focus styles/live status region, loading indicator with disabled mutation controls, per-column empty-state placeholders, and a retryable accessible error panel. No frontend build step, SPA framework, or external CDN is used.

## Requirements
- CLI supports `list`, `create`, `show`, `update`, `move`, `archive`, `link`, `unlink`, `specs`, and `serve` with `--workspace`, `--db`, and `--json`.
- REST server exposes `GET /`, `GET /api/health`, `GET /api/columns`, `GET /api/specs`, card CRUD/move/archive endpoints, and link/unlink endpoints with consistent HTTP status codes.
- HTML dashboard renders columns, cards, create/move/link/unlink controls, linked-spec badges, summary statistics, loading/empty/error states, and escaped untrusted content with safe DOM text APIs and no external assets or dependencies.
- CLI, REST API, and UI share one `BoardService`/SQLite state so mutations are immediately visible across interfaces.
- Errors are consistent: CLI prints descriptive stderr and exits `1`; REST returns JSON `{ error }` with appropriate `4xx` status and never exposes raw stack traces.

## Acceptance criteria
- AC1: CLI commands delegate to `BoardService` and return exit `0` on success.
- AC2: `--json` writes valid machine-readable JSON to stdout with no prose.
- AC3: CLI and REST mutations on the same workspace DB are immediately visible to each other.
- AC4: server defaults to strict loopback `127.0.0.1` and exposes health, columns, specs, and card endpoints.
- AC5: `GET /` returns `200 text/html` lightweight board UI with columns, cards, create/move controls, and linked specs, with zero CDN/frontend build dependencies.
- AC6: HTML rendering escapes card titles, descriptions, and spec references so untrusted strings cannot inject markup.
- AC7: malformed JSON, oversized bodies, invalid statuses, missing cards, and escaping spec references return `4xx` JSON errors without crashing or mutating state.
- AC8: unknown CLI flags, missing arguments, or service validation errors write descriptive stderr and exit `1`.
- AC9: root `npm run build && npm test` passes the CLI, REST, and UI suites.
- AC10: the dashboard serves a self-contained document with inline CSS/JS and no external network assets.
- AC11: the dashboard displays a header with board title, total active cards, per-column counts, and discovered-spec count, and reflows responsively on narrow viewports.
- AC12: create, move, link, and unlink actions use the existing REST endpoints, refresh on success, and preserve form input while surfacing API errors in an accessible live region.
- AC13: loading state is visible and mutation controls are disabled while requests are in flight; empty columns show an empty-state placeholder; initial load failure shows an accessible error with retry.
- AC14: dashboard markup provides semantic landmarks/headings, labeled controls, keyboard-operable actions, visible focus styles, and escaped server/client rendering.
- AC15: existing REST routes, response shapes, status codes, `127.0.0.1`/`4310` defaults, UI test markers, and zero runtime dependencies remain unchanged.

## Architecture & stack
- Binding contracts: package exports from `packages/board/src/index.ts` expose `runCli`, `createBoardServer`, `startBoardServer`, `renderBoardHtml`, and `escapeHtml`; package `bin` entry exposes `board`.
- Current replaceable stack: Node.js built-ins only (`node:util` `parseArgs`, `node:http`, `node:url`, `node:path`); inline HTML/CSS/vanilla JS; native `node:test`; no frontend bundler or runtime dependency added.
- Interfaces are thin adapters: CLI and REST call `BoardService` methods directly, and the UI fetches `/api/*` endpoints.

## Business rules
- CLI success exits `0`; validation, usage, or not-found errors write stderr and exit `1`.
- `--json` output is pure structured data with no extra prose.
- Server defaults to loopback `127.0.0.1`; non-loopback binding requires an explicit `--host` or option.
- Request bodies are capped at the configured limit (default 1 MiB); malformed or oversized bodies fail with `4xx` JSON.
- HTML rendering uses text escaping for untrusted content and client-side DOM uses `textContent`, never `innerHTML` for untrusted data.
- Mutating controls are guarded while loading or a request is in flight; failed create/move/link/unlink requests surface the API error in a live region without clearing user input.
- All interfaces read and write the same per-workspace SQLite state through `BoardService`; no second store exists.

## Features / behavior
- CLI commands manage cards, links, and spec discovery with text or JSON output; `serve` starts the HTTP server and handles `SIGINT`/`SIGTERM` with graceful close.
- Server handles health, columns, spec discovery, card list/create/get/update/move/archive, and link/unlink routes; `port: 0` supports ephemeral test ports.
- UI renders a responsive dashboard with header summary stats, board columns with per-column counts and empty-state placeholders, cards with linked-spec badges, create/move/link/unlink controls, a loading indicator, and an accessible error panel with retry; all mutating actions call the REST API and refresh on success.
- CLI accepts leading global flags and optional `card`/`cards` group words; error responses map to consistent HTTP status codes.

## Data & state
- No separate persistence: CLI, server, and UI operate through `BoardService` and its SQLite database path resolution.
- Server reads request bodies in bounded memory and closes owned board handles on server close.
- Spec lists, card links, summary counts, and column data come from read-only discovery and existing `BoardService` queries; UI state is fetched from `/api/*` on load with failure recovery via retry.
- Config overrides (`--workspace`, `--db`) select the workspace root and SQLite path per invocation.

## Interfaces
- `runCli`, `CliWriter`, `RunCliOptions`; command entry installed as the `board` bin.
- `createBoardServer`, `startBoardServer`, `BoardServerOptions`, `StartedBoardServer`, `BoardServerHandle`.
- `renderBoardHtml`, `escapeHtml`, `BoardLikeForUi`, `RenderBoardHtmlOptions`.
- `DEFAULT_BOARD_HOST`, `DEFAULT_BOARD_PORT`, `DEFAULT_BODY_LIMIT`.
- REST error shape `{ error: string }`; CLI exit codes `0` and `1`.

## Configuration
- `DEFAULT_BOARD_HOST`: default bind host `127.0.0.1`, overridable with `--host` or server option.
- `DEFAULT_BOARD_PORT`: default listen port `4310`, overridable with `--port` or server option (`0` for ephemeral ports).
- `DEFAULT_BODY_LIMIT`: default request body cap of 1 MiB, overridable with `bodyLimit`, `maxBodyBytes`, `bodySizeLimit`, or `limit`.
- CLI flags `--workspace` and `--db` select the workspace root and SQLite path; `--json` selects machine output.

## Constraints
- Keep the interface layer thin over `BoardService`; never duplicate SQL or business rules in CLI, REST, or UI handlers.
- Use only Node.js standard library and vanilla static HTML/CSS/JS; no SPA framework, bundler, or external CDN.
- Default to loopback binding; no authentication or TLS termination in v1.
- Never expose raw stack traces to HTTP clients and never mutate `.sdw/specs/*.md` from interfaces.
- Phase 2 real-time telemetry, workers, or orchestration remain out of scope.

## Vocabulary
- Board CLI: deterministic terminal interface over `BoardService` supporting text and JSON output.
- Board server: minimal loopback-default HTTP API and static UI host for the board.
- Board UI: single self-contained HTML/CSS/JS view rendered by `renderBoardHtml` and fetching `/api/*`.
- Interface adapter: CLI, REST, or UI layer that delegates state changes to `BoardService`.

## Target files
- `packages/board/package.json`
- `packages/board/src/cli.ts`
- `packages/board/src/server.ts`
- `packages/board/src/ui.ts`
- `packages/board/src/index.ts`
- `packages/board/test/cli.test.ts`
- `packages/board/test/server.test.ts`
<!-- /sdw-constitution:agent-state -->


## Implemented specs

| Order | Prefix | Slug | Title | Area |
|---|---|---|---|---|
| 1 | 00001 | 00001-monorepo-skeleton-and-packages-core-modu | Monorepo skeleton and packages/core module, event, and adapter contracts | core-contracts |
| 2 | 00002 | 00002-packages-board-sqlite-store-api-and-sdw- | packages/board SQLite store, API, and .sdw/specs bidirectional linking | project-board |
| 3 | 00003 | 00003-packages-board-cli-minimal-rest-api-and- | packages/board CLI, minimal REST API, and lightweight HTML board UI | board-interfaces |
| 4 | 00004 | 00004-create-a-beatiful-dashboard-ui-for-the-b | Beautiful dashboard UI for the board on port 4310 | board-interfaces |
<!-- /sdw-constitution:managed -->
