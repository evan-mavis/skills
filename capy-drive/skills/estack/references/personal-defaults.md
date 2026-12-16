# Personal defaults

These are personal preferences. Repository instructions and explicit requests override them.

## Working style

New task with a pstack playbook match or rigor needed → apply the `poteto-mode` skill. Casual turn or I opt out → don't.

Verify changes with the narrowest relevant checks, per pstack.

## Prose

Please be as concise as possible, if you can answer a question in under 3 sentences, please do!

## Commit messages

Start every commit subject with exactly one of `feat:`, `fix:`, `tech:`, `refactor:`, or `maintenance:`.

- `feat:` new features, UI additions, or other user-facing enhancements
- `fix:` bug fixes, including UI fixes
- `tech:` internal technical, infrastructure, or developer-experience changes
- `refactor:` restructuring that does not materially change behavior
- `maintenance:` cleanup, CI, dependency updates, or PR polish

Pick the prefix for the primary purpose. Keep the subject lowercase, concise, and imperative.

## Branch names

Use `<prefix>/<id>-short-kebab-case`, all lowercase, with the commit prefix and the lowercased Linear ID, for example `fix/air-123-checkout-total`. Without an ID, use `<prefix>/short-kebab-case`. The [PR template](pr-template.md#branch) owns this rule.

## Pull requests

Use GitHub native PR stacks. Do not require Graphite. Read membership and order from GitHub's native stack metadata. Keep stack topology changes with the root or assigned stacker.

Write every PR title and body with the [PR template](pr-template.md). Titles use the commit prefix, stay lowercase except for issue IDs and `code` symbols, and end with the Linear issue IDs in parentheses, for example `fix: correct checkout total (AIR-123)`. Bodies use the template's sections in order: Links (the Linear, Slack, and Capy lines), Summary, Risk (🟢 Low, 🟡 Medium, or 🔴 High, then why, with `Confidence: NN%` and its reason directly below), Evidence (a Before and After table, then `### How it works`: one mermaid diagram with Before and After subgraphs side by side and the changed steps highlighted), Follow-ups, and a closed Verification block. Run [check-pr-body.mjs](../scripts/check-pr-body.mjs) before you open the PR and after every later body edit. For Evan's PRs, the template replaces the repository's PR template and title casing and pstack's default description sections.

For standalone PR work and the acceptance specialist's final merge package, get CI fully green before handoff: every test, lint, type check, and other job the repository's CI runs. Then run the review loop in the agent, locally or in a cloud agent, with [interrogate](../../interrogate/SKILL.md), and fix its findings before handoff. Do not request GitHub review bots such as `@codex review` or loop on them on the PR. A merge still needs the person's explicit word. In the delivery chain, bounded specialists other than the acceptance specialist report their supplied head and local proof without polling, waiting on, or babysitting CI. The builder opens the PR before design review, independent engineering review, and final QA evidence. Only the acceptance specialist monitors CI and confirms the final head is green.
