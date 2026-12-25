import { createHash } from "node:crypto";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";

export interface OpenBoardDbOptions {
  dbPath?: string;
  workspaceRoot?: string;
  /** Environment map to read `ECHO_BOARD_DB` / `XDG_DATA_HOME` from. */
  env?: Record<string, string | undefined>;
}

export interface ResolveDbPathOptions {
  dbPath?: string;
  env?: Record<string, string | undefined>;
}

function isInside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel));
}

function homeDataDir(env: Record<string, string | undefined>): string {
  if (process.platform === "win32") {
    const appData = env.APPDATA;
    if (appData && isAbsolute(appData)) return appData;
    return join(homedir(), "AppData", "Local");
  }
  if (process.platform === "darwin") {
    return join(homedir(), "Library", "Application Support");
  }
  const xdg = env.XDG_DATA_HOME;
  if (xdg && isAbsolute(xdg)) return xdg;
  return join(homedir(), ".local", "share");
}

/**
 * Resolve a board DB path against `workspaceRoot` (portable resolution):
 * the `{projectRoot}` token expands to the absolute workspace root, and
 * plain relative paths (including `./data/...`) anchor to the workspace
 * root instead of the process cwd. Absolute paths are unchanged and
 * `:memory:` is preserved.
 */
export function resolveBoardDbPath(dbPath: string, workspaceRoot: string): string {
  if (dbPath === ":memory:") return dbPath;
  const absRoot = resolve(workspaceRoot);
  const expanded = dbPath.split("{projectRoot}").join(absRoot);
  return resolve(absRoot, expanded);
}

/**
 * Resolve the default outside-git SQLite path for a workspace:
 * `$XDG_DATA_HOME/jpolvora-echosystem/boards/<sha256(workspaceRoot)>.sqlite`
 * (fallback `~/.local/share/...` on Linux), overridable by an explicit
 * `override` (string path or `{ dbPath }`) or the `ECHO_BOARD_DB` env var.
 * Overrides go through {@link resolveBoardDbPath}, so `{projectRoot}/data/...`
 * and relative `data/...` paths resolve inside the workspace from any cwd.
 */
export function resolveDefaultDbPath(
  workspaceRoot: string | OpenBoardDbOptions,
  override?: string | ResolveDbPathOptions,
  env?: Record<string, string | undefined>,
): string {
  let root: string;
  let explicit: string | undefined;
  let effectiveEnv: Record<string, string | undefined>;

  if (typeof workspaceRoot === "object" && workspaceRoot !== null) {
    root = workspaceRoot.workspaceRoot ?? process.cwd();
    explicit = workspaceRoot.dbPath;
    effectiveEnv = env ?? (typeof override === "object" ? override?.env : undefined) ?? workspaceRoot.env ?? process.env;
  } else {
    root = workspaceRoot ?? process.cwd();
    effectiveEnv = env ?? (typeof override === "object" ? override?.env : undefined) ?? process.env;
    explicit = typeof override === "string" ? override : override?.dbPath;
  }

  if (explicit && explicit.trim() !== "") {
    return resolveBoardDbPath(explicit, root);
  }
  const envOverride = effectiveEnv.ECHO_BOARD_DB;
  if (envOverride && envOverride.trim() !== "") {
    return resolveBoardDbPath(envOverride, root);
  }

  const absRoot = resolve(root);
  const hash = createHash("sha256").update(absRoot).digest("hex").slice(0, 32);
  let candidate = join(homeDataDir(effectiveEnv), "jpolvora-echosystem", "boards", `${hash}.sqlite`);
  // The default path must never land inside the workspace git repo. env
  // XDG dirs pointing inside the workspace fall back to the home data dir.
  if (isInside(absRoot, candidate)) {
    candidate = join(homedir(), ".local", "share", "jpolvora-echosystem", "boards", `${hash}.sqlite`);
    if (isInside(absRoot, candidate)) {
      candidate = join(tmpdir(), "jpolvora-echosystem", "boards", `${hash}.sqlite`);
    }
  }
  return candidate;
}

export function migrateBoardDb(db: DatabaseSync): void {
  db.exec("PRAGMA foreign_keys = ON;");
  try {
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    // In-memory databases report `memory`; WAL is best-effort there.
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'issue',
      priority TEXT NOT NULL DEFAULT 'medium',
      position INTEGER NOT NULL DEFAULT 0,
      archived INTEGER NOT NULL DEFAULT 0,
      archived_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cards_status_position
      ON cards(status, position, created_at, id);
    CREATE TABLE IF NOT EXISTS card_spec_links (
      card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      spec_slug TEXT NOT NULL,
      spec_path TEXT NOT NULL,
      spec_title TEXT,
      spec_status TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (card_id, spec_slug)
    );
    CREATE INDEX IF NOT EXISTS idx_card_spec_links_slug
      ON card_spec_links(spec_slug);
    INSERT OR IGNORE INTO schema_migrations (version, applied_at)
      VALUES (1, datetime('now'));
  `);
}

/**
 * Open (creating parent directories and applying idempotent migrations) the
 * board database. Accepts a db path string, an options object, or
 * `(workspaceRoot, dbPathOrOptions)`.
 */
export function openBoardDb(
  arg?: string | OpenBoardDbOptions,
  second?: string | OpenBoardDbOptions,
): DatabaseSync {
  let dbPath: string | undefined;
  let workspaceRoot: string | undefined;
  let env: Record<string, string | undefined> | undefined;

  const apply = (value: string | OpenBoardDbOptions | undefined): void => {
    if (value === undefined) return;
    if (typeof value === "string") {
      // Disambiguate `(dbPath)`, `(workspaceRoot)`, `(dbPath, workspaceRoot)`,
      // and `(workspaceRoot, dbPath)` string forms.
      const looksDb = value === ":memory:" || /\.(sqlite|sqlite3|db)$/i.test(value);
      let isDir = false;
      try {
        isDir = existsSync(value) && statSync(value).isDirectory();
      } catch {
        isDir = false;
      }
      if (looksDb && dbPath === undefined) dbPath = value;
      else if (isDir && workspaceRoot === undefined) workspaceRoot = value;
      else if (dbPath === undefined && workspaceRoot !== undefined) dbPath = value;
      else if (workspaceRoot === undefined && dbPath !== undefined) workspaceRoot = value;
      else if (dbPath === undefined) dbPath = value;
      else workspaceRoot = value;
      return;
    }
    if (value.dbPath) dbPath = value.dbPath;
    if (value.workspaceRoot) workspaceRoot = value.workspaceRoot;
    if (value.env) env = value.env;
  };
  apply(arg);
  apply(second);

  let resolvedPath: string;
  if (dbPath !== undefined) {
    resolvedPath = resolveBoardDbPath(dbPath, workspaceRoot ?? process.cwd());
  } else {
    const root = workspaceRoot ?? process.cwd();
    resolvedPath = resolveDefaultDbPath(root, undefined, env);
    // Refuse a *default* (non-explicit) path inside the workspace repo.
    const envOverride = (env ?? process.env).ECHO_BOARD_DB;
    if (!dbPath && !envOverride && isInside(resolve(root), resolvedPath)) {
      throw new Error(
        `default board database path is inside the workspace repository: ${resolvedPath}; pass an explicit dbPath outside the workspace`,
      );
    }
  }

  if (resolvedPath !== ":memory:") {
    mkdirSync(dirname(resolvedPath), { recursive: true });
  }
  const db = new DatabaseSync(resolvedPath);
  migrateBoardDb(db);
  return db;
}
