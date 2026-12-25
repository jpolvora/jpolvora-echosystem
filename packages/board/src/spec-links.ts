import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { SpecSummary } from "./types.js";

function specsDirFor(workspaceRootOrSpecsDir: string): string {
  const abs = resolve(workspaceRootOrSpecsDir);
  const parts = abs.split(sep);
  if (parts[parts.length - 1] === "specs" && parts[parts.length - 2] === ".sdw") {
    return abs;
  }
  return join(abs, ".sdw", "specs");
}

function isInside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !isAbsolute(rel));
}

function stripSpecsPrefix(ref: string): string {
  let value = ref.replace(/\\/g, "/").trim();
  while (value.startsWith("./")) value = value.slice(2);
  if (value.startsWith(".sdw/specs/")) value = value.slice(".sdw/specs/".length);
  else if (value.startsWith(".sdw/")) value = value.slice(".sdw/".length);
  else if (value.startsWith("specs/")) value = value.slice("specs/".length);
  return value;
}

/**
 * Resolve `specRef` against the workspace's `.sdw/specs/` directory and
 * validate containment. Throws a descriptive containment/escape error when
 * the resolved path would leave `.sdw/specs/` (e.g. `../secret.md`).
 * Accepts `(workspaceRoot, specRef)`, `(specsDir, specRef)`, or a single
 * absolute/relative spec path (resolved against `.sdw/specs` under cwd-derived
 * parent when the value already contains it).
 */
export function resolveSpecPath(workspaceRootOrSpecsDir: string, specRef?: string): string {
  if (specRef === undefined) {
    // Single-argument form: treat the argument as the spec reference itself.
    const ref = workspaceRootOrSpecsDir;
    if (!isAbsolute(ref)) {
      return resolveSpecPath(process.cwd(), ref);
    }
    // Absolute file path: its directory must look like a specs directory;
    // containment is checked against that directory when named `specs`
    // under `.sdw`, otherwise against the path's own directory.
    const abs = resolve(ref);
    const dir = dirname(abs);
    const parts = dir.split(sep);
    if (parts[parts.length - 1] === "specs" && parts[parts.length - 2] === ".sdw") {
      return abs;
    }
    throw new Error(
      `spec path escapes .sdw/specs/ (outside containment): ${ref} is not under a .sdw/specs/ directory`,
    );
  }
  if (typeof workspaceRootOrSpecsDir !== "string" || workspaceRootOrSpecsDir.trim() === "") {
    throw new Error("workspaceRoot is required to resolve a spec path");
  }
  if (typeof specRef !== "string" || specRef.trim() === "") {
    throw new Error("specRef is required: a spec path or slug under .sdw/specs/ must be provided");
  }
  const specsDir = specsDirFor(workspaceRootOrSpecsDir);
  let candidate: string;
  if (isAbsolute(specRef)) {
    candidate = resolve(specRef);
  } else {
    candidate = resolve(specsDir, stripSpecsPrefix(specRef));
  }
  if (!isInside(specsDir, candidate)) {
    throw new Error(
      `spec path escapes .sdw/specs/ (outside containment): "${specRef}" resolves outside .sdw/specs/ and is rejected`,
    );
  }
  return candidate;
}

function parseFrontmatter(content: string): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!content.startsWith("---")) return fields;
  const end = content.indexOf("\n---", 3);
  const block = end === -1 ? content.slice(3) : content.slice(3, end);
  for (const line of block.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!match) continue;
    const value = match[2].trim().replace(/^["']|["']$/g, "");
    fields[match[1].toLowerCase()] = value;
  }
  return fields;
}

function firstHeading(content: string): string | undefined {
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^#\s+(.+)$/);
    if (match) return match[1].trim();
  }
  return undefined;
}

/**
 * Resolve a spec reference to an existing file: exact path, `+ ".md"`, or a
 * frontmatter-slug scan of `.sdw/specs/*.md`. Throws containment errors from
 * `resolveSpecPath` and a not-found error when no file matches.
 */
export function resolveExistingSpecPath(
  workspaceRootOrSpecsDir: string,
  specRef: string,
): string {
  const candidate = resolveSpecPath(workspaceRootOrSpecsDir, specRef);
  if (existsSync(candidate)) return candidate;
  if (!candidate.toLowerCase().endsWith(".md") && existsSync(`${candidate}.md`)) {
    return `${candidate}.md`;
  }
  const wanted = stripSpecsPrefix(specRef)
    .replace(/\.md$/i, "")
    .toLowerCase();
  const wantedFile = basename(wanted);
  const specsDir = specsDirFor(workspaceRootOrSpecsDir);
  if (existsSync(specsDir)) {
    for (const name of readdirSync(specsDir).sort()) {
      if (!name.toLowerCase().endsWith(".md")) continue;
      const full = join(specsDir, name);
      if (name.replace(/\.md$/i, "").toLowerCase() === wantedFile) return full;
      try {
        const meta = parseFrontmatter(readFileSync(full, "utf8"));
        if ((meta.slug ?? "").toLowerCase() === wantedFile) return full;
      } catch {
        // ignore unreadable files during slug scan
      }
    }
  }
  throw new Error(
    `spec file not found under .sdw/specs/: "${specRef}" does not match any known spec (unknown spec file)`,
  );
}

/** Read-only summary (frontmatter slug/title/status) of a spec file. */
export function readSpecSummary(
  workspaceRootOrSpecsDir: string,
  specRef?: string,
): SpecSummary {
  if (specRef === undefined && isAbsolute(workspaceRootOrSpecsDir)) {
    const absolutePath = resolveSpecPath(workspaceRootOrSpecsDir);
    if (!existsSync(absolutePath)) {
      throw new Error(`spec file not found under .sdw/specs/: ${absolutePath}`);
    }
    return summarizeFile(absolutePath);
  }
  const absolutePath = resolveExistingSpecPath(workspaceRootOrSpecsDir, specRef as string);
  return summarizeFile(absolutePath);
}

function summarizeFile(absolutePath: string): SpecSummary {
  const content = readFileSync(absolutePath, "utf8");
  const frontmatter = parseFrontmatter(content);
  const fileName = basename(absolutePath);
  const baseSlug = fileName.replace(/\.md$/i, "").toLowerCase();
  const slug = (frontmatter.slug ?? baseSlug).toLowerCase();
  const title = frontmatter.title ?? firstHeading(content) ?? baseSlug;
  const status = frontmatter.status ?? null;
  return {
    slug,
    title,
    status,
    specPath: fileName,
    path: fileName,
    absolutePath,
  };
}

/**
 * Discover available specs read-only. Lists `.sdw/specs/*.md` files (excluding
 * the registry index and constitution), falling back to links named in `index.specs.md` when
 * no spec files are present. Never writes to `.sdw/specs/`.
 */
export function discoverSpecsReadOnly(workspaceRoot: string): SpecSummary[] {
  const specsDir = specsDirFor(workspaceRoot);
  if (!existsSync(specsDir)) return [];
  let entries: string[] = [];
  try {
    entries = readdirSync(specsDir);
  } catch {
    return [];
  }
  const mdFiles = entries
    .filter(
      (name) =>
        name.toLowerCase().endsWith(".md") &&
        name !== "index.specs.md" &&
        name !== "constitution.md",
    )
    .sort();
  const summaries: SpecSummary[] = [];
  for (const name of mdFiles) {
    const full = join(specsDir, name);
    try {
      if (statSync(full).isFile()) summaries.push(summarizeFile(full));
    } catch {
      // Skip unreadable entries; discovery stays read-only and best-effort.
    }
  }
  if (summaries.length > 0) return summaries;

  const indexPath = join(specsDir, "index.specs.md");
  if (existsSync(indexPath)) {
    const index = readFileSync(indexPath, "utf8");
    const names = [...index.matchAll(/([A-Za-z0-9_.-]+\.md)\b/g)].map((m) => m[1]);
    for (const name of [...new Set(names)].sort()) {
      if (name === "index.specs.md") continue;
      const full = join(specsDir, name);
      if (existsSync(full)) {
        try {
          summaries.push(summarizeFile(full));
        } catch {
          // ignore
        }
      }
    }
  }
  return summaries;
}

/** Alias matching the BoardService.discoverSpecs() method name. */
export { discoverSpecsReadOnly as discoverSpecs };
