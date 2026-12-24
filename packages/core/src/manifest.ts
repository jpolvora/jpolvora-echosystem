export interface ModuleManifest {
  id: string;
  dependencies?: readonly string[];
  /** Sibling-spec alias (00002) for declared dependencies. */
  dependsOn?: readonly string[];
  version?: string;
  [key: string]: unknown;
}

export interface ModuleLifecycle {
  start?: () => void | Promise<void>;
  stop?: () => void | Promise<void>;
}

function declaredDependencies(manifest: ModuleManifest): string[] {
  const raw = manifest.dependencies ?? manifest.dependsOn ?? [];
  if (!Array.isArray(raw) || raw.some((dep) => typeof dep !== "string")) {
    throw new Error(`invalid dependencies for module: ${manifest.id}`);
  }
  return [...raw];
}

export class ModuleRegistry {
  readonly modules = new Map<string, ModuleManifest>();

  register(manifest: ModuleManifest): void {
    if (!manifest || typeof manifest.id !== "string" || manifest.id.length === 0) {
      throw new Error("invalid module manifest: id is required");
    }
    if (this.modules.has(manifest.id)) {
      throw new Error(`duplicate module id: ${manifest.id}`);
    }
    const dependencies = declaredDependencies(manifest);
    // Copy so frozen inputs are never mutated and later caller edits cannot
    // rewrite stored state; extra manifest fields are preserved verbatim.
    this.modules.set(manifest.id, { ...manifest, dependencies });
  }

  registerModule(manifest: ModuleManifest): void {
    this.register(manifest);
  }

  get(id: string): ModuleManifest | undefined {
    const stored = this.modules.get(id);
    return stored ? { ...stored, dependencies: [...declaredDependencies(stored)] } : undefined;
  }

  lookup(id: string): ModuleManifest | undefined {
    return this.get(id);
  }

  getModule(id: string): ModuleManifest | undefined {
    return this.get(id);
  }

  list(): ModuleManifest[] {
    return [...this.modules.keys()].sort().map((id) => this.get(id) as ModuleManifest);
  }

  resolveStartOrder(): string[] {
    for (const id of [...this.modules.keys()].sort()) {
      for (const dep of declaredDependencies(this.modules.get(id) as ModuleManifest)) {
        if (!this.modules.has(dep)) {
          throw new Error(`missing dependency: ${dep} required by ${id}`);
        }
      }
    }
    const indegree = new Map<string, number>();
    const dependents = new Map<string, string[]>();
    for (const id of this.modules.keys()) {
      indegree.set(id, 0);
      dependents.set(id, []);
    }
    for (const [id, manifest] of this.modules) {
      for (const dep of declaredDependencies(manifest)) {
        indegree.set(id, (indegree.get(id) as number) + 1);
        (dependents.get(dep) as string[]).push(id);
      }
    }
    const ready = [...this.modules.keys()].filter((id) => indegree.get(id) === 0).sort();
    const order: string[] = [];
    while (ready.length > 0) {
      const id = ready.shift() as string;
      order.push(id);
      for (const dependent of dependents.get(id) as string[]) {
        const next = (indegree.get(dependent) as number) - 1;
        indegree.set(dependent, next);
        if (next === 0) {
          const at = ready.findIndex((entry) => entry > dependent);
          if (at === -1) ready.push(dependent);
          else ready.splice(at, 0, dependent);
        }
      }
    }
    if (order.length !== this.modules.size) {
      const cyclic = [...this.modules.keys()].filter((id) => !order.includes(id)).sort();
      throw new Error(`dependency cycle detected involving: ${cyclic.join(", ")}`);
    }
    return order;
  }

  getStartOrder(): string[] {
    return this.resolveStartOrder();
  }

  startOrder(): string[] {
    return this.resolveStartOrder();
  }

  resolveStopOrder(): string[] {
    return [...this.resolveStartOrder()].reverse();
  }

  getStopOrder(): string[] {
    return this.resolveStopOrder();
  }

  stopOrder(): string[] {
    return this.resolveStopOrder();
  }
}
