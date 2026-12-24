# BLISS Technical Debt Backlog

This is the permanent cross-project backlog for technical debt intentionally deferred during BLISS development. Keep entries here when an audit explicitly postpones work; update status and completion evidence when the work is scheduled or finished. This file covers the BLISS platform, not only the Games app.

## TD-001 — User Identity & Game History

- **Problem:** Game history now has a stable local profile namespace, but there is no account or cross-device data model. Other user data may still use global or legacy identity contracts; cross-profile conflict and sign-out semantics are not defined.
- **Priority:** P2 (remaining data continuity and future multi-device behavior).
- **Code references:** `assets/js/modules/15-user-profile.js` — local identity; `assets/js/modules/02-games-and-ui.js` — `GAMES_PLAY_STATS_KEY`, legacy/current `getGamesPlayStatsStorageKey()`, `getGamesPlayStats()`, and `recordGameLaunch()`; `assets/js/modules/01-core.js` — runtime user projection and storage setup.
- **Future phase:** Phase 11 — User Data & Persistence.
- **Status:** Partially implemented in U.5.1: local stable ID and copy-forward of the current legacy name history are in scope; cross-device identity, conflict/sign-out behavior, and other data namespaces remain deferred to Phase 11.
- **U.5.1-E.2 audit:** no new persistence defect was confirmed. Focused checks covered profile identity, name/photo persistence, per-system preferences, game-history migration, reload and system switching. The distinct local namespaces and preserved legacy history remain the current contract; cross-device behavior and the remaining global data namespaces are still deferred to Phase 11.
- **Completion criteria:** Define account/cross-device identity only if authorized; document conflict and sign-out behavior; audit remaining identity-derived/global data namespaces; verify scoping across profile changes without merging unrelated users; keep game IDs stable and preserve existing launch counts and dates. The local profile/history rename, legacy copy-forward and reload contract passed the U.5.1 focused browser validation 3/3; this does not cover other data namespaces or cross-device behavior.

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

## TD-005 — Seeker Multiple Window Instances

- **Problem:** The Window Manager indexes open windows by application ID (`state.windows`), so each system can have only one File Seeker window. The Bliss98 File menu marks New Window unavailable; opening a folder or location reuses the existing Seeker window.
- **Priority:** P3; a future product decision is required before implementation.
- **Code references:** `assets/js/modules/06-shell-and-windowing.js` — `state.windows` app-ID lookup and `openApp()` restore/focus route; `assets/js/modules/02-games-and-ui.js` — `openSeekerSection()` and `openFolderWindow()`.
- **Future phase:** Unscheduled; consider in Window Manager planning after DIEV defines whether independent locations, history, and window restoration are needed per instance.
- **Status:** Deferred. No second Seeker window is simulated or implemented in U.4-B98-I1-R4.
- **Completion criteria:** Define stable per-instance window IDs and route/history ownership, duplicate-launch behavior, focus/taskbar representation, and restore/reload semantics; implement behind an authorized task; test independent routes and histories, direct folder/Places launches, minimize/restore, close/reopen, and theme behavior without changing VFS object IDs.

## U.5.1-E.3-R1 — Findings pending triage (18/12/2026; no debt IDs assigned)

These are unresolved review items from the E.3-R1 quality-gate reconciliation, not approved new backlog entries. Do not treat them as additional TD numbers until Jony/DIEV decides their scope.

- **Installer logo balance:** Chromium measurements confirm the Bliss98 logo exceeds the approved 55–57 px visible-size assertion in Welcome and is about 42.5 px larger than Platinum in System selection. The two comparison captures and alpha-bound measurements are in `/private/tmp/bliss-u51-e3-r1-installer-captures/`. The Visual Lab v0.7 source was unavailable for direct comparison. No visual/runtime change was made; creative review is required before implementation.
- **iCal validation-dialog lifecycle:** the current non-modal error dialog remains visible when Settings receives focus; the test expects it to close. DEVELOPMENT_STANDARDS.md defines non-modal behavior but not dismissal on app switching. Product must choose whether it remains visible, closes while preserving form input, or is hidden and restored with iCal. No behavior was changed.
- **Compact Control Strip drag:** the test mixed zoomed pointer coordinates with layout CSS width. The fixture was corrected to convert coordinates and use subpixel tolerance, but the last available retest still failed without preserving the assertion that failed. Keep the scenario open as inconclusive; do not classify this as a product defect until a diagnostic retest identifies the failing step.

### U.5.1-E.3-R2 — dispositions

The Installer logo balance, iCal dialog lifecycle, and compact Control Strip drag were resolved or classified within the R2 scope; they do not require new debt IDs. The Installer's excess came from two Bliss98-only scales; removing them measured 87.267 × 87.225 visible CSS px in System, within 1 px of the explicit ~88 px R2 target. iCal's hardcoded `z-index:100000` was corrected to follow owner-window stacking, and the non-modal interaction passed 1/1. The compact drag itself passed after test preparation waited for boot to finish and its assertions distinguished the saved CSS width from zoomed visual bounds. Capture/test counts and remaining unrelated E.3-R1 uncertainties are recorded in `ROADMAP.md`; no global gate was run.

### U.5.1-E.3-R3 — inconsistências automatizadas mantidas após fechamento excepcional

DIEV encerrou U.5.1 por exceção após aceite manual final 4/4. O gate permanece registrado como 152/156, 4 falhas, 0 ignorados; não há regressão funcional confirmada nas quatro falhas. Os quatro testes passaram em reteste serial posterior, mas isso não esclarece por si só a execução reprovada do gate. Manter estas evidências para diagnóstico futuro, sem tratar a suíte como globalmente aprovada:

- **Aqua Desktop, TXT sob janela (#1):** o cenário agora posiciona/redimensiona Seeker por gestos reais do Window Manager. No gate, a janela mudou de x=180, y=24, 1090×694 para x=158, y=56, 1090×630 após criar o TXT; o teste dirigido serial passou. Causa da mudança de geometria inconclusiva; sem regressão funcional reproduzida.
- **Logout sequencial Light (#16):** `blissaqua → bliss98 → blissaqua` permaneceu em `boot-running` além da espera de 5 s no gate e passou serialmente em 27,6 s. A sequência histórica original não foi identificada; carga/concorrência do runner é hipótese, não causa confirmada.
- **Abertura de Games após troca entre sistemas:** timeout de 30 s aguardando Desktop após ativação do Login no gate; reteste serial passou em 10,3 s. Preparação/runner ou transição sob carga são hipóteses, sem causa confirmada.
- **User Settings Bliss98 Light:** timeout de 30 s em avaliação do painel, embora o locator estivesse visível; reteste serial passou em 4,9 s. Causa inconclusiva.

Os casos #2/#3 e #17–#19 também passaram nos cenários dirigidos atuais, mas seus timeouts históricos não têm causa confirmada. Os cinco verificadores estáticos passaram separadamente porque o gate saiu na etapa funcional antes de executá-los; integridade do bundle foi confirmada. O encerramento excepcional por DIEV não remove estes registros nem autoriza tratar os quatro casos como defeitos do produto ou como falhas resolvidas definitivamente.
