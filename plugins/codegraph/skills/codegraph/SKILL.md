---
name: codegraph
description: Use when a repository has a CodeGraph index and the user asks for code exploration, dependency tracing, impact analysis, or indexed semantic search.
---

# CodeGraph

Use the `codegraph` MCP server to explore indexed repositories. The `codegraph`
executable must be on `PATH`, and the repository must have a `.codegraph/` index.

## Workflow

1. Prefer the tools exposed by the `codegraph` MCP server.
2. If the MCP tools are unavailable, run `codegraph status` to check whether the
   CLI is missing or the project index is missing or unhealthy.
3. If `.codegraph/` is missing, ask for explicit permission before running
   `codegraph init`. This command writes an index in the repository.
4. Use the MCP tools as soon as `codegraph init` finishes. It builds the full
   index, so do not run `codegraph index` immediately afterward.
5. If initialization is not authorized or CodeGraph remains unavailable, continue
   with native file search such as `rg` and explain the fallback briefly.

If the MCP tools are unavailable but the CLI and index work, use the equivalent
CLI commands, such as `codegraph explore`, `codegraph node`, `codegraph query`,
`codegraph callers`, `codegraph callees`, and `codegraph impact`.

## Index maintenance

| Situation | Action |
| --- | --- |
| Check health | `codegraph status` |
| Files changed while MCP was stopped | `codegraph sync` |
| Full rebuild needed | `codegraph index` |
| Corrupt index confirmed | Ask before `codegraph index --force` |

The MCP watcher normally keeps the index up to date while it runs.

## Boundaries

- Do not run `codegraph install`. It writes global agent configuration and would
  register this plugin's MCP server twice.
- Do not run `codegraph serve --mcp` manually. Codex starts it from `.mcp.json`.
- Never initialize a home directory or filesystem root.
