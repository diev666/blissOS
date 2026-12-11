# M.1 — Complete File & Asset Audit

Snapshot: 2026-12-09. Scope: repository worktree root. Mode: read-only.
The report and JSON inventory were generated after the baseline scan and are excluded from its file and byte totals.

## Executive summary

The current worktree contains **442 physical files** totaling **304,184,653 bytes (290.09 MiB)**. Hidden, tracked, untracked, and ignored physical files were included; .git internals were excluded. No pre-existing source, asset, generated bundle, or cache value was changed.

| Classification | Files | Bytes |
|---|---|---|
| ACTIVE | 118 | 110,174,464 bytes (105.07 MiB) |
| INDIRECT_DEPENDENCY | 151 | 180,029,060 bytes (171.69 MiB) |
| DEVELOPMENT_ONLY | 128 | 5,970,870 bytes (5.69 MiB) |
| LEGACY | 0 | 0 bytes (0.00 MiB) |
| UNUSED_CANDIDATE | 17 | 319,833 bytes (0.31 MiB) |
| UNKNOWN | 28 | 7,690,426 bytes (7.33 MiB) |

The catalog source of truth is assets/js/modules/04-app-content.js (APPS, category game), with 12 current game records. assets/js/modules/order.json defines module compilation order. assets/js/bliss98.bundle.js is the page-loaded runtime output generated from source; edit modules, not the bundle.

## Scope and inventory method

- Walked all physical files recursively with hidden items included; excluded .git/**.
- For each file, recorded relative path, bytes, SHA-256, classification, confidence, evidence, source path matches, dynamic-dependency note, Git presence, and symlink flag in ASSET_INVENTORY.json.
- Did not copy file contents or secrets into the report. Sensitive-looking paths, if found, are represented only by a redacted placeholder and have no hash.
- Exact duplicates mean equal SHA-256 only. Equality does not prove that either path can be removed.
- Source-reference scan covered index.html, ordered JS modules, scripts, music manifests, and the DOOM player entry page. Binary internals were not inspected.
- Inventory reflects this synced checkout at scan time.

## Architecture and file ownership

### Central game registry

APPS in assets/js/modules/04-app-content.js is the registry. Current games are selected by category and enabled state in getRegisteredGames() in assets/js/modules/02-games-and-ui.js. Each game entry uses a stable id, category, titleKey, icon/theme mapping, and game.runtime configuration (runtime kind, entry URL or asset, renderer/mount contract, sizing, capabilities, optional communication and credits). Home, library, search and launch tracking consume the registry. The Home has six decorative icon slots/groups; those do not cap All Games or search.

getGameRegistryDiagnostics() in 02-games-and-ui.js checks duplicate/missing IDs, title/credits/touch translations, allowed runtime kinds, capabilities, iframe contracts/permissions and toolbar metadata. It was inspected statically, not invoked because there was no isolated browser session.

scripts/check-game-registry-assets.mjs parses APPS, verifies game translation keys in both locale dictionaries and literal local ./assets paths. It passed for 12 games, 36 local asset references, and both dictionaries. The check is file-based and does not verify that a remote or binary game can run.

### Runtime-loaded and indirect files

- DOOM: APPS points to assets/games/doom/player/index.html. Its adjacent JS/WASM/WAD/config/support files load through relative paths and should remain a package.
- Flash/Ruffle: APPS supplies game thumbnails and current SWF paths. The shared Ruffle JS/WASM vendor package is under assets/js/ruffle/. Nested SWF content was not decoded; unselected/alternate files remain uncertain.
- Dope Skate: 02-games-and-ui.js defines sprite metadata and path helpers; runtime assets live in assets/games/dope-skate/ and assets/skate/.
- Games Home: renderGamesHomeRibbon() computes games-ornament-*.svg filenames; renderGamesHomeBanner() selects the stat/button SVG and felt asset. Theme textures, frames and icon groups are purpose-linked.
- Theme icons: AQUA_ICON_MAP, getIconFor(), and getAquaIconPath() live in 01-core.js. getBlissOSAssetPath() and fallback handling live in 03-i18n-and-theme.js. Some valid theme assets therefore lack literal full-path references.
- Music: 05-media-player.js tries assets/music/manifest.json and then assets/audio/tracks.json; track names are manifest-driven. Identical files at separate manifest URLs can still be functional fallbacks.
- External games: Vice City and NZ Portable use remote URLs; the local registry check cannot validate those services or their browser policy.

### Build/deployment paths

index.html loads assets/js/bliss98.bundle.js and carries the cache query identifier. scripts/build-js-bundle.mjs concatenates the ordered source modules and writes the bundle. Script contents were inspected; the build was not run and cache was not changed. CNAME is hosting configuration. AGENTS.md, docs/, progress.md, scripts/, mobile-preview.html, the iPhone preview command file, and .playwright-cli/ are development/support material.

## Classification detail

Counts are per physical file; all rows are present in the JSON inventory.

| Classification | Files | Bytes |
|---|---|---|
| ACTIVE | 118 | 110,174,464 bytes (105.07 MiB) |
| INDIRECT_DEPENDENCY | 151 | 180,029,060 bytes (171.69 MiB) |
| DEVELOPMENT_ONLY | 128 | 5,970,870 bytes (5.69 MiB) |
| LEGACY | 0 | 0 bytes (0.00 MiB) |
| UNUSED_CANDIDATE | 17 | 319,833 bytes (0.31 MiB) |
| UNKNOWN | 28 | 7,690,426 bytes (7.33 MiB) |

ACTIVE means a direct runtime/deployment path was found. INDIRECT_DEPENDENCY means a current loader, manifest, map, template or relative package path selects the file. DEVELOPMENT_ONLY means authoring/check/preview/test support. LEGACY is reserved for evidence-backed superseded files; no file was confirmed as legacy. UNUSED_CANDIDATE and UNKNOWN are conservative review queues, not deletion instructions.

### Largest files

| Path | Bytes | Class |
|---|---|---|
| assets/games/doom/player/freedoom1.wad | 28,795,076 bytes (27.46 MiB) | INDIRECT_DEPENDENCY |
| assets/videos/FEB.22.mp4 | 24,307,746 bytes (23.18 MiB) | ACTIVE |
| assets/music/Hard Enough.flac | 22,780,720 bytes (21.73 MiB) | INDIRECT_DEPENDENCY |
| assets/music/Talking About.flac | 20,327,630 bytes (19.39 MiB) | INDIRECT_DEPENDENCY |
| assets/music/6 Years.flac | 18,453,054 bytes (17.60 MiB) | INDIRECT_DEPENDENCY |
| assets/music/WOW.flac | 17,743,763 bytes (16.92 MiB) | INDIRECT_DEPENDENCY |
| assets/music/Sorry For My Rage.flac | 17,354,513 bytes (16.55 MiB) | INDIRECT_DEPENDENCY |
| assets/js/ruffle/72a20ef1c0b8ceb37720.wasm | 14,310,623 bytes (13.65 MiB) | INDIRECT_DEPENDENCY |
| assets/js/ruffle/826bb0938097485a2c9d.wasm | 14,244,515 bytes (13.58 MiB) | INDIRECT_DEPENDENCY |
| assets/wallpapers/clouds.png | 11,711,730 bytes (11.17 MiB) | ACTIVE |
| assets/wallpapers/galaxy.png | 9,380,038 bytes (8.95 MiB) | ACTIVE |
| assets/games/doom/player/websockets-doom.wasm | 7,318,145 bytes (6.98 MiB) | INDIRECT_DEPENDENCY |
| assets/flashgames/Happy Wheels Demo/content/uploads.ungrounded.net/547000/547504_hw_demo.swf | 4,404,697 bytes (4.20 MiB) | ACTIVE |
| assets/wallpapers/Aqua.png | 4,257,888 bytes (4.06 MiB) | ACTIVE |
| assets/al images/iCal.png | 3,833,467 bytes (3.66 MiB) | ACTIVE |
| assets/videos/bliss4life.mp4 | 3,541,885 bytes (3.38 MiB) | ACTIVE |
| assets/wallpapers/BlissOS.png | 2,880,553 bytes (2.75 MiB) | ACTIVE |
| assets/al images/games-felt-burgundy.png | 2,731,188 bytes (2.60 MiB) | ACTIVE |
| assets/al images/games-felt-gold.png | 2,702,630 bytes (2.58 MiB) | ACTIVE |
| assets/wallpapers/BlissXP.png | 2,648,951 bytes (2.53 MiB) | ACTIVE |

### Top-level folders

File count and recursive bytes; files in repository root are grouped as ".".

| Top-level path | Files | Bytes |
|---|---|---|
| assets | 311 | 297,510,621 bytes (283.73 MiB) |
| .playwright-cli | 112 | 5,800,535 bytes (5.53 MiB) |
| index.html | 1 | 692,901 bytes (0.66 MiB) |
| docs | 8 | 81,855 bytes (0.08 MiB) |
| progress.md | 1 | 61,340 bytes (0.06 MiB) |
| mobile-preview.html | 1 | 12,237 bytes (0.01 MiB) |
| .DS_Store | 1 | 10,244 bytes (0.01 MiB) |
| scripts | 4 | 9,336 bytes (0.01 MiB) |
| AGENTS.md | 1 | 5,027 bytes (0.00 MiB) |
| Abrir previa iPhone 17.cmd | 1 | 540 bytes (0.00 MiB) |
| CNAME | 1 | 17 bytes (0.00 MiB) |

Empty directories: assets/apps, assets/branding, assets/js/game-modules, assets/media, assets/shared, assets/themes

## Exact duplicate content

Found **23 hash groups** containing **90 file entries**. Removing all-but-one member in every group would theoretically reclaim **10,472,383 bytes (9.99 MiB)**. **Safe cleanup confirmed: 0 bytes.** Theme/icon copies, fallback manifests, game packages, and test artifacts may have separate path roles.

| Paths with identical SHA-256 | Files | Theoretical reclaim | Review note |
|---|---|---|---|
| assets/BlissOS/amazonmusic.png, assets/icons/amazonmusic.png | 2 | 1,523,534 bytes (1.45 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/applemusic.png, assets/icons/applemusic.png | 2 | 1,472,339 bytes (1.40 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/spotify.png, assets/icons/spotify.png | 2 | 1,444,014 bytes (1.38 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/deezer.png, assets/icons/deezer.png | 2 | 1,442,940 bytes (1.38 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/youtubemusic.png, assets/icons/youtubemusic.png | 2 | 1,434,764 bytes (1.37 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/soundcloud.png, assets/icons/soundcloud.png | 2 | 1,396,977 bytes (1.33 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/snake.png, assets/icons/snake.png | 2 | 1,182,031 bytes (1.13 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/computer.png, assets/BlissOS/settings.png | 2 | 251,306 bytes (0.24 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/flashgames/sewer-skater/content/cdn.digitalcity.com/_media/kol/sewerskater.swf, assets/flashgames/sewer-skater/sewer-skater.swf | 2 | 197,286 bytes (0.19 MiB) | Possible duplicate game payload; package relationships need review. |
| assets/BlissOS/poetry2.png, assets/BlissOS/txt.png | 2 | 51,664 bytes (0.05 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| .playwright-cli/page-2026-02-13T02-38-48-022Z(1).yml, .playwright-cli/page-2026-02-14T20-02-56-778Z.yml, .playwright-cli/page-2026-02-14T20-02-57-930Z.yml, .playwright-cli/page-2026-02-14T20-15-05-522Z.yml, .playwright-cli/page-2026-02-14T20-15-09-208Z.yml, .playwright-cli/page-2026-02-14T20-16-26-596Z.yml, .playwright-cli/page-2026-02-14T20-29-05-289Z.yml, .playwright-cli/page-2026-02-14T20-49-22-959Z.yml, .playwright-cli/page-2026-02-14T20-49-24-446Z.yml, .playwright-cli/page-2026-02-14T21-17-34-023Z.yml, .playwright-cli/page-2026-02-14T21-17-35-567Z.yml, .playwright-cli/page-2026-02-17T15-09-00-234Z.yml, .playwright-cli/page-2026-02-17T15-09-03-489Z.yml, .playwright-cli/page-2026-02-17T15-09-55-394Z.yml, .playwright-cli/page-2026-02-17T15-09-58-165Z.yml, .playwright-cli/page-2026-02-17T15-10-50-032Z.yml, .playwright-cli/page-2026-02-17T15-10-52-197Z.yml, .playwright-cli/page-2026-02-17T15-16-29-620Z.yml, .playwright-cli/page-2026-02-17T15-16-32-198Z.yml, .playwright-cli/page-2026-02-17T15-19-36-318Z.yml, .playwright-cli/page-2026-02-17T15-19-38-352Z.yml, .playwright-cli/page-2026-02-17T15-30-01-558Z.yml, .playwright-cli/page-2026-02-17T15-30-04-235Z.yml, .playwright-cli/page-2026-02-17T15-30-49-201Z.yml, .playwright-cli/page-2026-02-17T15-30-51-773Z.yml, .playwright-cli/page-2026-02-17T15-44-27-865Z.yml, .playwright-cli/page-2026-02-17T15-44-30-563Z.yml, .playwright-cli/page-2026-02-17T15-48-23-696Z.yml, .playwright-cli/page-2026-02-17T15-48-26-385Z.yml, .playwright-cli/page-2026-02-17T15-51-54-557Z.yml, .playwright-cli/page-2026-02-17T15-51-57-028Z.yml, .playwright-cli/page-2026-02-17T15-53-23-201Z.yml, .playwright-cli/page-2026-02-17T15-53-24-996Z.yml, .playwright-cli/page-2026-02-17T16-02-13-926Z.yml, .playwright-cli/page-2026-02-17T16-02-16-412Z.yml, .playwright-cli/page-2026-02-17T16-58-01-039Z.yml, .playwright-cli/page-2026-02-17T16-58-13-309Z.yml, .playwright-cli/page-2026-02-17T17-01-58-988Z.yml | 38 | 26,085 bytes (0.02 MiB) | Automation artifact duplicate. |
| assets/BlissOS/dope-skate.png, assets/icons/dope-skate.png | 2 | 18,303 bytes (0.02 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| .playwright-cli/page-2026-02-17T15-30-09-604Z.yml, .playwright-cli/page-2026-02-17T15-30-56-788Z.yml | 2 | 10,212 bytes (0.01 MiB) | Automation artifact duplicate. |
| .playwright-cli/page-2026-02-14T20-30-12-135Z.yml, .playwright-cli/page-2026-02-14T20-30-14-166Z.yml | 2 | 9,970 bytes (0.01 MiB) | Automation artifact duplicate. |
| .playwright-cli/page-2026-02-17T15-10-03-705Z.yml, .playwright-cli/page-2026-02-17T15-10-57-132Z.yml | 2 | 6,655 bytes (0.01 MiB) | Automation artifact duplicate. |
| assets/icons/Settings.png, assets/icons/computer.png, assets/icons/system.png | 3 | 1,084 bytes (0.00 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/bliss.png, assets/icons/bliss.png | 2 | 842 bytes (0.00 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/Games.png, assets/icons/Games.png | 2 | 661 bytes (0.00 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/Music.png, assets/icons/Music.png | 2 | 641 bytes (0.00 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| assets/BlissOS/performance.png, assets/icons/performance.png | 2 | 614 bytes (0.00 MiB) | Theme/common icon copies may be intentional for fallback resolution. |
| .playwright-cli/console-2026-02-17T15-10-10-713Z.log, .playwright-cli/console-2026-02-17T15-11-12-592Z.log, .playwright-cli/console-2026-02-17T15-19-49-726Z.log, .playwright-cli/console-2026-02-17T15-30-15-978Z.log, .playwright-cli/console-2026-02-17T16-02-31-450Z.log, .playwright-cli/console-2026-02-17T16-59-45-969Z.log, .playwright-cli/console-2026-02-17T17-03-57-389Z.log, .playwright-cli/console-2026-02-17T17-07-22-320Z.log, .playwright-cli/console-2026-02-17T17-07-22-368Z.log | 9 | 352 bytes (0.00 MiB) | Automation artifact duplicate. |
| assets/audio/tracks.json, assets/music/manifest.json | 2 | 109 bytes (0.00 MiB) | Distinct fallback URLs may be needed although contents match. |
| .playwright-cli/page-2026-02-14T20-28-02-384Z.yml, .playwright-cli/page-2026-02-14T20-28-04-160Z.yml | 2 | 0 bytes (0.00 MiB) | Automation artifact duplicate. |

## Review candidates

There are **17 UNUSED_CANDIDATE files** totaling **319,833 bytes (0.31 MiB)**. These are review flags only; none is confirmed safe to delete.

| Path | Bytes | Confidence | Why only a candidate |
|---|---|---|---|
| .DS_Store | 10,244 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/.DS_Store | 18,436 bytes (0.02 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/al images/dock-bg-9slice.svg | 4,010 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/al images/dock-bg-left.png | 568 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/al images/dock-bg-right.png | 567 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/al images/dock-bg.png | 209 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/al images/loadinfologin.gif | 4,777 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/al images/submit.png | 456 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/al images/wireless-icon-login.png | 416 bytes (0.00 MiB) | MEDIUM | No direct source reference; legacy/login/dock naming merits review only. |
| assets/audio/boot.mp3 | 235,066 bytes (0.22 MiB) | MEDIUM | No source reference; startup appears to use boot-quieter.mp3. |
| assets/games/.DS_Store | 6,148 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/gifs/.DS_Store | 6,148 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/icons/.DS_Store | 8,196 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/js/.DS_Store | 6,148 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/siteicon/.DS_Store | 6,148 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/videos/.DS_Store | 6,148 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |
| assets/wallpapers/.DS_Store | 6,148 bytes (0.01 MiB) | HIGH | Finder directory metadata, not a web-app runtime asset. |

Files with no literal match that may be resolved dynamically or form part of a binary package are classified INDIRECT_DEPENDENCY or UNKNOWN. No match in text is not proof of non-use.

## Special folders and migration risks

- assets/al images has a space; runtime URLs encode it as %20. A move must update CSS, HTML and JS references and preserve URL encoding.
- assets/flashgames and assets/games/doom/player contain nested, relative packages. Moving only the entry or payload can break launches.
- assets/js/ruffle contains a vendored runtime and large hashed WASM; preserve loader/core/license relationships.
- assets/music and assets/audio are distinct manifest fallback roots. Equal contents do not make their URLs interchangeable.
- assets/BlissOS, assets/aqua and assets/icons hold theme-specific/common icon inputs; same-name or byte-identical copies may support fallback.
- .playwright-cli: 112 files / 5,800,535 bytes (5.53 MiB). These are local automation artifacts, not website runtime assets. They consume space and should be considered separately from shipped assets.
- .DS_Store: 12 files / 92,208 bytes (0.09 MiB). Finder metadata is not required by the application; Git presence is recorded per file.
- Empty folders in this snapshot: assets/apps, assets/branding, assets/js/game-modules, assets/media, assets/shared, assets/themes. They may be placeholders; do not remove as part of this audit.
- Path case matters on static hosting even if local Windows lookup is case-insensitive. Preserve exact case and spaces, then check case-sensitive references before publishing.
- Game saves/history/preferences reside in browser-origin storage, outside this filesystem inventory; changing site origin can affect access to them.

### Proposed folder sketch for discussion in M.2 (not applied)

This is a conceptual input only, not an approved migration plan:

    assets/
      apps/                  app-specific resources grouped by stable ID
      games/<game-id>/       game payloads and thumbnails, with relative packages
      themes/aqua/
      themes/bliss98/
      themes/blissos/
      ui/textures/
      ui/frames/
      ui/ornaments/
      media/audio/
      media/music/
      media/video/
      media/wallpapers/
      vendor/ruffle/

Before adopting this sketch, M.2 should reconcile registry paths, page URLs, manifests, theme resolvers, filename case, and binary package relative paths. Current paths remain untouched.

## Risks, verification and limitations

1. This audit authorizes no cleanup or migration. Candidate sizes and duplicate totals are not safe savings.
2. SWF internals and embedded file loads were not decoded; Flash package relationships can remain unknown.
3. Remote URL availability and runtime behavior were not tested.
4. No browser was launched and no physical desktop was used. This is a static inventory/source audit.
5. getGameRegistryDiagnostics() was reviewed but not executed without the running app/browser.
6. The cloud-synced worktree can change during a scan; rerun inventory before any later migration.
7. Git had pre-existing user changes before M.1. Those changes were preserved. Tracked file absent from the working tree at scan time: assets/ical-dynamic-icon-preview-v2.html.

## Checks performed

- node scripts/check-game-registry-assets.mjs — passed: 12 game entries, 36 local asset references, both translation dictionaries; no network.
- node --check scripts/check-game-registry-assets.mjs — passed.
- node --check scripts/build-js-bundle.mjs — passed; syntax check only.
- ASSET_INVENTORY.json — parsed successfully after writing.
- Build, bundle, cache update, browser, visual and runtime checks — not performed.
- Compared Git status before and after; pre-existing worktree state was unchanged apart from the two requested new reports.

## Result

M.1 audit reports are ready for review. No existing project file was moved, renamed or deleted; no source, asset, bundle or cache ID was edited. Continue to M.2 only when requested.
