import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const shellCss = read('assets/themes/aqua/css/aqua-game-window.css');
const kitCss = read('assets/themes/aqua/css/aqua-ui-kit.css');
const gamesModule = read('assets/js/modules/02-games-and-ui.js');
const mediaModule = read('assets/js/modules/05-media-player.js');
const appModule = read('assets/js/modules/04-app-content.js');
const windowModule = read('assets/js/modules/06-shell-and-windowing.js');
const aquaKitModule = read('assets/js/modules/11-aqua-ui-kit.js');
const doomRuntime = read('assets/games/doom/player/index.html');
const index = read('index.html');

function balancedCss(source){
  const stack = [];
  let quote = '';
  let escaped = false;
  let comment = false;
  for(let i = 0; i < source.length; i++){
    const char = source[i];
    const next = source[i + 1];
    if(comment){
      if(char === '*' && next === '/') { comment = false; i++; }
      continue;
    }
    if(quote){
      if(escaped) escaped = false;
      else if(char === '\\') escaped = true;
      else if(char === quote) quote = '';
      continue;
    }
    if(char === '/' && next === '*') { comment = true; i++; continue; }
    if(char === '"' || char === "'") { quote = char; continue; }
    if(char === '{' || char === '(' || char === '[') stack.push(char);
    if(char === '}' || char === ')' || char === ']'){
      const open = stack.pop();
      assert.equal(open, ({ '}':'{', ')':'(', ']':'[' })[char], `Unbalanced CSS delimiter ${char} at ${i}`);
    }
  }
  assert.equal(comment, false, 'CSS comment must close');
  assert.equal(quote, '', 'CSS string must close');
  assert.equal(stack.length, 0, 'CSS block/function delimiters must close');
}

balancedCss(shellCss);
balancedCss(kitCss);

const geometry = {
  '--aqua-game-titlebar-height':'28.5px',
  '--aqua-game-edge-spacing':'9.5px',
  '--aqua-game-traffic-light-size':'14px',
  '--aqua-game-traffic-light-gap':'4px',
  '--aqua-game-navigation-gap':'9px',
  '--aqua-game-navigation-height':'24px',
  '--aqua-game-navigation-segment-width':'31px',
  '--aqua-game-title-size':'15px',
  '--aqua-game-title-weight':'400',
  '--aqua-game-title-icon-size':'20px',
  '--aqua-game-title-icon-gap':'5px',
  '--aqua-game-right-controls-gap':'8.5px',
  '--aqua-game-settings-width':'40.5px',
  '--aqua-game-settings-height':'22px',
  '--aqua-game-settings-icon-size':'17px',
  '--aqua-game-fullscreen-size':'17.5px',
  '--aqua-game-fullscreen-icon-size':'16px',
  '--aqua-game-frame-radius':'7px',
  '--aqua-game-frame-border':'1px',
  '--aqua-game-settings-menu-width':'205px',
  '--aqua-game-settings-menu-gap':'5px',
  '--aqua-game-settings-menu-padding':'5px',
  '--aqua-game-settings-menu-row-height':'23px',
  '--aqua-game-settings-menu-font-size':'12px',
  '--aqua-game-settings-menu-radius':'6px',
  '--aqua-game-volume-width':'105px',
  '--aqua-game-viewport-padding':'0px',
  '--aqua-game-letterbox':'#000000',
};

for(const [token, value] of Object.entries(geometry)){
  const declaration = `${token}: ${value};`;
  assert.equal(shellCss.split(declaration).length - 1, 1, `${token} must have one shared approved value (${value})`);
}

assert.match(shellCss, /body\[data-theme="blissos"\]\[data-blissos-style="aqua"\] \.window\.game-window-independent\.aqua-game-window-v2/);
const shellWindowSelector = 'body[data-theme="blissos"][data-blissos-style="aqua"] .window.game-window-independent.aqua-game-window-v2 {';
const shellWindowStart = shellCss.indexOf(shellWindowSelector);
assert.ok(shellWindowStart >= 0, 'Aqua shell window root rule must exist');
const shellWindowEnd = shellCss.indexOf('\n}', shellWindowStart);
assert.ok(shellWindowEnd > shellWindowStart, 'Aqua shell window root rule must close');
assert.doesNotMatch(shellCss.slice(shellWindowStart, shellWindowEnd), /\bposition\s*:/, 'Aqua shell must not override Window Manager positioning on .window');
assert.match(index, /\.window\{\s*position:absolute;/, 'Shared Window Manager keeps windows absolutely positioned');
assert.match(shellCss, /\.aqua-game-titlebar-right/);
assert.match(shellCss, /\.aqua-game-fullscreen/);
assert.match(shellCss, /border-top-left-radius: calc\(var\(--aqua-game-frame-radius\) - var\(--aqua-game-frame-border\)\)/);
assert.match(shellCss, /\.aqua-game-fullscreen:is\(\[aria-pressed="true"\]/);
assert.match(shellCss, /\.aqua-game-minesweeper-option\[aria-checked="true"\]::before/);
assert.match(shellCss, /\.window\.game-window-independent\.aqua-game-window-v2\[data-active="0"\] > \.frame > \.titlebar/);
assert.match(shellCss, /\.window\.game-window-independent\.aqua-game-window-v2\[data-active="1"\] > \.frame > \.titlebar/);
assert.match(shellCss, /data-aqua-fullscreen-chrome="visible"/);
const fullscreenMotion = {
  '--aqua-game-fullscreen-transition-duration':'500ms',
  '--aqua-game-fullscreen-reveal-duration':'var(--aqua-game-fullscreen-transition-duration)',
  '--aqua-game-fullscreen-hide-duration':'var(--aqua-game-fullscreen-transition-duration)',
  '--aqua-game-fullscreen-auto-hide-delay':'500ms',
  '--aqua-game-fullscreen-reveal-delay':'0ms',
  '--aqua-game-fullscreen-easing':'cubic-bezier(.22,.61,.36,1)',
};
for(const [token, value] of Object.entries(fullscreenMotion)){
  const declaration = `${token}: ${value};`;
  assert.equal(shellCss.split(declaration).length - 1, 1, `${token} must have one approved motion value (${value})`);
}
assert.match(shellCss, /transition: transform var\(--aqua-game-fullscreen-hide-duration\) var\(--aqua-game-fullscreen-easing\)/);
assert.match(shellCss, /transition-duration: var\(--aqua-game-fullscreen-reveal-duration\)/);
assert.match(shellCss, /transition-delay: var\(--aqua-game-fullscreen-reveal-delay\)/);
assert.match(gamesModule, /getPropertyValue\('--aqua-game-fullscreen-auto-hide-delay'\)/);
assert.doesNotMatch(gamesModule, /scheduleHide\(\s*(?:700|1300)\s*\)/);
assert.match(shellCss, /\.aqua-game-volume-row\s*\{[^}]*gap:\s*5px/s);
assert.doesNotMatch(shellCss, /\.aqua-game-volume-row input\.aqua-ui-volume\s*\{[^}]*height:\s*18px/s);
assert.match(shellCss, /\.aqua-game-volume-row \.game-audio-slider-wrap\s*\{[^}]*flex:\s*0 1 var\(--aqua-game-volume-width\)/s);
assert.match(shellCss, /\.aqua-game-volume-row input\.aqua-ui-volume\s*\{[^}]*flex:\s*0 1 var\(--aqua-game-volume-width\)/s);
const lightAquaRangeBlock = index.slice(index.indexOf('/* Aqua sliders: white glass track'), index.indexOf('/* Replace the segmented legacy footer'));
for(const selector of [
  'input[type="range"]:not(.aqua-ui-volume){',
  'input[type="range"]:not(.aqua-ui-volume)::-webkit-slider-runnable-track{',
  'input[type="range"]:not(.aqua-ui-volume)::-moz-range-track,',
  'input[type="range"]:not(.aqua-ui-volume)::-moz-range-progress{',
  'input[type="range"]:not(.aqua-ui-volume)::-webkit-slider-thumb{',
  'input[type="range"]:not(.aqua-ui-volume)::-moz-range-thumb{',
  'input[type="range"]:not(.aqua-ui-volume):hover::-webkit-slider-thumb{',
  'input[type="range"]:not(.aqua-ui-volume):hover::-moz-range-thumb{',
  'input[type="range"]:not(.aqua-ui-volume):active::-webkit-slider-thumb{',
  'input[type="range"]:not(.aqua-ui-volume):active::-moz-range-thumb{',
  'input[type="range"]:not(.aqua-ui-volume):focus-visible{',
]) assert.ok(lightAquaRangeBlock.includes(selector), `generic Light Aqua range styling must leave .aqua-ui-volume to the canonical kit (${selector})`);
assert.match(shellCss, /prefers-reduced-motion: reduce/);
assert.match(shellCss, /\.mine-controls\.aqua-game-controls-empty\s*\{\s*display:\s*none !important/);
assert.match(shellCss, /\.game-runtime-toolbar\s*\{\s*display: none !important/);
assert.match(shellCss, /body:not\(\[data-theme="blissos"\]\[data-blissos-style="aqua"\]\) \.window\.game-window-independent \.game-runtime-toolbar\[data-game-aqua-titlebar-only="true"\]/);
assert.match(shellCss, /background: var\(--aqua-game-letterbox\)/);

const variantStart = kitCss.indexOf('/* Reusable Titlebar Chrome Variant');
assert.ok(variantStart >= 0, 'Canonical Aqua UI Kit must expose Titlebar Chrome Variant');
const variantCss = kitCss.slice(variantStart);
assert.match(variantCss, /\.aqua-ui-titlebar-chrome/);
assert.match(variantCss, /#e4e4e4 0%/);
assert.match(variantCss, /#777d83 0%/);
assert.doesNotMatch(variantCss, /(^|\n)\s*\.aqua-ui-titlebar-chrome\s*\{/m, 'Titlebar Chrome must not leak outside Aqua scope');

assert.match(gamesModule, /function refreshAquaGameWindowShellPresentation\(winEl\)/);
assert.match(gamesModule, /function refreshOpenAquaGameWindowShells\(\)/);
assert.match(gamesModule, /aqua-ui-settings-gear aqua-ui-titlebar-chrome/);
assert.match(gamesModule, /slider\.classList\.add\('aqua-ui-volume'\)/);
assert.match(gamesModule, /label\.dataset\.i18n = 'games\.volume\.short'/);
assert.match(shellCss, /\.aqua-game-volume-row > label:not\(\.game-audio-slider-wrap\)/, 'Only the text label receives the fixed width; the range wrapper remains free to render at 105px');
const darkVolumeStart = kitCss.indexOf('body[data-theme="blissos"][data-blissos-style="aqua"][data-blissos-mode="dark"] .aqua-ui-volume {');
const darkVolumeEnd = kitCss.indexOf('\n}', darkVolumeStart);
assert.ok(darkVolumeStart >= 0 && darkVolumeEnd > darkVolumeStart, 'Dark Aqua volume input rule must exist');
assert.match(kitCss.slice(darkVolumeStart, darkVolumeEnd), /border:\s*0;/);
assert.match(kitCss.slice(darkVolumeStart, darkVolumeEnd), /border-radius:\s*0;/);
assert.match(kitCss.slice(darkVolumeStart, darkVolumeEnd), /box-shadow:\s*none;/);
assert.match(shellCss, /\.aqua-game-touch-controls\s*\{[^}]*position:\s*relative;[^}]*justify-content:\s*flex-start;[^}]*gap:\s*0;[^}]*text-align:\s*left;/s, 'Touch Controls text must align to the standard menu item content edge');
assert.match(shellCss, /\.aqua-game-touch-controls::before\s*\{[^}]*position:\s*absolute;[^}]*left:\s*0;[^}]*width:\s*11px;[^}]*height:\s*100%;[^}]*pointer-events:\s*none;/s, 'The checked marker overlays the reserved left padding without moving the text');
assert.match(gamesModule, /function buildAquaMinesweeperSettingsMenu\(winEl, panel\)/);
assert.match(gamesModule, /button\.setAttribute\('role','menuitemradio'\)/);
assert.match(gamesModule, /select\.dispatchEvent\(new Event\('change'/);
assert.match(gamesModule, /if\(!node \|\| node\.nodeType !== Node\.ELEMENT_NODE\) return false/);
assert.match(gamesModule, /winEl\._aquaGameMinesweeperPresentation = \{/);
assert.match(gamesModule, /const presentation = winEl\?\._aquaGameMinesweeperPresentation/);
assert.match(gamesModule, /controlsContainer\.classList\.add\('aqua-game-controls-empty'\)/);
assert.match(gamesModule, /controlsContainer\.classList\.remove\('aqua-game-controls-empty'\)/);
assert.match(gamesModule, /setAquaGameNodeHidden\(restartButton, true\)/);
assert.match(gamesModule, /restoreAquaMinesweeperSettingsPresentation\(winEl\)/);
assert.match(gamesModule, /function installAquaFullscreenChromeController\(winEl\)/);
assert.match(gamesModule, /document\.pointerLockElement\) return/);
assert.match(gamesModule, /event\.pointerType === 'touch'/);
assert.match(gamesModule, /const onKeyDown = event=>\{[\s\S]*?event\.key !== 'Escape'[\s\S]*?document\.pointerLockElement \|\| hasOpenMenu\(\)/);
assert.match(gamesModule, /document\.addEventListener\('keydown', onKeyDown, true\)/);
assert.match(gamesModule, /document\.removeEventListener\('keydown', onKeyDown, true\)/);
assert.match(gamesModule, /winEl\._aquaFullscreenChromeController\?\.\(\)/);
assert.match(gamesModule, /\(!wstate\?\.fit && !isFullscreen\)/);
assert.match(gamesModule, /win\.contains\(fullscreenElement\) \|\| fullscreenElement\.contains\(win\)/, 'Ruffle containment recognizes fullscreen on either the shell or its Window Manager window');
assert.match(gamesModule, /playerHost\.style\.position = 'absolute'/);
assert.match(gamesModule, /button\.setAttribute\('aria-checked', muted \? 'true' : 'false'\)/);
assert.match(gamesModule, /button\.setAttribute\('role','menuitemcheckbox'\)/, 'DOOM Touch Controls must use the Aqua menu checkbox semantics');
assert.match(gamesModule, /const onTouchClick = \(\)=>\{\s*if\(!touchButton\) return;\s*post\('touchControls', \{ toggle:true \}\);\s*\}/, 'The parent must request a runtime toggle instead of keeping a second optimistic state');
assert.match(gamesModule, /if\(typeof data\.touchControlsEnabled === 'boolean'\)\{\s*touchControlsEnabled = data\.touchControlsEnabled;\s*syncTouchControlsButton\(\);/);
assert.match(aquaKitModule, /if\(menuItem\.hasAttribute\('aria-pressed'\)\)/, 'A menuitemcheckbox without aria-pressed is selected and closed without a second toggle');
assert.match(doomRuntime, /touchControlsEnabled = !touchControlsEnabled;[\s\S]*?pad\.classList\.toggle\('hidden', !touchControlsEnabled \|\| !started\);[\s\S]*?sendRuntimeState\(\);/);
assert.match(gamesModule, /function createGameFloatingDialog\(/);
assert.match(gamesModule, /titlebar\.className = 'bliss-game-runtime-error-titlebar aqua-ui-titlebar-chrome'/);
assert.doesNotMatch(gamesModule, /dialog\.dataset\.(?:theme|blissosStyle)/, 'Floating dialogs must resolve current theme from body selectors rather than a stale creation-time snapshot');
assert.match(gamesModule, /titlebar\.dataset\.drag = '1'/, 'Dialog dragging stays limited to its titlebar');
assert.match(gamesModule, /dialog\.setAttribute\('aria-modal', 'false'\)/);
assert.match(gamesModule, /window\.makeBlissRuntimeErrorDialogDraggable\(dialog\)/);
const creditsStart = gamesModule.indexOf('function openGameCredits(gameId)');
const creditsEnd = gamesModule.indexOf('function getFirstGameId()', creditsStart);
const creditsSource = gamesModule.slice(creditsStart, creditsEnd);
assert.match(creditsSource, /createGameFloatingDialog\(/);
assert.match(creditsSource, /info\.extraLinks/);
assert.match(creditsSource, /anchor\.target = '_blank'/);
assert.match(index, /\.bliss-game-floating-dialog-content, \.bliss-game-floating-dialog-content \*\{ user-select:text; -webkit-user-select:text; \}/);
assert.match(index, /body\.dragging \.bliss-game-floating-dialog-content,[\s\S]*?user-select:text !important;[\s\S]*?-webkit-user-select:text !important;/, 'Dialog text remains selectable even while the global drag class is present');
assert.match(mediaModule, /document\.addEventListener\('selectstart',[\s\S]*?target\.closest\('\.content, \.bliss-game-floating-dialog-content'\)\) return;[\s\S]*?e\.preventDefault\(\);/, 'The global selection guard must exempt shared floating-dialog content without enabling selection on the whole desktop');
assert.match(index, /\.bliss-game-runtime-error-dialog\{[\s\S]*?color:var\(--text\);[\s\S]*?background:var\(--panel-bg\);[\s\S]*?border:1px solid var\(--panel-border\);/);
assert.match(index, /\.bliss-game-runtime-error-titlebar\.aqua-ui-titlebar-chrome\{ color:var\(--aqua-ui-titlebar-chrome-color\); background:var\(--aqua-ui-titlebar-chrome-background\);/);
assert.match(index, /\.bliss-game-runtime-error-details\{[\s\S]*?background:var\(--panel-in\);/);
assert.match(index, /\.bliss-game-credits-links a\{ user-select:text; -webkit-user-select:text; \}/);
assert.match(index, /\.bliss-game-credits-links a:link,[\s\S]*?\.bliss-game-credits-links a:visited\{ color:var\(--link\); text-decoration:underline;/);
assert.match(index, /\.bliss-game-credits-links a:hover\{ color:var\(--link\); text-decoration-thickness:2px; \}/);
assert.match(index, /\.bliss-game-credits-links a:focus-visible\{ outline:2px solid var\(--kbd-border\); outline-offset:2px;/);
assert.match(gamesModule, /if\(runtime\?\.capabilities\?\.fullscreen === true\) return \['fullscreen'\]/);
assert.match(gamesModule, /data-game-aqua-titlebar-only="true"/);
assert.match(gamesModule, /refreshOpenAquaGameWindowShells\(\)/);
assert.match(windowModule, /classList\.contains\('aqua-game-window-v2'\) \? winEl : target/);
assert.match(windowModule, /winEl\.dataset\.active = '1'/);
assert.match(windowModule, /winEl\.querySelector\('\.titlebar'\)\?\.style\.removeProperty\('filter'\)/);
assert.match(windowModule, /prevWin\.dataset\.active = '0'/);
assert.match(windowModule, /function notifyGameRuntimeWindowFocusChange\(\)[\s\S]*?bliss:game-window-focus-change/);
assert.match(gamesModule, /document\.addEventListener\('bliss:game-window-focus-change', onWindowFocusChange\)/);
assert.match(gamesModule, /document\.removeEventListener\('bliss:game-window-focus-change', onWindowFocusChange\)/);
assert.match(windowModule, /winEl\.addEventListener\('click', onToolbarAction\)/);
assert.match(appModule, /function renderSnakeMarkup\(app\)[\s\S]*?\$\{GAME_RUNTIME_TOOLBAR_SLOT\}/);
const iframeAllowPolicies = Array.from(appModule.matchAll(/\ballow:'([^']+)'/g), match => match[1]);
assert.ok(iframeAllowPolicies.length > 0, 'Registered iframe games must retain explicit allow policies');
assert.ok(iframeAllowPolicies.every(policy => !policy.split(';').some(token => token.trim().toLowerCase() === 'pointer-lock')), 'Pointer Lock must not be declared as a Permissions Policy allow token');
assert.doesNotMatch(gamesModule + '\n' + appModule, /allowfullscreen/, 'Fullscreen is declared once through the allow attribute');
assert.match(index, /aqua-ui-kit\.css\?v=20261210-b5-6-shared-refinements-r1/);
assert.match(index, /aqua-game-window\.css\?v=20261211-b5-7-alignment-link-contrast-r1/);
assert.match(index, /bliss98\.bundle\.js\?v=20261211-b5-7-alignment-link-contrast-r2/);

console.log(`Aqua Game Window Shell source checks passed (${Object.keys(geometry).length} single-source geometry tokens, theme-scoped CSS, kit variant, capability flow, shared fullscreen/audio bindings, live theme refresh and cache references).`);
