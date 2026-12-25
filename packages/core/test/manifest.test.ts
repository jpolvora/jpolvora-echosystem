import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

// AC1/AC2 read the manifest files named in the spec; AC3 exercises the
// exported ModuleRegistry. Method-name fallbacks tolerate the spec's
// register()/registerModule() and resolveStartOrder() naming variants.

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

function findRootPackageJson(): any {
  for (const dir of candidateDirs()) {
    const path = join(dir, "package.json");
    if (existsSync(path)) {
      const pkg = readJson(path);
      if (pkg.name === "jpolvora-echosystem") return pkg;
    }
  }
  assert.fail("root package.json for jpolvora-echosystem not found");
}

function findRepoRoot(): string {
  for (const dir of candidateDirs()) {
    const path = join(dir, "package.json");
    if (existsSync(path) && readJson(path).name === "jpolvora-echosystem") {
      return dir;
    }
  }
  return process.cwd();
}

function readCorePackageJson(): any {
  const path = join(findRepoRoot(), "packages/core/package.json");
  assert.ok(existsSync(path), `packages/core/package.json must exist at ${path}`);
  return readJson(path);
}

async function loadCore(): Promise<any> {
  return import("../src/index.js");
}

async function newRegistry(): Promise<any> {
  const core = await loadCore();
  assert.equal(
    typeof core.ModuleRegistry,
    "function",
    "packages/core/src/index.ts must export ModuleRegistry",
  );
  return new core.ModuleRegistry();
}

function manifest(id: string, dependencies: string[] = []): any {
  return { id, dependencies };
}

function register(registry: any, value: any): any {
  const fn = registry.register ?? registry.registerModule;
  assert.equal(
    typeof fn,
    "function",
    "ModuleRegistry must expose register() (or registerModule())",
  );
  return fn.call(registry, value);
}

function lookup(registry: any, id: string): any {
  const fn = registry.get ?? registry.lookup ?? registry.getModule ?? registry.resolve;
  if (typeof fn === "function") return fn.call(registry, id);
  if (registry.modules && typeof registry.modules.get === "function") {
    return registry.modules.get(id);
  }
  if (typeof registry.list === "function") {
    return registry.list().find((entry: any) => entry.id === id);
  }
  assert.fail("ModuleRegistry must expose a lookup (get/lookup/getModule)");
}

function idsOf(entries: any): string[] {
  return entries.map((entry: any) => (typeof entry === "string" ? entry : entry.id));
}

function startOrder(registry: any): string[] {
  const fn =
    registry.resolveStartOrder ?? registry.getStartOrder ?? registry.startOrder;
  assert.equal(typeof fn, "function", "ModuleRegistry must expose resolveStartOrder()");
  return idsOf(fn.call(registry));
}

function stopOrder(registry: any): string[] {
  const fn =
    registry.resolveStopOrder ?? registry.getStopOrder ?? registry.stopOrder;
  if (typeof fn === "function") return idsOf(fn.call(registry));
  // Spec: stop order is the exact reverse of start order.
  return [...startOrder(registry)].reverse();
}

function boardLikeGraph(registry: any): void {
  // Scrambled registration order; "board" mirrors the named downstream
  // consumer (spec 00002 packages/board) depending on the core module.
  register(registry, manifest("cli", ["board"]));
  register(registry, manifest("board", ["core"]));
  register(registry, manifest("assets", []));
  register(registry, manifest("core", []));
}

describe("AC1: monorepo root workspace configuration", () => {
  test("root package.json declares npm workspaces including packages/*", () => {
    const root = findRootPackageJson();
    assert.ok(Array.isArray(root.workspaces), "root package.json must declare workspaces array");
    assert.ok(
      root.workspaces.includes("packages/*"),
      `workspaces must include "packages/*", got ${JSON.stringify(root.workspaces)}`,
    );
  });

  test("root package.json requires Node.js >=22.20.0 in engines", () => {
    const root = findRootPackageJson();
    assert.equal(String(root.engines?.node ?? "").trim(), ">=22.20.0");
  });

  test("root stays commonjs while build/test scripts use tsc and node --test", () => {
    const root = findRootPackageJson();
    assert.equal(root.type, "commonjs");
    assert.match(String(root.scripts?.build ?? ""), /tsc\b/);
    assert.match(String(root.scripts?.test ?? ""), /node\s+--test/);
  });

  test("packages/core is a TypeScript ESM workspace package", () => {
    const core = readCorePackageJson();
    assert.equal(core.name, "@jpolvora-echosystem/core");
    assert.equal(core.type, "module");
  });
});

describe("AC2: packages/core package and public exports", () => {
  test("packages/core has zero runtime npm dependencies", () => {
    const core = readCorePackageJson();
    assert.deepEqual(core.dependencies ?? {}, {});
  });

  test("index.ts exports ModuleRegistry, EventBus, and createEventBus", async () => {
    const core = await loadCore();
    assert.equal(typeof core.ModuleRegistry, "function");
    assert.equal(typeof core.EventBus, "function");
    assert.equal(typeof core.createEventBus, "function");
  });
});

describe("AC3: ModuleRegistry stores manifests and resolves orders", () => {
  test("registered manifest is stored and preserves declared dependencies exactly", async () => {
    const registry = await newRegistry();
    register(registry, manifest("board", ["core"]));
    const stored = lookup(registry, "board");
    assert.equal(stored.id, "board");
    assert.deepEqual(stored.dependencies, ["core"]);
  });

  test("start order is deterministic topological order regardless of registration order", async () => {
    const registry = await newRegistry();
    boardLikeGraph(registry);
    assert.deepEqual(startOrder(registry), ["assets", "core", "board", "cli"]);
    // Repeated resolution is a read-only, deterministic multi-attempt.
    assert.deepEqual(startOrder(registry), ["assets", "core", "board", "cli"]);
  });

  test("stop order is the exact reverse of start order", async () => {
    const registry = await newRegistry();
    boardLikeGraph(registry);
    assert.deepEqual(stopOrder(registry), ["cli", "board", "core", "assets"]);
    assert.deepEqual(stopOrder(registry), [...startOrder(registry)].reverse());
  });

  test("registration treats its input as read-only (frozen manifest, no mutation)", async () => {
    const registry = await newRegistry();
    const input = manifest("frozen-core", ["core"]);
    const snapshot = JSON.parse(JSON.stringify(input));
    Object.freeze(input.dependencies);
    Object.freeze(input);
    register(registry, input);
    assert.deepEqual(JSON.parse(JSON.stringify(input)), snapshot);
    assert.deepEqual(lookup(registry, "frozen-core").dependencies, ["core"]);
  });

  test("re-registering the same id throws and does not overwrite the stored manifest", async () => {
    const registry = await newRegistry();
    register(registry, manifest("board", ["core"]));
    assert.throws(
      () => register(registry, manifest("board", ["assets"])),
      (error: any) => {
        assert.match(String(error?.message ?? error), /duplicate/i);
        assert.match(String(error?.message ?? error), /board/);
        return true;
      },
    );
    assert.deepEqual(lookup(registry, "board").dependencies, ["core"]);
  });
});

// AC4 allows rejection at registration OR at start-order resolution, so
// these helpers accept either point while pinning the exact offending id
// named in the error and the exact stored state afterwards.
function registerOrResolveThrows(registry: any): string {
  try {
    startOrder(registry);
  } catch (error: any) {
    return String(error?.message ?? error);
  }
  assert.fail("expected registration or start-order resolution to throw");
}

async function buildWith(
  entries: any[],
): Promise<{ registry: any; registerError?: string; resolutionError?: string }> {
  const registry = await newRegistry();
  let registerError: string | undefined;
  for (const entry of entries) {
    try {
      register(registry, entry);
    } catch (error: any) {
      registerError = String(error?.message ?? error);
      break;
    }
  }
  let resolutionError: string | undefined;
  if (registerError === undefined) {
    try {
      startOrder(registry);
    } catch (error: any) {
      resolutionError = String(error?.message ?? error);
    }
  }
  return { registry, registerError, resolutionError };
}

describe("AC4: duplicate, missing-dependency, and cycle rejection", () => {
  test("duplicate id rejects every repeat attempt and never overwrites the exact stored manifest", async () => {
    const registry = await newRegistry();
    register(registry, { id: "board", dependencies: ["core"], version: "1.0.0" });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      assert.throws(
        () => register(registry, { id: "board", dependencies: ["assets"], version: "2.0.0" }),
        (error: any) => {
          assert.match(String(error?.message ?? error), /duplicate/i);
          assert.match(String(error?.message ?? error), /board/);
          return true;
        },
      );
      const stored = lookup(registry, "board");
      assert.deepEqual(
        { id: stored.id, dependencies: stored.dependencies, version: stored.version },
        { id: "board", dependencies: ["core"], version: "1.0.0" },
      );
    }
  });

  test("missing dependency is rejected naming the missing module id, repeatedly, then resolves once registered", async () => {
    const { registry, registerError, resolutionError } = await buildWith([
      manifest("board", ["core-contracts-missing"]),
    ]);
    const message = registerError ?? resolutionError;
    assert.ok(message, "missing dependency must throw at registration or resolution");
    assert.match(message as string, /missing/i);
    assert.match(message as string, /core-contracts-missing/);
    assert.match(message as string, /board/);
    // Failure must be stable across repeated resolution, not corrupt state.
    assert.equal(registerOrResolveThrows(registry), registerOrResolveThrows(registry));
    // Registering the missing module turns the same graph into an exact order.
    register(registry, manifest("core-contracts-missing", []));
    assert.deepEqual(startOrder(registry), ["core-contracts-missing", "board"]);
  });

  test("missing transitive dependency names the unregistered leaf module", async () => {
    const { registerError, resolutionError } = await buildWith([
      manifest("cli", ["board"]),
      manifest("board", ["core-leaf-missing"]),
    ]);
    const message = registerError ?? resolutionError;
    assert.ok(message, "transitive missing dependency must throw");
    assert.match(message as string, /missing/i);
    assert.match(message as string, /core-leaf-missing/);
  });

  test("missing dependency declared via the sibling-spec dependsOn alias names the missing id", async () => {
    // Derived from the named downstream consumer: spec 00002 (packages/board)
    // declares its core dependency through the dependsOn alias.
    const { registerError, resolutionError } = await buildWith([
      { id: "board", dependsOn: ["core-contracts-missing"] },
    ]);
    const message = registerError ?? resolutionError;
    assert.ok(message, "missing dependsOn dependency must throw");
    assert.match(message as string, /missing/i);
    assert.match(message as string, /core-contracts-missing/);
  });

  test("two-module dependency cycle is rejected naming both cycle members", async () => {
    const { registerError, resolutionError } = await buildWith([
      manifest("alpha-mod", ["beta-mod"]),
      manifest("beta-mod", ["alpha-mod"]),
    ]);
    const message = registerError ?? resolutionError;
    assert.ok(message, "dependency cycle must throw");
    assert.match(message as string, /cycle|cyclic/i);
    assert.match(message as string, /alpha-mod/);
    assert.match(message as string, /beta-mod/);
  });

  test("three-module cycle and self-dependency are rejected naming every cycle member", async () => {
    const three = await buildWith([
      manifest("mod-a", ["mod-b"]),
      manifest("mod-b", ["mod-c"]),
      manifest("mod-c", ["mod-a"]),
    ]);
    const threeMessage = three.registerError ?? three.resolutionError;
    assert.ok(threeMessage, "three-module cycle must throw");
    assert.match(threeMessage as string, /cycle|cyclic/i);
    for (const id of ["mod-a", "mod-b", "mod-c"]) {
      assert.match(threeMessage as string, new RegExp(id));
    }

    const self = await buildWith([manifest("self-mod", ["self-mod"])]);
    const selfMessage = self.registerError ?? self.resolutionError;
    assert.ok(selfMessage, "self-dependency must throw");
    assert.match(selfMessage as string, /cycle|cyclic/i);
    assert.match(selfMessage as string, /self-mod/);
  });
});
