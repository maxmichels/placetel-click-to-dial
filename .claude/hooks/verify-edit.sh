#!/bin/bash
# Post-edit sanity checks for the Placetel Click-to-Dial extension.
# Invoked by a PostToolUse/Write|Edit hook with the edited file's path as $1.
set -u

f="$1"
[ -z "$f" ] && exit 0
[ -f "$f" ] || exit 0

case "$f" in
  *.js)
    node --check "$f"
    ;;
  *.sh)
    bash -n "$f"
    ;;
  */_locales/*/messages.json|*manifest.json)
    python3 -c "import json,sys; json.load(open(sys.argv[1]))" "$f"
    ;;
esac
status=$?

# DE/EN locale key parity check, triggered whenever either locale file changes.
case "$f" in
  */_locales/de/messages.json|*/_locales/en/messages.json)
    root="$(dirname "$(dirname "$(dirname "$f")")")"
    de="$root/_locales/de/messages.json"
    en="$root/_locales/en/messages.json"
    if [ -f "$de" ] && [ -f "$en" ]; then
      diff_out=$(python3 -c "
import json, sys
de = set(json.load(open(sys.argv[1])).keys())
en = set(json.load(open(sys.argv[2])).keys())
only_de = de - en
only_en = en - de
if only_de or only_en:
    if only_de:
        print('only in de:', sorted(only_de))
    if only_en:
        print('only in en:', sorted(only_en))
    sys.exit(1)
" "$de" "$en" 2>&1)
      if [ $? -ne 0 ]; then
        echo "{\"systemMessage\": \"i18n key mismatch between _locales/de and _locales/en: $diff_out\"}"
        exit 0
      fi
    fi
    ;;
esac

exit $status
