import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import type {
  AdapterDescriptor,
  MemoryAdapter,
  RunnerAdapter,
} from "../src/adapters.js";
import type {
  AdapterDescriptor as IndexAdapterDescriptor,
  MemoryAdapter as IndexMemoryAdapter,
  RunnerAdapter as IndexRunnerAdapter,
} from "../src/index.js";

// AC7 pins the transport- and agent-agnostic adapter contracts declared by
// packages/core/src/adapters.ts and re-exported from index.ts. The stubs
// below are the in-memory consumers that prove the interfaces usable: they
// are annotated with the production types, so this file only compiles when
// AdapterDescriptor, MemoryAdapter (query/record), and RunnerAdapter
// (dispatch/status/cancel) exist with compatible, transport-free shapes.

function candidateDirs(): string[] {
  const starts = [process.cwd(), dirname(fileURLToPath(import.meta.url))];
  const dirs: string[] = [];
  for (const start of starts) {
    let dir = start;
    for (;;) {
      if (!dirs.includes(dir)) dirs.push(dir);
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  return dirs;
}

function readJson(path: string): any {
  return JSON.parse(readFileSync(path, "utf8"));
}

function findRepoRoot(): string {
  for (const dir of candidateDirs()) {
    const path = join(dir, "package.json");
    if (existsSync(path) && readJson(path).name === "jpolvora-echosystem") {
      return dir;
    }
  }
  assert.fail("root package.json for jpolvora-echosystem not found");
}

function readProjectFile(relativePath: string): string {
  const path = join(findRepoRoot(), relativePath);
  assert.ok(existsSync(path), `${relativePath} must exist at ${path}`);
  return readFileSync(path, "utf8");
}

function makeMemoryStub(descriptor?: AdapterDescriptor): MemoryAdapter {
  const entries: string[] = [];
  return {
    descriptor: descriptor ?? { id: "stub-memory", kind: "memory" },
    async record(entry: string): Promise<void> {
      entries.push(entry);
    },
    async query(hint: string): Promise<readonly string[]> {
      return entries.filter((entry) => entry.includes(hint));
    },
  };
}

function makeRunnerStub(descriptor?: AdapterDescriptor): RunnerAdapter {
  const states = new Map<string, string>();
  let sequence = 0;
  return {
    descriptor: descriptor ?? { id: "stub-runner", kind: "runner" },
    async dispatch(job: string): Promise<string> {
      sequence += 1;
      const id = `stub-run-${sequence}`;
      states.set(id, "queued");
      return id;
    },
    async status(runId: string): Promise<string> {
      return states.get(runId) ?? "unknown";
    },
    async cancel(runId: string): Promise<boolean> {
      const state = states.get(runId);
      if (state === undefined || state === "cancelled") return false;
      states.set(runId, "cancelled");
      return true;
    },
  };
}

describe("AC7: adapter interface declarations", () => {
  test("adapters.ts declares AdapterDescriptor, MemoryAdapter (query/record), and RunnerAdapter (dispatch/status/cancel)", () => {
    const source = readProjectFile("packages/core/src/adapters.ts");
    assert.match(source, /\binterface\s+AdapterDescriptor\b/);
    assert.match(source, /\binterface\s+MemoryAdapter\b/);
    assert.match(source, /\binterface\s+RunnerAdapter\b/);
    assert.match(source, /\bdescriptor\b/, "adapters must carry an AdapterDescriptor");
    assert.match(source, /\bid\b/, "AdapterDescriptor must identify the adapter by id");
    assert.match(source, /\bkind\b/, "AdapterDescriptor must classify the adapter by kind");
    for (const method of ["query", "record"]) {
      assert.match(source, new RegExp(`\\b${method}\\s*[(<]`), `MemoryAdapter must declare ${method}()`);
    }
    for (const method of ["dispatch", "status", "cancel"]) {
      assert.match(source, new RegExp(`\\b${method}\\s*[(<]`), `RunnerAdapter must declare ${method}()`);
    }
  });

  test("index.ts re-exports AdapterDescriptor, MemoryAdapter, and RunnerAdapter from adapters.js", () => {
    const source = readProjectFile("packages/core/src/index.ts");
    assert.match(source, /from\s+["']\.\/adapters\.js["']/);
    for (const name of ["AdapterDescriptor", "MemoryAdapter", "RunnerAdapter"]) {
      assert.match(source, new RegExp(`\\b${name}\\b`), `index.ts must re-export ${name}`);
    }
    // Compile-time pin: the index-level types are the adapters.ts types.
    const memory: IndexMemoryAdapter = makeMemoryStub();
    const runner: IndexRunnerAdapter = makeRunnerStub();
    const descriptor: IndexAdapterDescriptor = memory.descriptor;
    assert.equal(descriptor.id, "stub-memory");
    assert.equal(descriptor.kind, "memory");
    assert.equal(runner.descriptor.kind, "runner");
  });

  test("adapters.ts references no concrete LLM vendor, CLI binary, coding agent runtime, or transport", () => {
    const source = readProjectFile("packages/core/src/adapters.ts");
    const forbidden =
      /\b(opencode|cursor|anthropic|openai|claude|codex|gemini|copilot|grok|agy|chatgpt|child_process|acp|mcp|stdio|websocket|xmlhttprequest)\b|node:(http|https|net|child_process)|\b(spawn|execSync|spawnSync|fetch)\s*\(/i;
    assert.doesNotMatch(
      source,
      forbidden,
      "adapters.ts must stay free of concrete vendor, CLI, runtime, and transport references",
    );
  });
});

describe("AC7: in-memory MemoryAdapter stub contract", () => {
  test("record then query returns exactly the matching entries in record order", async () => {
    const memory: MemoryAdapter = makeMemoryStub();
    assert.deepEqual(memory.descriptor, { id: "stub-memory", kind: "memory" });

    await memory.record("trap: structuredClone isolation");
    await memory.record("decision: module order");
    await memory.record("trap: duplicate registration");

    assert.deepEqual(await memory.query("trap:"), [
      "trap: structuredClone isolation",
      "trap: duplicate registration",
    ]);
    assert.deepEqual(await memory.query("decision:"), ["decision: module order"]);
  });

  test("repeated record attempts accumulate exactly, including duplicate entries, and queries are repeatable", async () => {
    const memory = makeMemoryStub();
    await memory.record("hint-alpha");
    await memory.record("hint-beta");
    await memory.record("hint-alpha");

    assert.deepEqual(await memory.query("hint-"), [
      "hint-alpha",
      "hint-beta",
      "hint-alpha",
    ]);
    // A repeated query is a read-only multi-attempt: identical exact result.
    assert.deepEqual(await memory.query("hint-"), [
      "hint-alpha",
      "hint-beta",
      "hint-alpha",
    ]);
    assert.deepEqual(await memory.query(""), [
      "hint-alpha",
      "hint-beta",
      "hint-alpha",
    ]);
  });

  test("query with no match returns exactly [] (exact fallback), never a stale earlier result", async () => {
    const memory = makeMemoryStub();
    await memory.record("present-entry");

    assert.deepEqual(await memory.query("present-"), ["present-entry"]);
    // Failure-after-success: the next, unmatched query must fall back to
    // exactly [], not replay the previous successful result.
    assert.deepEqual(await memory.query("absent-"), []);
    assert.deepEqual(await memory.query("absent-"), []);
    // And a later record is visible to the same hint immediately.
    await memory.record("absent-entry-now");
    assert.deepEqual(await memory.query("absent-"), ["absent-entry-now"]);
  });

  test("querying an empty memory returns exactly []", async () => {
    const memory = makeMemoryStub();
    assert.deepEqual(await memory.query("anything"), []);
    assert.deepEqual(await memory.query(""), []);
  });

  test("a frozen descriptor is treated as read-only across record/query calls", async () => {
    const descriptor: AdapterDescriptor = Object.freeze({
      id: "frozen-memory",
      kind: "memory",
    });
    const memory = makeMemoryStub(descriptor);
    await memory.record("frozen-access-entry");
    assert.deepEqual(await memory.query("frozen-"), ["frozen-access-entry"]);
    assert.deepEqual(memory.descriptor, { id: "frozen-memory", kind: "memory" });
    assert.ok(Object.isFrozen(memory.descriptor));
  });
});

describe("AC7: in-memory RunnerAdapter stub contract", () => {
  test("dispatch returns distinct run ids and status reports exactly queued before any cancel", async () => {
    const runner: RunnerAdapter = makeRunnerStub();
    assert.deepEqual(runner.descriptor, { id: "stub-runner", kind: "runner" });

    const first = await runner.dispatch("job-alpha");
    const second = await runner.dispatch("job-beta");
    assert.equal(first, "stub-run-1");
    assert.equal(second, "stub-run-2");
    assert.notEqual(first, second);
    assert.equal(await runner.status(first), "queued");
    assert.equal(await runner.status(second), "queued");
  });

  test("cancel returns exactly true once, flips only that run to exactly cancelled, and repeat cancel returns exactly false", async () => {
    const runner = makeRunnerStub();
    const first = await runner.dispatch("job-alpha");
    const second = await runner.dispatch("job-beta");

    assert.equal(await runner.cancel(first), true);
    assert.equal(await runner.status(first), "cancelled");
    assert.equal(await runner.status(second), "queued");

    // Failure-after-completion analogue: cancelling an already-cancelled run
    // is an exact no-op fallback (false) and never resurrects or alters it.
    assert.equal(await runner.cancel(first), false);
    assert.equal(await runner.status(first), "cancelled");
    assert.equal(await runner.cancel(first), false);
    assert.equal(await runner.status(first), "cancelled");
    assert.equal(await runner.status(second), "queued");
  });

  test("status of an unknown run id returns exactly 'unknown' and cancel of an unknown id returns exactly false", async () => {
    const runner = makeRunnerStub();
    assert.equal(await runner.status("stub-run-999"), "unknown");
    assert.equal(await runner.cancel("stub-run-999"), false);
    assert.equal(await runner.status("stub-run-999"), "unknown");

    // Even after real runs exist, unknown ids keep the exact same fallback.
    const known = await runner.dispatch("job-alpha");
    assert.equal(await runner.status("never-dispatched"), "unknown");
    assert.equal(await runner.cancel("never-dispatched"), false);
    assert.equal(await runner.status(known), "queued");
  });

  test("a frozen descriptor is treated as read-only across dispatch/status/cancel calls", async () => {
    const descriptor: AdapterDescriptor = Object.freeze({
      id: "frozen-runner",
      kind: "runner",
    });
    const runner = makeRunnerStub(descriptor);
    const runId = await runner.dispatch("job-frozen");
    assert.equal(await runner.status(runId), "queued");
    assert.equal(await runner.cancel(runId), true);
    assert.deepEqual(runner.descriptor, { id: "frozen-runner", kind: "runner" });
    assert.ok(Object.isFrozen(runner.descriptor));
  });
});

describe("AC7: named Phase 2 consumer flow (memory hint feeds runner dispatch)", () => {
  // Derived from PROJECT.PRD.md outside this spec's own files: the Phase 2
  // memory module (sdw-memory/spec-memo adapter) supplies recorded hints and
  // the Phase 2 orchestrator dispatches work derived from them, with both
  // sides reached only through the core adapter interfaces.
  test("recorded memory hint is queried back and dispatched, then cancelled, with exact values at each step", async () => {
    const memory = makeMemoryStub();
    const runner = makeRunnerStub();

    await memory.record("bootstrap: read traps before coding spec-00001");
    await memory.record("unrelated: lunch order");
    const hints = await memory.query("bootstrap:");
    assert.deepEqual(hints, ["bootstrap: read traps before coding spec-00001"]);

    const runId = await runner.dispatch(hints[0]);
    assert.equal(runId, "stub-run-1");
    assert.equal(await runner.status(runId), "queued");
    assert.equal(await runner.cancel(runId), true);
    assert.equal(await runner.status(runId), "cancelled");

    // The memory side is unaffected by the runner lifecycle.
    assert.deepEqual(await memory.query("bootstrap:"), [
      "bootstrap: read traps before coding spec-00001",
    ]);
    assert.deepEqual(await memory.query("no-such-hint"), []);
  });
});

describe("AC8: root build and test wiring", () => {
  test("root scripts build with tsc and test with native node --test over packages/core dist tests", () => {
    const root = readJson(join(findRepoRoot(), "package.json"));
    assert.match(String(root.scripts?.build ?? ""), /tsc\b/);
    assert.match(String(root.scripts?.test ?? ""), /node\s+--test/);
    assert.match(String(root.scripts?.test ?? ""), /packages\/core\/dist\/test/);
  });

  test("packages/core test script runs node --test over its compiled dist/test suite", () => {
    const core = readJson(join(findRepoRoot(), "packages/core/package.json"));
    assert.match(String(core.scripts?.test ?? ""), /node\s+--test/);
    assert.match(String(core.scripts?.test ?? ""), /dist\/test/);
  });
});
