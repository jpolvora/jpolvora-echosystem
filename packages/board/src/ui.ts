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
  function render(columns, cards, linksByCard, specs) {
    var root = document.getElementById("columns");
    if (!root) return;
    root.replaceChildren();
    var specRoot = document.getElementById("specs");
    if (specRoot) {
      var specList = specRoot.querySelector("ul");
      if (specList) {
        specList.replaceChildren();
        (specs || []).forEach(function (spec) {
          specList.appendChild(el("li", "spec-item", spec.slug + " - " + spec.title));
        });
      }
    }
    columns.forEach(function (column) {
      var section = el("section", "column");
      section.setAttribute("data-status", column);
      section.appendChild(el("h2", "column-title", column));
      var list = el("ul", "card-list");
      cards.filter(function (c) { return c.status === column; }).forEach(function (card) {
        var item = el("li", "card");
        item.setAttribute("data-card-id", card.id);
        item.appendChild(el("span", "card-title", card.title));
        if (card.description) item.appendChild(el("p", "card-description", card.description));
        item.appendChild(el("span", "card-meta", card.kind + " / " + card.priority + " / " + card.status));
        var links = linksByCard[card.id] || [];
        links.forEach(function (link) {
          item.appendChild(el("span", "spec-link", link.specSlug || link.slug || link.specPath));
        });
        var form = document.createElement("form");
        form.className = "move-card-form";
        form.setAttribute("data-card-id", card.id);
        var select = document.createElement("select");
        select.name = "status";
        columns.forEach(function (col) {
          var opt = document.createElement("option");
          opt.value = col;
          opt.textContent = col;
          if (col === card.status) opt.selected = true;
          select.appendChild(opt);
        });
        var button = el("button", "move-card-button", "Move");
        button.type = "submit";
        form.appendChild(select);
        form.appendChild(button);
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          fetch("/api/cards/" + encodeURIComponent(card.id) + "/move", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: select.value })
          }).then(load).catch(function () {});
        });
        item.appendChild(form);
        list.appendChild(item);
      });
      section.appendChild(list);
      root.appendChild(section);
    });
  }
  async function load() {
    var colsData = await (await fetch("/api/columns")).json();
    var columns = Array.isArray(colsData) ? colsData : (colsData.columns || []);
    var cardsData = await (await fetch("/api/cards?includeArchived=true")).json();
    var cards = Array.isArray(cardsData) ? cardsData : (cardsData.cards || []);
    var specsData = await (await fetch("/api/specs")).json();
    var specs = Array.isArray(specsData) ? specsData : (specsData.specs || []);
    var linksByCard = {};
    await Promise.all(cards.map(async function (card) {
      try {
        var res = await fetch("/api/cards/" + encodeURIComponent(card.id) + "/links");
        var data = await res.json();
        linksByCard[card.id] = Array.isArray(data) ? data : (data.links || []);
      } catch (e) { linksByCard[card.id] = []; }
    }));
    render(columns, cards, linksByCard, specs);
  }
  var createForm = document.getElementById("create-card-form");
  if (createForm) {
    createForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var formData = new FormData(createForm);
      fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: String(formData.get("title") || ""),
          description: String(formData.get("description") || ""),
          status: String(formData.get("status") || ""),
          kind: String(formData.get("kind") || "issue"),
          priority: String(formData.get("priority") || "medium")
        })
      }).then(function () { createForm.reset(); return load(); }).catch(function () {});
    });
  }
  load().catch(function () {});
})();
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

  const linksByCardId: Record<string, readonly SpecLink[]> = {
    ...(options.linksByCardId ?? {}),
    ...(options.links ?? {}),
  };
  if (board?.getSpecsForCard) {
    for (const card of cards) {
      if (!linksByCardId[card.id]) {
        try {
          linksByCardId[card.id] = board.getSpecsForCard(card.id);
        } catch {
          linksByCardId[card.id] = [];
        }
      }
    }
  }

  // Include any non-default column present on cards, preserving order.
  const extraColumns = [...new Set(cards.map((c) => c.status))].filter(
    (s) => !columns.includes(s),
  );
  const allColumns = [...columns, ...extraColumns];

  const columnHtml = allColumns
    .map((column) => {
      const columnCards = cards.filter((c) => c.status === column);
      const cardsHtml = columnCards
        .map((card) => {
          const links = linksByCardId[card.id] ?? [];
          const badges = links
            .map(
              (link) =>
                `<span class="spec-link">${escapeHtml(link.specSlug || link.slug || link.specPath)}</span>`,
            )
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
            `</li>`,
          ].join("");
        })
        .join("");
      return `<section class="column" data-status="${escapeHtml(column)}"><h2 class="column-title">${escapeHtml(column)}</h2><ul class="card-list">${cardsHtml}</ul></section>`;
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

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    "<title>Board</title>",
    "<style>body{font-family:system-ui,sans-serif;margin:1rem}.columns{display:flex;gap:1rem;flex-wrap:wrap}.column{min-width:12rem}.card{border:1px solid #888;padding:.5rem;margin:.5rem 0;list-style:none}.spec-link{background:#ddd;padding:0 .25rem}</style>",
    "</head>",
    "<body>",
    "<h1>Board</h1>",
    '<form id="create-card-form" class="create-card-form">',
    '<label>Title <input name="title" required></label>',
    '<label>Description <input name="description"></label>',
    `<label>Status <select name="status">${statusOptions}</select></label>`,
    '<label>Kind <input name="kind" value="issue"></label>',
    '<label>Priority <input name="priority" value="medium"></label>',
    '<button type="submit">Create card</button>',
    "</form>",
    `<section id="columns" class="columns">${columnHtml}</section>`,
    `<section id="specs"><h2>Specs</h2><ul>${specsHtml}</ul></section>`,
    `<script>${CLIENT_JS}</script>`,
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
