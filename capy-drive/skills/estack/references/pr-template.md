# PR template

Evan's PR title, branch, and description format. It applies to every PR that Evan's pipelines open or edit: Estack and poteto-mode work, the feature chain (PM, Designer, Lead Eng, Staff Eng, QA Lead), and Goalie through airgoods-mode. For those PRs it replaces the repository's PR template and title casing, including Airgoods' `.github/pull_request_template.md` and its `Feat:` titles. Everything else in the repository's instructions still applies.

This file and `check-pr-body.mjs` have identical copies in `estack/references/` and `estack/scripts/` in Evan's Drive, `airgoods-mode/references/` in the Airgoods org Drive, and `estack/skills/estack/` in the evan-mavis/skills repo. Change all copies together.

## Title

`<prefix>: <short lowercase summary> (<ISSUE-ID>)`, for example `fix: correct checkout total (AIR-123)`.

- `<prefix>` is one of `feat`, `fix`, `tech`, `refactor`, or `maintenance`, the same prefix as the commit.
- Everything is lowercase except the issue IDs and code symbols in backticks.
- End with the Linear IDs in parentheses, comma-separated. Leave the parentheses off only when there is no issue. No trailing period.

## Branch

`<prefix>/air-<n>-short-kebab-slug`, all lowercase, with the same prefix set. Without an issue, use `<prefix>/short-kebab-slug`. Rename a tool-generated branch (`claude/...`, `codex/...`, `capy/...`) with `git branch -m` before the first push.

## Body

Six parts, in this order. Never drop one; write "none" where a part has nothing.

1. **Links.** Always first, as `## Links`. Three lines, in this order and format: `Linear: [AIR-123 <issue title>](<url>)`, `Slack: <thread url>`, `Capy: <thread url>`. Write `none` after the colon when one does not exist. Put a blank line between the lines. GitHub joins lines that only a single newline separates, so without the blank lines they render as one paragraph.
2. **Summary.** At most five sentences on what the PR ships and why. Plain language, no jargon, no SHAs or file lists. Draft it, then run it through Evan's `bro`, `reword`, and `unslop` skills. When a session lacks them, write short, plain sentences with no jargon or AI filler.
3. **Risk.** A short list. The first item is the level: `🟢 Low`, `🟡 Medium`, or `🔴 High`, then one or two sentences on why. Always say whether the PR touches migrations, auth, money, or feature flags. The item directly below it is `Confidence: NN%`, a value from 0% to 100%, with one nested line under it on why it is that confident.
4. **Evidence.** A two-column `| Before | After |` table that puts the before and after side by side: screenshots, video, or real output. For a change with no UI, keep each cell short: a code span or one short output line, such as an API response field or a log line. Never SQL or query results. Publish media only as the capture and ui-review skills allow. Under the table, a final ui-review **Design** block goes in a `### Design` subsection when there is one. Then always add `### How it works`: one mermaid diagram made with the draw-that skill and grounded in the diff. It is a `flowchart LR` with two subgraphs, `Before` and `After`, joined by an invisible `before ~~~ after` link so they render side by side. Highlight the steps that changed with a `classDef`, such as `changed` with a fill and a thicker stroke, applied with `class` or `:::`. Never draw only the new path as a single flow. Write `none` there for a test-only, copy-only, or config-only PR.
5. **Follow-ups.** A short list, or `none`. Staff Eng findings that Lead Eng did not fix go here.
6. **Verification.** A closed `<details>` block at the bottom with the summary `Verification`. Record the tested tree (commit SHA) and comparison base, each check run with its scope and pass or fail, each blocked check with its exact reason, and hosted checks still pending. QA Lead's flow results go here too.

Capy's `tools.pr.create` appends an "Open in Capy" badge (`<!-- capy-badge:start -->` to `<!-- capy-badge:end -->`) after Verification; the check allows that one badge there and nothing else.

Check the body, title, and branch before you open the PR, and the body again after every later edit, including edits by another stage. Run the copy next to the skill you follow: `scripts/check-pr-body.mjs` in estack, `references/check-pr-body.mjs` in airgoods-mode.

```bash
node check-pr-body.mjs body.md --title "fix: correct checkout total (AIR-123)" --branch "fix/air-123-checkout-total"
```

It reads the file, or stdin when no file is given, and exits non-zero with one line per problem. Fix the body until it passes. `--title` and `--branch` are optional.

### Skeleton

~~~markdown
## Links

Linear: [AIR-<n> <issue title>](<linear url>)

Slack: <slack thread url or none>

Capy: <capy thread url or none>

## Summary

<one to five plain sentences>

## Risk

- <🟢 Low | 🟡 Medium | 🔴 High>. <one or two sentences on why, naming migrations, auth, money, or feature flags>
- Confidence: <0-100>%
  - <one line on why it is that confident>

## Evidence

| Before | After |
| --- | --- |
| <screenshot, video, or short output> | <screenshot, video, or short output> |

### Design

<final ui-review Design block, only when there is one>

### How it works

```mermaid
flowchart LR
  subgraph before["Before"]
    direction TB
    <the old steps>
  end
  subgraph after["After"]
    direction TB
    <the new steps, with the changed ones marked :::changed>
  end
  before ~~~ after
  classDef changed fill:#fff3bf,stroke:#f08c00,stroke-width:3px
```

## Follow-ups

- <item, or none>

<details>
<summary>Verification</summary>

- Tested tree: <sha> on base <base ref and sha>
- `<command>` (<scope>): pass
- Blocked: <check and exact reason, or none>
- Hosted: <pending hosted checks, or none>

</details>
~~~

### Example

~~~markdown
## Links

Linear: [AIR-123 Fix checkout total](https://linear.app/airgoods/issue/AIR-123/fix-checkout-total)

Slack: https://airgoods.slack.com/archives/C0123456789/p1765340000000000

Capy: none

## Summary

the checkout total skipped the shipping fee when a retailer used a promo code. now it adds shipping after the discount, so the total matches the invoice. nothing else about pricing changes.

## Risk

- 🟡 Medium. this touches money: every checkout with a promo code now charges shipping it used to drop. no migrations, auth, or feature flags.
- Confidence: 90%
  - quote tests cover promo, no-promo, and free-shipping carts, and the new totals match the invoice math.

## Evidence

`POST /api/checkout/quote` with a 10% promo on a 120.00 cart and 9.50 shipping:

| Before | After |
| --- | --- |
| `"total": 108.00` | `"total": 117.50` |

### How it works

```mermaid
flowchart LR
  subgraph before["Before"]
    direction TB
    b_quote["POST /api/checkout/quote"] --> b_discount["apply promo discount"]
    b_discount --> b_total["quoteTotal"]
  end
  subgraph after["After"]
    direction TB
    a_quote["POST /api/checkout/quote"] --> a_discount["apply promo discount"]
    a_discount --> a_shipping["add shipping"]:::changed
    a_shipping --> a_total["quoteTotal"]
  end
  before ~~~ after
  classDef changed fill:#fff3bf,stroke:#f08c00,stroke-width:3px
```

## Follow-ups

- staff eng flagged that `quoteTotal` rounds per line instead of per order; left as is because totals match today.

<details>
<summary>Verification</summary>

- Tested tree: 3f9c2a1 on base origin/development at 8d41e07
- `pnpm ci:affected --plan` (backend): planned lint, typecheck, test for `@airgoods/backend`
- `pnpm ci:affected` (backend): pass
- Blocked: none
- Hosted: none; GitHub runs CI only on PRs into `main`

</details>
~~~
