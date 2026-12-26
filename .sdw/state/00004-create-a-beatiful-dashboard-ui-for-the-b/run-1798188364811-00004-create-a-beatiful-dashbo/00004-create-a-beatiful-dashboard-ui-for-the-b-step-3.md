# Step 3 Artifact: DAG Plan

- **Specification Slug:** 00004-create-a-beatiful-dashboard-ui-for-the-b
- **Run ID:** run-1798188364811-00004-create-a-beatiful-dashbo
- **Step:** 3 (DAG Generation)
- **Status:** completed
- **Exec Mode:** sequential
- **Generated At:** 2026-12-25T08:46:12.067Z

## Complexity Analysis

- **Level:** complex
- **Acceptance Criteria Count:** 15
- **Detected Touchpoints:** cli, state, vcs, pr, ui

## Task Decomposition

| Task ID | Title | Dependencies | Covered ACs | Target Files |
|---|---|---|---|---|
| task-1-test | 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Core Logic & Foundation) | none | AC1, AC2, AC3, AC4, AC5 | `packages/board/test/server.test.ts`<br>`packages/board/test/ui.test.ts` |
| task-1-impl | 00004-create-a-beatiful-dashboard-ui-for-the-b — Core Logic & Foundation | task-1-test | AC1, AC2, AC3, AC4, AC5 | `packages/board/src/ui.ts`<br>`packages/board/src/server.ts`<br>`packages/board/src/index.ts` |
| task-2-test | 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Workflows & Integration) | task-1-impl | AC6, AC7, AC8, AC9, AC10 | inferred |
| task-2-impl | 00004-create-a-beatiful-dashboard-ui-for-the-b — Workflows & Integration | task-2-test | AC6, AC7, AC8, AC9, AC10 | `packages/board/package.json` |
| task-3-test | 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Task 3) | task-2-impl | AC11, AC12, AC13, AC14, AC15 | inferred |
| task-3-impl | 00004-create-a-beatiful-dashboard-ui-for-the-b — Task 3 | task-3-test | AC11, AC12, AC13, AC14, AC15 | `PROJECT.PRD.md` |

## Exact Files Coverage

| Path | Assigning Tasks | Status | Waiver Reason |
|---|---|---|---|
| `packages/board/src/ui.ts` | task-1-impl | assigned | - |
| `packages/board/src/server.ts` | task-1-impl | assigned | - |
| `packages/board/src/index.ts` | task-1-impl | assigned | - |
| `packages/board/test/server.test.ts` | task-1-test | assigned | - |
| `packages/board/test/ui.test.ts` | task-1-test | assigned | - |
| `packages/board/package.json` | task-2-impl | assigned | - |

## Task Context Prompts

### Context Prompt: `00004-task-1-test` — 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Core Logic & Foundation)

```markdown
You are authoring tests for Task 1 of "00004-create-a-beatiful-dashboard-ui-for-the-b". Write failing tests strictly asserting assigned acceptance criteria without modifying production code:
- AC1: The `GET /` board dashboard shall be served by `renderBoardHtml` as a self-contained `200 text/html` document with inline CSS and vanilla JavaScript and no external network assets.
- AC2: The board dashboard shall display a header with the board title and summary statistics for total active cards, per-column card counts, and the number of discovered specs.
- AC3: When the viewport width is narrow, the board dashboard shall reflow its columns and cards into a responsive horizontally scrollable or stacked layout with no page-level horizontal overflow.
- AC4: When a user submits the create-card form with a title, the dashboard shall send `POST /api/cards` with the selected status, kind, and priority, reset the form on success, and refresh the board.
- AC5: If a create, move, link, or unlink request fails, then the dashboard shall show the API error message in an accessible live region without clearing the user's form input.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
```

### Context Prompt: `00004-task-1-impl` — 00004-create-a-beatiful-dashboard-ui-for-the-b — Core Logic & Foundation

```markdown
You are implementing Task 1 for "00004-create-a-beatiful-dashboard-ui-for-the-b". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC1: The `GET /` board dashboard shall be served by `renderBoardHtml` as a self-contained `200 text/html` document with inline CSS and vanilla JavaScript and no external network assets.
- AC2: The board dashboard shall display a header with the board title and summary statistics for total active cards, per-column card counts, and the number of discovered specs.
- AC3: When the viewport width is narrow, the board dashboard shall reflow its columns and cards into a responsive horizontally scrollable or stacked layout with no page-level horizontal overflow.
- AC4: When a user submits the create-card form with a title, the dashboard shall send `POST /api/cards` with the selected status, kind, and priority, reset the form on success, and refresh the board.
- AC5: If a create, move, link, or unlink request fails, then the dashboard shall show the API error message in an accessible live region without clearing the user's form input.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
```

### Context Prompt: `00004-task-2-test` — 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Workflows & Integration)

```markdown
You are authoring tests for Task 2 of "00004-create-a-beatiful-dashboard-ui-for-the-b". Write failing tests strictly asserting assigned acceptance criteria without modifying production code:
- AC6: When a user submits a card's move form, the dashboard shall call `POST /api/cards/:id/move` with the selected status and refresh the board on success.
- AC7: When a user links a spec on a card or unlinks a linked spec badge, the dashboard shall call the existing card link REST endpoints and refresh the board on success.
- AC8: While board data is loading from `/api/*`, the dashboard shall display a visible loading state and disable create, move, link, and unlink controls until loading completes.
- AC9: When a board column contains no active cards, the dashboard shall display an empty-state placeholder inside that column.
- AC10: If the initial `/api/*` load fails, then the dashboard shall display an accessible error message with a retry control instead of a blank or stale board.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
```

### Context Prompt: `00004-task-2-impl` — 00004-create-a-beatiful-dashboard-ui-for-the-b — Workflows & Integration

```markdown
You are implementing Task 2 for "00004-create-a-beatiful-dashboard-ui-for-the-b". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC6: When a user submits a card's move form, the dashboard shall call `POST /api/cards/:id/move` with the selected status and refresh the board on success.
- AC7: When a user links a spec on a card or unlinks a linked spec badge, the dashboard shall call the existing card link REST endpoints and refresh the board on success.
- AC8: While board data is loading from `/api/*`, the dashboard shall display a visible loading state and disable create, move, link, and unlink controls until loading completes.
- AC9: When a board column contains no active cards, the dashboard shall display an empty-state placeholder inside that column.
- AC10: If the initial `/api/*` load fails, then the dashboard shall display an accessible error message with a retry control instead of a blank or stale board.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
```

### Context Prompt: `00004-task-3-test` — 00004-create-a-beatiful-dashboard-ui-for-the-b — Test Authoring (Task 3)

```markdown
You are authoring tests for Task 3 of "00004-create-a-beatiful-dashboard-ui-for-the-b". Write failing tests strictly asserting assigned acceptance criteria without modifying production code:
- AC11: The board dashboard shall provide semantic landmarks and headings, labeled form controls, keyboard-operable actions, visible focus styles, and an ARIA live region for status announcements.
- AC12: The board dashboard shall escape untrusted card, link, and spec strings via `escapeHtml` in server-rendered HTML and render client-fetched strings with `textContent` or equivalent safe DOM APIs.
- AC13: The board dashboard shall keep existing `/api/*` routes, response shapes, HTTP status codes, the `127.0.0.1` default bind host, the `4310` default port, and zero runtime npm dependencies unchanged.
- AC14: When `npm run build && npm test` runs from the repository root, the board suite shall pass with UI assertions for dashboard structure, escaping, and absence of external assets.
- AC15: The board dashboard shall retain the `create-card-form`, `Create card`, `move-card-form`, `Move`, column `data-status`, and linked spec badge markers expected by existing board UI tests.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
```

### Context Prompt: `00004-task-3-impl` — 00004-create-a-beatiful-dashboard-ui-for-the-b — Task 3

```markdown
You are implementing Task 3 for "00004-create-a-beatiful-dashboard-ui-for-the-b". Satisfy the existing test suite without modifying test files. Focus strictly on:
- AC11: The board dashboard shall provide semantic landmarks and headings, labeled form controls, keyboard-operable actions, visible focus styles, and an ARIA live region for status announcements.
- AC12: The board dashboard shall escape untrusted card, link, and spec strings via `escapeHtml` in server-rendered HTML and render client-fetched strings with `textContent` or equivalent safe DOM APIs.
- AC13: The board dashboard shall keep existing `/api/*` routes, response shapes, HTTP status codes, the `127.0.0.1` default bind host, the `4310` default port, and zero runtime npm dependencies unchanged.
- AC14: When `npm run build && npm test` runs from the repository root, the board suite shall pass with UI assertions for dashboard structure, escaping, and absence of external assets.
- AC15: The board dashboard shall retain the `create-card-form`, `Create card`, `move-card-form`, `Move`, column `data-status`, and linked spec badge markers expected by existing board UI tests.

Architectural Approach:
Goal: Upgrade the existing inline HTML board UI served at `GET /` by `packages/board` (default `http://127.0.0.1:4310/`) from a bare functional page into a polished, accessible, responsive dashboard without adding a frontend build step or runtime dependency.

Test Plan:
A card title `<script>alert(1)</script>` and description `<img src=x onerror=alert(2)> & "quoted"` render escaped in server HTML and as literal text in the DOM with no executable markup.
```


## Worktree Policy

- **Worktree policy:** effective (source=parallel-dag; root=.sdw/worktrees)
