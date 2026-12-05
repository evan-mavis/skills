# pstack source history

This file records the pstack snapshot reviewed for Estack and its source adaptations. This editable Devin variant is maintained with the other variant under `AGENTS.md`. Historical entries describe the original Codex adaptation.

## Snapshot

- Version: `0.15.51`
- Commit: [`a19705b938adff9da71d626b13e8c7901370f8ef`](https://github.com/cursor/plugins/commit/a19705b938adff9da71d626b13e8c7901370f8ef)
- Retrieved and compared: 2026-12-05
- Sources: `pstack/` and `cursor-team-kit/skills/deslop/`
- Previous reviewed commit: [`eb4db2b55b2b7dec3d9282754cddf0a56bf4ff10`](https://github.com/cursor/plugins/commit/eb4db2b55b2b7dec3d9282754cddf0a56bf4ff10), version `0.15.30`, compared 2026-10-22.
- Previous reviewed snapshot: `0.15.30` at [`8b3326d99fd4b993cb33a24dad8af03175c642c5`](https://github.com/cursor/plugins/commit/8b3326d99fd4b993cb33a24dad8af03175c642c5), compared 2026-10-23 in PR #11.
- Previous snapshot: `0.15.29` at [`88d47514b82e7c44f00f2b2a72ff6dd12158038c`](https://github.com/cursor/plugins/commit/88d47514b82e7c44f00f2b2a72ff6dd12158038c), compared 2026-10-20.
- Earlier snapshot: `0.15.28` at [`d457567332aa6989e753ea289f30ea2bfbc80bc0`](https://github.com/cursor/plugins/commit/d457567332aa6989e753ea289f30ea2bfbc80bc0), compared 2026-10-19.
- Earlier snapshot: `0.15.26` at [`0b8e952052d482ee6de06deebf14d590d77b1b34`](https://github.com/cursor/plugins/commit/0b8e952052d482ee6de06deebf14d590d77b1b34), compared 2026-10-18.
- Earlier snapshot: `0.15.25` at [`e5136d82418d2db3165ea1050d17577cd618cc05`](https://github.com/cursor/plugins/commit/e5136d82418d2db3165ea1050d17577cd618cc05), compared 2026-10-15.

### Reviewed after 0.15.32

- Adopt measurement decisions and noise limits before a run, and limit autonomous side fixes to the task goal. Check live PR state and head against verification receipts before Orchestrate reports.
- Adapt adversarial review to require reproducible behavior evidence and lead reruns. Preserve the existing rubric, source-backed security and maintainability findings, and each platform's delegation rules. Repros use isolated worktrees or scratch directories.
- Retain the Orchestrate tools, independent verification gates, capture pipeline, and deferred PR packaging. Skip the wholesale Orchestrate replacement, weaker review gates, stack ownership changes, Cursor model configuration, and video-only guidance without an equivalent skill here.
- Continue to skip the Statechart compiler rewrite. Preserve chart-to-spec and comparison workflows, safe integers, output recovery, and retained TLC evidence. Its qualified-name and SIGKILL fixes target rewrite-only code. Deslop is unchanged.
- Previous package snapshot was `9580c23696ac8d7abed0c166f2f9918800afb819`, version `0.15.32`, compared 2026-10-24. The separate run history reviewed `519d36aa98955bf680db01bcde5fdfba686dc901` without package edits on 2026-10-27.

### Reviewed through 0.15.51

- Adopt No prose as an explicit-only skill and add it to the help table. It inventories agent-facing docs, rules, and skills, replaces enforceable claims with code, types, lints, or tests, and prunes surviving prose by blinded ablation. Adapt the inventory to host-neutral rule and skill locations, transcript audits to accessible history, and judging to the Eval playbook's independent judge. Each host keeps its native invocation metadata.
- Adopt the Eval playbook controls: change-scaled sizing, preregistration, paired and negative controls, ablation, deterministic checks before judging, swapped-order pairwise judging with a verbosity check, baseline piloting, repeat trials, adherence and contamination audits, intention-to-treat totals, and blinded pairs for human-read output. Keep each host's model inheritance, cross-family reporting, and transcript access rules instead of the upstream Cursor paths and fixed model names.
- Skip the Reframe recipe, README row, and guide changes. Estack has no recipes reference or guide, and the help table covers discovery. Skip 0.15.49 Lean Statechart and 0.15.50 Statechart prose, which target the upstream compiler and Pele renderer Estack does not use. Deslop is unchanged.
- Previous reviewed snapshot: `0.15.48` at `41e400932eca14f289e7db717a70455256b6d388`.

### Reviewed through 0.15.48

- Adopt Reframe as an explicit-only skill and add it to the help table. It teaches ranked expert terms with checked sources, borrows terms from neighboring fields, and rewrites the description without executing the task. Each host keeps its native invocation metadata.
- Skip the upstream guide and README additions. The help table and skill description cover discovery. Deslop is unchanged.
- Previous reviewed snapshot: `0.15.46` at `aaeb0ea3a0584995aa8f55ce44c6c5259414b896`.

### Reviewed through 0.15.46

- Adapt the TLC line-ending fix so CRLF exception output preserves the same warning as LF. Keep the existing renderer and output safeguards.
- Skip the upstream Statechart compiler and Windows process rewrite, Cursor model configuration, and shortened workflows that remove checks. Deslop is unchanged.
- Previous reviewed snapshot: `0.15.42` at `bf0c7cd80abdbf7fe47b634978a7d1b4071f71a7`.

### Reviewed through 0.15.42

- Adapt Sharpen to request prototypes for choices experiments can settle. Preserve explicit constraints, user-owned product choices, and rewrite-only behavior.
- Skip Cursor model settings and the reduced How and Why workflows. Keep native delegation and evidence requirements. The Statechart fixes target the previously skipped compiler rewrite; retain the existing renderer and safety checks. Deslop is unchanged.
- Previous reviewed snapshot: `0.15.36` at `c742dd61706fbacc1b95f1a20b7b988cf096ce6c`.

## Historical Codex source adaptations

- Estack skills and playbooks target Codex. This file preserves the shared source history.
- `skills/poteto-mode/SKILL.md` uses the lowercase skill name `poteto-mode`.
- PR titles and branch names follow the bundled personal defaults.
- `skills/deslop/` is vendored from the source snapshot and runs before commits.
- Estack preserves the source license and includes the Codex runtime adaptations directly.
- `skills/why` carries local Airgoods additions in all three variants. Discovery reads the Airgoods context-sources map whenever the checkout is `Airgoods-Inc/airgoods`, even when why runs on its own. The roster examples, source playbook index, and incident-postmortem list Airgoods services first, and `references/sources/` adds `posthog.md`, `render.md`, `vercel.md`, `neon.md`, and `intercom.md`. Upstream `datadog.md` and `databricks.md` stay. Keep these additions when syncing why; they are not drift.
- Session hooks adapt [Aqua's Codex port](https://github.com/Aqua-123/pstack-for-codex/tree/main/hooks), with Estack activation forms and state isolated by chat and project. `NOTICE-hooks` preserves the source license. Generic Codex subagents continue to use the bundled poteto-agent prompt; no custom agent profile is installed.

### Reviewed after 0.15.30

- Adopt explicit model configs, shared-variable label validation, separate PROPERTY checks, parallel rule checks with single-worker counterexample replay, and partial-result warnings when TLC crashes while it reports a broken invariant. Record known bugs from agreed-spec configs and flag action conditions without code citations. Require replay through real entry points and distinguish runtime evidence from source inspection.
- Retain strict invariant coverage checks instead of allowing an unchecked current invariant in a comparison. Keep generated-path ownership, exclusive chart scaffolds, safe integer parsing, native metadata, and portable rename-failure tests. Canonicalize test temp paths on macOS and pass explicit renderer rule lists so the coverage regression reaches its intended check. Share the config parser between the runner and renderer. The helpers and tests have identical relative paths in all four variants and use no Cursor APIs.
- Skip the filesystem copy fallback. Its cleanup can delete a target another process creates before the copy fails. Keep rename failure and rollback behavior. Remove one redundant action-discovery comment. Deslop is unchanged. Upstream still reports version `0.15.30`; the reviewed commit records these later fixes.

### Reviewed through 0.15.32 on 2026-10-24

- Reconstructed this run from the four provenance files and open upstream-sync PR #11. Old automation memory was unavailable. Retained that PR's Statechart fixes and brought in current main, including deferred feature packaging.
- Adopt the watcher deadline cap for ordinary polls and query retries, and distinguish fork heads during stack discovery. Require parsed fork identity at the GitHub boundary. Keep native GitHub stack membership and exact-head orchestration unchanged.
- Recognize matching multi-backtick inline code in plan checks. Preserve the newer coupled-feature plan contract and Markdown fence handling. Port the two Statechart parser fixes for parameterized DOT actions and unclassified error-state dumps, with regressions.
- Generated TLA+ verification skills refer to Statechart by native skill name instead of embedding version-specific commands. Keep bounds, PROPERTY evidence, and real-code replay. Reflect identifies an editable destination and never changes installed caches. Explicitly authorized source PRs remain supported.
- Skip the Statechart renderer and automatic mise tool installation rewrite. It loses Estack's generated-path inventory, nested foreign-file ownership, exclusive scaffold writes, safe-integer rejection, and strict comparison-rule coverage. Keep the existing rename rollback and rendering contract. Do not copy prose for unsupported commands, goal witnesses, or new colors. A future port must preserve these protections first.
- Skip Ketchup-video for now. Its slide-video workflow has no shared renderer or verification helper. Keep evidence-based Ketchup and Devin's native guided videos without restoring the retired recorder.
- The active-PR-over-history fix targets an upstream branch-to-PR resolver absent from Estack's native-stack store. The GNU stat/date change targets Cursor transcript scanning absent from these native audits. Codex already reads mtimes with Node; the other hosts keep their explicit ownership checks. Swarm already has consecutive phase steps and a concrete result table. Claude marketplace update notes do not apply.
- Deslop is unchanged between the recorded snapshot and this review. Preserve native tools, metadata, agents, hooks, delegation, scheduling, session access, personal defaults, Airgoods overrides, artwork, licenses, and account release IDs. This run only updates the source PR. No merge, publication, installation, or refresh.

### Adopted from 0.15.30

- Added `statechart` from the reviewed upstream snapshot, with local safety fixes at its input and output boundaries. Adapted its tests to inject rename failures through Node on every platform and compare canonical Java temp paths. All rollback and isolation assertions remain. It draws user-visible states and numbered bug paths from TLA+ models, compares a fix or agreed spec, and generates a TLA+ skeleton from an agreed Mermaid chart.
- Added a generated-path inventory to preserve foreign output and reject unexpected paths, symlinks, and type changes. Refused partial scaffold targets and used exclusive writes for generated source files. Rejected TLA+ integers outside JavaScript's safe range. Required every current invariant in comparison configs and paired configs for renderer trace coverage.
- Preserved code-linked model actions, unchanged invariants, real-code replay before reporting a bug, inspected PNGs, counts from `summary.json`, and explicit model limits. Output stays in a scratch folder outside the repository.
- Adapted invocation metadata and help to this platform. Named the Node.js, Java, TLC, and PNG rendering prerequisites. The helpers use no Cursor APIs and have identical relative paths in all four packages.
- Skipped upstream manifest and guide changes. Native manifests and the existing help table cover packaging and discovery without duplicating the upstream guide. Deslop has no changes since the previous snapshot.
- Preserved native tools, delegation, scheduling, session access, personal defaults, GitHub native stacks, Airgoods overrides, artwork, licenses, and account release IDs.

### Adopted from 0.15.6 through 0.15.10

- `benchmark-checklist` and `principle-explain-the-number` vet performance claims. The benchmark checklist supports both Linux and macOS core-count commands. Perf issue and Hillclimb use it before acting on measurements and prefer cheaper changes first.
- `correct` fixes proven repeated mistakes through architecture, types, lint, CI, or tests before adding prose rules. Codex history must be accessible, and fixes remain within the requested scope. A correction outside this workflow does not automatically authorize repository changes.
- Architect screens for split ownership, duplicate ways to perform a task, importable internals, and lists that need manual synchronization. The TypeScript cast example now validates the whole shape with a schema.
- Poteto-mode starts fresh subagents for new work unless costly live state requires reuse. Its agent prompt, Swarm retries, and Autopilot-full queue handoffs agree. Autopilot owners push after each verifiable unit, and audits check the pushed branch and decision trail.
- Default decisions accept replies in plain words. PR descriptions use separate headings, a short change list, explicit scope, and concise validation. Repository templates still win. Purpose-built PR tools take precedence for supported operations, and created PRs attach to the Codex task.
- `poteto-help` routes help questions to bundled Estack skills. It explains Codex model inheritance, activation hooks, real runtime evidence, Airgoods overrides, and authorized scheduling. Its shorter map replaces upstream's Cursor setup instructions and guide links.

### Adopted from 0.15.11 through 0.15.20

- Verification-skill launch reaches a usable state with migrations and seed data. Missing journey preconditions fail explicitly. Setup supplied by a stand-in stays unverified on the real target.
- The receiving chat owns poteto-mode's playbook, progress, and delegation. Poteto-agent handles delegated tasks. Native platform tools and delegation limits remain intact.
- `ketchup` gives a read-only catch-up with current PR, CI, and agent state, pending user decisions, and comparisons from real evidence. Invocation syntax uses each host's conventions. Normal discovery remains available.
- The PR watcher paginates review threads and counts Bugbot passes across all pages. The new page type replaces the old single-query reader in every caller and test.
- The plan checker tracks fence character and length, so nested backticks, tilde fences, and indented fences cannot expose example headings as plan sections. Estack's verification markers and audit cadence remain unchanged.
- Worktree audits accept `--base <ref>`, fetch the selected origin branch with an explicit refspec before validating it, and print the checked base. Estack already resolves `origin/HEAD`. Keep its refusal to guess and each host's usage-ownership safeguards.

### Not adopted from 0.15.11 through 0.15.20

- Skip Cursor model defaults, model-rule setup prompts, typed-only help, and the root manifest. Estack already has native manifests and its own model and invocation policy.
- Skip broad prompt distillation, guide expansion, and copied help recipes. They remove useful workflow constraints or repeat existing guidance without proof of a benefit on Estack's hosts.
- Keep Unslop's existing description and discovery policy. Its automatic use is intentional in Estack. The Cursor-specific agent-name workaround is already covered by Estack's lowercase `comment-sicko` identifier.
- `cursor-team-kit/skills/deslop/` has no changes since the previous snapshot. Account release IDs, personal defaults, Airgoods overrides, artwork, licenses, and runtime safeguards stay unchanged. No plugin is published or installed by this sync.

### Adopted from 0.15.21 through 0.15.24

- The PR watcher classifies an owner-approval `ACTION_REQUIRED` Code Review Gate as its distinct gate kind on both read paths. Other CI checks in that state still fail. Behavior and regression tests match upstream. The classifier has an explicit name and no redundant comment.
- Worktree audits prefer readable Origin PR data and fall back to GitHub. Normalize open and draft PRs into protected buckets. Adapt upstream to fall back on malformed data as well as CLI failures. Keep each host's session and ownership checks.
- `in-your-own-words` restates the user's goals and problem. `sharpen` improves a task's approach and keeps an independent check. Both require explicit invocation through native metadata. Sharpen preserves user constraints and leaves product choices with the user.
- Delegate prompts include the resolved bundled poteto-mode path. Root-cause investigations propose a cheap persistent signal when finding the decisive fact took a deep investigation.
- Ketchup reports changes that matter to the user, checks numbers, avoids invented decisions, and aims for a brief reply without dropping decision context. Comparisons remain flexible and use existing evidence.
- Autopilot rebase pushes pin the lease to the expected remote SHA and stop on unexpected remote writes. Audits distinguish a pending decision from a stall. Autopilot-stack reserves rebases and PR topology for the root. Orchestrate workers and verifiers cannot retarget or merge. Shipping confirms that a merge landed on trunk.

### Skipped from 0.15.21 through 0.15.24

- Keep Graphite's tracked stack as Orchestrate's authority. Upstream's forge-base-chain replacement can use drifting PR bases and guesses `main` when default-branch resolution fails. Its CLI and store rewrite is not imported.
- Keep native model inheritance and reasoning defaults. Skip upstream model-family aliases, adaptive effort, and fast-mode policy.
- Keep detailed per-round proof, CI, patch-id, merge-prep, and bottom-frontier safeguards. Skip broad playbook cuts and weaker minor-fix review rules. Keep the 30-minute audits and native scheduling.
- Skip mandatory Ketchup pictures and fixed box limits. Keep evidence-based tables and diagrams. Do not make a quiet audit produce a routine status message.
- Cursor slash-menu instructions and Cursor-specific discovery paths do not apply to the other hosts. Existing native invocation and profile metadata already omit retired fields. Deslop has no changes since the previous snapshot.

### Adopted from 0.15.25 and the following principle revision

- Attack-the-premise tests the shared assumption directly instead of requiring an actor census. Failed fixes are evidence to check, not proof that the premise is false. Fix-root-causes distinguishes legitimate states from invalid states before deciding whether a guard is the fix. Reproduction, pattern searches, and cheap diagnostic signals remain.
- Make-operations-idempotent derives each step from current state and requires evidence of stale artifacts instead of prescribing PID locks. Test-behavior-not-implementation tests observable contracts, including external effects, against broken behavior and harmless internal refactors. Keep exact error-message checks when wording is part of the contract. Correct and the principle index agree.
- Ketchup explains each change and embeds existing screenshots or video inline when useful. Diagrams explain relationships and flows. Keep action items in text, brief replies, and read-only evidence gathering. Skip mandatory pictures, fixed box counts, and a separate visual word allowance.
- Deslop has no changes since the previous snapshot. Upstream README and guide summaries are covered by the updated principle index and skill descriptions; Estack's native README layouts remain.

### Reviewed after 0.15.25

- Adopt upstream `99743e9`'s removal of the suggestion that more than five actionable findings means poor filtering. Judge each finding by evidence and impact. Keep reviewer context, security scrutiny, and reasons for dismissed findings.
- Keep the rules for complete migrations, type-system examples, bounded worker count, and explicit result gaps. Skip broad deletions that remove useful guidance and minor cuts with no clear workflow gain. Native tools and invocation policies stay unchanged. Deslop has no changes since the previous snapshot.

### Reviewed through 0.15.26

- Add `create-formal-verification-skill` and its help route. Preserve code-to-proof mapping, actual atomic operations, explicit bounds and assumptions, broken-variant checks, unchanged findings, and one rerunnable command with a reproducible tool version. Generated skills use each host's project skill directory and name their real project scope in the description and opening instructions.
- Preserve the new skill's explicit-only policy through Codex `agents/openai.yaml`, Devin `triggers: [user]`, and Factory and Cursor `disable-model-invocation`. Invocation syntax stays native to each host.
- Ketchup lists every pending item with its meaning, evidence, risk, link when available, and recommendation. Unknown facts remain explicit. The reply can grow beyond a word budget. Keep the main story brief, read-only gathering, normal discovery, and optional visuals from existing evidence. Skip mandatory pictures and fixed box counts.
- Adopt the TypeScript brand example's verifying type guard and remove its assertion. Keep existing schema and boundary rules.
- Skip Claude packaging, generated harness trees, root manifest changes, broad guide rewrites, and name-only fixes already satisfied here. Skip upstream `scripts/check-pstack-docs.mjs`, which checks its guide, Custom Modes, and model setup. Native inventory, reference, and metadata checks cover the applicable package rules. The `make-bot-ui` change only renames a skill Estack does not ship and adds no workflow. Native metadata, runtime safeguards, personal defaults, Airgoods overrides, artwork, licenses, and account release IDs stay intact. Deslop has no changes since the previous snapshot.

### Reviewed through 0.15.28

- Add `maintain-formal-verification-skill` to trace covered changes, update verification from the code, and separate stale checks from code bugs. Preserve atomicity, bounds, counterexample replay, broken-code checks, and findings. Use isolated scratch checkouts. Record uncommitted covered changes without advancing the sync commit. Maintain generated-input fallbacks too, preserving their testing label and input limits. Preserve each host's explicit invocation metadata.
- Creation records covered files, functions, and a verified sync commit, then routes later drift to maintenance. Start ordering models with TLA+ unless a suitable checker already exists. If no code verifier fits, test real code with generated inputs and label the result as testing rather than proof.
- Setup offers formal verification once when absent and runs it only on acceptance. Help routes missing or stale checks to the matching workflow. Sharpen drops the rewritten-prompt ban while retaining actual task execution and user constraints.
- Skip upstream guide expansion, copied recipes, Claude installation instructions, and model-rule setup. Native setup, help, and manifests already cover those needs. Deslop has no changes since the previous snapshot. Personal defaults, Airgoods overrides, native tools, scheduling, hooks, session safeguards, artwork, licenses, and account release IDs stay intact.

### Reviewed through 0.15.29

- Sharpen now returns a rewritten prompt without executing the task. It names the expert approach, raw sources, specific methods and tools, and independent evidence before the rewrite. Preserve explicit user constraints, product and preference choices, and each host's explicit invocation metadata. This supersedes the earlier execute-after-framing behavior.
- Update the help route and Codex UI prompt to describe the rewrite. Skip upstream README and guide expansion, copied recipes, and upstream manifest changes. Estack's native help and metadata cover the behavior. Deslop is unchanged. Native tools, delegation, scheduling, hooks, session safeguards, personal defaults, Airgoods overrides, artwork, licenses, and account release IDs stay intact.

### Native GitHub stack correction

- The user uses GitHub native PR stacks. This supersedes the earlier decision to retain Graphite. Replace the orchestration helper's Graphite text parsing and local branch SHA reads with native GitHub stack membership, server order, and submitted head SHAs.
- Require an explicit native stack number for refresh. Keep ordered PR pins, atomic generation writes, exact-head verification, one topology owner, and refusal to infer membership from drifting base refs. API or metadata errors preserve the prior snapshot. All four variants use the same runtime behavior and retain native delegation and session rules.
- Ordinary PR operations keep their existing native tools. This correction does not advance the reviewed upstream snapshot.

### Estack review fixes

- PR #7 review found the approval-gate exception stopped at check parsing. Carry it through the aggregate merge assessment so an owner-approval gate can explain `BLOCKED` with rollup `FAILURE`. Preserve real CI failures and unexplained refusals. Snapshot and classifier tests cover both read paths.
- Isolate the audit test's `CODEX_HOME` in its temporary fixture. Tests must not scan the host's real session tree. Production Codex session checks and the other hosts' ownership safeguards remain unchanged.

### Deliberately retained or skipped

- Keep Codex model inheritance, session hooks, goal-tool authorization, bounded waits, and the existing 30-minute automation audit cadence. Do not import Cursor Custom Modes, `/loop 1h`, `.mdc` model rules, Cursor agent types, or Cursor cloud-only tools.
- Keep the current merge-prep rebase and patch-id safeguards. Skip the new Autopilot-full optimization that can avoid another rebase when trunk moves.
- Keep technical-writing source attribution. Upstream's removal of the attribution lines adds no workflow benefit.
- Personal defaults, Airgoods overrides, the custom logo, licenses, and account release identifiers remain unchanged. This source sync does not publish the private plugin.

## Devin adaptation

The Devin package uses native plugin metadata and skill triggers. Local custom profiles follow Devin's documented profile format. General workers receive the role prompt to inherit the parent model. Activation hooks adapt the Codex implementation to native Devin events, slash commands, project environment, and private state storage. Commands embed the source to avoid undocumented plugin-root variables. Codex UI metadata and the Codex JSONL session scanner are omitted. The same artwork is bundled without an unsupported icon manifest field. Scoped accessible history, live browser tools, and verified artifact delivery replace those host assumptions. Devin's native screenshots and guided videos replace the bundled Capture skill and its recorder dependencies. Required independent-review gates remain incomplete when the host cannot delegate. Airgoods retains its external GitHub Codex reviewer.
