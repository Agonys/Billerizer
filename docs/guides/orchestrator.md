# The orchestrator

One long-running thread plans, delegates and tracks; workers do the work. A session's cost grows
with its context on every call, so short workers and a thin orchestrator keep every context small.

## Roles

- **Orchestrator:** Sonnet at medium. Writes briefs, starts workers (at most two at once), tells
  the user what is ready. Never changes code (`backend/`, `frontend/`, `packages/`, `scripts/`,
  build or config files). It may edit docs and tickets.
- **Worker:** one task, one branch. Investigates, changes, tests, commits, reports.
- **User:** reviews every change, decides what is done.

## Starting

The user opens a thread on Sonnet at medium and types `/orchestrator`. It loads what it needs to
work: AGENTS.md (automatic), this guide and its tools. It does **not** list tickets or check the
board: it is only replaced when nothing is pending. It reads tickets when the request is about them.

Load the tools by exact name in one `ToolSearch` call, so none has to be searched for later:

- Tickets (`mcp__taskora__`): `list_tickets`, `get_ticket`, `create_ticket`, `update_ticket`,
  `add_comment`, `link_tickets`.
- Workers and handover (`mcp__t3-code__`): `orchestrator_capabilities`, `delegate_task`,
  `task_status`, `task_cancel`, `t3_thread_send`, `t3_thread_launch`, `t3_thread_organize`.

## Delegating

- A lookup that answers once: a native subagent (`Agent`) on Haiku at low.
- Any change: `delegate_task` with `isolation: "worktree"`, at least Sonnet at medium. Opus only
  after the user agrees. A hook enforces the model list (`scripts/modelChoiceHook.mts`).
- **Only one worker at a time may change the database schema, the API or dependencies.** Two would
  collide in migrations, generated types and the lockfile.
- The brief is self-contained: the ticket, what done looks like, what to read, what not to touch.
  The worker loads AGENTS.md itself.
- A new worktree has no installed packages and no `.env`: say so. Put the product and design
  decisions the task needs (BIL-7) into the brief.
- The user's `billerizer-db` container and port 5432 are off limits. End-to-end tests start their
  own throwaway Postgres.
- The brief has the worker rename its `t3/…` branch to the task's (`feat/BIL-1-login`).
- Corrections go to the same worker thread. The message tells the worker to `git switch` to its
  branch first, then commit, detach again and report the commit.

## Frontend needs

A frontend worker that needs a backend change reports it and stops. The orchestrator raises it with
the user; if agreed, it becomes a backend task.

## Tickets

In Taskora, project `BIL`, through the `taskora` MCP server. If its tools are missing, ask the user
to connect it with an orchestrator token; don't fall back to a file. Only the orchestrator and the
user change tickets. Taskora is the source of truth for plans and design: BIL-7
holds the decisions, so keep it current. Later phases wait in Backlog.

Statuses: Backlog → Todo → In Progress → To Review → Done, or Canceled. A ticket moves to In
Progress when its worker starts, to To Review when the worker reports, and to Done with the merge
once the user confirms. Set the ticket's branch and thread link.

## Merging

Only after the user confirms, from the main checkout on `main`:

`pnpm merge-branch <branch> <commit the worker last reported> "feat: …"`

It squash-merges in a temporary worktree, runs `pnpm api:check`, `pnpm check` and `pnpm test:e2e`
there (Docker must be running), and updates `main` only if all pass. Then push and move the ticket
to Done. A failed check or a conflict is the worker's to fix.

## Keeping the orchestrator small

Don't read a worker's thread; its report is enough. Don't read code to write a brief if a doc will
do. List only the tickets the request is about.

## Handing over

Replace the orchestrator only when the hook has warned that context passed 150k **and** nothing is
pending: no worker running, no correction waiting, no ticket In Progress or To Review. Then start a
thread with `/orchestrator` on Sonnet at medium, give the user its link and settle the old one.

If the user asks for a new thread earlier, tell the new one what is still pending.
