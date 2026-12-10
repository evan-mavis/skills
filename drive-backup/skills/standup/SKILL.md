---
name: standup
description: "Draft Evan's daily standup from yesterday's work across Capy threads and captains, Linear, GitHub, his Notion Daily Driver work todos, and Slack, show it in chat for approval, then fill his EM section of that day's Notion Stand Up page with toggles. Use for $standup, 'do my standup', or 'what did I do yesterday'."
---

# Standup

Build Evan's EM entry for today's Stand Up from what he did on the previous working day. Draft it in chat, wait for approval, then write it to Notion.

## 1. Window

- Timezone is America/New_York. "Yesterday" is the previous working day: on Monday, use Friday. Evan may name another day.
- Convert the day to a UTC window, midnight to midnight ET. Example: Dec 7 ET is `2026-12-07T05:00Z` to `2026-12-08T05:00Z`.

## 2. Gather (run the sources in parallel)

**Capy threads and captains**
- `tools.thread.list({ scope: "all", owner: "me", updated_since, include_archived: true, limit: 100 })`.
- `tools.thread.get` on each thread to read `created_at`. Keep threads created in the window, plus older threads with meaningful activity in it (list those once, as "also continued").
- The list carries each thread's captain and open PRs. Group work by captain (goalie, lead eng, staff eng, qa lead, designer, pm, all-in pricing dev, devEx).

**Linear**
- `tools.linear.listIssues({ creator: "Evan Mavis", createdAt: <window start>, orderBy: "createdAt", limit: 250 })`, plus `creator: "me"`, which is the Capy app filing for him. Filter both to `createdAt` inside the window.
- Also include issues assigned to Evan that moved to Done or In Review in the window.
- Issue URLs are always the full form `https://linear.app/airgoods/issue/AIR-1234`.

**GitHub**
- `gh pr list -R Airgoods-Inc/airgoods --state all --search "author:evan-mavis created:<start>..<end>" --json number,title,state,headRefName,url`.
- Run it again with `merged:<start>..<end>` to catch older PRs that merged yesterday.
- Map each PR to its issue by the `AIR-` key in its title or branch. PR URLs are the full `https://github.com/Airgoods-Inc/airgoods/pull/N`.

**Notion Daily Driver (work todos only)**
- Query data source `collection://2f609c70-ed37-802a-9b6f-000b5f668f42`: `SELECT "Task name", "Type", "Linear", "PR Link" FROM ... WHERE "date:Completed:start" LIKE '<YYYY-MM-DD>%'`.
- Keep only `Type = '💼'`. Drop personal todos (`👦`).

**Slack**
- Read the `slack` skill first.
- Collect Evan's own messages (Slack user `U0ACELTHUKS`) in the window.
- Read his threads with the bots (Gus, Otto, Clerk, Dex, the Grok bot) and the engineering channels (#engineering-tasks, #engineering-prs, #engineering-monitoring).
- Keep decisions, setups, process changes and open blockers, such as a new routine, a policy change, or an incident he flagged.

## 3. Dedupe and group

- One line per piece of work. The same work often shows up as a Notion todo, a Linear issue, a PR and a thread: merge them into one line that carries the issue URL and its PR.
- Group by workstream, for example: shipped features, bugs shipped, a named project such as the internal MCP, in review, bots and team process, flagged.
- Leave out personal todos, chit-chat threads and small Capy/tooling one-offs (UI color tweaks, VM evaluations, "what merged" lookups). Tell Evan what was left out.

## 4. Line format

Evan converts each Linear URL into a Notion **mention**: the chip with the Linear icon, ID, title and status. The mention already shows the issue's title, so a written label would only repeat it.

```
- https://linear.app/airgoods/issue/AIR-1234
  - https://github.com/Airgoods-Inc/airgoods/pull/2400
  - https://github.com/Airgoods-Inc/airgoods/pull/2401
```

- Put the bare full Linear URL first, with nothing before it on the line (a short label before it is fine only when it adds context the mention lacks). Put each PR URL on its own nested sub-bullet beneath it, one link per line, never inline or in parentheses, so each one can be converted to a mention. If an item has no PR, it has no sub-bullets.
- Never wrap the Linear URL in markdown link text (`[AIR-1234](...)`). Notion only offers "Mention" for a bare URL.
- Work with no Linear issue (Slack decisions, bot setup, process changes) gets a short plain sentence, with any PR URLs as nested sub-bullets beneath it.
- Big projects get a **Linear issues** grouping, with one toggle per heading (Parent, Foundation, sub-issues in build order, and so on).

## 5. Show the draft in chat first

- Post the whole draft in chat with the same groupings it will have in Notion.
- Note what was excluded and any data gaps, such as a source that failed or Slack not reachable.
- Stop and wait for Evan's approval or edits. Never write to Notion before he approves.

## 6. Write to Notion after approval

- Find the page with `notion-search` for `Stand Up — <Mon D>`, for example "Stand Up — Dec 8". It lives in the Engineering & Product Meetings data source `collection://4e5b699f-c9b8-4ac8-bb4a-cf326d2b058a`.
- Fetch the page. Replace only the EM section's **Yesterday** block, using `notion-update-page` `update_content` with an exact `old_str`. Never touch other people's sections or Next steps.
- Every major grouping is a toggle, nested under Yesterday:
```
- <b>Yesterday</b>
  <toggle>
  <b>All-in pricing: shipped</b>

  - https://linear.app/airgoods/issue/AIR-9729 (https://github.com/Airgoods-Inc/airgoods/pull/2349)
  </toggle>
```
  The toggle title goes on the line right after `<toggle>`, children come after a blank line, and nesting uses indentation. Don't use `<details>`; Notion saves it as literal text.
- The Notion API can't create Linear mention chips; `<link-preview>` is read-only. Write each Linear URL as a bare URL, then tell Evan to convert them: paste the URL or click it, then pick **Mention**.
- Fill **Today** only with what Evan gives you.
- Fetch the EM section again and confirm the toggles and URLs saved. Report anything Notion flagged.
