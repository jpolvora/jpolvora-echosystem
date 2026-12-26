import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import {
  createBoardService,
  renderBoardHtml,
  runCli,
  startBoardServer,
  type BoardService,
  type StartedBoardServer,
} from "../src/index.js";
import { DEFAULT_BOARD_HOST, DEFAULT_BOARD_PORT } from "../src/server.js";

const roots: string[] = [];
const handles: StartedBoardServer[] = [];
const services: BoardService[] = [];

after(async () => {
  for (const handle of handles) {
    try { await handle.close(); } catch { /* already closed */ }
  }
  for (const svc of services) svc.close();
  for (const dir of roots) rmSync(dir, { recursive: true, force: true });
});

interface Harness {
  workspaceRoot: string;
  dbPath: string;
  service: BoardService;
  handle: StartedBoardServer;
}

async function makeHarness(extra: { bodyLimit?: number } = {}): Promise<Harness> {
  const workspaceRoot = mkdtempSync(join(tmpdir(), "board-srv-ws-"));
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
  const dataDir = mkdtempSync(join(tmpdir(), "board-srv-data-"));
  roots.push(dataDir);
  const dbPath = join(dataDir, "board.sqlite");
  const service = createBoardService({ workspaceRoot, dbPath });
  services.push(service);
  const handle = await startBoardServer({ board: service, port: 0, bodyLimit: extra.bodyLimit });
  handles.push(handle);
  return { workspaceRoot, dbPath, service, handle };
}

async function jsonRequest(
  handle: StartedBoardServer,
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; body: any; text: string; contentType: string }> {
  const res = await fetch(`${handle.url}${path}`, init);
  const text = await res.text();
  let body: any = null;
  try { body = JSON.parse(text); } catch { body = null; }
  return { status: res.status, body, text, contentType: res.headers.get("content-type") ?? "" };
}

function postJson(data: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}

function assertErrorBody(body: any): void {
  assert.equal(typeof body?.error, "string");
  assert.ok(body.error.length > 0);
  assert.ok(!/\n\s+at\s/.test(body.error), "error must not expose a stack trace");
}

describe("AC4: startBoardServer binds loopback by default and exposes every REST endpoint", () => {
  test("health, columns, specs, and cards CRUD/move/archive/link endpoints work", async () => {
    const h = await makeHarness();
    assert.equal(h.handle.host, "127.0.0.1");
    assert.match(h.handle.url, /^http:\/\/127\.0\.0\.1:\d+$/);
    const addr = h.handle.server.address();
    assert.equal(typeof addr, "object");
    assert.equal((addr as { address: string }).address, "127.0.0.1");

    const health = await jsonRequest(h.handle, "/api/health");
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { ok: true, status: "ok" });
    assert.match(health.contentType, /application\/json/);

    const columns = await jsonRequest(h.handle, "/api/columns");
    assert.equal(columns.status, 200);
    assert.deepEqual(columns.body, ["backlog", "ready", "in_progress", "review", "done"]);

    const specs = await jsonRequest(h.handle, "/api/specs");
    assert.equal(specs.status, 200);
    assert.ok(specs.body.some((s: any) => s.slug === "00001-example-spec"));

    const created = await jsonRequest(h.handle, "/api/cards", postJson({
      title: "Rest card", description: "Via REST", kind: "issue", priority: "high",
    }));
    assert.equal(created.status, 201);
    const card = created.body;
    assert.equal(card.title, "Rest card");
    assert.equal(card.status, "backlog");

    const filtered = await jsonRequest(h.handle, "/api/cards?status=backlog&kind=issue&priority=high");
    assert.equal(filtered.status, 200);
    assert.deepEqual(filtered.body.map((c: any) => c.id), [card.id]);

    const bySpecEmpty = await jsonRequest(h.handle, "/api/cards?specSlug=00001-example-spec");
    assert.deepEqual(bySpecEmpty.body, []);

    const fetched = await jsonRequest(h.handle, `/api/cards/${card.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.id, card.id);

    const patched = await jsonRequest(h.handle, `/api/cards/${card.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Rest card updated", priority: "urgent" }),
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.title, "Rest card updated");
    assert.equal(patched.body.priority, "urgent");

    const moved = await jsonRequest(h.handle, `/api/cards/${card.id}/move`, postJson({ status: "in_progress" }));
    assert.equal(moved.status, 200);
    assert.equal(moved.body.status, "in_progress");

    const linked = await jsonRequest(h.handle, `/api/cards/${card.id}/links`, postJson({ specRef: "00001-example-spec.md" }));
    assert.equal(linked.status, 201);
    assert.equal(linked.body.specSlug, "00001-example-spec");
    assert.equal(linked.body.cardId, card.id);

    const links = await jsonRequest(h.handle, `/api/cards/${card.id}/links`);
    assert.equal(links.status, 200);
    assert.equal(links.body.length, 1);

    const bySpec = await jsonRequest(h.handle, "/api/cards?specSlug=00001-example-spec");
    assert.deepEqual(bySpec.body.map((c: any) => c.id), [card.id]);

    const unlinked = await jsonRequest(h.handle, `/api/cards/${card.id}/links/00001-example-spec`, { method: "DELETE" });
    assert.equal(unlinked.status, 200);
    assert.equal(unlinked.body.specSlug, "00001-example-spec");

    const unlinkAgain = await jsonRequest(h.handle, `/api/cards/${card.id}/links/00001-example-spec`, { method: "DELETE" });
    assert.equal(unlinkAgain.status, 404);
    assertErrorBody(unlinkAgain.body);

    const archived = await jsonRequest(h.handle, `/api/cards/${card.id}/archive`, postJson({}));
    assert.equal(archived.status, 200);
    assert.equal(archived.body.archived, true);

    const archiveAgain = await jsonRequest(h.handle, `/api/cards/${card.id}/archive`, postJson({}));
    assert.equal(archiveAgain.status, 200);
    assert.equal(archiveAgain.body.archived, true);

    const visible = await jsonRequest(h.handle, "/api/cards");
    assert.deepEqual(visible.body.map((c: any) => c.id), []);
    const withArchived = await jsonRequest(h.handle, "/api/cards?includeArchived=true");
    assert.deepEqual(withArchived.body.map((c: any) => c.id), [card.id]);

    const missing = await jsonRequest(h.handle, "/api/cards/does-not-exist");
    assert.equal(missing.status, 404);
    assertErrorBody(missing.body);
  });
});

describe("AC5/AC6: GET / returns an XSS-safe, dependency-free HTML board UI", () => {
  test("GET / is 200 text/html with columns, create/move controls, specs, and escaped card data", async () => {
    const h = await makeHarness();
    const xssTitle = "<script>alert(1)</script>";
    const created = await jsonRequest(h.handle, "/api/cards", postJson({
      title: xssTitle,
      description: '<img src=x onerror=alert(2)> & "quoted"',
    }));
    assert.equal(created.status, 201);
    const linked = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links`, postJson({ specRef: "00001-example-spec" }));
    assert.equal(linked.status, 201);

    const res = await fetch(`${h.handle.url}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /text\/html/);
    const html = await res.text();

    assert.match(html, /create-card-form/);
    assert.match(html, /Create card/);
    assert.match(html, /move-card-form/);
    assert.match(html, /Move/);
    for (const col of ["backlog", "ready", "in_progress", "review", "done"]) {
      assert.match(html, new RegExp(col));
    }
    assert.match(html, /00001-example-spec/, "linked spec badge must be displayed");

    // Untrusted strings are escaped exactly: no executable markup injection.
    assert.ok(!html.includes(xssTitle), "raw <script> title must not appear unescaped");
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(!html.includes("<img src=x onerror=alert(2)>"));
    assert.ok(html.includes("&lt;img src=x onerror=alert(2)&gt;"));
    assert.ok(html.includes("&amp;"));

    // Zero external CDN / frontend build dependencies.
    assert.ok(!/https?:\/\//.test(html), "HTML UI must not reference external URLs");
    assert.ok(!/cdn/i.test(html));
    assert.ok(!/<link\b[^>]*href=/i.test(html));
    assert.ok(!/<script\b[^>]*\bsrc=/i.test(html));

    const direct = renderBoardHtml(h.service);
    assert.ok(direct.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(!direct.includes(xssTitle));
    const empty = renderBoardHtml();
    assert.match(empty, /create-card-form/);
    assert.match(empty, /Create card/);
  });
});

describe("AC7: malformed/oversized/invalid REST requests return 4xx JSON without mutating state", () => {
  test("malformed JSON, invalid status, missing cardId, and escaping spec refs are rejected", async () => {
    const h = await makeHarness();
    const created = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Stable card" }));
    assert.equal(created.status, 201);
    const card = created.body;

    const malformed = await fetch(`${h.handle.url}/api/cards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not json",
    });
    assert.equal(malformed.status, 400);
    const malformedBody = await malformed.json();
    assertErrorBody(malformedBody);

    const badStatusCreate = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Nope", status: "bogus" }));
    assert.equal(badStatusCreate.status, 400);
    assertErrorBody(badStatusCreate.body);

    const badStatusQuery = await jsonRequest(h.handle, "/api/cards?status=bogus");
    assert.equal(badStatusQuery.status, 400);
    assertErrorBody(badStatusQuery.body);

    const badMove = await jsonRequest(h.handle, `/api/cards/${card.id}/move`, postJson({ status: "bogus" }));
    assert.equal(badMove.status, 400);
    assertErrorBody(badMove.body);

    const missingMoveStatus = await jsonRequest(h.handle, `/api/cards/${card.id}/move`, postJson({}));
    assert.equal(missingMoveStatus.status, 400);
    assertErrorBody(missingMoveStatus.body);
    assert.match(missingMoveStatus.body.error, /status is required/i);

    const missingCardMissingStatus = await jsonRequest(
      h.handle,
      "/api/cards/does-not-exist/move",
      postJson({ status: "" }),
    );
    assert.equal(missingCardMissingStatus.status, 400);
    assertErrorBody(missingCardMissingStatus.body);
    assert.match(missingCardMissingStatus.body.error, /status is required/i);

    const missingCardId = await jsonRequest(h.handle, "/api/links", postJson({ specRef: "00001-example-spec.md" }));
    assert.equal(missingCardId.status, 400);
    assert.match(missingCardId.body.error, /cardId is required/i);

    const missingSpecRef = await jsonRequest(h.handle, `/api/cards/${card.id}/links`, postJson({}));
    assert.equal(missingSpecRef.status, 400);
    assertErrorBody(missingSpecRef.body);

    const escaping = await jsonRequest(h.handle, `/api/cards/${card.id}/links`, postJson({ specRef: "../secret.md" }));
    assert.equal(escaping.status, 400);
    assertErrorBody(escaping.body);

    const links = await jsonRequest(h.handle, `/api/cards/${card.id}/links`);
    assert.deepEqual(links.body, [], "rejected links must not mutate state");

    const after = await jsonRequest(h.handle, `/api/cards/${card.id}`);
    assert.equal(after.body.title, "Stable card");
    assert.equal(after.body.status, "backlog", "invalid move must not mutate state");

    const all = await jsonRequest(h.handle, "/api/cards");
    assert.deepEqual(all.body.map((c: any) => c.id), [card.id], "rejected creates must not mutate state");

    const health = await jsonRequest(h.handle, "/api/health");
    assert.equal(health.status, 200, "server must survive rejected requests");
  });

  test("oversized body returns 413 JSON error and does not mutate state", async () => {
    const h = await makeHarness({ bodyLimit: 512 });
    const big = await fetch(`${h.handle.url}/api/cards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "x".repeat(2048) }),
    });
    assert.equal(big.status, 413);
    const bigBody = await big.json();
    assertErrorBody(bigBody);

    const all = await jsonRequest(h.handle, "/api/cards");
    assert.deepEqual(all.body, []);
    const health = await jsonRequest(h.handle, "/api/health");
    assert.equal(health.status, 200);
  });
});

describe("AC3: REST and CLI observers see each other's writes on the same DB", () => {
  test("REST-created card is listed by CLI and CLI-moved card is returned by REST", async () => {
    const h = await makeHarness();
    const created = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Shared card" }));
    assert.equal(created.status, 201);
    const card = created.body;

    const out: string[] = [];
    const err: string[] = [];
    const listCode = await runCli(
      ["list", "--json", "--workspace", h.workspaceRoot, "--db", h.dbPath],
      {
        stdout: (t: string) => { out.push(t); },
        stderr: (t: string) => { err.push(t); },
      },
    );
    assert.equal(listCode, 0, err.join(""));
    assert.ok(JSON.parse(out.join("")).some((c: any) => c.id === card.id));

    const moveOut: string[] = [];
    const moveErr: string[] = [];
    const moveCode = await runCli(
      ["move", card.id, "done", "--json", "--workspace", h.workspaceRoot, "--db", h.dbPath],
      {
        stdout: (t: string) => { moveOut.push(t); },
        stderr: (t: string) => { moveErr.push(t); },
      },
    );
    assert.equal(moveCode, 0, moveErr.join(""));

    const fetched = await jsonRequest(h.handle, `/api/cards/${card.id}`);
    assert.equal(fetched.body.status, "done");
  });
});

describe("00004 AC1/AC2/AC5: GET / serves the dashboard with exact summary counts from REST-created cards", () => {
  // Producer-derived expectations: cards are created through the named REST
  // producer (POST /api/cards on BoardService) and the harness workspace
  // contains exactly one discovered spec (00001-example-spec), so every
  // dashboard statistic below is an exact, independently known value.
  function summaryTextOf(html: string): string {
    const clean = html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ");
    const idx = clean.search(/summary|stats/i);
    assert.ok(idx >= 0, "GET / must contain a summary statistics region");
    return clean
      .slice(idx, idx + 3000)
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function assertLabelCount(text: string, labels: string[], count: number, what: string): void {
    const ok = labels.some((label) => {
      const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return (
        new RegExp(`${esc}\\D{0,24}${count}(?!\\d)`, "i").test(text) ||
        new RegExp(`(?<!\\d)${count}\\D{0,24}${esc}`, "i").test(text)
      );
    });
    assert.ok(ok, `${what} must show exact count ${count} next to [${labels.join(" | ")}]; summary text was: ${text}`);
  }

  test("GET / is 200 text/html; charset=utf-8 with header, exact stats, viewport, inline-only assets, and a live region", async () => {
    const h = await makeHarness();
    for (const [title, status] of [
      ["Dashboard alpha", "backlog"],
      ["Dashboard beta", "backlog"],
      ["Dashboard gamma", "done"],
    ] as const) {
      const created = await jsonRequest(h.handle, "/api/cards", postJson({ title, status }));
      assert.equal(created.status, 201);
    }

    const res = await fetch(`${h.handle.url}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /text\/html;\s*charset=utf-8/i);
    const html = await res.text();

    assert.match(html.trimStart(), /^<!doctype html>/i);
    assert.match(
      html,
      /<meta\b[^>]*\bname\s*=\s*["']viewport["'][^>]*\bcontent\s*=\s*["'][^"']*width\s*=\s*device-width/i,
      "dashboard must be viewport-aware",
    );
    assert.match(html, /<style\b[^>]*>[\s\S]*?\{[\s\S]*?<\/style>/i, "inline CSS required");
    assert.match(html, /<script\b[^>]*>[\s\S]*?<\/script>/i, "inline vanilla JS required");
    assert.ok(!/https?:\/\//i.test(html), "no external network assets");
    assert.ok(!/<link\b/i.test(html), "no <link> external assets");
    assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(html), "no external <script src> assets");
    assert.ok(!/(?:href|src)\s*=\s*["'][^"']*\bcdn\b/i.test(html), "no CDN assets");

    const header = html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i);
    assert.ok(header, "GET / must render a <header> with the board title");
    assert.ok(
      header[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").includes("Board"),
      "header must display the board title (Board)",
    );

    const summary = summaryTextOf(html);
    assertLabelCount(summary, ["Total active cards", "Active cards", "Total cards"], 3, "total active cards");
    assertLabelCount(summary, ["backlog"], 2, "per-column count for backlog");
    assertLabelCount(summary, ["ready"], 0, "per-column count for ready");
    assertLabelCount(summary, ["in_progress"], 0, "per-column count for in_progress");
    assertLabelCount(summary, ["review"], 0, "per-column count for review");
    assertLabelCount(summary, ["done"], 1, "per-column count for done");
    assertLabelCount(summary, ["Discovered specs", "Specs discovered", "Spec count", "Specs"], 1, "discovered spec count");

    assert.match(
      html,
      /(?:aria-live\s*=\s*["'](?:polite|assertive)["']|role\s*=\s*["'](?:status|alert)["'])/i,
      "GET / must contain an accessible live region for mutation errors (AC5)",
    );
  });

  test("GET / on a fresh workspace pins empty-state stats to exact zeros (specs = the one harness spec)", async () => {
    const h = await makeHarness();
    const res = await fetch(`${h.handle.url}/`);
    assert.equal(res.status, 200);
    const html = await res.text();

    const summary = summaryTextOf(html);
    assertLabelCount(summary, ["Total active cards", "Active cards", "Total cards"], 0, "total active cards");
    for (const column of ["backlog", "ready", "in_progress", "review", "done"]) {
      assertLabelCount(summary, [column], 0, `per-column count for ${column}`);
    }
    assertLabelCount(summary, ["Discovered specs", "Specs discovered", "Spec count", "Specs"], 1, "discovered spec count");
  });
});

describe("00004 AC9/AC6/AC7: GET / served empties and move/link client calls (producer-derived)", () => {
  // Producer-derived expectations: cards and links are created through the
  // named REST producer (POST /api/cards, POST /api/cards/:id/links on
  // BoardService), so which columns are empty and which endpoints the
  // served script must call are exact, independently known values.
  const COLUMNS_00004 = ["backlog", "ready", "in_progress", "review", "done"];
  const EMPTY_STATE_TEXT_00004 = "No cards in this column yet";

  function servedColumnSections(html: string): { status: string; body: string }[] {
    const clean = html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ");
    return [...clean.matchAll(/<section\b[^>]*data-status\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/section>/gi)]
      .map((m) => ({ status: m[1], body: m[2] }));
  }

  function servedScriptOf(html: string): string {
    const match = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i);
    assert.ok(match, "GET / must serve an inline client script");
    return match[1];
  }

  test("AC9: GET / shows the exact empty-state placeholder inside each REST-empty column, and not in the populated one", async () => {
    const h = await makeHarness();
    const created = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Served backlog card", status: "backlog" }));
    assert.equal(created.status, 201);

    const res = await fetch(`${h.handle.url}/`);
    assert.equal(res.status, 200);
    const html = await res.text();

    const sections = servedColumnSections(html);
    assert.deepEqual(sections.map((s) => s.status), COLUMNS_00004);
    for (const section of sections) {
      if (section.status === "backlog") {
        assert.ok(section.body.includes("Served backlog card"), "backlog must show the REST-created card");
        assert.ok(!section.body.includes("empty-state"), "populated backlog column must not contain the empty-state placeholder");
      } else {
        assert.ok(
          section.body.includes("empty-state") && section.body.includes(EMPTY_STATE_TEXT_00004),
          `${section.status} column (no REST-created active cards) must contain the exact empty-state placeholder "${EMPTY_STATE_TEXT_00004}" inside that column`,
        );
        assert.ok(!/<li[^>]*class\s*=\s*["']card(?:["'\s]|$)/.test(section.body), `${section.status} column must not contain a card element`);
      }
    }
  });

  test("AC6/AC7: served GET / script posts move/link and deletes links with form-selected values, refreshing after each", async () => {
    const h = await makeHarness();
    const created = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Served move card", status: "backlog" }));
    assert.equal(created.status, 201);
    const linked = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links`, postJson({ specRef: "00001-example-spec" }));
    assert.equal(linked.status, 201);

    const res = await fetch(`${h.handle.url}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    const script = servedScriptOf(html);

    const moveIdx = script.search(/\/move["'`]/);
    assert.ok(moveIdx >= 0, "served script must call the move endpoint");
    const moveSegment = script.slice(Math.max(0, moveIdx - 900), moveIdx + 1800);
    assert.match(moveSegment, /method\s*:\s*["']POST["']/, "served move request must use POST");
    assert.ok(
      /status\s*:\s*[\w.$[\]"']+\.value/.test(moveSegment),
      "served move payload must send the selected status (status: <select>.value)",
    );
    assert.ok(/\bload\s*\(/.test(script.slice(moveIdx, moveIdx + 1200)), "served move must refresh the board after success");

    const linkIdxs = [...script.matchAll(/\/links["'`]/g)].map((m) => m.index);
    const linkIdx = linkIdxs.find((idx) => /method\s*:\s*["']POST["']/.test(script.slice(idx, idx + 500)));
    assert.ok(linkIdx !== undefined, "served script must call POST /api/cards/:id/links");
    const linkSegment = script.slice(Math.max(0, linkIdx - 900), linkIdx + 1800);
    assert.ok(
      /specRef\s*:\s*[\w.$[\]"']+\.value/.test(linkSegment),
      "served link payload must send the selected specRef (specRef: <select>.value)",
    );
    assert.ok(/\bload\s*\(/.test(script.slice(linkIdx, linkIdx + 1200)), "served link must refresh the board after success");

    const deleteIdx = script.search(/DELETE/);
    assert.ok(deleteIdx >= 0, "served script must call DELETE to unlink");
    const deleteSegment = script.slice(Math.max(0, deleteIdx - 900), deleteIdx + 1800);
    assert.ok(
      /\/links\//.test(deleteSegment) && /encodeURIComponent/.test(deleteSegment),
      "served unlink must call DELETE /api/cards/:id/links/:specSlug with encoded segments",
    );
    assert.ok(/\bload\s*\(/.test(script.slice(deleteIdx, deleteIdx + 1200)), "served unlink must refresh the board after success");

    // The badge linked through REST is the unlink target in served markup.
    assert.ok(html.includes("00001-example-spec"), "GET / must display the REST-linked spec badge");
    assert.ok(html.includes("unlink-spec-button"), "GET / must render the unlink control for the linked badge");
  });
});

describe("00004 AC13: REST contract, loopback 127.0.0.1:4310 defaults, and zero runtime dependencies remain unchanged", () => {
  test("DEFAULT_BOARD_HOST/PORT stay exact 127.0.0.1 and 4310 and the server binds loopback by default", async () => {
    assert.equal(DEFAULT_BOARD_HOST, "127.0.0.1");
    assert.equal(DEFAULT_BOARD_PORT, 4310);
    const h = await makeHarness();
    assert.equal(h.handle.host, "127.0.0.1");
    const addr = h.handle.server.address();
    assert.equal(typeof addr, "object");
    assert.equal((addr as { address: string }).address, "127.0.0.1");
  });

  test("root, board, and core manifests add no external runtime npm dependencies", () => {
    interface Manifest {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      optionalDependencies?: Record<string, string>;
    }
    const rootPkg = JSON.parse(
      readFileSync(new URL("../../../../package.json", import.meta.url), "utf8"),
    ) as Manifest;
    const boardPkg = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as Manifest;
    const corePkg = JSON.parse(
      readFileSync(new URL("../../../core/package.json", import.meta.url), "utf8"),
    ) as Manifest;

    assert.deepEqual(
      Object.keys(rootPkg.dependencies ?? {}),
      [],
      "root package must declare zero runtime dependencies",
    );
    const boardRuntimeDeps = {
      ...(boardPkg.dependencies ?? {}),
      ...(boardPkg.peerDependencies ?? {}),
      ...(boardPkg.optionalDependencies ?? {}),
    };
    assert.deepEqual(
      Object.keys(boardRuntimeDeps),
      ["@jpolvora-echosystem/core"],
      "packages/board must depend only on the internal workspace core package",
    );
    const coreRuntimeDeps = {
      ...(corePkg.dependencies ?? {}),
      ...(corePkg.peerDependencies ?? {}),
      ...(corePkg.optionalDependencies ?? {}),
    };
    assert.deepEqual(
      Object.keys(coreRuntimeDeps),
      [],
      "packages/core must declare zero runtime dependencies",
    );
  });

  test("existing /api/* routes keep their status codes and JSON response shapes", async () => {
    const h = await makeHarness();

    const health = await jsonRequest(h.handle, "/api/health");
    assert.equal(health.status, 200);
    assert.match(health.contentType, /application\/json/);
    assert.deepEqual(health.body, { ok: true, status: "ok" });

    const columns = await jsonRequest(h.handle, "/api/columns");
    assert.equal(columns.status, 200);
    assert.deepEqual(columns.body, ["backlog", "ready", "in_progress", "review", "done"]);

    const specs = await jsonRequest(h.handle, "/api/specs");
    assert.equal(specs.status, 200);
    assert.equal(specs.body.length, 1);
    assert.deepEqual(
      Object.keys(specs.body[0]).sort(),
      ["absolutePath", "path", "slug", "specPath", "status", "title"],
    );

    const created = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Contract card" }));
    assert.equal(created.status, 201);
    assert.deepEqual(
      Object.keys(created.body).sort(),
      ["archived", "archivedAt", "createdAt", "description", "id", "kind", "position", "priority", "status", "title", "updatedAt"],
    );
    assert.equal(created.body.status, "backlog");
    assert.equal(created.body.kind, "issue");
    assert.equal(created.body.priority, "medium");
    assert.equal(created.body.archived, false);

    const fetched = await jsonRequest(h.handle, `/api/cards/${created.body.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.id, created.body.id);

    const patched = await jsonRequest(h.handle, `/api/cards/${created.body.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Contract card updated", priority: "urgent" }),
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.title, "Contract card updated");
    assert.equal(patched.body.priority, "urgent");

    const moved = await jsonRequest(h.handle, `/api/cards/${created.body.id}/move`, postJson({ status: "ready" }));
    assert.equal(moved.status, 200);
    assert.equal(moved.body.status, "ready");

    const linked = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links`, postJson({ specRef: "00001-example-spec" }));
    assert.equal(linked.status, 201);
    assert.equal(linked.body.cardId, created.body.id);
    assert.equal(linked.body.specSlug, "00001-example-spec");
    assert.deepEqual(
      Object.keys(linked.body).sort(),
      ["cardId", "createdAt", "path", "slug", "specPath", "specSlug", "status", "title", "updatedAt"],
    );

    const links = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links`);
    assert.equal(links.status, 200);
    assert.equal(links.body.length, 1);
    assert.equal(links.body[0].specSlug, "00001-example-spec");

    const unlinked = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links/00001-example-spec`, { method: "DELETE" });
    assert.equal(unlinked.status, 200);
    assert.equal(unlinked.body.specSlug, "00001-example-spec");
    const unlinkAgain = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links/00001-example-spec`, { method: "DELETE" });
    assert.equal(unlinkAgain.status, 404);
    assertErrorBody(unlinkAgain.body);

    const archived = await jsonRequest(h.handle, `/api/cards/${created.body.id}/archive`, postJson({}));
    assert.equal(archived.status, 200);
    assert.equal(archived.body.archived, true);
    const active = await jsonRequest(h.handle, "/api/cards");
    assert.equal(active.status, 200);
    assert.deepEqual(active.body, []);
    const withArchived = await jsonRequest(h.handle, "/api/cards?includeArchived=true");
    assert.equal(withArchived.status, 200);
    assert.deepEqual(withArchived.body.map((c: any) => c.id), [created.body.id]);

    const missing = await jsonRequest(h.handle, "/api/cards/does-not-exist");
    assert.equal(missing.status, 404);
    assertErrorBody(missing.body);
    const badCreate = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Bad card", status: "bogus" }));
    assert.equal(badCreate.status, 400);
    assertErrorBody(badCreate.body);
    const badMove = await jsonRequest(h.handle, `/api/cards/${created.body.id}/move`, postJson({}));
    assert.equal(badMove.status, 400);
    assertErrorBody(badMove.body);
    const unknownRoute = await jsonRequest(h.handle, "/api/does-not-exist");
    assert.equal(unknownRoute.status, 404);
    assertErrorBody(unknownRoute.body);

    const page = await fetch(`${h.handle.url}/`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type") ?? "", /text\/html;\s*charset=utf-8/i);
    const html = await page.text();
    assert.match(html, /^<!doctype html>/i);
    assert.match(html, /create-card-form/);
  });
});

describe("00004 AC15: served GET / retains existing UI markers through the REST producer", () => {
  test("REST-created card and REST-linked spec render the expected create/move/status/spec-link markers", async () => {
    const h = await makeHarness();
    const created = await jsonRequest(h.handle, "/api/cards", postJson({ title: "Marker card", status: "backlog" }));
    assert.equal(created.status, 201);
    const linked = await jsonRequest(h.handle, `/api/cards/${created.body.id}/links`, postJson({ specRef: "00001-example-spec" }));
    assert.equal(linked.status, 201);

    const res = await fetch(`${h.handle.url}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    const clean = html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ");

    assert.match(clean, /<form\b[^>]*\bid\s*=\s*["']create-card-form["']/);
    assert.match(clean, />\s*Create card\s*</);
    assert.match(clean, /<form\b[^>]*\bclass\s*=\s*["'][^"']*\bmove-card-form\b[^"']*["']/);
    assert.match(clean, />\s*Move\s*</);
    for (const column of ["backlog", "ready", "in_progress", "review", "done"]) {
      assert.match(clean, new RegExp(`data-status\\s*=\\s*["']${column}["']`));
    }
    assert.match(
      clean,
      /<span\b[^>]*\bclass\s*=\s*["'][^"']*\bspec-link\b[^"']*["'][^>]*>\s*00001-example-spec\s*<\/span>/,
    );
    assert.match(clean, /unlink-spec-button/);
  });
});
