import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, describe, test } from "node:test";
import { EventBus, ModuleRegistry } from "@jpolvora-echosystem/core";
import {
  BOARD_EVENTS,
  boardManifest,
  createBoardModule,
  createBoardService,
  type BoardService,
} from "../src/index.js";

const roots: string[] = [];
const services: BoardService[] = [];
after(() => {
  for (const svc of services) svc.close();
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

interface Harness {
  workspaceRoot: string;
  dbPath: string;
  bus: EventBus;
  events: any[];
  service: BoardService;
}

function makeHarness(): Harness {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "board-svc-ws-"));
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
  const dataDir = mkdtempSync(join(tmpdir(), "board-svc-data-"));
  roots.push(dataDir);
  const dbPath = join(dataDir, "board.sqlite");
  const bus = new EventBus();
  const events: any[] = [];
  for (const type of Object.values(BOARD_EVENTS)) {
    bus.subscribe(type, (envelope: any) => {
      events.push(envelope);
    });
  }
  const service = createBoardService({ workspaceRoot, dbPath, eventBus: bus });
  services.push(service);
  return { workspaceRoot, dbPath, bus, events, service };
}

function eventsOfType(events: any[], type: string): any[] {
  return events.filter((e) => e.type === type);
}

describe("AC3: card mutations persist with UTC timestamps, positions, and typed events", () => {
  test("createCard assigns deterministic positions and emits board.card.created after commit", async () => {
    const { service, events } = makeHarness();
    const first = await service.createCard({ title: "First", kind: "issue", priority: "high" });
    const second = await service.createCard({ title: "Second", kind: "ticket", priority: "low" });

    assert.equal(first.status, "backlog");
    assert.equal(first.position, 0);
    assert.equal(second.position, 1);
    assert.match(first.createdAt, ISO_UTC);
    assert.equal(new Date(first.createdAt).toISOString(), first.createdAt);
    assert.equal(first.createdAt, first.updatedAt);
    assert.equal(service.getCard(first.id)?.title, "First", "row must be persisted");

    const created = eventsOfType(events, "board.card.created");
    assert.equal(created.length, 2);
    assert.equal(created[0].payload.card.id, first.id);
    assert.equal(created[0].payload.card.title, "First");
    assert.equal(created[0].source, "board");
  });

  test("updateCard persists changes, refreshes updatedAt, and emits board.card.updated", async () => {
    const { service, events } = makeHarness();
    const card = await service.createCard({ title: "Draft title" });
    const updated = await service.updateCard(card.id, { title: "Final title", priority: "urgent" });
    assert.equal(updated.title, "Final title");
    assert.equal(updated.priority, "urgent");
    assert.ok(updated.updatedAt >= card.updatedAt);
    assert.equal(service.getCard(card.id)?.title, "Final title");
    assert.equal(eventsOfType(events, "board.card.updated").length, 1);
    assert.equal(eventsOfType(events, "board.card.updated")[0].payload.card.title, "Final title");

    await assert.rejects(() => service.updateCard("missing-card", { title: "x" }), /not found/i);
  });

  test("moveCard increments position in the target column and emits board.card.moved", async () => {
    const { service, events } = makeHarness();
    const a = await service.createCard({ title: "A" });
    const b = await service.createCard({ title: "B" });
    const movedA = await service.moveCard(a.id, "ready");
    assert.equal(movedA.status, "ready");
    assert.equal(movedA.position, 0);
    const movedB = await service.moveCard(b.id, "ready");
    assert.equal(movedB.position, 1);

    const movedEvents = eventsOfType(events, "board.card.moved");
    assert.equal(movedEvents.length, 2);
    assert.equal(movedEvents[0].payload.fromStatus, "backlog");
    assert.equal(movedEvents[0].payload.toStatus, "ready");
    assert.equal(service.getCard(a.id)?.status, "ready");
  });

  test("archiveCard marks archived with archivedAt and emits board.card.archived", async () => {
    const { service, events } = makeHarness();
    const card = await service.createCard({ title: "Old" });
    const archived = await service.archiveCard(card.id);
    assert.equal(archived.archived, true);
    assert.match(String(archived.archivedAt), ISO_UTC);

    assert.deepEqual(service.listCards().map((c) => c.id), [], "archived excluded by default");
    assert.deepEqual(
      service.listCards({ includeArchived: true }).map((c) => c.id),
      [card.id],
    );
    assert.equal(eventsOfType(events, "board.card.archived").length, 1);

    await assert.rejects(() => service.archiveCard("missing-card"), /not found/i);
  });
});

describe("AC4: listCards filters and deterministic ordering", () => {
  test("orders by column order, then position, then createdAt; filters apply", async () => {
    const { service } = makeHarness();
    const doneCard = await service.createCard({ title: "Done one", status: "done", kind: "task", priority: "low" });
    const backlog1 = await service.createCard({ title: "Backlog issue", kind: "issue", priority: "high" });
    const backlog2 = await service.createCard({ title: "Backlog spec", kind: "spec", priority: "medium" });
    const ready1 = await service.createCard({ title: "Ready one", status: "ready", kind: "ticket", priority: "medium" });

    assert.deepEqual(
      service.listCards().map((c) => c.id),
      [backlog1.id, backlog2.id, ready1.id, doneCard.id],
    );
    assert.deepEqual(service.listCards({ status: "backlog" }).map((c) => c.id), [backlog1.id, backlog2.id]);
    assert.deepEqual(service.listCards({ kind: "spec" }).map((c) => c.id), [backlog2.id]);
    assert.deepEqual(service.listCards({ priority: "medium" }).map((c) => c.id), [backlog2.id, ready1.id]);
    assert.deepEqual([...service.listColumns()], ["backlog", "ready", "in_progress", "review", "done"]);
  });

  test("specSlug filter returns only cards linked to that spec", async () => {
    const { service } = makeHarness();
    const linked = await service.createCard({ title: "Linked" });
    const unlinked = await service.createCard({ title: "Unlinked" });
    await service.linkSpec(linked.id, "00001-example-spec.md");
    assert.deepEqual(
      service.listCards({ specSlug: "00001-example-spec" }).map((c) => c.id),
      [linked.id],
    );
    assert.deepEqual(
      service.listCards({ specSlug: "00001-example-spec.md" }).map((c) => c.id),
      [linked.id],
    );
    assert.ok(service.listCards().some((c) => c.id === unlinked.id));
  });
});

describe("AC5/AC7: bidirectional spec linking and fail-closed rejection", () => {
  test("linkSpec is queryable from both directions and emits board.spec.linked (idempotent duplicate)", async () => {
    const { service, events } = makeHarness();
    const card = await service.createCard({ title: "Linked card" });
    const link = await service.linkSpec(card.id, "00001-example-spec.md");
    assert.equal(link.cardId, card.id);
    assert.equal(link.specSlug, "00001-example-spec");
    assert.equal(link.specPath, "00001-example-spec.md");

    const forCard = service.getSpecsForCard(card.id);
    assert.equal(forCard.length, 1);
    assert.equal(forCard[0].specSlug, "00001-example-spec");
    assert.equal(forCard[0].title, "Example Spec");

    const forSpec = service.getCardsForSpec("00001-example-spec");
    assert.deepEqual(forSpec.map((c) => c.id), [card.id]);
    // Path form also resolves to the same spec.
    assert.deepEqual(service.getCardsForSpec(".sdw/specs/00001-example-spec.md").map((c) => c.id), [card.id]);

    const linkedEvents = eventsOfType(events, "board.spec.linked");
    assert.equal(linkedEvents.length, 1);
    assert.equal(linkedEvents[0].payload.cardId, card.id);
    assert.equal(linkedEvents[0].payload.specSlug, "00001-example-spec");

    const duplicate = await service.linkSpec(card.id, "00001-example-spec");
    assert.equal(duplicate.specSlug, "00001-example-spec");
    assert.equal(eventsOfType(events, "board.spec.linked").length, 1, "duplicate link must not re-emit");
    assert.equal(service.getSpecsForCard(card.id).length, 1);
  });

  test("unlinkSpec removes the link and emits board.spec.unlinked", async () => {
    const { service, events } = makeHarness();
    const card = await service.createCard({ title: "To unlink" });
    await service.linkSpec(card.id, "00001-example-spec.md");
    const removed = await service.unlinkSpec(card.id, "00001-example-spec.md");
    assert.equal(removed?.specSlug, "00001-example-spec");
    assert.deepEqual(service.getSpecsForCard(card.id), []);
    assert.deepEqual(service.getCardsForSpec("00001-example-spec"), []);
    assert.equal(eventsOfType(events, "board.spec.unlinked").length, 1);
  });

  test("linkSpec rejects traversal, unknown specs, and missing cards with no row and no event (AC7)", async () => {
    const { service, events } = makeHarness();
    const card = await service.createCard({ title: "Victim" });
    const eventsBefore = events.length;

    await assert.rejects(
      () => service.linkSpec(card.id, "../secret.md"),
      /escape|outside|containment|traversal/i,
    );
    await assert.rejects(
      () => service.linkSpec(card.id, "../../etc/passwd"),
      /escape|outside|containment|traversal/i,
    );
    await assert.rejects(
      () => service.linkSpec(card.id, "no-such-spec.md"),
      /not found|unknown/i,
    );
    await assert.rejects(
      () => service.linkSpec("", "00001-example-spec.md"),
      /cardId|not found/i,
    );
    await assert.rejects(
      () => service.linkSpec("missing-card", "00001-example-spec.md"),
      /not found/i,
    );

    assert.deepEqual(service.getSpecsForCard(card.id), [], "no link row may be written on rejection");
    assert.equal(events.length, eventsBefore, "no event may be emitted on rejection");
  });
});

describe("AC8: moveCard rejects statuses outside the configured columns", () => {
  test("invalid status leaves the card unchanged and emits no event", async () => {
    const { service, events } = makeHarness();
    const card = await service.createCard({ title: "Stable" });
    const before = service.getCard(card.id);
    const movedBefore = eventsOfType(events, "board.card.moved").length;

    await assert.rejects(
      () => service.moveCard(card.id, "deployed"),
      /invalid status/i,
    );

    const afterCard = service.getCard(card.id);
    assert.deepEqual(afterCard, before);
    assert.equal(eventsOfType(events, "board.card.moved").length, movedBefore);
  });

  test("custom columns are honored by moveCard validation", async () => {
    const workspaceRoot = mkdtempSync(join(tmpdir(), "board-svc-ws-"));
    roots.push(workspaceRoot);
    mkdirSync(join(workspaceRoot, ".sdw", "specs"), { recursive: true });
    const dataDir = mkdtempSync(join(tmpdir(), "board-svc-data-"));
    roots.push(dataDir);
    const service = createBoardService({
      workspaceRoot,
      dbPath: join(dataDir, "board.sqlite"),
      columns: ["todo", "doing"],
    });
    services.push(service);
    const card = await service.createCard({ title: "Custom" });
    assert.equal(card.status, "todo");
    await assert.rejects(() => service.moveCard(card.id, "backlog"), /invalid status/i);
    const moved = await service.moveCard(card.id, "doing");
    assert.equal(moved.status, "doing");
  });
});

describe("AC2 (service level): reopening the same DB preserves cards and links", () => {
  test("close + recreate service on the same dbPath keeps card and spec link", async () => {
    const { workspaceRoot, dbPath, service } = makeHarness();
    const card = await service.createCard({ title: "Durable" });
    await service.linkSpec(card.id, "00001-example-spec.md");
    service.close();

    const reopened = createBoardService({ workspaceRoot, dbPath });
    services.push(reopened);
    assert.equal(reopened.getCard(card.id)?.title, "Durable");
    assert.deepEqual(reopened.getSpecsForCard(card.id).map((l) => l.specSlug), ["00001-example-spec"]);
    assert.deepEqual(reopened.getCardsForSpec("00001-example-spec").map((c) => c.id), [card.id]);
  });
});

describe("AC9: boardManifest registers cleanly with zero Phase 2 dependencies", () => {
  test("ModuleRegistry accepts boardManifest and resolves start order", async () => {
    const registry = new ModuleRegistry();
    registry.register(boardManifest);
    assert.deepEqual(registry.resolveStartOrder(), ["board"]);
    assert.equal(registry.get("board")?.id, "board");
  });

  test("createBoardModule starts and stops cleanly", async () => {
    const { workspaceRoot, dbPath } = makeHarness();
    const mod = createBoardModule({ workspaceRoot, dbPath });
    assert.equal(mod.manifest.id, "board");
    assert.deepEqual(mod.manifest.dependsOn, []);
    await mod.start();
    assert.ok(mod.service, "start() must create the board service");
    assert.deepEqual(await mod.service.createCard({ title: "Via module" }).then((c) => c.title), "Via module");
    await mod.stop();

    const registry = new ModuleRegistry();
    const registered = createBoardModule(registry, { workspaceRoot, dbPath });
    assert.deepEqual(registry.resolveStartOrder(), ["board"]);
    await registered.start();
    await registered.stop();
  });

  test("packages/board/package.json has no Phase 2 runtime dependencies", () => {
    let dir = dirname(fileURLToPath(import.meta.url));
    let pkgPath = "";
    for (;;) {
      const candidate = join(dir, "packages/board/package.json");
      if (existsSync(candidate)) {
        pkgPath = candidate;
        break;
      }
      const direct = join(dir, "package.json");
      if (existsSync(direct) && JSON.parse(readFileSync(direct, "utf8")).name === "@jpolvora-echosystem/board") {
        pkgPath = direct;
        break;
      }
      const parent = dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    assert.ok(pkgPath, "packages/board/package.json must exist");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    const deps = Object.keys(pkg.dependencies ?? {});
    assert.deepEqual(deps, ["@jpolvora-echosystem/core"]);
    assert.ok(!deps.some((d: string) => /spec-memo|orchestrator|memory|gateway/i.test(d)));
    assert.equal(pkg.type, "module");
  });
});
