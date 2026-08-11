# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Manifest V3 browser extension (Chrome + Edge) for Placetel click-to-dial. No
build step, no package manager, no bundler — plain JS/HTML/CSS loaded
directly by the browser. There is no automated test suite; verification is
manual (load the folder as an unpacked extension and click through it).

## Architecture

- `shared.js` holds all storage/API logic and runs in **three different
  contexts**: `importScripts`'d into the `background.js` service worker, and
  loaded via `<script>` in `popup.html`/`options.html`. It must stay free of
  DOM access so it keeps working in all three.
- `content.js` intercepts `tel:` link clicks on any page and messages
  `background.js` (extension context) to make the actual API call — content
  scripts run under the page's origin/CSP, so the Placetel API call can't
  happen there directly.
- `i18n.js` is a small helper that localizes `data-i18n*` attributes on page
  load; include it after `shared.js` and before the page-specific script in
  any new HTML page.

## i18n

Every string lives in `_locales/de/messages.json` and
`_locales/en/messages.json`. **Both files must have exactly the same set of
keys** — when adding or renaming a message key, update both locale files in
the same change. `manifest.json` uses `__MSG_key__` placeholders; HTML uses
`data-i18n` / `data-i18n-placeholder` / `data-i18n-title` / `data-i18n-html`
attributes (see `i18n.js`); dynamically created UI text goes through
`chrome.i18n.getMessage(...)`.

## Manifest permissions

Keep `permissions`/`host_permissions` in `manifest.json` minimal — only add
one when a specific API call needs it, and remove it again if the code that
used it is deleted. Unused broad permissions (especially `<all_urls>`-style
host permissions) slow down Chrome Web Store / Edge Add-ons review.

## Release workflow

- Releases are built with `scripts/build-release.sh <version>` — it
  validates locale parity/JSON/JS syntax, bumps `version` in
  `manifest.json`, and zips into `dist/`. This script is the source of
  truth; don't reimplement its steps elsewhere (the `/release` skill just
  calls it). It also works standalone, without Claude — see README.md
  "Build & Release".
- Branch + PR workflow: don't commit release-bound changes directly to
  `main`; open a PR.

## Testing changes

No automated tests. To verify a change: load the folder as an unpacked
extension (`chrome://extensions` or `edge://extensions`, Developer mode →
"Load unpacked") and exercise the popup, options page, and a `tel:` link on a
real page.
