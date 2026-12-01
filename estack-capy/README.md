# Estack for Capy

This package adapts the Codex and Devin Estack workflows for Capy. Skills retain their supporting files in `skills/`. The package does not provision services, credentials, or application environments.

## Install

For cloud threads, add this GitHub folder as a plugin in **Settings → MCP & plugins → From GitHub repository** using the repository's `estack-capy` folder URL. For a private repository, install the Capy GitHub App on it first. Use **Sync** on the plugin page after changes are pushed. Plugin skills are not available on paired-device threads.

Alternatively, copy the desired complete skill folders into a Drive scope's `skills/` directory, or into a repository's root `.agents/skills/` directory and commit them. Start a new thread on the updated branch for repository skills. Copies do not update automatically; copy them again to refresh. Include the referenced sibling skills when a workflow calls them.

Use `$estack` or `$poteto-mode` in a task, or select a skill with the composer. Capy resolves duplicate names in repository, Drive, built-in, then plugin order. Check the picker if a skill does not appear. Capy ignores plugin hooks and custom agent profiles, so invocation does not persist through a hook. Invoke the workflow again when needed. Delegation uses Capy's subagents and available tools rather than Devin or Codex agent profiles.

See [Capy's skill documentation](https://docs.capy.ai/skills) and [plugin documentation](https://docs.capy.ai/integrations/plugins). Editing this package does not publish or install it.

## Video evidence

Use [capture](skills/capture/SKILL.md) for required video evidence and polished same-take walkthroughs. It uses native Capy recording or the documented macOS capture path, preserves originals and provenance, and bundles the shared compositor. Its [finishing dependencies](skills/capture/references/runtime.md) are provisioned separately. Native recordings preserve their source cursor. They do not supply the Codex adapter's synchronized pointer timeline. Image-only UI review keeps its existing screenshot workflow and publishing.

## Standalone work and the delivery chain

[Estack](skills/estack/SKILL.md) selects the relevant [poteto-mode](skills/poteto-mode/SKILL.md) playbook and repository requirements. Standalone tasks follow that playbook directly. The delivery chain starts only when you approve PM's plan and explicitly say go. Each Captain then runs its bounded stage and hands off directly to the next one. No coordinator routes work.

The [Delivery playbook](skills/poteto-mode/playbooks/delivery.md) defines the reusable contract. Captain names below describe Evan's setup, not a roster installed by the plugin.

```mermaid
flowchart TD
    PM["PM: grill-me and to-linear-spec"] --> Plan{"Human gate 1: approve plan and say go"}
    Plan --> Prototype["Product Designer: prototype"]
    Prototype --> Design{"Human gate 2: pick a design direction"}
    Design --> Lead["Lead Eng: build, Estack self-verify, open PR"]
    Lead --> Visual["Product Designer: design-critic and image-only ui-review on PR"]
    Visual --> Build{"Human gate 3: approve the build"}
    Build --> Staff["Staff Eng: review crew runs interrogate and blast-radius, fix crew fixes accepted findings"]
    Staff -->|Head SHA| QA["QA Lead: prove-it-ships, fix bugs, own PR CI, capture video evidence last"]
    QA --> Merge{"Human gate 4: okay the named PR"}
    Merge --> Land["QA Lead: merge the okayed PR into its base"]
    Visual -->|UI-only fixes: commit, push, re-render| Visual
    Visual -->|Non-UI findings, recorded on the issue| QA
    Staff -->|Accepted findings: fix crew pushes to the feature branch, review crew re-reads the fix diff| Staff
    QA -->|Bugs, CI failures, base conflicts: fix branch, merge, re-test| QA
    Staff -.->|Fixes that need a visible change| Visual
    QA -.->|Fixes that need a visible change| Visual
    Prototype -.->|Product and scope questions| PM
    QA -.->|Fixes that change the feature| PM
    Issue[("Delivery issue: stage, head, evidence, approvals")]
    Status["Chief of Staff: read-only status"] -.-> Issue
    classDef human fill:#fff4cc,stroke:#805b00,color:#222
    class Plan,Design,Build,Merge human
```

Every handoff names the feature's delivery issue, moves it to the new stage, and comments what was handed off. The issue is the status record. During UI review, Product Designer commits UI-only fixes to the PR branch itself, runs the relevant local checks, re-renders the round, and iterates rounds directly with you. It records other findings on the delivery issue for QA Lead. Staff Eng's review covers those commits. A Staff Eng review crew thread records findings on the delivery issue without editing code, and a separate fix crew thread fixes the accepted findings and pushes directly to the PR's feature branch. It never pushes to the base, never force-pushes, and never merges. The review crew re-reads the fix diff, then Staff Eng hands off to QA Lead with the head SHA. QA Lead fixes its own bugs on a branch off the feature branch, one commit per fix, merges it into the feature branch once green, and asks PM before any fix that changes what the feature does. PM answers product and scope questions from the spec and asks you only when the spec does not cover them. Unchanged, still-valid approvals do not need another full pass. Later UI fixes rerun affected QA journeys and video evidence.

After you approve the design in UI review, Staff Eng, QA Lead, and their crew threads may change anything behind the UI, such as logic, data, performance, and refactors, but never what you see or the user flow: no changes to layout, spacing, copy, colours, motion, loading, empty or error states, or the order of steps. A fix that genuinely needs a visible change goes back to Product Designer, which makes it and runs a UI review of only the affected screens for your approval before the chain continues.

Several features can run at once, each with its own delivery issue, branch, and crew threads. Feedback never crosses features. Features that need Devin sessions or your Mac take turns. QA Lead resolves merge conflicts with the PR's base and re-tests.

## Captain responsibilities

| Captain | Owns | Skills and playbooks | Returns |
| --- | --- | --- | --- |
| PM | Context, product decisions, the lean authoritative spec, the kickoff gate, and mid-run product and scope answers | [grill-me](skills/grill-me/SKILL.md), [to-linear-spec](skills/to-linear-spec/SKILL.md) | Approved scope, your exact go, and answers recorded on the delivery issue |
| Product Designer | Design candidates, independent visual review on the PR, and UI-only fixes during that review | [prototype](skills/prototype/SKILL.md), [design-critic](skills/design-critic/SKILL.md), [ui-review](skills/ui-review/SKILL.md) | Design revision, sourced approval, image evidence, and concrete findings |
| Lead Eng | Implementation, local self-verification, PR creation, and engineering fixes until the PR handoff | [Estack](skills/estack/SKILL.md), [Feature](skills/poteto-mode/playbooks/feature.md), [Opening a PR](skills/poteto-mode/playbooks/opening-a-pr.md) | PR, exact head, executed local checks, and fix results |
| Staff Eng | Independent technical review in a review crew thread, and fixes for its accepted findings in a separate fix crew thread that pushes to the feature branch | [interrogate](skills/interrogate/SKILL.md), [blast-radius](skills/blast-radius/SKILL.md), relevant Estack review obligations | File-grounded findings, fix commits re-read by the review crew, head SHA, proof, and verdict |
| QA Lead | Final acceptance journeys, bug fixes after the build hands off, base conflicts, PR CI through the ship call, PR video evidence, and the merge you okay | [prove-it-ships](skills/prove-it-ships/SKILL.md), the repository's own verify skill, [Estack](skills/estack/SKILL.md), [capture](skills/capture/SKILL.md) | Passed, failed, or blocked criteria, exact head, environment, final video, and the named per-PR merge package |
| Chief of Staff | Read-only status across delivery issues; never routes work | None | Current stage, head, blockers, and next stage per feature |

All Captains use Estack for substantive work. Only QA Lead monitors CI. It subscribes to the PR, fixes failed checks on its fix branch, and confirms green CI on the final head before the ship call, recording status on the delivery issue. Other specialists do not poll, wait on, or babysit checks. They hand off local proof for the supplied head.

## Four separate authorizations

- Plan approval settles the named spec. It does not start prototypes or implementation.
- Your explicit go to PM starts the chain for that scope.
- Design approval selects a specific revision before implementation. Cosmetic corrections within that design proceed autonomously. Material changes reopen only the affected decision.
- Merge approval names each PR and its authorized revision. After a ship verdict, QA Lead runs the final PR merge into its base only after you explicitly okay that PR, and never merges a PR on its own. No earlier approval, green check, or autonomy grant authorizes merge or auto-merge.

## Bounded fixes and escalation

The initial failed run is not a fix attempt. After two failed fix attempts for the same failure, an independent diagnosis tests the assumed root cause. At most one in-scope recovery attempt follows. Another failure escalates to you. Renaming a finding or starting a thread does not reset the count.

Material scope or design changes, unresolved access, and safety actions escalate early. Lead Eng owns engineering writes until it hands off the PR. After that, Product Designer commits only UI-only fixes during UI review, Staff Eng's fix crew fixes Staff Eng's accepted findings, and QA Lead owns every other fix. Other independent reviewers remain code-read-only. QA Lead merges a PR into its base only after you okay that PR.

## Reports and evidence

Every specialist hands off to the next stage explicitly with `message_agent` and a comment on the delivery issue. A cross-Captain message does not transfer crews or automatically forward a child's report. Handoffs include the authoritative issue, verdict, exact head, commands or journeys, observed results, artifacts, unresolved findings, and sourced approvals. Direct approvals travel with your exact words, source, timestamp, revision, and limits, without asking you to relay them.

The feature's delivery issue holds mutable delivery state. Each stage inspects underlying proof before accepting a handoff. Old-head evidence and a successful dispatch do not prove the current head passed.

[ui-review](skills/ui-review/SKILL.md) supplies images only. QA uses [capture](skills/capture/SKILL.md) for final video evidence after the review gates. Evan accepted public PR images and recordings after disclosure that the URLs are public and dev data is copied from production, saying "this is totally fine" on November 25, 2026. Final media uses `tools.pr.uploadAsset` and the Markdown it prescribes. Secrets and credentials must never appear. A Drive link to the complete HTML review remains optional. See the [publishing policy](skills/ui-review/references/publishing.md).
