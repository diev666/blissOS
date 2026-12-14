# Adding and removing BLISS games

The global game catalog lives in the existing `APPS` registry at the top of `assets/js/modules/04-app-content.js`. A game is an app entry with `category: 'game'` and a `game` metadata object. Do not add it to a second list, `state.folders.games`, `VIRTUAL_ICONS`, the Aqua Launchpad map, or a Games-specific icon map.

The catalog consumers derive their entries from this registry: Games Home, All Games, search, Top Games, Recently Played, player counts, decorative Home icons, Seeker Applications, and Aqua Launchpad. The Home decoration intentionally uses only the top 12 games in six groups; the full catalog remains available in All Games and search.

## Required metadata

Each game entry needs:

- `id`: unique, stable machine ID. Keep it unchanged when display names change; play history and desktop shortcuts are keyed by it.
- `category: 'game'`: lets the shared app launcher and all catalog views identify the entry as a game.
- `titleKey`: localization key used by the normal BLISS app-name system. Add the key to both language dictionaries in `assets/js/modules/03-i18n-and-theme.js` if it is new.
- `icon: 'game'` and `iconFile: () => getRegisteredGameIconFile('<id>')`: shared game icon resolution uses `game.icons` and the active OS theme.
- `game.icons.default`: fallback asset path. Optional `bliss98`, `blissos`, and `blissaqua` paths override the default for those systems.
- `game.runtime.type`: one of `iframe`, `flash`, `custom`, or `standalone`.
- `showOnDesktop: false`: prevents the normal APPS synchronization from creating a desktop icon for a newly registered game. The user can still add a shortcut through Games.

Games are included in Aqua Launchpad from the catalog independently of the regular-app `launchpad` flag. Existing user Launchpad order and folders are reconciled against the current catalog.

## Assets

Store new HTML game files and supporting images under `assets/games/<game-id>/`. Put a game's default icon under `assets/games/<game-id>/icon.png`; add distinct theme variants under `assets/themes/blissos/icons/` or `assets/themes/aqua/icons/` only when the artwork differs. Use `assets/shared/icons/` for an icon intentionally shared by the standard theme and other consumers. New Flash packages use `assets/games/flashgames/<game-id>/`. Before relocating an existing Flash SWF, check for URL-scoped Ruffle SharedObjects and preserve the old path unless DIEV explicitly accepts the risk of a new save namespace. M.3.5 records that explicit acceptance for Antbuster and Line Rider Beta 2; their old browser storage was left untouched and no aliases or duplicate SWFs were added. Paths in the registry are relative to the site root.

Use explicit theme paths only when that theme has a distinct icon. The shared resolver selects the active OS icon, falls back to `default`, and renders the generic Games icon if an image fails to load.

## Runtime types

### HTML5 or iframe game

For a self-contained HTML5 game page, register it as an iframe. No new Games renderer code is needed.

```js
{
  id: 'test-game',
  titleKey: 'games.testGame',
  icon: 'game',
  iconFile: () => getRegisteredGameIconFile('test-game'),
  category: 'game',
  game: {
    icons: {
      default: './assets/games/test-game/icon.png',
      blissos: './assets/themes/blissos/icons/test-game.png',
    },
    runtime: {
      type: 'iframe',
      url: './assets/games/test-game/index.html',
      title: 'Test Game',
      minWidth: 960,
      minHeight: 680,
      mobileMinWidth: 320,
      mobileMinHeight: 420,
      capabilities: { fullscreen: true },
      allow: 'autoplay; fullscreen; gamepad',
    },
  },
  showOnDesktop: false,
  showInStart: false,
  launchpad: false,
}
```

Optional iframe fields include `shellClass`, `frameClass`, `creditsKey`, `allow`, `communication`, and `aspectRatio`. `aspectRatio` is an optional positive number describing the playable iframe area (width divided by height); it opts a window-shell game into shared proportional resizing. Games without a fixed ratio continue to resize freely. Declare supported controls in `runtime.capabilities`; do not add legacy `audio`, `audioFrame`, `touchControls`, `fullscreen`, or `credits` booleans. The legacy Games view remains a compatibility fallback. The window-shell iframe adapter is opt-in and is described below; an iframe is not moved into that shell merely by setting `type: 'iframe'`.

### Flash game (Ruffle)

Use the shared window-shell Ruffle adapter. Register the stable app ID, existing `.swf` asset, its native movie dimensions, and the exact width/height ratio read from the SWF header. The adapter builds the player stage, audio/fullscreen controls, focus shield, and lifecycle integration from this metadata.

```js
runtime: {
  type: 'flash',
  renderer: 'ruffle',
  windowShell: true,
  renderMarkup: renderRuffleGameMarkup,
  mount: mountRuffleGameRuntime,
  asset: './assets/games/flashgames/test-game/test-game.swf',
  nativeWidth: 550,
  nativeHeight: 400,
  aspectRatio: 1.375,
  minWidth: 640,
  minHeight: 480,
  mobileMinWidth: 320,
  mobileMinHeight: 240,
  readyTimeoutMs: 45000,
  capabilities: { audio: true, fullscreen: true },
  loadOptions: {},
}
```

The dimension values in this example are illustrative only: read the target SWF's actual header and register its real dimensions. All Flash entries use the same `renderRuffleGameMarkup` and `mountRuffleGameRuntime`; do not add a stage attribute, a Games-window renderer, or a per-game player initializer. `loadOptions` is optional and should be added only for a verified game-specific Ruffle setting. Each window creates a separate Ruffle player and starts with the centralized `DEFAULT_GAME_AUDIO_VOLUME`; changing one player's volume does not change another player's volume or the saved legacy preference. The shared Ruffle script is loaded once per page and can be retried after a load failure.

### Custom embedded game

Use `type: 'custom'` for a game with its own DOM or canvas. A legacy custom game can provide `renderMarkup(app)` and `initialize(windowElement)` directly in the registry; its returned markup should include the shared `data-games-action="back"` button if it needs the Games back action. `onClose(windowElement)` is optional cleanup. Games that have not migrated continue to use their existing embedded renderers and initializers.

```js
runtime: {
  type: 'custom',
  renderMarkup: app => `<section class="test-game"><h2>${escapeHTML(t(app.titleKey))}</h2><canvas data-test-game></canvas><button class="btn bevel" data-games-action="back" data-i18n="games.back">Back</button></section>`,
  initialize: windowElement => mountTestGame(windowElement),
  onClose: windowElement => unmountTestGame(windowElement),
  minWidth: 640,
  minHeight: 480,
  mobileMinWidth: 320,
  mobileMinHeight: 360,
}
```

### Standalone window

Use `type: 'standalone'` only for a legacy game window that does not use the shared window-shell adapter. It requires `runtime.windowInit` and a `CONTENT['<id>']` renderer in `assets/js/modules/04-app-content.js`. Dope Skate now uses the custom window-shell contract below. Optional standalone settings include `onClose`, `mobileFullscreen`, `mobileDock`, and minimum window dimensions.

## Adding a game

1. Add the game files and icon assets.
2. Add its display-name key to both locales in `assets/js/modules/03-i18n-and-theme.js`.
3. Add one `APPS` entry near the other games at the top of `assets/js/modules/04-app-content.js`, including its stable ID, icons, and runtime configuration.
4. Run `getGameRegistryDiagnostics()` in the browser console during development. Startup also reports invalid or duplicate registry entries. Run `node scripts/check-game-registry-assets.mjs` to check game translation keys and local asset paths declared in `APPS`; this check makes no network requests and does not prove that a referenced game can run.
5. Rebuild with `node scripts/build-js-bundle.mjs` and change the `v=` query on the bundle script in `index.html` so browsers fetch the rebuilt bundle.

No per-game changes are needed in Games Home, All Games, search, recent/top lists, tracking, Seeker Applications, or Aqua Launchpad for the standard iframe and Flash runtime types. Adding desktop placement is always a separate user action.

## Execution history and removal

Game launches are routed through `openGameFromHub()` and the same `recordGameLaunch()` function for the Games pages, app launch entry points, desktop shortcuts, Aqua Launchpad, Seeker, and supported auto-launch links. A running window that only receives focus is not counted again. Play history is stored per user, keyed by stable game ID.

To temporarily disable a game, set `game.enabled: false` or the app's `enabled: false`; to remove it permanently from the current build, remove its `APPS` entry. The catalog views, Seeker, and Aqua Launchpad then omit it. Home statistics only count currently registered games. The raw history is retained, so restoring the same ID makes its old counts and last-played date visible again.

Desktop shortcuts are personal filesystem entries with IDs such as `game-shortcut-<game-id>`. They are not catalog entries. Removing a game leaves an old shortcut in place, but opening it displays the unavailable-game message instead of launching a generic app. The user can remove that shortcut through the existing Desktop/Trash controls. Removing a shortcut never removes the game from `APPS`.

No migration clears or resets existing localStorage. The former `state.folders.games` list is no longer used as a catalog; saved folders and Desktop positions remain in storage. Legacy virtual game entries remain hidden as before and are not used to populate the new catalog.

## Independent Game Window Shell

The optional `game.runtime.windowShell: true` registry flag routes a game through the existing `openApp()` and `state.windows` window manager. Minesweeper, Snake, DOOM, Vice City, NZ Portable, all six current Flash games, and Dope Skate use this shell. Dope Skate uses the custom adapter contract because its canvas engine and native pause menu remain game-owned.

A window-shell runtime supplies `renderMarkup(app)` and `mount(host, context)`. `mount` must return an instance with a `ready` Promise. The shell records one game session only after that Promise resolves and the same window instance is still open. Optional adapter methods are `focus(context)`, `blur(context)`, `minimize(context)`, `restore(context)`, `fullscreen(context, active)`, `beforeDestroy(context)`, `cancelDestroy(context)`, `reportError(message, context)`, and `destroy(context)`; `beforeDestroy` may return a Promise that resolves only after data needed for safe teardown has been persisted. Add only methods the runtime actually supports. The frozen context provides the stable app/window ID, app definition, window element, runtime host, per-window `audioSettings` when `capabilities.audio` is enabled, `isFocused()`, `focus()`, and `requestFullscreen(target)`. Fullscreen requests return `false` unless the registry declares `runtime.capabilities.fullscreen: true`.

### Capabilities and shared toolbar

`game.runtime.capabilities` is the source of truth for available runtime features. The current standard flags are `pause`, `audio`, `fullscreen`, `touchControls`, `mobileControls`, and `credits`. The shared renderer in `assets/js/modules/02-games-and-ui.js` builds only controls supported by these flags. Flash and iframe adapters use their shared standard action order; a custom runtime may set `toolbarActions` to order standard controls or declare a custom labeled action. Each action callback belongs to the runtime instance returned by `mount`, and the shell delegates clicks to that adapter. In Bliss Aqua, `refreshAquaGameWindowShellPresentation()` relocates the same toolbar nodes into the Gear menu or titlebar Fullscreen slot; it does not duplicate controls, listeners, or audio state. A custom runtime with a real fullscreen capability may receive the shared generic action when its standard renderer supplies a toolbar slot. Do not add a visual control merely because a game category commonly has one: some external sites do not expose a BLISS audio or pause interface.

The shell creates fresh `audioSettings` for every new audio-capable window from `DEFAULT_GAME_AUDIO_VOLUME` (50%, unmuted). The shell binds the shared mute and volume controls once per window and passes the same settings object to the adapter. Volume changes survive minimize/restore and focus changes, but closing and reopening creates a new instance at the default. This does not read or overwrite the separate saved audio preferences used by other BLISS apps. Adapters apply the shared setting to their player or documented iframe bridge; they should not create a second slider binding or persist the per-instance value.

In the Aqua shell, the Volume input is marked `aqua-ui-volume` and placed in the canonical Settings menu while retaining the original shared audio binding. Mute remains instance-local and uses `aria-checked` when presented as a menu checkbox. Fullscreen requests continue through `context.requestFullscreen(target)`; in the Aqua Game Window Shell the shared method targets the whole game window so the shell's titlebar remains available for exit, while Bliss98 and classic BlissOS keep the runtime target.

Minesweeper uses its existing `minesweeper` ID, localized APPS entry, and OS-specific icon resolver. Its adapter pauses the active timer when minimized, resumes it on restore, and aborts the runtime's DOM listeners, keyboard listener, and pending long-press timeout when the window closes. Keyboard input is handled only while its own window is active and focus is within its game content. Test hooks are removed on teardown if they still belong to this runtime. It keeps difficulty and restart controls inside the game; it does not declare fullscreen, navigation, audio, or the shared auto-pause capability. Its board state, records, scoring, and gameplay logic remain in the existing Minesweeper module.

### Shared focus, input, and auto-pause policy

A window-shell game opts into shared auto-pause with `game.runtime.capabilities.pause: true`. Its `mount(host, context)` adapter must return an instance with `ready: Promise` and `autoPause(reason, context)`. The shell calls `autoPause` when the game loses BLISS window focus (including a click on the empty Desktop), is minimized, the browser window blurs, or the document becomes hidden. The shell installs one browser `blur`/`focus` and `visibilitychange` listener set for all pause-capable runtimes; it does not add global listeners per game.

Auto-pause is one-way: returning focus, restoring the window, or returning to the browser tab never calls a resume method. The adapter must stop the game's actual update loop without resetting its state. The game's explicit Resume control calls its normal resume logic. Optional `focus(context)` and `blur(context)` callbacks update the runtime's input authorization; focus must never resume a game. The shell calls those callbacks when present, including for pausable runtimes, and separately invokes one-way auto-pause on blur. `autoPause` should therefore be idempotent.

Window-shell games use the shared transparent input shield while a window is inactive, loading, closing, or consuming the first pointer/touch gesture after focus recovery. That first complete gesture focuses the window and is consumed; the following gesture reaches the game. External runtimes place the shield over the playable stage, leaving their toolbar and titlebar controls available. Native Snake, Minesweeper, and Dope Skate place the shield over their content surface (including in-window mobile controls), while window controls remain outside it. Paused state alone never blocks input; a game's native menu must remain usable. Pointer capture and document-level release handling keep the shield from remaining active if a gesture ends outside its bounds. Iframe adapters blur the frame and release Pointer Lock when the BLISS window loses focus; focus recovery never resumes a game or reacquires Pointer Lock. This works for cross-origin frames because the shield and iframe element belong to the parent document; the parent does not need to inspect the child DOM.

Snake uses its stable `snake` ID, declares `capabilities.pause: true`, and returns `autoPause(reason)` from its window-shell adapter. That callback stops the current loop and marks Resume as required while preserving the board, direction, food, score, length, level, and speed. The localized action label uses the existing `snake.resume` key (“Resume” / “Continuar”). Explicit Resume clears the pause state; focus, restore, and browser visibility recovery do not. Resize, touch, pointer, and key listeners are aborted on close; the `ResizeObserver`, pending animation frame, canvas backing store, and mobile controller are released. Mobile controls remain governed by the shared mobile-controls mode. Snake does not expose navigation or audio controls.

### Shared iframe runtime adapter and proportional sizing

DOOM, Vice City, and NZ Portable opt in with `windowShell: true`, `renderMarkup: renderIframeGameMarkup`, and `mount: mountIframeGameRuntime` in their APPS entries. The shared adapter builds one iframe from `runtime.url`, `title`, `allow`, optional `sandbox`, shell/frame classes, audio/touch/fullscreen/credits flags, and the declared communication protocol. Readiness has two explicit contracts. A runtime with a verified `communication.messageTypes.ready` signal resolves only on that signal and rejects on a confirmed pre-ready error or bounded `readyTimeoutMs`. An external runtime without a documented readiness signal may set `readiness: 'document-load'`; the iframe `load` event then resolves the opening boundary with runtime state `document-loaded`, not `ready`. This records that the external document loaded, not that gameplay is playable: cross-origin error pages may also load, and the parent cannot inspect their contents. In either mode the mount promise is the shell's one-session tracking boundary.

Communication is configured per game through `runtime.communication`. `targetOrigin: 'frame-origin'` limits outgoing messages to the registered iframe URL origin; incoming events must come from that exact iframe window and origin. `directAccess: true` enables same-origin methods only when the URL origin actually matches BLISS and is not an opaque `file:` origin. External iframe entries must not assume those methods or the DOOM protocol; configure direct access or `postMessage` only when the external site documents and implements that contract. `DEFAULT_GAME_AUDIO_VOLUME` in `02-games-and-ui.js` is the single initial value for every new controllable game instance. Existing `bliss98_game_audio_settings` data is preserved but does not seed new instances; each runtime owns its volume and mute state until that instance closes. Audio controls appear only when a compatible runtime API is declared. The shared 0–100 range is normalized to 0–1 before reaching game audio, and mute keeps the instance's last nonzero volume for Unmute. Range pointerdown is stopped at the input in capture phase so window-manager resize handlers cannot consume the gesture; native range behavior is preserved, and all values between 0 and 100 are supported. Touch controls are sent only when declared. Fullscreen uses the shared shell's `requestFullscreen` context method, while window maximize remains a window-manager operation.

### External iframe games

Vice City and NZ Portable use the shared iframe shell with their existing URLs, stable app IDs, credits, minimum dimensions, and iframe permissions. Their current entries declare `readiness: 'document-load'`, because no reliable public parent-message readiness protocol was verified. Opening a successfully loaded iframe document is tracked once; this is not proof that the game engine finished booting. Both have browser-level fullscreen for the BLISS shell and remain freely resizable because no fixed aspect ratio was verified. Neither currently exposes a documented compatible parent-controlled audio or pause API, so BLISS does not render volume controls or declare those capabilities; each site's native controls remain in charge. The shared shell blurs the frame and attempts Pointer Lock release only where the parent browser exposes the iframe element as `document.pointerLockElement`; it cannot inspect or command an inaccessible cross-origin document. Do not put `pointer-lock` in the iframe `allow` Permissions Policy: Pointer Lock is not a recognized feature token there, and the current entries have no sandbox attribute requiring a sandbox token such as `allow-pointer-lock`. Fullscreen is declared through `allow="fullscreen"`; do not add redundant `allowfullscreen`. External sites retain their own storage origin and lifecycle; BLISS does not clear, migrate, or wrap their saved data. Keep `allow` permissions to the existing requirements, and do not add invented `postMessage` types, audio, pause, or aspect-ratio settings.

If a runtime declares `aspectRatio`, the shared window manager measures the actual playable iframe stage separately from the window chrome. Edge and corner resizing use that ratio for the playable area, add the titlebar/toolbar/status chrome back to the outer dimensions, and constrain the result to the configured minimums, optional maximums, and desktop bounds. No aspect ratio means free resizing. Fullscreen/mobile letterboxing remains the iframe's responsibility; preserve the game's own bitmap ratio rather than stretching it.

DOOM declares `aspectRatio: 4/3` and uses the shared input shield and focus lifecycle. It does not declare the shared pause capability and has no external Pause/Resume buttons. The Emscripten build exposes `Module.pauseMainLoop()` and `Module.resumeMainLoop()`, but its Asyncify implementation also calls the same browser-loop pause/resume internals while unwinding and rewinding WebAssembly calls. The BLISS shell must not call these methods: external interruption can conflict with Asyncify's in-flight state and is a high-risk cause of `memory access out of bounds`. The player bridge reports readiness only after the engine initializes and persistent save files have been restored. DOOM's own ESC/menu and Pointer Lock behavior are left to the engine; browsers may consume the first ESC to release Pointer Lock, so a second ESC may be needed to open the menu. BLISS does not synthesize Escape, block keyboard input while unlocked, or try to manipulate the internal menu. When focus is lost, the shell blurs the iframe and releases Pointer Lock without claiming to pause the game. Focus recovery only restores window/input eligibility; the next pointer gesture goes through the game's own capture logic.

The shared iframe shell does not render Pause/Resume controls. Games with a safe native auto-pause integration may opt in with `capabilities.pause: true` and expose an idempotent `autoPause` adapter method; the shell never calls a matching resume method. Iframe adapters may use an explicitly declared `communication.nativeAutoPauseMethod` or `messageTypes.autoPause` to request a game's native pause. A runtime without that interface must not declare pause capability.

Runtime errors are reported to the console and shown in a non-modal, theme-aware system dialog with the game name, a user-facing summary, technical details, and an OK button. The dialog is appended outside the app/window registry, so it does not create taskbar, Dock, or tracking entries. An identical game-and-detail error is de-duplicated only while its dialog is still open; dismissing it releases the key, so a later independent failure can show a new dialog. Dismissing the dialog does not reset or reload a runtime that has entered its error state. Initialization errors before `ready` reject the runtime's readiness promise and therefore do not record a play session.

DOOM writes save slots under `/savefiles` in Emscripten MEMFS. The build includes an IndexedDB-backed Emscripten FS helper, but it was not previously mounted or called, so saves disappeared with the iframe. The player now synchronizes the contents of `/savefiles` into the same `EM_FS_<page pathname>` IndexedDB database and `FILE_DATA` object store used by that build; stored keys retain their original `/savefiles/...` paths and bytes. Existing entries outside that path are preserved, and deleted save files are removed from the saved set. The loader restores those files before reporting runtime-ready. File writes are debounced to IndexedDB, and the adapter awaits a final `flushBlissGameSaves()` before destroying the iframe; if that flush fails, the window stays open and shows an error. IndexedDB is origin-scoped: local development and `dievbliss.com` keep separate save sets. New window-shell runtimes that own persistent data should provide a `beforeDestroy(context)` Promise and settle it only after their required writes are durable.

DOOM keeps its existing desktop/mobile minimums, touch controls, audio controls, credits, and fullscreen permission. It does not declare Back/Forward or Restart. Snake and Minesweeper do not declare a fixed ratio and keep their existing resize behavior. Vice City and NZ Portable use the shared iframe adapter without a fixed ratio or external audio/pause protocol.

### Shared Ruffle runtime adapter

Alien Hominid, Antbuster, Bowman 2, Happy Wheels Demo, Line Rider Beta 2, and Sewer Skater use `renderRuffleGameMarkup` and `mountRuffleGameRuntime` from the APPS registry. The loader shares one copy of the existing local Ruffle library, while each window calls `createPlayer()` and owns an independent player/API, DOM elements, audio settings, focus state, and cleanup. `playerApi.load({url})` resolving is the readiness boundary; the shell records exactly one session after this Promise resolves and ignores completions from closed windows. The adapter enforces a bounded `readyTimeoutMs` and routes initialization/runtime failures to the existing BLISS error dialog.

The adapter uses the shell's existing `data-runtime-playable-area` resizing contract. The registry's `aspectRatio` is taken from exact SWF header dimensions and drives proportional edge/corner resizing; initial placement fits the playable stage to that ratio within the desktop or mobile bounds when the window has not already been user-sized. The Ruffle player fills this stage, so normal windows do not add letterboxing caused only by a mismatched BLISS window shape.

The shared input shield consumes the first complete pointer/touch gesture after focus recovery, then permits later game input. Focus and blur target the Ruffle player element. No Pointer Lock is requested. Ruffle's `pause()`/`play()` suspends its playback loop and does not activate a SWF's native pause menu, so current Flash entries intentionally omit `capabilities.pause` and expose no external Pause/Resume control. Minimize/restore keep the same player instance; no pause is claimed.

The local Ruffle build is retained at its current version. SWF URLs and site origin remain unchanged, so the adapter does not clear or migrate Ruffle SharedObject data; browser storage remains origin-scoped. The adapter does not add the DOOM-specific `/savefiles` persistence path. On close, the adapter unregisters its own listeners, applies zero volume, removes the custom player element (which runs Ruffle's disconnect cleanup), and releases the shared input shield. The shell removes the shared toolbar and audio bindings for that window. Closing one window does not act on another.

In the documented local development environment, a Ruffle/SWF compatibility or loading error such as Sewer Skater's known local-only message is surfaced through the shared runtime error dialog. It is not treated as evidence that catalog centralization failed, and the adapter does not patch Ruffle or modify SWF files to bypass it.

In BlissOS, open window-shell games are projected into the Dock as temporary entries. These entries derive from `state.windows`, are omitted when the game is already pinned, and are never written to persistent `state.dockItems`. Closing the window removes only its temporary item; user-pinned entries stay. Bliss98 uses the existing taskbar, also derived from `state.windows`.

The window-shell contract remains opt-in for runtime types that have not been migrated. Future Flash entries can use the existing Ruffle adapter by adding one APPS entry with correct metadata; no second migrated-game ID list or adapter changes are needed. Custom and standalone games still require their own render/initialize callbacks where their runtime differs.

### Authored canvas runtime (Dope Skate)

Dope Skate keeps its existing canvas engine, game menus, HUD, local data, scores, and leaderboard path, but its APPS entry uses `type: 'custom'`, `windowShell: true`, `renderDopeSkateMarkup`, and `mountDopeSkateRuntime`. The shared shell owns the window, focus, input shield, fullscreen request, instance audio controls, tracking, Dock/taskbar projection, and close lifecycle. The adapter pauses a running game by opening Dope Skate's own Play menu; only the game's existing Resume action restarts it. Focus recovery never resumes a paused game. Key, touch, mobile-control, resize, animation-frame, and Web Audio voice state are cleared on blur or close.

The canvas has a 640×360 logical surface on desktop and a 640×640 logical surface in mobile game mode. `fitSkateCanvas()` preserves the active surface's proportions inside its available canvas wrapper, so the registry intentionally does not set `aspectRatio`; the shared window remains freely resizable and the engine handles containment. Dope Skate's shared audio settings use `createGameAudioInstanceSettings()` and therefore start each new window at `DEFAULT_GAME_AUDIO_VOLUME`, without changing the persisted audio preferences of other applications.

## Current limits and checks

- The registry diagnostics verify IDs, translation keys, runtime capabilities, toolbar contracts, and runtime configuration; they do not fetch remote iframe URLs or prove that every game asset file is playable. `node scripts/check-game-registry-assets.mjs` checks local string asset references in `APPS` only; existence is not proof that an asset is valid or runnable.
- A new HTML5 iframe or Flash game is catalog-driven. A Flash game's native dimensions must be read from its SWF header and validated in its registry metadata. A custom game still needs its own render/initialize callbacks, and a standalone game still needs a window content renderer.
- Keep IDs stable and unique across all `APPS`, not only among games.
- The catalog can grow independently of the 12 decorative Home slots. All Games and search are not capped at 12.

### SkiFree — local review

SkiFree uses the shared iframe window shell and the stable APPS ID `skifree`. It reaches Launchpad, the Start Games submenu and catalog views through the existing registered-game projections. The wrapper adds the upstream native pause/restart and current language while the shared shell owns input shielding, fullscreen, readiness and history. The [integration notes](../assets/games/skifree/BLISS-INTEGRATION.md) record the pinned source, reproducible build, licenses and redistribution hold. Keep this local preview out of deployment until rights are confirmed.
