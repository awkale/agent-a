# Issue tracker: Linear

Issues and specs for this repo live in Linear, in team **AWKALE** (key `AWK`), project **Agent A** (`P-AWK-2`, https://linear.app/awkale/project/agent-a-623e31c1a15a). Use the Linear MCP tools (`mcp__claude_ai_Linear__*`) for all operations. They accept human-readable references (`AWK-123`, `AWKALE`, `Agent A`, `me`), so ID lookups are rarely needed.

## Conventions

- **Create an issue**: first check for a duplicate with `list_issues` (`query`, team `AWKALE`, project `Agent A`). Then `save_issue` with `team: "AWKALE"`, `project: "Agent A"`, `title`, and a markdown `description` (real newlines, not `\n`). Put long agent-only detail (plans, file lists, logs) in a collapsible section at the end: `+++ Agent notes` … `+++`.
- **Read an issue**: `get_issue` with the identifier (e.g. `AWK-12`). It does not include the discussion: also call `list_comments`.
- **List issues**: `list_issues` with `team: "AWKALE"`, `project: "Agent A"`, and `label` / `state` / `assignee` filters as needed. Results are paginated: follow `cursor` while `hasNextPage` is true.
- **Make an issue a sub-issue of a parent**: `save_issue` with `parentId: "<AWK-n>"`, on create or as an update.
- **Comment on an issue**: `save_comment` with the issue identifier and `body`.
- **Apply / remove labels**: `save_issue` with `id` and `addLabels: [...]` / `removeLabels: [...]`. Do not pass `labels`: it replaces the issue's whole label set.
- **Close**: `save_comment` with the reason, then `save_issue` with `state: "Done"` (or `"Canceled"` when not actioned). Check `list_issue_statuses` for team `AWKALE` if a state name doesn't resolve.

## Pull requests as a triage surface

Not applicable: PRs live on GitHub (`awkale/agent-a`), not in Linear, and are not triaged as requests.

## When a skill says "publish to the issue tracker"

Create a Linear issue in team AWKALE, project Agent A, as in **Create an issue** above.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above (`get_issue` + `list_comments`).

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets. The `wayfinder:*` labels already exist in team AWKALE.

- **Map**: a single issue in project Agent A labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body.
- **Child ticket**: a sub-issue of the map (`parentId: <map>`). Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: Linear's native issue relations: `save_issue` on the child with `blockedBy: ["<AWK-n>", ...]`. A ticket is unblocked when every blocker is in a completed or canceled state.
- **Frontier query**: `list_issues` with `parentId: <map>` and open states; drop any with an open blocker or an assignee; first in map order wins.
- **Claim**: `save_issue` with `assignee: "me"`, the session's first write.
- **Resolve**: `save_comment` with the answer, then move the ticket to Done, then append a context pointer (gist + link) to the map's Decisions-so-far (use `patch` on the map's description).
