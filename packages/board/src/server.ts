import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { BoardService, createBoardService } from "./service.js";
import type {
  CardFilter,
  CreateCardInput,
  UpdateCardInput,
} from "./types.js";
import { renderBoardHtml } from "./ui.js";

export const DEFAULT_BOARD_HOST = "127.0.0.1";
export const DEFAULT_BOARD_PORT = 4310;
export const DEFAULT_BODY_LIMIT = 1024 * 1024;

export interface BoardServerOptions {
  board?: BoardService;
  service?: BoardService;
  boardService?: BoardService;
  workspaceRoot?: string;
  workspace?: string;
  root?: string;
  dbPath?: string;
  host?: string;
  port?: number;
  bodyLimit?: number;
  maxBodyBytes?: number;
  bodySizeLimit?: number;
  limit?: number;
}

export interface StartedBoardServer {
  server: Server;
  board: BoardService;
  host: string;
  port: number;
  url: string;
  close(callback?: () => void): Promise<void>;
  address(): AddressInfo | string | null;
}

export type BoardServerHandle = StartedBoardServer;

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function isBoardLike(value: unknown): value is BoardService {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as BoardService).createCard === "function" &&
    typeof (value as BoardService).listCards === "function"
  );
}

interface ResolvedBoard {
  board: BoardService;
  owned: boolean;
  bodyLimit: number;
  host?: string;
  port?: number;
}

function resolveOptions(
  input?: BoardService | BoardServerOptions,
): BoardServerOptions {
  if (!input) return {};
  if (isBoardLike(input)) return { board: input };
  return input as BoardServerOptions;
}

function resolveBoard(input?: BoardService | BoardServerOptions): ResolvedBoard {
  const options = resolveOptions(input);
  const bodyLimit =
    options.bodyLimit ?? options.maxBodyBytes ?? options.bodySizeLimit ?? options.limit ?? DEFAULT_BODY_LIMIT;
  const board = options.board ?? options.service ?? options.boardService;
  if (board) {
    return { board, owned: false, bodyLimit, host: options.host, port: options.port };
  }
  const created = createBoardService({
    workspaceRoot: options.workspaceRoot ?? options.workspace ?? options.root,
    dbPath: options.dbPath,
  });
  return { board: created, owned: true, bodyLimit, host: options.host, port: options.port };
}

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  const body = JSON.stringify(value);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body);
}

function sendError(res: ServerResponse, status: number, message: string): void {
  sendJson(res, status, { error: message });
}

function errorStatusFor(error: unknown): number {
  if (error instanceof HttpError) return error.status;
  const message = error instanceof Error ? error.message : String(error);
  if (/cardId is required/i.test(message)) return 400;
  if (/specRef is required|spec path escapes|outside containment|invalid status/i.test(message)) return 400;
  if (/card not found/i.test(message)) return 404;
  if (/spec file not found|unknown spec/i.test(message)) return 404;
  if (/not found/i.test(message)) return 404;
  if (
    /title is required|title must|position must|is required|must be a non-empty|malformed/i.test(
      message,
    )
  ) {
    return 400;
  }
  return 500;
}

function errorMessageFor(error: unknown, status: number): string {
  if (status === 500) return "internal server error";
  return error instanceof Error ? error.message : String(error);
}

async function readBody(req: IncomingMessage, limit: number): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  let exceeded = false;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string);
    total += buf.length;
    if (total > limit) {
      exceeded = true;
      // Drain without retaining oversized payloads.
      chunks.length = 0;
    } else if (!exceeded) {
      chunks.push(buf);
    }
  }
  if (exceeded) {
    throw new HttpError(413, `request body exceeds size limit of ${limit} bytes`);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function parseJsonBody(req: IncomingMessage, limit: number): Promise<Record<string, unknown>> {
  const raw = await readBody(req, limit);
  if (raw.trim() === "") return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "malformed JSON in request body");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new HttpError(400, "request body must be a JSON object");
  }
  return parsed as Record<string, unknown>;
}

function parseBool(value: string | null | undefined): boolean | undefined {
  if (value === null || value === undefined) return undefined;
  if (value === "true" || value === "1" || value === "yes") return true;
  if (value === "false" || value === "0" || value === "no") return false;
  return undefined;
}

function pickString(body: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const v = body[key];
    if (typeof v === "string" && v !== "") return v;
  }
  return undefined;
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new HttpError(400, "malformed URI encoding in request path");
  }
}

function mergeInputs(
  input?: BoardService | BoardServerOptions,
  rest?: BoardService | BoardServerOptions,
): BoardServerOptions {
  if (isBoardLike(input)) return { ...(resolveOptions(rest)), board: input };
  if (isBoardLike(rest)) return { ...(resolveOptions(input)), board: rest };
  return { ...resolveOptions(input), ...resolveOptions(rest) };
}

export function createBoardServer(
  input?: BoardService | BoardServerOptions,
  rest?: BoardService | BoardServerOptions,
): Server {
  const { board, owned, bodyLimit } = resolveBoard(mergeInputs(input, rest));

  const server = createServer(async (req, res) => {
    try {
      await handleRequest(req, res, board, bodyLimit);
    } catch (error) {
      const status = errorStatusFor(error);
      if (!res.headersSent) {
        sendError(res, status, errorMessageFor(error, status));
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (owned) {
    server.on("close", () => {
      try {
        board.close();
      } catch {
        // Idempotent close.
      }
    });
  }
  (server as unknown as { board: BoardService }).board = board;

  // Default a bare listen(port) to loopback as well; an explicit host wins.
  const originalListen = server.listen.bind(server);
  (server as unknown as { listen: (...args: unknown[]) => Server }).listen =
    (...args: unknown[]) => {
      if (typeof args[0] === "number") {
        if (args.length === 1) return originalListen(args[0], DEFAULT_BOARD_HOST);
        if (typeof args[1] === "function") {
          return originalListen(args[0], DEFAULT_BOARD_HOST, args[1] as () => void);
        }
      } else if (
        args[0] !== null &&
        typeof args[0] === "object" &&
        !Array.isArray(args[0]) &&
        !(args[0] as { host?: unknown }).host
      ) {
        return originalListen(
          { ...(args[0] as Record<string, unknown>), host: DEFAULT_BOARD_HOST },
          ...(args.slice(1) as never[]),
        );
      }
      return (originalListen as (...a: unknown[]) => Server)(...args);
    };
  return server;
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  board: BoardService,
  bodyLimit: number,
): Promise<void> {
  const method = req.method ?? "GET";
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const pathname = url.pathname;

  if (method === "GET" && pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(renderBoardHtml({ board }));
    return;
  }

  if (method === "GET" && pathname === "/api/health") {
    sendJson(res, 200, { ok: true, status: "ok" });
    return;
  }

  if (method === "GET" && pathname === "/api/columns") {
    sendJson(res, 200, board.listColumns());
    return;
  }

  if (method === "GET" && pathname === "/api/specs") {
    const specs =
      typeof board.discoverSpecs === "function"
        ? board.discoverSpecs()
        : board.listSpecs();
    sendJson(res, 200, specs);
    return;
  }

  // Extra link-creation form: POST /api/links { cardId, specRef }
  if (method === "POST" && pathname === "/api/links") {
    const body = await parseJsonBody(req, bodyLimit);
    const cardId = pickString(body, "cardId", "card_id", "id");
    if (!cardId) throw new HttpError(400, "cardId is required: card not found (missing cardId)");
    const specRef = pickString(body, "specRef", "specSlug", "slug", "specPath", "path", "spec");
    if (!specRef) throw new HttpError(400, "specRef is required to link a spec");
    const link = await board.linkSpec(cardId, specRef);
    sendJson(res, 201, link);
    return;
  }

  const rawParts = pathname.split("/").filter((p) => p.length > 0);
  const parts = rawParts.map(decodeSegment);

  // /api/cards
  if (parts.length === 2 && parts[0] === "api" && parts[1] === "cards") {
    if (method === "GET") {
      const q = url.searchParams;
      const status = q.get("status") ?? q.get("column") ?? undefined;
      if (status !== undefined && !board.listColumns().includes(status)) {
        throw new HttpError(
          400,
          `invalid status: "${status}" is not one of the board columns [${board.listColumns().join(", ")}]`,
        );
      }
      const filter: CardFilter = {};
      if (status !== undefined) filter.status = status;
      const kind = q.get("kind") ?? undefined;
      if (kind !== undefined) filter.kind = kind;
      const priority = q.get("priority") ?? undefined;
      if (priority !== undefined) filter.priority = priority;
      const specSlug = q.get("specSlug") ?? q.get("spec") ?? q.get("slug") ?? undefined;
      if (specSlug !== undefined) filter.specSlug = specSlug;
      const includeArchived =
        parseBool(q.get("includeArchived")) ?? parseBool(q.get("archived"));
      if (includeArchived !== undefined) filter.includeArchived = includeArchived;
      sendJson(res, 200, board.listCards(filter));
      return;
    }
    if (method === "POST") {
      const body = await parseJsonBody(req, bodyLimit);
      const source =
        typeof body.card === "object" && body.card !== null && !("title" in body)
          ? (body.card as Record<string, unknown>)
          : body;
      const input: CreateCardInput = {
        title: source.title as string,
      };
      if (typeof source.description === "string") input.description = source.description;
      if (typeof source.status === "string") input.status = source.status;
      else if (source.status !== undefined) input.status = source.status as string;
      if (typeof source.kind === "string") input.kind = source.kind;
      if (typeof source.priority === "string") input.priority = source.priority;
      if (source.position !== undefined) input.position = source.position as number;
      if (typeof source.id === "string") input.id = source.id;
      const card = await board.createCard(input);
      sendJson(res, 201, card);
      return;
    }
    sendError(res, 404, `route not found: ${method} ${pathname}`);
    return;
  }

  // /api/cards/:id[/...]
  if (parts.length >= 3 && parts[0] === "api" && parts[1] === "cards") {
    const cardId = parts[2];

    if (parts.length === 3) {
      if (method === "GET") {
        const card = board.getCard(cardId);
        if (!card) throw new HttpError(404, `card not found: ${cardId}`);
        sendJson(res, 200, card);
        return;
      }
      if (method === "PATCH" || method === "PUT") {
        const body = await parseJsonBody(req, bodyLimit);
        const input: UpdateCardInput = {};
        if (body.title !== undefined) input.title = body.title as string;
        if (body.description !== undefined) input.description = body.description as string;
        if (body.kind !== undefined) input.kind = body.kind as string;
        if (body.priority !== undefined) input.priority = body.priority as string;
        if (body.status !== undefined) input.status = body.status as string;
        if (body.position !== undefined) input.position = body.position as number;
        if (Object.keys(input).length === 0) {
          throw new HttpError(400, "no updatable fields in request body");
        }
        const card = await board.updateCard(cardId, input);
        sendJson(res, 200, card);
        return;
      }
      sendError(res, 404, `route not found: ${method} ${pathname}`);
      return;
    }

    if (parts.length === 4 && parts[3] === "move" && method === "POST") {
      const body = await parseJsonBody(req, bodyLimit);
      const target = pickString(body, "status", "toStatus", "to", "column", "targetStatus");
      if (!target) {
        // Missing/invalid status must not mutate state.
        await board.moveCard(cardId, target as string);
        return;
      }
      const position = body.position !== undefined ? (body.position as number) : undefined;
      const card = await board.moveCard(cardId, target, position);
      sendJson(res, 200, card);
      return;
    }

    if (parts.length === 4 && parts[3] === "archive" && method === "POST") {
      // Drain/validate any body without requiring one.
      await parseJsonBody(req, bodyLimit).catch((e) => {
        if (e instanceof HttpError && e.status === 400 && /malformed|must be/.test(e.message)) throw e;
        if (e instanceof HttpError) throw e;
        return {};
      });
      const card = await board.archiveCard(cardId);
      sendJson(res, 200, card);
      return;
    }

    if (parts.length === 4 && parts[3] === "links") {
      if (method === "GET") {
        const card = board.getCard(cardId);
        if (!card) throw new HttpError(404, `card not found: ${cardId}`);
        sendJson(res, 200, board.getSpecsForCard(cardId));
        return;
      }
      if (method === "POST") {
        const body = await parseJsonBody(req, bodyLimit);
        const bodyCardId = pickString(body, "cardId");
        const effectiveCardId = cardId || bodyCardId || "";
        if (!effectiveCardId) {
          throw new HttpError(400, "cardId is required: card not found (missing cardId)");
        }
        const specRef = pickString(body, "specRef", "specSlug", "slug", "specPath", "path", "spec", "spec_ref");
        if (!specRef) throw new HttpError(400, "specRef is required to link a spec");
        const link = await board.linkSpec(effectiveCardId, specRef);
        sendJson(res, 201, link);
        return;
      }
      sendError(res, 404, `route not found: ${method} ${pathname}`);
      return;
    }

    if (parts.length === 5 && parts[3] === "links" && method === "DELETE") {
      const specSlug = parts[4];
      const link = await board.unlinkSpec(cardId, specSlug);
      if (!link) throw new HttpError(404, `link not found: ${specSlug} for card ${cardId}`);
      sendJson(res, 200, link);
      return;
    }

    sendError(res, 404, `route not found: ${method} ${pathname}`);
    return;
  }

  sendError(res, 404, `route not found: ${method} ${pathname}`);
}

export async function startBoardServer(
  input?: BoardService | BoardServerOptions,
  rest?: BoardService | BoardServerOptions,
): Promise<StartedBoardServer> {
  const options = mergeInputs(input, rest);
  const host = options.host ?? DEFAULT_BOARD_HOST;
  const port = options.port ?? DEFAULT_BOARD_PORT;
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`invalid port: ${port}`);
  }
  const resolved = resolveBoard(options);
  const board = resolved.board;
  const server = createBoardServer({ ...options, board, host, port });

  await new Promise<void>((resolveListen, rejectListen) => {
    const onError = (error: Error) => {
      server.off("listening", onListening);
      rejectListen(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolveListen();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, host);
  });

  const address = server.address() as AddressInfo | string | null;
  if (typeof address !== "object" || address === null) {
    throw new Error("board server did not bind to a TCP address");
  }
  const actualHost = address.address;
  const actualPort = address.port;
  const url = `http://${actualHost}:${actualPort}`;

  let closed = false;
  const close = async (callback?: () => void): Promise<void> => {
    if (closed) {
      callback?.();
      return;
    }
    closed = true;
    await new Promise<void>((resolveClose) => {
      try {
        server.close(() => resolveClose());
      } catch {
        resolveClose();
        return;
      }
      try {
        const srv = server as Server & { closeIdleConnections?: () => void };
        srv.closeIdleConnections?.();
      } catch {
        // Best effort idle-connection cleanup for keep-alive clients.
      }
    });
    callback?.();
  };

  const handle: StartedBoardServer = {
    server,
    board,
    host: actualHost,
    port: actualPort,
    url,
    close,
    address: () => server.address(),
  };
  return handle;
}
