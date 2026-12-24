# Review Policy: jpolvora-echosystem

Report only findings that change behavior or violate repository invariants. Maximum 6 findings per review.

## Report only if ONE of these is true

1. **Runtime defect:** wrong behavior, crash, unhandled `null`/`undefined`, broken path resolution, race condition, wrong HTTP/CLI exit code, or state machine reporting success when work failed.
2. **Acceptance criterion violated:** the diff contradicts an `ACn` entry, `## Invariants & Edge Cases`, or `## Notes` constraint in `.sdw/specs/`.
3. **Secret exposure:** a credential, token, API key, or private key is committed.
4. **Architectural invariant violated:** coupling to a single AI harness/vendor, adding a custom coding agent runtime, mutating/deleting files under `.sdw/specs/` from product code, placing a default SQLite DB inside the git repo, pulling in Phase 2 (`spec-memo`/`orchestrator`/ACP) without an approved spec, defaulting the REST server off `127.0.0.1`, or rendering untrusted data into HTML without safe text escaping.
5. **Unrequested version control mutation:** `git commit`, `git push`, or destructive git command outside an authorized `sdw-run` run.
6. **Direct edit to vendored skills:** modifying files under `.agents/skills/sdw-*` instead of updating upstream in `jpolvora/spec-driven-workflow`.

## Do not report

- Documentation wording, help-text phrasing, README/inventory prose consistency.
- The same defect in other locations: collect every `file:line` into ONE thread.
- Style, naming, comments, dead code, or "could also be hardened" speculation.
- Code that is already correct at the reviewed head, or a finding already resolved in this PR.
- Missing tests, unless the missing test leaves a stated AC completely unverified.
- State artifact files under the resolved `stateDir` (default `.sdw/state/**`): they are workflow execution data, excluded from code review.

## Thread shape

- Name the defect class and sibling shapes probed in the same area.
- One thread per defect class, anchored at the first occurrence.
- Never populate `relatedOccurrences` (each entry publishes as its own thread). List every other affected location inside the comment body instead.
- Body, in this order: one-line defect -> `Evidence:` concrete failing scenario with `file:line` -> `Fix:` minimal diff -> `Other locations:` remaining `file:line` anchors, or `none`.
- No analysis section, no score rationale, no restating file contents.

## Output format

Always output the final review response as a single valid JSON block enclosed in ```json ... ``` code fence, containing `reviews`, `resolvedThreads`, and `reviewSummary`. Never reply with plain text or prose without the JSON block.
