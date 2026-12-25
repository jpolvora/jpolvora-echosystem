import type { ModuleManifest, ModuleRegistry } from "@jpolvora-echosystem/core";
import { BoardService, createBoardService, type CreateBoardServiceOptions } from "./service.js";

/**
 * Board module manifest for `packages/core` registration. Zero hard
 * dependencies: in particular no Phase 2 memory or orchestrator package.
 */
export const boardManifest: ModuleManifest = {
  id: "board",
  dependsOn: [],
};

export interface BoardModule extends ModuleManifest {
  manifest: ModuleManifest;
  service?: BoardService;
  boardService?: BoardService;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

/**
 * Factory wiring the board into `packages/core`'s register lifecycle.
 * Accepts `(options)`, `(registry, options)`, or
 * `(options & { registry })`; when a registry is supplied the board
 * manifest is registered with it. The board service is created lazily on
 * `start()` (or immediately when `workspaceRoot`/`dbPath` is supplied).
 */
export function createBoardModule(
  registryOrOptions?: ModuleRegistry | (CreateBoardServiceOptions & { registry?: ModuleRegistry }),
  maybeOptions?: CreateBoardServiceOptions,
): BoardModule {
  let registry: ModuleRegistry | undefined;
  let options: CreateBoardServiceOptions = {};

  const isRegistry = (value: unknown): value is ModuleRegistry =>
    !!value && typeof value === "object" && typeof (value as ModuleRegistry).register === "function";

  if (isRegistry(registryOrOptions)) {
    registry = registryOrOptions;
    options = maybeOptions ?? {};
  } else {
    const opts = (registryOrOptions as CreateBoardServiceOptions & { registry?: ModuleRegistry }) ?? {};
    registry = opts.registry;
    options = opts;
  }

  let service: BoardService | undefined;
  const ensureService = (): BoardService => {
    if (!service) {
      service = createBoardService(options);
    }
    return service;
  };

  if (options.workspaceRoot || options.root || options.dbPath) {
    ensureService();
  }
  if (registry) {
    registry.register(boardManifest);
  }

  const boardModule: BoardModule = {
    id: "board",
    dependsOn: [],
    manifest: boardManifest,
    get service() {
      return service;
    },
    get boardService() {
      return service;
    },
    async start(): Promise<void> {
      ensureService();
    },
    async stop(): Promise<void> {
      service?.close();
      service = undefined;
    },
  };
  return boardModule;
}

/** Register `boardManifest` (and optionally build the module) on a registry. */
export function registerBoardModule(
  registry: ModuleRegistry,
  options?: CreateBoardServiceOptions,
): BoardModule {
  return createBoardModule(registry, options);
}
