#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")/.."

PLAYWRIGHT_BROWSERS_PATH=0 npm --prefix tests test

for script in scripts/check-game-registry-assets.mjs \
  scripts/check-application-registry.mjs \
  scripts/check-profile-picture-registry.mjs \
  scripts/check-aqua-game-window-shell.mjs scripts/check-aqua-ui-kit-refinements.mjs; do
  node "$script"
done

for source in tests/home.spec.mjs tests/playwright.config.mjs assets/js/bliss98.bundle.js; do
  node --check "$source"
done

# Check the proposed checkpoint scope, including files Git has not tracked yet.
git diff --check HEAD -- docs/ROADMAP.md tests/
git ls-files --others --exclude-standard -- tests/ | while IFS= read -r path; do
  status=0
  git diff --no-index --check -- /dev/null "$path" || status=$?
  # With --no-index, a clean addition still sets the bit for a nonempty diff.
  if [[ "$status" -gt 1 ]]; then
    exit "$status"
  fi
done
