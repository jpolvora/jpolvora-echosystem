export const DEFAULT_COLUMNS = [
  "backlog",
  "ready",
  "in_progress",
  "review",
  "done",
] as const;

/** A status is a configured board column name. */
export type CardStatus = string;

export type CardKind = "issue" | "ticket" | "spec" | "task" | (string & {});

export type CardPriority =
  | "low"
  | "medium"
  | "high"
  | "urgent"
  | (string & {});

export interface Card {
  id: string;
  title: string;
  description: string;
  status: CardStatus;
  kind: CardKind;
  priority: CardPriority;
  position: number;
  archived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SpecLink {
  cardId: string;
  specSlug: string;
  /** Alias of specSlug. */
  slug: string;
  /** Normalized forward-slash path relative to `.sdw/specs/` (e.g. `00001-example.md`). */
  specPath: string;
  /** Alias of specPath. */
  path: string;
  title: string | null;
  status: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SpecSummary {
  slug: string;
  title: string;
  status: string | null;
  specPath: string;
  path: string;
  absolutePath: string;
}

export interface CreateCardInput {
  id?: string;
  title: string;
  description?: string;
  status?: CardStatus;
  kind?: CardKind;
  priority?: CardPriority;
  position?: number;
}

export interface UpdateCardInput {
  title?: string;
  description?: string;
  status?: CardStatus;
  kind?: CardKind;
  priority?: CardPriority;
  position?: number;
}

export interface CardFilter {
  status?: CardStatus;
  /** Alias for status (the board column name). */
  column?: CardStatus;
  kind?: CardKind;
  priority?: CardPriority;
  specSlug?: string;
  includeArchived?: boolean;
  archived?: boolean;
}

export const BOARD_EVENTS = {
  cardCreated: "board.card.created",
  cardUpdated: "board.card.updated",
  cardMoved: "board.card.moved",
  cardArchived: "board.card.archived",
  specLinked: "board.spec.linked",
  specUnlinked: "board.spec.unlinked",
} as const;

export type BoardEventType =
  (typeof BOARD_EVENTS)[keyof typeof BOARD_EVENTS];

export type BoardEventName = BoardEventType;

export interface CardEventPayload {
  card: Card;
  cardId: string;
  fromStatus?: CardStatus;
  previousStatus?: CardStatus;
  toStatus?: CardStatus;
  status?: CardStatus;
}

export type BoardEventPayload = CardEventPayload | SpecLinkEventPayload;

export interface SpecLinkEventPayload {
  cardId: string;
  specSlug: string;
  specPath: string;
  link: SpecLink;
}
