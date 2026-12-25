# Step 2 Artifact: Refinement Result

- **Specification Slug:** 00003-packages-board-cli-minimal-rest-api-and-
- **Run ID:** run-1798183476466-00003-packages-board-cli-minim
- **Step:** 2 (Refinement)
- **Status:** completed
- **Generated At:** 2026-12-25T07:24:41.571Z

## Decision Gaps & Resolutions

| Dimension | Question | Resolution | Source |
|---|---|---|---|
| error_recovery | What strategy should be used when an unrecoverable failure occurs in a task? | (Recommended) Persist failure state to run state file and halt execution immediately | Recommended default |
| state_persistence | Where should session state be persisted across runs? | (Recommended) Persist to .sdw/state/{runId}.state.json | Recommended default |

## Decision Tree Walk

- **Total Dimensions Checked:** 4
- **Covered Dimensions:** 2
- **Gaps Resolved:** 2

## Technical Blueprint

- **Architectural Approach:** Goal: Deliver the three v1 user- and agent-facing interfaces over `packages/board` — a deterministic CLI, a minimal REST API, and a lightweight HTML board UI served from the same process — all backed by the single per-workspace SQLite database and `BoardService` API defined in specification `00002`.
- **Test Plan:** Sending malformed JSON to `POST /api/cards` returns `400` with `{ "error": ... }`.
- **Target Files:**
  - `packages/board/src/cli.ts`
  - `packages/board/package.json`
  - `packages/board/src/server.ts`
  - `packages/board/src/ui.ts`
  - `packages/board/public/index.html`
  - `packages/board/test/cli.test.ts`
  - `packages/board/test/server.test.ts`
  - `packages/board/src/index.ts`
  - `.agents/skills/sdw-spec/scripts/validate_spec.cjs`

## Refined Spec Snapshot

```markdown
---
id: null
slug: 00003-packages-board-cli-minimal-rest-api-and-
title: "packages/board CLI, minimal REST API, and lightweight HTML board UI"
source: local
type: feature
status: ready-to-implement
specDate: 2026-12-24
---
# packages/board CLI, minimal REST API, and lightweight HTML board UI

Goal: Deliver the three v1 user- and agent-facing interfaces over `packages/board` — a deterministic CLI, a minimal REST API, and a lightweight HTML board UI served from the same process — all backed by the single per-workspace SQLite database and `BoardService` API defined in specification `00002`.
Why: Humans prefer a quick browser board or terminal command while AI coding agents need deterministic `--json` CLI commands and simple REST endpoints operating on identical board state.
User-visible change: Users can manage cards and spec links via CLI (`--json` supported), JSON endpoints under `/api/*`, or a lightweight browser board at `GET /` with zero frontend build step.
Scope: `packages/board` CLI (`util.parseArgs`), loopback-default `node:http` REST server, dependency-free HTML board UI with safe text escaping, graceful shutdown, and integration tests.
Out of scope: Heavy SPA frameworks or bundlers, WebSocket/worker telemetry dashboards (Phase 2), and multi-user authentication or TLS termination.
Human-owned decisions: Confirm loopback host default (`127.0.0.1`), default port (`4310`), `node:http` stdlib choice, and inline static HTML rendering before implementation.

**PRD traceability (`PROJECT.PRD.md`):**
- `## Goal` — simple issue/spec board accessible to both humans and AI agents.
- `## Primary users` — solo/small-team AI-assisted developers (HTML UI + CLI) and AI coding agents (CLI + REST API).
- `## Scope in/out` — In scope (v1): CLI, minimal REST API, lightweight HTML board UI.
- `## Candidate capability areas` — `board-interfaces`.
- `## Stack` — Replaceable choices: Node.js `http` stdlib, static HTML/CSS/vanilla JS, `util.parseArgs`. Binding: TypeScript (ESM), Node.js `>=22.20`, native `node:test`.
- `## Open questions` — network bind host default (`127.0.0.1` loopback), optional port flag.
- `## Success criteria` — CLI, minimal REST API, and lightweight HTML board UI all operate end-to-end against the same SQLite workspace DB and `packages/board` API.

## Description

Developers and coding agents interact with the exact same board state whether they run terminal commands (`board card create`, `board card move`, `board serve`), call JSON REST endpoints (`/api/cards`, `/api/specs`), or open a lightweight browser board at `GET /`. No frontend build step, heavy SPA framework, or second backend store is introduced; the server binds to loopback (`127.0.0.1`) by default with an explicit `--host` override.

### Design Intent

- Keep every interface a thin adapter over `BoardService` — zero duplicated SQL or business rules in CLI, REST handlers, or UI.
- Keep the HTML board UI dependency-free (single static HTML/CSS/vanilla JS asset served inline or from `packages/board/src/ui/`).
- Support `--json` on CLI commands so AI coding agents can consume deterministic structured output without screen-scraping.

## Implementation Plan

### Steps

1. Implement `packages/board/src/cli.ts` using Node.js `util.parseArgs` with subcommands `list`, `create`, `show`, `update`, `move`, `archive`, `link`, `unlink`, `specs`, and `serve`, plus shared flags `--workspace <path>`, `--db <path>`, and `--json` (with exit code `0` on success, `1` on validation/usage/not-found errors).
   Done when: CLI commands invoke `BoardService`, produce deterministic text or JSON output, and expose a `bin` entry in `packages/board/package.json`.
2. Implement `packages/board/src/server.ts` using Node.js `node:http` exposing:
   - `GET /` (lightweight HTML board UI)
   - `GET /api/health`
   - `GET /api/columns`
   - `GET /api/specs` (read-only discovery from `.sdw/specs/`)
   - `GET /api/cards` (supports `status`, `kind`, `priority`, `specSlug`, `includeArchived` query params)
   - `POST /api/cards`
   - `GET /api/cards/:id`
   - `PATCH /api/cards/:id`
   - `POST /api/cards/:id/move`
   - `POST /api/cards/:id/archive`
   - `POST /api/cards/:id/links`
   - `DELETE /api/cards/:id/links/:specSlug`
   Done when: `startBoardServer({ board, host, port })` binds to `127.0.0.1` by default, returns JSON with consistent HTTP status codes (`200`, `201`, `400`, `404`, `500`), enforces a body size limit, and shuts down cleanly on `close()`.
3. Implement `packages/board/src/ui.ts` (or static `packages/board/public/index.html` copied on build) rendering columns from `GET /api/columns`, cards grouped by column, a minimal create-card form, status move controls, linked `.sdw/specs/*.md` badges, and safe DOM escaping (`textContent`, never raw `innerHTML` with untrusted data).
   Done when: `GET /` returns `200 text/html` and renders the board using only vanilla HTML/CSS/JS talking to `/api/*`.
4. Wire `serve` in `cli.ts` to call `startBoardServer`, print the bound URL, and handle `SIGINT`/`SIGTERM` gracefully.
   Done when: starting `serve --port 0` (or explicit port) prints the listening URL and closes DB/server cleanly on signal.
5. Add `packages/board/test/cli.test.ts` and `packages/board/test/server.test.ts` exercising CLI commands (including `--json` and error exit codes), every REST endpoint against an ephemeral loopback port (`port: 0`), XSS-safe HTML response checks, and shared DB visibility across CLI and REST.
   Done when: `npm test` exits `0` with all CLI and REST/UI tests passing.

Exact files and symbols:
- `packages/board/package.json` (`bin` entry for CLI)
- `packages/board/src/cli.ts` (`runCli`)
- `packages/board/src/server.ts` (`createBoardServer`, `startBoardServer`)
- `packages/board/src/ui.ts` (`renderBoardHtml`)
- `packages/board/src/index.ts` (export `createBoardServer`, `startBoardServer`, `renderBoardHtml`)
- `packages/board/test/cli.test.ts`
- `packages/board/test/server.test.ts`

## Acceptance Criteria

- AC1: When the CLI executes `create`, `list`, `show`, `update`, `move`, `archive`, `link`, `unlink`, or `specs` against a workspace, the CLI shall delegate to `BoardService` and return exit code `0` on success.
- AC2: Where `--json` is passed to a CLI command, the CLI shall write valid machine-readable JSON to stdout with no extraneous prose.
- AC3: When a card is created or moved via the CLI, the REST API (`GET /api/cards`) opened on the same workspace DB shall immediately return the updated card state, and vice versa.
- AC4: When `startBoardServer` starts without an explicit `host` option, the server shall bind strictly to `127.0.0.1` loopback and expose `GET /api/health`, `GET /api/columns`, `GET /api/specs`, and `/api/cards` CRUD/move/archive/link endpoints.
- AC5: When `GET /` is requested on the board server, the server shall return `200 text/html` containing the lightweight HTML board UI (columns, card list, create-card control, move control, and linked spec display) with zero external CDN or frontend build dependencies.
- AC6: The HTML board UI shall render card titles, descriptions, and spec references via safe text escaping so untrusted strings cannot inject executable markup.
- AC7: If a REST request contains malformed JSON, a body exceeding the configured size limit, an invalid card status, a missing `cardId`, or a path-escaping spec reference, then the server shall return an appropriate `4xx` JSON error (`{ error: string }`) without crashing or mutating state.
- AC8: If a CLI command receives unknown flags, missing required arguments, or a `BoardService` validation error, then the CLI shall write a descriptive error message to stderr and exit with code `1`.
- AC9: When `npm run build && npm test` is executed from the repository root, the CLI, REST API, and HTML UI test suites shall pass with exit code `0`.

## Invariants & Edge Cases

- **Producers:** CLI and REST handlers serialize errors consistently (`{ error }` in HTTP JSON, stderr message + exit `1` in CLI) and never expose raw stack traces to HTTP clients.
- **Consumers:** AI agents and humans share one schema across CLI `--json`, REST responses, and UI fetches; no parallel DTO divergence.
- **Ordering keys:** Both CLI `list` and `GET /api/cards` preserve `BoardService`'s deterministic `(columnOrder, position ASC, createdAt ASC, id ASC)` ordering.
- **Legacy data:** `n/a because` v1 introduces the initial board interfaces over the `00002` v1 schema.
- **Multi-attempt sequences:** Repeating `DELETE /api/cards/:id/links/:specSlug` or `POST /api/cards/:id/archive` returns deterministic status codes without corrupting state; `server.close()` waits cleanly for open connections or exits within timeout on shutdown.
- **Security boundary:** Default bind address is `127.0.0.1`; binding to non-loopback addresses requires an explicit `--host` flag or option.

## Notes

- Area: board-interfaces
- Traces to `PROJECT.PRD.md`: `## Goal`, `## Primary users`, `## Scope in/out` (In scope v1), `## Candidate capability areas` (`board-interfaces`), `## Stack`, `## Open questions`, `## Success criteria`.
- Sibling specifications: depends on `00001-monorepo-skeleton-and-packages-core-modu` and `00002-packages-board-sqlite-store-api-and-sdw-`.
- Uses only Node.js built-ins (`node:http`, `node:util` `parseArgs`) and static HTML/CSS/vanilla JS — zero additional runtime dependencies for the interface layer.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Heavy SPA framework (React/Vue/Next) or frontend bundler | PRD specifies a lightweight HTML board UI |
| WebSocket real-time streaming or worker telemetry dashboard | Deferred to Phase 2 (`orchestrator`) |
| Authentication, TLS termination, or multi-user sessions | Out of scope for v1 loopback-default local tool |
| Drag-and-drop polish beyond basic move controls | Optional future enhancement; minimal move buttons/select satisfy v1 |

## Assumptions & Open Questions
| state_persistence | Persist to .sdw/state/{runId}.state.json | Grilling decision confirmed | y |

| error_recovery | Persist failure state to run state file and halt execution immediately | Grilling decision confirmed | y |


| Assumption | Chosen default | Rationale | Confirmed |
|------------|----------------|-----------|-----------|
| REST server bind host default | `127.0.0.1` (overridable via `--host`) | Safe loopback default for local-first v1 without auth | No |
| REST server default port | `4310` (overridable via `--port`; `0` allowed for tests) | Avoids clashing with common `3000`/`8080` dev servers | No |
| HTTP layer | Node.js `node:http` stdlib | Zero extra runtime dependencies; tiny route surface | No |
| Frontend rendering | Single self-contained HTML/CSS/JS string served by `renderBoardHtml()` | Zero build pipeline, zero CDN requests, works offline | No |

## Definition of Ready (DoR)

| Readiness Item | Requirement | Verification Method |
|----------------|-------------|---------------------|
| Specification schema | YAML frontmatter, canonical sections, and EARS acceptance criteria valid | Run `validate_spec.cjs --mode=authoring` |
| Service dependency | `00002-packages-board-sqlite-store-api-and-sdw-` defines `BoardService` API | Inspect spec `00002` |
| Open questions tracked | Host bind, default port, HTTP layer, and UI rendering tracked above | Manual review before implementation |
| Focus check | Single area (`board-interfaces`), 9 ACs (<= 15) | Inspect `## Acceptance Criteria` count |

## Validation & Observation Notes

### Telemetry & Observable Signals

- `serve` prints the listening URL (e.g., `http://127.0.0.1:<port>`) to stdout.
- CLI `--json` outputs parseable JSON; errors print to stderr with exit code `1`.
- REST responses include `Content-Type: application/json` (or `text/html; charset=utf-8` on `GET /`).

### Negative & Failing Test Scenarios

- Sending malformed JSON to `POST /api/cards` returns `400` with `{ "error": ... }`.
- Requesting `GET /api/cards/does-not-exist` returns `404` with `{ "error": ... }`.
- Sending an oversized request body (> configured limit, e.g., 1 MiB) returns `413` with `{ "error": ... }`.
- Passing a card title `<script>alert(1)</script>` renders safely as literal text in the UI helper / escaping check without unescaped HTML injection.
- Passing an unknown CLI flag exits `1` with usage error on stderr.

### Validation commands

- `node .agents/skills/sdw-spec/scripts/validate_spec.cjs --mode=authoring .sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md`
- `npm run build && npm test` (after implementation)

## Memory Reconciliation

- Consulted: `n/a because` `sdw-memory query` returned 0 hints (new empty repository; no traps, constitution entries, or history exist yet).
- Fixed by this spec: `n/a because` no prior memory traps exist to fix.
- Not fixed: `n/a because` no prior memory traps exist.
```

## Already-Satisfied Advisory

Non-blocking signals that this pending specification may already be satisfied by earlier work:

- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:project-board: Product Constitution - project-board
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:project-board: 00002-packages-board-sqlite-store-api-and-sdw- packages/board SQLite store, API, and .sdw/specs bidirectional linking
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:core-contracts: Product Constitution - core-contracts
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:core-contracts: 00001-monorepo-skeleton-and-packages-core-modu Monorepo skeleton and packages/core module, event, and adapter contracts
