---
name: estack
description: Route substantive engineering tasks through poteto-mode with Evan's defaults. Use for bug fixes, features, refactors, architecture, technical investigations, PR work, or an explicit Estack request. Skip casual turns and user opt-outs.
---

# estack

For a substantive engineering task or explicit Estack request:

1. Read [Personal defaults](references/personal-defaults.md).
2. Match the target repository using the project table below. Read its context when matched; otherwise use the generic workflow. Resolve the target from its Git remote or an explicit repository or PR supplied by the user. Normalize SSH and HTTPS forms, optional `.git`, and GitHub owner/repository case. Worktrees use their repository's identity. A folder name or similar app layout is not a match. If the task targets multiple repositories, apply each context only to its own work.
3. Before planning or editing, follow [Gather context](#gather-context). For a bounded delivery stage, read the supplied evidence first and gather only the missing context relevant to that stage.
4. Resolve `poteto-mode` from the current skill catalog and read it in full, then open its matched playbook and track its steps. If it is absent from the catalog, use the bundled [poteto-mode](../poteto-mode/SKILL.md). Read the applicable principle skills in full. Project context supplies requirements and task skills; it never replaces the playbook or its independent proof gates.

Skip casual turns and user opt-outs. Host instructions, repository instructions, and explicit user requests take precedence.

## Delivery chain and scoped stages

When the user explicitly kicks off delivery of approved scope, use poteto-mode's [Delivery](../poteto-mode/playbooks/delivery.md) playbook. Plan approval alone is not a build kickoff. Keep standalone Estack tasks on their normal playbook.

A specialist receiving a bounded stage brief applies the relevant skill and proof obligations, not the whole delivery program. Follow poteto-mode's [Scoped stages](../poteto-mode/SKILL.md#scoped-stages). Do not restart planning. Hand off directly to the next stage when your gate passes.

## Project context

| Target repository | Read before task-specific work |
| --- | --- |
| `github.com/Airgoods-Inc/airgoods` | [Airgoods](references/projects/airgoods.md) |

To add a project, add its context under `references/projects/` and one row here. Keep project rules out of generic playbooks. Pass the selected context's file pointer and target repository to delegates, including independent reviewers and scheduled runs. Re-resolve the context when the target repository changes.

## Gather context

Before planning or editing substantive work, gather the evidence that already exists:

1. When the task names or links an issue, read all of it: the description, comments, attachments, images and video, linked Slack threads or posts, linked customer requests, and related issues.
2. Pick the sources that can answer the task's open questions. Use the project context's context-sources map when it links one; otherwise use the connectors available in this session. Skip a source that cannot bear on the task. You do not need to query every service.
3. Gather bounded, read-only evidence from each source you picked. Confirm the connector and its current tool names in this session before relying on it.
4. Report each unavailable connector, attachment, or source as an explicit gap. Never skip one silently.

Never write to a source, or refresh, migrate, or mutate a database, only to gather context. Keep secrets, credentials, and customer data out of output. Pass the gathered evidence and gaps to delegates.

## Host and personal guidance

Use the skills available in the current Capy session. Invoke the relevant skill for each task; do not assume activation persists across tasks.

Write every PR title, branch, and body with the [PR template](references/pr-template.md) and check it with its script before opening or editing the PR.

Write ordinary responses in lowercase, clear, warm prose. Preserve case-sensitive technical text and exact required report prefixes. For rewriting text in Evan's voice, use [reword](../reword/SKILL.md).

Resolve each named skill through the current skill catalog first, including when a bundled sibling link appears in a workflow. This honors Capy's repository, Drive, built-in, then plugin precedence. Use a sibling link only when that skill is absent from the catalog. Once selected, resolve references, playbooks, and scripts belonging to that skill relative to its own files. Preserve their supporting files. Report missing capabilities without claiming the workflow completed.

## Issue reporting

This convention applies across Estack skills. If you encounter a problem with the environment, tooling, or task execution, or discover that plugin/skill guidance could make the work more efficient or clearer, explicitly report it using the exact prefix:

I RAN INTO AN ISSUE:

Briefly state what happened, its impact, any workaround used, and the specific documentation or tooling improvement recommended. Report issues even when a workaround allows the task to succeed. Never include credentials or sensitive data.

Keep these reports actionable and concise, and continue authorized work when possible. This convention does not authorize editing skills or changing infrastructure outside the task’s scope.
