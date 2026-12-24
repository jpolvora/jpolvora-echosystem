# jpolvora-echosystem

A modular monorepo for composing a complete development environment for AI-assisted projects — **harness- and agent-agnostic by design**.

Everything connects through specialized adapters. There is **no custom coding agent** on the roadmap: the ecosystem orchestrates and integrates existing external agents and CLIs (`opencode`, `cursor`, `agy`, `grok`, `dsh`, etc.) using [spec-driven-workflow](https://github.com/jpolvora/spec-driven-workflow) (`sdw-skills`) standards.

> **Status:** Early design / initialized. [PROJECT.PRD.md](PROJECT.PRD.md) is approved and the initial v1 specifications (`00001`–`00003`) are validated drafts. **No application code has been implemented yet.**

## Vision & Modules

The ecosystem is designed to grow as loosely coupled, flexibly composable modules:

1. **Project management (`v1` — planned)**
   A simple issue/ticket/spec/card board stored in a per-workspace SQLite database (outside git by default), with bidirectional read-only links to `.sdw/specs/*.md`, lifecycle events, a CLI (`--json` friendly), a minimal loopback REST API, and a lightweight HTML board UI.
2. **Memory management (`Phase 2` — deferred)**
   Working memory for both humans and AI agents integrated with the project board and `sdw-memory` — vendoring, simplifying, or evolving [spec-memo](https://github.com/jpolvora/spec-memo).
3. **Distributed orchestration (`Phase 2` — deferred)**
   A central server and paired LAN/remote worker instances that claim and execute `sdw-run` runs, deliver work, and report back — incorporating [orchestrator](https://github.com/jpolvora/orchestrator).
   Planned hybrid protocol: **REST/WS** for server ↔ worker coordination and **ACP** (`stdio` JSON-RPC) for worker ↔ local agent CLI delegation, with a plain CLI subprocess fallback for non-ACP CLIs.

## Core Principles

- **Adapter-first & agent-agnostic:** Zero lock-in to any single AI harness, vendor, or model.
- **No bloated in-house agent:** Delegate execution to existing CLIs/agents instead of reinventing them.
- **Specs stay canonical:** `.sdw/specs/*.md` remain git-tracked Markdown source-of-truth files; tools link to them without rewriting prose.
- **Local-first hygiene:** Mutable board state lives in per-workspace SQLite outside the git repository by default; the REST/UI server binds to `127.0.0.1` by default.
- **SDW-governed delivery:** Work moves from approved PRD → validated specs → explicit `sdw-run` execution → verified delivery.

## Planned v1 Stack

- `npm workspaces` monorepo
- TypeScript (ESM)
- Node.js `>=22.20` LTS
- Native `node:test` test runner
- SQLite per-workspace database (driver choice parked in spec `00002`: `better-sqlite3` vs `node:sqlite`)

## Repository Layout

```text
.
├── AGENTS.md                  # Instructions for AI coding agents
├── PROJECT.PRD.md             # Approved product requirements document
├── README.md                  # Human-facing overview (this file)
├── skills-lock.json           # Installed SDW skills lockfile
├── .agents/skills/            # Installed sdw-* skills + ws-memo
└── .sdw/
    ├── config.json            # SDW project configuration
    ├── config.schema.json     # Configuration schema
    └── specs/
        ├── index.specs.md     # Specification lifecycle registry
        ├── constitution/      # Product constitution areas (populated after deliveries)
        ├── 00001-*.md         # Monorepo skeleton & packages/core contracts
        ├── 00002-*.md         # packages/board SQLite store, API & spec linking
        └── 00003-*.md         # packages/board CLI, REST API & HTML board UI
```

## Current Draft Specifications (v1)

| Prefix | Title | Area | Status |
|---|---|---|---|
| `00001` | [Monorepo skeleton and packages/core module, event, and adapter contracts](.sdw/specs/00001-monorepo-skeleton-and-packages-core-modu.md) | `core-contracts` | Draft (validated) |
| `00002` | [packages/board SQLite store, API, and .sdw/specs bidirectional linking](.sdw/specs/00002-packages-board-sqlite-store-api-and-sdw-.md) | `project-board` | Draft (validated) |
| `00003` | [packages/board CLI, minimal REST API, and lightweight HTML board UI](.sdw/specs/00003-packages-board-cli-minimal-rest-api-and-.md) | `board-interfaces` | Draft (validated) |

## Getting Started (Current Checks)

Requires **Node.js `>=22.20`**. Until spec `00001` is implemented, the available commands verify the SDW workspace and specs:

```bash
# Check configuration, installed skills, and constitution status
node .agents/skills/sdw-config/scripts/sdw_config.cjs check
node .agents/skills/sdw-doctor/scripts/sdw_doctor.cjs check
node .agents/skills/sdw-project/scripts/sdw_project.cjs check

# List registered specs
node .agents/skills/sdw-spec/scripts/sdw_spec.cjs list
```

## Next Steps

1. Review and confirm the open assumptions listed in specs `00001`–`00003`.
2. Promote approved specs to `awaiting-approval` / `ready-to-implement`.
3. Execute them with `sdw-run` / `sdw-batch` when ready to implement v1.

## License

ISC
