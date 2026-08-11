---
name: release
description: Bump the extension version and build a store-ready ZIP for Chrome Web Store / Edge Add-ons submission. Use when the user asks to "release", "package", "build a zip", or "prepare a store upload" for this extension.
disable-model-invocation: true
---

Prepare a new release of the Placetel Click-to-Dial extension.

1. **Sanity-check before touching anything:**
   - `_locales/de/messages.json` and `_locales/en/messages.json` have the
     exact same set of keys (parse both as JSON, diff the key sets). Stop and
     report if they differ — do not release with mismatched locales.
   - `manifest.json` and both locale files are valid JSON.
   - Every `*.js` file passes `node --check`.

2. **Bump the version.** Read the current `version` from `manifest.json`.
   Ask the user (or infer from context: bugfix → patch, new feature →
   minor) which part to bump, unless `$ARGUMENTS` already specifies a
   version (e.g. `/release 1.2.0`). Update `manifest.json` in place.

3. **Build the ZIP.** From inside the extension folder, zip everything
   needed to run the extension — exclude VCS/editor cruft and files the
   stores don't need:

   ```
   zip -r ../placetel-click-to-dial-v<version>.zip . \
     -x ".git/*" -x ".DS_Store" -x "*.DS_Store" -x ".claude/*"
   ```

   Keep `README.md` in the zip; it's harmless. `_locales/`, `icons/`,
   `manifest.json`, and all `*.js`/`*.html`/`*.css` files must be included.

4. **Report** the zip's path and the new version number, and remind the user
   this still needs to be uploaded manually via the Chrome Web Store
   Developer Dashboard and the Microsoft Edge Partner Center — this skill
   only packages the file, it doesn't publish it.
