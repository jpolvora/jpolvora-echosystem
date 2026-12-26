import { DEFAULT_COLUMNS, type Card, type CardFilter, type SpecLink, type SpecSummary } from "./types.js";

export interface BoardLikeForUi {
  listColumns?: () => readonly string[];
  listCards?: (filter?: CardFilter) => Card[];
  getSpecsForCard?: (cardId: string) => SpecLink[];
  discoverSpecs?: () => SpecSummary[];
  listSpecs?: () => SpecSummary[];
}

export interface RenderBoardHtmlOptions {
  board?: BoardLikeForUi;
  columns?: readonly string[];
  cards?: readonly Card[];
  specs?: readonly SpecSummary[];
  linksByCardId?: Record<string, readonly SpecLink[]>;
  links?: Record<string, readonly SpecLink[]>;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isBoardLike(value: unknown): value is BoardLikeForUi {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as BoardLikeForUi).listCards === "function"
  );
}

const CLIENT_JS = `
(function () {
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function announceStatus(message) {
    var live = document.getElementById("status-live");
    if (live) live.textContent = message ? String(message) : "";
  }
  function showError(message) {
    announceStatus(message ? String(message) : "Request failed.");
  }
  async function requestJson(url, options) {
    var res = await fetch(url, options);
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      throw new Error(data && data.error ? data.error : "Request failed (" + res.status + ")");
    }
    return data;
  }
  function updateSummary(activeCards, specs) {
    var total = document.getElementById("summary-total");
    if (total) total.textContent = String(activeCards.length);
    var specCount = document.getElementById("summary-specs");
    if (specCount) specCount.textContent = String((specs || []).length);
    var counters = document.querySelectorAll("[data-column-count]");
    counters.forEach(function (node) {
      var column = node.getAttribute("data-column-count");
      node.textContent = String(activeCards.filter(function (c) { return c.status === column; }).length);
    });
  }
  function render(columns, cards, linksByCard, specs) {
    var root = document.getElementById("columns");
    if (!root) return;
    var activeCards = (cards || []).filter(function (c) { return !c.archived; });
    updateSummary(activeCards, specs);
    root.replaceChildren();
    var specRoot = document.getElementById("specs");
    if (specRoot) {
      var specList = specRoot.querySelector("ul");
      if (specList) {
        specList.replaceChildren();
        (specs || []).forEach(function (spec) {
          specList.appendChild(el("li", "spec-item", spec.slug + " - " + (spec.title || "")));
        });
      }
    }
    columns.forEach(function (column) {
      var section = el("section", "column");
      section.setAttribute("data-status", column);
      section.appendChild(el("h2", "column-title", column));
      var list = el("ul", "card-list");
      var columnCards = activeCards.filter(function (c) { return c.status === column; });
      if (columnCards.length === 0) {
        list.appendChild(el("li", "empty-state", "No cards in this column yet"));
      }
      columnCards.forEach(function (card) {
        var item = el("li", "card");
        item.setAttribute("data-card-id", card.id);
        item.appendChild(el("span", "card-title", card.title));
        if (card.description) item.appendChild(el("p", "card-description", card.description));
        item.appendChild(el("span", "card-meta", card.kind + " / " + card.priority + " / " + card.status));
        var links = linksByCard[card.id] || [];
        links.forEach(function (link) {
          var slug = link.specSlug || link.slug || link.specPath || "";
          item.appendChild(el("span", "spec-link", slug));
          var unlink = document.createElement("button");
          unlink.type = "button";
          unlink.className = "unlink-spec-button";
          unlink.textContent = "Unlink";
          unlink.setAttribute("data-card-id", card.id);
          unlink.setAttribute("data-spec-slug", slug);
          unlink.addEventListener("click", async function () {
            if (!beginMutation()) return;
            try {
              await requestJson("/api/cards/" + encodeURIComponent(card.id) + "/links/" + encodeURIComponent(slug), { method: "DELETE" });
            } catch (error) {
              showError(error && error.message ? error.message : String(error));
              endMutation(false);
              return;
            }
            try {
              await load();
              announceStatus("Card unlinked");
              endMutation(false);
            } catch (error) {
              showLoadError(error && error.message ? error.message : String(error));
              endMutation(false);
            }
          });
          item.appendChild(unlink);
        });
        var form = document.createElement("form");
        form.className = "move-card-form";
        form.setAttribute("data-card-id", card.id);
        var moveLabel = el("label", "field-label", "Move to ");
        var select = document.createElement("select");
        select.name = "status";
        columns.forEach(function (col) {
          var opt = document.createElement("option");
          opt.value = col;
          opt.textContent = col;
          if (col === card.status) opt.selected = true;
          select.appendChild(opt);
        });
        moveLabel.appendChild(select);
        var button = el("button", "move-card-button", "Move");
        button.type = "submit";
        form.appendChild(moveLabel);
        form.appendChild(button);
        form.addEventListener("submit", async function (event) {
          event.preventDefault();
          if (!beginMutation()) return;
          try {
            await requestJson("/api/cards/" + encodeURIComponent(card.id) + "/move", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: select.value })
            });
          } catch (error) {
            showError(error && error.message ? error.message : String(error));
            endMutation(false);
            return;
          }
          try {
            await load();
            announceStatus("Card moved");
            endMutation(false);
          } catch (error) {
            showLoadError(error && error.message ? error.message : String(error));
            endMutation(false);
          }
        });
        item.appendChild(form);
        var linkForm = document.createElement("form");
        linkForm.className = "link-spec-form";
        linkForm.setAttribute("data-card-id", card.id);
        var linkLabel = el("label", "field-label", "Link spec ");
        var linkSelect = document.createElement("select");
        linkSelect.name = "specRef";
        (specs || []).forEach(function (spec) {
          var specOpt = document.createElement("option");
          specOpt.value = spec.slug;
          specOpt.textContent = spec.slug;
          linkSelect.appendChild(specOpt);
        });
        linkLabel.appendChild(linkSelect);
        var linkButton = el("button", "link-spec-button", "Link spec");
        linkButton.type = "submit";
        linkForm.appendChild(linkLabel);
        linkForm.appendChild(linkButton);
        linkForm.addEventListener("submit", async function (event) {
          event.preventDefault();
          if (!beginMutation()) return;
          try {
            await requestJson("/api/cards/" + encodeURIComponent(card.id) + "/links", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ specRef: linkSelect.value })
            });
          } catch (error) {
            showError(error && error.message ? error.message : String(error));
            endMutation(false);
            return;
          }
          try {
            await load();
            announceStatus("Card linked");
            endMutation(false);
          } catch (error) {
            showLoadError(error && error.message ? error.message : String(error));
            endMutation(false);
          }
        });
        item.appendChild(linkForm);
        list.appendChild(item);
      });
      section.appendChild(list);
      root.appendChild(section);
    });
  }
  function setLoading(loading) {
    var indicator = document.getElementById("board-loading");
    if (indicator) {
      if (loading) {
        indicator.hidden = false;
        indicator.removeAttribute("hidden");
        indicator.setAttribute("aria-busy", "true");
      } else {
        indicator.hidden = true;
        indicator.setAttribute("aria-busy", "false");
      }
    }
    var columnsRoot = document.getElementById("columns");
    if (columnsRoot) columnsRoot.setAttribute("aria-busy", loading ? "true" : "false");
  }
  function showLoadError(message) {
    var text = message ? String(message) : "Failed to load board.";
    var panel = document.getElementById("load-error");
    if (panel) {
      var msg = document.getElementById("load-error-message");
      if (msg) msg.textContent = text;
      panel.hidden = false;
      panel.removeAttribute("hidden");
    }
    showError(text);
  }
  function hideLoadError() {
    var panel = document.getElementById("load-error");
    if (panel) panel.hidden = true;
    announceStatus("");
  }
  function setControlsDisabled(disabled) {
    document.querySelectorAll("#create-card-form button, #create-card-form input, #create-card-form select, .move-card-form button, .move-card-form select, .link-spec-form button, .link-spec-form select, .unlink-spec-button").forEach(function (node) { node.disabled = disabled; });
  }
  var mutationInFlight = false;
  var loadInFlight = false;
  function beginMutation() {
    if (mutationInFlight || loadInFlight) return false;
    mutationInFlight = true;
    setControlsDisabled(true);
    return true;
  }
  function endMutation(keepDisabled) {
    mutationInFlight = false;
    if (!keepDisabled) setControlsDisabled(false);
  }
  async function load() {
    if (loadInFlight) return;
    loadInFlight = true;
    setLoading(true);
    setControlsDisabled(true);
    hideLoadError();
    try {
      var colsData = await requestJson("/api/columns");
      var columns = Array.isArray(colsData) ? colsData : (colsData.columns || []);
      var cardsData = await requestJson("/api/cards?includeArchived=true");
      var cards = Array.isArray(cardsData) ? cardsData : (cardsData.cards || []);
      var specsData = await requestJson("/api/specs");
      var specs = Array.isArray(specsData) ? specsData : (specsData.specs || []);
      var linksByCard = {};
      var activeCards = cards.filter(function (c) { return !c.archived; });
      await Promise.all(activeCards.map(async function (card) {
        var data = await requestJson("/api/cards/" + encodeURIComponent(card.id) + "/links");
        linksByCard[card.id] = Array.isArray(data) ? data : (data.links || []);
      }));
      render(columns, cards, linksByCard, specs);
    } finally {
      setLoading(false);
      loadInFlight = false;
      if (!mutationInFlight) setControlsDisabled(false);
    }
    if (!mutationInFlight) {
      announceStatus("Board loaded");
    }
  }
  var createForm = document.getElementById("create-card-form");
  if (createForm) {
    createForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      var formData = new FormData(createForm);
      if (!beginMutation()) return;
      try {
        await requestJson("/api/cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: String(formData.get("title") || ""),
            description: String(formData.get("description") || ""),
            status: String(formData.get("status") || ""),
            kind: String(formData.get("kind") || "issue"),
            priority: String(formData.get("priority") || "medium")
          })
        });
        createForm.reset();
      } catch (error) {
        showError(error && error.message ? error.message : String(error));
        endMutation(false);
        return;
      }
      try {
        await load();
        announceStatus("Card created");
        endMutation(false);
      } catch (error) {
        showLoadError(error && error.message ? error.message : String(error));
        endMutation(false);
      }
    });
  }
  var retryButton = document.getElementById("retry-load");
  if (retryButton) {
    retryButton.addEventListener("click", function () {
      if (loadInFlight || mutationInFlight) return;
      load().catch(function (error) { showLoadError(error && error.message ? error.message : String(error)); });
    });
  }
  load().catch(function (error) { showLoadError(error && error.message ? error.message : String(error)); });
})();
`;

const DASHBOARD_CSS = `
*{box-sizing:border-box}
html,body{overflow-x:hidden}
body{margin:0;font-family:system-ui,sans-serif;background:#f3f5f7;color:#17202a;line-height:1.45}
.dashboard-header{background:#17202a;color:#f8fafc;padding:1.5rem 1rem}
.dashboard-header h1{margin:0 0 1rem;font-size:1.75rem}
.summary h2{margin:0 0 .5rem;font-size:1rem}
.summary-list{display:flex;flex-wrap:wrap;gap:.75rem;list-style:none;margin:0;padding:0}
.summary-list li{background:#243447;border-radius:.5rem;padding:.5rem .75rem}
.stat-value{font-weight:700}
.live-region{margin:0;padding:.5rem 1rem;color:#b91c1c;font-weight:600}
.live-region:empty{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.loading-indicator{margin:0;padding:.5rem 1rem;font-weight:600;color:#334155}
.loading-indicator[hidden]{display:none}
.error-panel{margin:.5rem 1rem;padding:.75rem 1rem;background:#fef2f2;border:1px solid #b91c1c;border-radius:.5rem;color:#991b1b;font-weight:600}
.error-panel[hidden]{display:none}
button:disabled,input:disabled,select:disabled{opacity:.55;cursor:not-allowed}
.dashboard-main{padding:1rem}
.create-card-form{display:flex;flex-wrap:wrap;gap:.75rem;align-items:end;background:#fff;border:1px solid #d5dce3;border-radius:.75rem;padding:1rem;margin-bottom:1rem}
label{display:flex;flex-direction:column;gap:.25rem;font-weight:600}
input,select,button{font:inherit}
input,select{max-width:100%;padding:.4rem;border:1px solid #9aa8b5;border-radius:.375rem;background:#fff;color:inherit}
button{cursor:pointer;border:1px solid #2563eb;background:#2563eb;color:#fff;border-radius:.375rem;padding:.4rem .75rem}
button:hover{background:#1d4ed8}
:focus-visible{outline:3px solid #1d4ed8;outline-offset:2px}
.columns{display:flex;gap:1rem;align-items:flex-start;overflow-x:auto;padding-bottom:1rem}
.column{flex:0 0 17rem;min-width:16rem;background:#e9eef2;border-radius:.75rem;padding:.75rem}
.column-title{margin:0 0 .75rem;font-size:1.05rem}
.card-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.75rem}
.card{background:#fff;border:1px solid #d5dce3;border-radius:.5rem;padding:.75rem;display:flex;flex-direction:column;gap:.4rem}
.card-title{font-weight:700;overflow-wrap:anywhere}
.card-description{margin:0;overflow-wrap:anywhere}
.card-meta,.empty-state{color:#52606d;font-size:.875rem}
.spec-link{background:#dbeafe;padding:0 .25rem;border-radius:.25rem;overflow-wrap:anywhere}
.unlink-spec-button{background:#fff;color:#b91c1c;border-color:#b91c1c;padding:.15rem .5rem}
.unlink-spec-button:hover{background:#fee2e2;color:#991b1b}
.specs-panel{margin-top:1rem}
.spec-item{overflow-wrap:anywhere}
@media (max-width:640px){
.columns{flex-direction:column;overflow-x:hidden;align-items:stretch}
.column{flex:none;width:100%;min-width:0}
.create-card-form{flex-direction:column;align-items:stretch}
.summary-list{flex-direction:column}
.dashboard-header,.dashboard-main{padding:1rem}
}
`;

export function renderBoardHtml(
  input?: BoardLikeForUi | RenderBoardHtmlOptions | readonly Card[],
  columnsArg?: readonly string[],
): string {
  let board: BoardLikeForUi | undefined;
  let options: RenderBoardHtmlOptions = {};
  let presetCards: readonly Card[] | undefined;

  if (Array.isArray(input)) {
    presetCards = input;
  } else if (isBoardLike(input)) {
    board = input;
  } else if (input && typeof input === "object") {
    options = input as RenderBoardHtmlOptions;
    board = options.board;
  }

  let columns: readonly string[] =
    columnsArg ?? options.columns ?? board?.listColumns?.() ?? [...DEFAULT_COLUMNS];
  if (columns.length === 0) columns = [...DEFAULT_COLUMNS];

  let cards: readonly Card[] = presetCards ?? options.cards ?? [];
  if (!presetCards && !options.cards && board?.listCards) {
    try {
      cards = board.listCards({ includeArchived: true });
    } catch {
      cards = [];
    }
  }

  let specs: readonly SpecSummary[] = options.specs ?? [];
  if (specs.length === 0 && board) {
    try {
      specs = board.discoverSpecs?.() ?? board.listSpecs?.() ?? [];
    } catch {
      specs = [];
    }
  }

  const activeCards = cards.filter((c) => !c.archived);

  const linksByCardId: Record<string, readonly SpecLink[]> = {
    ...(options.linksByCardId ?? {}),
    ...(options.links ?? {}),
  };
  if (board?.getSpecsForCard) {
    for (const card of activeCards) {
      if (!linksByCardId[card.id]) {
        try {
          linksByCardId[card.id] = board.getSpecsForCard(card.id);
        } catch {
          linksByCardId[card.id] = [];
        }
      }
    }
  }

  // Include any non-default column present on active cards, preserving order.
  const extraColumns = [...new Set(activeCards.map((c) => c.status))].filter(
    (s) => !columns.includes(s),
  );
  const allColumns = [...columns, ...extraColumns];

  const specOptions = specs
    .map(
      (spec) =>
        `<option value="${escapeHtml(spec.slug)}">${escapeHtml(spec.slug)}</option>`,
    )
    .join("");

  const columnHtml = allColumns
    .map((column) => {
      const columnCards = activeCards.filter((c) => c.status === column);
      const cardsHtml = columnCards
        .map((card) => {
          const links = linksByCardId[card.id] ?? [];
          const badges = links
            .map((link) => {
              const slug = link.specSlug || link.slug || link.specPath;
              return [
                `<span class="spec-link">${escapeHtml(slug)}</span>`,
                `<button type="button" class="unlink-spec-button" data-card-id="${escapeHtml(card.id)}" data-spec-slug="${escapeHtml(slug)}">Unlink</button>`,
              ].join(" ");
            })
            .join(" ");
          const optionsHtml = allColumns
            .map(
              (col) =>
                `<option value="${escapeHtml(col)}"${col === card.status ? " selected" : ""}>${escapeHtml(col)}</option>`,
            )
            .join("");
          return [
            `<li class="card" data-card-id="${escapeHtml(card.id)}">`,
            `<span class="card-title">${escapeHtml(card.title)}</span>`,
            card.description
              ? `<p class="card-description">${escapeHtml(card.description)}</p>`
              : "",
            `<span class="card-meta">${escapeHtml(card.kind)} / ${escapeHtml(card.priority)} / ${escapeHtml(card.status)}</span>`,
            badges ? `<span class="card-specs">${badges}</span>` : "",
            `<form class="move-card-form" data-card-id="${escapeHtml(card.id)}"><label>Move to <select name="status">${optionsHtml}</select></label><button type="submit" class="move-card-button">Move</button></form>`,
            `<form class="link-spec-form" data-card-id="${escapeHtml(card.id)}"><label>Link spec <select name="specRef">${specOptions}</select></label><button type="submit" class="link-spec-button">Link spec</button></form>`,
            `</li>`,
          ].join("");
        })
        .join("");
      const bodyHtml =
        cardsHtml ||
        `<li class="empty-state">No cards in this column yet</li>`;
      return `<section class="column" data-status="${escapeHtml(column)}"><h2 class="column-title">${escapeHtml(column)}</h2><ul class="card-list">${bodyHtml}</ul></section>`;
    })
    .join("");

  const specsHtml = specs
    .map(
      (spec) =>
        `<li class="spec-item"><span class="spec-link">${escapeHtml(spec.slug)}</span> ${escapeHtml(spec.title)}</li>`,
    )
    .join("");

  const statusOptions = allColumns
    .map((col) => `<option value="${escapeHtml(col)}">${escapeHtml(col)}</option>`)
    .join("");

  const perColumnStats = allColumns
    .map((column) => {
      const count = activeCards.filter((c) => c.status === column).length;
      return `<li><span class="stat-label">${escapeHtml(column)}</span>: <span class="stat-value" data-column-count="${escapeHtml(column)}">${count}</span></li>`;
    })
    .join("");

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<title>Board</title>",
    `<style>${DASHBOARD_CSS}</style>`,
    "</head>",
    "<body>",
    '<header class="dashboard-header">',
    "<h1>Board</h1>",
    '<section class="summary stats" aria-label="Board summary statistics">',
    '<h2 class="summary-title">Summary statistics</h2>',
    '<ul class="summary-list">',
    `<li><span class="stat-label">Total active cards</span>: <span class="stat-value" id="summary-total">${activeCards.length}</span></li>`,
    `<li><span class="stat-label">Discovered specs</span>: <span class="stat-value" id="summary-specs">${specs.length}</span></li>`,
    perColumnStats,
    "</ul>",
    "</section>",
    "</header>",
    '<p id="status-live" class="live-region" role="status" aria-live="polite"></p>',
    '<p id="board-loading" class="loading-indicator" aria-busy="true">Loading board...</p>',
    '<div id="load-error" class="error-panel" role="alert" hidden><span id="load-error-message"></span> <button id="retry-load" class="retry-button" type="button">Retry</button></div>',
    '<main class="dashboard-main">',
    '<form id="create-card-form" class="create-card-form">',
    '<label>Title <input name="title" required></label>',
    '<label>Description <input name="description"></label>',
    `<label>Status <select name="status">${statusOptions}</select></label>`,
    '<label>Kind <input name="kind" value="issue"></label>',
    '<label>Priority <input name="priority" value="medium"></label>',
    '<button type="submit">Create card</button>',
    "</form>",
    `<section id="columns" class="columns" aria-label="Board columns">${columnHtml}</section>`,
    `<section id="specs" class="specs-panel"><h2>Specs</h2><ul>${specsHtml}</ul></section>`,
    "</main>",
    `<script>${CLIENT_JS}</script>`,
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
