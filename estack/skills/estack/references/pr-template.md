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

Six sections, in this order. Never drop one; write "none" where a section has nothing.

1. **Links.** Always first. Three lines, in this order and format: `Linear: [AIR-123 <issue title>](<url>)`, `Slack: <thread url>`, `Capy: <thread url>`. Write `none` after the colon when one does not exist.
2. **Summary.** At most five sentences on what the PR ships and why. Plain language, no jargon, no SHAs or file lists. Draft it, then run it through Evan's `bro`, `reword`, and `unslop` skills. When a session lacks them, write short, plain sentences with no jargon or AI filler.
3. **Evidence.** Before and after screenshots or video. For a change with no UI, one real before and after output, such as an API response or a log line. Never SQL or query results. Publish media only as the capture and ui-review skills allow; a final ui-review **Design** block goes here as a `### Design` subsection.
4. **Risk.** `🟢 Low`, `🟡 Medium`, or `🔴 High`, then one or two sentences on why. Always say whether the PR touches migrations, auth, money, or feature flags.
5. **Follow-ups.** A short list, or `none`. Staff Eng findings that Lead Eng did not fix go here.
6. **Verification.** A closed `<details>` block at the bottom with the summary `Verification`. Record the tested tree (commit SHA) and comparison base, each check run with its scope and pass or fail, each blocked check with its exact reason, and hosted checks still pending. QA Lead's flow results go here too.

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

## Evidence

**Before:** <screenshot, video, or real output>

**After:** <screenshot, video, or real output>

## Risk

<🟢 Low | 🟡 Medium | 🔴 High>. <one or two sentences on why, naming migrations, auth, money, or feature flags>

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

## Evidence

**Before:** `POST /api/checkout/quote` returned `{"subtotal": 120.00, "discount": 12.00, "shipping": 9.50, "total": 108.00}`

**After:** the same request returns `{"subtotal": 120.00, "discount": 12.00, "shipping": 9.50, "total": 117.50}`

## Risk

🟡 Medium. this touches money: every checkout with a promo code now charges shipping it used to drop. no migrations, auth, or feature flags.

## Follow-ups

- staff eng flagged that `quoteTotal` rounds per line instead of per order; left as is because totals match today.

<details>
<summary>Verification</summary>

- Tested tree: 3f9c2a1 on base origin/development at 8d41e07
- `pnpm ci:affected --plan` (backend): planned lint, typecheck, test for `@airgoods/backend`
- `pnpm ci:affected` (backend): pass
- Blocked: none
- Hosted: CI skipped while the PR is a draft

</details>
~~~
