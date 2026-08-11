#!/usr/bin/env bash
#
# Build a store-ready ZIP of the Placetel Click-to-Dial extension.
#
# Usage:
#   scripts/build-release.sh <version>
#   scripts/build-release.sh 0.1.0
#
# What it does:
#   1. Validates _locales/de and _locales/en have the exact same message keys
#   2. Validates manifest.json and both locale files are well-formed JSON
#   3. Checks every *.js file for syntax errors (node --check)
#   4. Writes the given version into manifest.json
#   5. Zips the extension into dist/placetel-click-to-dial-v<version>.zip
#
# Requires: python3, node, zip (all standard on macOS/Linux).
# Does NOT upload anywhere — see README.md "Store-Veröffentlichung" for the
# manual upload steps (Chrome Web Store Developer Dashboard / Microsoft Edge
# Partner Center).
set -euo pipefail

cd "$(dirname "$0")/.."

VERSION="${1:-}"
if [ -z "$VERSION" ]; then
  echo "Usage: scripts/build-release.sh <version>   e.g. scripts/build-release.sh 0.1.0" >&2
  exit 1
fi
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Error: version must look like X.Y.Z (got: $VERSION)" >&2
  exit 1
fi

echo "==> Checking DE/EN locale key parity..."
python3 - <<'PY'
import json, sys
de = json.load(open("_locales/de/messages.json"))
en = json.load(open("_locales/en/messages.json"))
only_de = set(de) - set(en)
only_en = set(en) - set(de)
if only_de or only_en:
    if only_de:
        print("Keys only in _locales/de/messages.json:", sorted(only_de))
    if only_en:
        print("Keys only in _locales/en/messages.json:", sorted(only_en))
    sys.exit(1)
print("OK: locale keys match.")
PY

echo "==> Validating JSON files..."
for f in manifest.json _locales/de/messages.json _locales/en/messages.json; do
  python3 -c "import json; json.load(open('$f'))" && echo "OK: $f"
done

echo "==> Checking JavaScript syntax..."
for f in *.js; do
  node --check "$f" && echo "OK: $f"
done

echo "==> Bumping manifest.json version to $VERSION..."
python3 - "$VERSION" <<'PY'
import json, sys
version = sys.argv[1]
path = "manifest.json"
with open(path) as fh:
    data = json.load(fh)
data["version"] = version
with open(path, "w") as fh:
    json.dump(data, fh, indent=2, ensure_ascii=False)
    fh.write("\n")
print(f"OK: manifest.json version set to {version}")
PY

echo "==> Building ZIP..."
mkdir -p dist
ZIP_PATH="dist/placetel-click-to-dial-v${VERSION}.zip"
rm -f "$ZIP_PATH"
zip -rq "$ZIP_PATH" . \
  -x ".git/*" \
  -x ".gitignore" \
  -x ".DS_Store" -x "*.DS_Store" \
  -x ".claude/*" \
  -x "dist/*" \
  -x "scripts/*" \
  -x "CLAUDE.md" \
  -x "*.zip"

echo
echo "Done. Built: $ZIP_PATH (version $VERSION)"
echo
echo "Next steps (manual, see README.md 'Store-Veröffentlichung'):"
echo "  - Chrome Web Store Developer Dashboard: https://chrome.google.com/webstore/devconsole"
echo "  - Microsoft Edge Partner Center:        https://partner.microsoft.com/dashboard/microsoftedge/overview"
