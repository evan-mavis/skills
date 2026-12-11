### Run the delivery chain

Use this playbook when the user explicitly kicks off delivery of approved scope. Stages hand off directly to the next stage in sequence. No coordinator routes work. Keep role names generic here. Resolve actual specialists from standing instructions, not from reusable skills. In Evan's setup, the planner is PM, the designer is Product Designer, the builder is Lead Eng, the engineering reviewer is Staff Eng, and the acceptance specialist is QA Lead; Chief of Staff is a read-only status view and never routes work. For a standalone task, use its normal Estack playbook.

1. Planner: plan, hold the kickoff gate, and hand off to the designer on the user's go.
2. Designer: prototype, get the user's pick, and hand off to the builder.
3. Builder: build, self-verify, open the PR, and hand off to the designer.
4. Designer: design critique and visual review, get the user's approval, and hand off to the engineering reviewer.
5. Engineering reviewer: independent review, fix the accepted findings on the feature branch, and hand off to the acceptance specialist with the head SHA.
6. Acceptance specialist: prove it ships, own CI, and hand the merge package to the user.
7. Acceptance specialist: merge the PR into its base only after the user explicitly okays that PR.

#### Hold kickoff at planning

The planner owns context gathering, `grill-me`, and `to-linear-spec`. Plan approval records a planning decision only. Do not prototype or build from "approved" alone. The user's explicit go for the named scope, such as "go" or "build this", is kickoff. The planner records the exact authorization and source on the delivery issue, then hands off to the designer. If kickoff reaches another stage directly, that stage records it on the issue and tells the planner. Do not make the user relay it.

After kickoff, the planner answers product and scope questions from every stage. Answer from the approved spec and record the answer on the issue. Escalate to the user only when the spec does not cover the question.

#### Keep one delivery issue per feature

Each feature has one delivery issue, and that issue is the status record. Keep the approved spec and design pointers, acceptance criteria, branch and current head, current stage and owner, evidence references, unresolved findings, and sourced approvals there. Update it in place. Do not create parallel delivery issues or copy its mutable state into Drive, Captain notes, or a second tracker. Work threads and existing implementation subissues may link to it without duplicating its stage state.

The issue shows the actual stage, last verified head, evidence received versus evidence checked, blockers, and next actor. "Dispatched" is not "passed". A waiting design approval is not implementation in progress. A status view reads the issue and never routes work.

The delivery issue is a Capy issue. Use `tools.issue.read`, `tools.issue.update`, and `tools.issue.comment`. When a Linear spec exists, link it from the delivery issue. A Linear spec is never an alternative delivery record, so keep stage state on the Capy issue only. Do not transfer issue ownership merely to hand off a stage.

#### Hand off to the next stage

A stage hands off when its gate passes. Every handoff names the delivery issue, moves the issue to the new stage, and comments on the issue what was handed off. Then send the next stage a bounded brief with `message_agent`.

Read the current Capy docs for Captains, background work, and instructions before your first handoff. Inspect the destination with `tools.thread.get` or `tools.captain.get`. Use its current thread code or id, not a stale title or assumed parent path. Read tools' current signatures before use.

Every brief includes:

- The delivery issue and the next stage's current address.
- The stage, approved spec and design revisions, acceptance criteria, and exclusions.
- The repository, branch, exact head, builder, and evidence already gathered, including gaps.
- The relevant skills, allowed writes, proof obligations, and stop conditions.

The specialist reads Estack and follows its scoped-stage contract. A review pass allows code reads and isolated verification, not code edits. The visual review stage may commit UI-only fixes to the PR branch, the engineering review stage fixes its own accepted findings as stage 4 below describes, and the acceptance stage fixes the bugs it finds as stage 5 below describes. The builder owns engineering code and branch integration until it hands off the PR. After that handoff, the engineering reviewer owns fixes for its own accepted findings, and the acceptance specialist owns every other fix that is not UI-only. Record accepted non-UI findings from visual review on the issue for the acceptance specialist rather than starting writers in other crews. A design prototype may use an explicitly bounded prototype worktree. It does not authorize application implementation.

Use `tools.thread.create` only when a new work thread is needed under the responsible Captain. Use read-only shared subagents for independent inspection, or isolated verification environments when required. Preserve independence from the builder. Messaging another Captain neither transfers its crew nor makes its reports automatically reach the next stage. Require an explicit `message_agent` handoff to the next stage's address. A recipient in turn must explicitly hand off a child's result after inspecting it.

#### Run the stages in order

1. The designer applies `prototype` to unresolved design choices and uses `design-critic` before presenting the candidates. Require real artifacts and decision pointers. Pause for the user's pick of a specific design revision before implementation, then hand off to the builder. If the design skills or taste inputs are unavailable, report the gap rather than claiming design passed. For a feature without UI, record the evidence for a design-stage exemption and obtain the user's approval of that boundary.
2. The builder applies Estack's relevant implementation playbook, tests, and `deslop` within the approved design and scope. Start from the selected prototype branch when appropriate. Keep one integration branch for coupled work. Self-verify with the repository's required local checks and evidence, then open the PR before design review. Hand off the PR and exact head to the designer without waiting for CI.
3. The designer inspects the PR branch and exact head with `design-critic` and image-only `ui-review`. Run visual review and in-scope correction rounds autonomously, iterating rounds directly with the user. The designer applies UI-only fixes itself: it commits them to the PR branch, runs the relevant local checks, pushes, re-renders the round, and records the new head on the issue. The final ui-review Design block goes in the PR's Evidence section as a `### Design` subsection, per Estack's [PR template](../../estack/references/pr-template.md). A UI-only fix changes presentation alone, with no change to data, APIs, state logic, or schema. Record every other finding on the issue and hand it forward with the build. The acceptance specialist fixes it, so the designer stays the only writer during visual review. Do not require another user approval for each cosmetic fix. Reopen design approval if the proposed correction materially changes the approved design or scope. Once the user approves the build, hand off to the engineering reviewer.
4. An independent engineering reviewer runs one crew thread or subagent that reviews and a separate one that fixes. The review side applies `interrogate` and `blast-radius` to the actual diff and affected behavior without editing code. It reviews the full diff at the current head, including the visual review stage's commits, requires file-grounded findings and executed proof where the skill requires it, and records its findings on the delivery issue. Keep them separate from the visual review stage's findings. The fix side fixes the accepted findings and pushes directly to the PR's feature branch. It never pushes to the base, never force-pushes, and never merges. The review side re-reads the fix diff before the handoff. Accepted findings the fix side leaves unfixed go in the PR's Follow-ups section. Then the reviewer hands off to the acceptance specialist with the head SHA. The builder's own second look does not satisfy independence.
5. An independent acceptance specialist applies `prove-it-ships` with the repository's own verifier and full affected user flows against the acceptance criteria. Require its environment and data preflight, negative cases, and regression coverage. Report each criterion as passed, failed, or blocked with evidence. The acceptance specialist fixes each bug it finds on a branch off the feature branch, one commit per fix, then merges that branch into the feature branch and pushes once it is green. A fix that would change what the feature does, such as pricing logic, copy, UX, or scope, goes to the planner as a question instead. After design and independent engineering review pass, use `capture` for the final PR video evidence. Keep `ui-review` image-only and `capture` video-only. Later UI fixes require affected acceptance journeys and video evidence again on the new head. Do not substitute a review summary or green CI for these journeys.

After the user approves the design in visual review, the engineering reviewer, the acceptance specialist, and their crew threads may change anything behind the UI, such as logic, data, performance, and refactors, but never what the user sees or the user flow. They do not change layout, spacing, copy, colours, motion, loading, empty or error states, or the order of steps. If a fix genuinely needs a visible change, do not improvise. Send it back to the designer, which makes the change and runs a `ui-review` covering only the affected screens for the user's approval before the chain continues. No separate screenshot comparison against the approved round is required.

After design approval, continue within the approved scope without routine permission requests. Ask early for material scope or design changes, unresolved access, safety actions, or the repeated-failure limit below. These gates override general autonomy grants. Safety and merge permissions remain separate from delivery permission. If a required skill or repository verifier is missing, report the gap and obtain an authorized equivalent proof plan. Never mark that gate passed without its proof.

#### Run features in parallel

Several features may run at once, each with its own delivery issue, branch, and crew threads. Name the issue in every handoff and message. Never mix feedback, findings, approvals, or evidence between features. When several features need the same exclusive resource, such as a Devin session or the user's own computer, run them on it one at a time. The acceptance specialist resolves merge conflicts with the PR's base on the feature branch and re-tests the affected journeys and CI on the new head.

#### Own CI at acceptance

Only the acceptance specialist monitors CI during delivery. It owns getting the PR's CI green through the ship call and records CI status on the delivery issue. Other specialists do not poll, wait on, or babysit CI. They verify their supplied head, record local proof and findings, and hand off. CI does not delay the handoff to design review, engineering review, or acceptance verification. For Airgoods, CI runs only after Evan approves the PR ready; before that, verify locally and never rerun CI to recheck, per the [draft-first default](../../estack/references/projects/airgoods.md#draft-prs-and-ci-budget).

PR callbacks normally reach the thread that opened the PR. The acceptance specialist reads the current `capy.subscribe` signature and subscribes from its own thread with `source: { type: "pull", repository: "owner/repo", number: <PR number> }`. Inspect current-head checks on each relevant wake. Fix a failed check on the fix branch, then recheck the new head and affected gates. If subscriptions are unavailable, record the monitoring gap on the issue. Confirm fully green CI on the final head before the ship call. Cancel the subscription when delivery ends.

#### Handle failures without restarting delivery

Keep the failed stage current and record the finding, head, evidence, owner, and retry count on the delivery issue. Route the smallest root-cause fix to the stage that owns it: the builder before it hands off the PR, the designer for UI-only fixes during visual review and any visible change after design approval, the engineering reviewer for its own accepted findings, and the acceptance specialist for every other finding after that. Re-run the failed gate and every affected downstream gate on the new head. Re-run upstream gates only when their assumptions changed. Preserve still-valid approvals and evidence with explicit scope. Never present old-head proof as current-head proof.

Allow at most two fix attempts for the same failure, excluding the initial failed run. If both attempts fail the same gate, stop writing fixes that assume the same cause. Apply `principle-attack-the-premise`, inspect the root cause independently, and record the evidence and a bounded recovery proposal on the issue. After that diagnosis, allow at most one recovery attempt within approved scope. Escalate to the user if it fails or if recovery needs a material change, access, or a safety action. Keep the original count through diagnosis. Do not reset the retry count by renaming the finding or starting another thread. Repeated identical infrastructure errors are an environment blocker, not a reason to restart the feature.

A material change reopens only the affected scope or design decision. Obtain sourced approval of that revision, then resume from the earliest invalidated gate. Do not silently expand scope or repeat the entire pipeline.

#### Verify evidence and close the handoff

Every handoff carries a verdict, exact inspected head, commands or journeys run, observed results, artifact references, unresolved findings, and authorization provenance. A direct user conversation counts as an approval source. Record the user's exact words, thread or comment reference, timestamp, approved artifact revision, and limits on the issue and in the handoff. Distinguish plan approval, kickoff, design approval, scope changes, and merge authorization. Never widen one into another.

The receiving stage reads the underlying logs, screenshots, recordings, diffs, and approval sources before accepting a handoff. Check the head, target environment, criteria coverage, and result. Send missing or ambiguous proof back to the responsible stage. Do not claim tests ran from reports alone. Label unavailable proof as blocked and simulations as simulated.

At readiness, the acceptance specialist presents the PR links and current heads, approved spec and design, acceptance results, independent engineering and visual verdicts, CI results, remaining risks, and evidence links. Evan explicitly accepted public PR review images and QA recordings through `tools.pr.uploadAsset` at 2026-11-25 02:50-02:52 UTC in DevEx, saying "this is totally fine" after disclosure that the URLs are public and dev data is copied from production. Upload final review images and QA video, then embed exactly the Markdown the tool prescribes. Never include secrets or credentials in artifacts. Drive links remain allowed but are not required. Resolve findings or state exactly what remains. Request the user's explicit approval for each named PR. After a ship verdict, the acceptance specialist runs the final PR merge into its base only after the user explicitly okays that PR. It never merges a PR on its own. Never merge or enable auto-merge from plan approval, kickoff, design approval, green CI, or a general autonomy grant. If approval reaches another stage, record its exact source, but the merge executor must still satisfy the host's explicit authorization requirement in its own conversation.

Immediately before merge, compare the current PR head with the reviewed head and authorized revision. A later push requires affected gates again and renewed approval for changes outside the user's exact authorization. Never treat approval for one revision as permission for arbitrary later changes.

**Reply:** Current stage, verified head and evidence, unresolved blockers, and the next stage. At completion, provide the evidence package and named per-PR merge ask. Do not claim a real end-to-end pilot from a synthetic handoff exercise.
