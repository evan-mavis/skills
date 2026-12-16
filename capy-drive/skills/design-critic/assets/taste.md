# Evan's design taste

Rules earned from his own feedback. A reviewer proposes each rule and adds it only after Evan approves it. Each rule is a generic UI or design principle that applies across features and screens, such as spacing, hierarchy, type, color, or states. Never a feature-specific fix, copy, or behavior; that feedback stays a one-off fix. Empty until he approves one. Do not invent a rule.

## Format

Each rule is one sentence a screenshot can settle, followed by where it came from.

```md
### R1. <what the rule forbids or requires>

- **Check:** <how a reviewer confirms a violation from a screenshot>
- **Source:** "<Evan's words, quoted>", <round or thread>, <date>; approved by Evan, <date>
- **Fired:** <count of times a built screen broke it>
```

Number rules in the order they were earned and never reuse a number.

## Rules

### R1. Drop secondary copy that repeats what the screen already says nearby

- **Check:** For each helper line, subtitle or caption, look for the same information said elsewhere on the same screen (a heading, a status message, or the content right below it). If it's there, the helper copy fails.
- **Source:** "we don't need this small copy bc it says it right underneath" and "remove this subcopy, not needed", #1188 ui-review round 1 (pr-1188-round-1: web-vpage-submitted-mobile, wh-queue), 2026-12-03; approved by Evan, 2026-12-03 ("Approve as written")
- **Fired:** 2

### R2. Text size follows the hierarchy

- **Check:** In any list or panel, a group heading's text is visibly larger or heavier than the items under it, and items at the same level (such as scope names and tool names) look the same size. Fails when a child reads larger than its heading, or siblings at one level differ in size.
- **Source:** "make sure the font sizes are consistentent" (bot tool picker prototype, 2026-12-15 00:51Z); "scope text should be the same font or bigger than the tools to have a proper hierachy" (#2661 ui-review round 1, create-bot-expanded-desktop, 2026-12-15); "font size hierachy should be fixed, like subheading should be larges, then scope and tool should be smaller (but probably same size)" (#2661 ui-review round 2, r2-create-bot-search-write-desktop, 2026-12-15); approved by Evan, 2026-12-15 ("yes add that")
- **Fired:** 3
