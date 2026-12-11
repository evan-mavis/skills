---
name: prove-it-ships
description: Test, fix, and get a PR green until there is irrefutable evidence it can ship, then call ship or hold. Use for "prove it ships", "can we ship this", or QA before a ship recommendation.
---

# prove-it-ships

Test this build until we have irrefutable evidence and 100% confidence that we can ship it.

## Steps

1. Read the diff and list every affected user flow, web and mobile.
2. Test each flow end to end in the real app with the repository's verify skill (its preflight, app guides, and sandbox data). Use a real device for native behavior and performance.
3. Check every price and total against the data itself, not the UI.
4. Reproduce each failure on the base branch to see whether the PR caused it.
5. For performance, repeat the same interaction on both builds and compare timings.
6. Fix every bug you find on a branch off the feature branch, one commit per fix. If a fix would change what the feature does (pricing logic, copy, UX, scope), ask PM instead.
7. When the fix branch is green, merge it into the feature branch, then get the main PR's CI green.
8. Re-test every affected flow at the final commit, not just the fixed ones.
9. Post status on the delivery issue.
10. Write the results into the PR body with Estack's [PR template](../estack/references/pr-template.md): failure and fix screenshots or video side by side in the Evidence Before and After table, and the commit tested, one line per flow, the fixes, and everything unverified in Verification. State checked prices as values; never paste SQL or query results into the PR. Run the template's check script after the edit.

## Report

- Commit tested
- One line per flow: what was done and the result; screenshots only for failures and fixes; price checks include the query result
- Fixes: each commit, what broke, how it was verified
- Unverified: everything not proven
- Verdict: **ship** only if every flow passes at the final commit, the main PR's CI is green, and Unverified is empty; otherwise **hold**, with why
