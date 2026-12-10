# Render

## What this source contains

- **Services.** Web services, background workers, cron jobs, and their settings
- **Deploys.** Each deploy's commit, trigger, status, and timestamps
- **Events.** Deploys, builds, restarts, failures, scaling, suspensions, and disk changes. Failure events carry the reason a service went down, such as out-of-memory kills, non-zero exits, failed health checks, and evictions, which may not show up in logs.
- **Logs** from services and databases, filterable by time, level, and text
- **Metrics.** CPU and memory against limits, instance counts, HTTP request counts and latency, bandwidth, and database connection counts
- **Postgres instances** Render hosts

At Airgoods, Render hosts the backend and its databases and holds service environment variables. It answers what is deployed and when, what recent logs show, and which environment variable names a service has. The strongest "why" evidence here is the runtime reality that motivated the code: a crash, a restart loop, a timeout, or a memory climb before a defensive change shipped.

## How to search it

Use the Render MCP. Tool names below are the MCP's own; Capy exposes each as `tools.render.<camelCase>`, for example `list_events` as `tools.render.listEvents`.

1. **Orient.** `list_workspaces`, then `list_services` and `get_service` to find the service that runs the target code.
2. **Pin the deploy.** `list_deploys` for that service around the target's merge date, then `get_deploy` to match a deploy's commit to the target commit.
3. **Read failures.** `list_events` returns the last 7 days by default. For older history, page with the cursor or set an earlier `startTime`.
4. **Search logs.** `list_logs` with the service, a time window, and the error text or exception name the target handles. `list_log_label_values` lists the values a filter accepts.
5. **Check metrics.** `get_metrics` for memory, CPU, latency, or connection counts across the ship date. A memory climb before a batching change, or a latency spike before a timeout change, is the kind of signal to look for.
6. **Environment variable names.** No tool on this server is confirmed to list environment variable names without values. Take the names from the code or the checkout's Render config, and record the gap.

Leave database records to the repository's query skills, which the context-sources map names. Don't use `query_render_postgres` to read records.

## What good evidence looks like here

- Out-of-memory or health-check failure events on the target's service in the days before the PR, and none after its deploy
- Logs showing the exact error string the target now catches, stopping after the deploy that carries the target commit
- A metric that crosses a limit shortly before a change to that limit, a pool size, or a timeout
- A deploy whose commit is the target commit, giving the exact ship time

## Common pitfalls

- **Retention.** Logs, events, and metrics only go back so far. A target older than the retention window has no runtime record here. Report that as a gap, not as absence.
- **Shared deploys.** One deploy carries every commit since the last one. Cross-reference the target's exact commit before crediting it with a change.
- **Restarts from deploys.** Deploys restart instances. Separate deploy restarts from failure restarts using the event type.
- **Wrong service.** Workers, cron jobs, and web services log separately. Confirm which service runs the target code.

## Safety

Read only. Never trigger deploys, run cron jobs or workflows, suspend or resume services, or create or update anything, including environment variables. Read environment variable names, never values. Summarize log lines that carry customer data. Follow the [Safety](../../../estack/references/projects/airgoods-context-sources.md#safety) rules in the Airgoods context-sources map.

## What to return

For each relevant finding:
- Service name and ID
- Deploy ID, commit, and timestamp for the deploy that shipped the target
- Failure events with type, reason, and timestamp
- Representative log lines, verbatim, with customer data removed
- Metric series summarized as values and timestamps around the ship date
- Any gap from retention or missing access
