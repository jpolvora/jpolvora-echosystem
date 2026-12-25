import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  renderBoardHtml,
  type Card,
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
