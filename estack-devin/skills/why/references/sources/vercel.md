# Vercel

## What this source contains

- **Projects.** Framework, build settings, linked repository, and domains
- **Deployments.** Each deployment's commit, branch, target environment, state, and creator
- **Build logs** for each deployment
- **Runtime logs.** Application output from functions and middleware, filterable by deployment, environment, level, request ID, and text
- **Runtime errors.** Pre-aggregated error clusters with counts, affected routes, sample messages, and first and last seen times
- **Deployed files.** The source and output files a deployment shipped
- **Environment variables** per project, branch, and environment

At Airgoods, Vercel hosts the frontend and the proxy. It answers which frontend build is live, what its build and runtime logs show, and how the proxy routes a request. The strongest "why" evidence here is a build failure or runtime error cluster that preceded the target change, and the deployment that shipped it.

## How to search it

Use the Vercel MCP. Tool names below are the MCP's own; Capy exposes each as `tools.vercel.<camelCase>`, for example `get_runtime_errors` as `tools.vercel.getRuntimeErrors`.

1. **Orient.** `list_teams`, `list_projects`, and `get_project` to find the project that serves the target code.
2. **Pin the deployment.** `list_deployments` filtered by project, branch, or commit, then `get_deployment` with `withGitRepoInfo` for its commit and status.
3. **Read builds.** `list_deployment_events` with `builds: 1` for a deployment's build log. Use it when the target is build configuration or a build-time workaround.
4. **Read runtime errors.** `get_runtime_errors` with `since` up to `"7d"` for the top error clusters and their first and last seen times.
5. **Read runtime logs.** `get_runtime_logs` filtered by text, level, route, or request ID. The default window is the last 50 minutes; widen it with `since`, and scope wide ranges to one deployment.
6. **Understand the proxy.** Routing rules live in the repository's Vercel config, middleware, and framework config. Read them in the checkout, and use `list_deployment_files` and `get_deployment_file_contents` to confirm what a given deployment shipped.
7. **Environment variable names.** `filter_project_envs` without `decrypt`. Never request decrypted values.

## What good evidence looks like here

- An error cluster whose first seen predates the target PR and whose last seen is the deployment that shipped it
- A failed build whose log shows the problem a config change or workaround in the target fixes
- Runtime log lines with the exact error string the target now handles
- A deployment whose commit is the target commit, giving the exact ship time

## Common pitfalls

- **Retention.** Runtime logs only go back as far as the plan's retention, and runtime errors cover at most 7 days. Older targets have no runtime record here. Report that as a gap.
- **Preview versus production.** Preview deployments carry branch builds. Filter by target environment before reading a timeline.
- **Shared deployments.** One deployment carries every commit since the last. Cross-reference the target's exact commit.
- **Proxy behavior.** A routing change can live in config, middleware, or the framework. Check all three before attributing behavior to one.

## Safety

Read only. Never create, promote, or redeploy deployments, update projects or domains, change protection, create bypass links, or run sandbox commands. Read environment variable names, never values. Summarize log lines that carry customer data. Follow the [Safety](../../../estack/references/projects/airgoods-context-sources.md#safety) rules in the Airgoods context-sources map.

## What to return

For each relevant finding:
- Project name and deployment ID, commit, environment, and timestamp
- Error clusters with name, count, routes, and first and last seen
- Representative build or runtime log lines, verbatim, with customer data removed
- The routing rule or file that explains a proxy behavior, with its path
- Any gap from retention or missing access
