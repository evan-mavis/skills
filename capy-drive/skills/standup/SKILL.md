---
name: standup
description: "Draft Evan's daily standup: Yesterday from his work across Capy threads and captains, Linear, GitHub, his Notion Daily Driver work todos, and Slack, and Today from this week's meetings, open todos, in-progress issues and what's waiting on him. Show it in chat for approval, then fill his EM section of that day's Notion Stand Up page with toggles. Use for $standup, 'do my standup', or 'what did I do yesterday'."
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
- Created: `tools.linear.ListIssues({ view: { type: "All" }, filter: { creator: { $is: "66500895-ec4f-48b5-af76-861138dd6b6d" }, createdAt: { $within: ["2026-12-07", "2026-12-09"] } }, select: { identifier: true, title: true, status: true, createdAt: true, completedAt: true, updatedAt: true, url: true }, orderBy: "createdAt", limit: 50, archiveMode: "all" })`. That id is Evan. Run it again with `creator: { $is: "current" }`, which is the Capy app filing for him.
- The dates are UTC days and the second one is excluded. For Dec 7 ET, ask for Dec 7 up to Dec 9 as above, then keep only times inside the window. The result is text, not JSON. If it says `hasMore: true`, repeat with `skip: 50`.
- Assigned to Evan: the same call with `assignee: { $is: <Evan's id> }` and `completedAt: { $within: [...] }` for Done, then with `status: { $is: "In Review" }` for In Review. Keep those that moved in the window.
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
- https://linear.app/airgoods/issue/AIR-1234 (https://github.com/Airgoods-Inc/airgoods/pull/2400)
- https://linear.app/airgoods/issue/AIR-1235 (https://github.com/Airgoods-Inc/airgoods/pull/2401, https://github.com/Airgoods-Inc/airgoods/pull/2402)
```

- Put the bare full Linear URL first, with nothing before it on the line (a short label before it is fine only when it adds context the mention lacks). Put its PR URL in parentheses right after it on the same line; separate several PRs with commas inside the same parentheses (Evan, Dec 16). No nested PR sub-bullets. If an item has no PR, leave the parentheses off.
- Never wrap the Linear URL in markdown link text (`[AIR-1234](...)`). Notion only offers "Mention" for a bare URL.
- Work with no Linear issue (Slack decisions, bot setup, process changes) gets a short plain sentence, with any PR URLs in parentheses after it.
- Big projects get a **Linear issues** grouping, with one toggle per heading (Parent, Foundation, sub-issues in build order, and so on).

## 5. Today

Brainstorm Today from what's already planned. Every source is read-only.

- **This week's meetings:** the pages in Engineering & Product Meetings (`collection://4e5b699f-c9b8-4ac8-bb4a-cf326d2b058a`) from Monday of this week: Monday Open Agenda, Win the Week, earlier Stand Ups, and Friday Wrap-Up once it exists. Pull Evan's commitments, the week's goals, and Next steps with his initials (EM). Older weeks count only for items still open.
- **Daily Driver:** open work todos (`Type = '💼'`, not Done) that have Today checked or are due today or earlier. Never edit the Daily Driver for standup.
- **Linear:** Evan's In Progress issues, and In Review issues that are waiting on him.
- **Waiting on Evan:** PRs that need his ready or merge call, and other open decisions in his captains. Summarize them in one bullet (for example "review and mark ready the open mcp prs"). Leave out the release PR.

Write Today to be clear and concise, with no fixed cap. Put the main focus first, use the same line format as Yesterday, and drop anything that shipped since the source was written.

## 6. Show the draft in chat first

- Post the whole draft, Yesterday and Today, with the same groupings it will have in Notion.
- Note what was excluded and any data gaps, such as a source that failed or Slack not reachable.
- Stop and wait for Evan's approval or edits. Never write to Notion before he approves.

## 7. Write to Notion after approval

- Find the page with `notion-search` for `Stand Up — <Mon D>`, for example "Stand Up — Dec 8". It lives in the Engineering & Product Meetings data source `collection://4e5b699f-c9b8-4ac8-bb4a-cf326d2b058a`.
- Fetch the page. Replace only the EM section's **Yesterday** and **Today** blocks, using `notion-update-page` `update_content` with an exact `old_str`. Never touch other people's sections or Next steps.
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
- Write **Today** as a second top-level bullet under EM, after Yesterday, with its approved bullets nested beneath it (no toggles). Notion keeps nesting only with 2-space indents that match its fetched output. Tabs turn the children into one escaped paragraph, so fetch and check after writing.
- Fetch the EM section again and confirm the toggles and URLs saved. Report anything Notion flagged.
