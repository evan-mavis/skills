# Airgoods project context

Apply this context only to work targeting `github.com/Airgoods-Inc/airgoods`, including its worktrees and explicitly targeted PRs. Continue through poteto-mode and its selected playbook. These project requirements apply throughout implementation, review, and verification.

## Context sources

Before planning or editing, follow Estack's [Gather context](../../SKILL.md#gather-context) step with the [Airgoods context sources](airgoods-context-sources.md) map.

## Environment, verification, and PR work

For an Airgoods cloud setup request, read [setup-cloud](../../../setup-cloud/SKILL.md) and carry it through database and server readiness. Before work requiring a running Airgoods app in a cloud session, use that skill to resolve the handoff and start missing required services. Do not assume dependency installation started the dev servers or that the repository bootstrap ran automatically. Documentation-only work does not need app startup.

For Airgoods verification, read the repository's own verify skill to select the affected apps and journeys. If the current checkout lacks it, report that verification is unavailable. User-visible bugs need a reproduction before editing and verification afterward. Features and improvements need a demo. Read the verifier before starting the work so its proof requirements guide the change. Green CI alone does not satisfy independent verification.

For verification and PR work, reuse the configured checkout's environment and start only missing authorized app processes. When verification needs a signed-in web app and none is running in a Capy cloud checkout, use the `stack.mjs` command in the shared rules (`project-user-airgoods-1-evan-mavis/AGENTS.md`, Local environment). It creates one disposable database that expires after 8 hours. Leave the app running when you finish, as the shared rules say. Otherwise, do not provision environments, use previewctl, or tear down environments; this takes precedence over conflicting setup guidance. Do not invoke cloud setup merely to satisfy a verification prerequisite. Explicit cloud setup follows its own lifecycle skill.

The selected verifier owns the surface, feature recipe, synthetic fixtures, pass predicates, required evidence, and app cleanup. When video is required, the catalog-resolved capture skill owns recording, rendering, and artifact mechanics. Keep the repository guides agent-agnostic. Read it before editing. Pass this context and the affected verifier pointers to delegates. Preserve mandatory live proof and independent review gates when tools are unavailable; report the blocker.

## Ready PRs and CI budget

This is Evan's default for every Airgoods PR. GitHub Actions minutes are budgeted, and one full CI run costs about 104 runner-minutes. CI and Tinybird CI run only on ready PRs into `main`, so a ready PR into `development` costs none.

- Open every Airgoods PR into `development` ready for review, with `pr_create` and `draft: false`, once the local checks pass (Evan, 2026-12-31). Open a draft only if a check failed or is blocked, and say which. A PR into `main` stays a draft until Evan approves it.
- Ready never means approved to merge. Ask for each merge with one `request_decision` card per PR.
- To deliver a native GitHub stack, merge it into one integration branch off `development` and open one consolidated PR. An independent fix still gets its own small PR.
- Verify locally, not in CI. Before a push, builders run `pnpm ci:affected --plan`, then every check it selects except the backend and web test shards, plus the test files their change touches. On a Capy cloud machine, the `builder-checks` command in the shared rules (`project-user-airgoods-1-evan-mavis/AGENTS.md`, Local environment) runs that set. They run those shards only when the change is broad, shared config, or CI and test infrastructure, and otherwise list them in the PR's Verification block as left for QA. Reviewers run no tests. QA Lead runs full shards and runtime checks once per PR, before Evan is asked to merge it. A device agent, working in a folder on Evan's MacBook, runs only the affected package checks, never the full suite.
- Batch review fixes into one push per review round. Never rerun CI only to recheck.

Local proof replaces the CI-green handoff in [Personal defaults](../personal-defaults.md#pull-requests) and the playbooks' ready-PR steps.

## PR titles, branches, and descriptions

For Evan's Airgoods PRs, the [PR template](../pr-template.md) replaces the repository's `.github/pull_request_template.md`, its `Feat:` title casing, and its `feat`, `fix`, and `chore` branch types. Use titles like `fix: correct checkout total (AIR-123)` and branches like `fix/air-123-checkout-total`. Record the verification that the repository's AGENTS.md requires (commands, scope, tested tree, outcome, and hosted or blocked checks) in the template's Verification block. Every other repository rule still applies.

## iOS simulator work

Use a Devin macOS session for all native `apps/mobile` testing and screenshots. Don't use Evan's Macs or Revyl. If Devin can't do it, report what blocked it.

The kit is in the project-user drive, `handoffs/qa-mobile-devin/`. `devin.sh` talks to the Devin API. `kit/` runs on Devin's Mac: it starts Redis, the API, tRPC and Metro against your database, with outside services blocked, and checks that sign-in writes to that database. It needs `DEVIN_API_KEY` and `DEVIN_ORG_ID` here. Never print either.

1. **Create the database.** Check out the commit you're testing and run `stack.mjs up --checkout <repo> --email <account>` from `handoffs/qa-sign-in/`. It creates one disposable child and migrates it to that commit. Note the child id it prints. Devin's kit resets the account's password, so don't run `up` again while Devin is working.
2. **Fill a prompt.** Use the [test prompt or the capture prompt](airgoods-devin-capture.md). Never put a credential in a prompt or message. The Devin org has its own Neon and staging secrets.
3. **Start one session:** `devin.sh start <prompt file> "<title>"`. It uploads the kit and prints the session id.
4. **Poll every few minutes** with `devin.sh status <id>`. Devin is done or waiting when `status_detail` is `waiting_for_user`; `status` stays `running`. Steer it with `devin.sh send <id> <file>`, in the same session.
5. **Check the safety gate before the app signs in.** Devin stops at the signed-out screen and sends the kit's output. Reply "go" only if every line says `ok`, including the child, the outbound block, the sign-in and the app bundle.
6. **Download with `devin.sh files <id> <folder>`** and look at every image yourself.
7. **Clean up.** Have Devin run the kit's `down` and delete its simulator. Then run `stack.mjs down` here, which deletes the child and confirms it's gone.

Proven on 2026-12-22 (commit 91518451e8, testaccount@gmail.com, store 43): sign-in, Home, keyword search, product, add to cart, cart, and checkout up to Place order, with screenshots and video. It took 17 minutes to reach the signed-out app, 10 of them the native build, and 25 minutes to reach checkout.

What to expect:

- **Native build:** the Mac's saved app was older than the commit, so Devin built a new one with Xcode 26.6 for x86_64. The build is lost when the session ends. Devin reused the `ios` folder and Pods already on the Mac. If your commit changes native dependencies or config, have it regenerate them; those commands are in the prompt but weren't run.
- **Simulator:** iPhone 16 on iOS 26.5, booted with the default architecture, with the app launched as x86_64. Booting the whole simulator as x86_64 gives a black screen. An app built with Xcode 27 crashed on iOS 27.
- **First launch:** Expo's first load often times out. Tap Reload. Close the dev menu, and dismiss the `expo-notifications` "Error reading persisted server registration info" message. Its cause isn't known.
- **Empty or slow Home:** first check the Algolia key. Without a valid one, Home fails at tRPC's 10-second limit. The kit checks the key and loads Home, filters and search before the app opens.
- **Search:** Devin's staging key covers only the main product, brand and best-seller indexes, so the other sorts (price, margin, newest) probably fail. The kit answers index settings from a saved copy, `kit/algolia-settings.json`. Don't use this setup to test settings or ranking changes. It uses Algolia only, not Typesense.
- **Outside effects:** the API and tRPC can't reach email, SMS, Slack, payment or shipping services. The app's Intercom login, PostHog and event tracking are off. The simulator itself still has internet access for images, and may send startup data to Sentry, Intercom or Expo.
- **Cost:** `acus_consumed` always reads 0. `on_demand_usage` is the session's spend in dollars beyond the plan's quota.

Not proven: placing an order, adding a payment method, push, the camera, pages that open the website inside the app (the kit doesn't start Web), background jobs, Android, and Before and After captures with the kit. Earlier Before and After captures worked without it, 14 pairs in about 1.5 hours.

## UI review coverage

For `ui-review` on an Airgoods PR, inventory every app the diff touches: `adminpanel`, `dashboard`, `dashboard-engineering`, `mobile`, `shopify-pos`, `shopify-sales-channel`, `warehouse`, `web`, and `web-public` under `apps/`, and `packages/ui`, `packages/email-templates`, and `packages/brand` wherever their change reaches a screen or email. Set `coverage.uiPattern` to `^(apps/(adminpanel|dashboard|dashboard-engineering|mobile|shopify-pos|shopify-sales-channel|warehouse|web|web-public)|packages/(ui|email-templates|brand))/.*\.(tsx|ts|jsx|css|svg|png|webp|otf)$` so Mobile styles, theme files, and assets count. Map hooks and other logic-only files to `notUserVisible` with the reason.

Capture `apps/mobile` in a Devin session, as described in [iOS simulator work](#ios-simulator-work). If Devin is unavailable or can't reach a surface, record each affected native item as uncovered with what blocked it, and tell Evan in the message that hands over the round. Never mark native blocked without telling him, and never record a native waiver without his explicit word.

## Other Airgoods workflows

Use the task skill only when its workflow is requested or required by the authorized task:

- Read `.agents/skills/query-local/SKILL.md` in the Airgoods checkout for development queries or `.agents/skills/query-prod/SKILL.md` in the Airgoods checkout for production queries. Follow the repo skill for read-only database evidence. Verify the target and keep credentials out of output. If the repo skill is missing, stop database querying and report the missing prerequisite.
- For an authorized local database refresh, read `.agents/skills/refresh-local-db/SKILL.md` in the Airgoods checkout.
- For an explicit disposable-branch request, read `.agents/skills/provision-neon-branch/SKILL.md` in the Airgoods checkout. Do not use it for normal cloud setup or verification. Its parent is the configured `NEON_PARENT_BRANCH_ID`. Never write to it, and treat child data as production-copy data with limited access.
- [Close release issues](../../../close-release-issues/SKILL.md) for release closeout. Preserve its audit and user-confirmation gate before changing issue states.
- For verification maintenance, read `.agents/skills/maintain-verification/SKILL.md` in the Airgoods checkout. This does not authorize product or infrastructure changes.

If the requested repo skill is missing, report that it is unavailable in the current checkout.
