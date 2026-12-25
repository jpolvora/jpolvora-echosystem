import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, parse, sep } from "node:path";
import { after, describe, test } from "node:test";
import { createBoardService, migrateBoardDb, openBoardDb, resolveBoardDbPath, resolveDefaultDbPath } from "../src/index.js";

const roots: string[] = [];
function tempRoot(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  roots.push(dir);
  return dir;
}
after(() => {
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

function isInside(parent: string, child: string): boolean {
  return child === parent || child.startsWith(parent + sep);
}

describe("AC1: default DB path is outside the workspace git repo", () => {
  test("resolveDefaultDbPath is deterministic, outside the workspace, and hashed per workspace", () => {
    const ws = tempRoot("board-db-ws-");
    const other = tempRoot("board-db-other-");
    const first = resolveDefaultDbPath(ws);
    const second = resolveDefaultDbPath(ws);
    assert.equal(first, second, "same workspace must resolve to the same path");
    assert.ok(!isInside(ws, first), `default path must be outside workspace: ${first} inside ${ws}`);
    assert.match(first, /\.sqlite$/);
    assert.match(first, /jpolvora-echosystem[/\\]boards[/\\][a-f0-9]+\.sqlite$/);
    assert.notEqual(resolveDefaultDbPath(other), first, "different workspaces must hash differently");
  });

  test("XDG_DATA_HOME env controls the default data dir", () => {
    const ws = tempRoot("board-db-ws-");
    const xdg = tempRoot("board-db-xdg-");
    const resolved = resolveDefaultDbPath(ws, undefined, { XDG_DATA_HOME: xdg });
    assert.ok(resolved.startsWith(xdg), `expected path under XDG_DATA_HOME ${xdg}, got ${resolved}`);
    assert.ok(!isInside(ws, resolved));
  });

  test("ECHO_BOARD_DB env and explicit override take precedence", () => {
    const ws = tempRoot("board-db-ws-");
    const envDb = join(tempRoot("board-db-env-"), "env.sqlite");
    assert.equal(resolveDefaultDbPath(ws, undefined, { ECHO_BOARD_DB: envDb }), envDb);
    const explicit = join(tempRoot("board-db-explicit-"), "explicit.sqlite");
    assert.equal(resolveDefaultDbPath(ws, explicit), explicit);
    assert.equal(resolveDefaultDbPath(ws, { dbPath: explicit }), explicit);
  });

  test("{projectRoot} and relative paths resolve against workspaceRoot, not cwd", () => {
    const ws = tempRoot("board-db-ws-");
    const otherCwd = tempRoot("board-db-cwd-");
    const expected = join(ws, "data", "board.sqlite");
    const prevCwd = process.cwd();
    process.chdir(otherCwd);
    try {
      assert.equal(
        resolveDefaultDbPath(ws, undefined, { ECHO_BOARD_DB: "{projectRoot}/data/board.sqlite" }),
        expected,
      );
      assert.equal(resolveDefaultDbPath(ws, "{projectRoot}/data/board.sqlite"), expected);
      assert.equal(resolveDefaultDbPath(ws, { dbPath: "{projectRoot}/data/board.sqlite" }), expected);
      assert.equal(
        resolveDefaultDbPath(ws, undefined, { ECHO_BOARD_DB: "data/board.sqlite" }),
        expected,
      );
      assert.equal(
        resolveDefaultDbPath(ws, undefined, { ECHO_BOARD_DB: "./data/board.sqlite" }),
        expected,
      );
      assert.equal(resolveBoardDbPath("{projectRoot}/data/board.sqlite", ws), expected);
      assert.equal(resolveBoardDbPath(":memory:", ws), ":memory:");
      assert.equal(resolveDefaultDbPath(ws, undefined, { ECHO_BOARD_DB: ":memory:" }), ":memory:");
      const absolute = join(otherCwd, "abs.sqlite");
      assert.equal(resolveBoardDbPath(absolute, ws), absolute);
    } finally {
      process.chdir(prevCwd);
    }
  });

  test("falls back to the OS temp directory when user-data dirs are inside the workspace", () => {
    const root = parse(process.cwd()).root;
    const resolved = resolveDefaultDbPath(root, undefined, { XDG_DATA_HOME: root });
    assert.ok(isInside(tmpdir(), resolved), `expected fallback under OS temp dir ${tmpdir()}, got ${resolved}`);
    assert.match(resolved, /jpolvora-echosystem[/\\]boards[/\\][a-f0-9]+\.sqlite$/);
  });
});

describe("AC2: openBoardDb migrations are idempotent with foreign keys on", () => {
  test("creates schema, enables foreign keys, and preserves rows across reopen", () => {
    const ws = tempRoot("board-db-ws-");
    const dbPath = join(tempRoot("board-db-data-"), "nested", "deeper", "board.sqlite");
    assert.ok(!existsSync(dbPath));

    const db = openBoardDb(dbPath);
    const fk = db.prepare("PRAGMA foreign_keys").get() as { foreign_keys: number };
    assert.equal(Number(fk.foreign_keys), 1, "foreign_keys must be enabled");

    const tables = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    ).all().map((row: any) => row.name);
    for (const expected of ["cards", "card_spec_links", "schema_migrations"]) {
      assert.ok(tables.includes(expected), `missing table ${expected}; saw ${tables.join(",")}`);
    }
    const versions = db.prepare("SELECT version FROM schema_migrations").all().map((row: any) => Number(row.version));
    assert.deepEqual(versions, [1]);

    // Migrations are idempotent on an already-migrated handle.
    migrateBoardDb(db);
    migrateBoardDb(db);

    db.prepare(
      `INSERT INTO cards (id, title, description, status, kind, priority, position, archived, archived_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`,
    ).run("card-1", "First", "", "backlog", "issue", "medium", 0, "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z");
    db.prepare(
      `INSERT INTO card_spec_links (card_id, spec_slug, spec_path, spec_title, spec_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run("card-1", "00001-example", "00001-example.md", "Example", "ready", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z");
    db.close();

    const reopened = openBoardDb(dbPath);
    const card = reopened.prepare("SELECT title, status FROM cards WHERE id = ?").get("card-1") as any;
    assert.equal(card.title, "First");
    assert.equal(card.status, "backlog");
    const link = reopened.prepare("SELECT spec_slug, spec_path FROM card_spec_links WHERE card_id = ?").get("card-1") as any;
    assert.equal(link.spec_slug, "00001-example");
    assert.equal(link.spec_path, "00001-example.md");
    const fk2 = reopened.prepare("PRAGMA foreign_keys").get() as { foreign_keys: number };
    assert.equal(Number(fk2.foreign_keys), 1);
    reopened.close();

    // Third open still idempotent and still preserves data.
    const third = openBoardDb({ dbPath });
    assert.equal((third.prepare("SELECT COUNT(*) AS n FROM cards").get() as any).n, 1);
    third.close();
  });

  test("explicit dbPath inside the workspace is allowed (only the default refuses inside paths)", () => {
    const ws = tempRoot("board-db-ws-");
    const explicit = join(ws, "board.sqlite");
    const db = openBoardDb(explicit);
    db.close();
    assert.ok(existsSync(explicit));
  });

  test("{projectRoot} and relative db paths open inside workspaceRoot from any cwd", () => {
    const ws = tempRoot("board-db-ws-");
    const otherCwd = tempRoot("board-db-cwd-");
    const expected = join(ws, "data", "board.sqlite");
    const prevCwd = process.cwd();
    process.chdir(otherCwd);
    try {
      const tokenDb = openBoardDb({ workspaceRoot: ws, dbPath: "{projectRoot}/data/board.sqlite" });
      tokenDb.close();
      assert.ok(existsSync(expected));

      const service = createBoardService({ workspaceRoot: ws, dbPath: "data/board.sqlite" });
      try {
        assert.equal(service.dbPath, expected);
      } finally {
        service.close();
      }
      assert.ok(!existsSync(join(otherCwd, "data")), "db must not be created under cwd");
    } finally {
      process.chdir(prevCwd);
    }
  });

  test("foreign key cascade removes spec links when a card row is deleted", () => {
    const dbPath = join(tempRoot("board-db-data-"), "board.sqlite");
    const db = openBoardDb(dbPath);
    db.prepare(
      `INSERT INTO cards (id, title, description, status, kind, priority, position, archived, archived_at, created_at, updated_at)
       VALUES ('c1', 'T', '', 'backlog', 'issue', 'medium', 0, 0, NULL, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
    ).run();
    db.prepare(
      `INSERT INTO card_spec_links (card_id, spec_slug, spec_path, spec_title, spec_status, created_at, updated_at)
       VALUES ('c1', 's1', 's1.md', 'S1', 'ready', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
    ).run();
    // FK enforcement: a link for a missing card must fail.
    assert.throws(
      () => db.prepare(
        `INSERT INTO card_spec_links (card_id, spec_slug, spec_path, spec_title, spec_status, created_at, updated_at)
         VALUES ('missing', 's2', 's2.md', 'S2', 'ready', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
      ).run(),
      /FOREIGN KEY|constraint/i,
    );
    db.prepare("DELETE FROM cards WHERE id = 'c1'").run();
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM card_spec_links").get() as any).n, 0);
    db.close();
  });
});
