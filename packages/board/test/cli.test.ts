import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { createBoardService, runCli, startBoardServer } from "../src/index.js";

const roots: string[] = [];
after(() => {
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

interface Harness {
  workspaceRoot: string;
  dbPath: string;
  globalFlags: string[];
}

function makeHarness(): Harness {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "board-cli-ws-"));
  roots.push(workspaceRoot);
  const specsDir = join(workspaceRoot, ".sdw", "specs");
  mkdirSync(specsDir, { recursive: true });
  writeFileSync(
    join(specsDir, "00001-example-spec.md"),
    [
      "---",
      "slug: 00001-example-spec",
      "title: Example Spec",
      "status: ready",
      "---",
      "# Example Spec",
      "",
      "Body.",
      "",
    ].join("\n"),
  );
  const dataDir = mkdtempSync(join(tmpdir(), "board-cli-data-"));
  roots.push(dataDir);
  const dbPath = join(dataDir, "board.sqlite");
  return { workspaceRoot, dbPath, globalFlags: ["--workspace", workspaceRoot, "--db", dbPath] };
}

async function run(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(args, {
    stdout: (text: string) => { out.push(text); },
    stderr: (text: string) => { err.push(text); },
  });
  return { code, stdout: out.join(""), stderr: err.join("") };
}

function cliBinPath(): string {
  return join(dirname(fileURLToPath(import.meta.url)), "../src/cli.js");
}

function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

describe("AC1: CLI commands delegate to BoardService and exit 0 on success", () => {
  test("create/list/show/update/move/archive/link/unlink/specs all succeed", async () => {
    const h = makeHarness();

    const created = await run([
      "create", "--title", "First card", "--description", "Desc one",
      "--kind", "issue", "--priority", "high", "--json", ...h.globalFlags,
    ]);
    assert.equal(created.code, 0, created.stderr);
    const card = JSON.parse(created.stdout);
    assert.equal(card.title, "First card");
    assert.equal(card.status, "backlog");

    const listed = await run(["list", ...h.globalFlags]);
    assert.equal(listed.code, 0, listed.stderr);
    assert.match(listed.stdout, /First card/);
    assert.match(listed.stdout, new RegExp(card.id));

    const shown = await run(["show", card.id, ...h.globalFlags]);
    assert.equal(shown.code, 0, shown.stderr);
    assert.match(shown.stdout, /First card/);
    assert.match(shown.stdout, new RegExp(card.id));

    const updated = await run(["update", card.id, "--title", "Renamed card", "--priority", "urgent", "--json", ...h.globalFlags]);
    assert.equal(updated.code, 0, updated.stderr);
    assert.equal(JSON.parse(updated.stdout).title, "Renamed card");

    const moved = await run(["move", card.id, "ready", "--json", ...h.globalFlags]);
    assert.equal(moved.code, 0, moved.stderr);
    assert.equal(JSON.parse(moved.stdout).status, "ready");

    const specs = await run(["specs", "--json", ...h.globalFlags]);
    assert.equal(specs.code, 0, specs.stderr);
    assert.ok(JSON.parse(specs.stdout).some((s: any) => s.slug === "00001-example-spec"));

    const linked = await run(["link", card.id, "00001-example-spec.md", "--json", ...h.globalFlags]);
    assert.equal(linked.code, 0, linked.stderr);
    assert.equal(JSON.parse(linked.stdout).specSlug, "00001-example-spec");

    const shownLinked = await run(["show", card.id, ...h.globalFlags]);
    assert.match(shownLinked.stdout, /00001-example-spec/);

    const unlinked = await run(["unlink", card.id, "00001-example-spec", "--json", ...h.globalFlags]);
    assert.equal(unlinked.code, 0, unlinked.stderr);
    assert.equal(JSON.parse(unlinked.stdout).specSlug, "00001-example-spec");

    const relinked = await run(["link", card.id, "00001-example-spec", ...h.globalFlags]);
    assert.equal(relinked.code, 0, relinked.stderr);

    const archived = await run(["archive", card.id, "--json", ...h.globalFlags]);
    assert.equal(archived.code, 0, archived.stderr);
    assert.equal(JSON.parse(archived.stdout).archived, true);

    const listDefault = await run(["list", "--json", ...h.globalFlags]);
    assert.equal(listDefault.code, 0);
    assert.deepEqual(JSON.parse(listDefault.stdout).map((c: any) => c.id), []);

    const listArchived = await run(["list", "--include-archived", "--json", ...h.globalFlags]);
    assert.deepEqual(JSON.parse(listArchived.stdout).map((c: any) => c.id), [card.id]);
  });

  test("positional create title and `card` group word are accepted", async () => {
    const h = makeHarness();
    const created = await run(["card", "create", "Positional title", "--json", ...h.globalFlags]);
    assert.equal(created.code, 0, created.stderr);
    assert.equal(JSON.parse(created.stdout).title, "Positional title");
  });
});

describe("AC2: --json writes only valid JSON to stdout", () => {
  test("create and list --json parse cleanly with no extraneous prose", async () => {
    const h = makeHarness();
    const created = await run(["create", "--title", "Json card", "--json", ...h.globalFlags]);
    assert.equal(created.code, 0, created.stderr);
    assert.equal(created.stderr, "");
    const card = JSON.parse(created.stdout.trim());
    assert.equal(card.title, "Json card");

    const listed = await run(["list", "--json", ...h.globalFlags]);
    assert.equal(listed.code, 0);
    const cards = JSON.parse(listed.stdout.trim());
    assert.ok(Array.isArray(cards));
    assert.equal(cards[0].id, card.id);
  });
});

describe("AC8: CLI usage and validation errors write to stderr and exit 1", () => {
  test("unknown flag, missing arguments, and BoardService validation errors exit 1", async () => {
    const h = makeHarness();

    const unknown = await run(["list", "--bogus", ...h.globalFlags]);
    assert.equal(unknown.code, 1);
    assert.match(unknown.stderr, /bogus|Unknown option/i);
    assert.equal(unknown.stdout, "");

    const missingTitle = await run(["create", "--json", ...h.globalFlags]);
    assert.equal(missingTitle.code, 1);
    assert.match(missingTitle.stderr, /title is required/i);
    assert.equal(missingTitle.stdout, "");

    const missingShow = await run(["show", ...h.globalFlags]);
    assert.equal(missingShow.code, 1);
    assert.match(missingShow.stderr, /cardId is required/i);

    const badStatus = await run(["create", "--title", "X", "--status", "bogus", ...h.globalFlags]);
    assert.equal(badStatus.code, 1);
    assert.match(badStatus.stderr, /invalid status/i);

    const created = await run(["create", "--title", "Stable", "--json", ...h.globalFlags]);
    const card = JSON.parse(created.stdout);
    const badMove = await run(["move", card.id, "bogus", ...h.globalFlags]);
    assert.equal(badMove.code, 1);
    assert.match(badMove.stderr, /invalid status/i);

    const shown = await run(["show", card.id, "--json", ...h.globalFlags]);
    assert.equal(JSON.parse(shown.stdout).status, "backlog", "failed move must not mutate state");
  });

  test("bin entrypoint runs via `node dist/src/cli.js` with exit codes", async () => {
    const h = makeHarness();
    const ok = spawnSync(process.execPath, [cliBinPath(), "create", "--title", "Bin card", "--json", ...h.globalFlags], {
      encoding: "utf8",
      env: cleanEnv(),
    });
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(JSON.parse(ok.stdout).title, "Bin card");

    const bad = spawnSync(process.execPath, [cliBinPath(), "list", "--bogus", ...h.globalFlags], {
      encoding: "utf8",
      env: cleanEnv(),
    });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /bogus|Unknown option/i);
  });
});

describe("AC3: CLI and REST share the same workspace DB", () => {
  test("card created/moved via CLI is visible via REST, and vice versa", async () => {
    const h = makeHarness();
    const service = createBoardService({ workspaceRoot: h.workspaceRoot, dbPath: h.dbPath });
    const handle = await startBoardServer({ board: service, port: 0 });
    try {
      const created = await run(["create", "--title", "Cli made", "--json", ...h.globalFlags]);
      assert.equal(created.code, 0, created.stderr);
      const cliCard = JSON.parse(created.stdout);

      let res = await fetch(`${handle.url}/api/cards`);
      assert.equal(res.status, 200);
      let cards = await res.json();
      assert.ok(cards.some((c: any) => c.id === cliCard.id && c.title === "Cli made"));

      const moved = await run(["move", cliCard.id, "review", "--json", ...h.globalFlags]);
      assert.equal(moved.code, 0, moved.stderr);
      res = await fetch(`${handle.url}/api/cards`);
      cards = await res.json();
      assert.equal(cards.find((c: any) => c.id === cliCard.id).status, "review");

      res = await fetch(`${handle.url}/api/cards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Rest made" }),
      });
      assert.equal(res.status, 201);
      const restCard = await res.json();

      const listed = await run(["list", "--json", ...h.globalFlags]);
      assert.equal(listed.code, 0, listed.stderr);
      assert.ok(JSON.parse(listed.stdout).some((c: any) => c.id === restCard.id));
    } finally {
      await handle.close();
      service.close();
    }
  });
});

describe("Step 4: serve prints the listening URL and shuts down on SIGTERM", () => {
  test("serve falls back to ECHO_BOARD_HOST and ECHO_BOARD_PORT env vars", async () => {
    const h = makeHarness();
    const child = spawn(
      process.execPath,
      [cliBinPath(), "serve", ...h.globalFlags],
      {
        env: { ...cleanEnv(), ECHO_BOARD_HOST: "127.0.0.1", ECHO_BOARD_PORT: "0" },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let stdout = "";
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    const exitPromise = new Promise<number | null>((resolveExit) => {
      child.on("exit", (code) => resolveExit(code));
    });
    try {
      const url = await new Promise<string>((resolveUrl, rejectUrl) => {
        const timer = setTimeout(() => rejectUrl(new Error(`timed out waiting for serve URL; stderr=${stderr} stdout=${stdout}`)), 10000);
        child.stdout.on("data", (chunk) => {
          stdout += String(chunk);
          const match = stdout.match(/http:\/\/127\.0\.0\.1:\d+/);
          if (match) {
            clearTimeout(timer);
            resolveUrl(match[0]);
          }
        });
        child.on("exit", (code) => {
          clearTimeout(timer);
          rejectUrl(new Error(`serve exited early code=${code} stderr=${stderr}`));
        });
      });

      const health = await fetch(`${url}/api/health`);
      assert.equal(health.status, 200);
      assert.deepEqual(await health.json(), { ok: true, status: "ok" });

      child.kill("SIGTERM");
      let exitTimer: ReturnType<typeof setTimeout> | undefined;
      const code = await Promise.race([
        exitPromise,
        new Promise<null>((r) => { exitTimer = setTimeout(() => r(null), 10000); }),
      ]);
      if (exitTimer) clearTimeout(exitTimer);
      assert.equal(code, 0, `serve should exit 0 on SIGTERM; stderr=${stderr}`);
    } finally {
      if (child.exitCode === null && !child.killed) child.kill("SIGKILL");
      else if (child.exitCode === null) {
        try { child.kill("SIGKILL"); } catch { /* already exiting */ }
      }
    }
  });

  test("`serve --port 0` prints URL, serves health, exits 0 on SIGTERM", async () => {
    const h = makeHarness();
    const child = spawn(
      process.execPath,
      [cliBinPath(), "serve", "--port", "0", ...h.globalFlags],
      { env: cleanEnv(), stdio: ["ignore", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    const exitPromise = new Promise<number | null>((resolveExit) => {
      child.on("exit", (code) => resolveExit(code));
    });
    try {
      const url = await new Promise<string>((resolveUrl, rejectUrl) => {
        const timer = setTimeout(() => rejectUrl(new Error(`timed out waiting for serve URL; stderr=${stderr} stdout=${stdout}`)), 10000);
        child.stdout.on("data", (chunk) => {
          stdout += String(chunk);
          const match = stdout.match(/http:\/\/127\.0\.0\.1:\d+/);
          if (match) {
            clearTimeout(timer);
            resolveUrl(match[0]);
          }
        });
        child.on("exit", (code) => {
          clearTimeout(timer);
          rejectUrl(new Error(`serve exited early code=${code} stderr=${stderr}`));
        });
      });

      const health = await fetch(`${url}/api/health`);
      assert.equal(health.status, 200);
      assert.deepEqual(await health.json(), { ok: true, status: "ok" });

      child.kill("SIGTERM");
      let exitTimer: ReturnType<typeof setTimeout> | undefined;
      const code = await Promise.race([
        exitPromise,
        new Promise<null>((r) => { exitTimer = setTimeout(() => r(null), 10000); }),
      ]);
      if (exitTimer) clearTimeout(exitTimer);
      assert.equal(code, 0, `serve should exit 0 on SIGTERM; stderr=${stderr}`);
    } finally {
      if (child.exitCode === null && !child.killed) child.kill("SIGKILL");
      else if (child.exitCode === null) {
        try { child.kill("SIGKILL"); } catch { /* already exiting */ }
      }
    }
  });
});
