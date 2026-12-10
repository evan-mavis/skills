# PostHog

## What this source contains

- **Feature flags.** Definitions, release conditions, status, version history, and an activity log of who changed each flag and when
- **Experiments.** Hypothesis, variants, exposure, results, and the flag behind each one
- **Events and properties.** What users did, queried through saved insights or HogQL
- **Insights and dashboards** the team saved to watch a feature
- **Annotations.** Dated notes on charts, often marking a release or an incident
- **Activity logs** for flag, experiment, insight, and other configuration changes
- **Session recordings** tied to an event or person, when recording is on

At Airgoods, PostHog holds A/B tests, feature flags, and product analytics. It answers whether a flag or experiment gates the code, who sees which variant, and how users behave. The strongest "why" evidence here is a flag or experiment that existed before the code took its shape, and a change in user behavior that lines up with the ship date.

## How to search it

Use the PostHog MCP. It routes every PostHog tool through one `exec` tool that takes CLI-style commands (`tools.posthog.exec` in Capy). Send one command per call:

- `learn -s "<keywords>"` first, as the server requires, and load the skills it matches
- `info <tool>` once before calling a tool whose schema you haven't seen
- `call <tool> <json>` to run it

1. **Orient.** `call projects-get {}` confirms the active project. If more than one project could be the target, ask instead of guessing.
2. **Start from the flags the target reads.** Grep the target and its callers for flag keys. For each key:
   - `feature-flag-get-definition-by-key` for its conditions and status
   - `feature-flags-activity-retrieve` for who created and changed it, and when
   - `experiment-get-by-flag-key`, then `experiment-get` and `experiment-results-get`, for an experiment behind it
3. **Find what the team watched.** `insights-list` and `dashboards-get-all` with the feature name, then `insight-get` for the matches.
4. **Check annotations** near the ship date with `annotations-list`.
5. **Measure behavior.** Find event names with `read-data-schema`, run `learn hogql`, then count events before and after the ship date with a `SELECT` through `execute-sql`.
6. **Trace configuration changes** with `advanced-activity-logs-list` when the question is who changed a setting and when.

## What good evidence looks like here

- A flag created shortly before the target PR, whose key the target reads, with a rollout history in its activity log
- An experiment whose hypothesis and result name the variant the code now hardcodes
- A saved insight or dashboard named for the feature, created by the PR author
- An annotation dated at the ship date
- An event count that shifts at the ship date. This is circumstantial support, not proof.

## Common pitfalls

- **Dead flags.** Code can still check a flag that rolled out to everyone months ago. The flag's history explains the original gate, not today's behavior.
- **Missing flags.** A flag that isn't found may have been deleted. Check the activity log before calling it absent.
- **Event renames.** A renamed or re-instrumented event looks like a behavior change. Check the event definition's history around the date.
- **Same-day noise.** Other releases, campaigns, and seasonality move the same numbers. Name them as competing explanations.
- **AI summaries.** Chart explanations and generated summaries are inference. Cite the underlying query and numbers.

## Safety

Read only. Never call a tool that creates, updates, deletes, enables, disables, launches, ends, pauses, or rolls out anything, and never pass `--confirm`. Return aggregates, not person properties, emails, or what a recording shows a specific user doing. Follow the [Safety](../../../estack/references/projects/airgoods-context-sources.md#safety) rules in the Airgoods context-sources map.

## What to return

For each relevant finding:
- Flag or experiment key and ID, who created it, and when
- Rollout and variant changes from the activity log, with dates
- The experiment hypothesis and result, quoted
- Each HogQL query you ran, verbatim, with its aggregate result
- A link from `generate-app-url` when available
