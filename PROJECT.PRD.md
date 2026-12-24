# PROJECT.PRD — Draft

Draft updated from the `sdw-project init` guided interview. Awaiting user review and approval before breaking down into initial specifications via `sdw-spec`. No specifications or application code are implemented by `init`.

## Goal

Build `jpolvora-echosystem` as a modular monorepo composing a complete development environment (harness/orchestrator) for AI-assisted projects:

1. **Project management module (v1):** A simple issue/ticket/spec/card board that integrates flexibly with the other modules and links to `.sdw/specs/*.md`.
2. **Memory management module (Phase 2):** Agent and human memory integrated with project management and the `sdw-memory` adapter (vendoring, simplifying, or evolving `github.com/jpolvora/spec-memo`).
3. **Distributed orchestration module (Phase 2):** Orchestrating `sdw-run` spec implementation runs through a central server and paired LAN/remote worker instances that receive/dispatch jobs, execute runs, deliver work, and notify the server (incorporating `github.com/jpolvora/orchestrator`).
4. **Gateway & personal user-agent module (Future / Roadmap):** Connects external messaging channels (WhatsApp, Telegram, Slack, etc.) through channel adapters to the ecosystem modules. A lightweight personal user-facing agent with configured module context interprets natural-language requests (e.g., "start running spec-x0123"), routes them via gateway/module adapters (start orchestrator runs, query status, create issues/specs), and pushes completion/status notifications back to the user.

All modules follow `sdw-skills` rules, routes, skills, and specification standards.

**Core philosophy:** Remain strictly harness- and agent-agnostic. Everything connects through specialized adapters, and there is **no custom coding agent** on the roadmap — the ecosystem only delegates execution to existing external agents/CLIs (`opencode`, `cursor`, `agy`, `grok`, `dsh`, etc.).

## Primary users

- Solo and small-team AI-assisted developers running SDW workflows across local and LAN/remote machines.
- AI coding agents operating within those workflows (Antigravity, OpenCode, Claude Code, Cursor, Codex).

## Scope in/out

### In scope (v1)

- `npm workspaces` monorepo skeleton with TypeScript (ESM) build and native `node:test` setup.
- `packages/core`: Shared module manifest/registration contract, typed in-process event bus, and adapter-ready service interfaces.
- `packages/board`: Simple issue/spec board module backed by per-workspace SQLite storage with:
  - Programmatic TypeScript API
  - CLI interface
  - Minimal REST API
  - Lightweight HTML board UI
  - Bidirectional reference links to `.sdw/specs/*.md` (read/link only; never mutates spec prose)
  - Lifecycle events emitted through the `packages/core` event bus
- Integration with `.sdw/` and `sdw-skills` conventions (`.agents/skills/`).

### Deferred to Phase 2

- Memory management module (vendoring/simplifying/evolving `github.com/jpolvora/spec-memo` + `sdw-memory` adapter integration).
- Distributed orchestration module (incorporating `github.com/jpolvora/orchestrator` central server + paired LAN/remote workers executing `sdw-run` runs). Planned hybrid protocol: REST/WS for orchestrator ↔ worker fleet coordination (pairing, poll/claim, heartbeat, job lifecycle, git delivery) and ACP (`stdio` JSON-RPC) for worker ↔ local agent CLI delegation, with a plain CLI subprocess fallback adapter for non-ACP CLIs.

### Deferred to Future / Roadmap

- Gateway & personal user-agent module:
  - Adapter-based integrations for external messengers (WhatsApp, Telegram, Slack, and similar channels).
  - Lightweight conversational router/user agent with read/action access to configured module contexts (board, memory, orchestrator).
  - Natural-language intent routing to target modules via specialized adapters (e.g., start an `orchestrator` run such as `start running spec-x0123`, query run/board status, create issues/specs).
  - Outbound notifications for run progress, completion, failures, and approvals back to the originating messenger channel.
  - Strictly preserves the core philosophy: routes and delegates to modules/existing agents via adapters rather than introducing a heavy custom coding agent runtime.

### Out of scope

- Building a custom/proprietary coding agent or heavy LLM harness runtime (delegation to existing agents via adapters only).
- SaaS multi-tenancy, billing, or subscription management.
- Public plugin marketplace.
- Complex multi-role RBAC.
- Native mobile applications.
- Replacing git, GitHub, or Azure DevOps pull request flows.

## Candidate capability areas

- `core-contracts`: Monorepo workspace setup, module manifest/registry, typed event bus, and adapter-ready service interfaces (future REST/WS/MCP transport boundary).
- `project-board`: SQLite-backed issue/ticket/spec cards, column/status transitions, bidirectional `.sdw/specs/*.md` links, lifecycle event emission.
- `board-interfaces`: CLI, minimal REST API, and lightweight HTML board UI over the `project-board` module.
- `memory` *(Phase 2)*: Agent/human working memory (`spec-memo` evolution) and `sdw-memory` adapter integration.
- `orchestrator` *(Phase 2)*: Central server + paired LAN/remote workers dispatching and reporting `sdw-run` executions (`orchestrator` evolution).
- `gateway` *(Future / Roadmap)*: Messenger channel adapters (WhatsApp, Telegram, Slack, etc.), personal user-agent intent router across configured modules, action dispatch (start runs, query status, create issues/specs), and completion notifications.

## Stack

### Replaceable choices

- SQLite driver: `better-sqlite3` (matches `spec-memo` and `orchestrator`) vs built-in `node:sqlite`.
- Minimal REST API layer: Node.js `http` stdlib vs a lightweight HTTP library.
- Lightweight HTML board UI: static HTML/CSS/vanilla JS served by the REST server.
- CLI argument parsing: Node.js `util.parseArgs`.

### Binding contracts

- **Workspace & build:** `npm workspaces` monorepo, TypeScript (ESM), Node.js `>=22.20` LTS.
- **Testing:** Native `node:test` test runner.
- **Persistence:** SQLite per-workspace database stored outside git by default.
- **Module composition:** Shared module manifest + typed in-process event bus and service interfaces in `packages/core`, designed to stay adapter-ready so Phase 2 modules can run in-process or over REST/WS/MCP without changing `packages/board`.
- **Workflow governance:** `.sdw/` configuration, `.agents/skills/` (`sdw-skills`), and canonical Markdown specifications in `.sdw/specs/*.md`.

## Constraints

- **Harness/agent agnosticism:** Zero coupling to any single AI agent or harness; all external agent/memory/orchestration integrations sit behind specialized adapters.
- **No custom agent:** Never build an in-house coding agent runtime; delegate runs exclusively to existing external agents/CLIs through adapters (ACP where supported, subprocess fallback otherwise).
- **Data ownership & git hygiene:** Per-workspace SQLite DB lives outside the git repository by default (never committed as repo state).
- **Spec immutability from board:** `.sdw/specs/*.md` files remain the canonical git-tracked source of truth for specifications. The board links to specs bidirectionally by reference/slug/path and never overwrites specification prose.
- **Integration boundary:** `packages/board` must not hard-depend on Phase 2 memory, orchestrator, or future gateway implementations; cross-module integration goes through `packages/core` manifests, events, and service interfaces.
- **Environment alignment:** Stack aligns with existing sibling repositories (`spec-memo` on Node `>=22` + TS ESM + `better-sqlite3`; `orchestrator` on TS ESM + `better-sqlite3` + `ws`).
- **Scope discipline:** No Phase 2 vendoring of `spec-memo` or `orchestrator` during v1 implementation unless explicitly added in a future approved spec.

## Open questions

- SQLite driver preference for v1: `better-sqlite3` (native addon, proven in `spec-memo` and `orchestrator`) or built-in `node:sqlite` (zero native build)?
- Default location/env override for the outside-git workspace SQLite DB path (e.g., XDG data dir / `~/.jpolvora-echosystem/<workspace>.db` overridable via env var and CLI flag).
- Exact default board columns/statuses (e.g., `backlog`, `ready`, `in_progress`, `review`, `done`).
- Network bind default for the v1 minimal REST API + HTML UI (e.g., `127.0.0.1` loopback only with optional host flag).
- Whether `packages/board` should auto-discover specs from `.sdw/specs/index.specs.md` (read-only) when linking cards.

## Success criteria

- `npm workspaces` monorepo builds cleanly with TypeScript (ESM) on Node.js `>=22.20` and runs tests via `node:test`.
- `packages/core` exposes a module manifest/registry, typed in-process event bus, and adapter-ready service interfaces verified by unit and stub-adapter contract tests.
- `packages/board` creates, reads, updates, lists, and transitions cards across columns in an outside-git SQLite DB, links cards bidirectionally to `.sdw/specs/*.md` without mutating spec files, and emits typed lifecycle events.
- CLI, minimal REST API, and lightweight HTML board UI all operate end-to-end against the same SQLite workspace database and `packages/board` API.
- Automated `node:test` suites pass for `packages/core` and `packages/board` (including API and spec-link safety tests).
- `sdw-config check`, `sdw-doctor check`, and `sdw-project check` run clean without errors.
