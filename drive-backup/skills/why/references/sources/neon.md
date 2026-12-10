# Neon

## What this source contains

- **Projects and branches.** Each branch's name, parent, state, protection, size, and timestamps
- **Schema.** Databases, tables, columns, indexes, and constraints on a branch, read through catalog queries
- **Schema diffs** between a branch and its parent
- **Operations.** Branch creation, resets, restores, and compute changes, kept for about six months
- **Logs** for a branch, where logging is enabled

At Airgoods, Neon holds database branches for isolated cloud and local development and testing. It answers which branch a development target uses and which parent it came from. The "why" evidence here is about development state: when a branch was cut, what schema it carries compared with its parent, and whether a migration existed there before it shipped.

## How to search it

Use the Neon MCP. Tool names below are the MCP's own; Capy exposes each as `tools.neon.<camelCase>`, for example `list_branches` as `tools.neon.listBranches`.

1. **Orient.** `list_organizations`, `list_projects`, and `describe_project`.
2. **Find the branch.** `list_branches` with `search` for the branch name, then `get_branch` for its parent and timestamps.
3. **Read the schema.** `describe_branch`, `get_database_tables`, and `describe_table_schema` read the catalog in a read-only transaction.
4. **Compare with the parent.** `compare_database_schema` shows the schema a branch carries that its parent lacks, such as a migration in progress.
5. **Read history.** `list_operations` for when a branch was created, reset, or restored.
6. **Read logs.** `query_logs` for a branch's log records, where logging is enabled. A branch without logging returns `telemetry_not_enabled`; record that as a gap.

Leave records to the repository's query skills, which the context-sources map names. Follow the map's dev-data check before trusting a development record. Don't use `run_sql` or `run_sql_transaction` to read records.

## What good evidence looks like here

- A branch created for the target's ticket or PR, with a schema diff that matches the target's migration
- A table or column whose shape on a branch explains a guard or mapping in the target
- An operation history showing when a branch was reset from its parent, which explains stale or missing development data

## Common pitfalls

- **Development state is not production.** A Neon branch shows development schema and copied data. It is not evidence of production behavior.
- **Copied data lags.** A branch can lack the record you need or trail the checkout's schema. Report that as a gap.
- **Resets erase history.** A reset branch loses its earlier schema. Check operations before reading a diff as the original state.

## Safety

Read only. Never create, delete, reset, or restore branches or projects, run migrations or query tuning, run SQL that writes, or call the raw API. Keep row data, connection strings, and credentials out of output. Follow the [Safety](../../../estack/references/projects/airgoods-context-sources.md#safety) rules in the Airgoods context-sources map.

## What to return

For each relevant finding:
- Project and branch names and IDs, with parent and creation time
- Schema differences from the parent, quoted from the diff
- Operations with type and timestamp
- Any gap from logging, retention, or missing access
