# BLISS Technical Debt Backlog

This is the permanent cross-project backlog for technical debt intentionally deferred during BLISS development. Keep entries here when an audit explicitly postpones work; update status and completion evidence when the work is scheduled or finished. This file covers the BLISS platform, not only the Games app.

## TD-001 — User Identity & Game History

- **Problem:** Game play history is stored in browser storage under a key derived from the current display-name identity (`state.user`). It is not yet backed by a durable account identity or a cross-device data model. Renaming a user can select a different history namespace, while the existing history remains under the prior key.
- **Priority:** P2 (data continuity; no current corruption or migration is being performed).
- **Code references:** `assets/js/modules/02-games-and-ui.js` — `GAMES_PLAY_STATS_KEY`, `getGamesPlayStatsStorageKey()`, `getGamesPlayStats()`, and `recordGameLaunch()`; `assets/js/modules/01-core.js` — current user/login state and storage setup.
- **Future phase:** Phase 11 — User Data & Persistence.
- **Status:** Deferred; no changes in the current consolidation.
- **Completion criteria:** Define a stable user ID independent of display name; migrate existing per-name histories without dropping records; document conflict and sign-out behavior; verify history remains correctly scoped across rename, reload, and account changes; keep game IDs stable and preserve existing launch counts and dates.

## TD-002 — Legacy Code Cleanup

- **Problem:** The application still contains legacy game rendering and initialization paths alongside the centralized registry and window-shell adapters. These fallbacks increase the number of paths future contributors must understand and can retain obsolete assumptions about runtime controls.
- **Priority:** P3 (maintenance cost; current paths remain in use as compatibility fallbacks).
- **Code references:** `assets/js/modules/04-app-content.js` — `CONTENT.games()` and legacy per-game rendering branches; `assets/js/modules/02-games-and-ui.js` — legacy `initGamesWindow()` bindings and shared runtime adapters; `assets/js/modules/08-launchpad-aqua.js` — catalog-backed Launchpad integration and compatibility code.
- **Future phase:** Phase 13 — Architecture Cleanup.
- **Status:** Deferred; preserve current fallback behavior until each consumer is confirmed migrated.
- **Completion criteria:** Inventory each legacy branch and its callers; prove all active game paths use the intended registry and shared shell; remove only unreachable or superseded code; retain supported compatibility entry points; run syntax, registry, and launch regressions for every game and theme; update `docs/ADDING_GAMES.md` and this ledger with the resulting architecture.

## TD-003 — Game Catalog Virtualization

- **Problem:** All Games and search currently render catalog entries together. This is simple and appropriate for the current catalog size, but very large catalogs could increase DOM creation, layout, and filtering cost.
- **Priority:** P3; conditional on evidence of a real performance problem.
- **Code references:** `assets/js/modules/02-games-and-ui.js` — `getRegisteredGames()`, `renderGamesLibraryMarkup()`, catalog filtering, and `renderGamesHomeMarkup()`; the Home decoration deliberately samples a small subset and does not cap the catalog.
- **Future phase:** Unscheduled; implement only when measured catalog size or profiling shows user-visible performance degradation.
- **Status:** Deferred / conditional; no virtualization is warranted by the current catalog.
- **Completion criteria:** Capture a reproducible performance profile showing a user-visible catalog or search bottleneck; choose an approach that preserves keyboard navigation, accessibility, responsive layout, search, current game ordering, and stable tracking; verify catalogs above the measured threshold without limiting entries or changing the six-group Home decoration.

## TD-004 — Dope Skate Sprite Fallback with Query Parameters

- **Problem:** `loadSpriteSheet()` derives its `_00.png` fallback by matching a `.png` suffix, but generated sprite URLs include the cache query `?v=3`. When a base sprite fails, the fallback URL is not rewritten to the `_00.png` variant.
- **Priority:** P3 (the issue is limited to a fallback path; current base sprites exist and the reported migration checks did not establish a functional failure).
- **Code references:** `assets/js/modules/02-games-and-ui.js` — `loadSpriteSheet()`, `getSkaterSpritePath()`, `getBoardSpritePath()`, and `getWheelSpritePath()`.
- **Future phase:** Phase 13 — Architecture Cleanup.
- **Status:** Deferred; not changed in M.3.5.
- **Completion criteria:** Correctly derive the fallback while preserving query parameters and fragments; verify a missing base sprite requests the expected `_00.png` URL, succeeds when that asset exists, and still reports a real failure when both files are unavailable; preserve sprite variants and the current cache-busting behavior.
