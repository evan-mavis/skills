# Devin prompts for the native app

Use the test prompt to drive the app and the capture prompt for Before and After screenshots. The steps around them are in [iOS simulator work](airgoods.md#ios-simulator-work). Fill every `<placeholder>` except `<repo>`, which is the checkout path on Devin's Mac. Never paste credentials.

## Test prompt

Use an account that can do what you're testing. `testaccount@gmail.com` (store 43) has a payment method, credit and several brands in its cart. Name exact things to tap and what must be visible in each screenshot.

```text
Drive the native Airgoods iOS app, signed in, on an iPhone simulator on this Mac. This is a test only. Work in this one session.

Repository: airgoods-inc/airgoods. Check out exactly <full-sha>, detached.
Database: Neon child <neon-child-id>. It exists and has every migration for this commit.
Account: <account-email>, <who it is>.

SAFETY
- Never print a secret, connection string, token or password.
- Never place an order. Don't add a payment method, send a message, request samples, invite anyone, or accept a push notification prompt.
- Don't start the queue worker, webhooks or Inngest. Don't run a backend outside the kit. Don't create, migrate, reset or delete any database branch.
- Don't use ALGOLIA_SECRET_KEY.
- Don't edit tracked files, commit, push, open PRs, or comment on GitHub, Linear or Slack. No child sessions.

PART 1: set up, then wait for me
1. Record `date` at the start of every step.
2. Unpack the attached airgoods-mobile-qa-kit.tgz outside the checkout. Install dependencies: `pnpm install --frozen-lockfile`; `pnpm turbo build --filter=@airgoods/backend^... --filter=@airgoods/trpc-server^...`; `pnpm --dir apps/mobile install --frozen-lockfile`; `pnpm --dir apps/mobile build:deps`. If redis-server is missing, `brew install redis`.
3. `node kit/mobile-stack.mjs up --checkout <repo> --child <neon-child-id> --email <account-email>`
4. `node kit/mobile-stack.mjs metro --checkout <repo>`
   Each line starts with ok or FAIL. If one fails, read its log in ~/.airgoods-mobile-qa, fix the cause and run the same command again. Never weaken a check. Tell me exactly what you changed.
5. Get the dev client. Compare the runtime fingerprint of ~/.cache/airgoods-ios/AirgoodsDEV.app with `node_modules/.bin/expo-updates fingerprint:generate --platform ios` in apps/mobile (APP_VARIANT=development). If they match, use it. If not, build it from apps/mobile:
   export APP_VARIANT=development LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 SENTRY_DISABLE_AUTO_UPLOAD=true DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
   # Only if ios/ is missing or out of date, or this commit changes native dependencies or config:
   pnpm exec expo prebuild --platform ios --clean --no-install && (cd ios && pod install)
   /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild -workspace ios/AirgoodsDEV.xcworkspace -scheme AirgoodsDEV -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath ~/qa/dd ARCHS=x86_64 ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO build
   codesign --force --deep --sign - ~/qa/dd/Build/Products/Debug-iphonesimulator/AirgoodsDEV.app
6. Create an iPhone 16 on the universal iOS 26.5 runtime. Boot it with the default architecture, wait with `simctl bootstatus`, install the app, and launch it with `xcrun simctl launch --arch=x86_64 "$UDID" com.airgoods.mobile.development`.
7. `xcrun simctl openurl "$UDID" "exp+airgoods://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"`. Accept "Open in Airgoods DEV?", tap Reload if the first load times out, and close the dev menu. Stop at the signed-out welcome screen and take screenshot 01-welcome.png.
8. Send me every output line of both kit commands, both fingerprints, the timings and the screenshot. Then STOP. Don't sign in to the app before I reply "go".

PART 2: only after my go
Drive the app by tapping and typing in its UI. AXe works for taps, swipes and typing. Don't call the API or change the database instead of a UI step.
Sign in: tap Log in, enter the email, and type the password from ~/.airgoods-mobile-qa/password with `axe type --file`, output suppressed, so it's never shown. Don't screenshot or record while the form is open. If a saved session opens, log out first. Close the "Choose your price view" sheet if it appears.
Take each screenshot with `xcrun simctl io "$UDID" screenshot`. Look at each one, and retake it if a spinner, keyboard, alert or dev overlay covers what it's meant to prove. Dismiss dev overlays first and list their errors.
Record with `xcrun simctl io "$UDID" recordVideo --codec=h264 journey.mp4` after sign-in. Stop it with SIGINT.

Steps:
02-<slug>: <what to do; what must be visible>
03-<slug>: <what to do; what must be visible>
<For a checkout test: "Use the brand's own Checkout button. Raise the quantity if the brand's minimum isn't met. Stop with Place order visible and don't tap it.">

If a step fails, keep going where you can. Save metro.log, trpc.log and api.log for that moment and tell me which layer failed and why. From metro.log, report the ms of <requests that matter>.
At the end run `node kit/mobile-stack.mjs check --checkout <repo>` and count, read-only on the child, the orders created for store <store-id> since you started. It must be 0.

Attach every PNG, journey.mp4, the logs with tokens, keys and emails removed, and results.json: [{step, result: "worked"|"failed"|"not reached", seconds, screenshot, notes}]. List app bugs separately, with evidence. Keep everything running and wait for me.
```

When you have what you need, send this:

```text
Clean up: run `node kit/mobile-stack.mjs down --checkout <repo>`, shut down and delete the simulator you created, and delete your build and scratch files. Confirm nothing listens on 6391, 8000, 3008 or 8081 and that git status is clean. Don't delete the Neon child. Then stop.
```

## Capture prompt

Settle these first, because Devin stalls on them:

- Migrate the child to the After SHA and use it for both sides, so both show the same data.
- Name a test buyer with a multi-brand cart and credit, or allow another buyer.
- For loading and skeleton states, ask for request delays. Devin can't time them otherwise.

This prompt hasn't been run with the kit yet. If a shot opens a website page inside the app, such as order detail, tell Devin to run Web on :3000 too, because the kit doesn't start it.

```text
Capture Before and After screenshots of the native Airgoods iOS app on an iPhone simulator on this Mac. Capture only. Work in this one session.

Repository: airgoods-inc/airgoods. Start on the After SHA, detached.
Before SHA: <base-sha>
After SHA: <head-sha>
Commits in range:
<commit list, one "<sha> <subject>" per line>

Database: Neon child <neon-child-id> for both SHAs. It has the After SHA's migrations, so the kit may report some as unknown on the Before SHA.
Account: <account-email>. <If it lacks the needed data, use another buyer and record which one. | Don't use another buyer.>

SAFETY
- Never print a secret, connection string, token or password.
- Never place an order. Don't add a payment method, send a message, request samples, invite anyone, or accept a push notification prompt.
- Don't start the queue worker, webhooks or Inngest. Don't run a backend outside the kit. Don't create, migrate, reset or delete any database branch.
- Don't use ALGOLIA_SECRET_KEY.
- Don't edit tracked files, commit, push, open PRs, or comment on GitHub, Linear or Slack. No child sessions.

PART 1: set up, then wait for me
1. Record `date` at the start of every step.
2. Unpack the attached airgoods-mobile-qa-kit.tgz outside the checkout. Install dependencies: `pnpm install --frozen-lockfile`; `pnpm turbo build --filter=@airgoods/backend^... --filter=@airgoods/trpc-server^...`; `pnpm --dir apps/mobile install --frozen-lockfile`; `pnpm --dir apps/mobile build:deps`. If redis-server is missing, `brew install redis`.
3. `node kit/mobile-stack.mjs up --checkout <repo> --child <neon-child-id> --email <account-email>`
4. `node kit/mobile-stack.mjs metro --checkout <repo>`
   Each line starts with ok or FAIL. If one fails, read its log in ~/.airgoods-mobile-qa, fix the cause and run the same command again. Never weaken a check. Tell me exactly what you changed.
5. Get the dev client. Compare the runtime fingerprint of ~/.cache/airgoods-ios/AirgoodsDEV.app with `node_modules/.bin/expo-updates fingerprint:generate --platform ios` in apps/mobile (APP_VARIANT=development). If they match, use it. If not, build it from apps/mobile:
   export APP_VARIANT=development LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 SENTRY_DISABLE_AUTO_UPLOAD=true DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
   # Only if ios/ is missing or out of date, or this commit changes native dependencies or config:
   pnpm exec expo prebuild --platform ios --clean --no-install && (cd ios && pod install)
   /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild -workspace ios/AirgoodsDEV.xcworkspace -scheme AirgoodsDEV -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath ~/qa/dd ARCHS=x86_64 ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO build
   codesign --force --deep --sign - ~/qa/dd/Build/Products/Debug-iphonesimulator/AirgoodsDEV.app
6. Create an iPhone 16 on the universal iOS 26.5 runtime. Boot it with the default architecture, wait with `simctl bootstatus`, install the app, and launch it with `xcrun simctl launch --arch=x86_64 "$UDID" com.airgoods.mobile.development`.
7. `xcrun simctl openurl "$UDID" "exp+airgoods://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"`. Accept "Open in Airgoods DEV?", tap Reload if the first load times out, and close the dev menu. Stop at the signed-out welcome screen and take screenshot 01-welcome.png.
8. Send me every output line of both kit commands, both fingerprints, the timings and the screenshot. Then STOP. Don't sign in to the app before I reply "go".

PART 2: only after my go
Sign in by typing the password from ~/.airgoods-mobile-qa/password with `axe type --file`, output suppressed. Don't screenshot the form.
Capture every shot on the After SHA. Then run the kit's `down`, check out the Before SHA, repeat PART 1 steps 2 to 7 without waiting for me unless a line says FAIL, and capture every shot again. Build a second dev client only if the fingerprint differs.
Loading and skeleton states: delay <request> by <ms> locally so the state stays visible. Undo it afterwards.

Shots (same account, data, scroll and actions on both SHAs):
01 <slug>: <screen and state, how to reach it>
02 <slug>: <screen and state, how to reach it>

Attach one PNG per shot and side, named <nn>-<slug>-<before|after>.png, and manifest.json: [{"id","title","before","after","commit_before","commit_after","ios_runtime","device","account","notes"}]. In notes, say why any shot couldn't be captured. Then stop and wait for me.
```

The PNGs are raw. Check them against `manifest.json`, then write `review.json` yourself: regions, labels and coverage.
