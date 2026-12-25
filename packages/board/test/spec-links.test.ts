import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { EventBus } from "@jpolvora-echosystem/core";
import {
  createBoardService,
  discoverSpecsReadOnly,
  readSpecSummary,
  resolveSpecPath,
  type BoardService,
} from "../src/index.js";

const roots: string[] = [];
const services: BoardService[] = [];
after(() => {
  for (const svc of services) svc.close();
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

function hashFile(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function makeWorkspace(): { workspaceRoot: string; specsDir: string; specPath: string } {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "board-links-ws-"));
  roots.push(workspaceRoot);
  const specsDir = join(workspaceRoot, ".sdw", "specs");
  mkdirSync(specsDir, { recursive: true });
  const specPath = join(specsDir, "00002-alpha-spec.md");
  writeFileSync(
    specPath,
    [
      "---",
      "slug: 00002-alpha-spec",
      "title: Alpha Spec",
      "status: ready-to-implement",
      "---",
      "# Alpha Spec",
      "",
      "Alpha body.",
      "",
    ].join("\n"),
  );
  writeFileSync(join(specsDir, "plain.md"), "# Plain Heading\n\nNo frontmatter.\n");
  writeFileSync(
    join(specsDir, "index.specs.md"),
    "# Specification Index\n\n| 00002-alpha-spec | .sdw/specs/00002-alpha-spec.md |\n",
  );
  return { workspaceRoot, specsDir, specPath };
}

function makeService(workspaceRoot: string): BoardService {
  const dataDir = mkdtempSync(join(tmpdir(), "board-links-data-"));
  roots.push(dataDir);
  const service = createBoardService({ workspaceRoot, dbPath: join(dataDir, "board.sqlite"), eventBus: new EventBus() });
  services.push(service);
  return service;
}

describe("spec-links: resolveSpecPath containment", () => {
  test("resolves bare filenames, .sdw/specs paths, and absolute inside paths", () => {
    const { workspaceRoot, specsDir, specPath } = makeWorkspace();
    assert.equal(resolveSpecPath(workspaceRoot, "00002-alpha-spec.md"), specPath);
    assert.equal(resolveSpecPath(workspaceRoot, ".sdw/specs/00002-alpha-spec.md"), specPath);
    assert.equal(resolveSpecPath(workspaceRoot, specPath), specPath);
    assert.ok(resolveSpecPath(workspaceRoot, "00002-alpha-spec.md").startsWith(specsDir));
  });

  test("spec-links: resolveSpecPath rejects path traversal outside .sdw/specs/", () => {
    const { workspaceRoot } = makeWorkspace();
    for (const bad of ["../secret.md", "../../etc/passwd", ".sdw/../secret.md", "/etc/passwd"]) {
      assert.throws(
        () => resolveSpecPath(workspaceRoot, bad),
        /escape|outside|containment|traversal/i,
        `expected containment rejection for ${bad}`,
      );
    }
  });
});

describe("spec-links: readSpecSummary frontmatter (read-only)", () => {
  test("reads slug, title, and status from YAML frontmatter", () => {
    const { workspaceRoot } = makeWorkspace();
    const summary = readSpecSummary(workspaceRoot, "00002-alpha-spec.md");
    assert.equal(summary.slug, "00002-alpha-spec");
    assert.equal(summary.title, "Alpha Spec");
    assert.equal(summary.status, "ready-to-implement");
    assert.equal(summary.specPath, "00002-alpha-spec.md");
  });

  test("falls back to filename slug and heading title without frontmatter", () => {
    const { workspaceRoot } = makeWorkspace();
    const summary = readSpecSummary(workspaceRoot, "plain.md");
    assert.equal(summary.slug, "plain");
    assert.equal(summary.title, "Plain Heading");
    assert.equal(summary.status, null);
  });

  test("unknown spec file throws a not-found error", () => {
    const { workspaceRoot } = makeWorkspace();
    assert.throws(() => readSpecSummary(workspaceRoot, "ghost.md"), /not found|unknown/i);
  });
});

describe("spec-links: discoverSpecsReadOnly", () => {
  test("discovers spec files sorted, excluding the registry index", () => {
    const { workspaceRoot } = makeWorkspace();
    const discovered = discoverSpecsReadOnly(workspaceRoot);
    assert.deepEqual(
      discovered.map((s) => s.specPath),
      ["00002-alpha-spec.md", "plain.md"],
    );
    assert.deepEqual(
      discovered.map((s) => s.slug),
      ["00002-alpha-spec", "plain"],
    );
  });

  test("returns [] when .sdw/specs does not exist", () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), "board-links-empty-"));
    roots.push(workspaceRoot);
    assert.deepEqual(discoverSpecsReadOnly(workspaceRoot), []);
  });
});

describe("AC6: board module never writes under .sdw/specs/", () => {
  test("linking, querying, and discovering leave spec files byte-identical and add no files", async () => {
    const { workspaceRoot, specsDir, specPath } = makeWorkspace();
    const indexPath = join(specsDir, "index.specs.md");
    const plainPath = join(specsDir, "plain.md");
    const before = new Map([
      [specPath, hashFile(specPath)],
      [indexPath, hashFile(indexPath)],
      [plainPath, hashFile(plainPath)],
    ]);
    const listingBefore = readdirSync(specsDir).sort();

    const service = makeService(workspaceRoot);
    const card = await service.createCard({ title: "Immutability probe" });
    await service.linkSpec(card.id, "00002-alpha-spec.md");
    await service.linkSpec(card.id, ".sdw/specs/plain.md");
    service.getSpecsForCard(card.id);
    service.getCardsForSpec("00002-alpha-spec");
    service.discoverSpecs();
    discoverSpecsReadOnly(workspaceRoot);
    readSpecSummary(workspaceRoot, "00002-alpha-spec.md");
    await service.unlinkSpec(card.id, "plain.md");
    // Rejected operations must not write either.
    await assert.rejects(() => service.linkSpec(card.id, "../secret.md"));
    await assert.rejects(() => service.linkSpec(card.id, "missing.md"));

    for (const [path, hash] of before) {
      assert.equal(hashFile(path), hash, `spec file changed: ${path}`);
    }
    assert.deepEqual(readdirSync(specsDir).sort(), listingBefore, "no files may be created or removed under .sdw/specs/");
    assert.equal(readFileSync(specPath, "utf8").includes("Alpha Spec"), true);
  });
});

describe("AC5 (spec-links level): slug-only references resolve to the spec file", () => {
  test("linkSpec accepts a bare slug without the .md extension", async () => {
    const { workspaceRoot } = makeWorkspace();
    const service = makeService(workspaceRoot);
    const card = await service.createCard({ title: "Slug link" });
    const link = await service.linkSpec(card.id, "00002-alpha-spec");
    assert.equal(link.specSlug, "00002-alpha-spec");
    assert.equal(link.specPath, "00002-alpha-spec.md");
    assert.deepEqual(service.getCardsForSpec("00002-alpha-spec").map((c) => c.id), [card.id]);
  });
});
