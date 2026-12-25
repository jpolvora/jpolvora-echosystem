#!/usr/bin/env node
import { parseArgs } from "node:util";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createBoardService, type BoardService } from "./service.js";
import { startBoardServer } from "./server.js";
import type { CardFilter, CreateCardInput, UpdateCardInput } from "./types.js";

export type CliWriter =
  | ((text: string) => void)
  | { write(text: string): unknown }
  | string[];

export interface RunCliOptions {
  argv?: string[];
  args?: string[];
  stdout?: CliWriter;
  stderr?: CliWriter;
  workspaceRoot?: string;
  workspace?: string;
  cwd?: string;
  dbPath?: string;
  db?: string;
  board?: BoardService;
  boardService?: BoardService;
  service?: BoardService;
  signalEmitter?: { once(event: string, listener: () => void): unknown; off?: (event: string, listener: () => void) => unknown; removeListener?: (event: string, listener: () => void) => unknown };
  waitForSignal?: Promise<unknown>;
}

const COMMANDS = new Set([
  "list",
  "create",
  "show",
  "update",
  "move",
  "archive",
  "link",
  "unlink",
  "specs",
  "serve",
]);

const USAGE = [
  "Usage: board <command> [options]",
  "Commands: list, create, show, update, move, archive, link, unlink, specs, serve",
  "Options: --workspace <path> --db <path> --json --title <text> --description <text> --status <status> --kind <kind> --priority <priority> --position <n> --spec <ref> --host <host> --port <port> --include-archived",
  "",
].join("\n");

function normalizeWriter(writer: CliWriter | undefined, fallback: (text: string) => void): (text: string) => void {
  if (!writer) return fallback;
  if (typeof writer === "function") return writer as (text: string) => void;
  if (Array.isArray(writer)) return (text: string) => { writer.push(text); };
  if (typeof writer.write === "function") return (text: string) => { writer.write(text); };
  return fallback;
}

function isBoardLike(value: unknown): value is BoardService {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as BoardService).createCard === "function" &&
    typeof (value as BoardService).listCards === "function"
  );
}

const FLAG_ALIASES: Record<string, string> = {
  desc: "description",
  column: "status",
  "spec-slug": "specSlug",
  "include-archived": "includeArchived",
  database: "db",
  "db-path": "db",
  "workspace-root": "workspace",
};

function normalizeFlags(tokens: string[]): string[] {
  return tokens.map((token) => {
    if (!token.startsWith("--")) return token;
    const eq = token.indexOf("=");
    const name = eq === -1 ? token.slice(2) : token.slice(2, eq);
    const mapped = FLAG_ALIASES[name];
    if (!mapped) return token;
    return eq === -1 ? `--${mapped}` : `--${mapped}${token.slice(eq)}`;
  });
}

function parsePosition(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`position must be a non-negative integer, got: ${raw}`);
  }
  return value;
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined) return 4310;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > 65535) {
    throw new Error(`invalid port: ${raw}`);
  }
  return value;
}

function firstString(values: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const v = values[key];
    if (typeof v === "string" && v !== "") return v;
  }
  return undefined;
}

async function waitForSignal(options: RunCliOptions): Promise<void> {
  if (options.waitForSignal) {
    await options.waitForSignal;
    return;
  }
  const emitter = options.signalEmitter;
  await new Promise<void>((resolveWait) => {
    const handler = () => {
      cleanup();
      resolveWait();
    };
    const cleanup = () => {
      if (emitter) {
        emitter.off?.("SIGINT", handler);
        emitter.off?.("SIGTERM", handler);
        emitter.removeListener?.("SIGINT", handler);
        emitter.removeListener?.("SIGTERM", handler);
      } else {
        process.removeListener("SIGINT", handler);
        process.removeListener("SIGTERM", handler);
      }
    };
    if (emitter) {
      emitter.once("SIGINT", handler);
      emitter.once("SIGTERM", handler);
    } else {
      process.once("SIGINT", handler);
      process.once("SIGTERM", handler);
    }
  });
}

export async function runCli(
  argvOrOptions?: string[] | RunCliOptions,
  maybeOptions?: RunCliOptions | BoardService,
): Promise<number> {
  let argv: string[];
  let options: RunCliOptions = {};
  if (Array.isArray(argvOrOptions)) {
    argv = [...argvOrOptions];
    if (isBoardLike(maybeOptions)) options = { board: maybeOptions };
    else if (maybeOptions) options = maybeOptions;
  } else if (argvOrOptions && typeof argvOrOptions === "object") {
    options = argvOrOptions;
    argv = [...(options.argv ?? options.args ?? process.argv.slice(2))];
    if (isBoardLike(maybeOptions)) options = { ...options, board: maybeOptions };
    else if (maybeOptions) options = { ...options, ...maybeOptions };
  } else {
    argv = [...process.argv.slice(2)];
    if (isBoardLike(maybeOptions)) options = { board: maybeOptions };
    else if (maybeOptions) options = maybeOptions;
  }

  const writeOut = normalizeWriter(options.stdout, (text) => { process.stdout.write(text); });
  const writeErr = normalizeWriter(options.stderr, (text) => { process.stderr.write(text); });

  let board: BoardService | undefined;
  let ownedBoard = false;
  let serveHandleClose: (() => Promise<void>) | undefined;

  try {
    // Locate the command, allowing leading global flags and an optional
    // `card`/`cards` group word (`board card create`, `board create`).
    const STRING_FLAGS = new Set([
      "--workspace", "--db", "--host", "--port", "--title", "--description",
      "--status", "--kind", "--priority", "--position", "--spec", "--specSlug",
      "--spec-slug", "--to", "--id", "--cardId", "--specRef", "--column", "--desc",
    ]);
    let command = "";
    let commandIndex = -1;
    for (let i = 0; i < argv.length; i++) {
      const token = argv[i];
      if (token === "card" || token === "cards") continue;
      if (COMMANDS.has(token) || token === "help") {
        command = token;
        commandIndex = i;
        break;
      }
      if (token.startsWith("--") && token.includes("=")) continue;
      if (STRING_FLAGS.has(token)) { i++; continue; }
      if (token.startsWith("-")) continue;
      command = token;
      commandIndex = i;
      break;
    }

    if (commandIndex === -1) {
      if (argv.includes("--help") || argv.includes("-h")) {
        writeOut(USAGE);
        return 0;
      }
      throw new Error("missing command: expected one of list, create, show, update, move, archive, link, unlink, specs, serve");
    }
    if (command === "help") {
      writeOut(USAGE);
      return 0;
    }
    if (!COMMANDS.has(command)) {
      throw new Error(`unknown command "${command}": expected one of list, create, show, update, move, archive, link, unlink, specs, serve`);
    }

    const leading = argv.slice(0, commandIndex).filter((t) => t !== "card" && t !== "cards");
    const rest = argv.slice(commandIndex + 1);
    const effective = normalizeFlags([...leading, ...rest]);

    const parsed = parseArgs({
      args: effective,
      allowPositionals: true,
      options: {
        workspace: { type: "string" },
        db: { type: "string" },
        json: { type: "boolean" },
        help: { type: "boolean", short: "h" },
        title: { type: "string" },
        description: { type: "string" },
        status: { type: "string" },
        kind: { type: "string" },
        priority: { type: "string" },
        position: { type: "string" },
        spec: { type: "string" },
        specSlug: { type: "string" },
        specRef: { type: "string" },
        to: { type: "string" },
        id: { type: "string" },
        cardId: { type: "string" },
        host: { type: "string" },
        port: { type: "string" },
        includeArchived: { type: "boolean" },
        archived: { type: "boolean" },
      },
    });
    const values = parsed.values as Record<string, unknown>;
    const positionals = parsed.positionals as string[];
    const asJson = values.json === true;

    if (values.help === true) {
      writeOut(USAGE);
      return 0;
    }

    const injected = options.board ?? options.boardService ?? options.service;
    if (injected) {
      board = injected;
      ownedBoard = false;
    } else {
      board = createBoardService({
        workspaceRoot:
          firstString(values, "workspace") ??
          options.workspaceRoot ??
          options.workspace ??
          options.cwd ??
          process.cwd(),
        dbPath: firstString(values, "db") ?? options.dbPath ?? options.db,
      });
      ownedBoard = true;
    }

    const emit = (value: unknown, text: string) => {
      if (asJson) {
        writeOut(`${JSON.stringify(value)}\n`);
      } else {
        writeOut(text.endsWith("\n") ? text : `${text}\n`);
      }
    };

    const cardText = (card: Awaited<ReturnType<BoardService["createCard"]>>): string =>
      `${card.id} ${card.title} (${card.status})`;

    switch (command) {
      case "create": {
        const title = firstString(values, "title") ?? positionals[0];
        if (!title) throw new Error("title is required to create a card: missing required argument <title>");
        const input: CreateCardInput = { title };
        const description = firstString(values, "description") ?? positionals[1];
        if (description !== undefined) input.description = description;
        const status = firstString(values, "status");
        if (status !== undefined) input.status = status;
        const kind = firstString(values, "kind");
        if (kind !== undefined) input.kind = kind;
        const priority = firstString(values, "priority");
        if (priority !== undefined) input.priority = priority;
        const position = parsePosition(firstString(values, "position"));
        if (position !== undefined) input.position = position;
        const card = await board.createCard(input);
        emit(card, cardText(card));
        break;
      }
      case "list": {
        const filter: CardFilter = {};
        const status = firstString(values, "status");
        if (status !== undefined) filter.status = status;
        const kind = firstString(values, "kind");
        if (kind !== undefined) filter.kind = kind;
        const priority = firstString(values, "priority");
        if (priority !== undefined) filter.priority = priority;
        const specSlug = firstString(values, "specSlug", "spec", "specRef");
        if (specSlug !== undefined) filter.specSlug = specSlug;
        if (values.includeArchived === true || values.archived === true) {
          filter.includeArchived = true;
        }
        const cards = board.listCards(filter);
        emit(
          cards,
          cards.length === 0
            ? "(no cards)"
            : cards.map((c) => `${c.id} [${c.status}] ${c.title}`).join("\n"),
        );
        break;
      }
      case "show": {
        const cardId = positionals[0] ?? firstString(values, "id", "cardId");
        if (!cardId) throw new Error("cardId is required to show a card: missing required argument <cardId>");
        const card = board.getCard(cardId);
        if (!card) throw new Error(`card not found: ${cardId}`);
        const links = board.getSpecsForCard(cardId);
        const text = [
          `id: ${card.id}`,
          `title: ${card.title}`,
          `description: ${card.description}`,
          `status: ${card.status}`,
          `kind: ${card.kind}`,
          `priority: ${card.priority}`,
          `position: ${card.position}`,
          ...links.map((l) => `spec: ${l.specSlug} (${l.specPath})`),
        ].join("\n");
        emit(card, text);
        break;
      }
      case "update": {
        const cardId = positionals[0] ?? firstString(values, "id", "cardId");
        if (!cardId) throw new Error("cardId is required to update a card: missing required argument <cardId>");
        const patch: UpdateCardInput = {};
        const title = firstString(values, "title");
        if (title !== undefined) patch.title = title;
        const description = firstString(values, "description");
        if (description !== undefined) patch.description = description;
        const status = firstString(values, "status");
        if (status !== undefined) patch.status = status;
        const kind = firstString(values, "kind");
        if (kind !== undefined) patch.kind = kind;
        const priority = firstString(values, "priority");
        if (priority !== undefined) patch.priority = priority;
        const position = parsePosition(firstString(values, "position"));
        if (position !== undefined) patch.position = position;
        if (Object.keys(patch).length === 0) {
          throw new Error("no fields to update: pass at least one of --title, --description, --status, --kind, --priority, --position");
        }
        const card = await board.updateCard(cardId, patch);
        emit(card, cardText(card));
        break;
      }
      case "move": {
        const cardId = positionals[0] ?? firstString(values, "id", "cardId");
        if (!cardId) throw new Error("cardId is required to move a card: missing required argument <cardId>");
        const target = firstString(values, "status", "to") ?? positionals[1];
        if (!target) throw new Error("status is required to move a card: missing required argument <status>");
        const position = parsePosition(firstString(values, "position"));
        const card = await board.moveCard(cardId, target, position);
        emit(card, cardText(card));
        break;
      }
      case "archive": {
        const cardId = positionals[0] ?? firstString(values, "id", "cardId");
        if (!cardId) throw new Error("cardId is required to archive a card: missing required argument <cardId>");
        const card = await board.archiveCard(cardId);
        emit(card, cardText(card));
        break;
      }
      case "link": {
        const cardId = positionals[0] ?? firstString(values, "id", "cardId");
        if (!cardId) throw new Error("cardId is required to link a spec: missing required argument <cardId>");
        const specRef = positionals[1] ?? firstString(values, "specSlug", "spec", "specRef");
        if (!specRef) throw new Error("specRef is required to link a spec: missing required argument <specRef>");
        const link = await board.linkSpec(cardId, specRef);
        emit(link, `${link.cardId} -> ${link.specSlug} (${link.specPath})`);
        break;
      }
      case "unlink": {
        const cardId = positionals[0] ?? firstString(values, "id", "cardId");
        if (!cardId) throw new Error("cardId is required to unlink a spec: missing required argument <cardId>");
        const specRef = positionals[1] ?? firstString(values, "specSlug", "spec", "specRef");
        if (!specRef) throw new Error("specRef is required to unlink a spec: missing required argument <specRef>");
        const link = await board.unlinkSpec(cardId, specRef);
        if (!link) throw new Error(`link not found: ${specRef} for card ${cardId}`);
        emit(link, `Unlinked ${link.specSlug} from ${link.cardId}`);
        break;
      }
      case "specs": {
        const specs =
          typeof board.discoverSpecs === "function" ? board.discoverSpecs() : board.listSpecs();
        emit(
          specs,
          specs.length === 0
            ? "(no specs)"
            : specs.map((s) => `${s.slug} ${s.title} (${s.specPath})`).join("\n"),
        );
        break;
      }
      case "serve": {
        const envHost = process.env.ECHO_BOARD_HOST?.trim() || undefined;
        const envPort = process.env.ECHO_BOARD_PORT?.trim() || undefined;
        const host = firstString(values, "host") ?? envHost ?? "127.0.0.1";
        const port = parsePort(firstString(values, "port") ?? envPort);
        const handle = await startBoardServer({ board, host, port });
        serveHandleClose = async () => { await handle.close(); };
        if (asJson) {
          writeOut(`${JSON.stringify({ url: handle.url, host: handle.host, port: handle.port })}\n`);
        } else {
          writeOut(`${handle.url}\n`);
        }
        await waitForSignal(options);
        await handle.close();
        break;
      }
      default:
        throw new Error(`unknown command "${command}"`);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    writeErr(`Error: ${message}\n`);
    return 1;
  } finally {
    if (serveHandleClose) {
      try {
        await serveHandleClose();
      } catch {
        // Closing is best-effort during shutdown.
      }
    }
    if (ownedBoard && board) {
      try {
        board.close();
      } catch {
        // Idempotent close.
      }
    }
  }
}

const isMain =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
