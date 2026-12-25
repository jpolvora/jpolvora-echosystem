import { randomUUID } from "node:crypto";
import { basename, resolve } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { EventBus } from "@jpolvora-echosystem/core";
import { openBoardDb, resolveDefaultDbPath } from "./db.js";
import {
  discoverSpecsReadOnly,
  readSpecSummary,
  resolveExistingSpecPath,
  resolveSpecPath,
} from "./spec-links.js";
import {
  BOARD_EVENTS,
  DEFAULT_COLUMNS,
  type Card,
  type CardFilter,
  type CardPriority,
  type CardStatus,
  type CreateCardInput,
  type SpecLink,
  type SpecSummary,
  type UpdateCardInput,
} from "./types.js";

export interface BoardEventPublisher {
  publish(event: {
    type: string;
    source: string;
    payload?: unknown;
  }): Promise<unknown> | unknown;
}

export interface CreateBoardServiceOptions {
  workspaceRoot?: string;
  root?: string;
  dbPath?: string;
  eventBus?: BoardEventPublisher | EventBus;
  bus?: BoardEventPublisher | EventBus;
  columns?: readonly string[];
}

export type BoardServiceOptions = CreateBoardServiceOptions;

interface CardRow {
  id: string;
  title: string;
  description: string;
  status: string;
  kind: string;
  priority: string;
  position: number;
  archived: number;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

interface LinkRow {
  card_id: string;
  spec_slug: string;
  spec_path: string;
  spec_title: string | null;
  spec_status: string | null;
  created_at: string;
  updated_at: string;
}

function rowToCard(row: CardRow): Card {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    status: row.status,
    kind: row.kind as Card["kind"],
    priority: row.priority as CardPriority,
    position: Number(row.position),
    archived: Number(row.archived) !== 0,
    archivedAt: row.archived_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToLink(row: LinkRow): SpecLink {
  return {
    cardId: row.card_id,
    specSlug: row.spec_slug,
    slug: row.spec_slug,
    specPath: row.spec_path,
    path: row.spec_path,
    title: row.spec_title ?? null,
    status: row.spec_status ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeSlug(ref: string): string {
  let value = ref.replace(/\\/g, "/").trim();
  while (value.startsWith("./")) value = value.slice(2);
  if (value.startsWith(".sdw/specs/")) value = value.slice(".sdw/specs/".length);
  else if (value.startsWith(".sdw/")) value = value.slice(".sdw/".length);
  else if (value.startsWith("specs/")) value = value.slice("specs/".length);
  value = basename(value);
  return value.replace(/\.md$/i, "").toLowerCase();
}

export class BoardService {
  readonly workspaceRoot: string;
  readonly dbPath: string;
  readonly columns: readonly string[];
  readonly eventBus: BoardEventPublisher;
  readonly db: DatabaseSync;

  constructor(
    optionsOrWorkspaceRoot?: CreateBoardServiceOptions | string,
    maybeDbPathOrOptions?: string | CreateBoardServiceOptions,
    maybeEventBus?: BoardEventPublisher,
  ) {
    let options: CreateBoardServiceOptions = {};
    if (typeof optionsOrWorkspaceRoot === "string") {
      options.workspaceRoot = optionsOrWorkspaceRoot;
    } else if (optionsOrWorkspaceRoot) {
      options = { ...optionsOrWorkspaceRoot };
    }
    if (typeof maybeDbPathOrOptions === "string") {
      options.dbPath = maybeDbPathOrOptions;
    } else if (maybeDbPathOrOptions) {
      options = { ...maybeDbPathOrOptions, ...options };
      if (maybeDbPathOrOptions.dbPath && !optionsOrWorkspaceRoot) {
        options.dbPath = maybeDbPathOrOptions.dbPath;
      }
    }
    if (maybeEventBus) options.eventBus = maybeEventBus;

    const workspaceRoot = options.workspaceRoot ?? options.root ?? process.cwd();
    this.workspaceRoot = resolve(workspaceRoot);

    const columns = options.columns && options.columns.length > 0
      ? [...new Set(options.columns)]
      : [...DEFAULT_COLUMNS];
    this.columns = columns;

    this.eventBus = (options.eventBus ?? options.bus ?? new EventBus()) as BoardEventPublisher;

    this.dbPath = options.dbPath
      ? options.dbPath === ":memory:"
        ? options.dbPath
        : resolve(options.dbPath)
      : resolveDefaultDbPath(this.workspaceRoot);
    this.db = openBoardDb(this.dbPath);
  }

  close(): void {
    try {
      this.db.close();
    } catch {
      // Already closed; close() stays idempotent.
    }
  }

  /** Alias for close(). */
  dispose(): void {
    this.close();
  }

  listColumns(): string[] {
    return [...this.columns];
  }

  discoverSpecs(): SpecSummary[] {
    return discoverSpecsReadOnly(this.workspaceRoot);
  }

  /** Alias matching the read-only discovery helper name. */
  listSpecs(): SpecSummary[] {
    return this.discoverSpecs();
  }

  async createCard(input: CreateCardInput): Promise<Card> {
    if (!input || typeof input.title !== "string" || input.title.trim() === "") {
      throw new Error("title is required to create a card");
    }
    const status = input.status ?? this.columns[0];
    this.assertValidStatus(status);
    const position = input.position !== undefined
      ? this.assertPosition(input.position)
      : this.nextPosition(status);
    const now = new Date().toISOString();
    const card: Card = {
      id: input.id && typeof input.id === "string" ? input.id : randomUUID(),
      title: input.title,
      description: input.description ?? "",
      status,
      kind: input.kind ?? "issue",
      priority: input.priority ?? "medium",
      position,
      archived: false,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    try {
      this.db.prepare(
        `INSERT INTO cards (id, title, description, status, kind, priority, position, archived, archived_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`,
      ).run(card.id, card.title, card.description, card.status, card.kind, card.priority, card.position, card.createdAt, card.updatedAt);
    } catch (error) {
      throw new Error(`failed to create card ${card.id}: ${(error as Error).message ?? String(error)}`);
    }
    await this.emit(BOARD_EVENTS.cardCreated, { card, cardId: card.id, id: card.id });
    return card;
  }

  getCard(cardId: string): Card | null {
    if (typeof cardId !== "string" || cardId.trim() === "") return null;
    const row = this.db.prepare("SELECT * FROM cards WHERE id = ?").get(cardId) as CardRow | undefined;
    return row ? rowToCard(row) : null;
  }

  listCards(filter: CardFilter = {}): Card[] {
    const clauses: string[] = [];
    const params: unknown[] = [];
    const statusFilter = filter.status ?? filter.column;
    if (statusFilter !== undefined) {
      clauses.push("status = ?");
      params.push(statusFilter);
    }
    if (filter.kind !== undefined) {
      clauses.push("LOWER(kind) = LOWER(?)");
      params.push(filter.kind);
    }
    if (filter.priority !== undefined) {
      clauses.push("LOWER(priority) = LOWER(?)");
      params.push(filter.priority);
    }
    if (filter.specSlug !== undefined && filter.specSlug !== "") {
      const slug = normalizeSlug(filter.specSlug);
      clauses.push(
        `EXISTS (SELECT 1 FROM card_spec_links l WHERE l.card_id = cards.id
           AND (LOWER(l.spec_slug) = ? OR LOWER(l.spec_path) = ? OR LOWER(l.spec_path) = ?))`,
      );
      params.push(slug, `${slug}.md`, slug);
    }
    const includeArchived = filter.includeArchived ?? (filter.archived !== undefined ? filter.archived : false);
    if (!includeArchived) clauses.push("archived = 0");

    const sql = `SELECT * FROM cards${clauses.length ? ` WHERE ${clauses.join(" AND ")}` : ""}`;
    const rows = this.db.prepare(sql).all(...(params as never[])) as unknown as CardRow[];
    return rows.map(rowToCard).sort((a, b) => this.compareCards(a, b));
  }

  async updateCard(cardId: string, input: UpdateCardInput = {}): Promise<Card> {
    const existing = this.requireCard(cardId);
    const next: Card = { ...existing };
    if (input.title !== undefined) {
      if (typeof input.title !== "string" || input.title.trim() === "") {
        throw new Error("title must be a non-empty string");
      }
      next.title = input.title;
    }
    if (input.description !== undefined) next.description = input.description;
    if (input.kind !== undefined) next.kind = input.kind;
    if (input.priority !== undefined) next.priority = input.priority;
    if (input.status !== undefined) {
      this.assertValidStatus(input.status);
      next.status = input.status;
    }
    if (input.position !== undefined) next.position = this.assertPosition(input.position);
    next.updatedAt = new Date().toISOString();
    this.db.prepare(
      `UPDATE cards SET title = ?, description = ?, status = ?, kind = ?, priority = ?, position = ?, updated_at = ? WHERE id = ?`,
    ).run(next.title, next.description, next.status, next.kind, next.priority, next.position, next.updatedAt, next.id);
    await this.emit(BOARD_EVENTS.cardUpdated, { card: next, cardId: next.id, id: next.id });
    return next;
  }

  async moveCard(
    cardId: string,
    statusOrInput: CardStatus | { status: CardStatus; position?: number },
    positionArg?: number,
  ): Promise<Card> {
    const targetStatus = typeof statusOrInput === "string" ? statusOrInput : statusOrInput?.status;
    const explicitPosition = positionArg ?? (typeof statusOrInput === "object" ? statusOrInput?.position : undefined);
    // Validate the transition before reading/writing so an invalid status
    // leaves the card untouched and emits no event (AC8).
    this.assertValidStatus(targetStatus as string);
    const existing = this.requireCard(cardId);
    const fromStatus = existing.status;
    const position = explicitPosition !== undefined
      ? this.assertPosition(explicitPosition)
      : this.nextPosition(targetStatus as string, existing.id);
    const updated: Card = {
      ...existing,
      status: targetStatus as string,
      position,
      updatedAt: new Date().toISOString(),
    };
    this.db.prepare("UPDATE cards SET status = ?, position = ?, updated_at = ? WHERE id = ?")
      .run(updated.status, updated.position, updated.updatedAt, updated.id);
    await this.emit(BOARD_EVENTS.cardMoved, {
      card: updated,
      cardId: updated.id,
      id: updated.id,
      fromStatus,
      previousStatus: fromStatus,
      toStatus: updated.status,
      status: updated.status,
    });
    return updated;
  }

  async archiveCard(cardId: string): Promise<Card> {
    const existing = this.requireCard(cardId);
    if (existing.archived) return existing;
    const now = new Date().toISOString();
    const updated: Card = { ...existing, archived: true, archivedAt: now, updatedAt: now };
    this.db.prepare("UPDATE cards SET archived = 1, archived_at = ?, updated_at = ? WHERE id = ?")
      .run(now, now, updated.id);
    await this.emit(BOARD_EVENTS.cardArchived, { card: updated, cardId: updated.id, id: updated.id });
    return updated;
  }

  async linkSpec(
    cardIdOrInput: string | { cardId: string; specRef: string },
    specRef?: string,
  ): Promise<SpecLink> {
    const cardId = typeof cardIdOrInput === "object" ? cardIdOrInput.cardId : cardIdOrInput;
    const ref = typeof cardIdOrInput === "object" ? cardIdOrInput.specRef : specRef;
    if (typeof cardId !== "string" || cardId.trim() === "") {
      throw new Error("cardId is required to link a spec: card not found (missing cardId)");
    }
    // Validate card and spec (containment + existence) before any write or
    // event, so rejected links leave no row and emit nothing (AC7).
    this.requireCard(cardId);
    if (typeof ref !== "string" || ref.trim() === "") {
      throw new Error("specRef is required to link a spec: unknown spec file");
    }
    const absolutePath = resolveExistingSpecPath(this.workspaceRoot, ref);
    const summary = readSpecSummary(this.workspaceRoot, basename(absolutePath));
    void resolveSpecPath(this.workspaceRoot, ref);

    const existingRow = this.db.prepare(
      "SELECT * FROM card_spec_links WHERE card_id = ? AND spec_slug = ?",
    ).get(cardId, summary.slug) as LinkRow | undefined;
    if (existingRow) {
      // Idempotent duplicate link: return the existing link, no new event.
      return rowToLink(existingRow);
    }

    const now = new Date().toISOString();
    this.db.prepare(
      `INSERT INTO card_spec_links (card_id, spec_slug, spec_path, spec_title, spec_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(cardId, summary.slug, summary.specPath, summary.title, summary.status, now, now);
    const row = this.db.prepare(
      "SELECT * FROM card_spec_links WHERE card_id = ? AND spec_slug = ?",
    ).get(cardId, summary.slug) as unknown as LinkRow;
    const link = rowToLink(row);
    await this.emit(BOARD_EVENTS.specLinked, {
      cardId,
      specSlug: link.specSlug,
      specPath: link.specPath,
      link,
    });
    return link;
  }

  async unlinkSpec(
    cardIdOrInput: string | { cardId: string; specRef: string },
    specRef?: string,
  ): Promise<SpecLink | null> {
    const cardId = typeof cardIdOrInput === "object" ? cardIdOrInput.cardId : cardIdOrInput;
    const ref = typeof cardIdOrInput === "object" ? cardIdOrInput.specRef : specRef;
    if (typeof cardId !== "string" || cardId.trim() === "") {
      throw new Error("cardId is required to unlink a spec: card not found (missing cardId)");
    }
    this.requireCard(cardId);
    if (typeof ref !== "string" || ref.trim() === "") {
      throw new Error("specRef is required to unlink a spec");
    }
    // Containment is enforced even when unlinking; existence is not required
    // so a link to a since-removed spec file can still be cleaned up.
    resolveSpecPath(this.workspaceRoot, ref);
    let slug = normalizeSlug(ref);
    let fileName = `${slug}.md`;
    try {
      const absolutePath = resolveExistingSpecPath(this.workspaceRoot, ref);
      const summary = readSpecSummary(this.workspaceRoot, basename(absolutePath));
      slug = summary.slug;
      fileName = summary.specPath;
    } catch {
      // Fall through with the normalized slug/path candidates.
    }
    const row = this.db.prepare(
      `SELECT * FROM card_spec_links WHERE card_id = ?
         AND (LOWER(spec_slug) = ? OR LOWER(spec_path) = ? OR LOWER(spec_path) = ?)`,
    ).get(cardId, slug, fileName, slug) as LinkRow | undefined;
    if (!row) return null;
    this.db.prepare("DELETE FROM card_spec_links WHERE card_id = ? AND spec_slug = ?")
      .run(row.card_id, row.spec_slug);
    const link = rowToLink(row);
    await this.emit(BOARD_EVENTS.specUnlinked, {
      cardId,
      specSlug: link.specSlug,
      specPath: link.specPath,
      link,
    });
    return link;
  }

  getSpecsForCard(cardId: string): SpecLink[] {
    if (typeof cardId !== "string" || cardId.trim() === "") return [];
    const rows = this.db.prepare(
      "SELECT * FROM card_spec_links WHERE card_id = ? ORDER BY spec_slug ASC, spec_path ASC",
    ).all(cardId) as unknown as LinkRow[];
    return rows.map(rowToLink);
  }

  getCardsForSpec(specSlug: string | { specSlug?: string; slug?: string }): Card[] {
    const ref = typeof specSlug === "object" && specSlug !== null ? (specSlug.specSlug ?? specSlug.slug ?? "") : specSlug;
    if (typeof ref !== "string" || ref.trim() === "") return [];
    const slug = normalizeSlug(ref);
    const rows = this.db.prepare(
      `SELECT cards.* FROM cards
       JOIN card_spec_links l ON l.card_id = cards.id
       WHERE LOWER(l.spec_slug) = ? OR LOWER(l.spec_path) = ? OR LOWER(l.spec_path) = ?
       ORDER BY cards.created_at ASC, cards.id ASC`,
    ).all(slug, `${slug}.md`, slug) as unknown as CardRow[];
    // Dedupe by card id (a link matches at most once via PK, but be safe),
    // then apply the canonical board ordering.
    const byId = new Map<string, Card>();
    for (const row of rows) byId.set(row.id, rowToCard(row));
    return [...byId.values()].sort((a, b) => this.compareCards(a, b));
  }

  private compareCards(a: Card, b: Card): number {
    const indexA = this.columns.indexOf(a.status);
    const indexB = this.columns.indexOf(b.status);
    const ca = indexA === -1 ? this.columns.length : indexA;
    const cb = indexB === -1 ? this.columns.length : indexB;
    if (ca !== cb) return ca - cb;
    if (a.position !== b.position) return a.position - b.position;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }

  private assertValidStatus(status: unknown): asserts status is string {
    if (typeof status !== "string" || !this.columns.includes(status)) {
      throw new Error(
        `invalid status: "${String(status)}" is not one of the board columns [${this.columns.join(", ")}]`,
      );
    }
  }

  private assertPosition(position: number): number {
    if (!Number.isInteger(position) || position < 0) {
      throw new Error(`position must be a non-negative integer, got: ${position}`);
    }
    return position;
  }

  private nextPosition(status: string, excludeCardId?: string): number {
    const row = excludeCardId
      ? this.db.prepare(
          "SELECT COALESCE(MAX(position), -1) AS max_pos FROM cards WHERE status = ? AND id != ?",
        ).get(status, excludeCardId)
      : this.db.prepare(
          "SELECT COALESCE(MAX(position), -1) AS max_pos FROM cards WHERE status = ?",
        ).get(status);
    return Number((row as { max_pos: number }).max_pos) + 1;
  }

  private requireCard(cardId: string): Card {
    if (typeof cardId !== "string" || cardId.trim() === "") {
      throw new Error("cardId is required: card not found (missing cardId)");
    }
    const card = this.getCard(cardId);
    if (!card) throw new Error(`card not found: ${cardId}`);
    return card;
  }

  private async emit(type: string, payload: unknown): Promise<void> {
    try {
      await this.eventBus.publish({ type, source: "board", payload });
    } catch {
      // The row already committed; a failing subscriber (or stub) must not
      // turn a committed mutation into a caller-visible failure.
    }
  }
}

export function createBoardService(
  optionsOrWorkspaceRoot?: CreateBoardServiceOptions | string,
  maybeDbPathOrOptions?: string | CreateBoardServiceOptions,
  maybeEventBus?: BoardEventPublisher,
): BoardService {
  return new BoardService(
    optionsOrWorkspaceRoot as CreateBoardServiceOptions,
    maybeDbPathOrOptions as string,
    maybeEventBus,
  );
}
