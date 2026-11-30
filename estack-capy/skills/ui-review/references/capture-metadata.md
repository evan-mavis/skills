# Capture and highlight metadata

## Capture integrity

Before editing, identify and verify the pre-change Git baseline, including why that commit is appropriate for the issue or PR. Record its SHA, clean or dirty state, and how the running app was built from it. Use the project's safe baseline procedure. Do not reset a checkout with uncommitted work and do not alter product flags to get a screenshot. If a safe baseline run is blocked, leave the Before side missing and explain the gap. Never use the changed build as Before.

Record the current commit and the dirty patch digest when the head includes uncommitted changes. Confirm that the serving process uses that source and that any required rebuild has finished. Match account role, route, action sequence, fixture data, viewport, device scale, and scroll position. Capture through normal app actions. Record the capture time and tool, plus evidence of the running build. A SHA written into JSON alone does not prove provenance.

Build a coverage list from changed code and shared callers. Include the roles, permissions, loading, empty and populated data, validation, errors, disabled controls, content lengths, dialogs, menus, and responsive states that the change materially affects. Capture each distinct user-visible state once. Skip variants that look the same, such as ones that differ only in backend behavior. Inspect each image before keeping it.

Export original screenshots from the browser tools. Keep them outside the application repository. Record each raw screenshot's SHA-256 and its capture provenance. Keep highlight metadata and any annotated viewing copy separate from the raw evidence. Round folders stay local on the reviewer's machine, because dev data may be copied from production. Never commit them or publish them publicly, for example with `tools.pr.uploadAsset`, unless the reviewer asks for it.

Use authenticated full-app captures first. When one is blocked, state the exact gap beside the comparison. A component preview may supplement the evidence with `kind: "component-preview"` and a short gap note. Use `kind: "example-fixture"` for template validation. Never present either as authenticated evidence. For entirely new UI, Before may show the previous entry point or the surrounding screen, with the comparison explaining that the new UI did not exist.

## Capture record

For each image, store a record in this shape. `diff-captures.mjs --review` writes `regions`; you supply the rest.

```json
{
  "src": "captures/head/requests--filled--desktop.png",
  "width": 1440,
  "height": 1000,
  "sha256": "64 lowercase hexadecimal characters from the original image",
  "regions": [
    { "x": 80, "y": 300, "width": 460, "height": 64, "label": "Responsibility copy" }
  ],
  "capture": {
    "kind": "authenticated-app",
    "commit": "full verified Git SHA",
    "dirtyPatchSha256": null,
    "buildEvidence": "Worktree path and serving process or build identifier",
    "capturedAt": "ISO-8601 timestamp",
    "tool": "capture tool used",
    "route": "/requests/example",
    "role": "brand",
    "state": "filled request",
    "dataKey": "dev-data-snapshot",
    "viewport": { "width": 1440, "height": 1000, "deviceScaleFactor": 1 },
    "scroll": { "x": 0, "y": 0 }
  }
}
```

Use actual PNG or JPEG pixel dimensions for `width`, `height`, and the rectangles, not CSS viewport units. Convert CSS measurements by the capture scale and crop origin. Keep region coordinates relative to that image. Each rectangle has positive dimensions and fits inside the image. Several rectangles are allowed. When a move is itself the change, such as a reordered list, mark the old location in Before and the new location in After by hand. Exclude unrelated timestamps, avatars, animation, and other dynamic noise. Never mark the whole screen to hide an uncertain diff.

The page draws each region as a box sized from these coordinates, as a percentage of the stored width and height, inside a wrapper with the same aspect ratio. The image renders at `width: 100%; height: auto` with no letterboxing. A border uses `box-sizing: border-box` so it stays inside its rectangle. If you change the layout to contain or cover, account for the image offset and crop before reusing the metadata.

The validator requires Before to have no dirty patch and rejects a pair with the same commit and patch identity. Different SHAs do not establish a correct baseline. Inspect the Git history and the running build. Missing or mismatched evidence stays a reported gap even when metadata validation passes.

## Overlays

`regions` from the diff script carry a rectangle per changed area plus a `signature` of the before and after crop, and a `changedPixels` count. The script already ignores content that only moved. Curate the rest by hand: keep a region only around a change a user would see as different, drop shifted or unchanged content, and label each kept region specifically. `Changed area N` is a placeholder; the final build rejects it. Before uses red, After uses green. Never bake marks into the original image.
