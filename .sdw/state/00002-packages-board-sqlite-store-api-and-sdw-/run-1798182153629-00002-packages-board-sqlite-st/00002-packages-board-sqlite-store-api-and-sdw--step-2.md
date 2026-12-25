# Step 2 Artifact: Refinement Result

- **Specification Slug:** 00002-packages-board-sqlite-store-api-and-sdw-
- **Run ID:** run-1798182153629-00002-packages-board-sqlite-st
- **Step:** 2 (Refinement)
- **Status:** completed
- **Generated At:** 2026-12-25T07:02:42.308Z

## Decision Gaps & Resolutions

| Dimension | Question | Resolution | Source |
|---|---|---|---|
| state_persistence | Where should session state be persisted across runs? | (Recommended) Persist to .sdw/state/{runId}.state.json | Recommended default |

## Decision Tree Walk

- **Total Dimensions Checked:** 4
- **Covered Dimensions:** 3
- **Gaps Resolved:** 1

## Technical Blueprint

- **Architectural Approach:** Goal: Deliver `packages/board`, the v1 project management module providing a SQLite-backed issue/ticket/spec card store, programmatic TypeScript API, lifecycle event emission through `packages/core`, and safe bidirectional reference links to canonical `.sdw/specs/*.md` files.
- **Test Plan:** Passing a path-traversal `specRef` (`../../etc/passwd`) to `linkSpec` fails with a containment error.
- **Target Files:**
  - `packages/board/package.json`
  - `packages/board/tsconfig.json`
  - `packages/board/src/db.ts`
  - `packages/board/src/types.ts`
  - `packages/board/src/spec-links.ts`
  - `packages/board/src/service.ts`
  - `packages/board/src/module.ts`
  - `packages/board/src/index.ts`
  - `packages/board/test/db.test.ts`
  - `packages/board/test/service.test.ts`
  - `packages/board/test/spec-links.test.ts`
  - `.agents/skills/sdw-spec/scripts/validate_spec.cjs`

## Refined Spec Snapshot

```markdown
---
id: null
slug: 00002-packages-board-sqlite-store-api-and-sdw-
title: "packages/board SQLite store, API, and .sdw/specs bidirectional linking"
source: local
type: feature
status: ready-to-implement
specDate: 2026-12-24
---
# packages/board SQLite store, API, and .sdw/specs bidirectional linking

Goal: Deliver `packages/board`, the v1 project management module providing a SQLite-backed issue/ticket/spec card store, programmatic TypeScript API, lifecycle event emission through `packages/core`, and safe bidirectional reference links to canonical `.sdw/specs/*.md` files.
Why: Developers and AI agents need a simple, durable board for tracking cards and connecting them to repository specifications without putting mutable board state into git or overwriting specification prose.
User-visible change: Workspaces get a `BoardService` API and `board` module manifest backed by a per-workspace SQLite database outside the git tree, with read-only spec discovery and bidirectional card↔spec queries.
Scope: `packages/board` SQLite storage and schema migrations, card CRUD/move/archive service, bidirectional `.sdw/specs/*.md` reference linking, typed `board.*` event emission, `packages/core` module registration, and tests.
Out of scope: CLI, REST API, and HTML board UI (covered in `00003`), Phase 2 memory or orchestrator integrations, and any write access to `.sdw/specs/*.md`.
Human-owned decisions: SQLite driver is built-in `node:sqlite`; default outside-git DB path is XDG data dir overridable by `ECHO_BOARD_DB` env and explicit option; default board columns are `["backlog", "ready", "in_progress", "review", "done"]`; read-only `index.specs.md` discovery is enabled. All confirmed during grilling on 2026-12-24.

**PRD traceability (`PROJECT.PRD.md`):**
- `## Goal` — module (1) project management board/tickets/specs/cards integrating flexibly with other modules.
- `## Primary users` — solo/small-team AI-assisted developers and AI coding agents tracking work.
- `## Scope in/out` — In scope (v1): `packages/board` SQLite store, programmatic API, `.sdw/specs/*.md` bidirectional links, lifecycle events.
- `## Candidate capability areas` — `project-board`.
- `## Stack` — Binding contracts: TypeScript (ESM), Node.js `>=22.20`, native `node:test`, SQLite per-workspace DB outside git by default.
- `## Constraints` — SQLite stored externally by default, canonical git-tracked `.sdw/specs/*.md` treated strictly as read-only inputs, zero hard dependency on Phase 2 modules.
- `## Open questions` — resolved during grilling: built-in `node:sqlite` driver, XDG outside-git DB path with `ECHO_BOARD_DB` override, default columns `backlog/ready/in_progress/review/done`, read-only `index.specs.md` discovery enabled.
- `## Success criteria` — CRUD/transitions in outside-git SQLite DB, bidirectional spec links without mutating spec files, typed lifecycle events, passing `node:test` tests.

## Description

`packages/board` registers as a module with `packages/core` and exposes a clean repository/service API for creating, reading, updating, listing, filtering, archiving, and transitioning issue/spec cards across ordered workflow columns. Each card may link to one or more `.sdw/specs/*.md` specifications (by relative path and slug), and the API supports querying both directions (cards → linked specs, spec slug/path → linked cards) while treating `.sdw/specs/*.md` strictly as read-only inputs.

### Design Intent

- Store all mutable board state in a per-workspace SQLite database located **outside** the git repository by default (using an OS user-data directory unless an explicit override flag/env is passed).
- Keep specification files strictly read-only from the board module's perspective.
- Emit typed domain events on `packages/core`'s `EventBus` so future Phase 2 memory (`spec-memo`) and orchestration (`orchestrator`) modules can react to card lifecycle transitions without changing `packages/board`.

## Implementation Plan

### Steps

1. Create `packages/board/package.json` (depending on `@jpolvora-echosystem/core` or workspace `packages/core` package name, using built-in `node:sqlite` so no extra SQLite runtime dependency is added) and `packages/board/tsconfig.json`.
   Done when: `npm run build` compiles `packages/board` as TypeScript ESM against `packages/core`.
2. Implement `packages/board/src/db.ts` resolving the default outside-git per-workspace SQLite DB path (keyed deterministically by workspace path hash, overridable via explicit `dbPath` option or env var), creating parent directories, opening SQLite with WAL/foreign keys enabled, and applying idempotent schema migrations for `cards`, `card_spec_links`, and `schema_migrations`.
   Done when: opening the DB creates schema tables idempotently and refuses a default resolved path inside the workspace git repo unless explicitly passed.
3. Implement `packages/board/src/types.ts` defining `Card`, `CardStatus`, `CardPriority`, `CardKind` (`issue`, `ticket`, `spec`, `task`), `SpecLink`, `CreateCardInput`, `UpdateCardInput`, `CardFilter`, and board event types (`board.card.created`, `board.card.updated`, `board.card.moved`, `board.card.archived`, `board.spec.linked`, `board.spec.unlinked`).
   Done when: types compile cleanly and match `packages/core` `EventBus` contracts.
4. Implement `packages/board/src/spec-links.ts` resolving spec links relative to the workspace's `.sdw/specs/` directory, validating path containment (no traversal outside `specsDir`), reading optional YAML frontmatter metadata (`slug`, `title`, `status`) read-only, and optionally discovering available specs from `.sdw/specs/index.specs.md` read-only.
   Done when: linking a non-existent or path-escaping spec fails closed, and linked `.sdw/specs/*.md` files remain byte-for-byte unchanged.
5. Implement `packages/board/src/service.ts` providing `createBoardService({ workspaceRoot, dbPath?, eventBus?, columns? })` with `createCard`, `getCard`, `listCards`, `updateCard`, `moveCard`, `archiveCard`, `linkSpec`, `unlinkSpec`, `getCardsForSpec`, `getSpecsForCard`, `listColumns`, and `discoverSpecs`.
   Done when: every mutating operation commits inside SQLite and emits the corresponding typed `EventEnvelope` on the `EventBus`.
6. Implement `packages/board/src/module.ts` exporting the `ModuleManifest` (`id: "board"`, `dependsOn: []`) and factory wiring the board into `packages/core`'s `ModuleRegistry`, and re-export everything from `packages/board/src/index.ts`.
   Done when: `packages/board` registers cleanly in `ModuleRegistry` with no dependency on Phase 2 modules.
7. Add `packages/board/test/*.test.ts` covering schema migrations, CRUD, column ordering/transitions, bidirectional spec linking, path-traversal rejection, byte-identical spec file verification, event emission, and module registration.
   Done when: `npm test` exits `0` with all `packages/board` tests passing using temporary DB and workspace directories.

Exact files and symbols:
- `packages/board/package.json`
- `packages/board/tsconfig.json`
- `packages/board/src/types.ts` (`Card`, `CardStatus`, `CardKind`, `CardPriority`, `SpecLink`, `BOARD_EVENTS`, `DEFAULT_COLUMNS`)
- `packages/board/src/db.ts` (`resolveDefaultDbPath`, `openBoardDb`, `migrateBoardDb`)
- `packages/board/src/spec-links.ts` (`resolveSpecPath`, `readSpecSummary`, `discoverSpecsReadOnly`)
- `packages/board/src/service.ts` (`BoardService`, `createBoardService`)
- `packages/board/src/module.ts` (`boardManifest`, `createBoardModule`)
- `packages/board/src/index.ts` (re-exports)
- `packages/board/test/db.test.ts`
- `packages/board/test/service.test.ts`
- `packages/board/test/spec-links.test.ts`

## Acceptance Criteria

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

## Invariants & Edge Cases

- **Producers:** `BoardService` produces card rows with unique IDs, UTC ISO-8601 `createdAt`/`updatedAt`, non-negative integer `position`, and matching `board.*` events emitted **only after** the SQLite transaction commits.
- **Consumers:** `getCardsForSpec` and future REST/CLI/UI consumers rely on normalized forward-slash relative spec paths (`00001-example.md`) and lowercase slugs.
- **Ordering keys:** Column order follows the configured columns array (default proposal: `backlog`, `ready`, `in_progress`, `review`, `done`); cards within a column order by `(position ASC, createdAt ASC, id ASC)`.
- **Legacy data:** Schema versioning uses a `schema_migrations` table from v1 onward so future Phase 2 additions (memory links, run dispatch links) migrate forward safely.
- **Multi-attempt sequences:** Linking the same `(cardId, specSlug)` twice is rejected as a duplicate link or handled idempotently (spec recommends idempotent no-op returning the existing link without duplicating events); deleting/archiving a card preserves referential integrity via `ON DELETE CASCADE` on `card_spec_links`.

## Notes

- Area: project-board
- Traces to `PROJECT.PRD.md`: `## Goal`, `## Scope in/out` (In scope v1), `## Candidate capability areas` (`project-board`), `## Stack`, `## Constraints`, `## Open questions`, `## Success criteria`.
- Sibling specifications: depends on `00001-monorepo-skeleton-and-packages-core-modu`; consumed by `00003-packages-board-cli-minimal-rest-api-and-`.
- Keep parked open questions explicit in `## Assumptions & Open Questions
| state_persistence | Persist to .sdw/state/{runId}.state.json | Grilling decision confirmed | y |
` until confirmed during grilling or before implementation.

## Out of Scope

| Feature | Reason |
|---------|--------|
| CLI, REST API, and HTML board UI | Covered by sibling spec `00003-packages-board-cli-minimal-rest-api-and-` |
| Editing or generating `.sdw/specs/*.md` prose from the board | Forbidden by `PROJECT.PRD.md` (`## Constraints`: specs remain canonical git-tracked files) |
| Phase 2 `spec-memo` memory links or `orchestrator` job dispatch | Deferred to Phase 2 in `PROJECT.PRD.md` |
| Multi-user authentication, RBAC, or remote DB replication | Out of scope in `PROJECT.PRD.md` |

## Assumptions & Open Questions

| Assumption | Chosen default | Rationale | Confirmed |
|------------|----------------|-----------|-----------|
| SQLite driver | Built-in `node:sqlite` (not `better-sqlite3`) | Zero native compilation and no extra runtime dependency on Node `>=22.20`; confirmed during grilling | Yes |
| Default outside-git DB path & env override | `$XDG_DATA_HOME/jpolvora-echosystem/boards/<hash>.sqlite` (fallback `~/.local/share/...`), overridable by `ECHO_BOARD_DB` and explicit option | Keeps SQLite strictly outside git on Linux/macOS/Windows | Yes |
| Default board columns | `["backlog", "ready", "in_progress", "review", "done"]` | Standard minimal SDW flow matching draft → ready → run → review → done | Yes |
| Read-only `index.specs.md` discovery | Enabled via `discoverSpecsReadOnly()` | Helpful for picking specs in CLI/UI without mutating the registry | Yes |
| Spec immutability | Board never writes to `.sdw/specs/*` | Binding constraint in `PROJECT.PRD.md` | Yes |

## Definition of Ready (DoR)

| Readiness Item | Requirement | Verification Method |
|----------------|-------------|---------------------|
| Specification schema | YAML frontmatter, canonical sections, and EARS acceptance criteria valid | Run `validate_spec.cjs --mode=authoring` |
| Core contracts dependency | `00001-monorepo-skeleton-and-packages-core-modu` authored and defines `ModuleRegistry` & `EventBus` | Inspect spec `00001` |
| Open questions tracked | Driver, DB path, default columns, and discovery listed in `## Assumptions & Open Questions` | Manual review before implementation |
| Focus check | Single area (`project-board`), 10 ACs (<= 15) | Inspect `## Acceptance Criteria` count |

## Validation & Observation Notes

### Telemetry & Observable Signals

- Programmatic methods return structured `Card` / `SpecLink` objects and emit corresponding `board.*` events on `EventBus`.
- Tests verify file hash equality (`sha256`) of `.sdw/specs/*.md` before and after all board operations.

### Negative & Failing Test Scenarios

- Passing a path-traversal `specRef` (`../../etc/passwd`) to `linkSpec` fails with a containment error.
- Passing a non-existent `specRef` to `linkSpec` fails with a not-found error.
- Moving a card to an unknown status (e.g., `"deployed"`) throws an invalid-status error without emitting an event.
- Updating or archiving a missing `cardId` throws a not-found error.
- Passing a DB failure during a transaction emits no `board.*` event.

### Validation commands

- `node .agents/skills/sdw-spec/scripts/validate_spec.cjs --mode=authoring .sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md`
- `npm run build && npm test` (after implementation)

## Memory Reconciliation

- Consulted: `n/a because` `sdw-memory query` returned 0 hints (new empty repository; no traps, constitution entries, or history exist yet).
- Fixed by this spec: `n/a because` no prior memory traps exist to fix.
- Not fixed: `n/a because` no prior memory traps exist.
```

## Already-Satisfied Advisory

Non-blocking signals that this pending specification may already be satisfied by earlier work:

- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:core-contracts: Product Constitution - core-contracts
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:core-contracts: 00001-monorepo-skeleton-and-packages-core-modu Monorepo skeleton and packages/core module, event, and adapter contracts
