# Step 2 Artifact: Refinement Result

- **Specification Slug:** 00004-create-a-beatiful-dashboard-ui-for-the-b
- **Run ID:** run-1798188364811-00004-create-a-beatiful-dashbo
- **Step:** 2 (Refinement)
- **Status:** completed
- **Generated At:** 2026-12-25T08:46:10.081Z

## Decision Gaps & Resolutions

| Dimension | Question | Resolution | Source |
|---|---|---|---|
| state_persistence | Where should session state be persisted across runs? | (Recommended) Persist to .sdw/state/{runId}.state.json | Recommended default |

## Decision Tree Walk

- **Total Dimensions Checked:** 4
- **Covered Dimensions:** 3
- **Gaps Resolved:** 1

## Technical Blueprint

- **Architectural Approach:** Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.
- **Test Plan:** A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
- **Target Files:**
  - `packages/board/src/ui.ts`
  - `packages/board/src/server.ts`
  - `packages/board/src/index.ts`
  - `packages/board/package.json`
  - `packages/board/test/server.test.ts`
  - `packages/board/test/ui.test.ts`
  - `.agents/skills/sdw-spec/scripts/validate_spec.cjs`
  - `packages/board/dist/src/cli.js`

## Refined Spec Snapshot

```markdown
---
id: null
slug: 00004-create-a-beatiful-dashboard-ui-for-the-b
title: "Beautiful dashboard UI for the board on port 4310"
source: local
type: feature
status: ready-to-implement
specDate: 2026-12-25
---
# Beautiful dashboard UI for the board on port 4310

Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.
Why: The board is the primary human-facing surface over the SQLite-backed `BoardService`; clearer visual hierarchy, summary statistics, responsive columns, and better create, move, and link interactions make card and spec state readable at a glance while AI agents continue using the same REST and CLI interfaces.
User-visible change: Opening `http://127.0.0.1:4310/` shows a styled dashboard with a header, summary statistics, per-column card counts, responsive columns and cards, accessible create, move, and spec-link controls, and explicit loading, empty, and error states.
Scope: `packages/board/src/ui.ts` dashboard markup, inline CSS, and inline vanilla JavaScript client behavior, plus board UI tests in `packages/board/test/`. The REST routes, CLI, SQLite schema, module boundaries, and host/port defaults remain unchanged.
Out of scope: Heavy SPA frameworks, frontend bundlers, external CDN assets, new backend routes or SQLite schema changes, drag-and-drop libraries, Phase 2 modules, and authentication or TLS.
Human-owned decisions: Confirm the visual direction, responsive layout, summary statistic set, inline link/unlink control scope, and archived-card display policy recorded below as unconfirmed default proposals before implementation.

**PRD traceability (`PROJECT.PRD.md`):**
- `## Goal` — simple issue/spec board accessible to both humans and AI agents.
- `## Primary users` — solo/small-team AI-assisted developers (HTML UI + CLI) and AI coding agents (CLI + REST API).
- `## Scope in/out` — In scope (v1): lightweight HTML board UI over the board module.
- `## Candidate capability areas` — `board-interfaces`, UI surface over `project-board`.
- `## Stack` — Replaceable choice: static HTML/CSS/vanilla JS served by the REST server; Binding: TypeScript (ESM), Node.js `>=22.20`, native `node:test`, zero frontend build step.
- `## Constraints` — `.sdw/specs/*.md` remain immutable from product code; no Phase 2 dependency.
- `## Success criteria` — CLI, minimal REST API, and lightweight HTML board UI operate end-to-end against the same workspace SQLite database.

## Description

The delivered `packages/board` server already serves a minimal inline HTML board page from `GET /` through `renderBoardHtml()` in `packages/board/src/ui.ts`. That page renders columns, cards, a create form, move controls, linked spec badges, and a discovered specs list with safe escaping, but its presentation is utilitarian: plain browser-default styling, no summary counts, no loading or error states, no explicit empty states, and minimal accessibility affordances.

### Design Intent

- Stay a single self-contained HTML document rendered by `renderBoardHtml()` with inline CSS and vanilla JavaScript, using only the existing `/api/*` endpoints from `packages/board/src/server.ts`.
- Keep `escapeHtml` and all server-rendered interpolation safe for untrusted card, link, and spec strings; render client-fetched data through DOM text APIs rather than raw HTML injection.
- Improve visual hierarchy (header, summary stats, columns, cards, specs), responsiveness (columns reflow or scroll cleanly on narrow viewports), interaction feedback (create, move, link/unlink), and accessibility (landmarks, labels, keyboard operation, focus visibility, live announcements) without altering the REST contract or default loopback binding at `127.0.0.1:4310`.

## Implementation Plan

### Steps

1. Redesign the document shell, inline styles, and server-rendered markup in `renderBoardHtml` inside `packages/board/src/ui.ts` into a self-contained dashboard document.
   Done when: `renderBoardHtml()` returns a viewport-aware HTML page with a header, summary statistics region, responsive board columns, specs panel, inline `<style>` and `<script>`, no external URLs or asset links, and SSR-escaped column, card, spec, and link content that retains the existing test anchors (`create-card-form`, `Create card`, `move-card-form`, `Move`, column `data-status`, `.spec-link`).
2. Rework the inline `CLIENT_JS` in `packages/board/src/ui.ts` to load `/api/columns`, `/api/cards`, `/api/specs`, and per-card `/api/cards/:id/links`, compute summary counts, and render columns, cards, badges, and specs with safe DOM creation (`createElement`, `textContent`).
   Done when: the client script uses no raw `innerHTML` assignment with fetched data, preserves API-provided column and card order, excludes archived cards from active columns, and handles non-OK JSON error responses by reading the `{ error }` body.
3. Upgrade dashboard interactions in `CLIENT_JS` and the server-rendered forms: accessible create-card form with status, kind, and priority controls; per-card move form calling `POST /api/cards/:id/move`; per-card spec link form calling `POST /api/cards/:id/links` and unlink buttons calling `DELETE /api/cards/:id/links/:specSlug`; status feedback through an ARIA live region.
   Done when: create resets and refreshes on success, move and link/unlink refresh on success, failed requests surface the API error message while preserving user input, and mutating controls are disabled or guarded while loading or in flight.
4. Add explicit loading, empty, and error states plus responsive and accessibility styling in `packages/board/src/ui.ts`: loading indicator with `aria-busy`, per-column empty-state placeholders, initial-load error panel with a retry control, semantic landmarks and heading levels, labeled controls, `:focus-visible` outlines, sufficient contrast, non-color-only priority/kind labels, and narrow-viewport column reflow or horizontal scrolling without page-level horizontal overflow.
   Done when: empty, loading, failure, and retry paths are rendered and announced accessibly, and CSS media queries adapt the dashboard at narrow widths.
5. Verify `packages/board/src/server.ts` and `packages/board/src/index.ts` need no behavioral change: `GET /` still responds `200 text/html; charset=utf-8` via `renderBoardHtml({ board })`, `/api/*` routes and status codes are untouched, `DEFAULT_BOARD_HOST` stays `127.0.0.1`, `DEFAULT_BOARD_PORT` stays `4310`, and `packages/board/package.json` adds no dependency.
   Done when: a diff review confirms only UI implementation and tests changed and existing REST/CLI/UI suites still pass.
6. Extend `packages/board/test/server.test.ts` and add `packages/board/test/ui.test.ts` to assert dashboard structure (header, summary stats, columns, specs panel, create/move/link controls), safe escaping of untrusted card and spec strings, no external assets, responsive/accessibility markers, and preserved existing UI anchors.
   Done when: `npm run build && npm test` exits `0` with all existing and new UI assertions passing.
7. Run the authoring validator and workspace checks listed under Validation commands, and smoke-test the served dashboard at `http://127.0.0.1:4310/` after building.
   Done when: the spec validator returns `PASS`, the root build and tests exit `0`, and the served page renders the dashboard at the default loopback port.

Exact files and symbols:
- `packages/board/src/ui.ts` (`renderBoardHtml`, `escapeHtml`, `CLIENT_JS`, `BoardLikeForUi`, `RenderBoardHtmlOptions`)
- `packages/board/src/server.ts` (`createBoardServer`, `startBoardServer`, `DEFAULT_BOARD_HOST`, `DEFAULT_BOARD_PORT`; verification only, no route changes)
- `packages/board/src/index.ts` (existing `renderBoardHtml` and `escapeHtml` exports unchanged)
- `packages/board/test/server.test.ts` (existing REST/UI integration assertions extended)
- `packages/board/test/ui.test.ts` (new dashboard render and escaping unit tests)
- `packages/board/package.json` (verification only; zero new dependencies)

## Acceptance Criteria

- AC1: The `GET /` board dashboard shall be served by `renderBoardHtml` as a self-contained `200 text/html` document with inline CSS and vanilla JavaScript and no external network assets.
- AC2: The board dashboard shall display a header with the board title and summary statistics for total active cards, per-column card counts, and the number of discovered specs.
- AC3: When the viewport width is narrow, the board dashboard shall reflow its columns and cards into a responsive horizontally scrollable or stacked layout with no page-level horizontal overflow.
- AC4: When a user submits the create-card form with a title, the dashboard shall send `POST /api/cards` with the selected status, kind, and priority, reset the form on success, and refresh the board.
- AC5: If a create, move, link, or unlink request fails, then the dashboard shall show the API error message in an accessible live region without clearing the user's form input.
- AC6: When a user submits a card's move form, the dashboard shall call `POST /api/cards/:id/move` with the selected status and refresh the board on success.
- AC7: When a user links a spec on a card or unlinks a linked spec badge, the dashboard shall call the existing card link REST endpoints and refresh the board on success.
- AC8: While board data is loading from `/api/*`, the dashboard shall display a visible loading state and disable create, move, link, and unlink controls until loading completes.
- AC9: When a board column contains no active cards, the dashboard shall display an empty-state placeholder inside that column.
- AC10: If the initial `/api/*` load fails, then the dashboard shall display an accessible error message with a retry control instead of a blank or stale board.
- AC11: The board dashboard shall provide semantic landmarks and headings, labeled form controls, keyboard-operable actions, visible focus styles, and an ARIA live region for status announcements.
- AC12: The board dashboard shall escape untrusted card, link, and spec strings via `escapeHtml` in server-rendered HTML and render client-fetched strings with `textContent` or equivalent safe DOM APIs.
- AC13: The board dashboard shall keep existing `/api/*` routes, response shapes, HTTP status codes, the `127.0.0.1` default bind host, the `4310` default port, and zero runtime npm dependencies unchanged.
- AC14: When `npm run build && npm test` runs from the repository root, the board suite shall pass with UI assertions for dashboard structure, escaping, and absence of external assets.
- AC15: The board dashboard shall retain the `create-card-form`, `Create card`, `move-card-form`, `Move`, column `data-status`, and linked spec badge markers expected by existing board UI tests.

## Invariants & Edge Cases

- **Producers:** `renderBoardHtml` and `escapeHtml` in `packages/board/src/ui.ts` produce the only HTML document; all UI mutations go through existing `/api/*` endpoints handled by `createBoardServer` and `BoardService`, with no direct SQLite access or new persistence.
- **Consumers:** the browser client consumes `/api/columns`, `/api/cards`, `/api/specs`, and `/api/cards/:id/links`; existing tests and any external HTML assertions rely on preserved `create-card-form`, `Create card`, `move-card-form`, `Move`, `data-status`, and `spec-link` anchors.
- **Ordering keys:** columns follow the `/api/columns` (or `listColumns()`) order; cards within a column preserve `BoardService` ordering `(position ASC, createdAt ASC, id ASC)` and the client shall not re-sort cards.
- **Legacy data:** existing SQLite databases and `/api/*` JSON payloads remain compatible with no schema migration; archived cards are excluded from active columns while remaining available through existing API queries.
- **Multi-attempt sequences:** duplicate submissions while a request is in flight are prevented by disabling or guarding controls; a failed mutation or initial load keeps the last rendered board visible and allows retry; repeated retries or link/unlink attempts re-fetch deterministic state without corrupting data.
- **Security boundary:** all untrusted card titles, descriptions, spec slugs, spec titles, statuses, kinds, and priorities pass through `escapeHtml` server-side and safe DOM text APIs client-side; URL path segments use `encodeURIComponent`; the UI makes no external network requests and adds no authentication or binding changes.

## Notes

- Area: board-interfaces (UI surface over project-board)
- Traces to `PROJECT.PRD.md`: `## Goal`, `## Primary users`, `## Scope in/out` (In scope v1), `## Candidate capability areas` (`board-interfaces`), `## Stack`, `## Constraints`, `## Success criteria`.
- Sibling specifications: builds on delivered `00002-packages-board-sqlite-store-api-and-sdw-` and `00003-packages-board-cli-minimal-rest-api-and-`, specifically `renderBoardHtml` and the existing REST API at `GET /`.
- Uses only Node.js built-ins and inline HTML/CSS/vanilla JS; no frontend build step, bundler, or runtime dependency is added.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Heavy SPA framework, frontend bundler, or external CDN CSS/JS/fonts | Delivered board UI is a self-contained inline HTML/CSS/vanilla JS document with zero build step |
| New REST endpoints, changed JSON payloads/status codes, SQLite schema changes, or `BoardService` API changes | This specification is UI-only over the existing delivered backend contract |
| Drag-and-drop library or custom drag implementation | Keep zero dependencies and native keyboard-accessible controls; can be a future enhancement |
| Phase 2 memory/orchestrator modules, authentication, TLS, or multi-user sessions | Deferred or excluded by `PROJECT.PRD.md` and delivered spec `00003` |
| Editing or generating `.sdw/specs/*.md` content from the dashboard | Specification files remain canonical read-only inputs |
| CLI command behavior or `--json` output changes | Outside the dashboard UI surface |

## Assumptions & Open Questions
| state_persistence | Persist to .sdw/state/{runId}.state.json | Grilling decision confirmed | y |


| Assumption | Chosen default | Rationale | Confirmed |
|------------|----------------|-----------|-----------|
| Visual style and theme | Clean light dashboard using CSS custom properties, system font stack, neutral palette, and inline text/SVG indicators with no CDN assets | Default proposal pending maintainer confirmation; visual taste is human-owned | No |
| Responsive layout | Header with summary stat strip above a responsive CSS grid of columns that scrolls horizontally below the desktop breakpoint, with a specs panel below the board | Default proposal pending maintainer confirmation; keeps columns readable on narrow screens | No |
| Summary statistics set | Total active cards, per-column card counts, and discovered spec count | Default proposal pending maintainer confirmation; covers the most useful at-a-glance metrics without backend changes | No |
| Inline spec link/unlink controls | Include per-card link form and unlink buttons using existing REST link endpoints | Default proposal pending maintainer confirmation; improves link presentation and uses already-delivered endpoints | No |
| Archived card policy | Exclude archived cards from active columns in this UI pass and expose no archive management controls | Default proposal pending maintainer confirmation; default `GET /api/cards` already omits archived cards | No |
| Default loopback host and port | `127.0.0.1` and `4310` unchanged | Already confirmed and delivered in sibling specification `00003` | Yes (inherited from 00003) |
| Zero-dependency inline UI rendering | Single self-contained HTML document with inline CSS and vanilla JS | Already confirmed and delivered in sibling specifications `00003` and repository invariants | Yes (inherited from 00003) |

## Definition of Ready (DoR)

| Readiness Item | Requirement | Verification Method |
|----------------|-------------|---------------------|
| Specification schema | YAML frontmatter, canonical dual-layer sections, and EARS acceptance criteria valid | Run `validate_spec.cjs --mode=authoring` on this specification |
| Delivered UI baseline | `packages/board/src/ui.ts`, `server.ts`, `cli.ts`, and tests exist and current build/test pass | Run `npm run build && npm test` and inspect files |
| Open questions tracked | Visual theme, layout, summary stats, link controls, and archived policy listed as default proposals | Manual review before implementation |
| Focus check | Single area (`board-interfaces`), 15 ACs (at the <= 15 threshold) | Inspect `## Acceptance Criteria` count |

## Validation & Observation Notes

### Telemetry & Observable Signals

- `GET /` returns `200 text/html; charset=utf-8` with a self-contained document served by default at `http://127.0.0.1:4310/`.
- Dashboard shows visible loading, empty, error, and retry states and announces action outcomes in an ARIA live region.
- Existing `/api/*` JSON responses, HTTP status codes, and CLI output remain unchanged.

### Negative & Failing Test Scenarios

- A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
- Spec slugs or titles containing HTML metacharacters render escaped in badges and the specs panel.
- Invalid create, invalid move, missing status, escaping spec reference, or failed link/unlink API responses display the `{ error }` message in the live region without wiping form input or the board.
- An initial `/api/columns`, `/api/cards`, or `/api/specs` failure shows an accessible error panel with a retry control; clicking retry re-fetches and recovers.
- The `GET /` HTML response contains no `http(s)://` URLs, no `cdn` reference, no `<link href=...>`, and no `<script src=...>`.
- An empty workspace renders zero stats, per-column empty-state placeholders, and an empty specs panel without errors.

### Validation commands

- `node .agents/skills/sdw-spec/scripts/validate_spec.cjs --mode=authoring .sdw/specs/00004-create-a-beatiful-dashboard-ui-for-the-b.md`
- `npm run build && npm test`
- Manual smoke after build: run `node packages/board/dist/src/cli.js serve --workspace . --port 4310` and inspect `http://127.0.0.1:4310/`

## Memory Reconciliation

- Consulted: Product Constitution `board-interfaces` current state and the delivered `00003` refinement/implementation history messages, which confirm the inline HTML board UI served from `GET /` by `renderBoardHtml`, safe text escaping, loopback `127.0.0.1:4310` defaults, and the zero-dependency vanilla HTML/CSS/JS constraint; no stored traps, gaps, patterns, or errors matched this dashboard feature.
- Fixed by this spec: n/a because no stored traps, gaps, patterns, or errors matched this feature.
- Not fixed: n/a because no stored traps, gaps, patterns, or errors matched this feature.
```

## Already-Satisfied Advisory

Non-blocking signals that this pending specification may already be satisfied by earlier work:

- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:project-board: Product Constitution - project-board
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:project-board: 00002-packages-board-sqlite-store-api-and-sdw- packages/board SQLite store, API, and .sdw/specs bidirectional linking
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:board-interfaces: Product Constitution - board-interfaces
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:board-interfaces: 00003-packages-board-cli-minimal-rest-api-and- packages/board CLI, minimal REST API, and lightweight HTML board UI
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:area: Product Constitution - area
- **Signal (constitution-delivered-feature):** constitution-delivered-feature [.sdw/specs/constitution.md] area:area: Slug Title
