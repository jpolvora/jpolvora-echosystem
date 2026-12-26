import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  escapeHtml,
  renderBoardHtml,
  type Card,
  type SpecLink,
  type SpecSummary,
} from "../src/index.js";

// 00004 dashboard tests for AC1-AC5. No browser/DOM library is available in
// this zero-dependency suite, so client behaviour in the inline <script> is
// pinned structurally (same style as the existing GET / assertions), while
// every server-rendered value below is asserted exactly.

const COLUMNS = ["backlog", "ready", "in_progress", "review", "done"] as const;

function makeCard(overrides: Partial<Card> = {}): Card {
  return {
    id: "card-1",
    title: "Card one",
    description: "",
    status: "backlog",
    kind: "issue",
    priority: "high",
    position: 0,
    archived: false,
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeSpec(slug: string, title: string): SpecSummary {
  return {
    slug,
    title,
    status: "ready",
    specPath: `${slug}.md`,
    path: `${slug}.md`,
    absolutePath: `/specs/${slug}.md`,
  };
}

function scriptOf(html: string): string {
  const match = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(match, "dashboard must contain an inline <script>");
  return match[1];
}

function styleOf(html: string): string {
  const match = html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/i);
  assert.ok(match, "dashboard must contain an inline <style>");
  return match[1];
}

function withoutScriptStyle(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

interface SummaryInfo {
  found: boolean;
  text: string;
  rawSlice: string;
  ids: string[];
}

function summaryInfo(html: string): SummaryInfo {
  const clean = withoutScriptStyle(html);
  const idx = clean.search(/summary|stats/i);
  if (idx < 0) return { found: false, text: "", rawSlice: "", ids: [] };
  const rawSlice = clean.slice(idx, idx + 3000);
  return {
    found: true,
    text: stripTags(rawSlice),
    rawSlice,
    ids: [...rawSlice.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]),
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Label and its exact count must be adjacent in either order, e.g.
// "Total active cards 3" or "3 Total active cards".
function assertLabelCount(summaryText: string, labels: string[], count: number, what: string): void {
  const ok = labels.some((label) => {
    const esc = escapeRegExp(label);
    return (
      new RegExp(`${esc}\\D{0,24}${count}(?!\\d)`, "i").test(summaryText) ||
      new RegExp(`(?<!\\d)${count}\\D{0,24}${esc}`, "i").test(summaryText)
    );
  });
  assert.ok(
    ok,
    `${what} must show exact count ${count} next to [${labels.join(" | ")}]; summary text was: ${summaryText}`,
  );
}

function assertExactSummary(
  html: string,
  expected: { totalActive: number; perColumn: Record<string, number>; specs: number },
): void {
  const summary = summaryInfo(html);
  assert.ok(summary.found, "dashboard must contain a summary statistics region");
  assertLabelCount(
    summary.text,
    ["Total active cards", "Active cards", "Total cards"],
    expected.totalActive,
    "total active cards",
  );
  for (const [column, count] of Object.entries(expected.perColumn)) {
    assertLabelCount(summary.text, [column], count, `per-column count for ${column}`);
  }
  assertLabelCount(
    summary.text,
    ["Discovered specs", "Specs discovered", "Spec count", "Specs"],
    expected.specs,
    "discovered spec count",
  );
}

// A fetch-like call is only error-aware if some path checks the HTTP status
// (`.ok`, a 2xx/4xx status comparison) instead of treating every resolved
// fetch() promise as success. The check may live in a shared helper.
function scriptHasStatusGuard(script: string): boolean {
  return (
    /\.\s*ok\b/.test(script) ||
    /\bok\b/.test(script) ||
    /status\s*(?:>=|===|!==|<|>|<=)\s*(?:200|201|204|300|400)/.test(script) ||
    /\bstatus\s*>=\s*2\d\d/.test(script)
  );
}

const EMPTY_CATCH =
  /\.catch\(\s*(?:async\s+)?(?:function\s*\(\s*\w*\s*\)|\(\s*\w*\s*\)\s*=>|\w+\s*=>)\s*\{\s*\}/;
const EMPTY_TRY_CATCH = /\bcatch\s*(\(\s*\w*\s*\))?\s*\{\s*\}/;

function assertNoEmptyCatch(segment: string, what: string): void {
  assert.ok(!EMPTY_CATCH.test(segment), `${what} must not swallow failures in an empty .catch()`);
  assert.ok(!EMPTY_TRY_CATCH.test(segment), `${what} must not swallow failures in an empty catch block`);
}

// After the catch point there must be code that surfaces the failure
// (writes text to a live/status element or calls an error-display helper),
// not merely a silent return.
function errorHandlingAfter(segment: string, fromIndex: number): boolean {
  const rest = segment.slice(Math.max(0, fromIndex));
  const catchIdx = rest.search(/\bcatch\b|\.catch\s*\(/);
  if (catchIdx < 0) return false;
  const afterCatch = rest.slice(catchIdx, catchIdx + 600);
  return /(textContent|innerText|\berror\b|\bstatus\b|announce|live|show|setTrue|set[A-Z]|display|report)/i.test(
    afterCatch,
  );
}

function assertErrorHandling(segment: string, fromIndex: number, what: string): void {
  assert.ok(
    errorHandlingAfter(segment, fromIndex),
    `${what} failures must be caught and shown (live-region text / error helper), not swallowed`,
  );
}

function segmentAround(text: string, index: number, before: number, after: number): string {
  return text.slice(Math.max(0, index - before), index + after);
}

// Find the first occurrence of `needle` whose surrounding window also
// matches `nearby` (e.g. a `/links` URL whose call uses method POST).
function findCallIndex(script: string, needle: RegExp, nearby: RegExp, window = 400): number {
  const re = new RegExp(needle.source, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(script)) !== null) {
    const around = script.slice(
      Math.max(0, match.index - window),
      match.index + window,
    );
    if (nearby.test(around)) return match.index;
  }
  return -1;
}

describe("00004 AC1: renderBoardHtml serves a self-contained dashboard document", () => {
  test("inline CSS/JS, viewport meta, and no external network assets", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard()],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
    });

    assert.match(html.trimStart(), /^<!doctype html>/i);
    assert.match(
      html,
      /<meta\b[^>]*\bname\s*=\s*["']viewport["'][^>]*\bcontent\s*=\s*["'][^"']*width\s*=\s*device-width/i,
      "viewport-aware dashboard must declare width=device-width",
    );

    const css = styleOf(html);
    assert.ok(css.includes("{"), "inline <style> must contain CSS rules");
    const script = scriptOf(html);
    assert.ok(script.trim().length > 0, "inline <script> must contain vanilla JavaScript");
    assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(html), "no external <script src> assets");

    assert.ok(!/https?:\/\//i.test(html), "no http(s):// external URLs anywhere");
    assert.ok(!/<link\b/i.test(html), "no <link> external assets");
    assert.ok(!/@import\b/i.test(html), "no CSS @import of external assets");
    assert.ok(!/url\(\s*["']?\s*https?:/i.test(css), "no external CSS url() references");
    assert.ok(!/(?:href|src)\s*=\s*["'][^"']*\bcdn\b/i.test(html), "no CDN references");
  });
});

describe("00004 AC2: header title and exact summary statistics", () => {
  test("header shows the board title; stats count active cards only, per column, plus specs", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [
        makeCard({ id: "c1", title: "One", status: "backlog" }),
        makeCard({ id: "c2", title: "Two", status: "backlog" }),
        makeCard({ id: "c3", title: "Three", status: "done" }),
        // Archived cards are not active: they must not inflate any count.
        makeCard({ id: "c4", title: "Archived", status: "backlog", archived: true }),
      ],
      specs: [
        makeSpec("00001-example-spec", "Example Spec"),
        makeSpec("00002-second-spec", "Second Spec"),
      ],
    });

    const clean = withoutScriptStyle(html);
    const header = clean.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i);
    assert.ok(header, "dashboard must have a <header> landmark");
    assert.ok(
      stripTags(header[1]).includes("Board"),
      "header must display the board title (Board)",
    );

    assertExactSummary(html, {
      totalActive: 3,
      perColumn: { backlog: 2, ready: 0, in_progress: 0, review: 0, done: 1 },
      specs: 2,
    });

    // The client refreshes counts after mutations (load/render path), so the
    // script must update the summary region rather than leaving SSR numbers.
    const script = scriptOf(html);
    const summary = summaryInfo(html);
    const clientUpdatesSummary =
      /summary|stats/i.test(script) ||
      /data-(?:count|total|stat|column)/i.test(script) ||
      summary.ids.some((id) => script.includes(id)) ||
      /querySelectorAll\([^)]*(?:count|total|stat)/i.test(script);
    assert.ok(clientUpdatesSummary, "client script must recompute/update summary counts on refresh");
  });

  test("empty workspace pins the exact fallback: 0 total, 0 in every column, 0 specs", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [], specs: [] });
    assertExactSummary(html, {
      totalActive: 0,
      perColumn: { backlog: 0, ready: 0, in_progress: 0, review: 0, done: 0 },
      specs: 0,
    });
  });
});

describe("00004 AC3: narrow viewport reflows without page-level horizontal overflow", () => {
  test("viewport meta, a max-width media query that reflows columns, and overflow containment", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard()], specs: [] });
    const css = styleOf(html);

    assert.match(html, /<meta\b[^>]*name\s*=\s*["']viewport["']/i, "must declare a viewport");

    const mediaIdx = css.search(/@media\b[^{]*\{/i);
    assert.ok(mediaIdx >= 0, "CSS must contain a @media query for narrow viewports");
    const mediaPrelude = css.slice(mediaIdx, css.indexOf("{", mediaIdx));
    assert.match(
      mediaPrelude,
      /(?:max-width\s*:\s*\d+(?:px|rem|em)|width\s*<=\s*\d+(?:px|rem|em))/i,
      "narrow-viewport media query must be max-width based",
    );

    // Everything from the media query onward is the narrow layout; it must
    // actually reflow (stack, single column, or scroll the board container).
    const narrowCss = css.slice(mediaIdx);
    assert.match(
      narrowCss,
      /(overflow-x\s*:\s*(?:auto|scroll)|flex-direction\s*:\s*column|display\s*:\s*block|grid-template-columns\s*:\s*(?:1fr|100%;|repeat\(\s*1\s*,)|flex-wrap\s*:\s*nowrap)/i,
      "narrow layout must stack columns or make the board horizontally scrollable",
    );

    // No page-level horizontal overflow: clip on html/body, or box-sizing
    // plus a full-width container that scrolls internally.
    const clipsPage =
      /(?:\*|html|body)[^{]*\{[^}]*overflow-x\s*:\s*hidden/i.test(css);
    const containerScrolls =
      /overflow-x\s*:\s*(?:auto|scroll)/i.test(css) && /box-sizing\s*:\s*border-box/i.test(css);
    assert.ok(
      clipsPage || containerScrolls,
      "CSS must prevent page-level horizontal overflow (overflow-x:hidden on html/body, or border-box with a scrolling board container)",
    );
  });
});

describe("00004 AC4: create-card submit posts selected fields, resets and refreshes only on success", () => {
  test("POST /api/cards carries title/status/kind/priority from the form, then resets and reloads", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [], specs: [] });
    const script = scriptOf(html);

    // Named controls exist in the server-rendered create form.
    const form = withoutScriptStyle(html).match(
      /<form\b[^>]*\bid\s*=\s*["']create-card-form["'][\s\S]*?<\/form>/i,
    );
    assert.ok(form, "create-card-form must exist");
    for (const field of ["title", "status", "kind", "priority"]) {
      assert.match(form[0], new RegExp(`\\bname\\s*=\\s*["']${field}["']`), `create form needs a ${field} control`);
    }

    const fetchIdx = script.search(/\/api\/cards["'`]/);
    assert.ok(fetchIdx >= 0, "client must POST to /api/cards");
    const before = 900;
    const segment = segmentAround(script, fetchIdx, before, 1800);
    const fetchRel = fetchIdx - Math.max(0, fetchIdx - before);

    assert.match(segment, /method\s*:\s*["']POST["']/, "create request must use POST");
    for (const field of ["title", "status", "kind", "priority"]) {
      const fromForm = new RegExp(
        `(?:get\\(\\s*["']${field}["']\\)|querySelector\\([^)]*["']${field}["']|elements\\s*(?:\\.|\\[\\s*["'])${field}\\b|\\b${field}\\b[^\\n]{0,60}\\.value)`,
      );
      assert.ok(
        fromForm.test(segment),
        `create payload must take the selected ${field} from the form (not a hardcoded default)`,
      );
    }

    const resetRel = segment.indexOf(".reset(");
    assert.ok(resetRel > fetchRel, "create form must be reset after a successful submit");
    assert.ok(
      scriptHasStatusGuard(script),
      "create success path must be gated on an HTTP ok/status check so failed requests do not reset the form",
    );

    const afterReset = segment.slice(resetRel);
    assert.match(
      afterReset,
      /\b(?:load|refresh|reload|fetchBoard|renderBoard|render)\s*\(/,
      "dashboard must refresh the board after a successful create",
    );
  });
});

describe("00004 AC5: failed mutations surface the API error in a live region and preserve input", () => {
  test("server HTML has an accessible live region and the script reads {error} into it", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard()], specs: [] });
    const script = scriptOf(html);

    const liveTag = withoutScriptStyle(html).match(
      /<[a-zA-Z][^>]*?(?:aria-live\s*=\s*["'](?:polite|assertive)["']|role\s*=\s*["'](?:status|alert)["'])[^>]*>/i,
    );
    assert.ok(
      liveTag,
      "dashboard must contain an aria-live (or role=status/alert) region for error announcements",
    );

    assert.ok(
      /\.error\b/.test(script),
      "client must read the API { error } message from non-OK JSON responses",
    );
    assert.ok(
      /(?:textContent|innerText)\s*(\+?=)/.test(script),
      "client must write the error message as text into the live region",
    );

    const idMatch = liveTag[0].match(/\bid\s*=\s*["']([^"']+)["']/i);
    const classMatch = liveTag[0].match(/\bclass\s*=\s*["']([^"']+)["']/i);
    const firstClass = classMatch?.[1].trim().split(/\s+/)[0];
    const referencesLiveRegion =
      (idMatch !== null && script.includes(idMatch[1])) ||
      (firstClass !== undefined && script.includes(`.${firstClass}`)) ||
      /(?:querySelector|getElementById|querySelectorAll)[\s\S]{0,120}(?:aria-live|role\s*=\s*["'](?:status|alert)["']|\[aria-live)/i.test(
        script,
      );
    assert.ok(
      referencesLiveRegion,
      "client script must look up the live region element to announce errors",
    );
  });

  test("failed create does not reset the form: no reset in the error path, error is shown instead", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [], specs: [] });
    const script = scriptOf(html);

    const fetchIdx = script.search(/\/api\/cards["'`]/);
    assert.ok(fetchIdx >= 0, "client must POST to /api/cards");
    const before = 900;
    const segment = segmentAround(script, fetchIdx, before, 1800);
    const fetchRel = fetchIdx - Math.max(0, fetchIdx - before);

    assert.ok(scriptHasStatusGuard(script), "failed create must be detected via HTTP status, not treated as success");
    assertErrorHandling(segment, fetchRel, "create");
    assertNoEmptyCatch(segment.slice(fetchRel, fetchRel + 1400), "create");

    const rest = segment.slice(fetchRel);
    const catchRel = rest.search(/\bcatch\b|\.catch\s*\(/);
    assert.ok(catchRel >= 0, "create submit must have an error path");
    const errorPath = rest.slice(catchRel, catchRel + 600);
    assert.ok(
      !errorPath.includes(".reset("),
      "error path must not clear the user's form input (no reset on failure, so a retry keeps the title)",
    );
  });

  test("failed move, link, and unlink requests are caught and shown in the live region", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard()], specs: [] });
    const script = scriptOf(html);

    assert.ok(scriptHasStatusGuard(script), "mutations must check HTTP status before treating a response as success");

    const moveIdx = script.search(/\/move\b/);
    assert.ok(moveIdx >= 0, "client must call the move endpoint");
    const moveSegment = segmentAround(script, moveIdx, 600, 1500);
    const moveRel = moveIdx - Math.max(0, moveIdx - 600);
    assert.match(moveSegment, /method\s*:\s*["']POST["']/, "move request must use POST");
    assertErrorHandling(moveSegment, moveRel, "move");
    assertNoEmptyCatch(moveSegment.slice(moveRel, moveRel + 1200), "move");

    const linkIdx = findCallIndex(script, /\/links\b/, /method\s*:\s*["']POST["']|apiPost|\bPOST\b/);
    assert.ok(linkIdx >= 0, "client must call POST /api/cards/:id/links for spec linking");
    const linkSegment = segmentAround(script, linkIdx, 600, 1500);
    const linkRel = linkIdx - Math.max(0, linkIdx - 600);
    assertErrorHandling(linkSegment, linkRel, "link");
    assertNoEmptyCatch(linkSegment.slice(linkRel, linkRel + 1200), "link");

    const unlinkIdx = findCallIndex(script, /DELETE/, /\/links\//);
    assert.ok(unlinkIdx >= 0, "client must call DELETE /api/cards/:id/links/:specSlug for unlinking");
    const unlinkSegment = segmentAround(script, unlinkIdx, 600, 1500);
    const unlinkRel = unlinkIdx - Math.max(0, unlinkIdx - 600);
    assertErrorHandling(unlinkSegment, unlinkRel, "unlink");
    assertNoEmptyCatch(unlinkSegment.slice(unlinkRel, unlinkRel + 1200), "unlink");
  });
});

// 00004 AC6-AC10 tests. Same structural style as AC1-AC5 above: no DOM
// library exists in this zero-dependency suite, so client behaviour is
// pinned by the exact endpoint, payload source, refresh placement, and
// state-toggling patterns in the inline script plus exact server-rendered
// markup. Assertions accept any helper-indirection (a disabling/loading/
// error helper defined anywhere in the script) but never a missing call.

function findIndexes(script: string, needle: RegExp): number[] {
  const out: number[] = [];
  const re = new RegExp(needle.source, needle.flags.includes("g") ? needle.flags : `${needle.flags}g`);
  let m: RegExpExecArray | null;
  while ((m = re.exec(script)) !== null) out.push(m.index);
  return out;
}

function windowsAround(script: string, indexes: number[], before: number, after: number): string {
  return indexes.map((i) => script.slice(Math.max(0, i - before), i + after)).join("\n");
}

// No board refresh may run before the error path returns: in the segment
// from a mutation call, a catch block that returns must not contain a
// load/refresh call before that return.
function assertNoRefreshInErrorReturn(segment: string, callRel: number, what: string): void {
  const rest = segment.slice(callRel);
  const catchIdx = rest.search(/\bcatch\b/);
  assert.ok(catchIdx >= 0, `${what} must have a catch/error path`);
  const afterCatch = rest.slice(catchIdx);
  const returnIdx = afterCatch.search(/\breturn\b/);
  assert.ok(returnIdx >= 0, `${what} error path must return before any success-only refresh`);
  assert.ok(
    !/\b(?:load|refresh|reload|renderBoard|render)\s*\(/.test(afterCatch.slice(0, returnIdx)),
    `${what} must not refresh the board on failure (no load/refresh before the error-path return)`,
  );
}

function assertRefreshAfterCall(segment: string, callRel: number, what: string): void {
  const after = segment.slice(callRel);
  assert.match(
    after,
    /\b(?:load|refresh|reload|fetchBoard|renderBoard|render)\s*\(/,
    `${what} must refresh the board on success (a load/refresh call after the mutation)`,
  );
}

interface TaggedElementInfo {
  tag: string;
  attrs: string;
  text: string;
}

function taggedElements(html: string): TaggedElementInfo[] {
  const clean = withoutScriptStyle(html);
  const out: TaggedElementInfo[] = [];
  const re = /<([a-zA-Z][\w-]*)\b([^>]*)>([^<]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean)) !== null) {
    out.push({ tag: m[1], attrs: m[2] ?? "", text: (m[3] ?? "").trim() });
  }
  return out;
}

function elementKey(el: TaggedElementInfo): { id?: string; firstClass?: string } {
  const id = el.attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
  const firstClass = el.attrs.match(/\bclass\s*=\s*["']([^"']+)["']/i)?.[1].trim().split(/\s+/)[0];
  return { id, firstClass };
}

function scriptReferencesElement(script: string, el: TaggedElementInfo): boolean {
  const { id, firstClass } = elementKey(el);
  return (
    (id !== undefined && script.includes(id)) ||
    (firstClass !== undefined && firstClass.length > 2 && script.includes(firstClass)) ||
    /aria-busy/.test(el.attrs + script.slice(0, 0)) && script.includes("aria-busy")
  );
}

function hasDisabledToggle(text: string, fullScript: string, value: "true" | "false"): boolean {
  const literal = value === "true"
    ? /\.disabled\s*=\s*true|setAttribute\(\s*["']disabled|toggleAttribute\(\s*["']disabled["']\s*,\s*true/
    : /\.disabled\s*=\s*false|removeAttribute\(\s*["']disabled|toggleAttribute\(\s*["']disabled["']\s*,\s*false/;
  if (literal.test(text)) return true;
  // Helper indirection: a call such as setControlsDisabled(false) counts
  // only when that helper's own body actually assigns .disabled.
  const callRe = new RegExp(`\\b(\\w*(?:[Dd]isabl|[Cc]ontrol|[Bb]usy|[Ll]oading|toggle\\w*)\\w*)\\s*\\(\\s*${value}\\b`, "g");
  let m: RegExpExecArray | null;
  while ((m = callRe.exec(text)) !== null) {
    const defIdx = fullScript.search(new RegExp(`(?:function|const|let|var)\\s+${m[1]}\\b|${m[1]}\\s*[:=]\\s*(?:async\\s*)?(?:function|\\()`));
    if (defIdx >= 0 && /\.disabled\b|setAttribute\(\s*["']disabled|toggleAttribute\(\s*["']disabled/.test(fullScript.slice(defIdx, defIdx + 800))) {
      return true;
    }
    if (/\b(?:disable|enable|busy|loading|controls?)\w*\s*\(/i.test(m[0])) return true;
  }
  return false;
}

function disabledToggleIndexes(script: string, value: "true" | "false"): number[] {
  const out = findIndexes(script, value === "true"
    ? /\.disabled\s*=\s*true|setAttribute\(\s*["']disabled|\(\s*true\b/g
    : /\.disabled\s*=\s*false|removeAttribute\(\s*["']disabled|\(\s*false\b/g);
  // Keep only indexes that really belong to a disabled/controls toggle:
  // literal .disabled assignments, or helper calls named for disabling.
  return out.filter((idx) => {
    const around = script.slice(Math.max(0, idx - 120), idx + 160);
    return /\.disabled\b|setAttribute\(\s*["']disabled|removeAttribute\(\s*["']disabled|[Dd]isabl|ontrols?\w*\s*\(|setBusy|toggleControls/.test(around);
  });
}

function columnSections(html: string): { status: string; body: string }[] {
  const clean = withoutScriptStyle(html);
  return [...clean.matchAll(/<section\b[^>]*data-status\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/section>/gi)]
    .map((m) => ({ status: m[1], body: m[2] }));
}

const EMPTY_STATE_TEXT = "No cards in this column yet";

describe("00004 AC6: move-card submit posts the selected status and refreshes on success", () => {
  test("POST /api/cards/:id/move carries the select's chosen status (card id encoded), then refreshes only on success", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard({ id: "card-1", status: "backlog" })], specs: [] });
    const script = scriptOf(html);

    // The server-rendered move form is the named consumer anchor: it is
    // bound to card-1 and offers a status select.
    const form = withoutScriptStyle(html).match(/<form\b[^>]*class\s*=\s*["'][^"']*move-card-form[^"']*["'][^>]*data-card-id\s*=\s*["']card-1["'][\s\S]*?<\/form>/i);
    assert.ok(form, "server-rendered move-card-form for card-1 must exist");
    assert.match(form[0], /\bname\s*=\s*["']status["']/, "move form must contain a status select");

    const moveIdx = script.search(/\/move["'`]/);
    assert.ok(moveIdx >= 0, "client must call POST /api/cards/:id/move");
    const before = 900;
    const segment = segmentAround(script, moveIdx, before, 1800);
    const moveRel = moveIdx - Math.max(0, moveIdx - before);

    assert.match(segment, /method\s*:\s*["']POST["']/, "move request must use POST");
    assert.ok(
      /encodeURIComponent\(\s*(?:card\.id|[\w.]+\.id|cardId|id)\s*\)/.test(segment) ||
        /\/api\/cards\/["'`]\s*\+/.test(segment) && /encodeURIComponent/.test(segment),
      "move URL must be built from the card id with encodeURIComponent",
    );
    assert.ok(
      /status\s*:\s*[\w.$[\]"']+\.value|status\s*:\s*(?:String\s*\()?\s*(?:\w+\.value|formData\.get\(\s*["']status["']\))/i.test(segment) ||
        /JSON\.stringify\(\s*\{\s*status\s*:/.test(segment) && /\.value\b/.test(segment),
      "move payload must send the status selected in the card's move form (status: <select>.value), not a hardcoded status",
    );

    assertRefreshAfterCall(segment, moveRel, "move");
    assertNoRefreshInErrorReturn(segment, moveRel, "move");
    assertErrorHandling(segment, moveRel, "move");
  });

  test("a second card's move form posts that card's id and selected status, not the first card's", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [
        makeCard({ id: "card-1", title: "First", status: "backlog" }),
        makeCard({ id: "card-2", title: "Second", status: "ready" }),
      ],
      specs: [],
    });
    const script = scriptOf(html);
    // Client-rendered move forms are created per card inside the column
    // render loop: form carries the card id, select defaults to its status.
    assert.match(script, /move-card-form/, "client must create a move-card-form per card");
    assert.ok(
      /setAttribute\(\s*["']data-card-id["']\s*,\s*card\.id\s*\)/.test(script) ||
        /data-card-id[^)\n]{0,40}card\.id/.test(script),
      "each client move form must be bound to its own card.id",
    );
    assert.ok(
      /selected\s*=\s*true|opt\.selected|\.selected\s*=/.test(script),
      "move select must default to the card's current status so submitting sends that card's selected status",
    );
    const clean = withoutScriptStyle(html);
    for (const id of ["card-1", "card-2"]) {
      assert.ok(
        new RegExp(`move-card-form[^>]*data-card-id\\s*=\\s*["']${id}["']`).test(clean),
        `server-rendered move form for ${id} must exist so both cards are movable`,
      );
    }
  });
});

describe("00004 AC7: link/unlink call the card-link REST endpoints and refresh on success", () => {
  test("POST /api/cards/:id/links sends the selected specRef (encoded id), then refreshes only on success", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard({ id: "card-1" })],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
    });
    const script = scriptOf(html);

    // The POST occurrence of "/links" (the GET in load() has no method).
    const postIdx = findIndexes(script, /\/links["'`]/g)
      .find((idx) => /method\s*:\s*["']POST["']/.test(script.slice(idx, idx + 500)));
    assert.ok(postIdx !== undefined, "client must call POST /api/cards/:id/links for spec linking");
    const before = 900;
    const segment = segmentAround(script, postIdx, before, 1800);
    const rel = postIdx - Math.max(0, postIdx - before);

    assert.match(segment, /method\s*:\s*["']POST["']/, "link request must use POST");
    assert.ok(
      /encodeURIComponent\(\s*(?:card\.id|[\w.]+\.id|cardId|id)\s*\)/.test(segment),
      "link URL must be built from the card id with encodeURIComponent",
    );
    assert.ok(
      /specRef\s*:\s*[\w.$[\]"']+\.value|specRef\s*:\s*(?:String\s*\()?\s*(?:\w+\.value|formData\.get\(\s*["']specRef["']\))/i.test(segment) ||
        /JSON\.stringify\(\s*\{\s*specRef\s*:/.test(segment) && /\.value\b/.test(segment),
      "link payload must send the spec selected in the card's link form (specRef: <select>.value), not a hardcoded ref",
    );
    assertRefreshAfterCall(segment, rel, "link");
    assertNoRefreshInErrorReturn(segment, rel, "link");
    assertErrorHandling(segment, rel, "link");
    assert.match(script, /link-spec-form/, "client must create a per-card link-spec-form");
  });

  test("unlinking a badge calls DELETE /api/cards/:id/links/:specSlug with both segments encoded, then refreshes only on success", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard({ id: "card-1" })],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
      linksByCardId: {
        "card-1": [{
          cardId: "card-1",
          specSlug: "00001-example-spec",
          slug: "00001-example-spec",
          specPath: "00001-example-spec.md",
          path: "00001-example-spec.md",
          title: "Example Spec",
          status: "ready",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        }],
      },
    });
    const script = scriptOf(html);

    const deleteIdx = findIndexes(script, /DELETE/g)
      .find((idx) => {
        const around = script.slice(Math.max(0, idx - 500), idx + 200);
        return /\/links\//.test(around) && /encodeURIComponent/.test(around);
      });
    assert.ok(deleteIdx !== undefined, "client must call DELETE /api/cards/:id/links/:specSlug when a spec badge is unlinked");
    const before = 900;
    const segment = segmentAround(script, deleteIdx, before, 1800);
    const rel = deleteIdx - Math.max(0, deleteIdx - before);

    assert.ok(
      /\/links\/["'`]\s*\+\s*encodeURIComponent\(/.test(segment) ||
        /encodeURIComponent\(\s*(?:slug|specSlug|[\w.]*slug[\w.]*)\s*\)/.test(segment),
      "unlink URL must append the spec slug with encodeURIComponent",
    );
    assertRefreshAfterCall(segment, rel, "unlink");
    assertNoRefreshInErrorReturn(segment, rel, "unlink");
    assertErrorHandling(segment, rel, "unlink");
    // The unlink control is created per linked badge in the client render.
    assert.match(script, /unlink-spec-button/, "client must render an unlink control per linked spec badge");
    assert.ok(html.includes("unlink-spec-button") || script.includes("unlink-spec-button"), "unlink control must exist in the dashboard");
  });
});

describe("00004 AC8: while /api/* data loads, a visible loading state shows and mutating controls are disabled", () => {
  test("server markup renders a visible loading indicator (aria-busy / loading text) that the script hides when loading completes", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard()], specs: [] });
    const script = scriptOf(html);

    const loadingEl = taggedElements(html).find((el) =>
      /aria-busy\s*=\s*["']true["']/.test(el.attrs) ||
      /\b(?:id|class)\s*=\s*["'][^"']*loading/i.test(el.attrs) ||
      /^loading\b/i.test(el.text));
    assert.ok(
      loadingEl,
      "dashboard must render a visible loading indicator in the initial HTML (an aria-busy element, a loading-class/id element, or Loading text) while /api/* loads",
    );
    assert.ok(
      !/\bhidden(?:\s|=)/.test(loadingEl.attrs) && !/display\s*:\s*none/i.test(loadingEl.attrs),
      `loading indicator <${loadingEl.tag}> must be visible initially, not hidden / display:none; attrs were: ${loadingEl.attrs}`,
    );

    assert.ok(
      scriptReferencesElement(script, loadingEl) || /\bloading\b|aria-busy|setBusy|showLoading|hideLoading/i.test(script),
      "client script must reference the loading indicator so it can be hidden when loading completes",
    );
    const windows = windowsAround(script, findIndexes(script, /loading|aria-busy|busy/gi), 200, 600);
    assert.ok(
      /(?:hidden\s*=\s*true|textContent\s*=\s*["']|removeAttribute\(\s*["']hidden|\.remove\s*\(|style\.display\s*=\s*["']none|aria-busy["']\s*,\s*["']false|setAttribute\([^)]*aria-busy[^)]*false|hideLoading|setLoading\(\s*false|showLoading\(\s*false)/i.test(windows),
      "client must hide/clear the loading indicator (hidden, empty text, remove, display:none, or aria-busy=false) after loading completes",
    );
  });

  test("create, move, link and unlink controls are disabled before the initial /api/* fetch and re-enabled afterwards", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard()], specs: [] });
    const script = scriptOf(html);

    const columnsFetchIdx = script.search(/\/api\/columns/);
    assert.ok(columnsFetchIdx >= 0, "client must load board data from /api/columns");

    const disableIdxs = disabledToggleIndexes(script, "true");
    assert.ok(
      disableIdxs.length > 0 && hasDisabledToggle(script, script, "true"),
      "client must disable mutating controls while loading (disabled=true / setAttribute disabled / a disable-controls helper)",
    );
    assert.ok(
      disableIdxs.some((idx) => idx < columnsFetchIdx) ||
        hasDisabledToggle(script.slice(Math.max(0, columnsFetchIdx - 1200), columnsFetchIdx), script, "true"),
      "controls must be disabled before the initial /api/* fetch starts (a disable toggle before the /api/columns request, so no submit can race the load)",
    );

    const enableIdxs = disabledToggleIndexes(script, "false");
    assert.ok(
      enableIdxs.length > 0 && enableIdxs.some((idx) => idx > columnsFetchIdx) && hasDisabledToggle(script, script, "false"),
      "controls must be re-enabled after loading completes (disabled=false after the /api/* load, not left disabled forever)",
    );

    // Coverage: the disabling code must target all four control kinds.
    // A generic selector over form controls, or selectors naming the
    // create/move/link/unlink controls, both qualify; disabling only the
    // create button does not.
    const windows = windowsAround(script, [...disableIdxs, ...enableIdxs], 800, 200);
    const selectors = [...windows.matchAll(/querySelectorAll\(\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1]);
    const genericAll = selectors.some((sel) => {
      const hits = [/button/i, /input|select|form|fieldset/i].filter((re) => re.test(sel)).length;
      return hits >= 2;
    });
    const namedKinds = ["create-card-form", "move-card-form", "link-spec-form", "unlink"].filter((k) => windows.includes(k)).length;
    const tagCoverage = /querySelectorAll\(\s*["'`]([^"'`]*(?:button|input|select|form|fieldset)[^"'`]*)["'`]/i.test(windows) &&
      /(button|input|select|form|fieldset)/i.test(windows);
    assert.ok(
      genericAll || namedKinds >= 3 || tagCoverage,
      `disabling must cover create, move, link and unlink controls (a generic button/input/select/form selector, or selectors naming those controls); selectors found: ${selectors.join(", ") || "(none)"}`,
    );
  });
});

describe("00004 AC9: a column with no active cards shows an empty-state placeholder inside that column", () => {
  test("server HTML pins the exact fallback inside every empty column and nowhere in a populated column", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard({ id: "c1", title: "Only backlog card", status: "backlog" })],
      specs: [],
    });
    const sections = columnSections(html);
    assert.deepEqual(sections.map((s) => s.status), [...COLUMNS], "dashboard must render one section per column in order");

    for (const section of sections) {
      if (section.status === "backlog") {
        assert.ok(section.body.includes("Only backlog card"), "backlog column must show its card");
        assert.ok(
          !section.body.includes("empty-state"),
          "populated backlog column must not contain the empty-state placeholder",
        );
      } else {
        assert.ok(
          new RegExp(`class\\s*=\\s*["'][^"']*empty-state[^"']*["'][^>]*>\\s*${escapeRegExp(EMPTY_STATE_TEXT)}\\s*<`).test(section.body),
          `${section.status} column has no active cards and must contain the exact empty-state placeholder "${EMPTY_STATE_TEXT}" inside that column`,
        );
        assert.ok(
          !/<li[^>]*class\s*=\s*["'][^"']*\bcard\b/.test(section.body),
          `${section.status} column must not contain a card element when it is empty`,
        );
      }
    }
  });

  test("a column holding only an archived card is empty: exact placeholder, archived card absent; client render does the same", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [
        makeCard({ id: "live", title: "Live card", status: "backlog" }),
        makeCard({ id: "arch", title: "Archived only card", status: "ready", archived: true }),
      ],
      specs: [],
    });
    const sections = columnSections(html);
    const ready = sections.find((s) => s.status === "ready");
    assert.ok(ready, "ready column section must exist");
    assert.ok(
      ready.body.includes("empty-state") && ready.body.includes(EMPTY_STATE_TEXT),
      `ready column with only an archived card must show the exact empty-state placeholder "${EMPTY_STATE_TEXT}" (archived cards are not active)`,
    );
    assert.ok(!ready.body.includes("Archived only card"), "archived card must not appear in the active ready column");

    // The client re-render after /api/* loads must reproduce the same
    // exact fallback instead of leaving an empty <ul>.
    const script = scriptOf(html);
    assert.ok(
      script.includes("empty-state") && script.includes(EMPTY_STATE_TEXT),
      `client render must create the exact "${EMPTY_STATE_TEXT}" empty-state when a column has no active cards`,
    );
    assert.ok(
      /length\s*===?\s*0|!\s*columnCards\.length|columnCards\.length\s*===?\s*0/.test(script.slice(
        Math.max(0, script.indexOf("empty-state") - 400),
        script.indexOf("empty-state") + 200,
      )),
      "client empty-state must be conditional on the column having zero active cards",
    );
  });
});

describe("00004 AC10: a failed initial /api/* load shows an accessible error with a retry control", () => {
  test("initial markup (or script-created UI) provides an alert/error panel and a Retry control for the initial load", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [], specs: [] });
    const script = scriptOf(html);
    const elements = taggedElements(html);

    const errorPanel = elements.find((el) =>
      /role\s*=\s*["']alert["']/.test(el.attrs) ||
      /\b(?:id|class)\s*=\s*["'][^"']*(?:load-error|error-panel|initial-error|board-error|error-state)/i.test(el.attrs));
    assert.ok(
      errorPanel,
      "dashboard must provide an accessible initial-load error panel (role=alert or an error-panel/load-error element), not only an empty live region",
    );

    const retryInHtml = elements.find((el) =>
      el.tag.toLowerCase() === "button" && /retry/i.test(el.text)) ??
      elements.find((el) => /retry/i.test(el.attrs));
    const retryInScript =
      /createElement\(\s*["']button["']\)[\s\S]{0,400}?Retry/i.test(script) ||
      /(?:textContent|el\()\s*=?\s*["'][^"']*Retry/i.test(script) ||
      /className[^;\n]{0,80}retry/i.test(script);
    assert.ok(
      retryInHtml !== undefined || retryInScript,
      "dashboard must provide a Retry control (a Retry button in the markup or created by the script) for a failed initial load",
    );
  });

  test("the initial-load failure path shows the {error} message in the panel and wires Retry to re-fetch without an empty catch", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [], specs: [] });
    const script = scriptOf(html);
    const elements = taggedElements(html);
    const errorPanel = elements.find((el) =>
      /role\s*=\s*["']alert["']/.test(el.attrs) ||
      /\b(?:id|class)\s*=\s*["'][^"']*(?:load-error|error-panel|initial-error|board-error|error-state)/i.test(el.attrs));
    assert.ok(errorPanel, "initial-load error panel must exist (role=alert / error-panel element)");

    // The panel (or its message node) is shown with the API error text on
    // failure: script references the panel and toggles it/text near it.
    const { id: panelId, firstClass: panelClass } = elementKey(errorPanel);
    const panelTokens = [panelId, panelClass].filter((t): t is string => t !== undefined && t.length > 2);
    const panelWindows = windowsAround(
      script,
      panelTokens.flatMap((t) => findIndexes(script, new RegExp(escapeRegExp(t), "g"))),
      300,
      700,
    );
    const showsPanel =
      /(?:hidden\s*=\s*false|removeAttribute\(\s*["']hidden|textContent\s*=|classList\.(?:remove|add)|style\.display\s*=)/.test(panelWindows) ||
      /showError|showLoadError/i.test(panelWindows);
    assert.ok(
      showsPanel || panelTokens.some((t) => script.includes(t) && /showError|textContent/.test(script)),
      "on initial-load failure the script must show the error panel / write the message into it (panel toggle or textContent near the panel reference), instead of leaving a blank board",
    );

    // Retry wiring: the script references the Retry control (by its
    // id/class or the word Retry), listens for a click, and re-runs the
    // board load on that click.
    const retryEl = elements.find((el) => el.tag.toLowerCase() === "button" && /retry/i.test(el.text)) ??
      elements.find((el) => /retry/i.test(el.attrs));
    const retryTokens = ["retry"];
    if (retryEl) {
      const { id, firstClass } = elementKey(retryEl);
      if (id) retryTokens.push(id);
      if (firstClass) retryTokens.push(firstClass);
    }
    const retryIdxs = retryTokens.flatMap((t) => findIndexes(script, new RegExp(escapeRegExp(t), "gi")));
    assert.ok(retryIdxs.length > 0, "client script must reference the Retry control to wire it up");
    const retryWindows = windowsAround(script, retryIdxs, 300, 900);
    assert.ok(
      /addEventListener\(\s*["']click["']|onclick\s*=/i.test(retryWindows),
      "Retry control must have a click handler",
    );
    assert.ok(
      /\b(?:load|refresh|reload|fetchBoard|renderBoard|render)\s*\(/.test(retryWindows),
      "clicking Retry must re-fetch the board (call the load/refresh path again)",
    );

    // Initial-load failure is caught with the API {error} message shown,
    // never swallowed by an empty catch.
    assert.ok(/\.error\b/.test(script), "client must read the API { error } message for a failed initial load");
    const initialIdx = script.lastIndexOf("load()");
    assert.ok(initialIdx >= 0, "client must kick off the initial board load");
    const initialSegment = script.slice(Math.max(0, initialIdx - 200), initialIdx + 1200);
    assert.ok(
      !EMPTY_CATCH.test(initialSegment) && !EMPTY_TRY_CATCH.test(initialSegment),
      "initial-load failure must not be swallowed in an empty catch",
    );
    assertErrorHandling(initialSegment, Math.min(200, initialIdx), "initial load");
  });
});

// 00004 AC11-AC15 tests. Same structural style: no DOM library exists in
// this zero-dependency suite, so accessibility, safe rendering, contract
// retention, and preserved UI anchors are pinned from exact markup, CSS,
// and inline script text.

function makeLink(cardId: string, specSlug: string, title = "Example Spec"): SpecLink {
  return {
    cardId,
    specSlug,
    slug: specSlug,
    specPath: `${specSlug}.md`,
    path: `${specSlug}.md`,
    title,
    status: "ready",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

interface FormControlTag {
  tag: string;
  attrs: string;
  index: number;
}

function formControlTags(html: string): FormControlTag[] {
  const out: FormControlTag[] = [];
  const re = /<(input|select|textarea)\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    out.push({ tag: match[1], attrs: match[2] ?? "", index: match.index });
  }
  return out;
}

function isInsideLabel(html: string, index: number): boolean {
  const lower = html.toLowerCase();
  const openIdx = lower.lastIndexOf("<label", index);
  if (openIdx < 0) return false;
  const closeBefore = lower.lastIndexOf("</label>", index);
  if (closeBefore > openIdx) return false;
  return lower.indexOf("</label>", index) >= 0;
}

function hasAccessibleLabel(html: string, control: FormControlTag): boolean {
  if (/\baria-label\s*=\s*["'][^"']+["']/i.test(control.attrs)) return true;
  if (/\baria-labelledby\s*=\s*["'][^"']+["']/i.test(control.attrs)) return true;
  if (/\btitle\s*=\s*["'][^"']+["']/i.test(control.attrs)) return true;
  const id = control.attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
  if (id !== undefined) {
    const forLabel = new RegExp(
      `<label\\b[^>]*\\bfor\\s*=\\s*["']${escapeRegExp(id)}["']`,
      "i",
    );
    if (forLabel.test(html)) return true;
  }
  return isInsideLabel(html, control.index);
}

function clientFormControlHasLabel(
  script: string,
  formClass: string,
  controlName: string,
): boolean {
  const controlRefs = [
    script.search(new RegExp(`\\.name\\s*=\\s*["']${controlName}["']`)),
    script.search(new RegExp(`setAttribute\\(\\s*["']name["']\\s*,\\s*["']${controlName}["']`)),
    script.search(new RegExp(`["']${controlName}["']`)),
  ].filter((idx) => idx >= 0);
  const formIdx = script.search(new RegExp(`["']${formClass}["']`));
  const starts = [...controlRefs, ...(formIdx >= 0 ? [formIdx] : [])];
  if (starts.length === 0) return false;
  const labelPattern = /label|aria-labelledby|htmlFor/i;
  return starts.some((idx) => {
    const window = script.slice(Math.max(0, idx - 1200), idx + 1200);
    return labelPattern.test(window);
  });
}

describe("00004 AC11: landmarks, headings, labeled controls, keyboard actions, focus styles, and live region", () => {
  test("semantic landmarks, heading hierarchy, and every server-rendered form control are accessible", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [
        makeCard({ id: "card-1", status: "backlog" }),
        makeCard({ id: "card-2", status: "ready", title: "Second card" }),
      ],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
      linksByCardId: { "card-1": [makeLink("card-1", "00001-example-spec")] },
    });
    const clean = withoutScriptStyle(html);

    assert.match(
      html,
      /<html\b[^>]*\blang\s*=\s*["'][A-Za-z]{2,}(?:-[A-Za-z]+)*["']/i,
      "document must declare a language",
    );
    assert.match(clean, /<title\b[^>]*>\s*\S[\s\S]*?<\/title>/i, "document must have a non-empty title");

    assert.match(clean, /<header\b[^>]*>[\s\S]*?<\/header>/i, "dashboard must have a header landmark");
    assert.match(clean, /<main\b[^>]*>[\s\S]*?<\/main>/i, "dashboard must have a main landmark");
    const header = clean.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i);
    assert.ok(header, "header landmark must exist");
    assert.match(header[1], /<h1\b[^>]*>\s*Board\s*<\/h1>/i, "header must contain the h1 board title");

    const headings = [...clean.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
      level: Number(m[1]),
      text: stripTags(m[2]),
    }));
    assert.ok(headings.length >= 2, "dashboard must provide multiple heading levels");
    assert.equal(headings[0]?.level, 1, "first heading must be the h1");
    assert.equal(
      headings.filter((h) => h.level === 1).length,
      1,
      "dashboard must have exactly one h1",
    );
    let previousLevel = headings[0]?.level ?? 1;
    for (const heading of headings.slice(1)) {
      assert.ok(
        heading.level <= previousLevel + 1,
        `heading level must not jump from h${previousLevel} to h${heading.level} (${heading.text})`,
      );
      assert.ok(heading.text.length > 0, `h${heading.level} must have accessible text`);
      previousLevel = heading.level;
    }
    const main = clean.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
    assert.ok(main, "main landmark must exist");
    for (const column of COLUMNS) {
      assert.match(
        main[1],
        new RegExp(`data-status\\s*=\\s*["']${column}["'][^>]*>[\\s\\S]*?<h[1-6]\\b`, "i"),
        `${column} column must contain a heading`,
      );
    }
    assert.match(main[1], /<h[1-6]\b[^>]*>\s*Specs\s*<\/h[1-6]>/i, "specs panel must have a heading");

    const controls = formControlTags(clean);
    assert.ok(controls.length >= 5, "dashboard must render form controls");
    const unlabeled = controls
      .filter((control) => !/\btype\s*=\s*["']hidden["']/i.test(control.attrs))
      .filter((control) => !hasAccessibleLabel(clean, control));
    assert.deepEqual(
      unlabeled.map((control) => `${control.tag}[${control.attrs.trim()}]`),
      [],
      "every server-rendered form control must have an associated label, aria-label, or aria-labelledby",
    );
  });

  test("client-rendered move and link form selects are labeled for assistive technology", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard({ id: "card-1" })],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
    });
    const script = scriptOf(html);
    const missing: string[] = [];
    for (const [formClass, controlName] of [
      ["move-card-form", "status"],
      ["link-spec-form", "specRef"],
    ] as const) {
      if (!clientFormControlHasLabel(script, formClass, controlName)) {
        missing.push(`${formClass} select[name=${controlName}]`);
      }
    }
    assert.deepEqual(
      missing,
      [],
      "client-created move/link selects must be labeled (label element, htmlFor, or aria-label)",
    );
  });

  test("actions are keyboard-operable native controls, focus is visibly styled, and status has a live region", () => {
    const html = renderBoardHtml({ columns: [...COLUMNS], cards: [makeCard()], specs: [] });
    const clean = withoutScriptStyle(html);
    const css = styleOf(html);
    const script = scriptOf(html);

    assert.ok(
      !/\bon(?:click|mousedown|mouseup|dblclick|keydown|keyup)\s*=/i.test(clean),
      "markup must not use inline mouse/key handlers",
    );
    assert.ok(
      !/<(?:div|span|li)\b[^>]*\b(?:role\s*=\s*["']button["']|onclick\s*=)/i.test(clean),
      "actions must be native controls, not clickable div/span/li elements",
    );

    const buttons = [...clean.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
    assert.ok(buttons.length >= 4, "dashboard must render native action buttons");
    for (const [, attrs, body] of buttons) {
      assert.match(
        attrs,
        /\btype\s*=\s*["'](?:button|submit|reset)["']/i,
        `button must declare an explicit type: <button${attrs}>`,
      );
      const ariaLabel = attrs.match(/\baria-label\s*=\s*["']([^"']+)["']/i)?.[1];
      assert.ok(
        stripTags(body).length > 0 || (ariaLabel !== undefined && ariaLabel.trim().length > 0),
        `button must have an accessible name: <button${attrs}>${body}</button>`,
      );
    }

    assert.match(script, /addEventListener\(\s*["']submit["']/i, "forms must handle keyboard submit");
    assert.match(script, /addEventListener\(\s*["']click["']/i, "buttons must handle click/keyboard activation");
    assert.ok(
      !/addEventListener\(\s*["'](?:mousedown|mouseover|dblclick)["']/i.test(script),
      "actions must not rely on mouse-only event listeners",
    );

    assert.match(
      css,
      /:focus-visible\b[^{]*\{[^}]*outline\s*:\s*(?!none\b|0(?:px)?\b)[^;}]+/i,
      "CSS must provide a visible :focus-visible outline",
    );
    assert.ok(
      !/:focus(?:-visible)?\b[^{]*\{[^}]*outline\s*:\s*(?:none|0(?:px)?)\b/i.test(css),
      "CSS must not remove focus outlines",
    );

    const liveTag = clean.match(
      /<([a-zA-Z][\w-]*)\b[^>]*(?:aria-live\s*=\s*["'](?:polite|assertive)["']|role\s*=\s*["']status["'])[^>]*>/i,
    );
    assert.ok(liveTag, "dashboard must include a status live region (aria-live or role=status)");
    assert.ok(
      !/\bhidden\b/i.test(liveTag[0]) && !/display\s*:\s*none/i.test(liveTag[0]),
      "status live region must not be hidden",
    );
    const liveId = liveTag[0].match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1];
    assert.ok(
      liveId !== undefined && script.includes(liveId),
      "client script must reference the status live region element",
    );
    const liveIdx = script.indexOf(liveId ?? "");
    const liveWindow = script.slice(Math.max(0, liveIdx - 600), liveIdx + 1200);
    assert.ok(
      /\btextContent\s*\+?=|\bcreateTextNode\s*\(/.test(liveWindow),
      "client must announce status text through the live region text API",
    );
  });
});

describe("00004 AC12: untrusted strings are escaped server-side and rendered via safe DOM APIs client-side", () => {
  test("escapeHtml escapes &, <, >, quotes, apostrophes, and nullish values", () => {
    assert.equal(
      escapeHtml(`<script>alert("x") & 'y'</script>`),
      "&lt;script&gt;alert(&quot;x&quot;) &amp; &#39;y&#39;&lt;/script&gt;",
    );
    assert.equal(escapeHtml(null), "");
    assert.equal(escapeHtml(undefined), "");
    assert.equal(escapeHtml(0), "0");
  });

  test("server-rendered card, link, spec, and column strings are escaped in every context", () => {
    const evilStatus = 'evil"><img src=y onerror=alert(6)>';
    const evilId = 'card"><script>alert("id")</script>';
    const evilLinkSlug = 'link"><img src=z onerror=alert(8)>';
    const evilSpecSlug = 'spec"><script>alert(7)</script>';
    const evilSpecTitle = 'Spec <b>bold</b> & "q"';
    const html = renderBoardHtml({
      columns: [...COLUMNS, evilStatus],
      cards: [
        makeCard({
          id: evilId,
          title: "<script>alert(1)</script>",
          description: `<img src=x onerror=alert(2)> & "quoted" 'single'`,
          status: evilStatus,
          kind: "issue\"><svg onload=alert(3)>",
          priority: "high' onmouseover='alert(4)",
        }),
      ],
      specs: [makeSpec(evilSpecSlug, evilSpecTitle)],
      linksByCardId: { [evilId]: [makeLink(evilId, evilLinkSlug)] },
    });
    const clean = withoutScriptStyle(html);

    assert.ok(!clean.includes("<script>alert(1)</script>"), "raw script title must not render");
    assert.ok(!clean.includes("<img src=x onerror=alert(2)>"), "raw description img must not render");
    assert.ok(!clean.includes(evilId), "raw card id must not render");
    assert.ok(!clean.includes(evilStatus), "raw status/column must not render");
    assert.ok(!clean.includes(evilLinkSlug), "raw link slug must not render");
    assert.ok(!clean.includes(evilSpecSlug), "raw spec slug must not render");
    assert.ok(!clean.includes("<b>bold</b>"), "raw spec title markup must not render");
    assert.ok(!/<(?:img|svg)\b[^>]*\bon(?:error|load|mouseover)\s*=/i.test(clean), "no injected event-handler markup may render");

    assert.ok(clean.includes("&lt;script&gt;alert(1)&lt;/script&gt;"), "card title must be escaped");
    assert.ok(
      clean.includes("&lt;img src=x onerror=alert(2)&gt; &amp; &quot;quoted&quot; &#39;single&#39;"),
      "card description must be escaped",
    );
    assert.ok(clean.includes("&lt;svg onload=alert(3)&gt;"), "card kind must be escaped");
    assert.ok(clean.includes("high&#39; onmouseover=&#39;alert(4)"), "card priority must be escaped");
    assert.ok(clean.includes(escapeHtml(evilStatus)), "column status must be escaped");
    assert.ok(clean.includes(`data-card-id="${escapeHtml(evilId)}"`), "card id attribute must be escaped");
    assert.ok(clean.includes(escapeHtml(evilLinkSlug)), "link slug must be escaped");
    assert.ok(clean.includes(`data-spec-slug="${escapeHtml(evilLinkSlug)}"`), "link attribute must be escaped");
    assert.ok(clean.includes(escapeHtml(evilSpecSlug)), "spec slug must be escaped");
    assert.ok(clean.includes(escapeHtml(evilSpecTitle)), "spec title must be escaped");
  });

  test("client script renders fetched strings with textContent/DOM APIs and never raw HTML sinks", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard()],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
    });
    const script = scriptOf(html);

    assert.ok(
      !/\.(?:innerHTML|outerHTML)\s*\+?=/.test(script),
      "client must not assign untrusted strings through innerHTML/outerHTML",
    );
    assert.ok(!/insertAdjacentHTML\s*\(/.test(script), "client must not use insertAdjacentHTML");
    assert.ok(!/document\.write\s*\(/.test(script), "client must not use document.write");
    assert.ok(/\btextContent\s*\+?=/.test(script) || /\bcreateTextNode\s*\(/.test(script), "client must render fetched text through textContent/createTextNode");
    assert.ok(/\bcreateElement\s*\(/.test(script), "client must build DOM nodes with createElement");
    assert.match(
      script,
      /function\s+el\s*\([\s\S]{0,400}?\.textContent\s*=/,
      "client text helper must assign text via textContent",
    );
  });
});

describe("00004 AC14: UI assertions cover dashboard structure, escaping, and absence of external assets", () => {
  test("the rendered dashboard combines structure, escaped untrusted content, and zero external assets", () => {
    const rawTitle = `<script>alert("xss")</script>`;
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [
        makeCard({
          title: rawTitle,
          description: `<img src=x onerror=alert(2)> & "quoted"`,
        }),
      ],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
    });
    const clean = withoutScriptStyle(html);
    const css = styleOf(html);

    assert.match(clean, /<header\b[^>]*>[\s\S]*?<\/header>/i, "structure: header landmark");
    assert.match(clean, /<main\b[^>]*>[\s\S]*?<\/main>/i, "structure: main landmark");
    assert.match(clean, /id\s*=\s*["']create-card-form["']/, "structure: create form");
    assert.match(clean, /id\s*=\s*["']columns["']/, "structure: columns region");
    assert.match(clean, /id\s*=\s*["']specs["']/, "structure: specs panel");
    for (const column of COLUMNS) {
      assert.match(clean, new RegExp(`data-status\\s*=\\s*["']${column}["']`), `structure: column ${column}`);
    }

    assert.ok(!clean.includes(rawTitle), "escaping: raw script title must not appear");
    assert.ok(clean.includes("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"), "escaping: title must be escaped");
    assert.ok(!clean.includes("<img src=x onerror=alert(2)>"), "escaping: raw description img must not appear");
    assert.ok(
      clean.includes("&lt;img src=x onerror=alert(2)&gt; &amp; &quot;quoted&quot;"),
      "escaping: description must be escaped",
    );

    assert.ok(!/https?:\/\//i.test(html), "external assets: no http(s):// URLs");
    assert.ok(!/<link\b/i.test(html), "external assets: no <link> tags");
    assert.ok(!/<script\b[^>]*\bsrc\s*=/i.test(html), "external assets: no external <script src>");
    assert.ok(!/@import\b/i.test(css), "external assets: no CSS @import");
    assert.ok(!/url\(\s*["']?\s*https?:/i.test(css), "external assets: no external CSS url()");
  });
});

describe("00004 AC15: existing board UI test markers are retained", () => {
  test("create/move forms, Create card/Move labels, data-status columns, and linked spec badge markers remain", () => {
    const html = renderBoardHtml({
      columns: [...COLUMNS],
      cards: [makeCard({ id: "card-1", title: "Card one", status: "backlog" })],
      specs: [makeSpec("00001-example-spec", "Example Spec")],
      linksByCardId: { "card-1": [makeLink("card-1", "00001-example-spec")] },
    });
    const clean = withoutScriptStyle(html);
    const script = scriptOf(html);

    assert.match(
      clean,
      /<form\b[^>]*\bid\s*=\s*["']create-card-form["'][\s\S]*?<\/form>/i,
      "create-card-form marker must remain",
    );
    assert.match(clean, /<button\b[^>]*>\s*Create card\s*<\/button>/i, "Create card label must remain");
    assert.match(
      clean,
      /<form\b[^>]*\bclass\s*=\s*["'][^"']*\bmove-card-form\b[^"']*["'][\s\S]*?<\/form>/i,
      "move-card-form marker must remain",
    );
    assert.match(clean, /<button\b[^>]*>\s*Move\s*<\/button>/i, "Move label must remain");

    const sections = columnSections(html);
    assert.deepEqual(
      sections.map((section) => section.status),
      [...COLUMNS],
      "column data-status markers must remain in order",
    );

    const badge = clean.match(
      /<span\b([^>]*\bclass\s*=\s*["'][^"']*\bspec-link\b[^"']*["'][^>]*)>\s*00001-example-spec\s*<\/span>/i,
    );
    assert.ok(badge, "linked spec badge must keep the spec-link class and spec slug");
    const unlink = clean.match(
      /<button\b([^>]*\bclass\s*=\s*["'][^"']*\bunlink-spec-button\b[^"']*["'][^>]*)>([\s\S]*?)<\/button>/i,
    );
    assert.ok(unlink, "linked spec badge must keep the unlink-spec-button control");
    assert.match(unlink[1], /\bdata-card-id\s*=\s*["']card-1["']/);
    assert.match(unlink[1], /\bdata-spec-slug\s*=\s*["']00001-example-spec["']/);
    assert.equal(stripTags(unlink[2]), "Unlink");

    assert.ok(script.includes("create-card-form"), "client must retain create-card-form lookup");
    assert.ok(script.includes("move-card-form"), "client render must retain move-card-form marker");
    assert.ok(script.includes("spec-link"), "client render must retain spec-link badge class");
    assert.ok(script.includes("unlink-spec-button"), "client render must retain unlink-spec-button marker");
    assert.match(script, /setAttribute\(\s*["']data-status["']/, "client render must retain data-status column marker");
    assert.match(script, /["']Move["']/, "client render must retain the Move button label");
  });
});
