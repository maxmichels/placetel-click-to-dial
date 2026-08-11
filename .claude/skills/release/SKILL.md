---
name: release
description: Bump the extension version and build a store-ready ZIP for Chrome Web Store / Edge Add-ons submission. Use when the user asks to "release", "package", "build a zip", or "prepare a store upload" for this extension.
disable-model-invocation: true
---

Prepare a new release of the Placetel Click-to-Dial extension by running the
project's own release script — `scripts/build-release.sh`. That script is
the single source of truth for the release process (it's documented in
README.md and works identically for a human running it directly, without
Claude). Do not reimplement its steps here.

1. Determine the version: if `$ARGUMENTS` contains one (e.g. `/release
   0.2.0`), use it. Otherwise read the current `version` from
   `manifest.json` and ask the user, or infer a bump from context (bugfix →
   patch, new feature → minor).
2. Run `scripts/build-release.sh <version>` from the repo root.
3. If it fails (locale key mismatch, invalid JSON, JS syntax error), stop
   and report the exact error — don't try to silently fix or bypass it.
4. On success, report the resulting ZIP path under `dist/` and the new
   version, and remind the user this still needs to be uploaded manually via
   the Chrome Web Store Developer Dashboard and the Microsoft Edge Partner
   Center — this only packages the file, it doesn't publish it.
