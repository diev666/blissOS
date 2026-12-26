let sharedRuffleLibraryPromise = null;
const INITIAL_DESKTOP_ARRANGE_KEY = 'bliss98_initial_desktop_arrange_pending';
const GAME_FAVORITES_KEY = 'bliss98_games_favorites';
function loadGameFavorites(){
  try{
    const raw = JSON.parse(safeStorage.getItem(GAME_FAVORITES_KEY) || '[]');
    return Array.isArray(raw) ? Array.from(new Set(raw.filter(id => typeof id === 'string'))) : [];
  } catch { return []; }
}
let gameFavorites = loadGameFavorites();

function saveGameFavorites(){
  try{ safeStorage.setItem(GAME_FAVORITES_KEY, JSON.stringify(gameFavorites)); } catch {}
}

function isGameFavorite(id){ return gameFavorites.includes(id); }

function toggleGameFavorite(id){
  if(!id) return;
  gameFavorites = isGameFavorite(id) ? gameFavorites.filter(item => item !== id) : [...gameFavorites, id];
  saveGameFavorites();
}

const GAME_AUDIO_KEY = 'bliss98_game_audio_settings';
const DEFAULT_GAME_AUDIO_VOLUME = 0.5;
const GAME_FLOATING_DIALOGS = new Map();
let gameFloatingDialogSequence = 0;

function createGameFloatingDialog({ key, type, title, role = 'dialog', showCloseButton = false, buildContent, actions = [] }){
  const activeDialog = GAME_FLOATING_DIALOGS.get(key);
  if(activeDialog?.isConnected){
    activeDialog.querySelector('[data-game-dialog-primary]')?.focus({ preventScroll:true });
    return activeDialog;
  }
  if(activeDialog) GAME_FLOATING_DIALOGS.delete(key);

  const sequence = ++gameFloatingDialogSequence;
  const titleId = 'bliss-game-dialog-title-' + sequence;
  const descriptionId = 'bliss-game-dialog-description-' + sequence;
  const dialog = document.createElement('section');
  dialog.className = 'bliss-game-runtime-error-dialog bliss-game-floating-dialog bliss-game-floating-dialog--' + type;
  dialog.dataset.dialogType = type;
  dialog.setAttribute('role', role);
  dialog.setAttribute('aria-modal', 'false');
  dialog.setAttribute('aria-labelledby', titleId);
  dialog.setAttribute('aria-describedby', descriptionId);

  const titlebar = document.createElement('div');
  titlebar.className = 'bliss-game-runtime-error-titlebar aqua-ui-titlebar-chrome';
  titlebar.dataset.drag = '1';
  const titleNode = document.createElement('strong');
  titleNode.id = titleId;
  titleNode.textContent = String(title || '');
  titlebar.append(titleNode);
  if(showCloseButton){
    const close = document.createElement('button');
    close.className = 'btn bevel bliss-game-floating-close';
    close.type = 'button';
    close.dataset.windowNoDrag = 'true';
    close.setAttribute('aria-label', t('aria.close'));
    close.title = t('aria.close');
    close.textContent = '×';
    titlebar.append(close);
  }

  const content = document.createElement('div');
  content.className = 'bliss-game-runtime-error-content bliss-game-floating-dialog-content bliss-game-floating-dialog-content--' + type;
  if(typeof buildContent === 'function') buildContent(content, descriptionId);

  const actionsNode = document.createElement('div');
  actionsNode.className = 'bliss-game-runtime-error-actions bliss-game-floating-dialog-actions';
  let stopDialogDragging = ()=>{};
  const onDialogKeyDown = event=>{
    if(event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    closeDialog();
  };
  const closeDialog = ()=>{
    stopDialogDragging();
    stopDialogDragging = ()=>{};
    dialog.removeEventListener('keydown', onDialogKeyDown);
    if(GAME_FLOATING_DIALOGS.get(key) === dialog) GAME_FLOATING_DIALOGS.delete(key);
    dialog.remove();
  };
  dialog.addEventListener('keydown', onDialogKeyDown);
  titlebar.querySelector('.bliss-game-floating-close')?.addEventListener('click', closeDialog);
  actions.forEach(action=>{
    const button = document.createElement('button');
    button.className = 'btn bevel';
    button.type = 'button';
    button.textContent = action.label;
    if(action.primary){
      button.dataset.gameDialogPrimary = 'true';
      button.style.fontWeight = '700';
    }
    button.addEventListener('click', ()=>{
      if(typeof action.onClick === 'function') action.onClick();
      if(action.closeOnClick !== false) closeDialog();
    });
    actionsNode.append(button);
  });

  dialog.append(titlebar, content, actionsNode);
  dialog.tabIndex = -1;
  GAME_FLOATING_DIALOGS.set(key, dialog);
  document.body.append(dialog);
  if(typeof window.makeBlissRuntimeErrorDialogDraggable === 'function'){
    stopDialogDragging = window.makeBlissRuntimeErrorDialogDraggable(dialog) || stopDialogDragging;
  }
  dialog.querySelector('[data-game-dialog-primary]')?.focus({ preventScroll:true });
  return dialog;
}

function showGameRuntimeErrorDialog(appId, titleKey, message){
  const detail = String(message || t('games.runtime.failed')).trim().slice(0, 4000);
  const key = 'error\u0000' + (appId || 'game') + '\u0000' + detail;
  const appName = t(titleKey || APPS.find(app=>app.id === appId)?.titleKey || 'app.games');
  return createGameFloatingDialog({
    key,
    type:'error',
    title:t('games.runtime.errorTitle'),
    role:'alertdialog',
    buildContent(content, descriptionId){
      const heading = document.createElement('div');
      heading.className = 'bliss-game-runtime-error-heading';
      const alertIcon = document.createElement('img');
      alertIcon.className = 'bliss-game-runtime-error-icon';
      alertIcon.src = './assets/shared/ui/alert.png';
      alertIcon.alt = '';
      alertIcon.setAttribute('aria-hidden', 'true');
      const headingText = document.createElement('div');
      const appLabel = document.createElement('strong');
      appLabel.textContent = appName;
      const summary = document.createElement('p');
      summary.id = descriptionId;
      summary.textContent = t('games.runtime.errorSummary').replace('{app}', appName);
      headingText.append(appLabel, summary);
      heading.append(alertIcon, headingText);

      const detailLabel = document.createElement('div');
      detailLabel.className = 'bliss-game-runtime-error-detail-label';
      detailLabel.textContent = t('games.runtime.errorDetails');
      const details = document.createElement('pre');
      details.className = 'bliss-game-runtime-error-details';
      details.textContent = detail;
      content.append(heading, detailLabel, details);
    },
    actions:[{ label:t('common.ok'), primary:true }],
  });
}
function showGameRuntimeErrorDialogForDebug(){
  const app = getGameById(state.activeWindowId) || getRegisteredGames()[0] || null;
  return showGameRuntimeErrorDialog(
    app?.id || 'games',
    app?.titleKey || 'app.games',
    t('games.runtime.debugTestDetail')
  );
}

// Shift+G opens the shared runtime error dialog without changing game state.
document.addEventListener('keydown', event=>{
  if(!event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.repeat || String(event.key || '').toLowerCase() !== 'g') return;
  if(event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  showGameRuntimeErrorDialogForDebug();
}, true);

function loadGameAudioSettings(){
  try{
    const raw = safeStorage.getItem(GAME_AUDIO_KEY);
    if(!raw) return { volume:DEFAULT_GAME_AUDIO_VOLUME, lastNonZeroVolume:DEFAULT_GAME_AUDIO_VOLUME, muted:false };
    const parsed = JSON.parse(raw);
    const volume = Number.isFinite(parsed.volume) ? clamp(parsed.volume, 0, 1) : DEFAULT_GAME_AUDIO_VOLUME;
    return {
      volume,
      lastNonZeroVolume:Number.isFinite(parsed.lastNonZeroVolume) && parsed.lastNonZeroVolume > 0
        ? clamp(parsed.lastNonZeroVolume, 0, 1)
        : (volume > 0 ? volume : DEFAULT_GAME_AUDIO_VOLUME),
      muted: !!parsed.muted,
    };
  } catch {
    return { volume:DEFAULT_GAME_AUDIO_VOLUME, lastNonZeroVolume:DEFAULT_GAME_AUDIO_VOLUME, muted:false };
  }
}
let gameAudioSettings = loadGameAudioSettings();

function createGameAudioInstanceSettings(){
  return {
    volume:DEFAULT_GAME_AUDIO_VOLUME,
    lastNonZeroVolume:DEFAULT_GAME_AUDIO_VOLUME,
    muted:false,
  };
}

function getEffectiveGameVolume(){
  return gameAudioSettings.muted ? 0 : gameAudioSettings.volume;
}

function saveGameAudioSettings(){
  try{ safeStorage.setItem(GAME_AUDIO_KEY, JSON.stringify(gameAudioSettings)); } catch {}
}

function gameAudioControlsHtml(settings=createGameAudioInstanceSettings()){
  const initialVolume = Math.round(clamp(Number(settings?.volume) || 0, 0, 1) * 100);
  const initiallyMuted = !!settings?.muted || initialVolume === 0;
  return `
    <div class="game-audio-controls" role="group" aria-label="${t('games.audio')}" data-game-audio-controls>
      <button class="btn bevel flash-audio-button" type="button" data-game-audio-mute aria-pressed="${initiallyMuted}">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M15 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/></svg>
      </button>
      <label class="game-audio-slider-wrap">
        <input type="range" min="0" max="100" step="1" value="${initialVolume}" data-game-audio-slider aria-valuetext="${initialVolume}%" aria-label="${t('games.volume')}" title="${t('games.volume')}" />
      </label>
      <span class="tiny game-audio-value" data-game-audio-value>${initialVolume}%</span>
    </div>
  `;
}

const GAME_RUNTIME_TOOLBAR_SLOT = '<!--BLISS_GAME_RUNTIME_TOOLBAR_SLOT-->';
const GAME_FULLSCREEN_ICON_HTML = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2h6v6l-2-2-4 4-2-2 4-4zM8 18H2v-6l2 2 4-4 2 2-4 4z"/></svg>';

function setGameFullscreenButtonState(button, active){
  if(!button) return;
  const key = active ? 'games.fullscreen.exit' : 'games.fullscreen';
  button.setAttribute('data-i18n-aria', key);
  const label = button.querySelector('[data-game-fullscreen-label]');
  if(label){
    label.dataset.i18n = key;
    label.textContent = t(key);
  } else {
    button.textContent = t(key);
  }
  button.setAttribute('aria-label', t(key));
  button.setAttribute('aria-pressed', String(!!active));
}

function getGameRuntimeToolbarActions(runtime){
  if(Array.isArray(runtime?.toolbarActions)) return runtime.toolbarActions;
  if(runtime?.type === 'flash') return ['fullscreen','credits','audio'];
  if(runtime?.type === 'iframe') return ['touchControls','audio','fullscreen','credits'];
  if(runtime?.capabilities?.fullscreen === true) return ['fullscreen'];
  return [];
}

function renderGameRuntimeToolbar(app){
  const runtime = app?.game?.runtime || {};
  const capabilities = runtime.capabilities || {};
  const actions = getGameRuntimeToolbarActions(runtime);
  let audio = '';
  let touchControls = '';
  const actionButtons = [];

  actions.forEach(action=>{
    if(action === 'audio'){
      if(capabilities.audio === true) audio = gameAudioControlsHtml();
      return;
    }
    if(action === 'touchControls'){
      if(capabilities.touchControls !== true) return;
      const key = runtime.touchControlsKey || 'games.touchControls';
      touchControls = `<button class="btn bevel game-touch-controls doom-touch-controls" type="button" data-game-runtime-action="touchControls" aria-pressed="false" data-i18n="${escapeHTML(key)}">${escapeHTML(t(key))}</button>`;
      return;
    }
    if(action === 'fullscreen'){
      if(capabilities.fullscreen !== true) return;
      const aquaOnlyAction = runtime.type === 'custom' && !Array.isArray(runtime.toolbarActions);
      actionButtons.push(`<button class="btn bevel game-fullscreen-toggle" type="button" data-game-runtime-action="fullscreen" aria-label="${escapeHTML(t('games.fullscreen'))}" data-i18n-aria="games.fullscreen" aria-pressed="false"${aquaOnlyAction ? ' data-game-aqua-titlebar-action="fullscreen"' : ''}>${GAME_FULLSCREEN_ICON_HTML}<span data-game-fullscreen-label data-i18n="games.fullscreen">${escapeHTML(t('games.fullscreen'))}</span></button>`);
      return;
    }
    if(action === 'credits'){
      if(capabilities.credits !== true || !app?.game?.credits) return;
      const key = runtime.creditsKey || 'games.credits.title';
      actionButtons.push(`<button class="btn bevel game-credits-button doom-open-link" type="button" data-game-runtime-action="credits" data-i18n="${escapeHTML(key)}">${escapeHTML(t(key))}</button>`);
      return;
    }
    if(action && typeof action === 'object' && action.id && action.labelKey){
      const id = String(action.id);
      const key = String(action.labelKey);
      actionButtons.push(`<button class="btn bevel" type="button" data-game-runtime-action="${escapeHTML(id)}" data-i18n="${escapeHTML(key)}">${escapeHTML(t(key))}</button>`);
    }
  });

  const actionsMarkup = actionButtons.length ? `<div class="game-player-actions">${actionButtons.join('')}</div>` : '';
  if(!audio && !touchControls && !actionsMarkup) return '';
  const toolbarClass = runtime.type === 'flash' ? 'ruffle-game-toolbar' : 'sewer-skater-toolbar';
  const aquaOnlyToolbar = runtime.type === 'custom' && !Array.isArray(runtime.toolbarActions) && actions.includes('fullscreen');
  const contents = runtime.type === 'flash'
    ? `${actionsMarkup}${audio}`
    : runtime.type === 'iframe'
      ? `${touchControls}${audio}${actionsMarkup}`
      : `${audio}${touchControls}${actionsMarkup}`;
  return `<div class="${toolbarClass} game-runtime-toolbar" data-game-runtime-toolbar${aquaOnlyToolbar ? ' data-game-aqua-titlebar-only="true"' : ''}>${contents}</div>`;
}

function composeGameRuntimeMarkup(app, markup){
  if(typeof markup !== 'string' || !markup.includes(GAME_RUNTIME_TOOLBAR_SLOT)) return markup;
  return markup.replace(GAME_RUNTIME_TOOLBAR_SLOT, renderGameRuntimeToolbar(app));
}

function rememberAquaToolbarPosition(node){
  if(!node || node._aquaGameToolbarAnchor || !node.parentNode) return;
  const anchor = document.createComment('BLISS_AQUA_GAME_TOOLBAR_POSITION');
  node.parentNode.insertBefore(anchor, node);
  node._aquaGameToolbarAnchor = anchor;
}

function moveAquaToolbarNode(node, destination){
  if(!node || !destination) return;
  rememberAquaToolbarPosition(node);
  destination.appendChild(node);
}

function restoreAquaToolbarNode(node){
  if(!node || node.nodeType !== Node.ELEMENT_NODE) return false;
  const anchor = node._aquaGameToolbarAnchor;
  if(anchor?.parentNode){
    anchor.parentNode.insertBefore(node, anchor.nextSibling);
    anchor.remove();
    delete node._aquaGameToolbarAnchor;
  }
  if(node.dataset?.aquaOriginalClass !== undefined){
    node.className = node.dataset.aquaOriginalClass;
    delete node.dataset.aquaOriginalClass;
  }
  if(node.dataset?.aquaOriginalInputClass !== undefined){
    const input = node.matches?.('[data-game-audio-slider]') ? node : node.querySelector?.('[data-game-audio-slider]');
    if(input) input.className = node.dataset.aquaOriginalInputClass;
    delete node.dataset.aquaOriginalInputClass;
  }
  if(node.dataset?.gameRuntimeAction === 'touchControls' && node.hasAttribute('aria-checked')){
    node.setAttribute('aria-pressed', node.getAttribute('aria-checked'));
    node.removeAttribute('aria-checked');
  }
  if(node.dataset?.aquaOriginalRole !== undefined){
    if(node.dataset.aquaOriginalRole) node.setAttribute('role', node.dataset.aquaOriginalRole);
    else node.removeAttribute('role');
    delete node.dataset.aquaOriginalRole;
  }
  return true;
}

function createAquaGameSettingsControl(winEl, titlebar){
  let controls = titlebar.querySelector(':scope > .aqua-game-titlebar-right');
  if(controls) return controls;
  controls = document.createElement('div');
  controls.className = 'aqua-game-titlebar-right';
  controls.dataset.windowNoDrag = 'true';
  controls.innerHTML = `
    <div class="aqua-ui-settings-gear aqua-ui-titlebar-chrome" data-aqua-game-settings hidden>
      <button class="aqua-game-settings-trigger" type="button" aria-label="${escapeHTML(t('games.settings'))}" data-i18n-aria="games.settings" aria-haspopup="menu" aria-expanded="false" aria-controls="${escapeHTML(winEl.id)}-game-settings-menu">
        <span aria-hidden="true">⚙</span><svg viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="m2 3.5 3 3 3-3"/></svg>
      </button>
      <div class="menu-panel" id="${escapeHTML(winEl.id)}-game-settings-menu" role="menu" hidden></div>
    </div>
  `;
  titlebar.appendChild(controls);
  return controls;
}

function appendAquaGameMenuAction(panel, button){
  if(!button) return;
  if(button.dataset.aquaOriginalClass === undefined) button.dataset.aquaOriginalClass = button.className;
  if(button.dataset.aquaOriginalRole === undefined) button.dataset.aquaOriginalRole = button.getAttribute('role') || '';
  button.classList.remove('btn','bevel');
  button.classList.add('menu-item');
  if(button.dataset.gameRuntimeAction === 'touchControls'){
    const checked = button.getAttribute('aria-checked') === 'true' || button.getAttribute('aria-pressed') === 'true';
    button.classList.add('aqua-game-touch-controls');
    button.removeAttribute('aria-pressed');
    button.setAttribute('aria-checked', String(checked));
    button.setAttribute('role','menuitemcheckbox');
  } else {
    button.setAttribute('role','menuitem');
  }
  moveAquaToolbarNode(button, panel);
}

function setAquaGameNodeHidden(node, hidden){
  if(!node) return;
  if(node.dataset.aquaOriginalHidden === undefined) node.dataset.aquaOriginalHidden = String(node.hidden);
  node.hidden = hidden;
}

function restoreAquaGameNodeHidden(node){
  if(!node || node.dataset.aquaOriginalHidden === undefined) return;
  node.hidden = node.dataset.aquaOriginalHidden === 'true';
  delete node.dataset.aquaOriginalHidden;
}

function buildAquaMinesweeperSettingsMenu(winEl, panel){
  if(winEl.id !== 'win_minesweeper') return false;
  const select = winEl.querySelector('[data-mine-setting="difficulty"]');
  const difficultyControl = select?.closest('.mine-control');
  const restartButton = winEl.querySelector('[data-mine-action="restart"]');
  const newBoardButton = winEl.querySelector('[data-mine-action="new"]');
  const controlsContainer = newBoardButton?.closest('.mine-controls');
  if(!select || !difficultyControl || !restartButton || !newBoardButton || !controlsContainer) return false;

  const group = document.createElement('div');
  group.className = 'aqua-game-minesweeper-difficulty';
  group.setAttribute('role','group');
  const heading = document.createElement('div');
  heading.className = 'aqua-game-menu-heading';
  heading.id = winEl.id + '-game-difficulty-label';
  heading.dataset.i18n = 'minesweeper.difficulty';
  heading.textContent = t('minesweeper.difficulty');
  group.setAttribute('aria-labelledby', heading.id);
  group.append(heading);

  winEl._aquaGameMinesweeperSettingsController?.abort();
  const controller = new AbortController();
  winEl._aquaGameMinesweeperSettingsController = controller;
  const syncSelection = ()=>{
    group.querySelectorAll('[data-aqua-mine-difficulty]').forEach(button=>{
      button.setAttribute('aria-checked', String(button.dataset.aquaMineDifficulty === select.value));
    });
  };
  Array.from(select.options).forEach(option=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'menu-item aqua-game-minesweeper-option';
    button.setAttribute('role','menuitemradio');
    button.dataset.aquaMineDifficulty = option.value;
    if(option.dataset.i18n){
      button.dataset.i18n = option.dataset.i18n;
      button.textContent = t(option.dataset.i18n);
    } else {
      button.textContent = option.textContent;
    }
    button.addEventListener('click', event=>{
      event.preventDefault();
      if(select.value !== option.value){
        select.value = option.value;
        select.dispatchEvent(new Event('change',{ bubbles:true }));
      }
      syncSelection();
    }, { signal:controller.signal });
    group.append(button);
  });
  select.addEventListener('change', syncSelection, { signal:controller.signal });
  syncSelection();
  panel.append(group);

  const separator = document.createElement('hr');
  separator.setAttribute('aria-hidden','true');
  panel.append(separator);
  appendAquaGameMenuAction(panel, newBoardButton);
  setAquaGameNodeHidden(difficultyControl, true);
  setAquaGameNodeHidden(restartButton, true);
  controlsContainer.classList.add('aqua-game-controls-empty');
  winEl._aquaGameMinesweeperPresentation = {
    select,
    difficultyControl,
    restartButton,
    newBoardButton,
    controlsContainer,
  };
  return true;
}

function restoreAquaMinesweeperSettingsPresentation(winEl){
  const presentation = winEl?._aquaGameMinesweeperPresentation;
  if(!presentation) return false;
  winEl._aquaGameMinesweeperSettingsController?.abort();
  delete winEl._aquaGameMinesweeperSettingsController;
  restoreAquaToolbarNode(presentation.newBoardButton);
  restoreAquaGameNodeHidden(presentation.difficultyControl);
  restoreAquaGameNodeHidden(presentation.restartButton);
  presentation.controlsContainer.classList.remove('aqua-game-controls-empty');
  delete winEl._aquaGameMinesweeperPresentation;
  return true;
}

function buildAquaGameSettingsMenu(winEl, toolbar, panel, muteButton){
  panel.replaceChildren();
  const audioGroup = toolbar?.querySelector('[data-game-audio-controls]');
  const sliderWrap = audioGroup?.querySelector('.game-audio-slider-wrap');
  const slider = sliderWrap?.querySelector('[data-game-audio-slider]');
  const value = audioGroup?.querySelector('[data-game-audio-value]');
  if(audioGroup && sliderWrap && slider && value && muteButton){
    const volumeRow = document.createElement('div');
    volumeRow.className = 'lab-menu-volume aqua-game-volume-row';
    const label = document.createElement('label');
    const sliderId = `${winEl.id}-game-volume`;
    if(slider.dataset.aquaOriginalId === undefined) slider.dataset.aquaOriginalId = slider.id || '';
    slider.id = sliderId;
    if(slider.dataset.aquaOriginalClass === undefined) slider.dataset.aquaOriginalClass = slider.className;
    slider.classList.add('aqua-ui-volume');
    label.htmlFor = sliderId;
    label.dataset.i18n = 'games.volume.short';
    label.textContent = t('games.volume.short');
    value.setAttribute('aria-hidden','true');
    if(value.dataset.aquaOriginalClass === undefined) value.dataset.aquaOriginalClass = value.className;
    value.classList.add('aqua-game-volume-value');
    volumeRow.append(label);
    moveAquaToolbarNode(sliderWrap, volumeRow);
    moveAquaToolbarNode(value, volumeRow);
    panel.append(volumeRow);

    if(muteButton.dataset.aquaOriginalClass === undefined) muteButton.dataset.aquaOriginalClass = muteButton.className;
    muteButton.classList.remove('btn','bevel','flash-audio-button');
    muteButton.classList.add('menu-item','aqua-game-audio-mute');
    muteButton.dataset.gameAquaMenuMute = 'true';
    muteButton.setAttribute('role','menuitemcheckbox');
    moveAquaToolbarNode(muteButton, panel);
    setFlashAudioButtonState(muteButton, muteButton.getAttribute('aria-pressed') === 'true');
  }

  buildAquaMinesweeperSettingsMenu(winEl, panel);
  const gameActions = [];
  const creditActions = [];
  for(const button of toolbar?.querySelectorAll('[data-game-runtime-action]') || []){
    const action = button.dataset.gameRuntimeAction;
    if(action === 'fullscreen') continue;
    (action === 'credits' ? creditActions : gameActions).push(button);
  }
  for(const group of [gameActions, creditActions]){
    if(!group.length) continue;
    if(panel.childElementCount){
      const separator = document.createElement('hr');
      separator.setAttribute('aria-hidden','true');
      panel.append(separator);
    }
    group.forEach(button=>appendAquaGameMenuAction(panel, button));
  }
  return panel.childElementCount > 0;
}

function installAquaFullscreenChromeController(winEl){
  if(winEl?._aquaFullscreenChromeController) return;
  const titlebar = winEl?.querySelector(':scope > .frame > .titlebar');
  if(!titlebar) return;
  let hideTimer = 0;
  let revealFrame = 0;
  let lastPointerY = null;
  const isFullscreen = ()=>document.fullscreenElement === winEl;
  const hasOpenMenu = ()=>Array.from(titlebar.querySelectorAll('.menu-panel')).some(panel=>!panel.hidden);
  const hasKeyboardFocus = ()=>{
    const active = document.activeElement;
    return document.body.dataset.aquaInputModality === 'keyboard'
      && !!active && titlebar.contains(active);
  };
  const keepVisible = ()=>hasOpenMenu() || hasKeyboardFocus() || titlebar.matches(':hover');
  const setVisible = visible=>{
    if(!isFullscreen()) return;
    winEl.dataset.aquaFullscreenChrome = visible ? 'visible' : 'hidden';
  };
  const clearRevealFrame = ()=>{
    if(!revealFrame) return;
    window.cancelAnimationFrame(revealFrame);
    revealFrame = 0;
  };
  const getAutoHideDelay = ()=>{
    const value = window.getComputedStyle(winEl).getPropertyValue('--aqua-game-fullscreen-auto-hide-delay').trim();
    const match = value.match(/^(-?(?:\d+\.?\d*|\.\d+))(ms|s)$/i);
    if(!match) return 0;
    const delay = Number(match[1]);
    return Math.max(0, delay * (match[2].toLowerCase() === 's' ? 1000 : 1));
  };
  const hide = ()=>{
    window.clearTimeout(hideTimer);
    clearRevealFrame();
    if(isFullscreen() && !keepVisible()) setVisible(false);
  };
  const scheduleHide = ()=>{
    window.clearTimeout(hideTimer);
    if(!isFullscreen() || keepVisible()) return;
    hideTimer = window.setTimeout(hide, getAutoHideDelay());
  };
  const reveal = ()=>{
    clearRevealFrame();
    if(!isFullscreen()) return;
    setVisible(true);
    scheduleHide();
  };
  const onPointerMove = event=>{
    if(document.pointerLockElement) return;
    lastPointerY = Number.isFinite(event.clientY) ? event.clientY : lastPointerY;
    if(!isFullscreen()) return;
    if(lastPointerY <= 36 || titlebar.matches(':hover')) reveal();
    else scheduleHide();
  };
  const onPointerDown = event=>{
    if(!isFullscreen()) return;
    if(event.pointerType === 'touch' && event.clientY <= 48 && winEl.dataset.aquaFullscreenChrome !== 'visible'){
      event.preventDefault();
      event.stopImmediatePropagation();
      reveal();
    }
  };
  const onKeyDown = event=>{
    if(event.key !== 'Escape' || !isFullscreen() || document.pointerLockElement || hasOpenMenu()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    document.exitFullscreen().catch(()=>{});
  };
  const onPointerEnter = ()=>reveal();
  const onPointerLeave = ()=>scheduleHide();
  const onFocusIn = ()=>{
    window.requestAnimationFrame(()=>{
      if(titlebar.querySelector(':focus-visible') || hasKeyboardFocus()) reveal();
    });
  };
  const onFocusOut = ()=>window.setTimeout(()=>scheduleHide(), 0);
  const onFullscreenChange = ()=>{
    window.clearTimeout(hideTimer);
    clearRevealFrame();
    if(!isFullscreen()){
      delete winEl.dataset.aquaFullscreenChrome;
      return;
    }
    setVisible(false);
    if((lastPointerY !== null && lastPointerY <= 36) || hasKeyboardFocus()){
      // Commit the hidden transform before revealing so the first fullscreen
      // frame can transition instead of collapsing both states into one paint.
      titlebar.getBoundingClientRect();
      window.getComputedStyle(titlebar).transform;
      revealFrame = window.requestAnimationFrame(()=>{
        revealFrame = 0;
        reveal();
      });
    }
  };
  document.addEventListener('pointermove', onPointerMove, { passive:true });
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('fullscreenchange', onFullscreenChange);
  titlebar.addEventListener('pointerenter', onPointerEnter);
  titlebar.addEventListener('pointerleave', onPointerLeave);
  titlebar.addEventListener('focusin', onFocusIn);
  titlebar.addEventListener('focusout', onFocusOut);
  winEl._aquaFullscreenChromeController = ()=>{
    window.clearTimeout(hideTimer);
    clearRevealFrame();
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('fullscreenchange', onFullscreenChange);
    titlebar.removeEventListener('pointerenter', onPointerEnter);
    titlebar.removeEventListener('pointerleave', onPointerLeave);
    titlebar.removeEventListener('focusin', onFocusIn);
    titlebar.removeEventListener('focusout', onFocusOut);
    delete winEl.dataset.aquaFullscreenChrome;
    delete winEl._aquaFullscreenChromeController;
  };
  onFullscreenChange();
}

function refreshAquaGameWindowShellPresentation(winEl){
  if(!winEl?.classList?.contains('game-window-independent')) return false;
  const titlebar = winEl.querySelector(':scope > .frame > .titlebar');
  if(!titlebar) return false;
  const isAqua = document.body.dataset.theme === 'blissos' && document.body.dataset.blissosStyle === 'aqua';
  const isApplied = winEl.classList.contains('aqua-game-window-v2');
  if(isAqua === isApplied) return false;

  const toolbar = winEl.querySelector('[data-game-runtime-toolbar]');
  if(isAqua){
    winEl.classList.add('aqua-game-window-v2');
    titlebar.classList.add('aqua-game-titlebar');
    titlebar.querySelector('.title-controls')?.setAttribute('data-window-no-drag','true');
    const right = createAquaGameSettingsControl(winEl, titlebar);
    installAquaFullscreenChromeController(winEl);
    const panel = right.querySelector('.menu-panel');
    const gear = right.querySelector('[data-aqua-game-settings]');
    const muteButton = toolbar?.querySelector('[data-game-audio-mute]');
    const hasMenu = buildAquaGameSettingsMenu(winEl, toolbar, panel, muteButton);
    if(gear) gear.hidden = !hasMenu;
    const fullscreen = toolbar?.querySelector('[data-game-runtime-action="fullscreen"]');
    if(fullscreen){
      fullscreen.classList.add('aqua-ui-icon','aqua-game-fullscreen');
      fullscreen.dataset.windowNoDrag = 'true';
      moveAquaToolbarNode(fullscreen, right);
    }
    if(toolbar) toolbar.dataset.aquaRelocated = 'true';
    const centerInset = Math.ceil(Math.max(
      titlebar.querySelector('.title-controls')?.getBoundingClientRect().width || 0,
      right.getBoundingClientRect().width || 0
    ) + 18);
    titlebar.style.setProperty('--aqua-game-title-safe-inset', `${centerInset}px`);
    return true;
  }

  const gear = titlebar.querySelector('[data-aqua-game-settings]');
  winEl._aquaFullscreenChromeController?.();
  const trigger = gear?.querySelector(':scope > button');
  const panel = gear?.querySelector(':scope > .menu-panel');
  if(panel && !panel.hidden && panel.contains(document.activeElement)) trigger?.focus({ preventScroll:true });
  if(trigger) trigger.setAttribute('aria-expanded','false');
  if(panel) panel.hidden = true;
  restoreAquaMinesweeperSettingsPresentation(winEl);
  winEl.querySelectorAll('[data-game-runtime-action], .game-audio-slider-wrap, [data-game-audio-slider], [data-game-audio-value]').forEach(restoreAquaToolbarNode);
  const muteButton = winEl.querySelector('[data-game-audio-mute]');
  if(muteButton){
    restoreAquaToolbarNode(muteButton);
    delete muteButton.dataset.gameAquaMenuMute;
    muteButton.removeAttribute('role');
    setFlashAudioButtonState(muteButton, muteButton.getAttribute('aria-pressed') === 'true');
  }
  winEl.querySelectorAll('[data-game-runtime-action="fullscreen"]').forEach(button=>{
    button.classList.remove('aqua-ui-icon','aqua-game-fullscreen');
    delete button.dataset.windowNoDrag;
  });
  const volumeInput = winEl.querySelector('[data-game-audio-slider]');
  if(volumeInput?.dataset.aquaOriginalId !== undefined){
    if(volumeInput.dataset.aquaOriginalId) volumeInput.id = volumeInput.dataset.aquaOriginalId;
    else volumeInput.removeAttribute('id');
    delete volumeInput.dataset.aquaOriginalId;
  }
  winEl.querySelectorAll('[data-game-audio-value]').forEach(value=>{
    value.removeAttribute('aria-hidden');
    value.className = value.dataset.aquaOriginalClass || value.className;
    delete value.dataset.aquaOriginalClass;
  });
  if(toolbar) delete toolbar.dataset.aquaRelocated;
  titlebar.querySelector(':scope > .aqua-game-titlebar-right')?.remove();
  titlebar.querySelector('.title-controls')?.removeAttribute('data-window-no-drag');
  titlebar.classList.remove('aqua-game-titlebar');
  titlebar.style.removeProperty('--aqua-game-title-safe-inset');
  winEl.classList.remove('aqua-game-window-v2');
  return true;
}

function refreshNativeGameControls(winEl, enabled){
  const presentation = winEl._nativeGameControls;
  if(!enabled){
    if(!presentation) return;
    presentation.forEach(({ node, anchor })=>anchor.replaceWith(node));
    const toolbar = winEl.querySelector('.native-game-toolbar');
    toolbar?.classList.remove('native-game-toolbar');
    if(winEl.id === 'win_minesweeper') toolbar?.classList.remove('game-runtime-toolbar');
    delete winEl._nativeGameControls;
    return;
  }

  if(presentation) return;
  const host = winEl.querySelector(':scope > .frame > .content');
  if(!host) return;
  const moves = [];
  const moveBefore = (node, parent, before)=>{
    const anchor = document.createComment('BLISS_NATIVE_GAME_CONTROL_POSITION');
    node.before(anchor);
    parent.insertBefore(node, before);
    moves.push({ node, anchor });
  };
  if(winEl.id === 'win_snake'){
    const toolbar = host.querySelector(':scope > [data-game-runtime-toolbar]');
    const primary = host.querySelector('[data-snake-action="primary"]');
    if(!toolbar || !primary) return;
    moveBefore(primary, toolbar, toolbar.firstChild);
    toolbar.classList.add('native-game-toolbar');
  } else if(winEl.id === 'win_minesweeper'){
    const toolbar = host.querySelector('.mine-controls');
    const restart = host.querySelector('[data-mine-action="restart"]');
    const newBoard = toolbar?.querySelector('[data-mine-action="new"]');
    if(!toolbar || !restart || !newBoard) return;
    moveBefore(toolbar, host, host.firstChild);
    moveBefore(restart, toolbar, newBoard);
    toolbar.classList.add('native-game-toolbar','game-runtime-toolbar');
  } else {
    return;
  }
  winEl._nativeGameControls = moves;
}

function refreshGameWindowThemePresentation(winEl){
  const { theme, blissosStyle } = document.body.dataset;
  const platinum = theme === 'blissos' && blissosStyle === 'classic' && !winEl.classList.contains('mobile-game');
  const useNativeBar = hasCompactNativeGameFit(winEl) && (platinum || theme === 'bliss98');
  if(!useNativeBar) refreshNativeGameControls(winEl, false);
  // Restore Aqua's original positions before a native bar uses the same nodes.
  refreshAquaGameWindowShellPresentation(winEl);
  if(useNativeBar) refreshNativeGameControls(winEl, true);
  winEl.classList.toggle('platinum-game-compact', platinum && useNativeBar);
  winEl.querySelector('.mine-controls')?.classList.toggle('platinum-native-toolbar', platinum && useNativeBar);
}

function refreshOpenAquaGameWindowShells(){
  document.querySelectorAll('.window.game-window-independent').forEach(refreshGameWindowThemePresentation);
}

function updateGameAudioControls(root=document, settings=gameAudioSettings){
  if(!root || !root.querySelectorAll) return;
  const volume = clamp(Number(settings?.volume) || 0, 0, 1);
  const muted = !!settings?.muted || volume <= 0;
  root.querySelectorAll('[data-game-audio-mute]').forEach(button=>setFlashAudioButtonState(button, muted));
  const value = Math.round(volume * 100);
  root.querySelectorAll('[data-game-audio-slider]').forEach(slider=>{
    const nextValue = String(value);
    if(slider.value !== nextValue) slider.value = nextValue;
    slider.setAttribute('aria-valuetext', `${value}%`);
    slider.style.setProperty('--game-volume-percent', value + '%');
  });
  root.querySelectorAll('[data-game-audio-value]').forEach(label=>{ label.textContent = `${value}%`; });
}

function sendGameAudioToFrame(frame, settings=gameAudioSettings){
  if(!frame || !frame.contentWindow) return;
  const volume = settings?.muted ? 0 : clamp(Number(settings?.volume) || 0, 0, 1);
  try{
    const frameOrigin = new URL(frame.src, document.baseURI).origin;
    const messageType = frame.dataset.gameAudioMessage || 'bliss-game-audio';
    frame.contentWindow.postMessage({ type:messageType, volume }, frameOrigin === 'null' ? '*' : frameOrigin);
    const directMethod = frame.dataset.gameAudioMethod || 'setBlissGameVolume';
    if(frameOrigin !== 'null' && frameOrigin === window.location.origin && typeof frame.contentWindow[directMethod] === 'function'){
      frame.contentWindow[directMethod](volume);
    }
  } catch {}
}

function applyGameAudioToWindow(root, settings=gameAudioSettings){
  if(!root) return;
  const volume = settings?.muted ? 0 : clamp(Number(settings?.volume) || 0, 0, 1);
  if(typeof root._gameAudioApply === 'function') root._gameAudioApply(volume);
  root.querySelectorAll('[data-game-audio-frame]').forEach(frame=>sendGameAudioToFrame(frame, settings));
}

function bindGameAudioControls(root, options={}){
  if(!root) return ()=>{};
  const settings = options.settings || gameAudioSettings;
  const persistSettings = options.persist !== false;
  if(root.dataset.gameAudioBound !== '1'){
    const binding = { frames:new Map(), sliders:new Map(), onClick:null };
    binding.onClick = e=>{
      const button = e.target.closest && e.target.closest('[data-game-audio-mute]');
      if(!button || !root.contains(button)) return;
      if(settings.muted || settings.volume <= 0){
        settings.volume = settings.lastNonZeroVolume || DEFAULT_GAME_AUDIO_VOLUME;
        settings.muted = false;
      } else {
        settings.muted = true;
      }
      if(persistSettings && settings === gameAudioSettings) saveGameAudioSettings();
      updateGameAudioControls(root, settings);
      applyGameAudioToWindow(root, settings);
    };
    root._gameAudioControlBinding = binding;
    root.dataset.gameAudioBound = '1';
    root.addEventListener('click', binding.onClick);
  }
  const binding = root._gameAudioControlBinding;
  for(const [frame, handler] of binding.frames){
    if(!root.contains(frame)){
      frame.removeEventListener('load', handler);
      binding.frames.delete(frame);
      delete frame.dataset.gameAudioLoadBound;
    }
  }
  root.querySelectorAll('[data-game-audio-frame]').forEach(frame=>{
    if(binding.frames.has(frame)) return;
    frame.dataset.gameAudioLoadBound = '1';
    const handler = ()=>sendGameAudioToFrame(frame, settings);
    binding.frames.set(frame, handler);
    frame.addEventListener('load', handler);
  });
  for(const [slider, handlers] of binding.sliders){
    if(!root.contains(slider)){
      slider.removeEventListener('pointerdown', handlers.stopWindowGesture, true);
      slider.removeEventListener('input', handlers.onInput);
      slider.removeEventListener('change', handlers.onInput);
      binding.sliders.delete(slider);
    }
  }
  root.querySelectorAll('[data-game-audio-slider]').forEach(slider=>{
    if(binding.sliders.has(slider)) return;
    const onInput = event=>{
      const percent = Number.isFinite(event.currentTarget.valueAsNumber)
        ? event.currentTarget.valueAsNumber
        : Number(event.currentTarget.value);
      if(!Number.isFinite(percent)) return;
      settings.volume = clamp(percent / 100, 0, 1);
      if(settings.volume > 0) settings.lastNonZeroVolume = settings.volume;
      settings.muted = settings.volume <= 0;
      if(persistSettings && settings === gameAudioSettings) saveGameAudioSettings();
      updateGameAudioControls(settings === gameAudioSettings ? document : root, settings);
      applyGameAudioToWindow(root, settings);
    };
    const stopWindowGesture = event=>event.stopPropagation();
    // Stop the window manager before its bubbling resize handler sees this
    // gesture, while preserving the range input's native default behavior.
    slider.addEventListener('pointerdown', stopWindowGesture, true);
    slider.addEventListener('input', onInput);
    slider.addEventListener('change', onInput);
    binding.sliders.set(slider, { onInput, stopWindowGesture });
  });
  updateGameAudioControls(root, settings);
  applyGameAudioToWindow(root, settings);
  return ()=>{
    if(root._gameAudioControlBinding !== binding) return;
    root.removeEventListener('click', binding.onClick);
    for(const [frame, handler] of binding.frames){
      frame.removeEventListener('load', handler);
      delete frame.dataset.gameAudioLoadBound;
    }
    binding.frames.clear();
    for(const [slider, handlers] of binding.sliders){
      slider.removeEventListener('pointerdown', handlers.stopWindowGesture, true);
      slider.removeEventListener('input', handlers.onInput);
      slider.removeEventListener('change', handlers.onInput);
    }
    binding.sliders.clear();
    delete root._gameAudioControlBinding;
    delete root.dataset.gameAudioBound;
  };
}

function setFlashAudioButtonState(button, muted){
  if(!button) return;
  const labelKey = muted ? 'games.flash.unmute' : 'games.flash.mute';
  const label = t(labelKey);
  button.dataset.muted = muted ? 'true' : 'false';
  if(button.dataset.gameAquaMenuMute === 'true'){
    button.removeAttribute('aria-pressed');
    button.setAttribute('aria-checked', muted ? 'true' : 'false');
  } else {
    button.removeAttribute('aria-checked');
    button.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }
  button.setAttribute('aria-label', label);
  button.setAttribute('data-i18n-aria', labelKey);
  button.title = label;
  button.setAttribute('data-i18n-title', labelKey);
  const icon = muted
    ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="m16 9 5 6m0-6-5 6" class="flash-audio-slash"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M15 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/></svg>';
  button.innerHTML = button.dataset.gameAquaMenuMute === 'true'
    ? `${icon}<span data-game-audio-menu-label data-i18n="${labelKey}">${escapeHTML(label)}</span><span data-game-audio-menu-check aria-hidden="true">${muted ? '✓' : ''}</span>`
    : icon;
}

function createGameRuntimeInputShield(host, context, shell, options={}){
  const inputShield = host?.querySelector('[data-game-runtime-input-shield]');
  if(!inputShield) throw new Error('Windowed game runtime requires the shared input shield.');
  const focusPolicy = options.focusPolicy === 'window' ? 'window' : 'runtime';
  let blockedPointerSequence = false;
  let blockedPointerSequenceTimer = 0;
  let runtimeState = { focused:context.isFocused(), ready:false, closing:false, destroyed:false };
  const sync = ()=>{
    const focusAuthorized = focusPolicy === 'window' ? context.isFocused() : runtimeState.focused;
    const authorized = focusAuthorized && runtimeState.ready && !runtimeState.closing && !runtimeState.destroyed && !blockedPointerSequence;
    inputShield.hidden = authorized;
    shell.dataset.inputAuthorized = String(authorized);
  };
  const finishBlockedPointerSequence = ()=>{
    window.clearTimeout(blockedPointerSequenceTimer);
    blockedPointerSequenceTimer = 0;
    if(!blockedPointerSequence) return;
    blockedPointerSequence = false;
    sync();
  };
  const scheduleBlockedPointerFallback = ()=>{
    window.clearTimeout(blockedPointerSequenceTimer);
    blockedPointerSequenceTimer = window.setTimeout(finishBlockedPointerSequence, 0);
  };
  const onBlockedDocumentGesture = event=>{
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const hitShield = path.includes(inputShield) || event.target === inputShield || inputShield.contains(event.target);
    const startsGesture = event.type === 'pointerdown' || event.type === 'touchstart' || event.type === 'mousedown';
    if(!blockedPointerSequence && !hitShield) return;

    // Let the initial down reach the window manager's focus handler, but keep
    // the shield up until the complete pointer/touch sequence has ended.
    if(hitShield && startsGesture && !blockedPointerSequence){
      window.clearTimeout(blockedPointerSequenceTimer);
      blockedPointerSequenceTimer = 0;
      blockedPointerSequence = true;
      sync();
      if(event.type === 'pointerdown' && Number.isFinite(event.pointerId)){
        try{ inputShield.setPointerCapture(event.pointerId); }catch{}
      }
      if(!runtimeState.focused && !runtimeState.closing && !runtimeState.destroyed) context.focus();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if(event.type === 'pointerup' || event.type === 'mouseup' || event.type === 'touchend') scheduleBlockedPointerFallback();
    if(event.type === 'pointercancel' || event.type === 'touchcancel' || event.type === 'click') finishBlockedPointerSequence();
  };
  const onWindowFocusChange = ()=>sync();
  document.addEventListener('bliss:game-window-focus-change', onWindowFocusChange);
  const gestureTypes = ['pointerdown','pointermove','pointerup','pointercancel','mousemove','mousedown','mouseup','touchstart','touchmove','touchend','touchcancel','click','contextmenu','wheel'];
  gestureTypes.forEach(type=>document.addEventListener(type, onBlockedDocumentGesture, { capture:true, passive:false }));
  sync();
  return {
    update:next=>{ runtimeState = { ...runtimeState, ...(next || {}) }; sync(); },
    resetGesture:()=>{
      window.clearTimeout(blockedPointerSequenceTimer);
      blockedPointerSequenceTimer = 0;
      blockedPointerSequence = false;
      sync();
    },
    destroy:()=>{
      window.clearTimeout(blockedPointerSequenceTimer);
      blockedPointerSequenceTimer = 0;
      document.removeEventListener('bliss:game-window-focus-change', onWindowFocusChange);
      gestureTypes.forEach(type=>document.removeEventListener(type, onBlockedDocumentGesture, true));
    },
  };
}

function mountNativeGameRuntimeInputShield(host, context, shell){
  if(!host || !context || !shell) throw new Error('Native game runtime input shield requires its host, context, and game surface.');
  const element = document.createElement('div');
  element.className = 'game-runtime-input-shield';
  element.dataset.gameRuntimeInputShield = '';
  element.setAttribute('aria-hidden', 'true');
  element.hidden = true;
  host.classList.add('native-game-runtime-host');
  host.appendChild(element);
  let controller = null;
  try{
    controller = createGameRuntimeInputShield(host, context, shell, { focusPolicy:'window' });
    controller.update({ ready:true, focused:context.isFocused() });
  } catch(error){
    element.remove();
    host.classList.remove('native-game-runtime-host');
    throw error;
  }
  return {
    update:next=>controller?.update(next),
    resetGesture:()=>controller?.resetGesture(),
    destroy:()=>{
      controller?.update({ closing:true, destroyed:true });
      controller?.destroy();
      controller = null;
      element.remove();
      host.classList.remove('native-game-runtime-host');
    },
  };
}

function renderRuffleGameMarkup(app){
  const runtime = app?.game?.runtime || {};
  const title = t(app?.titleKey || 'app.games');
  return `
    <section class="ruffle-game-shell ruffle-game-runtime" data-ruffle-runtime="${escapeHTML(app.id)}" aria-label="${escapeHTML(title)}">
      ${GAME_RUNTIME_TOOLBAR_SLOT}
      <div class="ruffle-game-stage" data-runtime-playable-area>
        <div class="ruffle-game-player-host" data-ruffle-player-host></div>
        <div class="game-runtime-input-shield" data-game-runtime-input-shield aria-hidden="true" hidden></div>
      </div>
    </section>
  `;
}

function loadSharedRuffleLibrary(){
  const loadedSource = typeof window.RufflePlayer?.newest === 'function' ? window.RufflePlayer.newest() : null;
  if(loadedSource) return Promise.resolve(loadedSource);
  if(!sharedRuffleLibraryPromise){
    sharedRuffleLibraryPromise = new Promise((resolve, reject)=>{
      const script = document.createElement('script');
      script.src = './assets/js/ruffle/ruffle.js';
      script.dataset.sharedRuffleRuntime = '1';
      script.onload = ()=>{
        const source = window.RufflePlayer?.newest?.();
        if(source) resolve(source);
        else reject(new Error('Ruffle loaded without exposing its player API.'));
      };
      script.onerror = ()=>reject(new Error('The local Ruffle library could not be loaded.'));
      document.head.appendChild(script);
    }).catch(error=>{
      sharedRuffleLibraryPromise = null;
      document.querySelector('script[data-shared-ruffle-runtime]')?.remove();
      throw error;
    });
  }
  return sharedRuffleLibraryPromise;
}

function mountRuffleGameRuntime(host, context){
  const app = context?.app;
  const runtime = app?.game?.runtime;
  const win = context?.windowElement;
  const shell = host?.querySelector('.ruffle-game-runtime');
  const stage = host?.querySelector('[data-runtime-playable-area]');
  const playerHost = host?.querySelector('[data-ruffle-player-host]');
  if(!runtime) throw new Error('Ruffle game runtime configuration is missing.');
  if(!runtime.windowShell) throw new Error('Ruffle runtime requires the Game Window Shell (`runtime.windowShell: true`).');
  if(runtime.type !== 'flash' || runtime.renderer !== 'ruffle') throw new Error('Ruffle game runtime configuration must use `type: flash` and `renderer: ruffle`.');
  if(!runtime.asset) throw new Error('Ruffle SWF asset is not configured (`runtime.asset`).');
  if(!host || !win) throw new Error('Ruffle runtime host or Game Window Shell window is missing.');
  if(!shell) throw new Error('Ruffle markup is missing the `.ruffle-game-runtime` runtime host.');
  if(!stage) throw new Error('Ruffle markup is missing the `[data-runtime-playable-area]` stage.');
  if(!playerHost) throw new Error('Ruffle markup is missing the `[data-ruffle-player-host]` mount point.');
  if(!host.querySelector('[data-game-runtime-input-shield]')) throw new Error('Ruffle markup is missing the shared input shield (`data-game-runtime-input-shield`).');
  host.classList.add('ruffle-game-runtime-host');
  shell.dataset.runtimeState = 'loading';
  // Ruffle can transiently drop DOM focus during a mouse press. Keep mouse
  // authorization tied to the Window Manager's active-window state so the
  // shield cannot cover the player's pointerup midway through an authorized gesture.
  const inputShield = createGameRuntimeInputShield(host, context, shell, { focusPolicy:'window' });
  const audioSettings = context.audioSettings || createGameAudioInstanceSettings();
  if(runtime.capabilities?.audio) win._gameAudioApply = null;
  let player = null;
  let playerApi = null;
  let focused = context.isFocused();
  let readyResolved = false;
  let destroyed = false;
  let closing = false;
  let runtimeErrorReported = false;
  let readyTimer = 0;
  let viewportResizeObserver = null;
  let maximizedStateObserver = null;
  let resizeViewportOnWindowResize = false;
  let readyResolve = null;
  let readyReject = null;
  const ready = new Promise((resolve, reject)=>{ readyResolve = resolve; readyReject = reject; });
  const setRuntimeState = value=>{ shell.dataset.runtimeState = value; };
  const rejectReady = error=>{
    if(readyResolved || destroyed) return;
    window.clearTimeout(readyTimer);
    readyReject(error instanceof Error ? error : new Error(String(error || 'Ruffle did not finish loading this game.')));
  };
  const reportRuntimeError = error=>{
    if(destroyed || runtimeErrorReported) return null;
    runtimeErrorReported = true;
    const wstate = state.windows.get(app.id);
    if(wstate){
      wstate.gameRuntimeFailed = true;
      wstate.gameRuntimeReady = false;
    }
    const detail = error instanceof Error ? error.message : (error?.detail || error?.message || String(error || 'Ruffle reported a runtime error.'));
    setRuntimeState('error');
    if(!readyResolved) rejectReady(new Error(detail));
    else {
      inputShield.update({ ready:false });
      showGameRuntimeErrorDialog(app.id, app.titleKey, detail);
    }
  };
  const onPlayerError = event=>{
    const detail = event?.detail;
    const message = typeof detail === 'string'
      ? detail
      : (detail?.message || event?.error?.message || event?.message || (typeof event === 'string' ? event : 'Ruffle reported a runtime error.'));
    reportRuntimeError(new Error(message));
  };
  const onFullscreenClick = async()=>{
    if(destroyed) return;
    await context.requestFullscreen(shell);
  };
  const updateInputState = ()=>inputShield.update({ focused, ready:readyResolved, closing, destroyed });
  const fitWindowToMovieAspect = ()=>{
    const aspect = Number(runtime.aspectRatio);
    const area = document.getElementById('desktopArea')?.getBoundingClientRect();
    const frameRect = win.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const wstate = state.windows.get(app.id);
    if(!Number.isFinite(aspect) || aspect <= 0 || !area || !wstate || wstate.userSized || !stageRect.width || !stageRect.height) return;
    const margin = state.isMobile ? 12 : 16;
    const chromeWidth = Math.max(0, frameRect.width - stageRect.width);
    const chromeHeight = Math.max(0, frameRect.height - stageRect.height);
    const maxOuterWidth = Math.max(1, area.width - margin * 2);
    const maxOuterHeight = Math.max(1, area.height - margin * 2);
    const maxPlayableWidth = Math.max(1, Math.min(maxOuterWidth - chromeWidth, (maxOuterHeight - chromeHeight) * aspect));
    const minOuterWidth = Number(state.isMobile ? (runtime.mobileMinWidth || runtime.minWidth) : runtime.minWidth);
    const minOuterHeight = Number(state.isMobile ? (runtime.mobileMinHeight || runtime.minHeight) : runtime.minHeight);
    const configuredMinPlayableWidth = Math.max(1,
      (Number.isFinite(minOuterWidth) ? minOuterWidth - chromeWidth : 1),
      (Number.isFinite(minOuterHeight) ? (minOuterHeight - chromeHeight) * aspect : 1));
    const minPlayableWidth = Math.min(maxPlayableWidth, configuredMinPlayableWidth);
    const playableWidth = clamp(stageRect.width, minPlayableWidth, maxPlayableWidth);
    const width = playableWidth + chromeWidth;
    const height = playableWidth / aspect + chromeHeight;
    const centerX = frameRect.left - area.left + frameRect.width / 2;
    const centerY = frameRect.top - area.top + frameRect.height / 2;
    const left = clamp(centerX - width / 2, margin, Math.max(margin, area.width - width - margin));
    const top = clamp(centerY - height / 2, margin, Math.max(margin, area.height - height - margin));
    win.style.width = `${width}px`;
    win.style.height = `${height}px`;
    win.style.left = `${left}px`;
    win.style.top = `${top}px`;
    Object.assign(wstate, { width, height, left, top });
  };
  // Reuse the registry aspect for a contained viewport in maximized windows and fullscreen.
  // The same player node remains mounted through both transitions.
  const clearMaximizedViewport = ()=>{
    ['position','inset','left','top','width','height','transform','overflow'].forEach(property=>playerHost.style.removeProperty(property));
    stage.style.removeProperty('background-color');
  };
  const fitMaximizedViewport = ()=>{
    const aspect = Number(runtime.aspectRatio);
    const wstate = state.windows.get(app.id);
    const fullscreenElement = document.fullscreenElement;
    const isFullscreen = !!fullscreenElement && (win.contains(fullscreenElement) || fullscreenElement.contains(win));
    if((!wstate?.fit && !isFullscreen) || !Number.isFinite(aspect) || aspect <= 0){
      clearMaximizedViewport();
      return;
    }

    const availableWidth = stage.clientWidth;
    const availableHeight = stage.clientHeight;
    if(availableWidth <= 0 || availableHeight <= 0) return;
    const viewportWidth = Math.min(availableWidth, availableHeight * aspect);
    const viewportHeight = viewportWidth / aspect;
    playerHost.style.position = 'absolute';
    playerHost.style.inset = 'auto';
    playerHost.style.left = `${(availableWidth - viewportWidth) / 2}px`;
    playerHost.style.top = `${(availableHeight - viewportHeight) / 2}px`;
    playerHost.style.width = `${viewportWidth}px`;
    playerHost.style.height = `${viewportHeight}px`;
    playerHost.style.transform = 'none';
    playerHost.style.overflow = 'hidden';
    stage.style.backgroundColor = '#000';
  };
  const onRuntimeFullscreenChange = ()=>fitMaximizedViewport();
  const onMaximizedWindowClassChange = ()=>fitMaximizedViewport();
  document.addEventListener('fullscreenchange', onRuntimeFullscreenChange);
  if(typeof ResizeObserver === 'function'){
    viewportResizeObserver = new ResizeObserver(fitMaximizedViewport);
    viewportResizeObserver.observe(stage);
  } else {
    resizeViewportOnWindowResize = true;
    window.addEventListener('resize', fitMaximizedViewport);
  }
  if(typeof MutationObserver === 'function'){
    maximizedStateObserver = new MutationObserver(onMaximizedWindowClassChange);
    maximizedStateObserver.observe(win, { attributes:true, attributeFilter:['class'] });
  }
  fitMaximizedViewport();

  const timeoutMs = Math.max(1000, Number(runtime.readyTimeoutMs) || 45000);
  readyTimer = window.setTimeout(()=>reportRuntimeError(new Error('Ruffle timed out while loading the SWF.')), timeoutMs);

  loadSharedRuffleLibrary().then(ruffle=>{
    if(destroyed) return null;
    if(!ruffle || typeof ruffle.createPlayer !== 'function') throw new Error('The Ruffle player factory is unavailable.');
    player = ruffle.createPlayer();
    player.className = 'ruffle-game-player';
    player.tabIndex = 0;
    player.setAttribute('aria-label', t(app.titleKey));
    playerHost.replaceChildren(player);
    if(typeof player.ruffle !== 'function') throw new Error('The Ruffle player API is unavailable.');
    playerApi = player.ruffle();
    if(!playerApi || typeof playerApi.load !== 'function') throw new Error('The Ruffle movie loading API is unavailable.');
    player.addEventListener('error', onPlayerError);
    if(runtime.capabilities?.audio){
      win._gameAudioApply = volume=>{ if(playerApi) playerApi.volume = clamp(Number(volume) || 0, 0, 1); };
      applyGameAudioToWindow(win, audioSettings);
    }
    const assetUrl = new URL(runtime.asset, document.baseURI).href;
    return Promise.resolve(playerApi.load({ ...(runtime.loadOptions || {}), url:assetUrl }));
  }).then(()=>{
    if(destroyed || readyResolved) return;
    // Ruffle may not have created its per-movie instance when the initial
    // volume is assigned before load; apply the selected value again now.
    if(runtime.capabilities?.audio) applyGameAudioToWindow(win, audioSettings);
    fitWindowToMovieAspect();
    readyResolved = true;
    window.clearTimeout(readyTimer);
    setRuntimeState('ready');
    updateInputState();
    if(focused) player?.focus?.({ preventScroll:true });
    readyResolve();
  }).catch(error=>{
    if(!destroyed) reportRuntimeError(error);
  });

  return {
    ready,
    toolbarActions:{ fullscreen:onFullscreenClick },
    focus:()=>{
      if(destroyed || closing) return;
      focused = true;
      updateInputState();
      if(readyResolved) player?.focus?.({ preventScroll:true });
    },
    blur:()=>{
      if(destroyed) return;
      focused = false;
      try{ player?.blur?.(); }catch{}
      updateInputState();
    },
    minimize:()=>{
      focused = false;
      try{ player?.blur?.(); }catch{}
      updateInputState();
    },
    restore:()=>{
      focused = context.isFocused();
      updateInputState();
      if(focused && readyResolved) player?.focus?.({ preventScroll:true });
    },
    beforeDestroy:()=>{
      if(destroyed) return true;
      closing = true;
      updateInputState();
      return true;
    },
    cancelDestroy:()=>{
      if(destroyed) return;
      closing = false;
      focused = context.isFocused();
      inputShield.resetGesture();
      updateInputState();
    },
    reportError:reportRuntimeError,
    destroy:()=>{
      if(destroyed) return;
      closing = true;
      destroyed = true;
      window.clearTimeout(readyTimer);
      setRuntimeState('destroyed');
      updateInputState();
      if(!readyResolved) readyReject(new Error('Ruffle runtime closed before initialization.'));
      document.removeEventListener('fullscreenchange', onRuntimeFullscreenChange);
      viewportResizeObserver?.disconnect();
      maximizedStateObserver?.disconnect();
      if(resizeViewportOnWindowResize) window.removeEventListener('resize', fitMaximizedViewport);
      player?.removeEventListener('error', onPlayerError);
      if(playerApi && runtime.capabilities?.audio){
        try{ playerApi.volume = 0; }catch{}
      }
      win._gameAudioApply = null;
      player?.remove();
      player = null;
      playerApi = null;
      inputShield.destroy();
    },
  };
}

function renderIframeGameMarkup(app){
  const runtime = app?.game?.runtime || {};
  const title = t(app?.titleKey || 'app.games');
  const shellClass = runtime.shellClass || 'game-iframe-shell';
  const frameClass = runtime.frameClass || 'game-iframe-frame';
  const communication = runtime.communication || {};
  const messageTypes = communication.messageTypes || {};
  const frameSrc = escapeHTML(runtime.url || 'about:blank');
  const allow = runtime.allow ? ` allow="${escapeHTML(runtime.allow)}"` : '';
  const sandbox = runtime.sandbox ? ` sandbox="${escapeHTML(runtime.sandbox)}"` : '';
  const audioAttributes = runtime.capabilities?.audio === true
    ? ` data-game-audio-frame data-game-audio-message="${escapeHTML(messageTypes.audio || 'bliss-game-audio')}"${communication.volumeMethod ? ` data-game-audio-method="${escapeHTML(communication.volumeMethod)}"` : ''}`
    : '';
  return `
    <section class="${escapeHTML(shellClass)} game-iframe-runtime" data-iframe-runtime="${escapeHTML(app.id)}">
      ${GAME_RUNTIME_TOOLBAR_SLOT}
      <div class="game-iframe-stage" data-runtime-playable-area>
        <iframe class="${escapeHTML(frameClass)}" data-iframe-runtime-frame${audioAttributes}
          src="${frameSrc}" title="${escapeHTML(runtime.title || title)}"${allow}${sandbox} loading="eager"></iframe>
        <div class="game-runtime-input-shield" data-game-runtime-input-shield aria-hidden="true" hidden></div>
      </div>
    </section>
  `;
}

function mountIframeGameRuntime(host, context){
  const app = context?.app;
  const runtime = app?.game?.runtime;
  const win = context?.windowElement;
  const frame = host?.querySelector('[data-iframe-runtime-frame]');
  const shell = host?.querySelector('.game-iframe-runtime');
  if(!runtime?.windowShell || !host || !win || !frame || !shell) throw new Error('Iframe game runtime requires a registered window shell and frame.');
  host.classList.add('iframe-game-runtime-host');

  const communication = runtime.communication || {};
  const messageTypes = communication.messageTypes || {};
  const frameOrigin = new URL(frame.src, document.baseURI).origin;
  const targetOrigin = communication.targetOrigin === 'frame-origin' || !communication.targetOrigin
    ? (frameOrigin === 'null' ? '*' : frameOrigin)
    : new URL(communication.targetOrigin).origin;
  if(targetOrigin !== '*' && targetOrigin !== frameOrigin) throw new Error('Iframe runtime target origin must match its registered URL.');
  const canAccessFrame = communication.directAccess === true && frameOrigin !== 'null' && frameOrigin === window.location.origin;
  if(runtime.capabilities?.pause === true && !(canAccessFrame && communication.nativeAutoPauseMethod) && !messageTypes.autoPause){
    throw new Error('An iframe runtime may declare pause capability only with a verified native auto-pause method or message.');
  }
  const inputShield = createGameRuntimeInputShield(host, context, shell);
  const touchButton = host.querySelector('[data-game-runtime-action="touchControls"]');
  const fullscreenButton = host.querySelector('[data-game-runtime-action="fullscreen"]');
  let readyResolved = false;
  let destroyed = false;
  let started = false;
  let paused = false;
  let touchControlsEnabled = false;
  let focused = context.isFocused();
  let closing = false;
  let runtimeState = 'loading';
  let readyTimer = 0;
  let fallbackFullscreen = false;
  let pendingReadyReject = null;
  let readyResolve = null;
  const ready = new Promise((resolve, reject)=>{
    readyResolve = resolve;
    pendingReadyReject = reject;
  });

  const setRuntimeState = nextState=>{
    runtimeState = nextState;
    shell.dataset.runtimeState = nextState;
  };
  const syncInputShield = ()=>{
    inputShield.update({ focused, ready:readyResolved, closing, destroyed });
  };
  const showRuntimeError = message=>{
    showGameRuntimeErrorDialog(app.id, app.titleKey, message);
  };
  const syncTouchControlsButton = ()=>{
    if(!touchButton) return;
    const aquaMenuItem = touchButton.getAttribute('role') === 'menuitemcheckbox';
    const stateAttribute = aquaMenuItem ? 'aria-checked' : 'aria-pressed';
    const oppositeAttribute = aquaMenuItem ? 'aria-pressed' : 'aria-checked';
    touchButton.setAttribute(stateAttribute, String(touchControlsEnabled));
    touchButton.removeAttribute(oppositeAttribute);
  };
  const post = (key, payload={})=>{
    const type = messageTypes[key];
    if(destroyed || !type || !frame.contentWindow) return false;
    try{
      frame.contentWindow.postMessage({ type, ...payload }, targetOrigin);
      return true;
    } catch { return false; }
  };
  const resolveReady = (readyState='ready')=>{
    if(readyResolved || destroyed) return;
    readyResolved = true;
    window.clearTimeout(readyTimer);
    pendingReadyReject = null;
    setRuntimeState(started ? (paused ? 'paused' : 'running') : readyState);
    syncInputShield();
    readyResolve();
  };
  const rejectReady = message=>{
    if(readyResolved || destroyed) return;
    window.clearTimeout(readyTimer);
    const error = new Error(message || 'Iframe game did not report successful initialization.');
    const reject = pendingReadyReject;
    pendingReadyReject = null;
    if(reject) reject(error);
  };
  const receiveMessage = event=>{
    if(destroyed || closing || event.source !== frame.contentWindow || event.origin !== frameOrigin || !event.data || typeof event.data.type !== 'string') return;
    const data = event.data;
    if(data.type === messageTypes.ready || data.type === messageTypes.state){
      if(data.error){
        const runtimeError = typeof data.error === 'string' ? data.error : data.error.message;
        const runtimeErrorStage = typeof data.error === 'object' ? data.error.stage : data.errorStage;
        if(!readyResolved && runtimeErrorStage !== 'start') rejectReady(runtimeError);
        else { setRuntimeState('error'); showRuntimeError(runtimeError); }
        return;
      }
      if(data.ready === true || data.type === messageTypes.ready) resolveReady();
      if(data.started === true) started = true;
      if(typeof data.touchControlsEnabled === 'boolean'){
        touchControlsEnabled = data.touchControlsEnabled;
        syncTouchControlsButton();
      }
      if(typeof data.paused === 'boolean'){
        paused = data.paused;
        setRuntimeState(paused ? 'paused' : (started ? 'running' : 'ready'));
        syncInputShield();
      }
      return;
    }
    if(data.type === messageTypes.started){
      started = true;
      paused = false;
      setRuntimeState('running');
      syncInputShield();
      return;
    }
    if(data.type === messageTypes.pauseState && typeof data.paused === 'boolean'){
      paused = data.paused;
      setRuntimeState(paused ? 'paused' : (started ? 'running' : 'ready'));
      syncInputShield();
      return;
    }
    if(data.type === messageTypes.error){
      if(!readyResolved && data.stage !== 'start') rejectReady(data.message);
      else { setRuntimeState('error'); showRuntimeError(data.message); }
    }
    if(data.type === messageTypes.focus && communication.focusWindow === true) context.focus();
  };
  const sendHandshake = ()=>post('handshake');
  const onFrameLoad = ()=>{
    if(destroyed) return;
    sendHandshake();
    if(touchButton) post('touchControls', { enabled:touchControlsEnabled });
    if(runtime.readiness === 'document-load') resolveReady('document-loaded');
  };
  const onFrameError = ()=>{
    if(runtime.readiness === 'document-load') rejectReady('The browser reported that the game document could not be loaded.');
  };
  const onTouchClick = ()=>{
    if(!touchButton) return;
    post('touchControls', { toggle:true });
  };
  const releasePointerLock = ()=>{
    if(document.pointerLockElement === frame && typeof document.exitPointerLock === 'function'){
      try{ document.exitPointerLock(); }catch{}
    }
    if(!communication.releasePointerLock) return;
    if(canAccessFrame){
      try{
        const childDocument = frame.contentDocument;
        if(childDocument?.pointerLockElement && typeof childDocument.exitPointerLock === 'function') childDocument.exitPointerLock();
      } catch {}
    }
    post('releasePointerLock');
  };
  const onFullscreenClick = async ()=>{
    if(!fullscreenButton) return;
    if(fallbackFullscreen){
      fallbackFullscreen = false;
      document.body.classList.remove('doom-mobile-fullscreen');
      unlockGameOrientation();
      setGameFullscreenButtonState(fullscreenButton, false);
      return;
    }
    if(document.fullscreenElement === shell){
      await context.requestFullscreen(shell);
      return;
    }
    const entered = await context.requestFullscreen(shell);
    if(destroyed){
      if(document.fullscreenElement === shell){
        try{ Promise.resolve(document.exitFullscreen?.()).catch(()=>{}); }catch{}
      }
      return;
    }
    if(entered){
      if(isMobileGameMode()){
        await lockGameOrientationPortrait();
        if(destroyed) unlockGameOrientation();
      }
      return;
    }
    if(isMobileGameMode() && !document.fullscreenElement){
      fallbackFullscreen = true;
      document.body.classList.add('doom-mobile-fullscreen');
      setGameFullscreenButtonState(fullscreenButton, true);
      await lockGameOrientationPortrait();
      if(destroyed) unlockGameOrientation();
    }
  };
  const onNativeFullscreenChange = ()=>{
    if(destroyed || fallbackFullscreen || !fullscreenButton) return;
    const fullscreenElement = document.fullscreenElement;
    const active = fullscreenElement === shell || shell.contains(fullscreenElement) || fullscreenElement === win || win.contains(fullscreenElement);
    if(!active) unlockGameOrientation();
  };
  window.addEventListener('message', receiveMessage);
  frame.addEventListener('load', onFrameLoad);
  frame.addEventListener('error', onFrameError);
  document.addEventListener('fullscreenchange', onNativeFullscreenChange);
  syncInputShield();
  if(runtime.capabilities?.audio === true) win._gameAudioApply = null;
  readyTimer = window.setTimeout(()=>rejectReady(), Math.max(1000, Number(runtime.readyTimeoutMs) || 45000));
  if(readyResolved) window.clearTimeout(readyTimer);
  sendHandshake();
  try{
    if(frame.contentDocument?.readyState === 'complete'){
      sendHandshake();
      if(runtime.readiness === 'document-load') resolveReady('document-loaded');
    }
  } catch {}

  return {
    ready,
    toolbarActions:{ fullscreen:onFullscreenClick, touchControls:onTouchClick },
    focus:()=>{
      if(destroyed || closing) return;
      focused = true;
      syncInputShield();
    },
    blur:()=>{
      if(destroyed) return;
      focused = false;
      try{ frame.blur(); }catch{}
      releasePointerLock();
      syncInputShield();
    },
    autoPause:reason=>{
      if(destroyed || !started || !runtime.capabilities?.pause) return false;
      const methodName = communication.nativeAutoPauseMethod;
      if(canAccessFrame && methodName && typeof frame.contentWindow[methodName] === 'function'){
        try{ return frame.contentWindow[methodName](reason || 'shell') !== false; }
        catch(error){ console.error(`Iframe game native auto-pause failed (${app.id}):`, error); return false; }
      }
      return messageTypes.autoPause ? post('autoPause', { reason:reason || 'shell' }) : false;
    },
    fullscreen:(_runtimeContext, active)=>{ if(!active) unlockGameOrientation(); },
    beforeDestroy:async()=>{
      if(destroyed) return true;
      closing = true;
      syncInputShield();
      const flushMethod = communication.flushMethod;
      if(!communication.flushBeforeDestroy || !flushMethod) return true;
      if(!canAccessFrame || typeof frame.contentWindow[flushMethod] !== 'function'){
        throw new Error('The game could not expose its save synchronization method.');
      }
      let flushTimeout = 0;
      const flushPromise = Promise.resolve().then(()=>frame.contentWindow[flushMethod]());
      const timeoutPromise = new Promise((_, reject)=>{
        flushTimeout = window.setTimeout(()=>reject(new Error('Saving is taking too long. The game window was kept open.')), 10000);
      });
      let flushed;
      try{ flushed = await Promise.race([flushPromise, timeoutPromise]); }
      finally{ window.clearTimeout(flushTimeout); }
      if(flushed === false) throw new Error('The game save synchronization did not complete.');
      return true;
    },
    cancelDestroy:()=>{
      if(destroyed) return;
      closing = false;
      inputShield.resetGesture();
      focused = context.isFocused();
      syncInputShield();
    },
    reportError:message=>showRuntimeError(message),
    destroy:()=>{
      if(destroyed) return;
      window.clearTimeout(readyTimer);
      releasePointerLock();
      if(!readyResolved) rejectReady('Iframe runtime closed before initialization.');
      destroyed = true;
      setRuntimeState('destroyed');
      syncInputShield();
      window.removeEventListener('message', receiveMessage);
      frame.removeEventListener('load', onFrameLoad);
      frame.removeEventListener('error', onFrameError);
      inputShield.destroy();
      document.removeEventListener('fullscreenchange', onNativeFullscreenChange);
      if(document.fullscreenElement === shell || shell.contains(document.fullscreenElement)){
        try{ Promise.resolve(document.exitFullscreen?.()).catch(()=>{}); }catch{}
      }
      if(fallbackFullscreen) document.body.classList.remove('doom-mobile-fullscreen');
      fallbackFullscreen = false;
      unlockGameOrientation();
      frame.remove();
      win._gameAudioApply = null;
    },
  };
}

// SkiFree extends the shared iframe shell with its same-origin runtime API.
function mountSkiFreeRuntime(host, context){
  const instance = mountIframeGameRuntime(host, context);
  const frame = host.querySelector('[data-iframe-runtime-frame]');
  const api = ()=>frame.contentWindow?.blissSkiFree;
  const setLanguage = ()=>api()?.setLanguage(state.lang);
  const ready = instance.ready.then(()=>{
    setLanguage();
    const focused = context.isFocused();
    api()?.setActive(focused);
    if(focused && document.hasFocus()) frame.focus({ preventScroll:true });
  });
  return {
    ...instance,
    ready,
    setLanguage,
    toolbarActions:{
      ...instance.toolbarActions,
      togglePause:()=>{ frame.focus({ preventScroll:true }); api()?.togglePause(); },
      restart:()=>{ frame.focus({ preventScroll:true }); api()?.restart(); }
    },
    focus:()=>{ instance.focus(); api()?.setActive(true); },
    blur:()=>{ api()?.setActive(false); instance.blur(); },
    destroy:()=>{ try{ api()?.dispose(); }finally{ instance.destroy(); } }
  };
}

let activeGamesContextMenu = null;
let activeGamesContextCleanup = null;

function closeGamesContextMenu(){
  if(activeGamesContextCleanup){ activeGamesContextCleanup(); activeGamesContextCleanup = null; }
  if(activeGamesContextMenu){ activeGamesContextMenu.remove(); activeGamesContextMenu = null; }
}

const GAMES_PAGE_IDS = ['home', 'all-games', 'top-games', 'recently-played'];

function navigateGamesToPage(page){
  if(!GAMES_PAGE_IDS.includes(page)) return;
  const history = Array.isArray(state.games.pageHistory) && state.games.pageHistory.length
    ? state.games.pageHistory.slice()
    : ['home'];
  const currentIndex = Math.max(0, Math.min(Number(state.games.pageHistoryIndex) || 0, history.length - 1));
  if(state.games.page === page) return;
  history.splice(currentIndex + 1);
  history.push(page);
  state.games.pageHistory = history;
  state.games.pageHistoryIndex = history.length - 1;
  state.games.page = page;
}

function navigateGamesHistory(direction){
  const history = Array.isArray(state.games.pageHistory) && state.games.pageHistory.length
    ? state.games.pageHistory
    : ['home'];
  const currentIndex = Math.max(0, Math.min(Number(state.games.pageHistoryIndex) || 0, history.length - 1));
  const nextIndex = Math.max(0, Math.min(currentIndex + direction, history.length - 1));
  if(nextIndex === currentIndex) return false;
  state.games.pageHistoryIndex = nextIndex;
  state.games.page = GAMES_PAGE_IDS.includes(history[nextIndex]) ? history[nextIndex] : 'home';
  return true;
}

function updateGamesNavigationControls(win){
  if(!win) return;
  const history = Array.isArray(state.games.pageHistory) && state.games.pageHistory.length
    ? state.games.pageHistory
    : ['home'];
  const currentIndex = Math.max(0, Math.min(Number(state.games.pageHistoryIndex) || 0, history.length - 1));
  const backButton = win.querySelector('[data-games-history="back"]');
  const forwardButton = win.querySelector('[data-games-history="forward"]');
  if(backButton) backButton.disabled = currentIndex <= 0;
  if(forwardButton) forwardButton.disabled = currentIndex >= history.length - 1;
  win.querySelectorAll('[data-games-page]').forEach(button=>{
    const active = button.dataset.gamesPage === state.games.page;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
    if(active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  const search = win.querySelector('[data-games-search]');
  const query = String(state.games.searchQuery || '');
  if(search && search.value !== query) search.value = query;
  win.dataset.gamesGameOpen = state.games.view === 'list' ? '0' : '1';
}

function getGamesLibraryTitle(kind, count){
  const titleKey = kind === 'top-games'
    ? 'games.library.topGamesTitle'
    : kind === 'recently-played'
      ? 'games.library.recentTitle'
      : kind === 'search'
        ? 'games.library.searchTitle'
        : 'games.library.allGamesTitle';
  const title = t(titleKey);
  return kind === 'search' || kind === 'all-games'
    ? title.replace('{count}', String(Math.max(0, Number(count) || 0)))
    : title;
}

function updateGamesLibraryI18n(win){
  if(!win) return;
  const library = win.querySelector('[data-games-library]');
  if(!library) return;
  const kind = library.dataset.gamesLibraryKind || 'all-games';
  const title = library.querySelector('[data-games-library-title]');
  if(title) title.textContent = getGamesLibraryTitle(kind, library.dataset.gamesLibraryCount);

  const stats = getGamesPlayStats();
  library.querySelectorAll('[data-games-library-meta]').forEach(meta=>{
    const gameId = meta.dataset.gamesLibraryId;
    const mode = meta.dataset.gamesLibraryMeta;
    const stat = stats[gameId];
    if(!stat){
      if(mode === 'date') meta.textContent = (kind === 'all-games' || kind === 'search') ? t('games.library.notPlayed') : '';
      else meta.textContent = '';
      meta.hidden = mode === 'count' || (mode === 'date' && kind !== 'all-games' && kind !== 'search');
      return;
    }
    if(mode === 'date'){
      const date = formatGamePlayDate(stat.lastPlayedAt);
      meta.textContent = kind === 'recently-played'
        ? date
        : t('games.library.lastPlayed').replace('{date}', date);
      meta.hidden = !date || kind === 'top-games';
      return;
    }
    if(mode === 'count'){
      meta.textContent = formatGamePlayCount(stat.count);
      meta.hidden = kind === 'recently-played' || !stat.count;
    }
  });
}

function getGamesLibraryFillerCount(itemCount, columnCount){
  const items = Math.max(0, Math.floor(Number(itemCount) || 0));
  const columns = Math.max(1, Math.floor(Number(columnCount) || 1));
  return items ? (columns - items % columns) % columns : 0;
}

function syncGamesLibraryGrid(win){
  if(!win) return;
  win._gamesLibraryResizeObserver?.disconnect();
  win._gamesLibraryResizeObserver = null;
  const grid = win.querySelector('.games-library-grid');
  if(!grid) return;

  const sync = ()=>{
    if(!grid.isConnected) return;
    const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(Boolean).length);
    const itemCount = grid.querySelectorAll(':scope > [data-game-id]').length;
    const fillerCount = getGamesLibraryFillerCount(itemCount, columns);
    const fillers = [...grid.querySelectorAll(':scope > .games-library-empty-cell')];
    if(fillers.length !== fillerCount){
      fillers.forEach(cell=>cell.remove());
      for(let index=0; index<fillerCount; index++){
        const cell = document.createElement('span');
        cell.className = 'games-library-empty-cell';
        cell.setAttribute('aria-hidden','true');
        grid.appendChild(cell);
      }
    }
    const cells = [...grid.children];
    const firstLastRowCell = Math.max(0, cells.length - columns);
    cells.forEach((cell,index)=>cell.classList.toggle('is-last-row', index >= firstLastRowCell));
  };

  sync();
  if(typeof ResizeObserver === 'function'){
    const observer = new ResizeObserver(sync);
    observer.observe(grid);
    win._gamesLibraryResizeObserver = observer;
  }
}

function bindGamesLibraryScrollBehavior(win){
  const page = win?.querySelector('.games-page-content[data-games-page-content]');
  if(!page || page.dataset.gamesScrollbarBound) return;
  let hideTimer = 0;
  const reveal = ()=>{
    page.classList.add('games-scrollbar-active');
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(()=>page.classList.remove('games-scrollbar-active'),850);
  };
  page.addEventListener('scroll',reveal,{passive:true});
  page.addEventListener('pointermove',event=>{
    if(event.clientX >= page.getBoundingClientRect().right - 14) reveal();
  },{passive:true});
  page.addEventListener('pointerdown',event=>{
    if(event.clientX >= page.getBoundingClientRect().right - 14) reveal();
  },{passive:true});
  page.addEventListener('keydown',event=>{
    if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) reveal();
  });
  page.addEventListener('touchstart',reveal,{passive:true});
  page.dataset.gamesScrollbarBound = '1';
}

function renderGamesLibraryMarkup(ids, kind, emptyKey=null){
  const safeIds = Array.isArray(ids) ? ids : [];
  const mode = kind === 'search' ? 'search' : kind;
  const entries = safeIds.map(id=>{
    const name = getGameNameForSort(id);
    const titleKey = getGameById(id)?.titleKey || '';
    const iconSpec = getGameLibraryIconSpec(id);
    const iconHtml = getThemedIconHtml({ ...iconSpec, id, icon:'game' }, name, 64);
    return `<button class="games-library-item" type="button" data-game-id="${id}" data-games-library-entry="${mode}" aria-label="${name}">
      <span class="games-library-icon" aria-hidden="true">${iconHtml}</span>
      <span class="games-library-copy">
        <strong${titleKey ? ` data-i18n="${titleKey}"` : ''}>${name}</strong>
        <span class="games-library-meta" data-games-library-meta="date" data-games-library-id="${id}"></span>
        <span class="games-library-meta games-library-count" data-games-library-meta="count" data-games-library-id="${id}" hidden></span>
      </span>
      <span class="games-library-arrow" aria-hidden="true">›</span>
    </button>`;
  }).join('');
  const empty = !safeIds.length && emptyKey
    ? `<div class="games-library-empty" data-i18n="${emptyKey}">${t(emptyKey)}</div>`
    : '';
  return `<section class="games-library" data-games-library data-games-library-kind="${kind}" data-games-library-count="${safeIds.length}">
    <header class="games-library-heading"><h2 data-games-library-title>${getGamesLibraryTitle(kind, safeIds.length)}</h2></header>
    ${safeIds.length ? `<div class="games-library-grid">${entries}</div>` : empty}
  </section>`;
}

function getGamesHomeSnapshot(){
  const gameIds = sortGameIdsAlphabetically(getGamesHubIds());
  const stats = getGamesPlayStats();
  const rankedIds = gameIds.slice().sort((a,b)=>{
    const countDifference = Number(stats[b]?.count || 0) - Number(stats[a]?.count || 0);
    if(countDifference) return countDifference;
    const dateDifference = (Date.parse(stats[b]?.lastPlayedAt || '') || 0) - (Date.parse(stats[a]?.lastPlayedAt || '') || 0);
    return dateDifference || getGameNameForSort(a).localeCompare(getGameNameForSort(b), state.lang === 'pt' ? 'pt-BR' : 'en', { sensitivity:'base', numeric:true });
  });
  const iconGroups = Array.from({length:6},()=>[]);
  rankedIds.slice(0,12).forEach((id,index)=>iconGroups[Math.floor(index / 2)].push(id));
  const lastPlayedId = gameIds
    .filter(id=>Number(stats[id]?.count) > 0 && Number.isFinite(Date.parse(stats[id]?.lastPlayedAt || '')))
    .sort((a,b)=>Date.parse(stats[b].lastPlayedAt) - Date.parse(stats[a].lastPlayedAt))[0] || null;
  const playedEntries = gameIds.map(id=>stats[id]).filter(entry=>Number(entry?.count) > 0);
  const rawUser = String(state.user || '').trim();
  const playerName = rawUser && rawUser.toLocaleLowerCase('en-US') !== 'anonymous' ? rawUser : t('games.home.player');
  return {
    gameIds,
    iconGroups,
    playerName,
    played:playedEntries.length,
    sessions:playedEntries.reduce((sum,entry)=>sum + Math.max(0,Math.floor(Number(entry.count) || 0)),0),
    lastPlayedId,
  };
}

function renderGamesHomeIconGroup(groupIndex, ids){
  if(!ids.length) return '';
  const icons = ids.map((id,index)=>{
    const name = getGameNameForSort(id);
    const titleKey = getGameById(id)?.titleKey || '';
    const iconSpec = getGameLibraryIconSpec(id);
    const iconHtml = getThemedIconHtml({ ...iconSpec, id, icon:'game' }, escapeHTML(name), 68);
    const labelAttrs = titleKey
      ? `data-i18n-aria="${escapeHTML(titleKey)}" data-i18n-title="${escapeHTML(titleKey)}"`
      : `aria-label="${escapeHTML(name)}" title="${escapeHTML(name)}"`;
    return `<button class="games-home-game-icon games-home-game-icon--${index ? 'second' : 'first'}" type="button" data-game-id="${escapeHTML(id)}" data-games-home-game ${labelAttrs}><span>${iconHtml}</span></button>`;
  }).join('');
  return `<div class="games-home-icon-group games-home-icon-group--${groupIndex + 1}">
    <img class="games-home-icon-frame" src="./assets/apps/game-center/frames/games-icon-frame.svg" alt="" aria-hidden="true">
    ${icons}
  </div>`;
}

function renderGamesHomeRibbon(position, leftOrnament, rightOrnament){
  const isBottom = position === 'bottom';
  const curveId = `games-home-ribbon-${position}-curve`;
  const curvePath = isBottom
    ? 'M210 159 Q500 243 790 159'
    : 'M210 117 Q500 35 790 117';
  const ornamentY = isBottom ? 52 : 108;
  const leftRotation = isBottom ? 3 : -3;
  const rightRotation = isBottom ? -2 : 2;
  return `<div class="games-home-ribbon games-home-ribbon--${position}" aria-hidden="false">
    <svg class="games-home-ribbon-svg" viewBox="0 0 1000 240" aria-hidden="true" focusable="false">
      <image class="games-home-ribbon-art" href="./assets/apps/game-center/ribbons/games-ribbon-top.svg" xlink:href="./assets/apps/game-center/ribbons/games-ribbon-top.svg" x="0" y="0" width="1000" height="240" preserveAspectRatio="none"${isBottom ? ' transform="translate(0 240) scale(1 -1)"' : ''}></image>
      <defs><path id="${curveId}" d="${curvePath}"></path></defs>
      <text class="games-home-ribbon-title"><textPath href="#${curveId}" xlink:href="#${curveId}" startOffset="50%" text-anchor="middle" textLength="580" lengthAdjust="spacingAndGlyphs" data-i18n="games.home.ribbonTitle">${escapeHTML(t('games.home.ribbonTitle'))}</textPath></text>
      <image class="games-home-ribbon-symbol" href="./assets/apps/game-center/ornaments/games-ornament-${leftOrnament}.svg" xlink:href="./assets/apps/game-center/ornaments/games-ornament-${leftOrnament}.svg" x="68" y="${ornamentY}" width="80" height="80" preserveAspectRatio="xMidYMid meet" transform="rotate(${leftRotation} 108 ${ornamentY + 40})"></image>
      <image class="games-home-ribbon-symbol" href="./assets/apps/game-center/ornaments/games-ornament-${rightOrnament}.svg" xlink:href="./assets/apps/game-center/ornaments/games-ornament-${rightOrnament}.svg" x="852" y="${ornamentY}" width="80" height="80" preserveAspectRatio="xMidYMid meet" transform="rotate(${rightRotation} 892 ${ornamentY + 40})"></image>
    </svg>
  </div>`;
}

function renderGamesHomeBanner(label, variant, translationKey=null){
  const dataI18n = translationKey ? ` data-i18n="${escapeHTML(translationKey)}"` : '';
  const isStat = variant === 'stat';
  const ribbon = isStat
    ? { asset:'games-ribbon-stat.svg', viewBox:'0 0 640 160', width:640, height:160, face:{ x:120, y:48, width:400, height:94 } }
    : { asset:'games-ribbon-button.svg', viewBox:'0 0 1280 160', width:1280, height:160, face:{ x:120, y:48, width:1040, height:94 } };
  const face = ribbon.face;
  return `<span class="games-home-banner games-home-banner--${variant}">
    <svg class="games-home-banner-art" viewBox="${ribbon.viewBox}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <image href="./assets/apps/game-center/textures/games-felt-gold.png" xlink:href="./assets/apps/game-center/textures/games-felt-gold.png" x="${face.x}" y="${face.y}" width="${face.width}" height="${face.height}" preserveAspectRatio="none"></image>
      <image href="./assets/apps/game-center/ribbons/${ribbon.asset}" xlink:href="./assets/apps/game-center/ribbons/${ribbon.asset}" x="0" y="0" width="${ribbon.width}" height="${ribbon.height}" preserveAspectRatio="none"></image>
    </svg>
    <span class="games-home-banner-text"${dataI18n}>${escapeHTML(label)}</span>
  </span>`;
}

function renderGamesHomeMarkup(){
  const home = getGamesHomeSnapshot();
  const leftGroupIndexes = [0,2,4];
  const rightGroupIndexes = [1,3,5];
  const leftGroups = leftGroupIndexes.map(index=>renderGamesHomeIconGroup(index,home.iconGroups[index])).join('');
  const rightGroups = rightGroupIndexes.map(index=>renderGamesHomeIconGroup(index,home.iconGroups[index])).join('');
  const lastName = home.lastPlayedId ? getGameNameForSort(home.lastPlayedId) : '';
  const lastIcon = home.lastPlayedId
    ? getThemedIconHtml({ ...getGameLibraryIconSpec(home.lastPlayedId), id:home.lastPlayedId }, escapeHTML(lastName), 28)
    : '';
  const lastTitleKey = home.lastPlayedId ? (getGameById(home.lastPlayedId)?.titleKey || '') : '';
  const lastButton = home.lastPlayedId
    ? `<button class="games-home-last-game" type="button" data-game-id="${escapeHTML(home.lastPlayedId)}" data-games-home-game><span class="games-home-last-icon" aria-hidden="true">${lastIcon}</span><span class="games-home-last-copy"><span data-i18n="games.home.lastPlayedPrefix">${escapeHTML(t('games.home.lastPlayedPrefix'))}</span>: <span${lastTitleKey ? ` data-i18n="${escapeHTML(lastTitleKey)}"` : ''}>${escapeHTML(lastName)}</span></span></button>`
    : `<div class="games-home-last-game games-home-last-game--empty" aria-live="polite" data-i18n="games.home.noHistory">${escapeHTML(t('games.home.noHistory'))}</div>`;

  return `<section class="games-home" data-games-home data-i18n-aria="games.page.home" aria-label="${escapeHTML(t('games.page.home'))}">
    <div class="games-home-composition">
      <aside class="games-home-side games-home-side--left" data-i18n-aria="games.home.decoration" aria-label="${escapeHTML(t('games.home.decoration'))}">${leftGroups}</aside>
      <div class="games-home-center">
        ${renderGamesHomeRibbon('top','knight','cards')}
        <section class="games-home-panel" data-i18n-aria="games.home.welcomeBack" aria-label="${escapeHTML(t('games.home.welcomeBack'))}">
          <svg class="games-home-panel-surface" viewBox="0 0 400 440" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <defs><clipPath id="games-home-panel-clip" clipPathUnits="userSpaceOnUse"><path d="M12 28 H72 V20 Q200 -6 328 20 V28 H388 Q392 28 392 32 V408 Q392 412 388 412 H328 V420 Q200 446 72 420 V412 H12 Q8 412 8 408 V32 Q8 28 12 28 Z"></path></clipPath></defs>
            <image href="./assets/apps/game-center/textures/games-felt-burgundy.png" x="0" y="0" width="400" height="440" preserveAspectRatio="xMidYMid slice" clip-path="url(#games-home-panel-clip)"></image>
            <image href="./assets/apps/game-center/frames/games-panel-frame.svg" x="0" y="0" width="400" height="440" preserveAspectRatio="none"></image>
          </svg>
          <div class="games-home-panel-content">
            <p class="games-home-welcome" data-i18n="games.home.welcomeBack">${escapeHTML(t('games.home.welcomeBack'))}</p>
            <h1 class="games-home-player">${escapeHTML(home.playerName)}</h1>
            <div class="games-home-stats" data-i18n-aria="games.home.stats" aria-label="${escapeHTML(t('games.home.stats'))}">
              <div class="games-home-stat">${renderGamesHomeBanner(home.gameIds.length,'stat')}<span data-i18n="games.home.games">${escapeHTML(t('games.home.games'))}</span></div>
              <div class="games-home-stat">${renderGamesHomeBanner(home.played,'stat')}<span data-i18n="games.home.played">${escapeHTML(t('games.home.played'))}</span></div>
              <div class="games-home-stat">${renderGamesHomeBanner(home.sessions,'stat')}<span data-i18n="games.home.sessions">${escapeHTML(t('games.home.sessions'))}</span></div>
            </div>
            ${lastButton}
            <button class="games-home-action" type="button" data-games-page="all-games">${renderGamesHomeBanner(t('games.home.browseAll'),'action','games.home.browseAll')}</button>
            <button class="games-home-action" type="button" data-games-page="recently-played">${renderGamesHomeBanner(t('games.home.recentlyPlayed'),'action','games.home.recentlyPlayed')}</button>
          </div>
        </section>
        ${renderGamesHomeRibbon('bottom','rocket','dice')}
      </div>
      <aside class="games-home-side games-home-side--right" data-i18n-aria="games.home.decoration" aria-label="${escapeHTML(t('games.home.decoration'))}">${rightGroups}</aside>
    </div>
  </section>`;
}

function isGameOnDesktop(gameId){
  const shortcut = getFsItem(`game-shortcut-${gameId}`);
  if(shortcut && isDesktopVisibleItem(shortcut)) return true;
  const item = getFsItem(gameId);
  return !!item && isDesktopVisibleItem(item) && (item.type === 'app' || item.type === 'virtual');
}

function addGameToDesktop(gameId){
  const game = getGameById(gameId);
  if(!game || isGameOnDesktop(gameId)) return;
  const shortcutId = `game-shortcut-${gameId}`;
  if(state.trash.has(shortcutId)){
    restoreFromTrash([shortcutId]);
    const restoredShortcut = getFsItem(shortcutId);
    if(restoredShortcut?.hiddenByDefault === true){
      restoredShortcut.hiddenByDefault = false;
      saveDesktopFs();
      renderIcons();
    }
    return;
  }
  const placed = getFreeIconPlacement(null, { x:0, y:0 }, null, [shortcutId]);
  upsertFsItem({
    id:shortcutId,
    type:'game-shortcut',
    gameId,
    name:getGameNameForSort(gameId),
    iconFile:getRegisteredGameIconFile(gameId),
    parentId:null,
    hiddenByDefault:false,
    x:placed.x,
    y:placed.y,
  }, { save:false, syncIconPos:false });
  saveDesktopFs();
  renderIcons();
}

function openGamesContextMenu(win, x, y, gameId=null){
  closeGamesContextMenu();
  const menu = document.createElement('div');
  menu.className = 'games-context-menu';
  menu.setAttribute('role', 'menu');
  const addItem = (action, label, check='', disabled=false)=>`
    <button class="games-context-item${disabled ? ' disabled' : ''}" type="button" role="menuitem" data-games-context-action="${action}" ${disabled ? 'disabled' : ''}>
      <span class="games-context-check" aria-hidden="true">${check}</span><span>${label}</span>
    </button>`;
  menu.innerHTML = [
    addItem('refresh', t('games.context.refresh')),
    gameId ? '<div class="games-context-separator"></div>' : '',
    gameId ? addItem('favorite', t(isGameFavorite(gameId) ? 'games.context.removeFavorite' : 'games.context.addFavorite')) : '',
    gameId ? addItem('desktop', t('games.context.addDesktop'), '', isGameOnDesktop(gameId)) : '',
    '<div class="games-context-separator"></div>',
    addItem('grid', t('games.context.grid'), state.games.layout === 'grid' ? '✓' : ''),
  ].filter(Boolean).join('');
  document.body.appendChild(menu);
  activeGamesContextMenu = menu;
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${clamp(x, 6, Math.max(6, window.innerWidth - rect.width - 6))}px`;
  menu.style.top = `${clamp(y, 6, Math.max(6, window.innerHeight - rect.height - 6))}px`;
  const onAction = e=>{
    const button = e.target.closest('[data-games-context-action]');
    if(!button || button.disabled) return;
    const action = button.dataset.gamesContextAction;
    closeGamesContextMenu();
    if(action === 'refresh'){
      if(state.games.view === 'list') renderGamesWindow();
    } else if(action === 'favorite' && gameId){
      toggleGameFavorite(gameId);
      renderGamesWindow();
    } else if(action === 'desktop' && gameId){
      addGameToDesktop(gameId);
    } else if(action === 'grid'){
      state.games.layout = state.games.layout === 'grid' ? 'list' : 'grid';
      saveGamesLayout();
      renderGamesWindow();
    }
  };
  const onOutside = e=>{ if(!menu.contains(e.target)) closeGamesContextMenu(); };
  const onKey = e=>{ if(e.key === 'Escape') closeGamesContextMenu(); };
  menu.addEventListener('click', onAction);
  window.addEventListener('pointerdown', onOutside, true);
  window.addEventListener('keydown', onKey, true);
  activeGamesContextCleanup = ()=>{
    window.removeEventListener('pointerdown', onOutside, true);
    window.removeEventListener('keydown', onKey, true);
  };
}

function renderGamesWindow({ fitWindow=true }={}){
  if(!document.documentElement.dataset.gameFullscreenStateBound){
    document.documentElement.dataset.gameFullscreenStateBound = '1';
    document.addEventListener('fullscreenchange', ()=>{
      const nativeShell = document.fullscreenElement?.classList.contains('doom-shell') ? document.fullscreenElement : null;
      const fallbackShell = document.body.classList.contains('game-mobile-fullscreen')
        ? document.querySelector('#win_games .doom-shell')
        : null;
      const activeShell = nativeShell || fallbackShell;
      document.querySelectorAll('[data-game-fullscreen]').forEach(button=>{
        const isActive = !!activeShell && button.closest('.doom-shell') === activeShell;
        button.textContent = t(isActive ? 'games.fullscreen.exit' : 'games.fullscreen');
        button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      if(!activeShell) unlockGameOrientation();
    });
  }
  const win = document.getElementById('win_games');
  if(!win) return;
  closeGamesContextMenu();
  if(getGameRuntime(state.games.view)?.type === 'standalone' || getGameRuntime(state.games.view)?.windowShell){
    // Independent game windows do not render inside the Games library.
    state.games.view = 'list';
    state.games.selectedId = null;
  }
  if(!win.dataset.ctxGuard){
    win.addEventListener('contextmenu', (e)=>{
      e.preventDefault();
      e.stopPropagation();
      if(state.games.view !== 'list') return;
      const card = e.target.closest('[data-game-id]');
      openGamesContextMenu(win, e.clientX, e.clientY, card ? card.dataset.gameId : null);
    });
    win.dataset.ctxGuard = '1';
  }
  if(!win.dataset.navigationBound){
    win.addEventListener('click', e=>{
      const pageButton = e.target.closest('[data-games-page]');
      if(pageButton && win.contains(pageButton)){
        const previousPage = state.games.page;
        navigateGamesToPage(pageButton.dataset.gamesPage);
        if(previousPage !== state.games.page) playSfx('tabChange');
        renderGamesWindow();
        return;
      }
      const historyButton = e.target.closest('[data-games-history]');
      if(historyButton && win.contains(historyButton) && navigateGamesHistory(historyButton.dataset.gamesHistory === 'back' ? -1 : 1)){
        playSfx('tabChange');
        renderGamesWindow();
      }
    });
    win.addEventListener('pointerdown',e=>{
      if(e.pointerType !== 'mouse') return;
      const tab = e.target.closest('.games-nav-tab');
      if(tab && win.contains(tab)) tab.closest('.games-segment-control')?.classList.add('games-pointer-focus');
    },true);
    win.addEventListener('keydown',e=>{
      win.querySelectorAll('.games-segment-control.games-pointer-focus').forEach(segment=>segment.classList.remove('games-pointer-focus'));
    },true);
    win.querySelector('[data-games-search]')?.addEventListener('input', e=>{
      state.games.searchQuery = e.currentTarget.value;
      if(state.games.view === 'list') renderGamesWindow({ fitWindow:false });
    });
    win.dataset.navigationBound = '1';
  }
  const content = win.querySelector('.content');
  if(!content) return;
  win._gamesLibraryResizeObserver?.disconnect();
  win._gamesLibraryResizeObserver = null;
  if(!GAMES_PAGE_IDS.includes(state.games.page)) state.games.page = 'home';
  content.innerHTML = CONTENT.games();
  content.dataset.fitKey = `games:${state.games.view}:${state.games.view === 'list' ? state.games.page : ''}:${state.games.searchQuery ? 'search' : 'browse'}`;
  content.dataset.gamesView = state.games.view;
  content.dataset.gamesPage = state.games.page;
  delete content.dataset.fitMinW;
  delete content.dataset.fitMinH;
  delete content.dataset.fitMaxW;
  delete content.dataset.fitMaxH;
  if(state.games.view === 'list'){
    content.dataset.fitMinW = state.isMobile ? '280' : '1140';
    content.dataset.fitMinH = state.isMobile ? '98' : '710';
  }
  applyI18nTo(win);
  updateGamesLibraryI18n(win);
  syncGamesLibraryGrid(win);
  bindGamesLibraryScrollBehavior(win);
  updateGamesNavigationControls(win);
  const sourceGame = getGameById(state.games.view)?.game?.credits;
  if(sourceGame?.sourceLabel === 'Cinevo'){
    const openLink = document.createElement('a');
    openLink.className = 'btn bevel doom-open-link game-source-link';
    openLink.href = sourceGame.sourceUrl;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    const openLabel = t('games.openOnCinevo');
    openLink.textContent = openLabel;
    openLink.setAttribute('aria-label', `${openLabel}: ${getGameNameForSort(state.games.view)}`);
    win.querySelector('.game-player-actions')?.append(openLink);
  }
  win._gameAudioApply = null;
  bindGameAudioControls(win);
  win.querySelector('[data-game-credits]')?.addEventListener('click', e=>{
    e.preventDefault();
    openGameCredits(e.currentTarget.dataset.gameCredits);
  });
  win.querySelector('[data-game-fullscreen]')?.addEventListener('click', async e=>{
    const button = e.currentTarget;
    const player = e.currentTarget.closest('.doom-shell');
    if(!player) return;
    const fallbackActive = document.body.classList.contains('game-mobile-fullscreen');
    if(document.fullscreenElement === player || fallbackActive){
      document.body.classList.remove('game-mobile-fullscreen');
      button.textContent = t('games.fullscreen');
      button.setAttribute('aria-pressed', 'false');
      if(document.fullscreenElement === player){
        try{ await document.exitFullscreen(); }catch{}
      }
      unlockGameOrientation();
      return;
    }

    let enteredNativeFullscreen = false;
    if(typeof player.requestFullscreen === 'function' && !document.fullscreenElement){
      try{
        await player.requestFullscreen({ navigationUI:'hide' });
        enteredNativeFullscreen = document.fullscreenElement === player;
      }catch{}
    }
    if(isMobileGameMode()){
      if(!enteredNativeFullscreen){
        document.body.classList.add('game-mobile-fullscreen');
        button.textContent = t('games.fullscreen.exit');
        button.setAttribute('aria-pressed', 'true');
      }
      await lockGameOrientationPortrait();
    }
  });
  const runtime = getGameRuntime(state.games.view);
  const mobileGameView = !!runtime?.mobileFullscreen && isMobileGameMode();
  if(runtime?.mobileFullscreen){
    enterMobileFullscreen(state.games.view, win);
  } else {
    win.classList.remove('mobile-game');
  }

  if(state.games.view === 'list'){
    win.querySelectorAll('[data-games-home-game]').forEach(item=>{
      item.addEventListener('click',e=>{
        e.stopPropagation();
        openGameFromHub(item.dataset.gameId);
      });
    });
    const items = Array.from(win.querySelectorAll('[data-game-id]:not([data-games-home-game])'));
    if(items.length && (!state.games.selectedId || !items.some(item => item.dataset.gameId === state.games.selectedId))){
      state.games.selectedId = items[0].dataset.gameId;
    }
    win.querySelectorAll('[data-game-items-group]').forEach(listEl=>{
      const layout = state.games.layout === 'list' ? 'games-list' : 'games-grid';
      listEl.className = `games-items-group ${layout}` + (state.games.layout === 'grid' && state.games.bigIcons ? ' games-big' : '');
    });

    items.forEach(item => {
      const id = item.dataset.gameId;
      item.classList.toggle('selected', state.games.selectedId === id);
      item.addEventListener('click', (e)=>{
        e.stopPropagation();
        if(item.dataset.dragged === '1'){
          delete item.dataset.dragged;
          return;
        }
        openGameFromHub(id);
      });
      makeGameItemDraggable(item, id);
    });
    if(fitWindow && !mobileGameView && !(state.isMobile && state.games.view === 'list')) smartFitWindow(win, 'tabChange');
    return;
  }

  if(!runtime || runtime.type === 'standalone'){
    state.games.view = 'list';
    state.games.selectedId = null;
    renderGamesWindow({ fitWindow:false });
    return;
  }
  content.dataset.fitMinW = String(state.isMobile ? (runtime.mobileMinWidth || runtime.minWidth || 320) : (runtime.minWidth || 640));
  content.dataset.fitMinH = String(state.isMobile ? (runtime.mobileMinHeight || runtime.minHeight || 360) : (runtime.minHeight || 480));
  const backButton = win.querySelector('[data-games-action="back"]');
  if(backButton) backButton.addEventListener('click', backToGamesHub);
  if(typeof runtime.initialize === 'function'){
    runtime.initialize(win);
  }
  if(runtime.mobileDock) mountMobileGameDock(runtime.mobileDock, win);
  if(runtime.capabilities?.touchControls === true){
    const touchControlsButton = win.querySelector('[data-doom-touch-controls]');
    const frame = win.querySelector(`.${runtime.frameClass || 'doom-player-frame'}`);
    if(touchControlsButton && frame){
      const sendTouchControlsState = enabled=>{
        if(frame.contentWindow) frame.contentWindow.postMessage({ type:runtime.touchControlsMessage || 'bliss-doom-touch-controls', enabled }, window.location.origin);
      };
      touchControlsButton.addEventListener('click', ()=>{
        const enabled = touchControlsButton.getAttribute('aria-pressed') !== 'true';
        touchControlsButton.setAttribute('aria-pressed', String(enabled));
        sendTouchControlsState(enabled);
      });
      frame.addEventListener('load', ()=>sendTouchControlsState(touchControlsButton.getAttribute('aria-pressed') === 'true'), { once:true });
    }
  }
  if(!mobileGameView && runtime.fitOnOpen){
    const wstate = state.windows.get('games');
    const prevUserSized = wstate ? wstate.userSized : false;
    if(wstate) wstate.userSized = false;
    smartFitWindow(win, 'tabChange').finally(()=>{ if(wstate) wstate.userSized = prevUserSized; });
  } else if(!mobileGameView){
    smartFitWindow(win, 'tabChange');
  }
}

function initGamesWindow(){
  if(state.games.view === 'list'){
    state.games.page = 'home';
    state.games.pageHistory = ['home'];
    state.games.pageHistoryIndex = 0;
    state.games.searchQuery = '';
  }
  renderGamesWindow();
}

function getRegisteredGames(){
  return Array.isArray(APPS) ? APPS.filter(app=>app?.category === 'game' && app.game?.enabled !== false && app.enabled !== false) : [];
}

function getGameById(id){
  return getRegisteredGames().find(app=>app.id === id) || null;
}

function getGameRuntime(id){
  return getGameById(id)?.game?.runtime || null;
}

function getRegisteredGameIconFile(id, themeChoice){
  const app = getGameById(id);
  const icons = app?.game?.icons || {};
  const theme = themeChoice || (
    typeof getCurrentOsThemeChoice === 'function'
      ? getCurrentOsThemeChoice()
      : (state.settings.theme || 'bliss98')
  );
  return icons[theme] || icons.default || './assets/shared/icons/games.png';
}

function getGameRegistryDiagnostics(){
  const errors = [];
  const seen = new Set();
  const appIds = new Set();
  const gameTypes = new Set(['iframe','flash','custom','standalone']);
  const knownCapabilities = new Set(['pause','audio','fullscreen','touchControls','mobileControls','credits']);
  const standardToolbarActions = new Set(['audio','fullscreen','touchControls','credits']);
  const checkTranslationKey = (key, source)=>{
    if(typeof key !== 'string' || !key) return;
    Object.entries(typeof I18N === 'object' ? I18N : {}).forEach(([locale, dictionary])=>{
      if(typeof dictionary?.[key] !== 'string') errors.push(`Missing ${locale} translation ${key} (${source})`);
    });
  };
  (Array.isArray(APPS) ? APPS : []).forEach(app=>{
    if(!app?.id || appIds.has(app.id)) errors.push(`Duplicate or missing app ID: ${app?.id || '(empty)'}`);
    appIds.add(app?.id);
    if(app?.category !== 'game') return;
    if(!app.id || seen.has(app.id)) errors.push(`Duplicate or missing game ID: ${app.id || '(empty)'}`);
    seen.add(app.id);
    if(!app.titleKey) errors.push(`Missing titleKey: ${app.id}`);
    else checkTranslationKey(app.titleKey, `${app.id}.titleKey`);
    const runtime = app.game?.runtime;
    const capabilities = runtime?.capabilities || {};
    if(!runtime?.type || !gameTypes.has(runtime.type)) errors.push(`Unsupported or missing runtime type: ${app.id}`);
    if(runtime?.type === 'iframe' && !runtime.url) errors.push(`Missing iframe URL: ${app.id}`);
    Object.entries(capabilities).forEach(([capability, enabled])=>{
      if(!knownCapabilities.has(capability)) errors.push(`Unknown runtime capability ${capability}: ${app.id}`);
      if(typeof enabled !== 'boolean') errors.push(`Runtime capability ${capability} must be boolean: ${app.id}`);
    });
    ['audio','audioFrame','fullscreen','touchControls','credits'].forEach(legacyFlag=>{
      if(Object.prototype.hasOwnProperty.call(runtime || {}, legacyFlag)) errors.push(`Remove legacy runtime.${legacyFlag}; declare it in runtime.capabilities: ${app.id}`);
    });
    if(capabilities.audio === true && !['iframe','flash','custom'].includes(runtime?.type)) errors.push(`Audio capability is not supported by runtime type ${runtime?.type}: ${app.id}`);
    if(capabilities.audio === true && runtime?.type === 'iframe' && !(runtime.communication?.volumeMethod || runtime.communication?.messageTypes?.audio)){
      errors.push(`Iframe audio capability has no volume method or audio message contract: ${app.id}`);
    }
    if(capabilities.touchControls === true && runtime?.type === 'iframe' && !runtime.communication?.messageTypes?.touchControls){
      errors.push(`Iframe touch-controls capability has no message contract: ${app.id}`);
    }
    if(capabilities.credits === true && !app.game?.credits) errors.push(`Credits capability has no game.credits metadata: ${app.id}`);
    if(capabilities.fullscreen === true && runtime?.type === 'iframe' && !/\bfullscreen\b/i.test(runtime.allow || '')){
      errors.push(`Iframe fullscreen capability is missing fullscreen permission in runtime.allow: ${app.id}`);
    }
    checkTranslationKey(runtime?.creditsKey, `${app.id}.runtime.creditsKey`);
    checkTranslationKey(runtime?.touchControlsKey, `${app.id}.runtime.touchControlsKey`);
    if(Array.isArray(runtime?.toolbarActions)){
      const actionIds = new Set();
      runtime.toolbarActions.forEach(action=>{
        const actionId = typeof action === 'string' ? action : action?.id;
        if(!actionId || actionIds.has(actionId)) errors.push(`Missing or duplicate toolbar action: ${app.id}/${actionId || '(empty)'}`);
        actionIds.add(actionId);
        if(typeof action === 'string' && knownCapabilities.has(action) && capabilities[action] !== true){
          errors.push(`Toolbar action ${action} has no matching runtime capability: ${app.id}`);
        }
        if(typeof action === 'string' && !standardToolbarActions.has(action)) errors.push(`Unsupported standard toolbar action ${action}: ${app.id}`);
        if(action && typeof action === 'object'){
          if(typeof action.labelKey !== 'string' || !action.labelKey) errors.push(`Custom toolbar action is missing labelKey: ${app.id}/${actionId || '(empty)'}`);
          else checkTranslationKey(action.labelKey, `${app.id}.toolbarActions.${actionId}`);
          if(runtime.type !== 'custom' || !runtime.windowShell) errors.push(`Custom toolbar actions require a window-shell custom runtime: ${app.id}/${actionId || '(empty)'}`);
        }
      });
    }
    if(runtime?.type === 'flash'){
      const ratio = Number(runtime.aspectRatio);
      const dimensionsAreValid = Number(runtime.nativeWidth) > 0 && Number(runtime.nativeHeight) > 0;
      if(!runtime.asset || !runtime.windowShell || runtime.renderer !== 'ruffle') errors.push(`Incomplete windowed Ruffle runtime configuration: ${app.id}`);
      if(!dimensionsAreValid || !Number.isFinite(ratio) || Math.abs(ratio - Number(runtime.nativeWidth) / Number(runtime.nativeHeight)) > 0.001){
        errors.push(`Invalid native dimensions or aspect ratio for Ruffle runtime: ${app.id}`);
      }
      if(typeof runtime.renderMarkup !== 'function' || typeof runtime.mount !== 'function') errors.push(`Missing shared Ruffle runtime adapter: ${app.id}`);
    }
    if(runtime?.type === 'custom' && typeof runtime.renderMarkup !== 'function') errors.push(`Missing custom game renderer: ${app.id}`);
    if(runtime?.windowShell && typeof runtime.mount !== 'function') errors.push(`Missing windowed game runtime mount: ${app.id}`);
    if(runtime?.windowShell && typeof runtime.renderMarkup !== 'function') errors.push(`Missing windowed game content renderer: ${app.id}`);
    if(runtime?.type === 'standalone' && typeof runtime.windowInit !== 'function') errors.push(`Missing standalone window initializer: ${app.id}`);
    if(runtime?.type === 'standalone' && typeof CONTENT?.[app.id] !== 'function') errors.push(`Missing standalone content renderer: ${app.id}`);
    if(!app.game?.icons?.default) errors.push(`Missing default icon: ${app.id}`);
  });
  return errors;
}

const GAMES_PLAY_STATS_KEY = 'bliss98_games_play_stats_v1';

function getLegacyGamesPlayStatsStorageKey(userName=state.user){
  const user = String(userName || '').trim().normalize('NFKC').toLocaleLowerCase('en-US').slice(0, 80);
  return `${GAMES_PLAY_STATS_KEY}:${encodeURIComponent(user || 'default')}`;
}

function getGamesPlayStatsStorageKey(){
  const profileId = state.userProfile && String(state.userProfile.id || '').trim();
  return profileId
    ? `${GAMES_PLAY_STATS_KEY}:profile:${encodeURIComponent(profileId)}`
    : getLegacyGamesPlayStatsStorageKey();
}

function parseGamesPlayStats(raw){
  try{
    const parsed = JSON.parse(raw || '{}');
    if(!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const stats = {};
    Object.entries(parsed).forEach(([id, entry])=>{
      if(!entry || typeof entry !== 'object') return;
      const count = Math.max(0, Math.floor(Number(entry.count) || 0));
      const lastPlayedAt = typeof entry.lastPlayedAt === 'string' && Number.isFinite(Date.parse(entry.lastPlayedAt))
        ? entry.lastPlayedAt
        : null;
      if(count > 0) stats[id] = { count, lastPlayedAt };
    });
    return stats;
  } catch {
    return null;
  }
}

function getGamesPlayStats(){
  try{
    const storageKey = getGamesPlayStatsStorageKey();
    const currentRaw = safeStorage.getItem(storageKey);
    if(currentRaw !== null) return parseGamesPlayStats(currentRaw) || {};

    const profileName = state.userProfile?.displayName ?? state.user;
    const legacyKey = getLegacyGamesPlayStatsStorageKey(profileName);
    const legacyRaw = safeStorage.getItem(legacyKey);
    if(legacyRaw === null) return {};
    const legacyStats = parseGamesPlayStats(legacyRaw);
    if(!legacyStats) return {};

    // Copy into the stable profile namespace; keep the old key as a recovery source.
    if(state.userProfile?.id){
      safeStorage.setItem(storageKey, JSON.stringify(legacyStats));
    }
    return legacyStats;
  } catch {
    return {};
  }
}

function recordGameLaunch(gameId){
  if(!gameId || !getGamesHubIds().includes(gameId)) return false;
  const stats = getGamesPlayStats();
  const previous = stats[gameId];
  stats[gameId] = {
    count: Math.max(0, Math.floor(Number(previous?.count) || 0)) + 1,
    lastPlayedAt: new Date().toISOString(),
  };
  try{
    safeStorage.setItem(getGamesPlayStatsStorageKey(), JSON.stringify(stats));
  } catch {
    return false;
  }
  try{
    const gamesWindow = document.getElementById('win_games');
    if(gamesWindow && state.windows.has('games') && state.games.view === 'list'){
      if(state.games.page === 'top-games' || state.games.page === 'recently-played') renderGamesWindow({ fitWindow:false });
      else if(state.games.page === 'home' && !state.games.searchQuery) renderGamesWindow({ fitWindow:false });
      else updateGamesLibraryI18n(gamesWindow);
    }
  } catch {}
  return true;
}

function formatGamePlayCount(count){
  const normalized = Math.max(0, Math.floor(Number(count) || 0));
  if(normalized === 1) return t('games.library.playedOnce');
  return t('games.library.playedTimes').replace('{count}', String(normalized));
}

function formatGamePlayDate(value){
  const date = new Date(value);
  if(!Number.isFinite(date.getTime())) return '';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayDelta = Math.round((startOfToday.getTime() - startOfDate.getTime()) / 86400000);
  if(dayDelta === 0) return t('games.library.today');
  if(dayDelta === 1) return t('games.library.yesterday');
  const locale = state.lang === 'pt' ? 'pt-BR' : 'en-US';
  return new Intl.DateTimeFormat(locale, { month:'long', day:'numeric', year:'numeric' }).format(date);
}

function getGameNameForSort(id){
  const app = getGameById(id);
  return app ? t(app.titleKey) : String(id || '');
}

function getGameLibraryIconSpec(id){
  const app = getGameById(id);
  if(app) return app;
  const shortcut = getFsItem(`game-shortcut-${id}`);
  return { id, icon:'game', iconFile:shortcut?.iconFile || './assets/shared/icons/games.png' };
}

function refreshOpenGamesThemeIcons(){
  const win = document.getElementById('win_games');
  if(!win || !state.windows.has('games')) return 0;
  let refreshed = 0;
  win.querySelectorAll('img[data-app-id]').forEach(currentIcon=>{
    const gameId = currentIcon.dataset.appId;
    if(!getGameById(gameId)) return;
    const game = getGameLibraryIconSpec(gameId);
    const label = currentIcon.alt || getGameNameForSort(gameId);
    const size = Number(currentIcon.getAttribute('width')) || 64;
    const template = document.createElement('template');
    template.innerHTML = getThemedIconHtml({ ...game, id:gameId, icon:'game' }, label, size);
    const nextIcon = template.content.firstElementChild;
    if(!nextIcon) return;
    const iconAttributes = ['class','src','data-fallback-src','data-app-id','width','height','alt','style'];
    if(iconAttributes.every(attribute=>currentIcon.getAttribute(attribute) === nextIcon.getAttribute(attribute))) return;
    currentIcon.replaceWith(nextIcon);
    refreshed++;
  });
  return refreshed;
}

function sortGameIdsAlphabetically(ids){
  const locale = state.lang === 'pt' ? 'pt-BR' : 'en';
  return (Array.isArray(ids) ? ids : []).slice().sort((a, b)=>
    getGameNameForSort(a).localeCompare(getGameNameForSort(b), locale, { sensitivity:'base', numeric:true })
  );
}

function getGamesHubIds(){
  return Array.from(new Set(getRegisteredGames().map(app=>app.id)));
}

// Keep source notes beside the game IDs for this in-app credits window.
function openGameCredits(gameId){
  const info = getGameById(gameId)?.game?.credits;
  if(!info) return null;
  const links = [{ url:info.sourceUrl, label:info.sourceLabel }].concat(info.extraLinks || []);
  return createGameFloatingDialog({
    key:'credits\u0000' + gameId,
    type:'credits',
    title:t('games.credits.title') + ' — ' + getGameNameForSort(gameId),
    role:'dialog',
    showCloseButton:true,
    buildContent(content, descriptionId){
      const description = document.createElement('p');
      description.id = descriptionId;
      description.className = 'bliss-game-credits-description';
      description.textContent = t(info.descriptionKey);
      const linksRow = document.createElement('p');
      linksRow.className = 'bliss-game-credits-links';
      links.forEach(link=>{
        try{
          const url = new URL(String(link?.url || ''), window.location.href);
          if(url.protocol !== 'https:' && url.protocol !== 'http:') return;
          if(linksRow.childNodes.length) linksRow.append(document.createTextNode(' · '));
          const anchor = document.createElement('a');
          anchor.href = url.href;
          anchor.target = '_blank';
          anchor.rel = 'noopener noreferrer';
          anchor.textContent = String(link.label || url.hostname);
          linksRow.append(anchor);
        } catch {}
      });
      content.append(description, linksRow);
    },
    actions:[{ label:t('common.ok'), primary:true }],
  });
}
function getFirstGameId(){
  return sortGameIdsAlphabetically(getGamesHubIds())[0] || null;
}

const MOBILE_GAME_DEBUG = new URLSearchParams(window.location.search).get('mobile') === '1';
const MOBILE_GAME_MQ = window.matchMedia('(max-width: 520px)');
const MOBILE_GAME_COARSE = window.matchMedia('(pointer: coarse)');
const MOBILE_TOUCH_PRIORITY_WINDOW_MS = 320;
function lockGameOrientationPortrait(){
  const orientation = window.screen && window.screen.orientation;
  if(!orientation || typeof orientation.lock !== 'function') return Promise.resolve(false);
  return orientation.lock('portrait').then(()=>true).catch(()=>false);
}
function unlockGameOrientation(){
  const orientation = window.screen && window.screen.orientation;
  if(orientation && typeof orientation.unlock === 'function'){
    try{ orientation.unlock(); }catch{}
  }
}
const mobileOverlayResetters = new Set();
let mobileOverlayCleanupBound = false;
const mobileTouchPointers = new Set();
let mobileTouchPriorityUntil = 0;

function isMobileGameMode(){
  return MOBILE_GAME_DEBUG || MOBILE_GAME_MQ.matches || MOBILE_GAME_COARSE.matches;
}

function markMobileTouchPointerDown(pointerId, pointerType){
  if(!Number.isFinite(pointerId)) return;
  if(pointerType !== 'touch' && pointerType !== 'pen') return;
  mobileTouchPointers.add(pointerId);
  mobileTouchPriorityUntil = performance.now() + MOBILE_TOUCH_PRIORITY_WINDOW_MS;
}

function markMobileTouchPointerUp(pointerId){
  if(!Number.isFinite(pointerId)) return;
  if(mobileTouchPointers.delete(pointerId)){
    mobileTouchPriorityUntil = performance.now() + MOBILE_TOUCH_PRIORITY_WINDOW_MS;
  }
}

function isMobileTouchPriorityActive(){
  return mobileTouchPointers.size > 0 || performance.now() < mobileTouchPriorityUntil;
}

function registerMobileOverlayResetter(fn){
  if(typeof fn !== 'function') return ()=>{};
  mobileOverlayResetters.add(fn);
  if(!mobileOverlayCleanupBound){
    mobileOverlayCleanupBound = true;
    const flush = ()=>{
      mobileOverlayResetters.forEach(resetFn => {
        try{ resetFn(); } catch {}
      });
      mobileTouchPointers.clear();
      mobileTouchPriorityUntil = 0;
    };
    window.addEventListener('blur', flush);
    document.addEventListener('visibilitychange', ()=>{
      if(document.visibilityState !== 'visible') flush();
    });
  }
  return ()=>mobileOverlayResetters.delete(fn);
}

function enterMobileFullscreen(gameId, winEl){
  if(!winEl) return;
  const mobile = isMobileGameMode();
  winEl.classList.toggle('mobile-game', mobile);
  if(!mobile) return;

  const area = $('#desktopArea').getBoundingClientRect();
  const margin = 0;
  const newW = Math.max(240, Math.floor(area.width - margin * 2));
  const newH = Math.max(200, Math.floor(area.height - margin * 2));
  winEl.style.left = `${margin}px`;
  winEl.style.top = `${margin}px`;
  winEl.style.width = `${newW}px`;
  winEl.style.height = `${newH}px`;

  const winId = winEl.id ? winEl.id.replace(/^win_/, '') : 'games';
  const w = state.windows.get(winId);
  if(w){
    w.left = margin;
    w.top = margin;
    w.width = newW;
    w.height = newH;
  }
}

const mobileFullscreenArmedTargets = new WeakSet();
function armMobileFullscreen(targetEl){
  if(!targetEl || mobileFullscreenArmedTargets.has(targetEl)) return;
  mobileFullscreenArmedTargets.add(targetEl);
  const handler = ()=>{
    mobileFullscreenArmedTargets.delete(targetEl);
    if(document.fullscreenElement){
      return;
    }
    if(targetEl.requestFullscreen){
      targetEl.requestFullscreen().catch(()=>{});
    }
  };
  targetEl.addEventListener('pointerdown', handler, { once:true });
}

const PS1_SVG_ICONS = {
  arrow: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 6 18.4 14.5H5.6Z" fill="currentColor"/></svg>`,
  triangle: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4 20 19H4Z" fill="none" stroke="#2fb35a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`,
  circle: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7.9" fill="none" stroke="#d93f5f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`,
  cross: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" fill="none" stroke="#2b78ff" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`,
  square: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.2" y="6.2" width="11.6" height="11.6" rx="1.5" fill="none" stroke="#7c4fd2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`,
};

function mountMobileGameDock(gameId, winEl){
  if(!winEl) return;
  const mobile = isMobileGameMode();
  const container = winEl.querySelector('.content');
  if(!container) return;
  let dock = container.querySelector(`.ps1-dock[data-game="${gameId}"]`);
  if(!mobile){
    unmountMobileGameDock(gameId, winEl);
    return;
  }
  if(!dock){
    dock = document.createElement('div');
    dock.className = 'ps1-dock';
    dock.dataset.game = gameId;
    dock.dataset.mode = state.mobileControlsMode;
    dock.innerHTML = `
      <div class="ps1-dock-body">
        <div class="ps1-brand">BLISS</div>
        <div class="ps1-dpad" data-mobile-dpad>
          <div class="ps1-dpad-cross" aria-hidden="true"></div>
          <button class="ps1-dpad-corner ne ps1-pressable" type="button" data-mobile-action="ne" data-i18n-aria="aria.mobile.controls.upRight" aria-label="${t('aria.mobile.controls.upRight')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-corner se ps1-pressable" type="button" data-mobile-action="se" data-i18n-aria="aria.mobile.controls.downRight" aria-label="${t('aria.mobile.controls.downRight')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-corner sw ps1-pressable" type="button" data-mobile-action="sw" data-i18n-aria="aria.mobile.controls.downLeft" aria-label="${t('aria.mobile.controls.downLeft')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-corner nw ps1-pressable" type="button" data-mobile-action="nw" data-i18n-aria="aria.mobile.controls.upLeft" aria-label="${t('aria.mobile.controls.upLeft')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-btn up ps1-pressable" type="button" data-mobile-action="up" data-i18n-aria="aria.mobile.controls.up" aria-label="${t('aria.mobile.controls.up')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-btn down ps1-pressable" type="button" data-mobile-action="down" data-i18n-aria="aria.mobile.controls.down" aria-label="${t('aria.mobile.controls.down')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-btn left ps1-pressable" type="button" data-mobile-action="left" data-i18n-aria="aria.mobile.controls.left" aria-label="${t('aria.mobile.controls.left')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
          <button class="ps1-dpad-btn right ps1-pressable" type="button" data-mobile-action="right" data-i18n-aria="aria.mobile.controls.right" aria-label="${t('aria.mobile.controls.right')}"><span class="ps1-icon ps1-icon-arrow">${PS1_SVG_ICONS.arrow}</span></button>
        </div>
        <div class="ps1-stick" data-mobile-stick="left" data-i18n-aria="aria.mobile.controls.joystick" aria-label="${t('aria.mobile.controls.joystick')}">
          <div class="ps1-stick-knob"></div>
        </div>
        <div class="ps1-face">
          <button class="ps1-face-btn triangle ps1-pressable" type="button" data-mobile-action="trick2" data-i18n-aria="skate.action.trick2" aria-label="${t('skate.action.trick2')}"><span class="ps1-icon ps1-icon-shape">${PS1_SVG_ICONS.triangle}</span></button>
          <button class="ps1-face-btn circle ps1-pressable" type="button" data-mobile-action="trick3" data-i18n-aria="skate.action.trick3" aria-label="${t('skate.action.trick3')}"><span class="ps1-icon ps1-icon-shape">${PS1_SVG_ICONS.circle}</span></button>
          <button class="ps1-face-btn cross ps1-pressable" type="button" data-mobile-action="jump" data-i18n-aria="skate.action.jump" aria-label="${t('skate.action.jump')}"><span class="ps1-icon ps1-icon-shape">${PS1_SVG_ICONS.cross}</span></button>
          <button class="ps1-face-btn square ps1-pressable" type="button" data-mobile-action="trick1" data-i18n-aria="skate.action.trick1" aria-label="${t('skate.action.trick1')}"><span class="ps1-icon ps1-icon-shape">${PS1_SVG_ICONS.square}</span></button>
        </div>
        <div class="ps1-analog">
          <button class="ps1-analog-btn ps1-pressable" type="button" data-mobile-action="analog" data-i18n="mobile.controls.analog" data-i18n-aria="aria.mobile.controls.analog" aria-label="${t('aria.mobile.controls.analog')}" aria-pressed="${state.mobileControlsMode === 'analog' ? 'true' : 'false'}">${t('mobile.controls.analog')}</button>
          <span class="ps1-analog-led-rect"></span>
        </div>
        <div class="ps1-center">
          <button class="ps1-center-btn select ps1-pressable" type="button" data-mobile-action="select" data-i18n="mobile.controls.select" data-i18n-aria="aria.mobile.controls.select" aria-label="${t('aria.mobile.controls.select')}">${t('mobile.controls.select')}</button>
          <button class="ps1-center-btn start ps1-pressable" type="button" data-mobile-action="start" data-i18n="mobile.controls.start" data-i18n-aria="aria.mobile.controls.start" aria-label="${t('aria.mobile.controls.start')}">${t('mobile.controls.start')}</button>
        </div>
      </div>
    `;
    container.appendChild(dock);
  }
  applyI18nTo(dock);
  const analogBtn = dock.querySelector('.ps1-analog-btn');
  if(analogBtn) analogBtn.setAttribute('aria-pressed', state.mobileControlsMode === 'analog' ? 'true' : 'false');
  armMobileFullscreen(container);
  if(dock.dataset.bound !== '1'){
    dock.mobileControlsCleanup = bindMobileOverlay(gameId, dock);
    dock.dataset.bound = '1';
  }
}

function unmountMobileGameDock(gameId, winEl){
  const dock = winEl?.querySelector(`.ps1-dock[data-game="${gameId}"]`);
  if(!dock) return;
  if(typeof dock.mobileControlsCleanup === 'function'){
    dock.mobileControlsCleanup();
    dock.mobileControlsCleanup = null;
  }
  dock.remove();
}

function bindMobileOverlay(gameId, overlay){
  const pointerActions = new Map();
  const pointerOwners = new Map();
  let resetStickInput = ()=>{};

  function countAction(action){
    let total = 0;
    pointerActions.forEach(active => {
      if(active === action) total += 1;
    });
    return total;
  }

  function syncDopeSkateMobileHoldState(){
    if(gameId !== 'dope-skate') return;
    const leftHeld = state.mobileControlsMode === 'dpad' && countAction('left') > 0;
    const rightHeld = state.mobileControlsMode === 'dpad' && countAction('right') > 0;
    const jumpHeld = countAction('jump') > 0;
    dopeSkate.inputs.left = leftHeld;
    dopeSkate.inputs.right = rightHeld;
    dopeSkate.jumpHeld = jumpHeld;
  }

  function setButtonPressedVisual(btn){
    if(btn) btn.classList.add('is-pressed');
  }

  function clearButtonPressedVisual(btn, releasedPointerId = null){
    if(!btn) return;
    const stillPressed = Array.from(pointerOwners.entries()).some(([pid, owner])=>{
      if(releasedPointerId !== null && pid === releasedPointerId) return false;
      return owner === btn;
    });
    if(!stillPressed) btn.classList.remove('is-pressed');
  }

  function clearPointerState(pointerId, { releaseCapture = true } = {}){
    if(!Number.isFinite(pointerId)) return;
    const owner = pointerOwners.get(pointerId) || null;
    pointerOwners.delete(pointerId);
    pointerActions.delete(pointerId);
    clearButtonPressedVisual(owner, pointerId);
    markMobileTouchPointerUp(pointerId);
    if(owner && releaseCapture){
      try{ owner.releasePointerCapture(pointerId); } catch {}
    }
    syncDopeSkateMobileHoldState();
  }

  function resetMobileInputs(){
    const entries = Array.from(pointerOwners.entries());
    entries.forEach(([pointerId, owner])=>{
      if(owner){
        owner.classList.remove('is-pressed');
        try{ owner.releasePointerCapture(pointerId); } catch {}
      }
      markMobileTouchPointerUp(pointerId);
    });
    pointerOwners.clear();
    pointerActions.clear();
    resetStickInput();
    if(gameId === 'dope-skate'){
      dopeSkate.inputs.left = false;
      dopeSkate.inputs.right = false;
      dopeSkate.jumpHeld = false;
    }
  }

  const unregisterResetter = registerMobileOverlayResetter(resetMobileInputs);
  overlay.mobileControlsReset = resetMobileInputs;

  function setMobileControlsMode(mode){
    const next = (mode === 'analog') ? 'analog' : 'dpad';
    state.mobileControlsMode = next;
    saveMobileControlsMode(next);
    $$('.ps1-dock').forEach(dock => {
      dock.dataset.mode = next;
      const analogBtn = dock.querySelector('.ps1-analog-btn');
      if(analogBtn) analogBtn.setAttribute('aria-pressed', next === 'analog' ? 'true' : 'false');
    });
    resetMobileInputs();
  }

  overlay.dataset.mode = state.mobileControlsMode;
  overlay.querySelectorAll('button[data-mobile-action]').forEach(btn => {
    btn.addEventListener('pointerdown', (e)=>{
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      const pointerId = e.pointerId;
      pointerActions.set(pointerId, btn.dataset.mobileAction || '');
      pointerOwners.set(pointerId, btn);
      setButtonPressedVisual(btn);
      markMobileTouchPointerDown(pointerId, e.pointerType);
      try{ btn.setPointerCapture(pointerId); } catch {}
      syncDopeSkateMobileHoldState();
    });
    btn.addEventListener('pointerup', (e)=>{
      clearPointerState(e.pointerId);
    });
    btn.addEventListener('pointercancel', (e)=>{
      clearPointerState(e.pointerId);
    });
    btn.addEventListener('lostpointercapture', (e)=>{
      clearPointerState(e.pointerId, { releaseCapture:false });
    });
  });

  const stick = overlay.querySelector('[data-mobile-stick="left"]');
  if(stick){
    const knob = stick.querySelector('.ps1-stick-knob');
    const radius = 36;
    let pointerId = null;
    let center = { x: 0, y: 0 };
    let lastDir = '';

    const updateStick = (dx, dy)=>{
      if(state.mobileControlsMode !== 'analog') return;
      const dist = Math.min(radius, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      const cx = Math.cos(angle) * dist;
      const cy = Math.sin(angle) * dist;
      if(knob) knob.style.transform = `translate(calc(-50% + ${cx}px), calc(-50% + ${cy}px))`;
      const normX = cx / radius;
      const normY = cy / radius;
      if(gameId === 'dope-skate' && isDopeSkateActive()){
        dopeSkate.inputs.left = normX < -0.35;
        dopeSkate.inputs.right = normX > 0.35;
      }
      if(gameId === 'snake' && isSnakeActive()){
        if(Math.abs(normX) > Math.abs(normY)){
          if(normX > 0.45 && lastDir !== 'r'){ snakeHandleDirection(1, 0); lastDir = 'r'; }
          if(normX < -0.45 && lastDir !== 'l'){ snakeHandleDirection(-1, 0); lastDir = 'l'; }
        } else {
          if(normY > 0.45 && lastDir !== 'd'){ snakeHandleDirection(0, 1); lastDir = 'd'; }
          if(normY < -0.45 && lastDir !== 'u'){ snakeHandleDirection(0, -1); lastDir = 'u'; }
        }
      }
    };

    const resetStick = ()=>{
      if(knob) knob.style.transform = 'translate(-50%, -50%)';
      if(gameId === 'dope-skate'){
        dopeSkate.inputs.left = false;
        dopeSkate.inputs.right = false;
      }
    };
    resetStickInput = resetStick;

    stick.addEventListener('pointerdown', (e)=>{
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      pointerId = e.pointerId;
      pointerActions.set(pointerId, 'analog-stick');
      pointerOwners.set(pointerId, stick);
      markMobileTouchPointerDown(pointerId, e.pointerType);
      const rect = stick.getBoundingClientRect();
      center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      stick.setPointerCapture(pointerId);
      updateStick(e.clientX - center.x, e.clientY - center.y);
    });

    stick.addEventListener('pointermove', (e)=>{
      if(pointerId === null || e.pointerId !== pointerId) return;
      e.preventDefault();
      e.stopPropagation();
      updateStick(e.clientX - center.x, e.clientY - center.y);
    });

    const endPointer = (e)=>{
      if(pointerId === null || e.pointerId !== pointerId) return;
      const releasedId = pointerId;
      pointerId = null;
      e.stopPropagation();
      resetStick();
      clearPointerState(releasedId, { releaseCapture:false });
      try{ stick.releasePointerCapture(e.pointerId); } catch {}
    };
    stick.addEventListener('pointerup', endPointer);
    stick.addEventListener('pointercancel', endPointer);
    stick.addEventListener('lostpointercapture', (e)=>{
      if(pointerId !== null && e.pointerId === pointerId){
        const releasedId = pointerId;
        pointerId = null;
        resetStick();
        clearPointerState(releasedId, { releaseCapture:false });
      }
    });
  }

  const dpad = overlay.querySelector('[data-mobile-dpad]');
  if(dpad){
    dpad.querySelectorAll('[data-mobile-action]').forEach(btn => {
      btn.addEventListener('pointerdown', (e)=>{
        if(state.mobileControlsMode !== 'dpad') return;
        e.preventDefault();
        e.stopPropagation();
        const action = btn.dataset.mobileAction;
        if(gameId === 'snake' && isSnakeActive()){
          if(action === 'up') snakeHandleDirection(0, -1);
          if(action === 'down') snakeHandleDirection(0, 1);
          if(action === 'left') snakeHandleDirection(-1, 0);
          if(action === 'right') snakeHandleDirection(1, 0);
        }
        if(gameId === 'dope-skate' && isDopeSkateActive()){
          if(dopeSkateMenuIsOpen()){
            if(action === 'up') dopeSkateMenuNavigate(0, -1);
            if(action === 'down') dopeSkateMenuNavigate(0, 1);
            if(action === 'left') dopeSkateMenuNavigate(-1, 0);
            if(action === 'right') dopeSkateMenuNavigate(1, 0);
            return;
          }
        }
      });
    });
  }

  overlay.querySelectorAll('[data-mobile-action]').forEach(btn => {
    btn.addEventListener('pointerdown', (e)=>{
      e.preventDefault();
      e.stopPropagation();
      if(btn.dataset.mobileAction === 'analog'){
        setMobileControlsMode(state.mobileControlsMode === 'analog' ? 'dpad' : 'analog');
        return;
      }
      if(gameId === 'dope-skate' && isDopeSkateActive()){
        const action = btn.dataset.mobileAction;
        const menuOpen = dopeSkateMenuIsOpen();
        if(menuOpen){
          if(action === 'jump') dopeSkateMenuActivate();
          if(action === 'trick3') dopeSkateMenuBack();
          if(action === 'trick2') dopeSkateHideMenu();
          if(action === 'start') dopeSkateHideMenu();
          if(action === 'select') dopeSkateMenuBack();
          return;
        }
        if(action === 'jump') dopeSkateRegisterJump();
        if(action === 'trick1') dopeSkateRegisterTrick('trick1');
        if(action === 'trick2') dopeSkateRegisterTrick('trick2');
        if(action === 'trick3') dopeSkateRegisterTrick('trick3');
        if(action === 'start') dopeSkateShowMenu('play');
        if(action === 'select') dopeSkateShowMenu('play');
      }
      if(gameId === 'snake' && isSnakeActive()){
        const action = btn.dataset.mobileAction;
        if(action === 'ne' || action === 'nw' || action === 'se' || action === 'sw'){
          const dir = snake.dir || { x: 1, y: 0 };
          if(action === 'ne'){
            if(dir.x !== 0) snakeHandleDirection(0, -1);
            else snakeHandleDirection(1, 0);
          }
          if(action === 'nw'){
            if(dir.x !== 0) snakeHandleDirection(0, -1);
            else snakeHandleDirection(-1, 0);
          }
          if(action === 'se'){
            if(dir.x !== 0) snakeHandleDirection(0, 1);
            else snakeHandleDirection(1, 0);
          }
          if(action === 'sw'){
            if(dir.x !== 0) snakeHandleDirection(0, 1);
            else snakeHandleDirection(-1, 0);
          }
          return;
        }
        if(action === 'start'){
          if(!snake.started || snake.gameOver) snakeStartGame();
          else snakeTogglePause();
        }
        if(action === 'select') snakeStartGame();
        if(action === 'jump'){
          if(!snake.started || snake.gameOver) snakeStartGame();
        }
      }
    });
  });

  let cleanedUp = false;
  return ()=>{
    if(cleanedUp) return;
    cleanedUp = true;
    resetMobileInputs();
    unregisterResetter();
    overlay.mobileControlsReset = null;
  };
}

function openGameFromHub(id, { sourceEl=null, fromDesktop=false }={}){
  const game = getGameById(id);
  const runtime = game?.game?.runtime;
  if(!game || !runtime){
    showMessage('games.unavailable.title', 'games.unavailable.body');
    return false;
  }
  if(!['iframe','flash','custom','standalone'].includes(runtime.type)){
    showMessage('games.unavailable.title', 'games.unavailable.body');
    return false;
  }
  if(runtime.windowShell){
    const alreadyOpen = state.windows.has(id);
    const win = !alreadyOpen && fromDesktop && sourceEl
      ? openAppFromDesktopIcon(id, sourceEl, { skipGameDispatch:true })
      : openApp(id, { skipGameDispatch:true, sourceEl });
    return !!win;
  }
  if(runtime.type === 'standalone'){
    const wasOpen = state.windows.has(id);
    const win = openApp(id, { skipGameDispatch:true, sourceEl });
    if(win && !wasOpen) recordGameLaunch(id);
    return !!win;
  }
  const alreadyRunning = state.windows.has('games') && state.games.view === id;
  if(state.games.view === 'list'){
    state.games.returnPage = GAMES_PAGE_IDS.includes(state.games.page) ? state.games.page : 'all-games';
    state.games.returnSearchQuery = String(state.games.searchQuery || '');
  }
  state.games.view = id;
  state.games.selectedId = id;
  if(!state.windows.has('games') && fromDesktop && sourceEl) openAppFromDesktopIcon('games', sourceEl);
  else openApp('games', { sourceEl });
  const gamesWindow = document.getElementById('win_games');
  if(!gamesWindow) return false;
  rememberSeekerRecent({ kind:'game', id });
  renderGamesWindow();
  if(!alreadyRunning) recordGameLaunch(id);
  return true;
}

function backToGamesHub(){
  const previousRuntime = getGameRuntime(state.games.view);
  state.games.view = 'list';
  state.games.page = GAMES_PAGE_IDS.includes(state.games.returnPage) ? state.games.returnPage : 'all-games';
  state.games.searchQuery = String(state.games.returnSearchQuery || '');
  if(previousRuntime?.type !== 'standalone' && !previousRuntime?.windowShell) previousRuntime?.onClose?.(document.getElementById('win_games'));
  getRegisteredGames().forEach(game=>{
    if(game.game?.runtime?.type === 'standalone' && state.windows.has(game.id)) closeApp(game.id);
  });
  if(!state.windows.has('games')){
    openApp('games');
  }
  renderGamesWindow();
  focusWindow('games');
}

const SNAKE_BASE_TICK_MS = 130;
const SNAKE_LEVEL_SCORE_STEP = 50;
const SNAKE_LEVEL_SPEED_DELTA = 7;
const SNAKE_MIN_SPEED_MS = 58;
const SNAKE_BONUS_SCORE = 30;
const SNAKE_BONUS_FOOD_EVERY = 4;
const SNAKE_BONUS_LIFETIME_TICKS = 28;
const SNAKE_MAX_TURN_QUEUE = 3;

const GAMES_LEADER_KEY = 'bliss98_games_leaderboard';

let snake = {
  grid: 20,
  body: [],
  dir: { x: 1, y: 0 },
  nextDir: { x: 1, y: 0 },
  turnQueue: [],
  food: { x: 0, y: 0 },
  bonusFood: null,
  foodsEaten: 0,
  tickCount: 0,
  advanceAccumulator: 0,
  eatPulses: [],
  running: false,
  paused: false,
  resumeRequired: false,
  score: 0,
  gameOver: false,
  started: false,
  timer: null,
  cell: 16,
  baseSize: 320,
  renderScaleX: 1,
  renderScaleY: 1,
  renderDpr: 1,
  renderTargetW: 0,
  renderTargetH: 0,
  resizeObserver: null,
  resizeRaf: null,
  resizeHandler: null,
  abortController: null,
  ctx: null,
  els: null,
  swipeStart: null,
  windowElement: null,
  runtimeContext: null,
  renderGameToTextHook: null,
  advanceTimeHook: null,
  previousTestHooks: null,
};

function loadSnakeHighScore(){
  try{
    const raw = safeStorage.getItem(SNAKE_HIGH_KEY);
    const parsed = parseInt(raw || '0', 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveSnakeHighScore(score){
  try{ safeStorage.setItem(SNAKE_HIGH_KEY, String(score)); } catch {}
}

function loadMinesweeperHighScore(){
  try{
    const raw = safeStorage.getItem(MINESWEEPER_HIGH_KEY);
    const parsed = parseInt(raw || '0', 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveMinesweeperHighScore(score){
  try{ safeStorage.setItem(MINESWEEPER_HIGH_KEY, String(score)); } catch {}
}

function loadGamesLeaderboardData(){
  try{
    const raw = safeStorage.getItem(GAMES_LEADER_KEY);
    if(raw) return JSON.parse(raw);
  } catch {}
  return {
    snake: { best: 0, lastPlayed: null },
    minesweeper: { best: 0, lastPlayed: null },
    dopeSkate: { best: 0, lastPlayed: null },
  };
}

function saveGamesLeaderboardData(data){
  try{ safeStorage.setItem(GAMES_LEADER_KEY, JSON.stringify(data)); } catch {}
}

function recordGameScore(gameId, best, lastPlayed = null){
  const data = loadGamesLeaderboardData();
  const entry = data[gameId] || { best: 0, lastPlayed: null };
  if(best > entry.best){
    entry.best = best;
  }
  if(lastPlayed) entry.lastPlayed = lastPlayed;
  data[gameId] = entry;
  saveGamesLeaderboardData(data);
}

function isSnakeActive(){
  const win = state.windows.get('snake');
  return !!win && !win.minimized && state.activeWindowId === 'snake' && !!snake.windowElement?.isConnected;
}

function isMinesweeperActive(){
  const win = state.windows.get('minesweeper');
  return !!win && !win.minimized && state.activeWindowId === 'minesweeper' && !!minesweeper.windowElement?.isConnected;
}

function snakeGetLevel(score = snake.score){
  return 1 + Math.floor(Math.max(0, score) / SNAKE_LEVEL_SCORE_STEP);
}

function snakeGetTickMs(){
  const base = SNAKE_BASE_TICK_MS;
  const levelDelta = Math.max(0, snakeGetLevel() - 1);
  return Math.max(SNAKE_MIN_SPEED_MS, base - levelDelta * SNAKE_LEVEL_SPEED_DELTA);
}

function snakeGetBonusTicksLeft(){
  if(!snake.bonusFood) return 0;
  return Math.max(0, snake.bonusFood.expiresAtTick - snake.tickCount);
}

function snakeGetBonusTimeLeftSec(){
  return snakeGetBonusTicksLeft() * (snakeGetTickMs() / 1000);
}

function snakeGetRandomEmptyCell(extraBlocked = []){
  const blocked = new Set();
  snake.body.forEach(seg => blocked.add(`${seg.x},${seg.y}`));
  extraBlocked.forEach(seg => {
    if(seg && Number.isFinite(seg.x) && Number.isFinite(seg.y)){
      blocked.add(`${seg.x},${seg.y}`);
    }
  });
  const free = [];
  for(let y = 0; y < snake.grid; y += 1){
    for(let x = 0; x < snake.grid; x += 1){
      if(!blocked.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if(!free.length) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function snakeInstallTestingHooks(){
  snake.previousTestHooks = {
    render:window.render_game_to_text,
    advance:window.advanceTime,
    mineRender:window.render_game_to_text === minesweeper.renderGameToTextHook,
    mineAdvance:window.advanceTime === minesweeper.advanceTimeHook,
  };
  snake.renderGameToTextHook = snakeRenderGameToText;
  snake.advanceTimeHook = ms=>snakeAdvanceTime(ms);
  window.render_game_to_text = snake.renderGameToTextHook;
  window.advanceTime = snake.advanceTimeHook;
}

function snakeRemoveTestingHooks(){
  const previous = snake.previousTestHooks;
  const priorMineHooksAreLive = !!minesweeper.windowElement?.isConnected;
  if(window.render_game_to_text === snake.renderGameToTextHook){
    const prior = previous?.render;
    if(prior && (!previous?.mineRender || priorMineHooksAreLive)) window.render_game_to_text = prior;
    else delete window.render_game_to_text;
  }
  if(window.advanceTime === snake.advanceTimeHook){
    const prior = previous?.advance;
    if(prior && (!previous?.mineAdvance || priorMineHooksAreLive)) window.advanceTime = prior;
    else delete window.advanceTime;
  }
  snake.renderGameToTextHook = null;
  snake.advanceTimeHook = null;
  snake.previousTestHooks = null;
}

function snakeRenderGameToText(){
  const mode = snake.gameOver ? 'game_over' : (snake.paused ? 'paused' : (snake.running ? 'running' : 'idle'));
  const payload = {
    game: 'snake',
    mode,
    coordinateSystem: 'Grid coordinates. Origin at top-left (0,0); x increases right, y increases down.',
    grid: { width: snake.grid, height: snake.grid },
    stepMs: snakeGetTickMs(),
    score: snake.score,
    highScore: state.snake.highScore || 0,
    level: snakeGetLevel(),
    snake: {
      direction: { x: snake.dir.x, y: snake.dir.y },
      nextDirection: { x: snake.nextDir.x, y: snake.nextDir.y },
      length: snake.body.length,
      body: snake.body.map(seg => ({ x: seg.x, y: seg.y })),
    },
    food: snake.food ? { x: snake.food.x, y: snake.food.y } : null,
    bonusFood: snake.bonusFood ? {
      x: snake.bonusFood.x,
      y: snake.bonusFood.y,
      ticksLeft: snakeGetBonusTicksLeft(),
      timeLeftSec: Number(snakeGetBonusTimeLeftSec().toFixed(2)),
    } : null,
  };
  return JSON.stringify(payload);
}

function snakeAdvanceTime(ms){
  if(!isSnakeActive()) return;
  if(!Number.isFinite(ms) || ms <= 0) return;
  const wasTicking = !!snake.timer;
  if(wasTicking) snakeStopLoop();
  snake.advanceAccumulator += ms;
  let guard = 0;
  while(snake.running && !snake.paused && !snake.gameOver && guard < 300){
    const step = snakeGetTickMs();
    if(snake.advanceAccumulator < step) break;
    snake.advanceAccumulator -= step;
    snakeTick();
    guard += 1;
  }
  if(wasTicking && snake.running && !snake.paused && !snake.gameOver){
    snakeStartLoop();
  }
}

function refreshSnakeTilePalette(){
  if(!snake.els?.board) return;
  const style = getComputedStyle(snake.els.board);
  snake.tilePalette = [style.getPropertyValue('--snake-tile-light').trim() || '#8ea77a',
    style.getPropertyValue('--snake-tile-dark').trim() || '#7a9168'];
  snakeDraw();
}

function snakeResizeCanvas(){
  if(!snake.els || !snake.els.canvas || !snake.ctx) return;
  const board = snake.els.board;
  if(!board) return;
  const style = getComputedStyle(board);
  const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  const innerW = Math.max(1, board.clientWidth - padX);
  const innerH = Math.max(1, board.clientHeight - padY);
  const side = Math.max(1, Math.floor(Math.min(innerW, innerH)));
  const targetW = side;
  const targetH = side;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if(targetW === snake.renderTargetW && targetH === snake.renderTargetH && snake.renderDpr === dpr) return;
  snake.renderScaleX = targetW / snake.baseSize;
  snake.renderScaleY = targetH / snake.baseSize;
  snake.renderDpr = dpr;
  snake.renderTargetW = targetW;
  snake.renderTargetH = targetH;
  if(snake.els.canvas.style.width !== `${targetW}px`) snake.els.canvas.style.width = `${targetW}px`;
  if(snake.els.canvas.style.height !== `${targetH}px`) snake.els.canvas.style.height = `${targetH}px`;
  snake.els.canvas.width = Math.max(1, Math.floor(targetW * dpr));
  snake.els.canvas.height = Math.max(1, Math.floor(targetH * dpr));
  snake.ctx.imageSmoothingEnabled = false;
  snakeDraw();
}

function initSnakeInWindow(winEl, context = {}){
  const board = winEl.querySelector('#snakeBoard');
  const canvas = winEl.querySelector('#snakeCanvas');
  if(!board || !canvas) throw new Error('Snake board host is missing.');
  if(snake.abortController) snakeStop();
  const abortController = new AbortController();
  const listenerOptions = { signal:abortController.signal };
  snake.abortController = abortController;
  snake.windowElement = winEl;
  snake.runtimeContext = context;

  snake.els = {
    board,
    canvas,
    actionBtn: winEl.querySelector('[data-snake-action="primary"]'),
    playAgainBtn: winEl.querySelector('[data-snake-action="playAgain"]'),
    score: winEl.querySelector('[data-snake-score]'),
    high: winEl.querySelector('[data-snake-high]'),
    overlay: winEl.querySelector('#snakeOverlay'),
    overlayTitle: winEl.querySelector('[data-snake-overlay-title]'),
    overlayMeta: winEl.querySelector('[data-snake-overlay-meta]'),
    overlayBtn: winEl.querySelector('[data-snake-overlay-btn]'),
    overScore: winEl.querySelector('[data-snake-over-score]'),
    length: winEl.querySelector('[data-snake-length]'),
    level: winEl.querySelector('[data-snake-level]'),
    bonus: winEl.querySelector('[data-snake-bonus]'),
  };

  snake.ctx = canvas.getContext('2d');
  if(!snake.ctx) throw new Error('Snake canvas rendering is unavailable.');
  snake.ctx.imageSmoothingEnabled = false;
  snake.renderTargetW = 0;
  snake.renderTargetH = 0;
  snake.renderScaleX = 1;
  snake.renderScaleY = 1;

  if(typeof state.snake.highScore !== 'number' || Number.isNaN(state.snake.highScore)){
    state.snake.highScore = loadSnakeHighScore();
  }

  const fixedSize = 320;
  snake.baseSize = fixedSize;
  canvas.width = fixedSize;
  canvas.height = fixedSize;
  canvas.style.width = fixedSize + 'px';
  canvas.style.height = fixedSize + 'px';
  snake.cell = Math.max(8, Math.floor(fixedSize / snake.grid));
  refreshSnakeTilePalette();
  snakeInstallTestingHooks();

  if(snake.els.actionBtn){
    snake.els.actionBtn.addEventListener('click', (e)=>{
      e.preventDefault();
      snakeHandlePrimaryAction();
    }, listenerOptions);
  }
  if(snake.els.playAgainBtn){
    snake.els.playAgainBtn.addEventListener('click', (e)=>{
      e.preventDefault();
      if(snake.gameOver || !snake.started){
        snakeStartGame();
        return;
      }
      if(snake.paused){
        snakeTogglePause();
      }
    }, listenerOptions);
  }
  if(snake.resizeObserver){
    snake.resizeObserver.disconnect();
    snake.resizeObserver = null;
  }
  if(window.ResizeObserver){
    snake.resizeObserver = new ResizeObserver(()=>{
      if(snake.resizeRaf) return;
      snake.resizeRaf = requestAnimationFrame(()=>{
        snake.resizeRaf = null;
        if(snake.windowElement === winEl && winEl.isConnected) snakeResizeCanvas();
      });
    });
    snake.resizeObserver.observe(board);
  }
  snakeResizeCanvas();
  snake.resizeHandler = ()=>{
    if(snake.resizeRaf) return;
    snake.resizeRaf = requestAnimationFrame(()=>{
      snake.resizeRaf = null;
      if(snake.windowElement === winEl && winEl.isConnected) snakeResizeCanvas();
    });
  };
  window.addEventListener('resize', snake.resizeHandler, listenerOptions);
  window.addEventListener('orientationchange', snake.resizeHandler, listenerOptions);
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize', snake.resizeHandler, listenerOptions);
  }

  board.addEventListener('touchstart', snakeHandleTouchStart, { passive:false, signal:abortController.signal });
  board.addEventListener('touchmove', snakeHandleTouchMove, { passive:false, signal:abortController.signal });
  board.addEventListener('touchend', snakeHandleTouchEnd, { passive:false, signal:abortController.signal });
  board.addEventListener('touchcancel', ()=>{ snake.swipeStart = null; }, listenerOptions);
  board.addEventListener('pointerdown', (e)=>{
    if((e.pointerType === 'mouse' || e.pointerType === 'pen') && e.target === canvas){
      snakeHandleTap(e.clientX, e.clientY);
    }
  }, listenerOptions);
  document.addEventListener('keydown', (e)=>{
    if(snakeHandleKey(e)) e.stopImmediatePropagation();
  }, { ...listenerOptions, capture:true });

  snakePrepareBoard();
  updateSnakeUI();
}

function mountSnakeRuntime(host, context){
  if(!host || !context?.windowElement) throw new Error('Snake requires a window content host.');
  let inputShield = null;
  try{
    initSnakeInWindow(context.windowElement, context);
    mountMobileGameDock('snake', context.windowElement);
    inputShield = mountNativeGameRuntimeInputShield(host, context, host.querySelector('.snake-layout'));
  } catch(error){
    inputShield?.destroy();
    if(snake.windowElement === context.windowElement) snakeStop();
    throw error;
  }
  return {
    ready:Promise.resolve(),
    focus:()=>inputShield?.update({ focused:true }),
    blur:()=>inputShield?.update({ focused:false }),
    autoPause:()=>snakePauseAutomatically(),
    fullscreen:()=>snakeResizeCanvas(),
    destroy:()=>{
      inputShield?.destroy();
      if(snake.windowElement === context.windowElement) snakeStop();
    },
  };
}

function snakeSeedBody(){
  const mid = Math.floor(snake.grid / 2);
  snake.body = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
}

function snakeResetRoundState(){
  snake.dir = { x: 1, y: 0 };
  snake.nextDir = { x: 1, y: 0 };
  snake.turnQueue = [];
  snake.score = 0;
  snake.eatPulses = [];
  snake.foodsEaten = 0;
  snake.tickCount = 0;
  snake.bonusFood = null;
  snake.advanceAccumulator = 0;
}

function snakePrepareBoard(){
  snakeStopLoop();
  snake.running = false;
  snake.resumeRequired = false;
  snake.paused = false;
  snake.gameOver = false;
  snake.started = false;
  snakeResetRoundState();
  snakeSeedBody();
  snakePlaceFood();
  snakeDraw();
  updateSnakeUI();
}

function snakeStartGame(){
  snakeResetRoundState();
  snakeSeedBody();
  snake.running = true;
  snake.resumeRequired = false;
  snake.paused = false;
  snake.gameOver = false;
  snake.started = true;
  recordGameScore('snake', state.snake.highScore || 0, new Date().toISOString());
  snakePlaceFood();
  snakeStartLoop();
  updateSnakeUI();
  snakeDraw();
}

function snakeStartLoop(){
  snakeStopLoop();
  if(!snake.running || snake.paused || snake.gameOver) return;
  const loop = ()=>{
    snake.timer = null;
    snakeTick();
    if(!snake.running || snake.paused || snake.gameOver) return;
    snake.timer = setTimeout(loop, snakeGetTickMs());
  };
  snake.timer = setTimeout(loop, snakeGetTickMs());
}

function snakeStopLoop(){
  if(snake.timer){
    clearTimeout(snake.timer);
    snake.timer = null;
  }
}

function snakeTogglePause(){
  if(!snake.running || snake.gameOver) return;
  snake.resumeRequired = !snake.resumeRequired;
  snakeSyncPausedState();
}

function snakeSyncPausedState(){
  snake.paused = snake.resumeRequired;
  if(snake.paused) snakeStopLoop();
  else if(snake.running && !snake.gameOver && !snake.timer) snakeStartLoop();
  updateSnakeUI();
}

function snakePauseAutomatically(){
  if(!snake.running || !snake.started || snake.gameOver || snake.resumeRequired) return;
  snake.resumeRequired = true;
  snakeSyncPausedState();
}

function snakeHandlePrimaryAction(){
  if(!snake.started || snake.gameOver){
    snakeStartGame();
    return;
  }
  snakeTogglePause();
}

function snakeStop(){
  snakeStopLoop();
  const winEl = snake.windowElement;
  const canvas = snake.els?.canvas;
  if(snake.abortController){
    snake.abortController.abort();
    snake.abortController = null;
  }
  snake.running = false;
  snake.paused = false;
  snake.resumeRequired = false;
  snake.gameOver = false;
  snake.started = false;
  snake.turnQueue = [];
  snake.bonusFood = null;
  snake.advanceAccumulator = 0;
  if(snake.resizeObserver){
    snake.resizeObserver.disconnect();
    snake.resizeObserver = null;
  }
  if(snake.resizeRaf){
    cancelAnimationFrame(snake.resizeRaf);
    snake.resizeRaf = null;
  }
  snakeRemoveTestingHooks();
  if(winEl) unmountMobileGameDock('snake', winEl);
  if(canvas){
    try{ snake.ctx?.clearRect(0, 0, canvas.width, canvas.height); } catch {}
    canvas.width = 0;
    canvas.height = 0;
  }
  snake.resizeHandler = null;
  snake.swipeStart = null;
  snake.els = null;
  snake.ctx = null;
  snake.windowElement = null;
  snake.runtimeContext = null;
}

function snakeApplyQueuedDirection(){
  while(snake.turnQueue.length){
    const queued = snake.turnQueue.shift();
    if(queued.x === -snake.dir.x && queued.y === -snake.dir.y) continue;
    snake.nextDir = queued;
    return;
  }
}

function snakeMaybeSpawnBonusFood(){
  if(snake.bonusFood) return;
  if(snake.foodsEaten <= 0 || snake.foodsEaten % SNAKE_BONUS_FOOD_EVERY !== 0) return;
  const cell = snakeGetRandomEmptyCell([snake.food]);
  if(!cell) return;
  snake.bonusFood = {
    x: cell.x,
    y: cell.y,
    expiresAtTick: snake.tickCount + SNAKE_BONUS_LIFETIME_TICKS,
  };
}

function snakeMaybeExpireBonusFood(){
  if(!snake.bonusFood) return;
  if(snake.tickCount >= snake.bonusFood.expiresAtTick){
    snake.bonusFood = null;
  }
}

function snakeTick(){
  if(!snake.running || snake.paused || snake.gameOver) return;
  snakeApplyQueuedDirection();
  snake.dir = { ...snake.nextDir };
  snake.tickCount += 1;
  snakeMaybeExpireBonusFood();
  const head = snake.body[0];
  const next = {
    x: (head.x + snake.dir.x + snake.grid) % snake.grid,
    y: (head.y + snake.dir.y + snake.grid) % snake.grid,
  };
  const willEatFood = next.x === snake.food.x && next.y === snake.food.y;
  const willEatBonus = !!snake.bonusFood && next.x === snake.bonusFood.x && next.y === snake.bonusFood.y;
  const willGrow = willEatFood || willEatBonus;
  const bodyToCheck = willGrow ? snake.body : snake.body.slice(0, -1);
  if(bodyToCheck.some(seg => seg.x === next.x && seg.y === next.y)){
    snakeGameOver();
    return;
  }

  snake.body.unshift(next);
  const ateFood = willEatFood;
  const ateBonus = willEatBonus;
  if(ateFood){
    snake.score += 10;
    snake.foodsEaten += 1;
    snakePlaceFood();
    snakeMaybeSpawnBonusFood();
    snake.eatPulses.push({ t: 0, bonus: false });
  }
  if(ateBonus){
    snake.score += SNAKE_BONUS_SCORE;
    snake.bonusFood = null;
    snake.eatPulses.push({ t: 0, bonus: true });
  }
  if(!ateFood && !ateBonus){
    snake.body.pop();
  }
  if(snake.eatPulses.length){
    snake.eatPulses.forEach(p => { p.t += 1; });
    snake.eatPulses = snake.eatPulses.filter(p => p.t < snake.body.length - 1);
  }
  snakeDraw();
  updateSnakeUI();
}

function snakePlaceFood(){
  const cell = snakeGetRandomEmptyCell(snake.bonusFood ? [snake.bonusFood] : []);
  if(cell) snake.food = cell;
}

function snakeGameOver(){
  snake.running = false;
  snake.resumeRequired = false;
  snake.paused = false;
  snake.gameOver = true;
  snakeStopLoop();
  if(snake.score > state.snake.highScore){
    state.snake.highScore = snake.score;
    saveSnakeHighScore(state.snake.highScore);
  }
  recordGameScore('snake', state.snake.highScore, new Date().toISOString());
  snakeDraw();
  updateSnakeUI();
}

function snakeDraw(){
  if(!snake.ctx || !snake.els) return;
  const ctx = snake.ctx;
  const cell = snake.cell;
  const base = snake.baseSize || 320;
  const dpr = snake.renderDpr || 1;
  const scaleX = snake.renderScaleX || 1;
  const scaleY = snake.renderScaleY || 1;

  ctx.setTransform(dpr * scaleX, 0, 0, dpr * scaleY, 0, 0);
  ctx.clearRect(0, 0, base, base);
  const [tileLight, tileDark] = snake.tilePalette || ['#8ea77a', '#7a9168'];
  ctx.fillStyle = tileLight;
  ctx.fillRect(0, 0, base, base);
  for(let y = 0; y < snake.grid; y += 1){
    for(let x = 0; x < snake.grid; x += 1){
      if((x + y) % 2 === 0){
        ctx.fillStyle = tileDark;
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  const pad = 0;
  snake.body.forEach((seg, idx)=>{
    const x = seg.x * cell + pad;
    const y = seg.y * cell + pad;
    const w = cell - pad * 2;
    const h = cell - pad * 2;
    const radius = Math.max(2, Math.floor(w * 0.2));
    ctx.fillStyle = idx === 0 ? '#2f6f2f' : '#3f8a3f';
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#245a24';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  const head = snake.body[0];
  if(head){
    const hx = head.x * cell + cell / 2;
    const hy = head.y * cell + cell / 2;
    const dir = snake.dir;
    const noseLen = Math.max(4, cell * 0.28);
    ctx.fillStyle = '#2a5f2a';
    ctx.beginPath();
    ctx.moveTo(hx + dir.x * noseLen, hy + dir.y * noseLen);
    ctx.lineTo(hx + dir.y * (noseLen * 0.6), hy - dir.x * (noseLen * 0.6));
    ctx.lineTo(hx - dir.y * (noseLen * 0.6), hy + dir.x * (noseLen * 0.6));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0e2910';
    const eyeOffset = Math.max(2, cell * 0.15);
    ctx.beginPath();
    ctx.arc(hx + dir.y * eyeOffset, hy - dir.x * eyeOffset, 1.5, 0, Math.PI * 2);
    ctx.arc(hx - dir.y * eyeOffset, hy + dir.x * eyeOffset, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d14b4b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + dir.x * (noseLen + 2), hy + dir.y * (noseLen + 2));
    ctx.lineTo(hx + dir.x * (noseLen + 8), hy + dir.y * (noseLen + 8));
    ctx.stroke();
  }

  if(snake.eatPulses.length){
    snake.eatPulses.forEach(pulse => {
      const idx = Math.floor(pulse.t);
      const nextIdx = Math.min(idx + 1, snake.body.length - 1);
      const segA = snake.body[idx];
      const segB = snake.body[nextIdx];
      if(!segA || !segB) return;
      const frac = pulse.t - idx;
      const px = (segA.x + (segB.x - segA.x) * frac) * cell + cell / 2;
      const py = (segA.y + (segB.y - segA.y) * frac) * cell + cell / 2;
      ctx.fillStyle = pulse.bonus ? '#f2c84e' : '#2a5f2a';
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, cell * 0.16), 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const appleX = snake.food.x * cell + cell / 2;
  const appleY = snake.food.y * cell + cell / 2;
  const appleR = Math.max(4, cell * 0.28);
  ctx.fillStyle = '#c51f2f';
  ctx.beginPath();
  ctx.arc(appleX, appleY, appleR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b3a1a';
  ctx.fillRect(appleX - 1, appleY - appleR - 4, 2, 6);
  ctx.fillStyle = '#2f7d2f';
  ctx.beginPath();
  ctx.ellipse(appleX + 4, appleY - appleR - 2, 4, 2, -0.6, 0, Math.PI * 2);
  ctx.fill();

  if(snake.bonusFood){
    const bonusX = snake.bonusFood.x * cell + cell / 2;
    const bonusY = snake.bonusFood.y * cell + cell / 2;
    const outer = Math.max(4, cell * 0.34);
    const inner = outer * 0.5;
    const pulse = 0.75 + 0.25 * Math.sin(snake.tickCount * 0.5);
    ctx.save();
    ctx.translate(bonusX, bonusY);
    ctx.rotate(snake.tickCount * 0.08);
    ctx.beginPath();
    for(let i = 0; i < 10; i += 1){
      const angle = -Math.PI / 2 + (Math.PI * 2 * i) / 10;
      const radius = i % 2 === 0 ? outer : inner;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if(i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(245, 211, 94, ${pulse.toFixed(3)})`;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#8d5f0b';
    ctx.stroke();
    ctx.restore();
  }
}


function snakeHandleDirection(dx, dy){
  if(!isSnakeActive()) return;
  const next = { x: dx, y: dy };
  const lastQueued = snake.turnQueue.length ? snake.turnQueue[snake.turnQueue.length - 1] : snake.nextDir;
  if(next.x === lastQueued.x && next.y === lastQueued.y) return;
  if(next.x === -lastQueued.x && next.y === -lastQueued.y) return;
  snake.turnQueue.push(next);
  if(snake.turnQueue.length > SNAKE_MAX_TURN_QUEUE){
    snake.turnQueue.shift();
  }
  if(!snake.running){
    snake.nextDir = next;
    snake.dir = next;
    snakeDraw();
  }
}

function snakeHandleKey(e){
  if(!isSnakeActive()) return false;
  const target = e.target;
  const tag = target && target.tagName;
  if(tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || target?.isContentEditable || target?.closest?.('[role="textbox"]')) return false;
  if(snake.runtimeContext?.host && target && target !== document && target !== document.body && target !== document.documentElement && !snake.runtimeContext.host.contains(target)) return false;

  const key = e.key.toLowerCase();
  let handled = true;
  if(key === 'arrowup' || key === 'w') snakeHandleDirection(0, -1);
  else if(key === 'arrowdown' || key === 's') snakeHandleDirection(0, 1);
  else if(key === 'arrowleft' || key === 'a') snakeHandleDirection(-1, 0);
  else if(key === 'arrowright' || key === 'd') snakeHandleDirection(1, 0);
  else if(key === ' ' || key === 'spacebar' || key === 'p') snakeTogglePause();
  else if(key === 'enter'){
    if(!snake.started || snake.gameOver){
      snakeStartGame();
    } else if(snake.paused){
      snakeTogglePause();
    } else {
      handled = false;
    }
  }
  else handled = false;

  if(handled){
    e.preventDefault();
  }
  return handled;
}

function snakeHandleTouchStart(e){
  if(!isSnakeActive()) return;
  if(e.target !== snake.els?.canvas) return;
  e.preventDefault();
  const touch = e.changedTouches[0];
  snake.swipeStart = { x: touch.clientX, y: touch.clientY, t: Date.now() };
}

function snakeHandleTouchMove(e){
  if(!isSnakeActive() || !snake.swipeStart) return;
  e.preventDefault();
}

function snakeHandleTouchEnd(e){
  if(!isSnakeActive() || !snake.swipeStart) return;
  const touch = e.changedTouches[0];
  const dx = touch.clientX - snake.swipeStart.x;
  const dy = touch.clientY - snake.swipeStart.y;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if(Math.max(absX, absY) < 18){
    snakeHandleTap(touch.clientX, touch.clientY);
    snake.swipeStart = null;
    return;
  }
  if(absX > absY){
    snakeHandleDirection(dx > 0 ? 1 : -1, 0);
  } else {
    snakeHandleDirection(0, dy > 0 ? 1 : -1);
  }
  snake.swipeStart = null;
}

function snakeHandleTap(clientX, clientY){
  if(!isSnakeActive() || !snake.els || !snake.els.canvas) return;
  const rect = snake.els.canvas.getBoundingClientRect();
  const scaleX = rect.width / (snake.baseSize || rect.width);
  const scaleY = rect.height / (snake.baseSize || rect.height);
  const x = (clientX - rect.left) / scaleX;
  const y = (clientY - rect.top) / scaleY;
  const head = snake.body[0];
  if(!head) return;
  const headX = (head.x + 0.5) * snake.cell;
  const headY = (head.y + 0.5) * snake.cell;
  const dx = x - headX;
  const dy = y - headY;
  if(Math.abs(dx) > Math.abs(dy)){
    snakeHandleDirection(dx > 0 ? 1 : -1, 0);
  } else {
    snakeHandleDirection(0, dy > 0 ? 1 : -1);
  }
}

function updateSnakeUI(){
  if(!snake.els) return;
  if(snake.els.score) snake.els.score.textContent = String(snake.score);
  if(snake.els.high) snake.els.high.textContent = String(state.snake.highScore || 0);
  if(snake.els.overScore) snake.els.overScore.textContent = String(snake.score);
  if(snake.els.length) snake.els.length.textContent = String(snake.body.length || 0);
  if(snake.els.level) snake.els.level.textContent = String(snakeGetLevel());
  if(snake.els.bonus){
    snake.els.bonus.textContent = snake.bonusFood ? `${snakeGetBonusTimeLeftSec().toFixed(1)}s` : t('snake.bonus.none');
  }
  if(snake.els.overlay){
    const showOverlay = snake.gameOver || snake.paused;
    snake.els.overlay.classList.toggle('hidden', !showOverlay);
  }
  if(snake.els.overlayTitle){
    if(snake.gameOver) snake.els.overlayTitle.textContent = t('snake.gameOver');
    else if(snake.paused) snake.els.overlayTitle.textContent = t('snake.paused');
    else snake.els.overlayTitle.textContent = t('snake.gameOver');
  }
  if(snake.els.overlayBtn){
    const overlayActionKey = snake.gameOver || !snake.paused ? 'snake.playAgain' : 'snake.resume';
    snake.els.overlayBtn.dataset.i18n = overlayActionKey;
    snake.els.overlayBtn.textContent = t(overlayActionKey);
  }
  if(snake.els.overlayMeta){
    snake.els.overlayMeta.classList.toggle('hidden', !snake.gameOver && !snake.paused);
  }
  if(snake.els.actionBtn){
    snake.els.actionBtn.classList.toggle('pressed', snake.paused);
    const actionKey = !snake.started || snake.gameOver
      ? 'snake.start'
      : (snake.paused ? 'snake.resume' : 'snake.pause');
    snake.els.actionBtn.dataset.i18n = actionKey;
    snake.els.actionBtn.textContent = t(actionKey);
  }
}

const MINESWEEPER_DIFFICULTIES = {
  beginner: {
    id: 'beginner',
    cols: 9,
    rows: 9,
    mines: 10,
    scoreBase: 600,
    winBonus: 240,
    timeBonusMax: 420,
    timePenalty: 3.2,
    accuracyBonus: 90,
  },
  intermediate: {
    id: 'intermediate',
    cols: 16,
    rows: 16,
    mines: 40,
    scoreBase: 1400,
    winBonus: 520,
    timeBonusMax: 900,
    timePenalty: 2.6,
    accuracyBonus: 180,
  },
  expert: {
    id: 'expert',
    cols: 30,
    rows: 16,
    mines: 99,
    scoreBase: 3000,
    winBonus: 1200,
    timeBonusMax: 1800,
    timePenalty: 2.2,
    accuracyBonus: 360,
  },
};
const MINESWEEPER_TIMER_STEP_MS = 250;
const MINESWEEPER_LONG_PRESS_MS = 420;
const MINESWEEPER_MINE_ICON = './assets/shared/icons/mine.png';
const MINESWEEPER_FLAG_ICON = './assets/shared/icons/red-flag.svg';

let minesweeper = {
  difficulty: 'beginner',
  cols: 9,
  rows: 9,
  mineCount: 10,
  safeCells: 71,
  revealedCount: 0,
  flagCount: 0,
  firstMove: true,
  started: false,
  won: false,
  lost: false,
  score: 0,
  elapsedMs: 0,
  board: [],
  cursor: { row: 0, col: 0 },
  timer: null,
  timerPaused: false,
  els: null,
  windowElement: null,
  runtimeContext: null,
  abortController: null,
  renderGameToTextHook: null,
  advanceTimeHook: null,
  longPressTimer: null,
  longPressCellKey: '',
  longPressTriggered: false,
  overlayDismissed: false,
};

function minesweeperGetDifficultyConfig(id = null){
  const lookup = id || (state.minesweeper && state.minesweeper.difficulty) || minesweeper.difficulty || 'beginner';
  return MINESWEEPER_DIFFICULTIES[lookup] || MINESWEEPER_DIFFICULTIES.beginner;
}

function minesweeperGetCellPixelSize(){
  const mobile = isMobileGameMode();
  const sizes = mobile
    ? { beginner: 28, intermediate: 24, expert: 20 }
    : { beginner: 34, intermediate: 28, expert: 24 };
  return sizes[minesweeper.difficulty] || sizes.beginner;
}

function minesweeperCreateCell(row, col){
  return {
    row,
    col,
    mine: false,
    revealed: false,
    flagged: false,
    adjacent: 0,
    exploded: false,
    wrongFlag: false,
  };
}

function minesweeperBuildBoard(){
  minesweeper.board = [];
  for(let row = 0; row < minesweeper.rows; row += 1){
    const nextRow = [];
    for(let col = 0; col < minesweeper.cols; col += 1){
      nextRow.push(minesweeperCreateCell(row, col));
    }
    minesweeper.board.push(nextRow);
  }
}

function minesweeperStopTimer(){
  if(minesweeper.timer){
    clearInterval(minesweeper.timer);
    minesweeper.timer = null;
  }
}

function minesweeperPauseTimer(){
  if(!minesweeper.timer) return;
  minesweeperStopTimer();
  minesweeper.timerPaused = true;
  minesweeperClearLongPressState(true);
}

function minesweeperResumeTimer(){
  if(!minesweeper.timerPaused || !minesweeper.started || minesweeper.won || minesweeper.lost) return;
  minesweeper.timerPaused = false;
  minesweeperStartTimer();
}

function minesweeperAdvanceTime(ms){
  if(!minesweeper.started || minesweeper.won || minesweeper.lost) return;
  if(!Number.isFinite(ms) || ms <= 0) return;
  minesweeper.elapsedMs += ms;
  updateMinesweeperUI();
}

function minesweeperStartTimer(){
  minesweeperStopTimer();
  minesweeper.timerPaused = false;
  minesweeper.timer = setInterval(()=>{
    minesweeperAdvanceTime(MINESWEEPER_TIMER_STEP_MS);
  }, MINESWEEPER_TIMER_STEP_MS);
}

function minesweeperInstallTestingHooks(){
  minesweeper.renderGameToTextHook = minesweeperRenderGameToText;
  minesweeper.advanceTimeHook = (ms)=>{
    minesweeperAdvanceTime(ms);
  };
  window.render_game_to_text = minesweeper.renderGameToTextHook;
  window.advanceTime = minesweeper.advanceTimeHook;
}

function minesweeperFormatTime(){
  return Math.max(0, Math.floor(minesweeper.elapsedMs / 1000));
}

function minesweeperGetNeighbors(row, col){
  const out = [];
  for(let r = row - 1; r <= row + 1; r += 1){
    for(let c = col - 1; c <= col + 1; c += 1){
      if(r === row && c === col) continue;
      if(r < 0 || c < 0 || r >= minesweeper.rows || c >= minesweeper.cols) continue;
      out.push(minesweeper.board[r][c]);
    }
  }
  return out;
}

function minesweeperGetCell(row, col){
  if(row < 0 || col < 0 || row >= minesweeper.rows || col >= minesweeper.cols) return null;
  return minesweeper.board[row][col];
}

function minesweeperComputeScore(final = false){
  const cfg = minesweeperGetDifficultyConfig();
  const revealPoints = minesweeper.revealedCount * 8;
  if(!final || !minesweeper.won){
    return revealPoints;
  }
  const speedBonus = Math.max(0, Math.round(cfg.timeBonusMax - minesweeperFormatTime() * cfg.timePenalty));
  return cfg.scoreBase + revealPoints + cfg.winBonus + speedBonus;
}

function minesweeperUpdateScore(final = false){
  minesweeper.score = minesweeperComputeScore(final);
}

function minesweeperCellKey(row, col){
  return `${row},${col}`;
}

function minesweeperResetRoundState(){
  const cfg = minesweeperGetDifficultyConfig();
  minesweeper.difficulty = cfg.id;
  minesweeper.cols = cfg.cols;
  minesweeper.rows = cfg.rows;
  minesweeper.mineCount = cfg.mines;
  minesweeper.safeCells = cfg.cols * cfg.rows - cfg.mines;
  minesweeper.revealedCount = 0;
  minesweeper.flagCount = 0;
  minesweeper.firstMove = true;
  minesweeper.started = false;
  minesweeper.timerPaused = false;
  minesweeper.won = false;
  minesweeper.lost = false;
  minesweeper.score = 0;
  minesweeper.elapsedMs = 0;
  minesweeper.cursor = { row: 0, col: 0 };
  minesweeper.longPressCellKey = '';
  minesweeper.longPressTriggered = false;
  minesweeper.overlayDismissed = false;
  minesweeperBuildBoard();
}

function minesweeperPrepareBoard(){
  minesweeperStopTimer();
  minesweeperResetRoundState();
  minesweeperRenderBoard();
  updateMinesweeperUI();
}

function minesweeperSetDifficulty(id){
  const cfg = minesweeperGetDifficultyConfig(id);
  minesweeper.difficulty = cfg.id;
  if(state.minesweeper) state.minesweeper.difficulty = cfg.id;
  minesweeperPrepareBoard();
  const win = minesweeper.windowElement;
  if(hasCompactNativeGameFit(win) && !win.classList.contains('fit')){
    smartFitWindow(win, 'tabChange');
  }
}

function minesweeperPlaceMines(safeRow, safeCol){
  const totalCells = minesweeper.rows * minesweeper.cols;
  const forbidden = new Set([minesweeperCellKey(safeRow, safeCol)]);
  if(totalCells - 9 >= minesweeper.mineCount){
    minesweeperGetNeighbors(safeRow, safeCol).forEach(cell => {
      forbidden.add(minesweeperCellKey(cell.row, cell.col));
    });
  }
  const pool = [];
  minesweeper.board.forEach(row => {
    row.forEach(cell => {
      if(!forbidden.has(minesweeperCellKey(cell.row, cell.col))){
        pool.push(cell);
      }
    });
  });
  for(let i = pool.length - 1; i > 0; i -= 1){
    const j = Math.floor(Math.random() * (i + 1));
    const temp = pool[i];
    pool[i] = pool[j];
    pool[j] = temp;
  }
  for(let i = 0; i < minesweeper.mineCount && i < pool.length; i += 1){
    pool[i].mine = true;
  }
  minesweeper.board.forEach(row => {
    row.forEach(cell => {
      if(cell.mine){
        cell.adjacent = -1;
        return;
      }
      cell.adjacent = minesweeperGetNeighbors(cell.row, cell.col).filter(item => item.mine).length;
    });
  });
}

function minesweeperRevealFlood(startRow, startCol){
  const queue = [[startRow, startCol]];
  let revealed = 0;
  while(queue.length){
    const [row, col] = queue.pop();
    const cell = minesweeperGetCell(row, col);
    if(!cell || cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    revealed += 1;
    if(cell.adjacent !== 0) continue;
    minesweeperGetNeighbors(row, col).forEach(next => {
      if(next.revealed || next.flagged || next.mine) return;
      queue.push([next.row, next.col]);
    });
  }
  minesweeper.revealedCount += revealed;
}

function minesweeperRevealAllMines(triggerCell = null){
  minesweeper.board.forEach(row => {
    row.forEach(cell => {
      if(cell.mine){
        cell.revealed = true;
      } else if(cell.flagged){
        cell.wrongFlag = true;
      }
    });
  });
  if(triggerCell){
    triggerCell.exploded = true;
  }
}

function minesweeperCheckWin(){
  if(minesweeper.revealedCount < minesweeper.safeCells) return;
  minesweeper.won = true;
  minesweeperStopTimer();
  minesweeper.board.forEach(row => {
    row.forEach(cell => {
      if(cell.mine && !cell.flagged){
        cell.flagged = true;
        minesweeper.flagCount += 1;
      }
    });
  });
  minesweeperUpdateScore(true);
  if(minesweeper.score > (state.minesweeper.highScore || 0)){
    state.minesweeper.highScore = minesweeper.score;
    saveMinesweeperHighScore(state.minesweeper.highScore);
  }
  recordGameScore('minesweeper', state.minesweeper.highScore, new Date().toISOString());
}

function minesweeperLose(triggerCell = null){
  minesweeper.lost = true;
  minesweeperStopTimer();
  minesweeperRevealAllMines(triggerCell);
  minesweeperUpdateScore(false);
  recordGameScore('minesweeper', state.minesweeper.highScore || 0, new Date().toISOString());
}

function minesweeperRevealAction(row, col){
  if(minesweeper.won || minesweeper.lost) return;
  const cell = minesweeperGetCell(row, col);
  if(!cell || cell.flagged || cell.revealed) return;
  if(minesweeper.firstMove){
    minesweeper.firstMove = false;
    minesweeper.started = true;
    minesweeperPlaceMines(row, col);
    minesweeperStartTimer();
    recordGameScore('minesweeper', state.minesweeper.highScore || 0, new Date().toISOString());
  }
  if(cell.mine){
    cell.revealed = true;
    minesweeperLose(cell);
    minesweeperRenderBoard();
    updateMinesweeperUI();
    return;
  }
  minesweeperRevealFlood(row, col);
  minesweeperUpdateScore(false);
  minesweeperCheckWin();
  minesweeperRenderBoard();
  updateMinesweeperUI();
}

function minesweeperToggleFlag(row, col){
  if(minesweeper.won || minesweeper.lost) return;
  const cell = minesweeperGetCell(row, col);
  if(!cell || cell.revealed) return;
  cell.flagged = !cell.flagged;
  minesweeper.flagCount += cell.flagged ? 1 : -1;
  minesweeperUpdateScore(false);
  minesweeperRenderBoard();
  updateMinesweeperUI();
}

function minesweeperChordCell(row, col){
  if(minesweeper.won || minesweeper.lost) return;
  const cell = minesweeperGetCell(row, col);
  if(!cell || !cell.revealed || cell.adjacent <= 0) return;
  const neighbors = minesweeperGetNeighbors(row, col);
  const flagged = neighbors.filter(item => item.flagged).length;
  if(flagged !== cell.adjacent) return;
  let detonated = null;
  neighbors.forEach(next => {
    if(detonated || next.flagged || next.revealed) return;
    if(next.mine){
      next.revealed = true;
      detonated = next;
      return;
    }
    minesweeperRevealFlood(next.row, next.col);
  });
  if(detonated){
    minesweeperLose(detonated);
  } else {
    minesweeperUpdateScore(false);
    minesweeperCheckWin();
  }
  minesweeperRenderBoard();
  updateMinesweeperUI();
}

function minesweeperMoveCursor(row, col, focus = false){
  minesweeper.cursor.row = Math.max(0, Math.min(minesweeper.rows - 1, row));
  minesweeper.cursor.col = Math.max(0, Math.min(minesweeper.cols - 1, col));
  minesweeperRenderBoard();
  if(focus){
    requestAnimationFrame(()=>{
      if(!minesweeper.els || !minesweeper.els.board) return;
      const btn = minesweeper.els.board.querySelector(`[data-mine-cell="${minesweeperCellKey(minesweeper.cursor.row, minesweeper.cursor.col)}"]`);
      if(btn) btn.focus();
    });
  }
}

function minesweeperClearLongPressState(resetTrigger = false){
  if(minesweeper.longPressTimer){
    clearTimeout(minesweeper.longPressTimer);
    minesweeper.longPressTimer = null;
  }
  if(resetTrigger){
    minesweeper.longPressTriggered = false;
    minesweeper.longPressCellKey = '';
  }
}

function minesweeperCellLabel(cell){
  if(!cell) return '';
  if(cell.flagged && !cell.revealed) return t('minesweeper.cell.flagged');
  if(!cell.revealed) return t('minesweeper.cell.hidden');
  if(cell.mine) return t('minesweeper.cell.mine');
  if(cell.adjacent > 0) return `${cell.adjacent}`;
  return t('minesweeper.cell.empty');
}

function minesweeperGetCellInnerHtml(cell){
  if(!cell) return '';
  if(cell.flagged && !cell.revealed){
    return `<img class="mine-cell-icon mine-cell-flag-icon" src="${MINESWEEPER_FLAG_ICON}" alt="" aria-hidden="true" />`;
  }
  if(cell.revealed && cell.mine){
    return `<img class="mine-cell-icon mine-cell-mine-icon" src="${MINESWEEPER_MINE_ICON}" alt="" aria-hidden="true" />`;
  }
  if(cell.revealed && cell.adjacent > 0){
    return String(cell.adjacent);
  }
  return '';
}

function minesweeperRenderBoard(){
  if(!minesweeper.els || !minesweeper.els.board) return;
  const cellSize = minesweeperGetCellPixelSize();
  const html = minesweeper.board.map((row, rowIndex) => row.map((cell, colIndex) => {
    const classes = ['mine-cell'];
    if(cell.revealed){
      classes.push('revealed');
      if(cell.mine) classes.push('mine');
    } else {
      classes.push('covered');
      if(cell.flagged) classes.push('flagged');
    }
    if(cell.exploded) classes.push('exploded');
    if(cell.wrongFlag) classes.push('wrong');
    if(minesweeper.cursor.row === rowIndex && minesweeper.cursor.col === colIndex){
      classes.push('cursor');
    }
    return `<button class="${classes.join(' ')}" type="button" data-mine-cell="${rowIndex},${colIndex}" data-row="${rowIndex}" data-col="${colIndex}" data-adj="${cell.adjacent > 0 ? cell.adjacent : 0}" tabindex="${minesweeper.cursor.row === rowIndex && minesweeper.cursor.col === colIndex ? '0' : '-1'}" aria-label="${minesweeperCellLabel(cell)}">${minesweeperGetCellInnerHtml(cell)}</button>`;
  }).join('')).join('');
  minesweeper.els.board.style.setProperty('--mine-cols', String(minesweeper.cols));
  minesweeper.els.board.style.setProperty('--mine-rows', String(minesweeper.rows));
  minesweeper.els.board.style.setProperty('--mine-cell-size', `${cellSize}px`);
  minesweeper.els.board.innerHTML = html;
}

function minesweeperRenderGameToText(){
  const mode = minesweeper.won
    ? 'won'
    : minesweeper.lost
      ? 'lost'
      : minesweeper.started
        ? 'running'
        : 'idle';
  const cells = minesweeper.board.map(row => row.map(cell => {
    if(cell.flagged && !cell.revealed) return 'F';
    if(!cell.revealed) return '#';
    if(cell.mine) return '*';
    return cell.adjacent > 0 ? String(cell.adjacent) : '.';
  }).join(''));
  return JSON.stringify({
    game: 'minesweeper',
    mode,
    difficulty: minesweeper.difficulty,
    coordinateSystem: 'Grid coordinates. Origin at top-left (0,0); x increases right, y increases down.',
    grid: { width: minesweeper.cols, height: minesweeper.rows },
    mines: minesweeper.mineCount,
    minesLeft: minesweeper.mineCount - minesweeper.flagCount,
    timerSec: minesweeperFormatTime(),
    score: minesweeper.score,
    highScore: state.minesweeper.highScore || 0,
    cursor: { row: minesweeper.cursor.row, col: minesweeper.cursor.col },
    firstMoveSafe: minesweeper.firstMove,
    cells,
  });
}

function updateMinesweeperUI(){
  if(!minesweeper.els) return;
  if(minesweeper.els.minesLeft) minesweeper.els.minesLeft.textContent = String(minesweeper.mineCount - minesweeper.flagCount);
  if(minesweeper.els.timer) minesweeper.els.timer.textContent = String(minesweeperFormatTime());
  if(minesweeper.els.score) minesweeper.els.score.textContent = String(minesweeper.score);
  if(minesweeper.els.best) minesweeper.els.best.textContent = String(state.minesweeper.highScore || 0);
  if(minesweeper.els.overlayScore) minesweeper.els.overlayScore.textContent = String(minesweeper.score);
  if(minesweeper.els.overlayTime) minesweeper.els.overlayTime.textContent = String(minesweeperFormatTime());
  if(minesweeper.els.status){
    const key = minesweeper.won
      ? 'minesweeper.status.won'
      : minesweeper.lost
        ? 'minesweeper.status.lost'
        : minesweeper.started
          ? 'minesweeper.status.playing'
          : 'minesweeper.status.ready';
    minesweeper.els.status.textContent = t(key);
  }
  if(minesweeper.els.difficulty){
    minesweeper.els.difficulty.value = minesweeper.difficulty;
  }
  if(minesweeper.els.overlay){
    const showOverlay = (minesweeper.won || minesweeper.lost) && !minesweeper.overlayDismissed;
    minesweeper.els.overlay.classList.toggle('hidden', !showOverlay);
  }
  if(minesweeper.els.overlayTitle){
    minesweeper.els.overlayTitle.textContent = minesweeper.won ? t('minesweeper.overlay.win') : t('minesweeper.overlay.lose');
  }
}

function initMinesweeperInWindow(winEl, context = {}){
  const board = winEl.querySelector('#mineBoard');
  if(!board) throw new Error('Minesweeper board host is missing.');
  if(minesweeper.abortController) minesweeperStop();
  const abortController = new AbortController();
  const listenerOptions = { signal:abortController.signal };
  minesweeper.abortController = abortController;
  minesweeper.windowElement = winEl;
  minesweeper.runtimeContext = context;
  minesweeper.els = {
    board,
    boardWrap: winEl.querySelector('#mineBoardWrap'),
    difficulty: winEl.querySelector('[data-mine-setting="difficulty"]'),
    newBtn: winEl.querySelector('[data-mine-action="new"]'),
    restartBtn: winEl.querySelector('[data-mine-action="restart"]'),
    playAgainBtn: winEl.querySelector('[data-mine-action="playAgain"]'),
    viewBoardBtn: winEl.querySelector('[data-mine-action="viewboard"]'),
    minesLeft: winEl.querySelector('[data-mine-mines-left]'),
    timer: winEl.querySelector('[data-mine-timer]'),
    score: winEl.querySelector('[data-mine-score]'),
    best: winEl.querySelector('[data-mine-best]'),
    status: winEl.querySelector('[data-mine-status]'),
    overlay: winEl.querySelector('#mineOverlay'),
    overlayTitle: winEl.querySelector('[data-mine-overlay-title]'),
    overlayScore: winEl.querySelector('[data-mine-over-score]'),
    overlayTime: winEl.querySelector('[data-mine-over-time]'),
  };

  minesweeperInstallTestingHooks();
  minesweeper.difficulty = (state.minesweeper && state.minesweeper.difficulty) || minesweeper.difficulty || 'beginner';

  if(minesweeper.els.difficulty){
    minesweeper.els.difficulty.addEventListener('change', (e)=>{
      minesweeperSetDifficulty(e.target.value);
    }, listenerOptions);
  }
  const resetHandler = (e)=>{
    e.preventDefault();
    minesweeperPrepareBoard();
  };
  if(minesweeper.els.newBtn) minesweeper.els.newBtn.addEventListener('click', resetHandler, listenerOptions);
  if(minesweeper.els.restartBtn) minesweeper.els.restartBtn.addEventListener('click', resetHandler, listenerOptions);
  if(minesweeper.els.playAgainBtn) minesweeper.els.playAgainBtn.addEventListener('click', resetHandler, listenerOptions);
  if(minesweeper.els.viewBoardBtn){
    minesweeper.els.viewBoardBtn.addEventListener('click', (e)=>{
      e.preventDefault();
      minesweeper.overlayDismissed = true;
      updateMinesweeperUI();
    }, listenerOptions);
  }

  board.addEventListener('pointerdown', (e)=>{
    const target = e.target && e.target.closest ? e.target.closest('[data-mine-cell]') : null;
    if(!target) return;
    minesweeper.cursor.row = parseInt(target.dataset.row, 10);
    minesweeper.cursor.col = parseInt(target.dataset.col, 10);
    minesweeperClearLongPressState();
    if((e.pointerType !== 'touch' && e.pointerType !== 'pen') || minesweeper.won || minesweeper.lost) return;
    const cell = minesweeperGetCell(parseInt(target.dataset.row, 10), parseInt(target.dataset.col, 10));
    if(!cell || cell.revealed) return;
    const key = target.dataset.mineCell;
    minesweeper.longPressCellKey = key;
    minesweeper.longPressTimer = setTimeout(()=>{
      minesweeper.longPressTriggered = true;
      minesweeperToggleFlag(cell.row, cell.col);
    }, MINESWEEPER_LONG_PRESS_MS);
  }, listenerOptions);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(eventName => {
    board.addEventListener(eventName, ()=>{
      minesweeperClearLongPressState();
    }, listenerOptions);
  });
  board.addEventListener('contextmenu', (e)=>{
    const target = e.target && e.target.closest ? e.target.closest('[data-mine-cell]') : null;
    if(!target) return;
    e.preventDefault();
    const row = parseInt(target.dataset.row, 10);
    const col = parseInt(target.dataset.col, 10);
    minesweeperMoveCursor(row, col);
    minesweeperToggleFlag(row, col);
  }, listenerOptions);
  board.addEventListener('click', (e)=>{
    const target = e.target && e.target.closest ? e.target.closest('[data-mine-cell]') : null;
    if(!target) return;
    const row = parseInt(target.dataset.row, 10);
    const col = parseInt(target.dataset.col, 10);
    minesweeperMoveCursor(row, col);
    if(minesweeper.longPressTriggered && minesweeper.longPressCellKey === target.dataset.mineCell){
      minesweeperClearLongPressState(true);
      return;
    }
    minesweeperClearLongPressState(true);
    const cell = minesweeperGetCell(row, col);
    if(!cell) return;
    if(cell.revealed){
      minesweeperChordCell(row, col);
      return;
    }
    minesweeperRevealAction(row, col);
  }, listenerOptions);
  document.addEventListener('keydown', (e)=>{
    if(minesweeperHandleKey(e)) e.stopImmediatePropagation();
  }, { ...listenerOptions, capture:true });

  minesweeperPrepareBoard();
  return {
    ready: Promise.resolve(),
    minimize: minesweeperPauseTimer,
    restore: minesweeperResumeTimer,
    destroy: ()=>{
      if(minesweeper.abortController !== abortController) return;
      minesweeperStop();
    },
  };
}

function minesweeperStop(){
  minesweeperStopTimer();
  minesweeper.timerPaused = false;
  minesweeperClearLongPressState(true);
  minesweeper.abortController?.abort();
  if(minesweeper.renderGameToTextHook && window.render_game_to_text === minesweeper.renderGameToTextHook) delete window.render_game_to_text;
  if(minesweeper.advanceTimeHook && window.advanceTime === minesweeper.advanceTimeHook) delete window.advanceTime;
  minesweeper.abortController = null;
  minesweeper.windowElement = null;
  minesweeper.runtimeContext = null;
  minesweeper.renderGameToTextHook = null;
  minesweeper.advanceTimeHook = null;
  minesweeper.els = null;
}

function mountMinesweeperRuntime(host, context){
  if(!host || !context?.windowElement) throw new Error('Minesweeper requires a window content host.');
  let instance = null;
  let inputShield = null;
  try{
    instance = initMinesweeperInWindow(context.windowElement, context);
    inputShield = mountNativeGameRuntimeInputShield(host, context, host.querySelector('.mine-shell'));
    return {
      ...instance,
      focus:()=>inputShield?.update({ focused:true }),
      blur:()=>inputShield?.update({ focused:false }),
      destroy:()=>{
        inputShield?.destroy();
        instance.destroy();
      },
    };
  } catch(error){
    inputShield?.destroy();
    if(minesweeper.windowElement === context.windowElement) minesweeperStop();
    throw error;
  }
}

function minesweeperHandleKey(e){
  if(!isMinesweeperActive()) return false;
  const target = e.target;
  if(target && target.closest && target.closest('input, select, textarea, [contenteditable="true"], [role="textbox"]')) return false;
  const host = minesweeper.runtimeContext?.host;
  if(host && target !== document && target !== document.body && target !== document.documentElement && !host.contains(target)) return false;
  const key = e.key.toLowerCase();
  let handled = true;
  if(key === 'arrowup' || key === 'w') minesweeperMoveCursor(minesweeper.cursor.row - 1, minesweeper.cursor.col, true);
  else if(key === 'arrowdown' || key === 's') minesweeperMoveCursor(minesweeper.cursor.row + 1, minesweeper.cursor.col, true);
  else if(key === 'arrowleft' || key === 'a') minesweeperMoveCursor(minesweeper.cursor.row, minesweeper.cursor.col - 1, true);
  else if(key === 'arrowright' || key === 'd') minesweeperMoveCursor(minesweeper.cursor.row, minesweeper.cursor.col + 1, true);
  else if(key === 'f') minesweeperToggleFlag(minesweeper.cursor.row, minesweeper.cursor.col);
  else if(key === 'x' || key === 'c') minesweeperChordCell(minesweeper.cursor.row, minesweeper.cursor.col);
  else if(key === 'r'){
    minesweeperPrepareBoard();
  } else if(key === 'enter' || key === ' ' || key === 'spacebar'){
    const cell = minesweeperGetCell(minesweeper.cursor.row, minesweeper.cursor.col);
    if(cell){
      if(cell.revealed) minesweeperChordCell(cell.row, cell.col);
      else minesweeperRevealAction(cell.row, cell.col);
    }
  } else handled = false;
  if(handled) e.preventDefault();
  return handled;
}

const DOPE_SKATE_ASSETS = {
  sky: './assets/games/dope-skate/sprites/sky/sky.svg',
  city: './assets/games/dope-skate/sprites/background/city.svg',
  ground: './assets/games/dope-skate/sprites/ground/ground.svg',
  skaterBodyCore: './assets/games/dope-skate/sprites/skater/body-core.svg?v=1',
  skaterBodyCoreStep: './assets/games/dope-skate/sprites/skater/body-core-step.svg?v=1',
  skaterBodyStreet: './assets/games/dope-skate/sprites/skater/body-street.svg?v=1',
  skaterBodyStreetStep: './assets/games/dope-skate/sprites/skater/body-street-step.svg?v=1',
  skaterBodySkeleton: './assets/games/dope-skate/sprites/skater/body-skeleton.svg?v=1',
  skaterBodySkeletonStep: './assets/games/dope-skate/sprites/skater/body-skeleton-step.svg?v=1',
  // Backward-compatible fallback keys.
  skaterBody: './assets/games/dope-skate/sprites/skater/body-core.svg?v=1',
  skaterBodyStep: './assets/games/dope-skate/sprites/skater/body-core-step.svg?v=1',
  deck: './assets/games/dope-skate/sprites/board/board.svg',
  hat: './assets/games/dope-skate/sprites/hat/hat.svg',
  vodka: './assets/games/dope-skate/sprites/obstacles/vodka.svg',
  trash: './assets/games/dope-skate/sprites/obstacles/trash.svg',
  cone: './assets/games/dope-skate/sprites/obstacles/cone.svg',
  rail: './assets/games/dope-skate/sprites/obstacles/rail.svg',
  cd: './assets/games/dope-skate/sprites/collectibles/cd.svg',
  bliss: './assets/games/dope-skate/sprites/collectibles/bliss-letter.svg',
};

const DOPE_SKATE_SPRITES = {
  skater: {
    frameW: 64,
    frameH: 96,
    animations: {
      idle: { file: 'skater-idle', frames: 2, fps: 6, loop: true },
      push: { file: 'skater-push', frames: 4, fps: 10, loop: true },
      ollie: { file: 'skater-ollie', frames: 3, fps: 12, loop: false },
      land: { file: 'skater-land', frames: 2, fps: 12, loop: false },
      air: { file: 'skater-idle', frames: 2, fps: 6, loop: true },
      grind: { file: 'skater-grind-5050', frames: 3, fps: 10, loop: true },
      bail: { file: 'skater-bail', frames: 3, fps: 8, loop: false },
    },
  },
  board: {
    frameW: 96,
    frameH: 24,
    animations: {
      grip: { file: 'board-grip', frames: 1, fps: 0, loop: true },
    },
  },
  wheels: {
    frameW: 16,
    frameH: 16,
    animations: {
      default: { file: 'wheel-default', frames: 1, fps: 0, loop: true },
    },
  },
};

const DOPE_SKATE_SPRITE_VERSION = '3';
const DOPE_SKATE_SPRITE_VARIANTS = {
  skater: new Set([]),
  board: new Set([]),
  wheels: new Set([]),
};

const DOPE_SKATE_DATA_KEY = 'bliss98_dope_skate_data';

const DOPE_SKATE_TRICKS = [
  { id:'ollie', name:'Ollie', points: 120 },
  { id:'kickflip', name:'Kickflip', points: 220 },
  { id:'shuvit', name:'Shuv-it', points: 180 },
  { id:'hardflip', name:'Hardflip', points: 260 },
  { id:'heelflip', name:'Heelflip', points: 220 },
  { id:'varial', name:'Varial Kickflip', points: 280 },
  { id:'laserflip', name:'Laserflip', points: 340 },
  { id:'inward', name:'Inward Heelflip', points: 320 },
  { id:'lateflip', name:'Late Flip', points: 300 },
];

const DOPE_SKATE_GRINDS = [
  { id:'50-50', name:'50-50', pointsPerSec: 140 },
  { id:'boardslide', name:'Boardslide', pointsPerSec: 160 },
  { id:'noseslide', name:'Noseslide', pointsPerSec: 160 },
];

// Difficulty knobs: speed affects base/max speed, spawn affects obstacle gaps, score affects base/combo points.
const DOPE_SKATE_DIFFICULTY = {
  easy: { speed: 0.85, spawn: 1.35, score: 0.7 },
  medium: { speed: 1.0, spawn: 1.0, score: 1.0 },
  hard: { speed: 1.2, spawn: 0.8, score: 1.35 },
};

const DOPE_SKATE_CURVE = {
  easy: { rampSeconds: 96, speedGain: 104, maxGain: 156, spawnTighten: 0.2, reactionBase: 1.58, reactionMin: 1.22 },
  medium: { rampSeconds: 84, speedGain: 122, maxGain: 176, spawnTighten: 0.28, reactionBase: 1.42, reactionMin: 1.06 },
  hard: { rampSeconds: 72, speedGain: 142, maxGain: 196, spawnTighten: 0.35, reactionBase: 1.28, reactionMin: 0.94 },
};

const DOPE_SKATE_COMBAT = {
  comboWindowSec: 1.1,
  perfectLandingMaxAgeSec: 0.92,
  perfectLandingMaxImpact: 460,
  sketchyLandingMinImpact: 620,
};

const DOPE_SKATE_MISSION_TIERS = [
  { key: 'easy', minRunTime: 0 },
  { key: 'medium', minRunTime: 45 },
  { key: 'hard', minRunTime: 100 },
];

const DOPE_SKATE_MISSION_TEMPLATES = [
  {
    id: 'grind-chain',
    type: 'grindCount',
    tiers: {
      easy: { label: 'Hit 3 grinds', target: 3, rewardCd: 2, rewardScore: 260 },
      medium: { label: 'Hit 5 grinds', target: 5, rewardCd: 3, rewardScore: 360 },
      hard: { label: 'Hit 7 grinds', target: 7, rewardCd: 4, rewardScore: 460 },
    },
  },
  {
    id: 'combo-builder',
    type: 'comboMultiplier',
    tiers: {
      easy: { label: 'Land a 5x combo', target: 5, rewardCd: 3, rewardScore: 340 },
      medium: { label: 'Land a 7x combo', target: 7, rewardCd: 4, rewardScore: 470 },
      hard: { label: 'Land a 9x combo', target: 9, rewardCd: 5, rewardScore: 620 },
    },
  },
  {
    id: 'cd-crate',
    type: 'cdCollect',
    tiers: {
      easy: { label: 'Collect 4 CDs', target: 4, rewardCd: 2, rewardScore: 230 },
      medium: { label: 'Collect 6 CDs', target: 6, rewardCd: 3, rewardScore: 330 },
      hard: { label: 'Collect 8 CDs', target: 8, rewardCd: 4, rewardScore: 430 },
    },
  },
  {
    id: 'clean-landing',
    type: 'cleanLanding',
    tiers: {
      easy: { label: 'Land 2 clean combos', target: 2, rewardCd: 2, rewardScore: 300 },
      medium: { label: 'Land 3 clean combos', target: 3, rewardCd: 3, rewardScore: 410 },
      hard: { label: 'Land 4 clean combos', target: 4, rewardCd: 4, rewardScore: 540 },
    },
  },
];

const DOPE_SKATE_SPAWN_PATTERNS = [
  {
    id: 'warmup-cone',
    minSpeed: 0,
    maxSpeed: 999,
    length: 360,
    events: [
      { offset: 0, type: 'obstacle', obstacleKey: 'cone', lane: 0 },
      { offset: 180, type: 'cd', lane: 'mid' },
    ],
  },
  {
    id: 'double-lane',
    minSpeed: 210,
    maxSpeed: 999,
    length: 470,
    events: [
      { offset: 0, type: 'obstacle', obstacleKey: 'trash', lane: -6 },
      { offset: 240, type: 'obstacle', obstacleKey: 'cone', lane: 0 },
      { offset: 330, type: 'cd', lane: 'high' },
    ],
  },
  {
    id: 'rail-flow',
    minSpeed: 240,
    maxSpeed: 999,
    length: 540,
    events: [
      { offset: 0, type: 'obstacle', obstacleKey: 'cone', lane: 0 },
      { offset: 230, type: 'rail', kind: 'short' },
      { offset: 360, type: 'cd', lane: 'mid' },
    ],
  },
  {
    id: 'vodka-pressure',
    minSpeed: 260,
    maxSpeed: 999,
    length: 560,
    events: [
      { offset: 0, type: 'obstacle', obstacleKey: 'vodka', lane: 0 },
      { offset: 300, type: 'obstacle', obstacleKey: 'trash', lane: -6 },
      { offset: 420, type: 'cd', lane: 'low' },
    ],
  },
  {
    id: 'rail-bliss',
    minSpeed: 280,
    maxSpeed: 999,
    length: 620,
    events: [
      { offset: 0, type: 'obstacle', obstacleKey: 'cone', lane: 0 },
      { offset: 250, type: 'rail', kind: 'long' },
      { offset: 420, type: 'bliss', lane: 'high' },
    ],
  },
  {
    id: 'double-rail-tech',
    minSpeed: 260,
    maxSpeed: 999,
    length: 760,
    events: [
      { offset: 120, type: 'rail', kind: 'double' },
      { offset: 290, type: 'cd', lane: 'mid' },
      { offset: 430, type: 'rail', kind: 'short' },
    ],
  },
  {
    id: 'recovery-line',
    minSpeed: 0,
    maxSpeed: 999,
    length: 420,
    events: [
      { offset: 120, type: 'cd', lane: 'mid' },
      { offset: 260, type: 'obstacle', obstacleKey: 'cone', lane: 0 },
    ],
  },
];

const DOPE_SKATE_SHOP = {
  ground: [
    { id:'classic', name:'Classic Asphalt', cost: 0, asset:'ground' },
    { id:'night', name:'Night Asphalt', cost: 120, asset:'ground' },
  ],
  background: [
    { id:'city', name:'City Lights', cost: 0, asset:'city' },
    { id:'industrial', name:'Industrial Blocks', cost: 180, asset:'city' },
  ],
  sky: [
    { id:'sky', name:'Clean Sky', cost: 0, asset:'sky' },
    { id:'sunset', name:'Sunset Haze', cost: 140, asset:'sky' },
  ],
  skater: [
    { id:'core', name:'Core Skater', cost: 0, bodyAsset:'skaterBodyCore', stepAsset:'skaterBodyCoreStep' },
    { id:'street', name:'Street Fit', cost: 220, bodyAsset:'skaterBodyStreet', stepAsset:'skaterBodyStreetStep' },
    { id:'skeleton', name:'Skeleton Bones', cost: 6666, bodyAsset:'skaterBodySkeleton', stepAsset:'skaterBodySkeletonStep' },
  ],
  hat: [
    { id:'none', name:'No Cap', cost: 0, asset:null },
    { id:'red', name:'Red Cap', cost: 0, asset:'hat' },
    { id:'black', name:'Black Cap', cost: 90, asset:'hat' },
  ],
  board: [
    { id:'classic', name:'Classic Deck', cost: 0, asset:'board' },
    { id:'chrome', name:'Chrome Deck', cost: 200, asset:'board' },
  ],
  wheels: [
    { id:'black', name:'Black Wheels', cost: 0, asset:'wheels' },
    { id:'blue', name:'Blue Wheels', cost: 110, asset:'wheels' },
  ],
};

        let dopeSkate = {
  windowElement: null,
  runtimeContext: null,
  abortController: null,
  canvas: null,
  ctx: null,
  els: null,
  width: 640,
  height: 360,
  groundHeight: 64,
  player: null,
  obstacles: [],
  rails: [],
  collectibles: [],
  particles: [],
  spawn: {
    nextPatternDist: 220,
    queue: [],
    lastPatternId: null,
    nextLetterDist: 880,
  },
  lastObstacleDist: 0,
  lastRailDist: 0,
  lastObstacleLane: 0,
  speed: 240,
  baseSpeed: 240,
  maxSpeed: 420,
  baseMaxSpeed: 420,
  accel: 8,
  gravity: 1500,
  jumpVel: -420,
  jumpHoldMax: 0.22,
  jumpHoldForce: 1700,
  time: 0,
  distance: 0,
  scoreBase: 0,
  comboBank: 0,
  scoreTotal: 0,
  cds: 0,
  blissCounts: { B: 0, L: 0, I: 0, S: 0 },
  combo: {
    points: 0,
    tricks: [],
    unique: new Set(),
    multiplier: 1,
    active: false,
    lastLandingQuality: '',
  },
  comboWindow: DOPE_SKATE_COMBAT.comboWindowSec,
  running: false,
  paused: false,
  gameOver: false,
  started: false,
  raf: null,
  lastTime: 0,
  assets: null,
  assetsReady: false,
  assetsLoading: false,
  sprites: null,
  spritesReady: false,
  spritesLoading: null,
  spriteKey: '',
  spriteDirty: false,
  previewSprites: null,
  previewSpriteKey: '',
  previewSpritesLoading: null,
  offsets: { sky: 0, city: 0, ground: 0 },
  inputs: { left: false, right: false },
  jumpHeld: false,
  jumpBufferUntil: 0,
  lastGroundedAt: 0,
  lastTrickAt: 0,
  lastTrickId: null,
  cameraShake: 0,
  gamepad: {
    jump: false,
    trick1: false,
    trick2: false,
    trick3: false,
    up: false,
    down: false,
    left: false,
    right: false,
    confirm: false,
    back: false,
    close: false,
    start: false,
  },
  data: null,
  audio: {
    ctx: null,
    masterGain: null,
    voices: new Set(),
    settings: null,
    enabled: false,
    unlocked: false,
  },
  shopCategory: 'skater',
  equippedAssets: null,
  equippedDirty: true,
  preview: null,
  difficulty: 'medium',
  spawnMultiplier: 1,
  baseSpawnMultiplier: 1,
  scoreMultiplier: 1,
  baseScoreMultiplier: 1,
  runTime: 0,
  reactionWindowSec: 1.35,
  runPace: 0,
  mission: null,
  missionCompleted: 0,
  missionStreak: 0,
  landingFeedback: { state: '', text: '', timer: 0 },
  renderScaleX: 1,
  renderScaleY: 1,
  menuPanel: 'play',
  menuFocusEl: null,
  lastSkaterSheet: null,
  lastSkaterFrame: 0,
  anim: { state: 'idle', t: 0, frame: 0 },
  renderDpr: 1,
  renderTargetW: 0,
  renderTargetH: 0,
  resizeObserver: null,
  resizeRaf: null,
  resizeHandler: null,
  lastComboHtml: '',
  lastBlissKey: '',
  startQueued: false,
};

function loadDopeSkateHighScore(){
  try{
    const raw = safeStorage.getItem(DOPE_SKATE_HIGH_KEY);
    const parsed = parseInt(raw || '0', 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveDopeSkateHighScore(score){
  try{ safeStorage.setItem(DOPE_SKATE_HIGH_KEY, String(score)); } catch {}
}

function getDopeSkateDefaultData(){
  return {
    wallet: 0,
    owned: {
      ground: ['classic'],
      background: ['city'],
      sky: ['sky'],
      skater: ['core'],
      hat: ['red', 'none'],
      board: ['classic'],
      wheels: ['black'],
    },
    equipped: {
      ground: 'classic',
      background: 'city',
      sky: 'sky',
      skater: 'core',
      hat: 'red',
      board: 'classic',
      wheels: 'black',
    },
    settings: {
      difficulty: 'medium',
      sfx: true,
      hitboxes: false,
    },
  };
}

function loadDopeSkateData(){
  try{
    const raw = safeStorage.getItem(DOPE_SKATE_DATA_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && parsed.owned && parsed.equipped) return normalizeDopeSkateData(parsed);
    }
  } catch {}
  return getDopeSkateDefaultData();
}

function saveDopeSkateData(data){
  try{
    safeStorage.setItem(DOPE_SKATE_DATA_KEY, JSON.stringify(data));
  } catch {}
}

function normalizeDopeSkateData(data){
  const defaults = getDopeSkateDefaultData();
  const out = data && typeof data === 'object' ? data : {};
  out.wallet = typeof out.wallet === 'number' && Number.isFinite(out.wallet) ? out.wallet : defaults.wallet;
  out.owned = out.owned && typeof out.owned === 'object' ? out.owned : {};
  out.equipped = out.equipped && typeof out.equipped === 'object' ? out.equipped : {};
  out.settings = out.settings && typeof out.settings === 'object' ? out.settings : {};
  out.settings.difficulty = ['easy', 'medium', 'hard'].includes(out.settings.difficulty) ? out.settings.difficulty : defaults.settings.difficulty;
  out.settings.sfx = typeof out.settings.sfx === 'boolean' ? out.settings.sfx : defaults.settings.sfx;
  out.settings.hitboxes = typeof out.settings.hitboxes === 'boolean' ? out.settings.hitboxes : defaults.settings.hitboxes;

  Object.keys(defaults.owned).forEach(cat => {
    if(!Array.isArray(out.owned[cat]) || out.owned[cat].length === 0){
      out.owned[cat] = [...defaults.owned[cat]];
    }
    if(!out.equipped[cat]){
      out.equipped[cat] = defaults.equipped[cat];
    }
    if(!out.owned[cat].includes(out.equipped[cat])){
      out.owned[cat].push(out.equipped[cat]);
    }
  });
  return out;
}

function getDopeSkatePreviewState(){
  if(!state.dopeSkate.preview){
    state.dopeSkate.preview = { active: false, loadout: {}, selectedCategory: null, selectedItemId: null };
  }
  return state.dopeSkate.preview;
}

function dopeSkateClearPreview(){
  const preview = getDopeSkatePreviewState();
  preview.active = false;
  preview.loadout = {};
  preview.selectedCategory = null;
  preview.selectedItemId = null;
}

function dopeSkateSetPreview(category, itemId){
  const preview = getDopeSkatePreviewState();
  preview.active = true;
  preview.selectedCategory = category;
  preview.selectedItemId = itemId;
  preview.loadout = { ...preview.loadout, [category]: itemId };
}

function dopeSkateGetDifficultySettings(){
  const data = dopeSkate.data || getDopeSkateDefaultData();
  const difficulty = data.settings && data.settings.difficulty ? data.settings.difficulty : 'medium';
  return DOPE_SKATE_DIFFICULTY[difficulty] || DOPE_SKATE_DIFFICULTY.medium;
}

function dopeSkateApplySettings(){
  const settings = dopeSkateGetDifficultySettings();
  const difficulty = dopeSkate.data && dopeSkate.data.settings ? dopeSkate.data.settings.difficulty : 'medium';
  dopeSkate.difficulty = difficulty;
  dopeSkate.baseSpawnMultiplier = settings.spawn;
  dopeSkate.baseScoreMultiplier = settings.score;
  dopeSkate.spawnMultiplier = settings.spawn;
  dopeSkate.scoreMultiplier = settings.score;
}

function dopeSkateGetCurveProfile(){
  return DOPE_SKATE_CURVE[dopeSkate.difficulty] || DOPE_SKATE_CURVE.medium;
}

function dopeSkateGetReactionWindowSeconds(){
  const profile = dopeSkateGetCurveProfile();
  const eased = 1 - Math.pow(1 - dopeSkate.runPace, 2);
  return clamp(profile.reactionBase - (profile.reactionBase - profile.reactionMin) * eased, profile.reactionMin, profile.reactionBase);
}

function dopeSkateGetSpawnLeadOffset(base = 24, jitter = 0){
  const reaction = Math.max(0.85, dopeSkate.reactionWindowSec || dopeSkateGetReactionWindowSeconds());
  const randomJitter = jitter > 0 ? (Math.random() * jitter) : 0;
  return Math.round(Math.max(56, dopeSkate.speed * reaction + base + randomJitter));
}

function dopeSkateUpdateDifficultyCurve(dt){
  dopeSkate.runTime += dt;
  const profile = dopeSkateGetCurveProfile();
  const raw = clamp(dopeSkate.runTime / profile.rampSeconds, 0, 1);
  const eased = 1 - Math.pow(1 - raw, 2);
  dopeSkate.runPace = eased;
  dopeSkate.reactionWindowSec = dopeSkateGetReactionWindowSeconds();
  dopeSkate.spawnMultiplier = clamp(dopeSkate.baseSpawnMultiplier * (1 - profile.spawnTighten * eased), 0.72, 1.7);
  dopeSkate.scoreMultiplier = dopeSkate.baseScoreMultiplier * (1 + 0.2 * eased);

  const targetCruise = dopeSkate.baseSpeed + profile.speedGain * eased;
  const targetMax = dopeSkate.baseMaxSpeed + profile.maxGain * eased;
  dopeSkate.maxSpeed = targetMax;
  const accelBoost = dopeSkate.accel * (1 + 0.28 * eased);
  if(dopeSkate.speed < targetCruise){
    dopeSkate.speed = Math.min(targetCruise, dopeSkate.speed + accelBoost * dt * 1.2);
  } else {
    dopeSkate.speed = Math.min(dopeSkate.maxSpeed, dopeSkate.speed + accelBoost * dt);
  }
}

function dopeSkateGetMissionTierKey(runTime = dopeSkate.runTime){
  let tier = 'easy';
  DOPE_SKATE_MISSION_TIERS.forEach(step => {
    if(runTime >= step.minRunTime) tier = step.key;
  });
  return tier;
}

function dopeSkateGetMissionStreakMultiplier(streak = dopeSkate.missionStreak){
  const safeStreak = Math.max(0, streak || 0);
  return 1 + Math.min(0.72, safeStreak * 0.12);
}

function dopeSkateChooseMission(excludeTemplateId = ''){
  const tier = dopeSkateGetMissionTierKey();
  const pool = DOPE_SKATE_MISSION_TEMPLATES.filter(m => m.tiers && m.tiers[tier]);
  const filtered = pool.filter(m => m.id !== excludeTemplateId);
  const source = filtered.length ? filtered : pool;
  if(!source.length) return null;
  const pick = source[Math.floor(Math.random() * source.length)];
  const cfg = pick.tiers[tier];
  const rewardMult = dopeSkateGetMissionStreakMultiplier();
  const rewardCd = Math.max(1, Math.round((cfg.rewardCd || 1) * rewardMult));
  const rewardScore = Math.max(80, Math.round((cfg.rewardScore || 120) * rewardMult));
  return {
    id: `${pick.id}-${tier}`,
    templateId: pick.id,
    tier,
    label: cfg.label,
    type: pick.type,
    target: cfg.target,
    rewardCd,
    rewardScore,
    rewardMult,
    progress: 0,
    completed: false,
  };
}

function dopeSkateAssignMission(excludeTemplateId = ''){
  dopeSkate.mission = dopeSkateChooseMission(excludeTemplateId);
}

function dopeSkateSetLandingFeedback(stateLabel, text, duration = 0.9){
  dopeSkate.landingFeedback.state = stateLabel || '';
  dopeSkate.landingFeedback.text = text || '';
  dopeSkate.landingFeedback.timer = Math.max(0, duration || 0);
}

function dopeSkateUpdateLandingFeedback(dt){
  if(!dopeSkate.landingFeedback) return;
  if(dopeSkate.landingFeedback.timer > 0){
    dopeSkate.landingFeedback.timer = Math.max(0, dopeSkate.landingFeedback.timer - dt);
    if(dopeSkate.landingFeedback.timer === 0){
      dopeSkate.landingFeedback.state = '';
      dopeSkate.landingFeedback.text = '';
    }
  }
}

function dopeSkateMissionProgress(type, amount = 1, value = 0){
  const m = dopeSkate.mission;
  if(!m || m.completed) return;
  if(type === 'grindCount' && m.type === 'grindCount'){
    m.progress += amount;
  }
  if(type === 'cdCollect' && m.type === 'cdCollect'){
    m.progress += amount;
  }
  if(type === 'cleanLanding' && m.type === 'cleanLanding'){
    m.progress += amount;
  }
  if(type === 'comboMultiplier' && m.type === 'comboMultiplier'){
    m.progress = Math.max(m.progress, value);
  }

  if(m.progress >= m.target){
    m.completed = true;
    const rewardCd = m.rewardCd || 0;
    const rewardScore = m.rewardScore || 0;
    dopeSkate.cds += rewardCd;
    dopeSkate.comboBank += rewardScore;
    dopeSkate.scoreTotal = dopeSkate.scoreBase + dopeSkate.comboBank;
    dopeSkate.missionCompleted += 1;
    dopeSkate.missionStreak += 1;
    dopeSkateSpawnTrickText(`Mission +${rewardCd} CD`);
    dopeSkateSpawnTrickText(`+${rewardScore} pts`);
    dopeSkateSpawnTrickText(`Streak x${dopeSkate.missionStreak}`);
    dopeSkateSetLandingFeedback('mission', `Mission clear +${rewardCd} CD (x${dopeSkate.missionStreak})`, 1.25);
    dopeSkateAddCameraShake(1.3);
    dopeSkateAssignMission(m.templateId || m.id);
  }
}

function dopeSkateIsSfxEnabled(){
  if(!dopeSkate.data || !dopeSkate.data.settings) return true;
  return !!dopeSkate.data.settings.sfx;
}

function dopeSkateGetSpriteVariantSuffix(category, equippedId, fallbackId){
  if(!equippedId || equippedId === fallbackId) return '';
  const variants = DOPE_SKATE_SPRITE_VARIANTS[category];
  if(!variants || !variants.has(equippedId)) return '';
  return `_${equippedId}`;
}

function getSkaterSpritePath(animName, equipped){
  const skaterId = equipped && equipped.skater ? equipped.skater : 'core';
  const variant = dopeSkateGetSpriteVariantSuffix('skater', skaterId, 'core');
  return `./assets/games/dope-skate/skater/${DOPE_SKATE_SPRITES.skater.animations[animName].file}${variant}.png?v=${DOPE_SKATE_SPRITE_VERSION}`;
}

function getBoardSpritePath(equipped){
  const boardId = equipped && equipped.board ? equipped.board : 'classic';
  const variant = dopeSkateGetSpriteVariantSuffix('board', boardId, 'classic');
  return `./assets/games/dope-skate/board/${DOPE_SKATE_SPRITES.board.animations.grip.file}${variant}.png?v=${DOPE_SKATE_SPRITE_VERSION}`;
}

function getWheelSpritePath(equipped){
  const wheelId = equipped && equipped.wheels ? equipped.wheels : 'black';
  const variant = dopeSkateGetSpriteVariantSuffix('wheels', wheelId, 'black');
  return `./assets/games/dope-skate/wheels/${DOPE_SKATE_SPRITES.wheels.animations.default.file}${variant}.png?v=${DOPE_SKATE_SPRITE_VERSION}`;
}

function loadSpriteSheet(path, frameW, frameH, frames, fps, loop){
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve({ img, frameW, frameH, frames, fps, loop, ok:true });
    img.onerror = () => {
      const fallback = path.replace(/\.png$/i, '_00.png');
      if(fallback === path){
        resolve(null);
        return;
      }
      const img2 = new Image();
      img2.onload = () => resolve({ img: img2, frameW, frameH, frames: 1, fps: 0, loop: true, ok:true });
      img2.onerror = () => resolve(null);
      img2.src = fallback;
    };
    img.src = path;
  });
}

function dopeSkateLoadSprites(equipped){
  const eq = equipped || (dopeSkate.data ? dopeSkate.data.equipped : {});
  const spriteKey = JSON.stringify({
    skater: eq && eq.skater ? eq.skater : 'core',
    board: eq && eq.board ? eq.board : 'classic',
    wheels: eq && eq.wheels ? eq.wheels : 'black',
    v: DOPE_SKATE_SPRITE_VERSION,
  });
  if(dopeSkate.spriteKey === spriteKey && dopeSkate.sprites && !dopeSkate.spriteDirty){
    return Promise.resolve(dopeSkate.sprites);
  }
  dopeSkate.spriteDirty = false;
  dopeSkate.spriteKey = spriteKey;
  dopeSkate.spritesReady = false;
  const skaterAnims = DOPE_SKATE_SPRITES.skater.animations;
  const boardAnim = DOPE_SKATE_SPRITES.board.animations.grip;
  const wheelAnim = DOPE_SKATE_SPRITES.wheels.animations.default;

  const skaterLoads = Object.keys(skaterAnims).map(key => {
    const cfg = skaterAnims[key];
    return loadSpriteSheet(getSkaterSpritePath(key, eq), DOPE_SKATE_SPRITES.skater.frameW, DOPE_SKATE_SPRITES.skater.frameH, cfg.frames, cfg.fps, cfg.loop)
      .then(sheet => ({ key, sheet }));
  });
  const boardLoad = loadSpriteSheet(getBoardSpritePath(eq), DOPE_SKATE_SPRITES.board.frameW, DOPE_SKATE_SPRITES.board.frameH, boardAnim.frames, boardAnim.fps, boardAnim.loop)
    .then(sheet => ({ sheet }));
  const wheelLoad = loadSpriteSheet(getWheelSpritePath(eq), DOPE_SKATE_SPRITES.wheels.frameW, DOPE_SKATE_SPRITES.wheels.frameH, wheelAnim.frames, wheelAnim.fps, wheelAnim.loop)
    .then(sheet => ({ sheet }));

  dopeSkate.spritesLoading = Promise.all([Promise.all(skaterLoads), boardLoad, wheelLoad]).then(([skaters, boardRes, wheelRes]) => {
    const skaterSheets = {};
    skaters.forEach(item => { skaterSheets[item.key] = item.sheet; });
    dopeSkate.sprites = {
      skater: skaterSheets,
      board: boardRes ? boardRes.sheet : null,
      wheels: wheelRes ? wheelRes.sheet : null,
    };
    dopeSkate.spritesReady = true;
    return dopeSkate.sprites;
  });
  return dopeSkate.spritesLoading;
}

function dopeSkateLoadPreviewSprites(loadout){
  const eq = loadout || {};
  const spriteKey = JSON.stringify({
    skater: eq && eq.skater ? eq.skater : 'core',
    board: eq && eq.board ? eq.board : 'classic',
    wheels: eq && eq.wheels ? eq.wheels : 'black',
    v: DOPE_SKATE_SPRITE_VERSION,
  });
  if(dopeSkate.previewSpriteKey === spriteKey && dopeSkate.previewSprites){
    return Promise.resolve(dopeSkate.previewSprites);
  }
  dopeSkate.previewSpriteKey = spriteKey;
  const idleCfg = DOPE_SKATE_SPRITES.skater.animations.idle;
  const boardCfg = DOPE_SKATE_SPRITES.board.animations.grip;
  const wheelCfg = DOPE_SKATE_SPRITES.wheels.animations.default;
  dopeSkate.previewSpritesLoading = Promise.all([
    loadSpriteSheet(getSkaterSpritePath('idle', eq), DOPE_SKATE_SPRITES.skater.frameW, DOPE_SKATE_SPRITES.skater.frameH, idleCfg.frames, idleCfg.fps, idleCfg.loop),
    loadSpriteSheet(getBoardSpritePath(eq), DOPE_SKATE_SPRITES.board.frameW, DOPE_SKATE_SPRITES.board.frameH, boardCfg.frames, boardCfg.fps, boardCfg.loop),
    loadSpriteSheet(getWheelSpritePath(eq), DOPE_SKATE_SPRITES.wheels.frameW, DOPE_SKATE_SPRITES.wheels.frameH, wheelCfg.frames, wheelCfg.fps, wheelCfg.loop),
  ]).then(([skater, board, wheels]) => {
    dopeSkate.previewSprites = { skater, board, wheels };
    return dopeSkate.previewSprites;
  });
  return dopeSkate.previewSpritesLoading;
}

function isDopeSkateActive(){
  if(state.activeWindowId === 'dope-skate'){
    return !!dopeSkate.windowElement?.isConnected && (!dopeSkate.runtimeContext || dopeSkate.runtimeContext.isFocused());
  }
  // Legacy fallback for old embedded mode.
  return state.activeWindowId === 'games' && state.games.view === 'dope-skate';
}

function loadDopeSkateAssets(){
  const entries = Object.entries(DOPE_SKATE_ASSETS);
  const promises = entries.map(([key, src]) => new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve([key, img]);
    img.onerror = () => resolve([key, null]);
    img.src = src;
  }));
  return Promise.all(promises).then(results => {
    const out = {};
    results.forEach(([key, img]) => { out[key] = img; });
    return out;
  });
}

function dopeSkateLoadAssets(){
  if(dopeSkate.assetsReady) return Promise.resolve(dopeSkate.assets);
  if(dopeSkate.assetsLoading) return dopeSkate.assetsLoading;
  dopeSkate.assetsLoading = loadDopeSkateAssets().then(assets => {
    dopeSkate.assets = assets;
    dopeSkate.assetsReady = true;
    dopeSkate.assetsLoading = null;
    dopeSkate.equippedDirty = true;
    dopeSkateLoadSprites(dopeSkate.data ? dopeSkate.data.equipped : null);
    dopeSkateDraw();
    dopeSkateRenderShop();
    if(dopeSkate.startQueued){
      dopeSkateLoadSprites(dopeSkate.data ? dopeSkate.data.equipped : null).then(()=>{
        if(dopeSkate.startQueued){
          dopeSkate.startQueued = false;
          dopeSkateStartRun();
        }
      });
    }
    return assets;
  });
  return dopeSkate.assetsLoading;
}

function fitSkateCanvas(){
  if(!dopeSkate.canvas || !dopeSkate.ctx || !dopeSkate.els) return;
  const wrap = dopeSkate.els.canvasWrap || dopeSkate.canvas.parentElement;
  if(!wrap) return;
  // Measure container only; never drive layout from canvas to avoid resize feedback loops.
  const rect = wrap.getBoundingClientRect();
  const scale = Math.min(rect.width / dopeSkate.width, rect.height / dopeSkate.height);
  let targetW = Math.max(1, Math.floor(dopeSkate.width * scale));
  let targetH = Math.max(1, Math.floor(dopeSkate.height * scale));
  if(!Number.isFinite(targetW) || !Number.isFinite(targetH)) return;
  if(targetW === 0 || targetH === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if(targetW === dopeSkate.renderTargetW && targetH === dopeSkate.renderTargetH && dpr === dopeSkate.renderDpr) return;

  dopeSkate.renderTargetW = targetW;
  dopeSkate.renderTargetH = targetH;
  dopeSkate.renderDpr = dpr;
  dopeSkate.renderScaleX = targetW / dopeSkate.width;
  dopeSkate.renderScaleY = targetH / dopeSkate.height;

  if(dopeSkate.canvas.style.width !== `${targetW}px`) dopeSkate.canvas.style.width = `${targetW}px`;
  if(dopeSkate.canvas.style.height !== `${targetH}px`) dopeSkate.canvas.style.height = `${targetH}px`;

  const internalW = Math.max(1, Math.floor(targetW * dpr));
  const internalH = Math.max(1, Math.floor(targetH * dpr));
  if(dopeSkate.canvas.width !== internalW) dopeSkate.canvas.width = internalW;
  if(dopeSkate.canvas.height !== internalH) dopeSkate.canvas.height = internalH;
  dopeSkate.ctx.imageSmoothingEnabled = false;
}

function dopeSkateIsInteractiveTarget(target){
  if(!target || !target.closest) return false;
  return Boolean(target.closest('[data-skate-action], [data-skate-tab], [data-skate-shop-tab], .skate-btn, button, a, input, select, textarea'));
}

function initDopeSkateInWindow(winEl, context){
  const root = winEl || document.getElementById('win_dope-skate') || document.getElementById('win_games');
  if(!root) return false;
  if(dopeSkate.windowElement && dopeSkate.windowElement !== root){
    throw new Error('Dope Skate already has an active window instance.');
  }
  const canvas = root.querySelector('#skateCanvas');
  const screen = root.querySelector('#skateScreen');
  if(!canvas || !screen) return false;

  dopeSkate.abortController?.abort();
  dopeSkate.abortController = new AbortController();
  const listenerOptions = { signal:dopeSkate.abortController.signal };
  dopeSkate.windowElement = root;
  dopeSkate.runtimeContext = context || null;

  dopeSkate.canvas = canvas;
  dopeSkate.ctx = canvas.getContext('2d');
  dopeSkate.ctx.imageSmoothingEnabled = false;
  dopeSkate.renderTargetW = 0;
  dopeSkate.renderTargetH = 0;
  dopeSkate.renderScaleX = 1;
  dopeSkate.renderScaleY = 1;
  const mobile = isMobileGameMode();
  if(mobile){
    // Mobile uses Start/select controls, so the top-right menu button is redundant
    // and can overlap OS window controls.
    const topbarActions = root.querySelector('.game-player-actions');
    if(topbarActions) topbarActions.remove();
  }
  dopeSkate.width = 640;
  dopeSkate.height = mobile ? 640 : 360;
  canvas.width = dopeSkate.width;
  canvas.height = dopeSkate.height;
  dopeSkate.groundHeight = 64;

  dopeSkate.els = {
    screen,
    menuOverlay: root.querySelector('#skateMenuOverlay'),
    overOverlay: root.querySelector('#skateOverOverlay'),
    canvasWrap: root.querySelector('.skate-canvas-wrap'),
    hud: root.querySelector('#skateHud'),
    score: root.querySelector('[data-skate-score]'),
    best: root.querySelector('[data-skate-best]'),
    cds: root.querySelector('[data-skate-cds]'),
    combo: root.querySelector('[data-skate-combo]'),
    comboList: root.querySelector('[data-skate-combo-list]'),
    comboMeter: root.querySelector('[data-skate-combo-meter]'),
    landingIndicator: root.querySelector('[data-skate-landing-indicator]'),
    missionBox: root.querySelector('[data-skate-mission-box]'),
    missionTitle: root.querySelector('[data-skate-mission-title]'),
    missionCount: root.querySelector('[data-skate-mission-count]'),
    missionMeter: root.querySelector('[data-skate-mission-meter]'),
    missionTier: root.querySelector('[data-skate-mission-tier]'),
    missionStreak: root.querySelector('[data-skate-mission-streak]'),
    missionReward: root.querySelector('[data-skate-mission-reward]'),
    overScore: root.querySelector('[data-skate-over-score]'),
    overBase: root.querySelector('[data-skate-over-base]'),
    overCombo: root.querySelector('[data-skate-over-combo]'),
    overBliss: root.querySelector('[data-skate-over-bliss]'),
    overCds: root.querySelector('[data-skate-over-cds]'),
    overBest: root.querySelector('[data-skate-over-best]'),
    localBest: root.querySelector('[data-skate-local-best]'),
    globalBest: root.querySelector('[data-skate-global-best]'),
    wallet: root.querySelector('[data-skate-wallet]'),
    shopList: root.querySelector('[data-skate-shop-list]'),
    previewStage: root.querySelector('[data-skate-preview-stage]'),
    previewStatus: root.querySelector('[data-skate-preview-status]'),
    previewReset: root.querySelector('[data-skate-preview-reset]'),
    equippedList: root.querySelector('[data-skate-equipped-list]'),
    balance: root.querySelector('#skateBalance'),
    balanceIndicator: root.querySelector('[data-skate-balance-indicator]'),
    bliss: root.querySelector('[data-skate-bliss]'),
    difficultySelect: root.querySelector('[data-skate-setting="difficulty"]'),
    sfxToggle: root.querySelector('[data-skate-setting="sfx"]'),
    hitboxToggle: root.querySelector('[data-skate-setting="hitboxes"]'),
    shopTabs: Array.from(root.querySelectorAll('[data-skate-shop-tab]')),
    tabs: Array.from(root.querySelectorAll('[data-skate-tab]')),
    actionButtons: Array.from(root.querySelectorAll('[data-skate-action]')),
    resumeButtons: Array.from(root.querySelectorAll('[data-skate-action="resume"]')),
  };

  if(typeof state.dopeSkate.highScore !== 'number' || Number.isNaN(state.dopeSkate.highScore)){
    state.dopeSkate.highScore = loadDopeSkateHighScore();
  }
  if(!dopeSkate.data){
    dopeSkate.data = loadDopeSkateData();
    saveDopeSkateData(dopeSkate.data);
  }
  dopeSkate.equippedDirty = true;
  dopeSkate.spriteDirty = true;
  dopeSkate.preview = getDopeSkatePreviewState();
  dopeSkateApplySettings();
  dopeSkateLoadSprites(dopeSkate.data ? dopeSkate.data.equipped : null);

  dopeSkate.els.tabs.forEach(btn => {
    btn.addEventListener('click', ()=>{
      dopeSkateSetPanel(btn.dataset.skateTab || 'play');
    }, listenerOptions);
  });
  dopeSkate.els.shopTabs.forEach(btn => {
    btn.addEventListener('click', ()=>{
      dopeSkateSetShopCategory(btn.dataset.skateShopTab || 'skater');
    }, listenerOptions);
  });

  dopeSkate.els.actionButtons.forEach(btn => {
    btn.addEventListener('click', (e)=>{
      const action = btn.dataset.skateAction;
      if(action === 'start'){
        dopeSkateStartRun();
      } else if(action === 'retry'){
        dopeSkateStartRun();
      } else if(action === 'menu'){
        dopeSkateShowMenu('play');
      } else if(action === 'resume'){
        dopeSkateHideMenu();
      } else if(action === 'revert-preview'){
        dopeSkateClearPreview();
        dopeSkateRenderShop();
      } else if(action === 'jump'){
        dopeSkateRegisterJump();
      } else if(action === 'trick1'){
        dopeSkateRegisterTrick('trick1');
      } else if(action === 'trick2'){
        dopeSkateRegisterTrick('trick2');
      } else if(action === 'trick3'){
        dopeSkateRegisterTrick('trick3');
      }
    }, listenerOptions);
  });

  if(dopeSkate.els.difficultySelect){
    dopeSkate.els.difficultySelect.addEventListener('change', ()=>{
      if(!dopeSkate.data) return;
      dopeSkate.data.settings = dopeSkate.data.settings || {};
      dopeSkate.data.settings.difficulty = dopeSkate.els.difficultySelect.value;
      saveDopeSkateData(dopeSkate.data);
      dopeSkateApplySettings();
    }, listenerOptions);
  }
  if(dopeSkate.els.sfxToggle){
    dopeSkate.els.sfxToggle.addEventListener('click', ()=>{
      if(!dopeSkate.data) return;
      dopeSkate.data.settings = dopeSkate.data.settings || {};
      dopeSkate.data.settings.sfx = !dopeSkate.data.settings.sfx;
      dopeSkate.els.sfxToggle.dataset.enabled = dopeSkate.data.settings.sfx ? '1' : '0';
      dopeSkate.els.sfxToggle.textContent = dopeSkate.data.settings.sfx ? t('skate.settings.sfxOn') : t('skate.settings.sfxOff');
      saveDopeSkateData(dopeSkate.data);
    }, listenerOptions);
  }
  if(dopeSkate.els.hitboxToggle){
    dopeSkate.els.hitboxToggle.addEventListener('click', ()=>{
      if(!dopeSkate.data) return;
      dopeSkate.data.settings = dopeSkate.data.settings || {};
      dopeSkate.data.settings.hitboxes = !dopeSkate.data.settings.hitboxes;
      dopeSkate.els.hitboxToggle.dataset.enabled = dopeSkate.data.settings.hitboxes ? '1' : '0';
      dopeSkate.els.hitboxToggle.textContent = dopeSkate.data.settings.hitboxes ? t('skate.settings.hitboxesOn') : t('skate.settings.hitboxesOff');
      saveDopeSkateData(dopeSkate.data);
    }, listenerOptions);
  }

  screen.addEventListener('touchstart', (e)=>{ if(!dopeSkateIsInteractiveTarget(e.target)) e.preventDefault(); }, { passive:false, signal:listenerOptions.signal });
  screen.addEventListener('touchmove', (e)=>{ if(!dopeSkateIsInteractiveTarget(e.target)) e.preventDefault(); }, { passive:false, signal:listenerOptions.signal });
  canvas.addEventListener('touchstart', (e)=>{ if(!dopeSkateIsInteractiveTarget(e.target)) e.preventDefault(); }, { passive:false, signal:listenerOptions.signal });
  canvas.addEventListener('touchmove', (e)=>{ if(!dopeSkateIsInteractiveTarget(e.target)) e.preventDefault(); }, { passive:false, signal:listenerOptions.signal });
  screen.addEventListener('pointerdown', (e)=>{
    if(e.pointerType === 'mouse') return;
    markMobileTouchPointerDown(e.pointerId, e.pointerType);
    if(dopeSkateIsInteractiveTarget(e.target)) return;
    if(!dopeSkate.running || dopeSkate.gameOver) return;
    dopeSkate.jumpHeld = true;
    dopeSkateRegisterJump();
    e.preventDefault();
  }, { passive:false, signal:listenerOptions.signal });
  const clearJumpHold = (e)=>{
    if(e.pointerType === 'mouse') return;
    markMobileTouchPointerUp(e.pointerId);
    dopeSkate.jumpHeld = false;
  };
  screen.addEventListener('pointerup', clearJumpHold, { passive:true, signal:listenerOptions.signal });
  screen.addEventListener('pointercancel', clearJumpHold, { passive:true, signal:listenerOptions.signal });

  if(!dopeSkate.assets){
    dopeSkateLoadAssets();
  } else {
    dopeSkate.assetsReady = true;
  }

  if(dopeSkate.resizeObserver){
    dopeSkate.resizeObserver.disconnect();
    dopeSkate.resizeObserver = null;
  }
  if(window.ResizeObserver){
    dopeSkate.resizeObserver = new ResizeObserver(()=>{
      if(dopeSkate.resizeRaf) return;
      dopeSkate.resizeRaf = requestAnimationFrame(()=>{
        dopeSkate.resizeRaf = null;
        if(dopeSkate.windowElement !== root || !root.isConnected) return;
        fitSkateCanvas();
      });
    });
    if(dopeSkate.els.canvasWrap) dopeSkate.resizeObserver.observe(dopeSkate.els.canvasWrap);
  }
  fitSkateCanvas();
  if(!dopeSkate.resizeHandler){
    dopeSkate.resizeHandler = ()=>{
      if(dopeSkate.resizeRaf) return;
      dopeSkate.resizeRaf = requestAnimationFrame(()=>{
        dopeSkate.resizeRaf = null;
        if(dopeSkate.windowElement !== root || !root.isConnected) return;
        fitSkateCanvas();
      });
    };
    window.addEventListener('resize', dopeSkate.resizeHandler, listenerOptions);
    window.addEventListener('orientationchange', dopeSkate.resizeHandler, listenerOptions);
    if(window.visualViewport){
      window.visualViewport.addEventListener('resize', dopeSkate.resizeHandler, listenerOptions);
    }
  }

  dopeSkateResetWorld();
  dopeSkateShowMenu('play');
  updateDopeSkateUI();
  dopeSkateSetShopCategory(dopeSkate.shopCategory);
  dopeSkateRenderShop();
  dopeSkateStartLoop();
  return true;
}

function dopeSkateClearPressedInput(){
  dopeSkate.inputs.left = false;
  dopeSkate.inputs.right = false;
  dopeSkate.jumpHeld = false;
  Object.keys(dopeSkate.gamepad).forEach(key=>{ dopeSkate.gamepad[key] = false; });
  const mobileDock = dopeSkate.windowElement?.querySelector('.ps1-dock[data-game="dope-skate"]');
  mobileDock?.mobileControlsReset?.();
}

function dopeSkatePauseAutomatically(){
  dopeSkateClearPressedInput();
  if(!dopeSkate.started || !dopeSkate.running || dopeSkate.paused || dopeSkate.gameOver) return false;
  dopeSkateShowMenu('play');
  return true;
}

function mountDopeSkateRuntime(host, context){
  const win = context?.windowElement;
  const shell = host?.querySelector('.skate-shell');
  const fullscreenButton = host?.querySelector('[data-game-runtime-action="fullscreen"]');
  if(!host || !win || !shell) throw new Error('Dope Skate requires its shared window shell and game surface.');
  if(dopeSkate.windowElement && dopeSkate.windowElement !== win){
    throw new Error('Dope Skate already has an active window instance.');
  }

  host.classList.add('dope-skate-runtime-host');
  const inputShieldElement = document.createElement('div');
  inputShieldElement.className = 'game-runtime-input-shield';
  inputShieldElement.dataset.gameRuntimeInputShield = '';
  inputShieldElement.setAttribute('aria-hidden', 'true');
  inputShieldElement.hidden = true;
  host.appendChild(inputShieldElement);

  let inputShield = null;
  let destroyed = false;
  const audioSettings = context.audioSettings || createGameAudioInstanceSettings();
  const onFullscreenClick = ()=>{
    if(!destroyed && context.isFocused()) context.requestFullscreen(shell);
  };
  try{
    dopeSkate.audio.settings = audioSettings;
    win._gameAudioApply = volume=>{
      if(dopeSkate.audio.ctx && dopeSkate.audio.masterGain){
        dopeSkate.audio.masterGain.gain.setTargetAtTime(volume, dopeSkate.audio.ctx.currentTime, 0.02);
      }
    };
    applyGameAudioToWindow(win, audioSettings);
    if(!initDopeSkateInWindow(win, context)) throw new Error('Dope Skate canvas could not be initialized.');
    mountMobileGameDock('dope-skate', win);
    inputShield = createGameRuntimeInputShield(host, context, shell, { focusPolicy:'window' });
    inputShield.update({ ready:true, focused:context.isFocused() });

    return {
      ready:Promise.resolve(),
      toolbarActions:{
        fullscreen:onFullscreenClick,
        menu:()=>{ if(!destroyed) dopeSkateShowMenu('play'); },
      },
      focus:()=>inputShield?.update({ focused:true, ready:true }),
      blur:()=>{
        inputShield?.update({ focused:false });
        dopeSkateClearPressedInput();
      },
      autoPause:()=>dopeSkatePauseAutomatically(),
      fullscreen:active=>{
        if(fullscreenButton) fullscreenButton.setAttribute('aria-pressed', String(!!active));
        fitSkateCanvas();
      },
      destroy:()=>{
        if(destroyed) return;
        destroyed = true;
        inputShield?.update({ closing:true, destroyed:true });
        inputShield?.destroy();
        dopeSkateStop();
        inputShieldElement.remove();
        host.classList.remove('dope-skate-runtime-host');
      },
    };
  } catch(error){
    inputShield?.destroy();
    dopeSkateStop();
    inputShieldElement.remove();
    host.classList.remove('dope-skate-runtime-host');
    throw error;
  }
}

function dopeSkateResetWorld(){
  const groundY = dopeSkate.height - dopeSkate.groundHeight;
  dopeSkateApplySettings();
  const diff = dopeSkateGetDifficultySettings();
  dopeSkate.player = {
    x: 130,
    y: groundY - 58,
    w: 40,
    h: 58,
    vy: 0,
    jumpHoldTime: 0,
    onGround: true,
    justLanded: false,
    mode: 'ground',
    wheelAngle: 0,
    boardAngle: 0,
    boardSpin: 0,
    boardScaleY: 1,
    bodyLean: 0,
    bodyBob: 0,
    torsoPitch: 0,
    armSwing: 0,
    kneeBend: 0,
    landingBend: 0,
    trailTimer: 0,
    squash: 0,
    trickAnim: null,
  };
  dopeSkate.anim = { state: 'idle', t: 0, frame: 0 };
  dopeSkate.obstacles = [];
  dopeSkate.rails = [];
  dopeSkate.collectibles = [];
  dopeSkate.particles = [];
  dopeSkate.spawn = {
    nextPatternDist: 220,
    queue: [],
    lastPatternId: null,
    nextLetterDist: 880,
  };
  dopeSkate.lastObstacleDist = 0;
  dopeSkate.lastRailDist = 0;
  dopeSkate.lastObstacleLane = 0;
  // Difficulty tuning: speed/spawn/score multipliers live in DOPE_SKATE_DIFFICULTY.
  dopeSkate.baseSpeed = 240 * diff.speed;
  dopeSkate.baseMaxSpeed = 420 * diff.speed;
  dopeSkate.speed = dopeSkate.baseSpeed;
  dopeSkate.maxSpeed = dopeSkate.baseMaxSpeed;
  dopeSkate.scoreBase = 0;
  dopeSkate.comboBank = 0;
  dopeSkate.scoreTotal = 0;
  dopeSkate.blissBonus = 0;
  dopeSkate.distance = 0;
  dopeSkate.cds = 0;
  dopeSkate.blissCounts = { B: 0, L: 0, I: 0, S: 0 };
  dopeSkate.combo = {
    points: 0,
    tricks: [],
    unique: new Set(),
    multiplier: 1,
    active: false,
    lastLandingQuality: '',
  };
  dopeSkate.gameOver = false;
  dopeSkate.running = false;
  dopeSkate.paused = false;
  dopeSkate.started = false;
  dopeSkate.offsets = { sky: 0, city: 0, ground: 0 };
  dopeSkate.jumpBufferUntil = 0;
  dopeSkate.lastGroundedAt = 0;
  dopeSkate.lastTrickAt = 0;
  dopeSkate.lastTrickId = null;
  dopeSkate.cameraShake = 0;
  dopeSkate.lastComboHtml = '';
  dopeSkate.lastBlissKey = '';
  dopeSkate.time = 0;
  dopeSkate.runTime = 0;
  dopeSkate.runPace = 0;
  dopeSkate.reactionWindowSec = dopeSkateGetReactionWindowSeconds();
  dopeSkate.missionCompleted = 0;
  dopeSkate.missionStreak = 0;
  dopeSkateAssignMission();
  dopeSkate.landingFeedback = { state: '', text: '', timer: 0 };
}

function dopeSkateStartRun(){
  if(!dopeSkate.assetsReady){
    dopeSkate.startQueued = true;
    dopeSkateLoadAssets();
    return;
  }
  if(!dopeSkate.spritesReady){
    dopeSkate.startQueued = true;
    dopeSkateLoadSprites(dopeSkate.data ? dopeSkate.data.equipped : null).then(()=>{
      if(dopeSkate.startQueued){
        dopeSkate.startQueued = false;
        dopeSkateStartRun();
      }
    });
    return;
  }
  dopeSkateClearPreview();
  dopeSkateResetWorld();
  dopeSkate.running = true;
  dopeSkate.paused = false;
  dopeSkate.started = true;
  dopeSkateUnlockAudio();
  recordGameScore('dopeSkate', state.dopeSkate.highScore || 0, new Date().toISOString());
  if(dopeSkate.els && dopeSkate.els.menuOverlay){
    dopeSkate.els.menuOverlay.classList.add('hidden');
  }
  if(dopeSkate.els && dopeSkate.els.overOverlay){
    dopeSkate.els.overOverlay.classList.add('hidden');
  }
  updateDopeSkateUI();
}

function dopeSkateShowMenu(panel){
  dopeSkate.paused = dopeSkate.started && !dopeSkate.gameOver;
  dopeSkate.running = dopeSkate.started && !dopeSkate.gameOver;
  if(dopeSkate.els && dopeSkate.els.menuOverlay){
    dopeSkate.els.menuOverlay.classList.remove('hidden');
  }
  if(dopeSkate.els && dopeSkate.els.overOverlay){
    dopeSkate.els.overOverlay.classList.add('hidden');
  }
  updateDopeSkateUI();
  dopeSkateSetPanel(panel);
  dopeSkateMenuEnsureFocus();
}

function dopeSkateHideMenu(){
  if(!dopeSkate.started || dopeSkate.gameOver) return;
  dopeSkateClearPreview();
  dopeSkate.paused = false;
  dopeSkate.running = true;
  if(dopeSkate.els && dopeSkate.els.menuOverlay){
    dopeSkate.els.menuOverlay.classList.add('hidden');
  }
  updateDopeSkateUI();
  if(dopeSkate.menuFocusEl){
    dopeSkate.menuFocusEl.classList.remove('skate-focus');
    dopeSkate.menuFocusEl = null;
  }
}

function dopeSkateSetPanel(panel){
  if(!dopeSkate.els) return;
  const changed = dopeSkate.menuPanel !== panel;
  dopeSkate.menuPanel = panel;
  dopeSkate.els.tabs.forEach(btn => {
    const active = btn.dataset.skateTab === panel;
    btn.classList.toggle('active', active);
  });
  const panels = Array.from(dopeSkate.els.menuOverlay.querySelectorAll('[data-skate-panel]'));
  panels.forEach(p => p.classList.toggle('active', p.dataset.skatePanel === panel));
  dopeSkateMenuEnsureFocus();
  if(panel === 'shop'){
    dopeSkateRenderShop();
  } else {
    dopeSkateClearPreview();
  }
  if(changed){
    playSfx('tabChange');
  }
}

function dopeSkateMenuIsOpen(){
  return !!(dopeSkate.els && dopeSkate.els.menuOverlay && !dopeSkate.els.menuOverlay.classList.contains('hidden'));
}

function dopeSkateMenuGetItems(){
  if(!dopeSkate.els || !dopeSkate.els.menuOverlay) return [];
  return Array.from(dopeSkate.els.menuOverlay.querySelectorAll('button, [role="button"], select, input, a'))
    .filter(el => !el.disabled && el.offsetParent !== null);
}

function dopeSkateMenuSetFocus(el){
  if(!el) return;
  if(dopeSkate.menuFocusEl && dopeSkate.menuFocusEl !== el){
    dopeSkate.menuFocusEl.classList.remove('skate-focus');
  }
  dopeSkate.menuFocusEl = el;
  el.classList.add('skate-focus');
  if(el.focus) el.focus({ preventScroll: true });
}

function dopeSkateMenuEnsureFocus(){
  if(!dopeSkateMenuIsOpen()) return;
  const items = dopeSkateMenuGetItems();
  if(!items.length) return;
  if(!dopeSkate.menuFocusEl || !items.includes(dopeSkate.menuFocusEl)){
    dopeSkateMenuSetFocus(items[0]);
  }
}

function dopeSkateMenuNavigate(dx, dy){
  if(!dopeSkateMenuIsOpen()) return;
  const items = dopeSkateMenuGetItems();
  if(!items.length) return;
  dopeSkateMenuEnsureFocus();
  const current = dopeSkate.menuFocusEl || items[0];
  const curRect = current.getBoundingClientRect();
  const curX = curRect.left + curRect.width / 2;
  const curY = curRect.top + curRect.height / 2;
  let best = null;
  let bestScore = Infinity;
  items.forEach(el => {
    if(el === current) return;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const vx = x - curX;
    const vy = y - curY;
    if(dx !== 0 && Math.sign(vx) !== dx) return;
    if(dy !== 0 && Math.sign(vy) !== dy) return;
    const primary = dx !== 0 ? Math.abs(vx) : Math.abs(vy);
    const secondary = dx !== 0 ? Math.abs(vy) : Math.abs(vx);
    const score = primary * 1000 + secondary;
    if(score < bestScore){
      bestScore = score;
      best = el;
    }
  });
  if(best) dopeSkateMenuSetFocus(best);
}

function dopeSkateMenuActivate(){
  if(!dopeSkateMenuIsOpen()) return;
  if(dopeSkate.menuFocusEl && dopeSkate.menuFocusEl.click){
    dopeSkate.menuFocusEl.click();
  }
}

function dopeSkateMenuBack(){
  if(!dopeSkateMenuIsOpen()) return;
  if(dopeSkate.menuPanel && dopeSkate.menuPanel !== 'play'){
    dopeSkateSetPanel('play');
  } else {
    dopeSkateHideMenu();
  }
}

function dopeSkateSetShopCategory(category){
  const changed = dopeSkate.shopCategory !== category;
  dopeSkate.shopCategory = category;
  if(dopeSkate.els && dopeSkate.els.shopTabs){
    dopeSkate.els.shopTabs.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skateShopTab === category);
    });
  }
  dopeSkateRenderShop();
  if(changed){
    playSfx('tabChange');
  }
}

function dopeSkateRegisterJump(){
  if(!dopeSkate.running || dopeSkate.paused || dopeSkate.gameOver) return;
  dopeSkate.jumpBufferUntil = dopeSkate.time + 0.12;
  dopeSkateUnlockAudio();
  dopeSkatePlaySound('jump');
}

function dopeSkateTryJump(){
  const player = dopeSkate.player;
  const coyoteOk = (dopeSkate.time - dopeSkate.lastGroundedAt) <= 0.12;
  if(dopeSkate.jumpBufferUntil > dopeSkate.time && player.mode === 'grind'){
    dopeSkate.jumpBufferUntil = 0;
    player.mode = 'air';
    player.grind = null;
    player.vy = dopeSkate.jumpVel * 0.85;
    player.jumpHoldTime = 0;
    dopeSkateAddTrickById('ollie');
    return;
  }
  if(dopeSkate.jumpBufferUntil > dopeSkate.time && (player.onGround || coyoteOk)){
    dopeSkate.jumpBufferUntil = 0;
    player.vy = dopeSkate.jumpVel;
    player.onGround = false;
    player.mode = 'air';
    player.squash = 0.25;
    player.jumpHoldTime = 0;
    dopeSkateAddTrickById('ollie');
  }
}

function dopeSkateRegisterTrick(slot){
  if(!dopeSkate.running || dopeSkate.paused || dopeSkate.gameOver) return;
  dopeSkateUnlockAudio();
  dopeSkateHandleTrick(slot);
}

function dopeSkateStartLoop(){
  dopeSkateStopLoop();
  dopeSkate.lastTime = 0;
  dopeSkate.raf = requestAnimationFrame(dopeSkateLoop);
}

function dopeSkateStopLoop(){
  if(dopeSkate.raf){
    cancelAnimationFrame(dopeSkate.raf);
    dopeSkate.raf = null;
  }
}

function dopeSkateStop(){
  dopeSkateStopLoop();
  dopeSkateClearPressedInput();
  dopeSkate.running = false;
  dopeSkate.paused = false;
  dopeSkate.gameOver = false;
  dopeSkate.started = false;
  dopeSkate.startQueued = false;
  if(dopeSkate.abortController){
    dopeSkate.abortController.abort();
    dopeSkate.abortController = null;
  }
  if(dopeSkate.resizeObserver){
    dopeSkate.resizeObserver.disconnect();
    dopeSkate.resizeObserver = null;
  }
  if(dopeSkate.resizeRaf){
    cancelAnimationFrame(dopeSkate.resizeRaf);
    dopeSkate.resizeRaf = null;
  }
  if(dopeSkate.resizeHandler){
    window.removeEventListener('resize', dopeSkate.resizeHandler);
    window.removeEventListener('orientationchange', dopeSkate.resizeHandler);
    if(window.visualViewport){
      window.visualViewport.removeEventListener('resize', dopeSkate.resizeHandler);
    }
    dopeSkate.resizeHandler = null;
  }
  dopeSkate.els = null;
  dopeSkate.canvas = null;
  dopeSkate.ctx = null;
  const win = dopeSkate.windowElement || document.getElementById('win_dope-skate');
  unmountMobileGameDock('dope-skate', win);
  if(dopeSkate.audio.masterGain && dopeSkate.audio.ctx){
    const now = dopeSkate.audio.ctx.currentTime;
    try{
      dopeSkate.audio.masterGain.gain.cancelScheduledValues(now);
      dopeSkate.audio.masterGain.gain.setValueAtTime(0, now);
    } catch { dopeSkate.audio.masterGain.gain.value = 0; }
  }
  dopeSkate.audio.voices.forEach(voice=>{
    voice.source.onended = null;
    try{ voice.source.stop(); }catch{}
    try{ voice.source.disconnect(); voice.gain.disconnect(); }catch{}
  });
  dopeSkate.audio.voices.clear();
  const audioContext = dopeSkate.audio.ctx;
  if(audioContext && audioContext.state !== 'closed'){
    try{ Promise.resolve(audioContext.close()).catch(()=>{}); }catch{}
  }
  dopeSkate.audio.ctx = null;
  dopeSkate.audio.masterGain = null;
  dopeSkate.audio.unlocked = false;
  dopeSkate.audio.settings = null;
  if(win){
    win._gameAudioApply = null;
  }
  dopeSkate.windowElement = null;
  dopeSkate.runtimeContext = null;
}

function dopeSkateLoop(ts){
  if(!dopeSkate.ctx) return;
  const dt = dopeSkate.lastTime ? Math.min(0.05, (ts - dopeSkate.lastTime) / 1000) : 0;
  dopeSkate.lastTime = ts;
  if(dopeSkate.running && !dopeSkate.paused && !dopeSkate.gameOver){
    dopeSkateUpdate(dt);
  }
  dopeSkateDraw();
  dopeSkate.raf = requestAnimationFrame(dopeSkateLoop);
}

function dopeSkateUpdate(dt){
  const groundY = dopeSkate.height - dopeSkate.groundHeight;
  const player = dopeSkate.player;
  dopeSkate.time += dt;
  const wasOnGround = player.onGround;
  let landingImpactVy = null;

  if(player.mode === 'grind'){
    dopeSkateUpdateGrind(dt);
  } else {
    player.vy += dopeSkate.gravity * dt;
    if(dopeSkate.jumpHeld && player.vy < 0 && player.jumpHoldTime < dopeSkate.jumpHoldMax){
      player.vy -= dopeSkate.jumpHoldForce * dt;
      player.jumpHoldTime += dt;
    }
    player.y += player.vy * dt;
  }
  if(player.y >= groundY - player.h){
    landingImpactVy = player.vy;
    player.y = groundY - player.h;
    if(!player.onGround && player.mode !== 'grind'){
      dopeSkatePlaySound('land');
    }
    player.vy = 0;
    player.onGround = true;
    player.mode = 'ground';
    player.jumpHoldTime = 0;
    dopeSkate.lastGroundedAt = dopeSkate.time;
    if(!wasOnGround){
      player.squash = 0.35;
    }
  } else if(player.mode !== 'grind'){
    player.onGround = false;
  }

  player.justLanded = (!wasOnGround && player.onGround);

  if(player.justLanded){
    dopeSkateResolveCombo(dopeSkateEvaluateLanding(landingImpactVy));
    const impact = Math.abs(landingImpactVy || 0);
    const footY = player.y + player.h;
    dopeSkateSpawnLandingDust(player.x + player.w / 2, footY + 2, impact);
    player.landingBend = Math.max(player.landingBend || 0, Math.min(1, 0.2 + impact / 520));
    dopeSkateAddCameraShake(Math.min(2.4, 0.35 + impact / 310));
  }

  dopeSkateTryJump();
  if(dopeSkate.combo.active && player.mode === 'air' && (dopeSkate.time - dopeSkate.lastTrickAt) > dopeSkate.comboWindow){
    dopeSkateApplyComboPenalty();
  }

  dopeSkateUpdateDifficultyCurve(dt);
  dopeSkate.distance += dopeSkate.speed * dt;
  dopeSkate.scoreBase = Math.max(dopeSkate.scoreBase, Math.floor((dopeSkate.distance / 7) * dopeSkate.scoreMultiplier));
  dopeSkate.scoreTotal = dopeSkate.scoreBase + dopeSkate.comboBank;

  dopeSkateHandleSpawns();

  dopeSkate.obstacles.forEach(ob => { ob.x -= dopeSkate.speed * dt; });
  dopeSkate.obstacles = dopeSkate.obstacles.filter(ob => ob.x + ob.w > -80);
  dopeSkate.rails.forEach(rail => { rail.x -= dopeSkate.speed * dt; });
  dopeSkate.rails = dopeSkate.rails.filter(rail => rail.x + rail.w > -120);
  dopeSkate.collectibles.forEach(item => { item.x -= dopeSkate.speed * dt; });
  dopeSkate.collectibles = dopeSkate.collectibles.filter(item => item.x + item.w > -80);

  dopeSkateCheckCollisions();
  dopeSkateUpdateParticles(dt);
  dopeSkateUpdateAnimations(dt);
  dopeSkateUpdateLandingFeedback(dt);
  dopeSkate.cameraShake = Math.max(0, dopeSkate.cameraShake - dt * 20);

  dopeSkateUpdateOffsets(dt);
  dopeSkateCheckGamepad();
  updateDopeSkateUI();
}

function dopeSkateUpdateOffsets(dt){
  const assets = dopeSkate.assets || {};
  const skyW = assets.sky ? assets.sky.width : dopeSkate.width;
  const cityW = assets.city ? assets.city.width : dopeSkate.width;
  const groundW = assets.ground ? assets.ground.width : dopeSkate.width;
  dopeSkate.offsets.sky = (dopeSkate.offsets.sky + dopeSkate.speed * dt * 0.15) % skyW;
  dopeSkate.offsets.city = (dopeSkate.offsets.city + dopeSkate.speed * dt * 0.35) % cityW;
  dopeSkate.offsets.ground = (dopeSkate.offsets.ground + dopeSkate.speed * dt * 1.0) % groundW;
}

function dopeSkateHandleSpawns(){
  while(dopeSkate.distance >= dopeSkate.spawn.nextPatternDist){
    dopeSkateScheduleSpawnPattern(dopeSkatePickSpawnPattern());
  }

  if(dopeSkate.distance >= dopeSkate.spawn.nextLetterDist){
    const aheadDist = dopeSkate.distance + dopeSkate.speed * dopeSkate.reactionWindowSec * 0.95;
    dopeSkateEnqueueSpawn(aheadDist, 'bliss', { lane: 'high' });
    dopeSkate.spawn.nextLetterDist += Math.max(420, (740 + Math.random() * 560) * dopeSkate.spawnMultiplier);
  }

  dopeSkateProcessSpawnQueue();
}

function dopeSkatePickSpawnPattern(){
  const speed = dopeSkate.speed;
  const pool = DOPE_SKATE_SPAWN_PATTERNS.filter(pattern => speed >= pattern.minSpeed && speed <= pattern.maxSpeed);
  const candidates = pool.filter(pattern => pattern.id !== dopeSkate.spawn.lastPatternId);
  const source = candidates.length ? candidates : pool;
  if(!source.length) return DOPE_SKATE_SPAWN_PATTERNS[0];
  return source[Math.floor(Math.random() * source.length)];
}

function dopeSkateScheduleSpawnPattern(pattern){
  if(!pattern) return;
  const safetyLead = Math.max(130, dopeSkate.speed * dopeSkate.reactionWindowSec * 0.64);
  const base = Math.max(dopeSkate.distance + safetyLead, dopeSkate.spawn.nextPatternDist);
  pattern.events.forEach(event => {
    const offset = Math.max(0, event.offset || 0) * dopeSkate.spawnMultiplier;
    dopeSkateEnqueueSpawn(base + offset, event.type, event);
  });
  const fairGap = Math.max(260, dopeSkate.speed * dopeSkate.reactionWindowSec * 0.92);
  const patternLength = Math.max(fairGap, pattern.length * dopeSkate.spawnMultiplier);
  dopeSkate.spawn.nextPatternDist = base + patternLength;
  dopeSkate.spawn.lastPatternId = pattern.id;
}

function dopeSkateEnqueueSpawn(atDist, type, payload){
  if(!Number.isFinite(atDist) || !type) return;
  dopeSkate.spawn.queue.push({ at: atDist, type, payload: payload || {} });
  dopeSkate.spawn.queue.sort((a, b)=>a.at - b.at);
}

function dopeSkateProcessSpawnQueue(){
  if(!dopeSkate.spawn.queue || !dopeSkate.spawn.queue.length) return;
  while(dopeSkate.spawn.queue.length && dopeSkate.spawn.queue[0].at <= dopeSkate.distance + 1){
    const event = dopeSkate.spawn.queue.shift();
    if(event.type === 'obstacle'){
      dopeSkateSpawnObstacle(event.payload);
      continue;
    }
    if(event.type === 'rail'){
      dopeSkateSpawnRail(event.payload);
      continue;
    }
    if(event.type === 'cd' || event.type === 'bliss'){
      dopeSkateSpawnCollectible(event.type, event.payload);
    }
  }
}

function dopeSkateSpawnObstacle(options = {}){
  const groundY = dopeSkate.height - dopeSkate.groundHeight;
  const types = [
    { key: 'vodka', w: 24, h: 50 },
    { key: 'trash', w: 36, h: 34 },
    { key: 'cone', w: 28, h: 40 },
  ];
  const pick = options.obstacleKey
    ? (types.find(item => item.key === options.obstacleKey) || types[0])
    : types[Math.floor(Math.random() * types.length)];
  const lanes = [0, -6];
  const lane = Number.isFinite(options.lane) ? options.lane : lanes[Math.floor(Math.random() * lanes.length)];
  const spawnOffset = Number.isFinite(options.spawnOffset) ? options.spawnOffset : dopeSkateGetSpawnLeadOffset(32, 18);
  dopeSkate.lastObstacleLane = lane;
  dopeSkate.obstacles.push({
    type: pick.key,
    w: pick.w,
    h: pick.h,
    x: dopeSkate.width + spawnOffset,
    y: groundY - pick.h + lane,
  });
  dopeSkate.lastObstacleDist = dopeSkate.distance;
}

function dopeSkateSpawnRail(options = {}){
  const groundY = dopeSkate.height - dopeSkate.groundHeight;
  const spawnOffset = Number.isFinite(options.spawnOffset) ? options.spawnOffset : dopeSkateGetSpawnLeadOffset(74, 28);
  const presets = {
    short: { minW: 186, maxW: 238, h: 20, topOffset: 6, topH: 6, lowerTopOffset: null, popBoost: 108 },
    standard: { minW: 220, maxW: 300, h: 22, topOffset: 7, topH: 7, lowerTopOffset: null, popBoost: 116 },
    long: { minW: 292, maxW: 372, h: 24, topOffset: 7, topH: 7, lowerTopOffset: null, popBoost: 126 },
    double: { minW: 246, maxW: 326, h: 26, topOffset: 6, topH: 6, lowerTopOffset: 14, popBoost: 120 },
  };
  const pickPreset = ()=>{
    if(options.kind && presets[options.kind]) return { kind: options.kind, ...presets[options.kind] };
    const weighted = ['standard', 'standard', 'long', 'short', 'double'];
    const kind = weighted[Math.floor(Math.random() * weighted.length)];
    return { kind, ...presets[kind] };
  };
  const preset = pickPreset();
  const w = Number.isFinite(options.w)
    ? options.w
    : Math.round(preset.minW + Math.random() * (preset.maxW - preset.minW));
  const h = Number.isFinite(options.h) ? options.h : preset.h;
  const yOffset = Number.isFinite(options.yOffset) ? options.yOffset : -h;
  const topOffset = Number.isFinite(options.topOffset) ? options.topOffset : preset.topOffset;
  const topH = Number.isFinite(options.topH) ? options.topH : preset.topH;
  const lowerTopOffset = Number.isFinite(options.lowerTopOffset) ? options.lowerTopOffset : preset.lowerTopOffset;
  const popBoost = Number.isFinite(options.popBoost) ? options.popBoost : preset.popBoost;
  dopeSkate.rails.push({
    kind: preset.kind,
    w,
    h,
    x: dopeSkate.width + spawnOffset,
    y: groundY + yOffset,
    topOffset,
    topH,
    lowerTopOffset,
    popBoost,
  });
  dopeSkate.lastRailDist = dopeSkate.distance;
}

function dopeSkateGetCollectibleLaneY(lane, groundY){
  const laneMap = {
    high: groundY - 120,
    mid: groundY - 90,
    low: groundY - 60,
  };
  if(Number.isFinite(lane)){
    return lane < 0 ? groundY + lane : lane;
  }
  return laneMap[lane] || laneMap.mid;
}

function dopeSkateSpawnCollectible(type, options = {}){
  const groundY = dopeSkate.height - dopeSkate.groundHeight;
  const spawnOffset = Number.isFinite(options.spawnOffset) ? options.spawnOffset : dopeSkateGetSpawnLeadOffset(54, 24);
  const laneY = dopeSkateGetCollectibleLaneY(options.lane, groundY);
  if(type === 'cd'){
    dopeSkate.collectibles.push({
      type: 'cd',
      w: 22,
      h: 22,
      x: dopeSkate.width + spawnOffset,
      y: laneY,
    });
    return;
  }
  const letter = options.letter || dopeSkatePickBlissLetter();
  if(!letter) return;
  const blissY = Math.max(40, dopeSkateGetCollectibleLaneY(options.lane || 'high', groundY) - 20);
  dopeSkate.collectibles.push({
    type: 'bliss',
    letter,
    w: 24,
    h: 24,
    x: dopeSkate.width + spawnOffset,
    y: blissY,
  });
}

function dopeSkateGameOver(){
  dopeSkate.running = false;
  dopeSkate.paused = false;
  dopeSkate.gameOver = true;
  dopeSkateFinalizeScore();
  updateDopeSkateUI();
  if(dopeSkate.els && dopeSkate.els.overOverlay){
    dopeSkate.els.overOverlay.classList.remove('hidden');
  }
}

function dopeSkateDraw(){
  if(!dopeSkate.ctx) return;
  const ctx = dopeSkate.ctx;
  const w = dopeSkate.width;
  const h = dopeSkate.height;
  const groundY = h - dopeSkate.groundHeight;
  const dpr = dopeSkate.renderDpr || 1;
  const scaleX = dopeSkate.renderScaleX || 1;
  const scaleY = dopeSkate.renderScaleY || 1;

  ctx.setTransform(dpr * scaleX, 0, 0, dpr * scaleY, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if(dopeSkate.cameraShake > 0){
    const shake = dopeSkate.cameraShake;
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  const equipped = dopeSkateGetEquippedAssets();
  dopeSkateDrawLayer(equipped.sky, dopeSkate.offsets.sky, 0, h);
  dopeSkateDrawLayer(equipped.background, dopeSkate.offsets.city, 40, h - 80);
  dopeSkateDrawLayer(equipped.ground, dopeSkate.offsets.ground, groundY, dopeSkate.groundHeight);

  if(!dopeSkate.assetsReady){
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(0, groundY, w, dopeSkate.groundHeight);
  }

  dopeSkate.obstacles.forEach(ob => {
    const img = dopeSkate.assets ? dopeSkate.assets[ob.type] : null;
    if(img){
      ctx.drawImage(img, ob.x, ob.y, ob.w, ob.h);
    } else {
      ctx.fillStyle = '#b54f2a';
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
    }
  });

  dopeSkate.rails.forEach(rail => dopeSkateDrawRail(rail));

  dopeSkate.collectibles.forEach(item => {
    if(item.type === 'cd'){
      const img = dopeSkate.assets ? dopeSkate.assets.cd : null;
      if(img){
        ctx.drawImage(img, item.x, item.y, item.w, item.h);
      } else {
        ctx.fillStyle = '#cfd8e3';
        ctx.fillRect(item.x, item.y, item.w, item.h);
      }
      return;
    }
    const img = dopeSkate.assets ? dopeSkate.assets.bliss : null;
    if(img){
      ctx.drawImage(img, item.x, item.y, item.w, item.h);
      ctx.fillStyle = '#5b3a00';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.letter, item.x + item.w / 2, item.y + item.h / 2 + 2);
    } else {
      ctx.fillStyle = '#ffe36e';
      ctx.fillRect(item.x, item.y, item.w, item.h);
      ctx.fillStyle = '#5b3a00';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.letter, item.x + item.w / 2, item.y + item.h / 2 + 2);
    }
  });

  dopeSkateDrawParticles();
  dopeSkateDrawSkater();
  dopeSkateDrawHitboxes();
  ctx.restore();
}

function dopeSkateDrawHitboxes(){
  if(!dopeSkate.data || !dopeSkate.data.settings || !dopeSkate.data.settings.hitboxes) return;
  const ctx = dopeSkate.ctx;
  if(!ctx) return;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 80, 80, 0.9)';
  const playerBox = dopeSkateGetPlayerHitbox();
  ctx.strokeRect(playerBox.x, playerBox.y, playerBox.w, playerBox.h);

  ctx.strokeStyle = 'rgba(255, 200, 80, 0.9)';
  dopeSkate.obstacles.forEach(ob => {
    ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
  });

  ctx.strokeStyle = 'rgba(80, 200, 255, 0.9)';
  dopeSkate.rails.forEach(rail => {
    ctx.strokeRect(rail.x, rail.y, rail.w, rail.h);
  });

  ctx.strokeStyle = 'rgba(120, 255, 120, 0.9)';
  dopeSkate.collectibles.forEach(item => {
    ctx.strokeRect(item.x, item.y, item.w, item.h);
  });
  ctx.restore();
}

function dopeSkateDrawLayer(img, offset, y, height){
  const ctx = dopeSkate.ctx;
  const w = dopeSkate.width;
  if(!img){
    ctx.fillStyle = '#6aa6d9';
    ctx.fillRect(0, y, w, height);
    return;
  }
  const tileW = img.width;
  let x = -offset;
  while(x < w){
    ctx.drawImage(img, x, y, tileW, height);
    x += tileW;
  }
}

function dopeSkateDrawWheel(ctx, radius, spin, palette){
  ctx.save();
  ctx.fillStyle = palette.tire;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.inner;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.core;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2, radius * 0.25), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.spoke;
  ctx.lineWidth = Math.max(1, radius * 0.16);
  for(let i = 0; i < 4; i += 1){
    const angle = spin + (Math.PI * 0.5 * i);
    const x = Math.cos(angle) * radius * 0.48;
    const y = Math.sin(angle) * radius * 0.48;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

function dopeSkateDrawSkater(){
  const ctx = dopeSkate.ctx;
  const p = dopeSkate.player;
  if(!p) return;
  const equipped = dopeSkate.data ? dopeSkate.data.equipped : {};
  const assets = dopeSkateGetEquippedAssets();
  const sprites = dopeSkate.sprites || {};
  const animState = (dopeSkate.anim && dopeSkate.anim.state) ? dopeSkate.anim.state : 'idle';
  const animFrame = (dopeSkate.anim && Number.isFinite(dopeSkate.anim.frame)) ? dopeSkate.anim.frame : 0;

  const skaterFrameW = DOPE_SKATE_SPRITES.skater.frameW;
  const skaterFrameH = DOPE_SKATE_SPRITES.skater.frameH;
  const skaterScale = 1.22;
  const skaterDrawW = Math.round(skaterFrameW * skaterScale);
  const skaterDrawH = Math.round(skaterFrameH * skaterScale);

  const boardDrawW = 86;
  const boardDrawH = 12;
  const wheelRadius = 6;

  const footY = p.y + p.h;
  const groundY = dopeSkate.height - dopeSkate.groundHeight;
  const jumpHeight = Math.max(0, groundY - footY);
  const riderLift = 8;
  const skaterPivotX = Math.round(skaterDrawW / 2);
  const skaterPivotY = skaterDrawH;
  const skaterX = Math.round(p.x + p.w / 2 - skaterPivotX);
  const skaterY = Math.round(footY - skaterPivotY - riderLift);

  const boardX = Math.round(p.x + p.w / 2 - boardDrawW / 2);
  const boardY = Math.round(footY - 14);
  const boardCx = boardX + boardDrawW / 2;
  const boardCy = boardY + boardDrawH / 2;
  const boardAngle = p.boardSpin + p.boardAngle;
  const boardScaleY = Math.max(0.22, p.boardScaleY || 1);
  const wheelPalette = equipped && equipped.wheels === 'blue'
    ? { tire: '#102033', inner: '#2f8cff', core: '#dbe5ff', spoke: '#89b8ff' }
    : { tire: '#15171b', inner: '#4f555f', core: '#d0d8e5', spoke: '#a8b0bd' };
  const boardOverlay = equipped && equipped.board === 'chrome' ? 'rgba(182, 197, 218, 0.4)' : 'rgba(0,0,0,0)';

  const drawSheetFrame = (sheet, frame, x, y, w, h)=>{
    if(!sheet || !sheet.img) return false;
    const f = frame % (sheet.frames || 1);
    const sx = f * sheet.frameW;
    ctx.drawImage(sheet.img, sx, 0, sheet.frameW, sheet.frameH, x, y, w, h);
    dopeSkate.lastSkaterSheet = sheet;
    dopeSkate.lastSkaterFrame = f;
    return true;
  };

  // Grounded contact shadow for readability.
  ctx.save();
  const shadowScale = Math.max(0.35, Math.min(1, 1 - jumpHeight / 115));
  const shadowRx = 34 * shadowScale;
  const shadowRy = 3.4 + (shadowScale * 1.7);
  const shadowAlpha = 0.08 + (shadowScale * 0.17);
  const shadowY = groundY + 8;
  ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(boardCx, shadowY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Board + wheels
  ctx.save();
  ctx.translate(boardCx, boardCy);
  ctx.rotate(boardAngle);
  ctx.scale(1, boardScaleY);
  if(assets.deck){
    ctx.drawImage(assets.deck, -boardDrawW / 2, -boardDrawH / 2, boardDrawW, boardDrawH);
    if(boardOverlay !== 'rgba(0,0,0,0)'){
      ctx.fillStyle = boardOverlay;
      ctx.fillRect(-boardDrawW / 2, -boardDrawH / 2, boardDrawW, boardDrawH);
    }
  } else if(!drawSheetFrame(sprites.board, 0, -boardDrawW / 2, -boardDrawH / 2, boardDrawW, boardDrawH)){
    ctx.fillStyle = '#b87928';
    ctx.fillRect(-boardDrawW / 2, -boardDrawH / 2, boardDrawW, boardDrawH);
    ctx.fillStyle = '#8a5b1b';
    ctx.fillRect(-boardDrawW / 2 + 6, -2, boardDrawW - 12, 4);
  }
  const wheelInset = boardDrawW * 0.17;
  const wheelOffsetY = boardDrawH / 2 + wheelRadius - 2;
  const wheelPositions = [
    { x: -boardDrawW / 2 + wheelInset },
    { x: boardDrawW / 2 - wheelInset },
  ];

  ctx.fillStyle = '#b7bcc6';
  ctx.fillRect(-boardDrawW / 2 + 14, boardDrawH / 2 - 1, 9, 3);
  ctx.fillRect(boardDrawW / 2 - 23, boardDrawH / 2 - 1, 9, 3);

  wheelPositions.forEach(pos => {
    ctx.save();
    ctx.translate(pos.x, wheelOffsetY);
    dopeSkateDrawWheel(ctx, wheelRadius, p.wheelAngle, wheelPalette);
    ctx.restore();
  });
  ctx.restore();

  // Skater
  const kneeBend = Math.max(0, Math.min(1, p.kneeBend || 0));
  const armSwing = Math.max(-0.8, Math.min(0.8, p.armSwing || 0));
  const torsoPitch = Math.max(-0.36, Math.min(0.36, p.torsoPitch || 0));
  let usedBodyAsset = false;
  ctx.save();
  ctx.translate(skaterX + skaterPivotX, skaterY + skaterPivotY + (p.bodyBob || 0) + kneeBend * 7);
  ctx.rotate((p.bodyLean || 0) + torsoPitch * 0.35);
  const squash = (1 - p.squash * 0.3) * (1 - kneeBend * 0.18);
  ctx.scale(1 + p.squash * 0.2 + kneeBend * 0.08, squash);
  let bodyAsset = assets.skaterBody || null;
  if(
    bodyAsset &&
    assets.skaterBodyStep &&
    p.onGround &&
    dopeSkate.running &&
    animState === 'push'
  ){
    const cadence = Math.floor(dopeSkate.time * 9) % 2;
    if(cadence === 1) bodyAsset = assets.skaterBodyStep;
  }
  if(bodyAsset){
    ctx.drawImage(bodyAsset, -skaterPivotX, -skaterPivotY, skaterDrawW, skaterDrawH);
    usedBodyAsset = true;
  }
  const skaterSheet = sprites.skater && (sprites.skater[animState] || sprites.skater.idle);
  const fallbackSheet = dopeSkate.lastSkaterSheet || skaterSheet;
  if(!bodyAsset){
    if(!drawSheetFrame(skaterSheet, animFrame, -skaterPivotX, -skaterPivotY, skaterDrawW, skaterDrawH)){
      if(fallbackSheet){
        drawSheetFrame(fallbackSheet, dopeSkate.lastSkaterFrame || 0, -skaterPivotX, -skaterPivotY, skaterDrawW, skaterDrawH);
      } else {
        ctx.fillStyle = '#2f6b9a';
        ctx.fillRect(-skaterPivotX + 12, -skaterPivotY + 26, 40, 52);
        ctx.fillStyle = '#f2c7a5';
        ctx.fillRect(-skaterPivotX + 24, -skaterPivotY + 10, 16, 16);
      }
    }
  }
  if(assets.hat){
    const headX = 0;
    const headY = -skaterPivotY + 16;
    ctx.save();
    ctx.translate(headX, headY);
    ctx.drawImage(assets.hat, -14, -12, 32, 18);
    ctx.restore();
  }
  if(!usedBodyAsset){
    dopeSkateDrawSkaterArmOverlay(ctx, armSwing, kneeBend);
  }
  ctx.restore();
}

function dopeSkateDrawSkaterArmOverlay(ctx, swing, kneeBend){
  const shoulderY = -70 + kneeBend * 3;
  const elbowY = -48 + kneeBend * 2;
  const handY = -30 + kneeBend * 2;
  const leftShoulderX = -22;
  const rightShoulderX = 22;
  const leftElbowX = -26 + swing * 8;
  const rightElbowX = 26 - swing * 8;
  const leftHandX = -23 + swing * 12;
  const rightHandX = 23 - swing * 12;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1f2733';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(leftShoulderX, shoulderY);
  ctx.lineTo(leftElbowX, elbowY);
  ctx.lineTo(leftHandX, handY);
  ctx.moveTo(rightShoulderX, shoulderY);
  ctx.lineTo(rightElbowX, elbowY);
  ctx.lineTo(rightHandX, handY);
  ctx.stroke();

  ctx.fillStyle = '#e5b89a';
  ctx.beginPath();
  ctx.arc(leftHandX, handY, 1.9, 0, Math.PI * 2);
  ctx.arc(rightHandX, handY, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function dopeSkateCheckGamepad(){
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  if(!pads) return;
  const touchPriority = isMobileTouchPriorityActive();
  for(const pad of pads){
    if(!pad) continue;
    const menuOpen = dopeSkateMenuIsOpen();
    const jumpPressed = pad.buttons && pad.buttons[0] && pad.buttons[0].pressed;
    const trick1Pressed = pad.buttons && pad.buttons[2] && pad.buttons[2].pressed;
    const trick2Pressed = pad.buttons && pad.buttons[3] && pad.buttons[3].pressed;
    const trick3Pressed = pad.buttons && pad.buttons[1] && pad.buttons[1].pressed;
    const upPressed = pad.buttons && pad.buttons[12] && pad.buttons[12].pressed;
    const downPressed = pad.buttons && pad.buttons[13] && pad.buttons[13].pressed;
    const leftPressed = pad.buttons && pad.buttons[14] && pad.buttons[14].pressed;
    const rightPressed = pad.buttons && pad.buttons[15] && pad.buttons[15].pressed;
    const startPressed = pad.buttons && pad.buttons[9] && pad.buttons[9].pressed;
    const backPressed = pad.buttons && pad.buttons[8] && pad.buttons[8].pressed;
    const closePressed = !!(
      (pad.buttons && pad.buttons[4] && pad.buttons[4].pressed) ||
      (pad.buttons && pad.buttons[5] && pad.buttons[5].pressed)
    );

    if(menuOpen && !touchPriority){
      if(upPressed && !dopeSkate.gamepad.up) dopeSkateMenuNavigate(0, -1);
      if(downPressed && !dopeSkate.gamepad.down) dopeSkateMenuNavigate(0, 1);
      if(leftPressed && !dopeSkate.gamepad.left) dopeSkateMenuNavigate(-1, 0);
      if(rightPressed && !dopeSkate.gamepad.right) dopeSkateMenuNavigate(1, 0);
      if(jumpPressed && !dopeSkate.gamepad.confirm) dopeSkateMenuActivate();
      if(backPressed && !dopeSkate.gamepad.back) dopeSkateMenuBack();
      if(closePressed && !dopeSkate.gamepad.close) dopeSkateHideMenu();
    } else if(!menuOpen && !touchPriority){
      if(jumpPressed && !dopeSkate.gamepad.jump){
        dopeSkateRegisterJump();
      }
      if(trick1Pressed && !dopeSkate.gamepad.trick1){
        dopeSkateRegisterTrick('trick1');
      }
      if(trick2Pressed && !dopeSkate.gamepad.trick2){
        dopeSkateRegisterTrick('trick2');
      }
      if(trick3Pressed && !dopeSkate.gamepad.trick3){
        dopeSkateRegisterTrick('trick3');
      }
    }
    if(!touchPriority && startPressed && !dopeSkate.gamepad.start){
      if(dopeSkateMenuIsOpen()) dopeSkateHideMenu();
      else dopeSkateShowMenu('play');
    }
    dopeSkate.gamepad.jump = jumpPressed;
    if(!touchPriority) dopeSkate.jumpHeld = jumpPressed;
    dopeSkate.gamepad.trick1 = trick1Pressed;
    dopeSkate.gamepad.trick2 = trick2Pressed;
    dopeSkate.gamepad.trick3 = trick3Pressed;
    dopeSkate.gamepad.up = upPressed;
    dopeSkate.gamepad.down = downPressed;
    dopeSkate.gamepad.left = leftPressed;
    dopeSkate.gamepad.right = rightPressed;
    dopeSkate.gamepad.confirm = jumpPressed;
    dopeSkate.gamepad.back = backPressed;
    dopeSkate.gamepad.close = closePressed;
    dopeSkate.gamepad.start = startPressed;

    if(!touchPriority && !menuOpen && pad.axes && pad.axes.length){
      dopeSkate.inputs.left = pad.axes[0] < -0.4;
      dopeSkate.inputs.right = pad.axes[0] > 0.4;
    }
  }
}

function updateDopeSkateUI(){
  if(!dopeSkate.els) return;
  if(dopeSkate.els.hud){
    const showHud = dopeSkate.running && !dopeSkate.paused && !dopeSkate.gameOver;
    dopeSkate.els.hud.classList.toggle('hidden', !showHud);
  }
  if(dopeSkate.els.score) dopeSkate.els.score.textContent = String(dopeSkate.scoreTotal);
  if(dopeSkate.els.combo) dopeSkate.els.combo.textContent = `${dopeSkate.combo.multiplier}x`;
  if(dopeSkate.els.cds) dopeSkate.els.cds.textContent = String(dopeSkate.cds);
  if(dopeSkate.els.best) dopeSkate.els.best.textContent = String(state.dopeSkate.highScore || 0);
  if(dopeSkate.els.localBest) dopeSkate.els.localBest.textContent = String(state.dopeSkate.highScore || 0);
  if(dopeSkate.els.overScore) dopeSkate.els.overScore.textContent = String(dopeSkate.scoreTotal);
  if(dopeSkate.els.overBase) dopeSkate.els.overBase.textContent = String(dopeSkate.scoreBase || 0);
  if(dopeSkate.els.overCombo) dopeSkate.els.overCombo.textContent = String(dopeSkate.comboBank || 0);
  if(dopeSkate.els.overBliss) dopeSkate.els.overBliss.textContent = String(dopeSkate.blissBonus || 0);
  if(dopeSkate.els.overCds) dopeSkate.els.overCds.textContent = String(dopeSkate.cds);
  if(dopeSkate.els.overBest) dopeSkate.els.overBest.textContent = String(state.dopeSkate.highScore || 0);
  if(dopeSkate.els.wallet && dopeSkate.data) dopeSkate.els.wallet.textContent = `CD ${dopeSkate.data.wallet || 0}`;
  if(dopeSkate.els.globalBest) dopeSkate.els.globalBest.textContent = '—';
  if(dopeSkate.els.difficultySelect && dopeSkate.data && dopeSkate.data.settings){
    dopeSkate.els.difficultySelect.value = dopeSkate.data.settings.difficulty || 'medium';
  }
  if(dopeSkate.els.sfxToggle && dopeSkate.data && dopeSkate.data.settings){
    const enabled = !!dopeSkate.data.settings.sfx;
    dopeSkate.els.sfxToggle.dataset.enabled = enabled ? '1' : '0';
    dopeSkate.els.sfxToggle.textContent = enabled ? t('skate.settings.sfxOn') : t('skate.settings.sfxOff');
  }
  if(dopeSkate.els.hitboxToggle && dopeSkate.data && dopeSkate.data.settings){
    const enabled = !!dopeSkate.data.settings.hitboxes;
    dopeSkate.els.hitboxToggle.dataset.enabled = enabled ? '1' : '0';
    dopeSkate.els.hitboxToggle.textContent = enabled ? t('skate.settings.hitboxesOn') : t('skate.settings.hitboxesOff');
  }
  if(dopeSkate.els.resumeButtons){
    const showResume = dopeSkate.started && !dopeSkate.gameOver;
    dopeSkate.els.resumeButtons.forEach(btn => btn.classList.toggle('hidden', !showResume));
  }
  if(dopeSkate.els.comboMeter){
    const elapsed = Math.max(0, dopeSkate.time - dopeSkate.lastTrickAt);
    const ratio = dopeSkate.combo.active ? Math.max(0, 1 - elapsed / dopeSkate.comboWindow) : 0;
    dopeSkate.els.comboMeter.style.width = `${Math.floor(ratio * 100)}%`;
  }
  if(dopeSkate.els.landingIndicator){
    const fb = dopeSkate.landingFeedback || { state: '', text: '', timer: 0 };
    const hasFeedback = fb.timer > 0 && fb.text;
    dopeSkate.els.landingIndicator.dataset.state = hasFeedback ? fb.state : 'idle';
    dopeSkate.els.landingIndicator.textContent = hasFeedback ? fb.text : 'Landing: --';
  }
  if(dopeSkate.mission){
    const m = dopeSkate.mission;
    const progress = Math.min(m.target, Math.max(0, m.progress || 0));
    const tierLabel = (m.tier || 'easy').toUpperCase();
    if(dopeSkate.els.missionTitle){
      dopeSkate.els.missionTitle.textContent = m.label;
    }
    if(dopeSkate.els.missionCount){
      dopeSkate.els.missionCount.textContent = `${progress}/${m.target}`;
    }
    if(dopeSkate.els.missionTier){
      dopeSkate.els.missionTier.textContent = tierLabel;
    }
    if(dopeSkate.els.missionStreak){
      dopeSkate.els.missionStreak.textContent = `Streak x${dopeSkate.missionStreak || 0}`;
    }
    if(dopeSkate.els.missionReward){
      dopeSkate.els.missionReward.textContent = `Reward +${m.rewardCd} CD | +${m.rewardScore} pts`;
    }
    if(dopeSkate.els.missionBox){
      dopeSkate.els.missionBox.dataset.tier = m.tier || 'easy';
    }
    if(dopeSkate.els.missionMeter){
      const ratio = m.target > 0 ? (progress / m.target) : 0;
      dopeSkate.els.missionMeter.style.width = `${Math.floor(ratio * 100)}%`;
    }
  } else {
    if(dopeSkate.els.missionTitle) dopeSkate.els.missionTitle.textContent = '—';
    if(dopeSkate.els.missionCount) dopeSkate.els.missionCount.textContent = '0/0';
    if(dopeSkate.els.missionTier) dopeSkate.els.missionTier.textContent = '—';
    if(dopeSkate.els.missionStreak) dopeSkate.els.missionStreak.textContent = 'Streak x0';
    if(dopeSkate.els.missionReward) dopeSkate.els.missionReward.textContent = 'Reward —';
    if(dopeSkate.els.missionBox) dopeSkate.els.missionBox.dataset.tier = 'easy';
    if(dopeSkate.els.missionMeter) dopeSkate.els.missionMeter.style.width = '0%';
  }
  dopeSkateRenderComboList();
  dopeSkateRenderBlissHUD();
  dopeSkateUpdateBalanceUI();
}

function dopeSkateHandleKey(e){
  if(!isDopeSkateActive()) return false;
  const tag = e.target && e.target.tagName;
  if(tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return false;

  const key = e.key.toLowerCase();
  let handled = true;
  if(key === 'escape'){
    dopeSkateShowMenu('play');
  } else if(key === 'arrowleft' || key === 'a'){
    dopeSkate.inputs.left = true;
  } else if(key === 'arrowright' || key === 'd'){
    dopeSkate.inputs.right = true;
  } else if(key === 'arrowup' || key === 'w' || key === ' ' || key === 'spacebar'){
    dopeSkate.jumpHeld = true;
    dopeSkateRegisterJump();
  } else if(key === 'z'){
    dopeSkateRegisterTrick('trick1');
  } else if(key === 'x'){
    dopeSkateRegisterTrick('trick2');
  } else if(key === 'c'){
    dopeSkateRegisterTrick('trick3');
  } else if(key === 'h'){
    if(dopeSkate.data){
      dopeSkate.data.settings = dopeSkate.data.settings || {};
      dopeSkate.data.settings.hitboxes = !dopeSkate.data.settings.hitboxes;
      if(dopeSkate.els && dopeSkate.els.hitboxToggle){
        dopeSkate.els.hitboxToggle.dataset.enabled = dopeSkate.data.settings.hitboxes ? '1' : '0';
        dopeSkate.els.hitboxToggle.textContent = dopeSkate.data.settings.hitboxes ? t('skate.settings.hitboxesOn') : t('skate.settings.hitboxesOff');
      }
      saveDopeSkateData(dopeSkate.data);
    }
  } else if(key === 'r' && dopeSkate.gameOver){
    dopeSkateStartRun();
  } else if(key === 'enter' && !dopeSkate.running && !dopeSkate.gameOver){
    dopeSkateStartRun();
  } else {
    handled = false;
  }

  if(handled){
    e.preventDefault();
  }
  return handled;
}

function dopeSkateHandleKeyUp(e){
  if(!isDopeSkateActive()) return false;
  const key = e.key.toLowerCase();
  if(key === 'arrowleft' || key === 'a'){
    dopeSkate.inputs.left = false;
    e.preventDefault();
    return true;
  }
  if(key === 'arrowright' || key === 'd'){
    dopeSkate.inputs.right = false;
    e.preventDefault();
    return true;
  }
  if(key === 'arrowup' || key === 'w' || key === ' ' || key === 'spacebar'){
    dopeSkate.jumpHeld = false;
    e.preventDefault();
    return true;
  }
  return false;
}

function dopeSkateHandleTrick(slot){
  const player = dopeSkate.player;
  if(!player || (player.mode !== 'air' && player.mode !== 'grind')) return;
  const trick = dopeSkatePickTrick(slot);
  if(!trick) return;
  if(dopeSkate.time - dopeSkate.lastTrickAt < 0.14 && dopeSkate.lastTrickId !== 'ollie') return;
  dopeSkate.lastTrickAt = dopeSkate.time;
  dopeSkate.lastTrickId = trick.id;
  dopeSkate.combo.active = true;
  dopeSkate.combo.points += trick.points;
  dopeSkate.combo.tricks.push(trick.name);
  dopeSkate.combo.unique.add(trick.id);
  dopeSkate.combo.multiplier = Math.max(dopeSkate.combo.multiplier, dopeSkate.combo.unique.size);
  dopeSkateStartTrickAnim(trick.id);
  dopeSkateSpawnTrickText(trick.name);
  dopeSkate.cameraShake = Math.max(dopeSkate.cameraShake, 4);
  dopeSkatePlaySound('trick');
}

function dopeSkateStartTrickAnim(trickId){
  const player = dopeSkate.player;
  if(!player) return;
  const durationMap = {
    ollie: 0.3,
    kickflip: 0.45,
    heelflip: 0.45,
    shuvit: 0.4,
    hardflip: 0.5,
    varial: 0.5,
    laserflip: 0.55,
    inward: 0.52,
    lateflip: 0.5,
  };
  player.trickAnim = {
    id: trickId,
    t: 0,
    duration: durationMap[trickId] || 0.4,
  };
}

function dopeSkateUpdateAnimations(dt){
  const player = dopeSkate.player;
  if(!player) return;
  player.wheelAngle += dopeSkate.speed * dt * 0.08;
  player.squash = Math.max(0, player.squash - dt * 2.8);
  player.landingBend = Math.max(0, (player.landingBend || 0) - dt * 2.5);
  player.bodyLean = 0;
  player.bodyBob = 0;
  player.torsoPitch = 0;
  player.armSwing = 0;
  player.kneeBend = Math.max(0, Math.min(1, player.landingBend || 0));
  player.boardSpin = 0;
  player.boardAngle = 0;
  player.boardScaleY = 1;
  const lateralLean = dopeSkate.inputs.left ? -0.12 : (dopeSkate.inputs.right ? 0.12 : 0);
  player.bodyLean += lateralLean;
  player.armSwing += lateralLean * 1.6;
  if(player.onGround && dopeSkate.running){
    player.bodyBob = 0;
    const sway = Math.sin(dopeSkate.time * 7.2) * 0.015;
    player.bodyLean += sway;
    player.armSwing += Math.sin(dopeSkate.time * 11.5) * 0.12;
  }
  if(!player.onGround){
    player.boardAngle += Math.max(-0.22, Math.min(0.22, player.vy / 920));
    player.bodyLean += Math.max(-0.16, Math.min(0.16, player.vy / 1600));
    player.armSwing += Math.max(-0.25, Math.min(0.25, player.vy / 900));
    if(player.vy > 80){
      player.kneeBend = Math.max(player.kneeBend, Math.min(0.35, (player.vy - 80) / 500));
    }
  }
  if(player.mode === 'grind' && player.grind){
    player.bodyLean += (player.grind.balance - 0.5) * 0.36;
    player.boardAngle += (player.grind.balance - 0.5) * 0.2;
    player.armSwing += (player.grind.balance - 0.5) * 1.15;
    player.kneeBend = Math.max(player.kneeBend, 0.2);
  }
  if(player.trickAnim){
    player.trickAnim.t += dt;
    const progress = Math.min(1, player.trickAnim.t / Math.max(0.01, player.trickAnim.duration || 0.4));
    const trickVisual = {
      ollie: { spinTurns: 0.1, flip: false, pitch: 0.22 },
      kickflip: { spinTurns: 0.2, flip: true, pitch: 0.18 },
      heelflip: { spinTurns: -0.2, flip: true, pitch: 0.18 },
      shuvit: { spinTurns: 1.0, flip: false, pitch: 0.14 },
      varial: { spinTurns: 1.2, flip: true, pitch: 0.2 },
      hardflip: { spinTurns: 1.35, flip: true, pitch: 0.28 },
      laserflip: { spinTurns: -1.5, flip: true, pitch: 0.3 },
      inward: { spinTurns: -1.2, flip: true, pitch: 0.26 },
      lateflip: { spinTurns: 0.7, flip: true, pitch: 0.16 },
    };
    const cfg = trickVisual[player.trickAnim.id] || { spinTurns: 0.3, flip: false, pitch: 0.14 };
    const arc = Math.sin(progress * Math.PI);
    player.boardSpin += cfg.spinTurns * progress * Math.PI * 2;
    player.boardAngle += arc * cfg.pitch;
    player.bodyBob -= arc * 6.8;
    player.bodyLean += cfg.spinTurns * 0.08;
    player.torsoPitch += arc * cfg.pitch * 0.9;
    player.armSwing += Math.sin(progress * Math.PI * 2) * 0.3;
    player.kneeBend = Math.max(player.kneeBend, arc * 0.16);
    if(cfg.flip){
      player.boardScaleY = Math.max(0.2, Math.abs(Math.cos(progress * Math.PI * 2)));
      player.bodyLean += Math.sin(progress * Math.PI * 2) * 0.08;
    }
    if(progress >= 1) player.trickAnim = null;
  }
  player.torsoPitch += player.boardAngle * 0.7;
  player.bodyLean += player.torsoPitch * 0.2;
  player.armSwing += player.torsoPitch * 0.9;

  if(player.onGround && dopeSkate.running && player.mode !== 'grind'){
    player.trailTimer = Math.max(0, (player.trailTimer || 0) - dt);
    if(player.trailTimer <= 0){
      const footY = player.y + player.h;
      dopeSkateSpawnWheelTrail(player.x + 10, footY - 6);
      dopeSkateSpawnWheelTrail(player.x + player.w - 10, footY - 6);
      player.trailTimer = 0.045;
    }
  } else {
    player.trailTimer = 0;
  }

  // Sprite animation state machine (visual only)
  let desired = 'idle';
  if(dopeSkate.gameOver){
    desired = 'bail';
  } else if(player.mode === 'grind'){
    desired = 'grind';
  } else if(!player.onGround){
    desired = player.vy < 0 ? 'ollie' : 'air';
  } else if(player.justLanded){
    desired = 'land';
  } else if(dopeSkate.running){
    desired = 'push';
  }

  const anim = dopeSkate.anim || { state: 'idle', t: 0, frame: 0 };
  if(anim.state !== desired){
    anim.state = desired;
    anim.t = 0;
    anim.frame = 0;
  } else {
    anim.t += dt;
  }

  const cfg = DOPE_SKATE_SPRITES.skater.animations[anim.state] || DOPE_SKATE_SPRITES.skater.animations.idle;
  const frames = Math.max(1, cfg.frames || 1);
  const fps = Math.max(1, cfg.fps || 1);
  const rawFrame = Math.floor(anim.t * fps);

  if(cfg.loop){
    anim.frame = rawFrame % frames;
  } else {
    anim.frame = Math.min(frames - 1, rawFrame);
    if(rawFrame >= frames){
      if(anim.state === 'ollie' && !player.onGround) anim.state = 'air';
      else if(anim.state === 'land') anim.state = dopeSkate.running ? 'push' : 'idle';
      anim.t = 0;
      anim.frame = 0;
    }
  }
  dopeSkate.anim = anim;
  player.justLanded = false;
}

function dopeSkateSpawnTrickText(text){
  if(dopeSkate.particles.length > 120) return;
  const player = dopeSkate.player;
  const x = player ? player.x + 30 : 160;
  const y = player ? player.y - 8 : 140;
  dopeSkate.particles.push({
    type: 'text',
    text,
    x,
    y,
    vx: -10 + Math.random() * 20,
    vy: -40 - Math.random() * 30,
    life: 0.8,
  });
}

function dopeSkatePickTrick(slot){
  const player = dopeSkate.player;
  const left = dopeSkate.inputs.left;
  const right = dopeSkate.inputs.right;
  const sideways = left || right;
  const descending = !!(player && player.vy > 120);
  const chainHot = dopeSkate.combo.multiplier >= 3;
  const byId = (id)=>DOPE_SKATE_TRICKS.find(t => t.id === id);

  if(slot === 'trick1'){
    if(chainHot && !sideways) return byId('laserflip');
    if(descending && sideways) return byId('inward');
    if(sideways) return byId('heelflip');
    return byId('kickflip');
  }
  if(slot === 'trick2'){
    if(descending && !sideways) return byId('lateflip');
    if(sideways) return byId('varial');
    return byId('shuvit');
  }
  if(slot === 'trick3'){
    if(player && player.mode === 'grind' && chainHot) return byId('lateflip');
    if(descending && sideways) return byId('inward');
    return byId('hardflip');
  }
  return null;
}

function dopeSkateEvaluateLanding(impactVy){
  if(!dopeSkate.combo.active || dopeSkate.combo.points <= 0){
    return { label: '', multiplier: 1 };
  }
  const impact = Math.abs(impactVy || 0);
  const trickAge = Math.max(0, dopeSkate.time - dopeSkate.lastTrickAt);
  if(
    trickAge <= DOPE_SKATE_COMBAT.perfectLandingMaxAgeSec &&
    impact <= DOPE_SKATE_COMBAT.perfectLandingMaxImpact
  ){
    return { label: 'perfect', multiplier: 1.25 };
  }
  if(impact >= DOPE_SKATE_COMBAT.sketchyLandingMinImpact){
    return { label: 'sketchy', multiplier: 0.72 };
  }
  return { label: 'clean', multiplier: 1 };
}

function dopeSkateApplyComboPenalty(){
  if(dopeSkate.combo.points <= 0) return;
  const carryPoints = Math.floor(dopeSkate.combo.points * 0.35);
  const reducedMultiplier = Math.max(1, dopeSkate.combo.multiplier - 1);
  const salvage = Math.floor((dopeSkate.combo.points - carryPoints) * reducedMultiplier * dopeSkate.scoreMultiplier * 0.7);
  dopeSkate.comboBank += salvage;
  dopeSkate.combo.points = carryPoints;
  dopeSkate.combo.tricks = dopeSkate.combo.tricks.slice(-1);
  dopeSkate.combo.unique.clear();
  if(dopeSkate.lastTrickId){
    dopeSkate.combo.unique.add(dopeSkate.lastTrickId);
  }
  dopeSkate.combo.multiplier = reducedMultiplier;
  dopeSkate.combo.active = dopeSkate.combo.points > 0;
  dopeSkate.lastTrickAt = dopeSkate.time;
  dopeSkate.combo.lastLandingQuality = 'drop';
  dopeSkateSpawnTrickText('Combo Drop');
  dopeSkateSetLandingFeedback('drop', 'Combo dropped', 0.72);
  dopeSkate.cameraShake = Math.max(dopeSkate.cameraShake, 2);
}

function dopeSkateResolveCombo(landing = null){
  if(dopeSkate.combo.points <= 0) return;
  const achievedMultiplier = dopeSkate.combo.multiplier;
  const landingMultiplier = landing && Number.isFinite(landing.multiplier) ? landing.multiplier : 1;
  const bonus = Math.floor(dopeSkate.combo.points * dopeSkate.combo.multiplier * landingMultiplier * dopeSkate.scoreMultiplier);
  dopeSkate.comboBank += bonus;
  dopeSkate.combo.lastLandingQuality = landing && landing.label ? landing.label : '';
  if(dopeSkate.combo.lastLandingQuality === 'perfect'){
    dopeSkateSpawnTrickText('Perfect Landing');
    dopeSkateSetLandingFeedback('perfect', 'Perfect landing', 0.9);
    dopeSkateMissionProgress('cleanLanding', 1);
    dopeSkate.cameraShake = Math.max(dopeSkate.cameraShake, 3);
    dopeSkatePlaySound('collect');
  } else if(dopeSkate.combo.lastLandingQuality === 'sketchy'){
    dopeSkateSpawnTrickText('Sketchy Landing');
    dopeSkateSetLandingFeedback('sketchy', 'Sketchy landing', 0.95);
  } else {
    dopeSkateSetLandingFeedback('ok', 'OK landing', 0.82);
    dopeSkateMissionProgress('cleanLanding', 1);
  }
  dopeSkateMissionProgress('comboMultiplier', 1, achievedMultiplier);
  dopeSkate.combo.points = 0;
  dopeSkate.combo.tricks = [];
  dopeSkate.combo.unique.clear();
  dopeSkate.combo.multiplier = 1;
  dopeSkate.combo.active = false;
}

function dopeSkateAddTrickById(id){
  const trick = DOPE_SKATE_TRICKS.find(t => t.id === id);
  if(!trick) return;
  dopeSkate.combo.active = true;
  dopeSkate.combo.points += trick.points;
  dopeSkate.combo.tricks.push(trick.name);
  dopeSkate.combo.unique.add(trick.id);
  dopeSkate.combo.multiplier = Math.max(dopeSkate.combo.multiplier, dopeSkate.combo.unique.size);
  dopeSkate.lastTrickAt = dopeSkate.time;
  dopeSkate.lastTrickId = trick.id;
  dopeSkateStartTrickAnim(trick.id);
  dopeSkateSpawnTrickText(trick.name);
}

function dopeSkateAddCustomTrick(id, name, points){
  dopeSkate.combo.active = true;
  dopeSkate.combo.points += points;
  dopeSkate.combo.tricks.push(name);
  dopeSkate.combo.unique.add(id);
  dopeSkate.combo.multiplier = Math.max(dopeSkate.combo.multiplier, dopeSkate.combo.unique.size);
  dopeSkate.lastTrickAt = dopeSkate.time;
  dopeSkate.lastTrickId = id;
  dopeSkateSpawnTrickText(name);
  dopeSkate.cameraShake = Math.max(dopeSkate.cameraShake, 3);
}

function dopeSkatePickBlissLetter(){
  const remaining = [];
  const counts = dopeSkate.blissCounts;
  if(counts.B < 1) remaining.push('B');
  if(counts.L < 1) remaining.push('L');
  if(counts.I < 1) remaining.push('I');
  if(counts.S < 2) remaining.push('S');
  if(remaining.length === 0) return null;
  return remaining[Math.floor(Math.random() * remaining.length)];
}

function dopeSkateHasBlissComplete(){
  const counts = dopeSkate.blissCounts;
  return counts.B >= 1 && counts.L >= 1 && counts.I >= 1 && counts.S >= 2;
}

function dopeSkateCheckCollisions(){
  const playerBox = dopeSkateGetPlayerHitbox('obstacle');
  for(const ob of dopeSkate.obstacles){
    if(dopeSkateRectHit(playerBox, ob)){
      dopeSkatePlaySound('crash');
      dopeSkateGameOver();
      return;
    }
  }

  for(const rail of dopeSkate.rails){
    if(dopeSkate.player.mode !== 'grind' && dopeSkate.player.vy > 80){
      const railTopBox = dopeSkateGetRailTopBox(rail, 0);
      const lowerRailTopBox = rail.lowerTopOffset != null ? dopeSkateGetRailTopBox(rail, 1) : null;
      const p = dopeSkate.player;
      const footBox = {
        x: p.x + 8,
        y: p.y + p.h - 12,
        w: Math.max(16, p.w - 16),
        h: 12,
      };
      const hitPrimary = dopeSkateRectHit(footBox, railTopBox);
      const hitLower = lowerRailTopBox ? dopeSkateRectHit(footBox, lowerRailTopBox) : false;
      if(hitPrimary || hitLower){
        dopeSkateStartGrind(rail, hitLower ? lowerRailTopBox : railTopBox);
        break;
      }
    }
  }

  const pickupBox = dopeSkateGetPlayerHitbox('collect');
  for(const item of dopeSkate.collectibles){
    if(dopeSkateRectHit(pickupBox, item)){
      dopeSkateCollect(item);
      item.collected = true;
    }
  }
  dopeSkate.collectibles = dopeSkate.collectibles.filter(item => !item.collected);
}

function dopeSkateStartGrind(rail, contactBox = null){
  const player = dopeSkate.player;
  if(!player) return;
  const surface = contactBox || dopeSkateGetRailTopBox(rail, 0);
  player.mode = 'grind';
  player.onGround = false;
  player.vy = 0;
  player.grind = {
    rail,
    surfaceY: surface.y + surface.h,
    balance: 0.5,
    drift: Math.random() > 0.5 ? 1 : -1,
    trick: dopeSkatePickGrindTrick(),
  };
  player.grind.rate = player.grind.trick.rate;
  dopeSkateAddCustomTrick(player.grind.trick.id, player.grind.trick.name, player.grind.trick.points);
  dopeSkateMissionProgress('grindCount', 1);
  dopeSkateSpawnSpark(player.x + 16, surface.y + 1, { count: 7, spreadX: 18, spreadY: 8, speed: 145 });
  dopeSkateAddCameraShake(2.2);
  dopeSkatePlaySound('grind');
}

function dopeSkatePickGrindTrick(){
  if(dopeSkate.inputs.left) return { id: 'noseslide', name: 'Noseslide', points: 180, rate: 160 };
  if(dopeSkate.inputs.right) return { id: 'boardslide', name: 'Boardslide', points: 180, rate: 160 };
  return { id: '50-50', name: '50-50', points: 160, rate: 140 };
}

function dopeSkateUpdateGrind(dt){
  const player = dopeSkate.player;
  if(!player || !player.grind) return;
  const rail = player.grind.rail;
  const surfaceY = Number.isFinite(player.grind.surfaceY)
    ? player.grind.surfaceY
    : (dopeSkateGetRailTopBox(rail, 0).y + dopeSkateGetRailTopBox(rail, 0).h);
  player.y = surfaceY - player.h + 4;
  player.x = 130;

  const balanceSpeed = 0.55;
  if(dopeSkate.inputs.left) player.grind.balance -= balanceSpeed * dt;
  if(dopeSkate.inputs.right) player.grind.balance += balanceSpeed * dt;
  player.grind.balance += player.grind.drift * 0.18 * dt;
  if(Math.random() < 0.02) player.grind.drift *= -1;

  dopeSkate.combo.active = true;
  dopeSkate.combo.points += Math.floor(player.grind.rate * dt);
  if(Math.random() < 0.86){
    dopeSkateSpawnSpark(rail.x + 32, surfaceY - 2, { count: 2, spreadX: 10, spreadY: 5, speed: 92 });
  }

  if(player.grind.balance < 0 || player.grind.balance > 1){
    dopeSkatePlaySound('crash');
    dopeSkateGameOver();
    return;
  }

  if(rail.x + rail.w < player.x + 12){
    player.mode = 'air';
    player.grind = null;
    player.vy = -(rail.popBoost || 118);
    player.boardAngle -= 0.12;
    player.landingBend = Math.max(player.landingBend || 0, 0.22);
    dopeSkateAddCameraShake(1.15);
  }
}

function dopeSkateCollect(item){
  if(item.type === 'cd'){
    dopeSkate.cds += 1;
    dopeSkateMissionProgress('cdCollect', 1);
    dopeSkateSpawnCollectFx(item.x + item.w / 2, item.y + item.h / 2);
    dopeSkatePlaySound('collect');
    return;
  }
  if(item.type === 'bliss'){
    const counts = dopeSkate.blissCounts;
    if(item.letter === 'S' && counts.S < 2){
      counts.S += 1;
    } else if(item.letter !== 'S' && counts[item.letter] < 1){
      counts[item.letter] += 1;
    }
    dopeSkateSpawnCollectFx(item.x + item.w / 2, item.y + item.h / 2);
    dopeSkatePlaySound('collect');
  }
}

function dopeSkateGetPlayerHitbox(type = 'obstacle'){
  const p = dopeSkate.player;
  const footY = p.y + p.h;
  const width = Math.max(24, Math.round(p.w * 0.86));
  const height = Math.max(100, Math.round(p.h + 68));
  const base = {
    x: p.x + Math.round((p.w - width) * 0.5),
    y: Math.round(footY - height),
    w: width,
    h: height,
  };
  if(type === 'collect'){
    return {
      x: base.x - 4,
      y: base.y - 4,
      w: base.w + 8,
      h: base.h + 8,
    };
  }
  return {
    x: base.x,
    y: base.y,
    w: base.w,
    h: base.h,
  };
}

function dopeSkateGetRailTopBox(rail, row = 0){
  const topOffset = (row === 1 && rail && rail.lowerTopOffset != null)
    ? rail.lowerTopOffset
    : (Number.isFinite(rail && rail.topOffset) ? rail.topOffset : Math.max(4, Math.round((rail && rail.h ? rail.h : 20) * 0.34)));
  const topH = Number.isFinite(rail && rail.topH) ? rail.topH : Math.max(4, Math.round((rail && rail.h ? rail.h : 20) * 0.3));
  return {
    x: rail.x + 4,
    y: rail.y + topOffset,
    w: Math.max(16, rail.w - 8),
    h: topH,
  };
}

function dopeSkateDrawRail(rail){
  const ctx = dopeSkate.ctx;
  if(!ctx || !rail) return;
  const top = dopeSkateGetRailTopBox(rail, 0);
  const lower = rail.lowerTopOffset != null ? dopeSkateGetRailTopBox(rail, 1) : null;
  const supportTop = lower ? (lower.y + lower.h) : (top.y + top.h);
  const supportBottom = rail.y + rail.h;
  const supportH = Math.max(6, supportBottom - supportTop);

  const drawBar = (bar, alpha = 1)=>{
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#d8e6f7';
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillStyle = '#8ea5be';
    ctx.fillRect(bar.x, bar.y + Math.max(1, Math.floor(bar.h * 0.55)), bar.w, Math.max(1, Math.ceil(bar.h * 0.45)));
    ctx.strokeStyle = 'rgba(237,245,255,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bar.x + 0.5, bar.y + 0.5);
    ctx.lineTo(bar.x + bar.w - 0.5, bar.y + 0.5);
    ctx.stroke();
    ctx.restore();
  };

  drawBar(top, 1);
  if(lower){
    drawBar(lower, 0.95);
  }

  const supportCount = Math.max(2, Math.round(rail.w / 92));
  for(let i = 0; i < supportCount; i += 1){
    const t = supportCount === 1 ? 0.5 : (i / (supportCount - 1));
    const x = Math.round(rail.x + 12 + (rail.w - 24) * t);
    ctx.fillStyle = '#8a8f97';
    ctx.fillRect(x - 2, supportTop, 4, supportH);
    ctx.fillStyle = '#6b7078';
    ctx.fillRect(x - 2, supportTop + supportH - 2, 4, 2);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fillRect(rail.x + 4, supportBottom, Math.max(12, rail.w - 8), 2);
}

function dopeSkateAddCameraShake(amount){
  if(!Number.isFinite(amount) || amount <= 0) return;
  dopeSkate.cameraShake = Math.max(dopeSkate.cameraShake, amount);
}

function dopeSkateRectHit(a, b){
  return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h);
}

function dopeSkateRenderComboList(){
  if(!dopeSkate.els || !dopeSkate.els.comboList) return;
  const list = dopeSkate.combo.tricks.slice(-4);
  if(list.length === 0){
    if(dopeSkate.lastComboHtml !== ''){
      dopeSkate.els.comboList.innerHTML = '';
      dopeSkate.lastComboHtml = '';
    }
    return;
  }
  const html = list.map(name => `<span class="skate-combo-item">${name}</span>`).join('');
  if(html !== dopeSkate.lastComboHtml){
    dopeSkate.els.comboList.innerHTML = html;
    dopeSkate.lastComboHtml = html;
  }
}

function dopeSkateRenderBlissHUD(){
  if(!dopeSkate.els || !dopeSkate.els.bliss) return;
  const counts = dopeSkate.blissCounts;
  const key = `${counts.B}${counts.L}${counts.I}${counts.S}`;
  if(key === dopeSkate.lastBlissKey) return;
  const letters = [
    { letter:'B', active: counts.B > 0 },
    { letter:'L', active: counts.L > 0 },
    { letter:'I', active: counts.I > 0 },
    { letter:'S', active: counts.S > 0 },
    { letter:'S', active: counts.S > 1 },
  ];
  dopeSkate.els.bliss.innerHTML = letters.map(item => (
    `<span class="skate-bliss-letter${item.active ? ' active' : ''}">${item.letter}</span>`
  )).join('');
  dopeSkate.lastBlissKey = key;
}

function dopeSkateUpdateBalanceUI(){
  if(!dopeSkate.els || !dopeSkate.els.balance) return;
  const isGrind = dopeSkate.player && dopeSkate.player.mode === 'grind' && dopeSkate.player.grind;
  dopeSkate.els.balance.classList.toggle('hidden', !isGrind);
  if(isGrind && dopeSkate.els.balanceIndicator){
    const pos = Math.max(0, Math.min(1, dopeSkate.player.grind.balance));
    dopeSkate.els.balanceIndicator.style.left = `calc(${pos * 100}% - 2px)`;
  }
}

function dopeSkateSpawnSpark(x, y){
  let opts = {};
  if(typeof arguments[2] === 'object' && arguments[2]){
    opts = arguments[2];
  }
  const count = Number.isFinite(opts.count) ? Math.max(1, Math.floor(opts.count)) : 3;
  const spreadX = Number.isFinite(opts.spreadX) ? opts.spreadX : 12;
  const spreadY = Number.isFinite(opts.spreadY) ? opts.spreadY : 6;
  const speed = Number.isFinite(opts.speed) ? opts.speed : 105;
  if(dopeSkate.particles.length > 180) return;
  for(let i = 0; i < count; i += 1){
    const life = 0.16 + Math.random() * 0.26;
    dopeSkate.particles.push({
      type: 'spark',
      x: x + (Math.random() - 0.5) * spreadX,
      y: y + (Math.random() - 0.5) * spreadY,
      vx: -speed * 0.4 + Math.random() * speed,
      vy: -speed * (0.45 + Math.random() * 0.35),
      life,
      size: 1 + Math.random() * 1.8,
    });
  }
}

function dopeSkateSpawnLandingDust(x, y, impact = 220){
  if(dopeSkate.particles.length > 220) return;
  const count = Math.max(5, Math.min(12, Math.round(impact / 80)));
  const spread = 8 + Math.min(22, impact / 40);
  for(let i = 0; i < count; i += 1){
    const side = (i % 2 === 0) ? -1 : 1;
    const speed = 40 + Math.random() * (80 + impact * 0.1);
    dopeSkate.particles.push({
      type: 'dust',
      x: x + (Math.random() - 0.5) * spread,
      y: y + Math.random() * 2,
      vx: side * speed * (0.45 + Math.random() * 0.45),
      vy: -18 - Math.random() * 26,
      life: 0.28 + Math.random() * 0.24,
      size: 2 + Math.random() * 3.5,
      alpha: 0.35 + Math.random() * 0.3,
    });
  }
}

function dopeSkateSpawnWheelTrail(x, y){
  if(dopeSkate.particles.length > 240) return;
  dopeSkate.particles.push({
    type: 'trail',
    x,
    y,
    vx: -24 - Math.random() * 42,
    vy: -4 + Math.random() * 8,
    life: 0.12 + Math.random() * 0.14,
    size: 1.4 + Math.random() * 1.8,
    alpha: 0.18 + Math.random() * 0.16,
  });
}

function dopeSkateSpawnCollectFx(x, y){
  if(dopeSkate.particles.length > 120) return;
  for(let i = 0; i < 6; i += 1){
    dopeSkate.particles.push({
      x,
      y,
      vx: -60 + Math.random() * 120,
      vy: -120 + Math.random() * 80,
      life: 0.35 + Math.random() * 0.2,
    });
  }
}

function dopeSkateUpdateParticles(dt){
  dopeSkate.particles.forEach(p => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if(p.type === 'spark'){
      p.vx *= Math.max(0, 1 - dt * 1.9);
      p.vy += 260 * dt;
      p.size = Math.max(0.6, p.size - dt * 2.6);
      return;
    }
    if(p.type === 'dust'){
      p.vx *= Math.max(0, 1 - dt * 3.2);
      p.vy += 110 * dt;
      p.size = Math.max(0.8, p.size - dt * 1.2);
      return;
    }
    if(p.type === 'trail'){
      p.vx *= Math.max(0, 1 - dt * 6);
      p.vy += 36 * dt;
      p.size = Math.max(0.6, p.size - dt * 3.8);
      return;
    }
    p.vy += 220 * dt;
  });
  dopeSkate.particles = dopeSkate.particles.filter(p => p.life > 0);
}

function dopeSkateDrawParticles(){
  const ctx = dopeSkate.ctx;
  const textParticles = [];
  dopeSkate.particles.forEach(p => {
    if(p.type === 'text'){
      textParticles.push(p);
      return;
    }
    if(p.type === 'spark'){
      const alpha = Math.max(0, Math.min(1, p.life / 0.35));
      ctx.fillStyle = `rgba(255, 214, 126, ${alpha.toFixed(3)})`;
      ctx.fillRect(p.x, p.y, p.size || 1.5, p.size || 1.5);
      return;
    }
    if(p.type === 'dust'){
      const alpha = Math.max(0, Math.min(1, (p.alpha || 0.35) * (p.life / 0.5)));
      const size = p.size || 2;
      ctx.fillStyle = `rgba(96, 104, 112, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, size * 0.8, size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if(p.type === 'trail'){
      const alpha = Math.max(0, Math.min(1, (p.alpha || 0.2) * (p.life / 0.24)));
      const size = p.size || 1.8;
      ctx.fillStyle = `rgba(34, 38, 44, ${alpha.toFixed(3)})`;
      ctx.fillRect(p.x, p.y, size, Math.max(1, size * 0.68));
      return;
    }
    ctx.fillStyle = '#ffd27d';
    ctx.fillRect(p.x, p.y, 2, 2);
  });
  textParticles.forEach(p => {
    ctx.fillStyle = '#f8fffd';
    ctx.font = '12px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillText(p.text, p.x, p.y);
    ctx.globalAlpha = 1;
  });
}

function dopeSkateFinalizeScore(){
  const base = dopeSkate.scoreBase + dopeSkate.comboBank;
  const blissComplete = dopeSkateHasBlissComplete();
  dopeSkate.blissBonus = blissComplete ? base : 0;
  dopeSkate.scoreTotal = base + dopeSkate.blissBonus;
  if(dopeSkate.scoreTotal > state.dopeSkate.highScore){
    state.dopeSkate.highScore = dopeSkate.scoreTotal;
    saveDopeSkateHighScore(state.dopeSkate.highScore);
  }
  recordGameScore('dopeSkate', state.dopeSkate.highScore, new Date().toISOString());
  if(dopeSkate.data){
    dopeSkate.data.wallet = (dopeSkate.data.wallet || 0) + dopeSkate.cds;
    saveDopeSkateData(dopeSkate.data);
  }
}

function dopeSkateGetEquippedAssets(){
  if(dopeSkate.equippedAssets && !dopeSkate.equippedDirty){
    return dopeSkate.equippedAssets;
  }
  const assets = dopeSkate.assets || {};
  const eq = (dopeSkate.data && dopeSkate.data.equipped) ? dopeSkate.data.equipped : {};
  const skaterItem = DOPE_SKATE_SHOP.skater.find(item => item.id === eq.skater) || DOPE_SKATE_SHOP.skater[0];
  const skaterBody = assets[skaterItem && skaterItem.bodyAsset ? skaterItem.bodyAsset : 'skaterBodyCore'] || assets.skaterBody || null;
  const skaterBodyStep = assets[skaterItem && skaterItem.stepAsset ? skaterItem.stepAsset : 'skaterBodyCoreStep'] || skaterBody || assets.skaterBodyStep || null;
  const equipped = {
    sky: assets[DOPE_SKATE_SHOP.sky.find(item => item.id === eq.sky)?.asset || 'sky'],
    background: assets[DOPE_SKATE_SHOP.background.find(item => item.id === eq.background)?.asset || 'city'],
    ground: assets[DOPE_SKATE_SHOP.ground.find(item => item.id === eq.ground)?.asset || 'ground'],
    skaterBody,
    skaterBodyStep,
    deck: assets.deck || null,
    hat: eq.hat === 'none' ? null : assets[DOPE_SKATE_SHOP.hat.find(item => item.id === eq.hat)?.asset || 'hat'],
  };
  if(!dopeSkate.assetsReady){
    return equipped;
  }
  dopeSkate.equippedAssets = equipped;
  dopeSkate.equippedDirty = false;
  return dopeSkate.equippedAssets;
}

function dopeSkateGetAssetsForLoadout(loadout){
  const assets = dopeSkate.assets || {};
  const getAsset = (cat, fallbackKey) => {
    const id = loadout && loadout[cat];
    if(id === 'none') return null;
    const item = (DOPE_SKATE_SHOP[cat] || []).find(entry => entry.id === id);
    return assets[item ? item.asset : fallbackKey];
  };
  const skaterId = loadout && loadout.skater ? loadout.skater : 'core';
  const skaterItem = DOPE_SKATE_SHOP.skater.find(entry => entry.id === skaterId) || DOPE_SKATE_SHOP.skater[0];
  const skaterBody = assets[skaterItem && skaterItem.bodyAsset ? skaterItem.bodyAsset : 'skaterBodyCore'] || assets.skaterBody || null;
  const skaterBodyStep = assets[skaterItem && skaterItem.stepAsset ? skaterItem.stepAsset : 'skaterBodyCoreStep'] || skaterBody || assets.skaterBodyStep || null;
  return {
    sky: getAsset('sky', 'sky'),
    background: getAsset('background', 'city'),
    ground: getAsset('ground', 'ground'),
    skaterBody,
    skaterBodyStep,
    deck: assets.deck || null,
    skater: getSkaterSpritePath('idle', loadout || {}),
    hat: getAsset('hat', 'hat'),
    board: getBoardSpritePath(loadout || {}),
    wheels: getWheelSpritePath(loadout || {}),
  };
}

function dopeSkateRenderShop(){
  if(!dopeSkate.els || !dopeSkate.els.shopList || !dopeSkate.data) return;
  const wallet = dopeSkate.data.wallet || 0;
  dopeSkate.els.wallet.textContent = `CD ${wallet}`;
  const equipped = dopeSkate.data.equipped || {};
  const preview = getDopeSkatePreviewState();
  const previewLoadout = preview.active ? { ...equipped, ...preview.loadout } : equipped;

  const currentCat = DOPE_SKATE_SHOP[dopeSkate.shopCategory] ? dopeSkate.shopCategory : 'skater';
  dopeSkate.shopCategory = currentCat;
  if(dopeSkate.els.shopTabs){
    dopeSkate.els.shopTabs.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.skateShopTab === currentCat);
    });
  }

  const labelMap = {
    ground: t('skate.shop.ground'),
    background: t('skate.shop.background'),
    sky: t('skate.shop.sky'),
    skater: t('skate.shop.skater'),
    hat: t('skate.shop.hat'),
    board: t('skate.shop.board'),
    wheels: t('skate.shop.wheels'),
  };
  
  // Build HTML string first
  const html = (DOPE_SKATE_SHOP[currentCat] || []).map(item => {
    const cat = currentCat;
    const label = labelMap[cat] || cat;
    const owned = (dopeSkate.data.owned[cat] || []).includes(item.id);
    const isEquipped = equipped[cat] === item.id;
    const isPreview = preview.active && preview.selectedCategory === cat && preview.selectedItemId === item.id;
    const actionLabel = owned ? (isEquipped ? t('skate.shop.equipped') : t('skate.shop.equip')) : `${t('skate.shop.buy')} CD ${item.cost}`;
    return `
      <div class="skate-shop-item ${isEquipped ? 'active' : ''} ${isPreview ? 'preview' : ''}" data-skate-item="${item.id}" data-skate-cat="${cat}">
        <strong>${label}: ${item.name}</strong>
        <span class="tiny">${isPreview ? t('skate.shop.previewing') : (owned ? t('skate.shop.owned') : `CD ${item.cost}`)}</span>
        <button class="skate-btn ghost" type="button" data-skate-shop-action>${actionLabel}</button>
      </div>
    `;
  }).join('');
  
  dopeSkate.els.shopList.innerHTML = html;

  // Batch event listeners after DOM is set
  const shopItems = dopeSkate.els.shopList.querySelectorAll('[data-skate-item]');
  
  shopItems.forEach(card => {
    const btn = card.querySelector('[data-skate-shop-action]');
    if(btn){
      btn.addEventListener('click', (e)=>{
        dopeSkateHandleShopAction(card.dataset.skateCat, card.dataset.skateItem, card);
        e.stopPropagation();
      });
    }
    card.addEventListener('click', ()=>{
      dopeSkateSetPreview(card.dataset.skateCat, card.dataset.skateItem);
      dopeSkateRenderShop();
    });
  });

  dopeSkateRenderPreview(previewLoadout);
  if(dopeSkate.els.previewStatus){
    dopeSkate.els.previewStatus.textContent = preview.active ? t('skate.shop.previewActive') : t('skate.shop.previewNone');
  }
  if(dopeSkate.els.previewReset){
    dopeSkate.els.previewReset.classList.toggle('hidden', !preview.active);
  }
  dopeSkateMenuEnsureFocus();
}

function dopeSkateHandleShopAction(cat, itemId, cardEl){
  if(!dopeSkate.data) return;
  const item = (DOPE_SKATE_SHOP[cat] || []).find(entry => entry.id === itemId);
  if(!item) return;
  const owned = dopeSkate.data.owned[cat] || [];
  const isEquipped = dopeSkate.data.equipped[cat] === itemId;
  if(!owned.includes(itemId)){
    if((dopeSkate.data.wallet || 0) < item.cost){
      if(cardEl){
        cardEl.classList.add('locked');
        cardEl.addEventListener('animationend', ()=>{ cardEl.classList.remove('locked'); }, { once:true });
      }
      dopeSkatePlaySound('crash');
      return;
    }
    dopeSkate.data.wallet -= item.cost;
    owned.push(itemId);
    dopeSkate.data.owned[cat] = owned;
    dopeSkatePlaySound('collect');
  } else if(!isEquipped){
    dopeSkatePlaySound('trick');
    dopeSkate.data.equipped[cat] = itemId;
    dopeSkate.equippedDirty = true;
    if(cat === 'skater' || cat === 'board' || cat === 'wheels'){
      dopeSkate.spriteDirty = true;
      dopeSkateLoadSprites(dopeSkate.data.equipped);
    }
  }
  saveDopeSkateData(dopeSkate.data);
  if(cardEl){
    cardEl.classList.add('flash');
    cardEl.addEventListener('animationend', ()=>{ cardEl.classList.remove('flash'); }, { once:true });
  }
  dopeSkateRenderShop();
}

function dopeSkateRenderPreview(loadout){
  if(!dopeSkate.els || !dopeSkate.els.previewStage) return;
  const effectiveLoadout = loadout || (dopeSkate.data ? dopeSkate.data.equipped : {});
  const assets = dopeSkateGetAssetsForLoadout(effectiveLoadout);
  const stage = dopeSkate.els.previewStage;
  if(!dopeSkate.els.previewCanvas){
    stage.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'skate-preview-canvas';
    stage.appendChild(canvas);
    dopeSkate.els.previewCanvas = canvas;
  }
  const canvas = dopeSkate.els.previewCanvas;

  const previewKey = JSON.stringify({
    skater: effectiveLoadout && effectiveLoadout.skater ? effectiveLoadout.skater : 'core',
    board: effectiveLoadout && effectiveLoadout.board ? effectiveLoadout.board : 'classic',
    wheels: effectiveLoadout && effectiveLoadout.wheels ? effectiveLoadout.wheels : 'black',
    v: DOPE_SKATE_SPRITE_VERSION,
  });
  dopeSkate.previewRenderToken = (dopeSkate.previewRenderToken || 0) + 1;
  const renderToken = dopeSkate.previewRenderToken;
  if(dopeSkate.previewSpriteKey !== previewKey){
    dopeSkateLoadPreviewSprites(effectiveLoadout).then(() => {
      if(dopeSkate.previewRenderToken === renderToken){
        dopeSkateRenderPreview(effectiveLoadout);
      }
    });
  }

  const rect = stage.getBoundingClientRect();
  const viewW = Math.max(1, Math.floor(rect.width || 260));
  const viewH = Math.max(1, Math.floor(rect.height || 180));
  canvas.width = viewW;
  canvas.height = viewH;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const baseW = 320;
  const baseH = 180;
  const scale = Math.max(0.01, Math.min(viewW / baseW, viewH / baseH));
  const offsetX = Math.floor((viewW - baseW * scale) * 0.5);
  const offsetY = Math.floor((viewH - baseH * scale) * 0.5);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, viewW, viewH);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  if(assets.sky){
    ctx.drawImage(assets.sky, 0, 0, baseW, baseH);
  } else {
    ctx.fillStyle = '#1a2733';
    ctx.fillRect(0, 0, baseW, baseH);
  }
  if(assets.background){
    ctx.globalAlpha = 0.85;
    ctx.drawImage(assets.background, 0, 20, baseW, baseH - 40);
    ctx.globalAlpha = 1;
  }
  const groundY = baseH - 28;
  if(assets.ground){
    ctx.drawImage(assets.ground, 0, groundY, baseW, 28);
  } else {
    ctx.fillStyle = '#2b2b2b';
    ctx.fillRect(0, groundY, baseW, 28);
  }

  const boardDrawW = Math.round(DOPE_SKATE_SPRITES.board.frameW * 0.7);
  const boardDrawH = Math.round(DOPE_SKATE_SPRITES.board.frameH * 0.7);
  const wheelRadius = 6;
  const footY = groundY + 2;
  const boardX = Math.round(baseW / 2 - boardDrawW / 2);
  const boardY = Math.round(footY - 10);
  const wheelInset = boardDrawW * 0.22;
  const wheelOffsetY = boardY + boardDrawH + wheelRadius - 1;
  const boardId = effectiveLoadout && effectiveLoadout.board ? effectiveLoadout.board : 'classic';
  const wheelsId = effectiveLoadout && effectiveLoadout.wheels ? effectiveLoadout.wheels : 'black';
  const boardOverlay = boardId === 'chrome' ? 'rgba(182, 197, 218, 0.4)' : '';
  const wheelPalette = wheelsId === 'blue'
    ? { tire: '#102033', inner: '#2f8cff', core: '#dbe5ff', spoke: '#89b8ff' }
    : { tire: '#15171b', inner: '#4f555f', core: '#d0d8e5', spoke: '#a8b0bd' };

  const drawSheetFrame = (sheet, frame, x, y, w, h)=>{
    if(!sheet || !sheet.img) return false;
    const f = frame % (sheet.frames || 1);
    const sx = f * sheet.frameW;
    ctx.drawImage(sheet.img, sx, 0, sheet.frameW, sheet.frameH, x, y, w, h);
    return true;
  };

  const previewSprites = (dopeSkate.previewSprites && dopeSkate.previewSpriteKey === previewKey) ? dopeSkate.previewSprites : null;
  if(!drawSheetFrame(previewSprites && previewSprites.board, 0, boardX, boardY, boardDrawW, boardDrawH)){
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(boardX, boardY, boardDrawW, boardDrawH);
  }
  if(boardOverlay){
    ctx.fillStyle = boardOverlay;
    ctx.fillRect(boardX, boardY, boardDrawW, boardDrawH);
  }
  const wheelPositions = [
    boardX + wheelInset,
    boardX + boardDrawW - wheelInset,
  ];
  wheelPositions.forEach(wx => {
    ctx.save();
    ctx.translate(Math.round(wx), wheelOffsetY);
    dopeSkateDrawWheel(ctx, wheelRadius, 0, wheelPalette);
    ctx.restore();
  });

  const skaterFrameW = DOPE_SKATE_SPRITES.skater.frameW;
  const skaterFrameH = DOPE_SKATE_SPRITES.skater.frameH;
  const skaterX = Math.round(baseW / 2 - skaterFrameW / 2);
  const skaterY = Math.round(footY - skaterFrameH + 6);
  const skaterSheet = previewSprites && (previewSprites.skater || null);
  if(assets.skaterBody){
    ctx.drawImage(assets.skaterBody, skaterX, skaterY, skaterFrameW, skaterFrameH);
  } else if(!drawSheetFrame(skaterSheet, 0, skaterX, skaterY, skaterFrameW, skaterFrameH)){
    ctx.fillStyle = '#3c4a5a';
    ctx.fillRect(skaterX + 18, skaterY + 30, 28, 52);
  }
  if(assets.hat){
    ctx.drawImage(assets.hat, skaterX + 18, skaterY + 2, 28, 16);
  }
  if(dopeSkate.els.equippedList && dopeSkate.data){
    const shownLoadout = { ...dopeSkate.data.equipped, ...(effectiveLoadout || {}) };
    const order = ['ground', 'background', 'sky', 'skater', 'hat', 'board', 'wheels'];
    dopeSkate.els.equippedList.textContent = order.map(cat => {
      const id = shownLoadout[cat];
      const item = (DOPE_SKATE_SHOP[cat] || []).find(entry => entry.id === id);
      const label = cat.charAt(0).toUpperCase() + cat.slice(1);
      return `${label}: ${item ? item.name : (id || '-')}`;
    }).join(' • ');
  }
}

function dopeSkateUnlockAudio(){
  if(dopeSkate.audio.unlocked) return;
  try{
    if(!dopeSkate.audio.ctx){
      dopeSkate.audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if(!dopeSkate.audio.masterGain){
      dopeSkate.audio.masterGain = dopeSkate.audio.ctx.createGain();
      const settings = dopeSkate.audio.settings || gameAudioSettings;
      dopeSkate.audio.masterGain.gain.value = settings.muted ? 0 : clamp(Number(settings.volume) || 0, 0, 1);
      dopeSkate.audio.masterGain.connect(dopeSkate.audio.ctx.destination);
    }
    dopeSkate.audio.ctx.resume();
    dopeSkate.audio.unlocked = true;
  } catch {}
}

function dopeSkatePlaySound(name){
  if(!dopeSkateIsSfxEnabled()) return;
  if(!dopeSkate.audio.unlocked || !dopeSkate.audio.ctx) return;
  const ctx = dopeSkate.audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const vol = dopeSkateGetVolume();
  gain.gain.value = 0.0001;
  osc.type = 'square';
  const tones = {
    jump: 440,
    land: 220,
    trick: 520,
    grind: 180,
    collect: 660,
    crash: 120,
  };
  osc.frequency.value = tones[name] || 300;
  osc.connect(gain);
  gain.connect(dopeSkate.audio.masterGain || ctx.destination);
  const now = ctx.currentTime;
  gain.gain.exponentialRampToValueAtTime(vol * 0.25, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  const voice = { source:osc, gain };
  dopeSkate.audio.voices.add(voice);
  osc.onended = ()=>{
    dopeSkate.audio.voices.delete(voice);
    try{ osc.disconnect(); gain.disconnect(); }catch{}
  };
  osc.start(now);
  osc.stop(now + 0.16);
}

function dopeSkateGetVolume(){
  return 0.6;
}

function loadClothesCache(){
  try{
    const raw = safeStorage.getItem(CLOTHES_CACHE_KEY);
    if(!raw) return null;
    const parsed = JSON.parse(raw);
    if(!parsed || !Array.isArray(parsed.items)) return null;
    if(!parsed.ts || (Date.now() - parsed.ts) > CLOTHES_CACHE_TTL) return null;
    return parsed.items;
  } catch {
    return null;
  }
}

function saveClothesCache(items){
  try{
    safeStorage.setItem(CLOTHES_CACHE_KEY, JSON.stringify({ ts: Date.now(), items }));
  } catch {}
}

function decodeInstagramUrl(url){
  if(!url) return '';
  return url
    .replace(/\\u0026/g, '&')
    .replace(/\\u003d/g, '=')
    .replace(/\\\//g, '/');
}

function parseInstagramHtml(html){
  if(!html) return [];
  const items = [];
  const re = /"shortcode":"(.*?)".*?"display_url":"(.*?)"/g;
  let match;
  while((match = re.exec(html)) && items.length < 12){
    const shortcode = match[1];
    const display = decodeInstagramUrl(match[2]);
    if(!shortcode || !display) continue;
    const snippet = html.slice(match.index, match.index + 1600);
    const likesMatch = snippet.match(/"edge_media_preview_like":\{"count":(\d+)/);
    const likes = likesMatch ? Number(likesMatch[1]) : null;
    items.push({
      img: display,
      url: `https://www.instagram.com/p/${shortcode}/`,
      likes: Number.isFinite(likes) ? likes : null,
    });
  }
  return items;
}

function parseJsonFromJinaText(raw){
  if(!raw) return null;
  const candidates = [];
  const markdownIdx = raw.indexOf('Markdown Content:');
  if(markdownIdx !== -1){
    candidates.push(raw.slice(markdownIdx + 'Markdown Content:'.length).trim());
  }
  const dataIdx = raw.indexOf('{"data"');
  if(dataIdx !== -1){
    candidates.push(raw.slice(dataIdx).trim());
  }
  const jsonIdx = raw.indexOf('{');
  if(jsonIdx !== -1){
    candidates.push(raw.slice(jsonIdx).trim());
  }
  for(const chunk of candidates){
    if(!chunk) continue;
    try{
      return JSON.parse(chunk);
    } catch {
      const end = chunk.lastIndexOf('}');
      if(end > 0){
        try{
          return JSON.parse(chunk.slice(0, end + 1));
        } catch {}
      }
    }
  }
  return null;
}

function parseInstagramGraphqlResponse(payload, profileUrl, fallbackImage){
  const connection = payload && payload.data && payload.data.xdt_api__v1__feed__user_timeline_graphql_connection;
  const edges = connection && Array.isArray(connection.edges) ? connection.edges : [];
  const items = [];
  for(const edge of edges){
    const node = edge && edge.node ? edge.node : null;
    if(!node) continue;
    const code = node.code;
    const postUrl = code ? `https://www.instagram.com/p/${code}/` : '';
    const candidates = node.image_versions2 && Array.isArray(node.image_versions2.candidates)
      ? node.image_versions2.candidates
      : [];
    const best = candidates.slice().sort((a, b) => (Number(b && b.width) || 0) - (Number(a && a.width) || 0))[0] || null;
    const imageUrl = (best && best.url) || '';
    if(!postUrl && !imageUrl) continue;
    const likes = Number(node.like_count);
    items.push({
      url: postUrl || profileUrl,
      img: imageUrl || fallbackImage,
      likes: Number.isFinite(likes) ? likes : null,
    });
    if(items.length >= 12) break;
  }
  return items;
}

function isClothesFallbackCache(items){
  if(!Array.isArray(items) || !items.length) return true;
  return items.every(item => {
    const img = String(item && item.img ? item.img : '');
    return !img || img.includes('/assets/themes/bliss98/icons/clothes.png') || /(^|\/)Clothes\.png($|\?)/i.test(img);
  });
}

function fetchInstagramProfile(username, profileUrl, fallbackImage){
  const variables = encodeURIComponent(JSON.stringify({
    username,
    first: 12,
    data: {}
  }));
  const url = `https://r.jina.ai/http://www.instagram.com/graphql/query/?query_id=${CLOTHES_PROFILE_QUERY_ID}&variables=${variables}`;
  return fetch(url, { cache: 'no-store' })
    .then(res => res.ok ? res.text() : Promise.reject(new Error('bad')))
    .then(raw => {
      const payload = parseJsonFromJinaText(raw);
      const items = parseInstagramGraphqlResponse(payload, profileUrl, fallbackImage);
      if(items.length) return items;
      return parseInstagramHtml(raw).map(item => ({ ...item, url: item.url || profileUrl }));
    })
    .catch(() => []);
}

function fetchClothesFromInstagram(){
  return fetchInstagramProfile(CLOTHES_PROFILE_USERNAME, CLOTHES_PROFILE_URL, './assets/themes/bliss98/icons/clothes.png');
}

function fetchDievInstagram(){
  return fetchInstagramProfile(DIEV_INSTAGRAM_PROFILE_USERNAME, DIEV_INSTAGRAM_PROFILE_URL, './assets/themes/bliss98/icons/diev.png');
}

function getSortedClothesItems(items){
  const source = Array.isArray(items) ? items : [];
  if(state.clothes.sort !== 'popular') return source.slice();
  return source.slice().sort((a, b) => {
    const likesA = Number.isFinite(Number(a && a.likes)) ? Number(a.likes) : -1;
    const likesB = Number.isFinite(Number(b && b.likes)) ? Number(b.likes) : -1;
    if(likesA !== likesB) return likesB - likesA;
    const urlA = String((a && a.url) || '');
    const urlB = String((b && b.url) || '');
    return urlA.localeCompare(urlB);
  });
}

function renderInstagramItems(grid, items, profileUrl, fallbackImage, alt){
  if(!grid) return;
  grid.innerHTML = items.map(item => {
    const href = escapeHTML(item.url || profileUrl);
    const img = escapeHTML(item.img || fallbackImage);
    const altText = escapeHTML(alt);
    return `
      <a class="clothes-item" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${altText}">
        <img class="clothes-thumb" src="${img}" alt="${altText}" loading="lazy" />
      </a>
    `;
  }).join('');
}

function renderClothesItems(winEl, items){
  const grid = winEl.querySelector('#clothesGrid');
  renderInstagramItems(grid, items, CLOTHES_PROFILE_URL, './assets/themes/bliss98/icons/clothes.png', t('clothes.thumbAlt'));
}

function loadDievInstagramCache(){
  try{
    const parsed = JSON.parse(safeStorage.getItem(DIEV_INSTAGRAM_CACHE_KEY) || 'null');
    if(!parsed || !Array.isArray(parsed.items) || !parsed.ts || (Date.now() - parsed.ts) > CLOTHES_CACHE_TTL) return null;
    return parsed.items;
  } catch { return null; }
}

function saveDievInstagramCache(items){
  try{ safeStorage.setItem(DIEV_INSTAGRAM_CACHE_KEY, JSON.stringify({ ts:Date.now(), items })); } catch {}
}

function applyDievInstagramState(winEl){
  const win = winEl || document.getElementById('win_diev');
  const grid = win && win.querySelector('#dievInstagramGrid');
  if(!grid) return;
  renderInstagramItems(grid, state.dievInstagram.items, DIEV_INSTAGRAM_PROFILE_URL, './assets/themes/bliss98/icons/diev.png', t('diev.instagramAlt'));
}

function initDievInstagramWindow(winEl){
  const win = winEl || document.getElementById('win_diev');
  if(!win) return;
  const status = win.querySelector('#dievInstagramStatus');
  const updateStatus = key => {
    if(!status) return;
    status.textContent = key ? t(key) : '';
    status.classList.toggle('hidden', !key);
  };
  if(state.dievInstagram.items.length){
    applyDievInstagramState(win);
    updateStatus(null);
    return;
  }
  const cached = loadDievInstagramCache();
  if(cached && cached.length){
    state.dievInstagram.items = cached;
    applyDievInstagramState(win);
    updateStatus(null);
    return;
  }
  updateStatus('diev.instagramLoading');
  fetchDievInstagram().then(items => {
    if(items.length) saveDievInstagramCache(items);
    state.dievInstagram.items = (items.length ? items : DIEV_INSTAGRAM_FALLBACK).slice();
    applyDievInstagramState(win);
    updateStatus(null);
  });
}

function applyClothesState(winEl){
  const win = winEl || document.getElementById('win_clothes');
  if(!win) return;
  const grid = win.querySelector('#clothesGrid');
  if(!grid) return;
  grid.classList.toggle('preview-off', !state.clothes.preview);
  renderClothesItems(win, getSortedClothesItems(state.clothes.items));
}

function updateClothesStatus(winEl, key){
  const status = winEl.querySelector('#clothesStatus');
  if(!status) return;
  if(!key){
    status.textContent = '';
    status.classList.add('hidden');
  } else {
    status.textContent = t(key);
    status.classList.remove('hidden');
  }
}

function initClothesWindow(winEl){
  const win = winEl || document.getElementById('win_clothes');
  if(!win) return;
  if(state.clothes.items && state.clothes.items.length){
    applyClothesState(win);
    updateClothesStatus(win, null);
    if(!isClothesFallbackCache(state.clothes.items)) return;
  }
  const cached = loadClothesCache();
  if(cached && cached.length){
    state.clothes.items = cached.slice();
    applyClothesState(win);
    updateClothesStatus(win, null);
    if(!isClothesFallbackCache(cached)) return;
  }
  updateClothesStatus(win, 'clothes.loading');
  fetchClothesFromInstagram().then(items => {
    if(items && items.length) saveClothesCache(items);
    const fallback = (items && items.length) ? items : CLOTHES_FALLBACK;
    if(fallback && fallback.length){
      state.clothes.items = fallback.slice();
      applyClothesState(win);
      updateClothesStatus(win, null);
    } else {
      state.clothes.items = [];
      renderClothesItems(win, []);
      updateClothesStatus(win, 'clothes.unavailable');
    }
  });
}

      function initSettingsTabs(winEl, initOptions = {}){
  const win = winEl || document.getElementById('win_settings');
  if(!win) return;
  const shell = win.querySelector('.settings-shell');
  const isBliss98Settings = state.settings.theme === 'bliss98';
  const isBlissOsPrefs = state.settings.theme === 'blissos';
  const isAquaPrefs = isBlissOsPrefs && !!state.settings.blissosAqua;
  const isPlatinumPrefs = isBlissOsPrefs && !isAquaPrefs;
  const usesAquaPrefsShell = isAquaPrefs;
  const tabsEl = shell?.querySelector('.settings-tabs');
  const panelsEl = shell?.querySelector('.settings-panels');
  if(shell && (isBliss98Settings || isPlatinumPrefs) && tabsEl && panelsEl){
    let kitRoot = shell.querySelector('.settings-navigation-kit');
    if(!kitRoot){
      kitRoot = document.createElement('div');
      shell.insertBefore(kitRoot, tabsEl);
    }
    kitRoot.className = `settings-navigation-kit ${isBliss98Settings ? 'bliss98-ui' : 'platinum-ui pui-settings'}`;
    if(!kitRoot.contains(tabsEl)) kitRoot.appendChild(tabsEl);
    if(!kitRoot.contains(panelsEl)) kitRoot.appendChild(panelsEl);
  }
  const tabs = Array.from(win.querySelectorAll('.settings-tab'));
  const panels = Array.from(win.querySelectorAll('.settings-panel'));
  if(!tabs.length || !panels.length) return;
  const panelMap = new Map(panels.map(p => [p.dataset.tab, p]));
  if(tabsEl){
    tabsEl.classList.toggle('b98-tabs', isBliss98Settings);
    tabsEl.classList.toggle('pui-tablist', isPlatinumPrefs);
  }
  tabs.forEach(tab=>{
    tab.classList.toggle('b98-tab', isBliss98Settings);
    tab.classList.toggle('pui-tab', isPlatinumPrefs);
  });
  if(panelsEl){
    panelsEl.classList.toggle('b98-scroll-region', isBliss98Settings);
    panelsEl.classList.toggle('pui-scrollbox', isPlatinumPrefs);
    panelsEl.classList.toggle('aqua-ui-scroll-vertical', isAquaPrefs);
    panelsEl.classList.toggle('aqua-ui-settings-scroll', isAquaPrefs);
    panelsEl.setAttribute('aria-label', t('app.settings'));
    panelsEl.setAttribute('tabindex', '0');
    if(isPlatinumPrefs) panelsEl.setAttribute('data-pui-scrollbars', 'vertical');
    else panelsEl.removeAttribute('data-pui-scrollbars');
  }
  panels.forEach(panel=>{
    panel.classList.toggle('b98-tab-panel', isBliss98Settings);
    panel.classList.toggle('pui-tabpanel', isPlatinumPrefs);
  });
  const canonicalButtonClass = isBliss98Settings ? 'b98-button' : isAquaPrefs ? 'aqua-ui-bevel' : 'pui-button pui-bevel-button';
  const canonicalRangeClass = isBliss98Settings ? 'b98-range' : isAquaPrefs ? 'aqua-ui-slider-horizontal' : 'pui-range-input';
  const appearancePanel = panelMap.get('appearance');
  if(appearancePanel){
    appearancePanel.querySelectorAll('button.btn.bevel:not(.theme-thumb):not(.wallpaper-card):not(.wallpaper-nav)').forEach(button=>{
      canonicalButtonClass.split(/\s+/).forEach(className=>button.classList.add(className));
    });
    appearancePanel.querySelectorAll('input.retro-slider').forEach(input=>input.classList.add(canonicalRangeClass));
  }
  const latchedSettingsButtonSelector = [
    '[data-set-os-theme]', '[data-set-fullscreen]', '[data-set-clock]', '[data-set-retro]',
    '[data-set-scanlines]', '[data-set-oldcrt]', '[data-set-animations]', '[data-set-appopenanim]',
  ].join(',');
  const latchedSettingsButtonClass = isBliss98Settings ? 'b98-toggle' : isPlatinumPrefs ? 'pui-toggle' : '';
  [panelMap.get('system'), panelMap.get('performance')].forEach(panel=>{
    panel?.querySelectorAll('button.btn.bevel').forEach(button=>{
      canonicalButtonClass.split(/\s+/).forEach(className=>button.classList.add(className));
      if(button.matches(latchedSettingsButtonSelector)){
        if(latchedSettingsButtonClass) button.classList.add(latchedSettingsButtonClass);
        if(!button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', 'false');
      }
    });
  });
  if(isPlatinumPrefs) window.BlissPlatinumUIKit?.refresh(win);
  const aquaHistory = { stack:['home'], index:0 };

  const getTabLabel = (tabId)=>{
    const tabBtn = tabs.find(tab => tab.dataset.tab === tabId);
    return tabBtn ? tabBtn.textContent.trim() : tabId;
  };

  const getTabIconMarkup = (tabId)=>{
    const panel = panelMap.get(tabId);
    const iconImg = panel ? (panel.querySelector('.settings-panel-icon img') || panel.querySelector('.settings-logo img')) : null;
    if(iconImg){
      const src = iconImg.getAttribute('src') || './assets/themes/bliss98/icons/settings.png';
      const iconName = iconImg.dataset ? iconImg.dataset.settingsIcon : '';
      const iconAttr = iconName ? ` data-settings-icon="${iconName}"` : '';
      return `<img class="pixel" src="${src}"${iconAttr} width="52" height="52" alt="" />`;
    }
    return `<img class="pixel" src="./assets/themes/bliss98/icons/settings.png" data-settings-icon="Settings.png" width="52" height="52" alt="" />`;
  };

  const aquaGroups = [
    { id:'personal', title:t('settings.aqua.category.personal'), tabs:['appearance', 'language', 'dock'] },
    { id:'system', title:t('settings.aqua.category.system'), tabs:['general', 'user', 'sound', 'system', 'performance'] },
  ];

  const ensureAquaLayout = ()=>{
    if(!usesAquaPrefsShell || !shell) return null;
    if(shell.dataset.settingsAquaEnhanced === '1'){
      shell.dataset.settingsMode = isAquaPrefs ? 'aqua' : 'classic';
      return {
        toolbar: shell.querySelector('[data-settings-aqua-toolbar]'),
        home: shell.querySelector('[data-settings-home]'),
        pages: shell.querySelector('.settings-panels'),
      };
    }
    shell.dataset.settingsAquaEnhanced = '1';
    shell.dataset.settingsMode = isAquaPrefs ? 'aqua' : 'classic';
    shell.dataset.settingsView = 'home';
    shell.classList.add('settings-shell-aqua');

    const tabsEl = shell.querySelector('.settings-tabs');
    const pagesEl = shell.querySelector('.settings-panels');
    if(tabsEl) tabsEl.classList.add('settings-tabs-aqua-hidden');

    const toolbar = document.createElement('div');
    toolbar.className = `settings-aqua-toolbar ${isAquaPrefs ? 'settings-kit-toolbar-aqua' : 'settings-kit-toolbar-platinum platinum-ui'}`;
    toolbar.dataset.settingsAquaToolbar = '1';
    toolbar.innerHTML = `
      <div class="settings-kit-toolbar-row ${isAquaPrefs ? 'settings-kit-toolbar-row-aqua' : 'pui-navigation-toolbar'}">
        <div class="settings-aqua-nav settings-kit-nav ${isAquaPrefs ? 'aqua-ui-back-forward' : ''}" role="group" aria-label="${escapeHTML(t('settings.aqua.nav'))}">
          <button class="settings-aqua-nav-btn settings-kit-control ${isAquaPrefs ? '' : 'pui-icon-button pui-nav-button'}" type="button" data-settings-nav="back" aria-label="${escapeHTML(t('settings.aqua.back'))}">${isAquaPrefs ? '&#9664;' : '<span class="pui-nav-icon pui-nav-icon--back" aria-hidden="true"></span>'}</button>
          <button class="settings-aqua-nav-btn settings-kit-control ${isAquaPrefs ? '' : 'pui-icon-button pui-nav-button'}" type="button" data-settings-nav="forward" aria-label="${escapeHTML(t('settings.aqua.forward'))}">${isAquaPrefs ? '&#9654;' : '<span class="pui-nav-icon pui-nav-icon--forward" aria-hidden="true"></span>'}</button>
        </div>
        ${isAquaPrefs ? `
        <button class="settings-aqua-showall settings-kit-control aqua-ui-bevel" type="button" data-settings-show-all="1">${escapeHTML(t('settings.aqua.showAll'))}</button>
        <label class="settings-aqua-search settings-kit-search aqua-ui-search-field" aria-label="${escapeHTML(t('settings.aqua.searchAria'))}">
          <svg class="search-glyph" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="5.5" r="4"/><path d="M7 8.5 2.5 13"/></svg>
          <input type="search" name="settings-search" data-settings-search="1" placeholder="${escapeHTML(t('settings.aqua.searchPlaceholder'))}" />
        </label>` : `
        <button class="settings-aqua-home settings-kit-control pui-icon-button pui-nav-button" type="button" data-settings-show-all="1" aria-label="${escapeHTML(t('settings.aqua.home'))}" title="${escapeHTML(t('settings.aqua.home'))}"><span class="pui-nav-icon pui-nav-icon--home" aria-hidden="true"></span></button>
        <label class="settings-aqua-search settings-kit-search">
          <input type="search" class="pui-input pui-search-field" name="settings-search" data-settings-search="1" aria-label="${escapeHTML(t('settings.aqua.searchAria'))}" />
        </label>
        <button class="settings-aqua-search-submit settings-kit-control pui-button pui-bevel-button pui-button-default" type="button" data-settings-search-submit="1" data-i18n="settings.aqua.searchButton" data-i18n-aria="settings.aqua.searchButton" data-i18n-title="settings.aqua.searchButton" aria-label="${escapeHTML(t('settings.aqua.searchButton'))}" title="${escapeHTML(t('settings.aqua.searchButton'))}">${escapeHTML(t('settings.aqua.searchButton'))}</button>`}
      </div>
    `;

    const home = document.createElement('div');
    home.className = 'settings-aqua-home';
    home.dataset.settingsHome = '1';
    home.innerHTML = aquaGroups.map(group => {
      const tiles = group.tabs
        .filter(tabId => panelMap.has(tabId))
        .map(tabId => `
          <button class="settings-aqua-item" type="button" data-settings-open="${tabId}">
            <span class="settings-aqua-item-icon">${getTabIconMarkup(tabId)}</span>
            <span class="settings-aqua-item-label">${escapeHTML(getTabLabel(tabId))}</span>
          </button>
        `).join('');
      if(!tiles) return '';
      return `
        <section class="settings-aqua-group" data-settings-group="${group.id}">
          <h3 class="settings-aqua-group-title">${escapeHTML(group.title)}</h3>
          <div class="settings-aqua-grid">${tiles}</div>
        </section>
      `;
    }).join('');

    const insertBeforeEl = tabsEl || pagesEl || null;
    shell.insertBefore(toolbar, insertBeforeEl);
    shell.insertBefore(home, insertBeforeEl);
    if(typeof applySettingsIcons === 'function') applySettingsIcons(win);
    return { toolbar, home, pages: pagesEl };
  };

  const aquaRefs = ensureAquaLayout();
  const aquaHome = aquaRefs ? aquaRefs.home : null;
  const aquaPages = aquaRefs ? aquaRefs.pages : null;
  const aquaToolbar = aquaRefs ? aquaRefs.toolbar : null;
  const aquaBackBtn = aquaToolbar ? aquaToolbar.querySelector('[data-settings-nav="back"]') : null;
  const aquaForwardBtn = aquaToolbar ? aquaToolbar.querySelector('[data-settings-nav="forward"]') : null;
  const aquaShowAllBtn = aquaToolbar ? aquaToolbar.querySelector('[data-settings-show-all]') : null;
  const aquaSearchInput = aquaToolbar ? aquaToolbar.querySelector('[data-settings-search]') : null;
  const aquaSearchSubmitBtn = aquaToolbar ? aquaToolbar.querySelector('[data-settings-search-submit]') : null;
  const aquaTiles = aquaHome ? Array.from(aquaHome.querySelectorAll('[data-settings-open]')) : [];
  const aquaGroupsEls = aquaHome ? Array.from(aquaHome.querySelectorAll('[data-settings-group]')) : [];

  function runAquaTransition(el, cls){
    if(!el || !cls) return;
    const all = ['settings-aqua-enter-home', 'settings-aqua-enter-forward', 'settings-aqua-enter-back'];
    all.forEach(name => el.classList.remove(name));
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(()=>{
      el.classList.remove(cls);
    }, 260);
  }

  function updateAquaNavButtons(){
    if(!usesAquaPrefsShell) return;
    if(aquaBackBtn) aquaBackBtn.disabled = aquaHistory.index <= 0;
    if(aquaForwardBtn) aquaForwardBtn.disabled = aquaHistory.index >= (aquaHistory.stack.length - 1);
  }

  function pushAquaHistory(token){
    if(!usesAquaPrefsShell) return;
    const currentToken = aquaHistory.stack[aquaHistory.index];
    if(currentToken === token) return;
    aquaHistory.stack = aquaHistory.stack.slice(0, aquaHistory.index + 1);
    aquaHistory.stack.push(token);
    aquaHistory.index = aquaHistory.stack.length - 1;
    updateAquaNavButtons();
  }

  function setAquaView(view, opts = {}){
    if(!usesAquaPrefsShell || !shell) return;
    shell.dataset.settingsView = view;
    if(opts.silent) return;
    if(view === 'home'){
      runAquaTransition(aquaHome, opts.direction === 'back' ? 'settings-aqua-enter-back' : 'settings-aqua-enter-home');
    } else {
      runAquaTransition(aquaPages, opts.direction === 'back' ? 'settings-aqua-enter-back' : 'settings-aqua-enter-forward');
    }
  }

  const activate = (tabId, opts = {})=>{
    if(!panelMap.has(tabId)) return;
    const previousTab = state.settings.tab;
    state.settings.tab = tabId;
    tabs.forEach(tab => {
      const active = tab.dataset.tab === tabId;
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.tabIndex = active ? 0 : -1;
    });
    if(isPlatinumPrefs){
      tabs.find(tab=>tab.dataset.tab === tabId)?.scrollIntoView({ block:'nearest', inline:'nearest' });
    }
    panels.forEach(panel => {
      panel.classList.toggle('active', panel.dataset.tab === tabId);
    });
    if(isPlatinumPrefs) window.BlissPlatinumUIKit?.refresh(win);
    updateWallpaperButtons(win);
    updateAnimationButtons(win);
    updateAppOpenAnimButtons(win);
    updateScanlinesButtons(win);
    updateRetroGlowButtons(win);
    updateDarkModeButtons(win);
    updateBlissOSDarkButtons(win);
    updateBlissOSAquaButtons(win);
    updateBlissosAccentButtons(win);
    updateClockButtons(win);
    updateFullscreenButtons(win);
    updateOldCrtButtons(win);
    updateOsThemeButtons(win);
    updateSoundUI(win);
    if(usesAquaPrefsShell){
      setAquaView('panel', opts);
      if(!opts.fromHistory) pushAquaHistory(`panel:${tabId}`);
    }
    // Aqua changes the panel's visibility in setAquaView. Measure ranges after
    // that transition state is applied so rebuilt controls never keep a zero-width marker.
    updateDockSettingsUI(win);
    if(!opts.silent && previousTab !== tabId){
      playSfx('tabChange');
    }
  };

  const showAquaHome = (opts = {})=>{
    if(!usesAquaPrefsShell) return;
    tabs.forEach(tab => {
      tab.setAttribute('aria-selected', 'false');
      tab.tabIndex = -1;
    });
    panels.forEach(panel => panel.classList.remove('active'));
    setAquaView('home', opts);
    if(!opts.fromHistory) pushAquaHistory('home');
    updateAquaNavButtons();
    if(!opts.silent){
      playSfx('tabChange');
    }
  };

  function openAquaHistoryToken(token, direction){
    if(!usesAquaPrefsShell || !token) return;
    if(token === 'home'){
      showAquaHome({ fromHistory:true, direction, silent:false });
      return;
    }
    if(token.startsWith('panel:')){
      const tabId = token.slice(6);
      activate(tabId, { fromHistory:true, direction, silent:false });
    }
  }

  const bindWallpaperSlider = ()=>{
    const sliders = Array.from(win.querySelectorAll('[data-wallpaper-slider]'));
    sliders.forEach(slider => {
      if(slider.dataset.wallpaperNavBound === '1') return;
      slider.dataset.wallpaperNavBound = '1';
      const strip = slider.querySelector('[data-wallpaper-strip]');
      if(!strip) return;
      const slideBy = (dir)=>{
        const firstCard = strip.querySelector('.wallpaper-card');
        let distance = Math.max(120, Math.floor(strip.clientWidth * 0.75));
        if(firstCard){
          const stripStyles = window.getComputedStyle(strip);
          const gapRaw = parseFloat(stripStyles.columnGap || stripStyles.gap || '0');
          const gap = Number.isFinite(gapRaw) ? gapRaw : 0;
          const cardW = Math.max(0, Math.round(firstCard.getBoundingClientRect().width + gap));
          if(cardW > 0) distance = cardW * 2;
        }
        const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
        const start = strip.scrollLeft;
        const target = clamp(start + ((dir < 0 ? -1 : 1) * distance), 0, max);
        if(Math.abs(target - start) < 1) return;
        const animate = state.animations && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(!animate){
          strip.scrollLeft = target;
          return;
        }
        const t0 = performance.now();
        const duration = 220;
        const step = (now)=>{
          const p = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          strip.scrollLeft = Math.round(start + (target - start) * eased);
          if(p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      };
      slider.querySelectorAll('[data-wallpaper-nav]').forEach(btn => {
        const getDir = ()=> Number(btn.dataset.wallpaperNav || '1');
        btn.addEventListener('click', (e)=>{
          e.preventDefault();
          e.stopPropagation();
          slideBy(getDir());
        });
        btn.addEventListener('pointerup', (e)=>{
          if(e.pointerType !== 'touch') return;
          e.preventDefault();
          e.stopPropagation();
          suppressNextSyntheticClick();
          slideBy(getDir());
        });
      });
    });
  };
  bindWallpaperSlider();

  const bindUserSettings = ()=>{
    const form = win.querySelector('[data-user-settings-form]');
    if(!form || form.dataset.userSettingsBound === '1') return;
    form.dataset.userSettingsBound = '1';
    const input = form.querySelector('[data-user-name]');
    const gallery = form.querySelector('[data-user-gallery]');
    const changeButton = form.querySelector('[data-user-change-picture]');
    const frame = form.querySelector('[data-user-current-frame]');
    const preview = frame?.querySelector('.settings-user-avatar');
    const error = form.querySelector('[data-user-error]');
    const status = form.querySelector('[data-user-status]');
    if(!input || !gallery || !frame || !preview) return;
    const pictures = window.BlissUserProfile?.listPictures?.() || [];

    const setPicturePresentation = (image, picture)=>{
      if(!image || !picture) return;
      const presentation = picture.presentation || {};
      image.src = picture.asset;
      image.style.setProperty('--settings-user-fit', presentation.fit === 'cover' ? 'cover' : 'contain');
      image.style.setProperty('--settings-user-position', typeof presentation.position === 'string' ? presentation.position : '50% 50%');
      image.style.setProperty('--settings-user-scale', String(Number.isFinite(presentation.scale) ? presentation.scale : 1));
      image.style.setProperty('--settings-user-offset-x', `${Number.isFinite(presentation.offsetX) ? presentation.offsetX : 0}px`);
      image.style.setProperty('--settings-user-offset-y', `${Number.isFinite(presentation.offsetY) ? presentation.offsetY : 0}px`);
    };
    const setError = key=>{
      if(!error) return;
      error.textContent = key ? t(key) : '';
      error.hidden = !key;
      input.setAttribute('aria-invalid', key ? 'true' : 'false');
    };
    const selectPicture = (button, focus=false)=>{
      const picture = pictures.find(item => item.id === button?.dataset.userPictureId);
      if(!picture) return;
      gallery.querySelectorAll('[data-user-picture-id]').forEach(choice=>{
        const selected = choice === button;
        choice.setAttribute('aria-checked', String(selected));
        choice.tabIndex = selected ? 0 : -1;
      });
      gallery.dataset.pictureDirty = '1';
      frame.dataset.pictureFit = picture.presentation?.fit === 'cover' ? 'cover' : 'contain';
      frame.setAttribute('aria-label', picture.name);
      setPicturePresentation(preview, picture);
      if(focus) button.focus();
      if(status) status.textContent = '';
    };

    changeButton?.addEventListener('click', ()=>{
      const opening = gallery.hidden;
      gallery.hidden = !opening;
      changeButton.setAttribute('aria-expanded', String(opening));
      if(opening){
        const selected = gallery.querySelector('[aria-checked="true"]') || gallery.querySelector('[data-user-picture-id]');
        selected?.focus();
      } else {
        changeButton.focus();
      }
    });
    gallery.addEventListener('click', event=>{
      const button = event.target.closest?.('[data-user-picture-id]');
      if(button) selectPicture(button);
    });
    gallery.addEventListener('keydown', event=>{
      const choices = Array.from(gallery.querySelectorAll('[data-user-picture-id]'));
      if(!choices.length) return;
      const index = choices.indexOf(event.target.closest?.('[data-user-picture-id]'));
      if(index < 0) return;
      let next = index;
      if(event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % choices.length;
      else if(event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + choices.length) % choices.length;
      else if(event.key === 'Home') next = 0;
      else if(event.key === 'End') next = choices.length - 1;
      else return;
      event.preventDefault();
      selectPicture(choices[next], true);
      choices[next].scrollIntoView({ block:'nearest', inline:'nearest' });
    });
    input.addEventListener('input', ()=>{
      if(error && !error.hidden) setError(null);
      if(status) status.textContent = '';
    });
    form.addEventListener('submit', event=>{
      event.preventDefault();
      const name = input.value.trim();
      if(!name){
        setError('settings.user.nameRequired');
        status && (status.textContent = '');
        input.focus();
        return;
      }
      if(name.length > 32 || /[\u0000-\u001f\u007f]/.test(name)){
        setError('settings.user.nameInvalid');
        status && (status.textContent = '');
        input.focus();
        return;
      }
      const current = window.BlissUserProfile?.get?.();
      if(!current || typeof window.BlissUserProfile?.update !== 'function'){
        setError('settings.user.saveError');
        return;
      }
      const selected = gallery.querySelector('[aria-checked="true"]')?.dataset.userPictureId;
      const profilePictureId = gallery.dataset.pictureDirty === '1'
        ? (selected || current.profilePictureId)
        : current.profilePictureId;
      const updated = window.BlissUserProfile.update({ displayName:name, profilePictureId });
      const persisted = window.BlissUserProfile.get();
      if(updated.id !== current.id || persisted.id !== current.id
        || persisted.displayName !== name || persisted.profilePictureId !== profilePictureId){
        setError('settings.user.saveError');
        status && (status.textContent = '');
        return;
      }
      setError(null);
      gallery.dataset.pictureDirty = '0';
      if(status) status.textContent = t('settings.user.saved');
      win.querySelectorAll('[data-user-profile-name]').forEach(label=>{ label.textContent = name; });
    });
  };
  bindUserSettings();

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', ()=>{
      activate(tab.dataset.tab);
    });
    tab.addEventListener('pointerup', (e)=>{
      if(e.pointerType === 'touch'){
        e.preventDefault();
        e.stopPropagation();
        suppressNextSyntheticClick();
        activate(tab.dataset.tab);
      }
    });
    tab.addEventListener('keydown', (e)=>{
      const key = e.key;
      if(key === 'Enter' || key === ' '){
        e.preventDefault();
        activate(tab.dataset.tab);
        return;
      }
      if(key === 'ArrowRight' || key === 'ArrowLeft' || key === 'Home' || key === 'End'){
        e.preventDefault();
        let nextIdx = idx;
        if(key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        if(key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        if(key === 'Home') nextIdx = 0;
        if(key === 'End') nextIdx = tabs.length - 1;
        tabs[nextIdx].focus();
      }
    });
  });

  if(usesAquaPrefsShell){
    if(aquaShowAllBtn){
      aquaShowAllBtn.addEventListener('click', ()=>{
        if(!isAquaPrefs && aquaSearchInput){
          aquaSearchInput.value = '';
          filterAquaTiles();
        }
        showAquaHome({ direction:'back' });
      });
    }
    if(aquaBackBtn){
      aquaBackBtn.addEventListener('click', ()=>{
        if(aquaHistory.index <= 0) return;
        aquaHistory.index -= 1;
        updateAquaNavButtons();
        openAquaHistoryToken(aquaHistory.stack[aquaHistory.index], 'back');
      });
    }
    if(aquaForwardBtn){
      aquaForwardBtn.addEventListener('click', ()=>{
        if(aquaHistory.index >= aquaHistory.stack.length - 1) return;
        aquaHistory.index += 1;
        updateAquaNavButtons();
        openAquaHistoryToken(aquaHistory.stack[aquaHistory.index], 'forward');
      });
    }
    aquaTiles.forEach(tile => {
      const tabId = tile.dataset.settingsOpen;
      tile.addEventListener('click', ()=>{
        activate(tabId, { direction:'forward' });
      });
    });

    const filterAquaTiles = ()=>{
      if(!aquaSearchInput) return null;
      const query = (aquaSearchInput.value || '').trim().toLowerCase();
      let firstVisible = null;
      aquaTiles.forEach(tile => {
        const labelEl = tile.querySelector('.settings-aqua-item-label');
        const label = (labelEl ? labelEl.textContent : tile.textContent || '').trim().toLowerCase();
        const visible = !query || label.includes(query);
        tile.classList.toggle('hidden', !visible);
        if(visible && !firstVisible) firstVisible = tile;
      });
      aquaGroupsEls.forEach(groupEl => {
        const hasVisible = !!groupEl.querySelector('.settings-aqua-item:not(.hidden)');
        groupEl.classList.toggle('hidden', !hasVisible);
      });
      return firstVisible;
    };

    const openFirstSearchResult = ()=>{
      const firstVisible = filterAquaTiles();
      if(firstVisible) firstVisible.click();
    };

    if(isAquaPrefs && aquaSearchInput){
      aquaSearchInput.addEventListener('input', ()=>{
        if(shell && shell.dataset.settingsView !== 'home'){
          showAquaHome({ silent:true, fromHistory:true });
        }
        filterAquaTiles();
      });
      aquaSearchInput.addEventListener('keydown', (e)=>{
        if(e.key !== 'Enter') return;
        e.preventDefault();
        openFirstSearchResult();
      });
    }
    aquaSearchSubmitBtn?.addEventListener('click', openFirstSearchResult);

    const preservedTab = initOptions.preserveCurrentTab && panelMap.has(initOptions.currentTab)
      ? initOptions.currentTab
      : (initOptions.preserveCurrentTab && panelMap.has(state.settings.tab) ? state.settings.tab : '');
    const requestedTab = (state.settings.pendingOpenTab && panelMap.has(state.settings.pendingOpenTab))
      ? state.settings.pendingOpenTab
      : preservedTab;
    state.settings.pendingOpenTab = '';
    if(requestedTab){
      activate(requestedTab, { silent:true, direction:'forward' });
      aquaHistory.stack = ['home', `panel:${requestedTab}`];
      aquaHistory.index = 1;
    } else {
      showAquaHome({ silent:true, fromHistory:true });
      aquaHistory.stack = ['home'];
      aquaHistory.index = 0;
    }
    updateAquaNavButtons();
  } else {
    const current = (state.settings.tab && panelMap.has(state.settings.tab))
      ? state.settings.tab
      : tabs[0].dataset.tab;
    const requestedTab = (state.settings.pendingOpenTab && panelMap.has(state.settings.pendingOpenTab))
      ? state.settings.pendingOpenTab
      : current;
    state.settings.pendingOpenTab = '';
    activate(requestedTab, { silent: true });
  }

  // Event listeners for BlissOS accent color buttons
  $$('[data-set-blissos-accent]', win).forEach(btn => {
    btn.addEventListener('click', ()=>{
      const accent = btn.dataset.setBlissosAccent;
      setBlissosAccent(accent);
    });
  });
  updateBlissosAccentButtons(win);

  // Event listeners for Bliss98 accent color buttons
  $$('[data-set-bliss98-accent]', win).forEach(btn => {
    btn.addEventListener('click', (e)=>{
      e.stopPropagation();
      const accent = btn.dataset.setBliss98Accent;
      setBliss98Accent(accent);
    });
  });
  updateBliss98AccentButtons(win);
}

function openSettingsAndTab(tabId, scrollId){
  state.settings.tab = tabId || 'general';
  state.settings.pendingOpenTab = tabId || '';
  openApp('settings');
  setTimeout(()=>{
    const winEl = document.getElementById('win_settings');
    if(winEl) initSettingsTabs(winEl);
    if(winEl && tabId){
      const tabBtn = winEl.querySelector(`.settings-tab[data-tab="${tabId}"]`);
      if(tabBtn) tabBtn.click();
    }
    if(winEl && scrollId){
      const target = winEl.querySelector(`#${scrollId}`);
      if(target && target.scrollIntoView){
        target.scrollIntoView({ block: 'nearest' });
      }
    }
  }, 0);
}

function selectPoetryItem(id){
  state.poetry.selectedId = id;
  const win = document.getElementById('win_poetry');
  if(!win) return;
  win.querySelectorAll('[data-poem-id]').forEach(item => {
    item.classList.toggle('selected', item.dataset.poemId === id);
  });
}

function arrangeIcons(parentId = null, containerEl = null){
  if(parentId){
    const folder = getFsItem(parentId);
    if(!folder || folder.type !== 'folder') return;
    const targetContainer = resolveFolderContainer(parentId, containerEl);
    const iconPosCache = loadIconPositions();
    let iconPosDirty = false;

    const orderedIds = APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).map(app => app.id);
    const orderIndex = new Map(orderedIds.map((id, idx) => [id, idx]));
    const children = getRenderableFsChildren(parentId).sort((a, b) => {
      const ia = orderIndex.has(a.id) ? orderIndex.get(a.id) : 1e6;
      const ib = orderIndex.has(b.id) ? orderIndex.get(b.id) : 1e6;
      if(ia !== ib) return ia - ib;
      return getFsItemLabel(a).localeCompare(getFsItemLabel(b));
    });
    const metrics = getFolderGridMetrics(targetContainer, children);
    const occupied = new Map();

    children.forEach((item, idx) => {
      const base = legacyDefaultIconPos(idx);
      const placed = placeOnFreeCell(base.x, base.y, occupied, metrics);
      if(isAppLikeItem(item) && iconPosCache[item.id]){
        delete iconPosCache[item.id];
        iconPosDirty = true;
      }
      upsertFsItem({ id: item.id, parentId, x: placed.x, y: placed.y }, { save: false, syncIconPos: true, iconPosCache });
      if(isAppLikeItem(item)) iconPosDirty = true;
    });

    if(iconPosDirty) saveIconPositions(iconPosCache);
    saveDesktopFs();
    renderIcons();
    refreshOpenFolderWindows();
    return;
  }
  APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).forEach(app => ensureFsItemForApp(app.id, { save:false }));
  const rootItems = Object.values(state.fs.items || {})
    .filter(isDesktopVisibleItem)
    .sort((a, b) => a.id < b.id ? -1 : (a.id > b.id ? 1 : 0));
  saveDesktopArrangeOrder(rootItems.map(item => item.id));
  renderIcons();
}

function resetIconPositions(){
  try{
    safeStorage.removeItem(`${ICON_POS_KEY}_${getCurrentOsThemeChoice()}`);
    safeStorage.removeItem(ICON_POS_KEY);
  } catch {}
  arrangeIcons();
}

function loadAnimations(){
  try{
    const raw = safeStorage.getItem(ANIMATIONS_KEY);
    if(raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

function saveAnimations(){
  try{
    safeStorage.setItem(ANIMATIONS_KEY, state.animations ? '1' : '0');
  } catch {}
}

function loadAppOpenAnim(){
  try{
    const raw = safeStorage.getItem(APP_OPEN_ANIM_KEY);
    if(raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

function saveAppOpenAnim(){
  try{
    safeStorage.setItem(APP_OPEN_ANIM_KEY, state.settings.appOpenAnim ? '1' : '0');
  } catch {}
}

function syncSettingsLatchedButton(btn, selected){
  const isSelected = !!selected;
  btn.classList.toggle('pressed', isSelected);
  btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
}

function syncSettingsBooleanControl(control, enabled){
  const isEnabled = !!enabled;
  if(control.matches('input.aqua-ui-switch')){
    control.checked = isEnabled;
    control.setAttribute('aria-checked', isEnabled ? 'true' : 'false');
    return;
  }
  control.setAttribute('aria-pressed', isEnabled ? 'true' : 'false');
}

function updateAnimationButtons(root=document){
  $$('[data-set-animations]', root).forEach(btn => {
    syncSettingsBooleanControl(btn, state.animations);
  });
}

function updateAppOpenAnimButtons(root=document){
  $$('[data-set-appopenanim]', root).forEach(btn => {
    syncSettingsBooleanControl(btn, state.settings.appOpenAnim);
  });
}

function setAnimations(enabled){
  state.animations = !!enabled;
  saveAnimations();
  updateAnimationButtons();
}

function setAppOpenAnim(enabled){
  state.settings.appOpenAnim = !!enabled;
  saveAppOpenAnim();
  updateAppOpenAnimButtons();
}

function updateScanlinesButtons(root=document){
  $$('[data-set-scanlines]', root).forEach(btn => {
    syncSettingsBooleanControl(btn, state.settings.scanlines);
  });
}

function setScanlines(enabled){
  state.settings.scanlines = !!enabled;
  applyScanlines();
  updateScanlinesButtons();
  syncOsProfile();
}

function updateRetroGlowButtons(root=document){
  $$('[data-set-retro]', root).forEach(btn => {
    syncSettingsBooleanControl(btn, state.settings.retroGlow);
  });
}

function setRetroGlow(enabled){
  state.settings.retroGlow = !!enabled;
  applyRetroGlow();
  updateRetroGlowButtons();
  syncOsProfile();
}

function updateClockButtons(root=document){
  $$('[data-set-clock]', root).forEach(btn => {
    const is24 = btn.dataset.setClock === '24';
    syncSettingsLatchedButton(btn, is24 === state.settings.clock24);
  });
}

function setClockFormat(use24){
  state.settings.clock24 = !!use24;
  saveClockFormat();
  updateClockButtons();
  tickClock();
  syncOsProfile();
}

function updateOldCrtButtons(root=document){
  $$('[data-set-oldcrt]', root).forEach(btn => {
    syncSettingsBooleanControl(btn, state.settings.oldCrt);
  });
}

function setOldCrt(enabled){
  state.settings.oldCrt = !!enabled;
  applyOldCrt();
  updateOldCrtButtons();
  syncOsProfile();
}

function getFactoryOsProfile(theme){
  const normalized = normalizeOsThemeChoice(theme);
  const blissFamily = normalized !== 'bliss98';
  const isAqua = normalized === 'blissaqua';
  const profile = {
    wallpaper: isAqua ? 'galaxy' : (blissFamily ? 'bigcat' : 'classic'),
    themePreset: 'default',
    titlebar: 'defaultBlue',
    bliss98Accent: 'classic',
    darkMode: false,
    blissosDarkMode: false,
    blissosAqua: isAqua,
    dockSize: 58,
    dockMagnification: true,
    dockMagnificationStrength: 60,
    dockOpacity: 100,
    dockAutoHide: false,
    showDesktopIcons: true,
    retroGlow: false,
    scanlines: false,
    clock24: true,
    oldCrt: !isAqua,
    masterVolume: 0.8,
    systemVolume: 0.8,
    systemSoundsEnabled: true,
  };
  if(normalized === 'blissos'){
    Object.assign(profile, {
      blissosAccent: loadBlissosAccent(),
      platinumControlStripExpanded: true,
      platinumControlStripWidth: 360,
      platinumColorDepth: 'millions',
      platinumDithering: true,
      platinumMuted: false,
    });
  }
  if(normalized === 'blissaqua') profile.blissosAccent = loadBlissosAccent();
  return profile;
}

function removeSettingsStorageForCurrentOs(){
  const current = getCurrentOsThemeChoice();
  const keys = [
    `${ICON_POS_KEY}_${current}`,
    ICON_POS_KEY,
    ICON_LABELS_KEY,
    DOCK_KEY,
    FOLDER_KEY,
    WALLPAPER_KEY,
    BLISS98_ACCENT_KEY,
    BLISSOS_ACCENT_KEY,
    ANIMATIONS_KEY,
    APP_OPEN_ANIM_KEY,
    SCANLINES_KEY,
    CLOCK_KEY,
    OLDCRT_KEY,
    MASTER_VOL_KEY,
    SYSTEM_VOL_KEY,
    SYSTEM_SOUNDS_ENABLED_KEY,
    DARKMODE_KEY,
    TITLEBAR_KEY,
    THEME_PRESET_KEY,
    THEME_CUSTOM_KEY,
    GAMES_VIEW_KEY,
    GAMES_BIG_KEY,
    DESKTOP_ICONS_KEY,
    GRID_SNAP_KEY,
    RETRO_KEY,
    MOBILE_CONTROLS_KEY,
  ];
  keys.forEach(key => {
    try{ safeStorage.removeItem(key); } catch {}
  });
}

function resetDesktopLayoutPreservingContent(){
  if(!state.fs || !state.fs.items || typeof state.fs.items !== 'object'){
    state.fs = { version: 1, items: {} };
  }

  state.iconLabels = {};
  saveIconLabels();

  state.folders = {};
  saveFolders();

  const coreIds = new Set(
    APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).map(app => app.id)
  );
  state.trash = new Set(Array.from(state.trash || []).filter(id => !coreIds.has(id)));
  saveTrash();

  const layout = getDefaultIconLayout();
  const iconPosCache = {};
  APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).forEach((app, idx) => {
    const pos = layout[app.id] || legacyDefaultIconPos(idx);
    upsertFsItem({
      id: app.id,
      type: 'app',
      appId: app.id,
      name: t(app.titleKey),
      parentId: null,
      x: pos.x,
      y: pos.y,
      originalDesktopX: undefined,
      originalDesktopY: undefined,
      originalDesktopParent: undefined,
    }, { save: false, syncIconPos: true, iconPosCache });
  });
  saveIconPositions(iconPosCache);
  arrangeIcons();
  renderIcons();
  refreshOpenFolderWindows();
  refreshOpenSeekerWindows();
  renderTrashWindow();
  updateTrashIconUI();
}

function eraseAllSettings(){
  const current = getCurrentOsThemeChoice();
  const factoryProfile = getFactoryOsProfile(current);

  removeSettingsStorageForCurrentOs();
  state.settings.osProfiles = {
    ...(state.settings.osProfiles || {}),
    [current]: factoryProfile,
  };
  state.settings.bliss98Accent = 'classic';
  state.settings.blissosAccent = 'multicolor';
  try{ safeStorage.setItem(BLISSOS_ACCENT_KEY, 'multicolor'); } catch {}
  saveOsProfiles();
  saveOsTheme();

  state.gridSnap = true;
  saveGridSnap();
  state.animations = true;
  saveAnimations();
  state.settings.appOpenAnim = true;
  saveAppOpenAnim();
  state.games.layout = 'grid';
  saveGamesLayout();
  state.games.bigIcons = false;
  saveGamesBigIcons();
  state.mobileControlsMode = 'dpad';
  saveMobileControlsMode(state.mobileControlsMode);

  resetDesktopLayoutPreservingContent();
  state.dockItems = normalizeDockItems(getDefaultDockItems());
  saveDockItems();

  applyOsProfile(current);
  applyOsTheme();
  updateAnimationButtons();
  updateAppOpenAnimButtons();
  renderStartMenu();
  renderSettingsWindow();
}

function eraseAllContentAndSettings(){
  try{
    const keys = [];
    for(let i = 0; i < safeStorage.length; i += 1){
      const key = safeStorage.key(i);
      if(key && key.indexOf('bliss98_') === 0) keys.push(key);
    }
    keys.forEach(key => safeStorage.removeItem(key));
  } catch {}
  window.location.reload();
}

function updateDarkModeButtons(root=document){
  $$('[data-set-darkmode]', root).forEach(btn => {
    const on = btn.dataset.setDarkmode === 'on';
    btn.classList.toggle('pressed', on === state.settings.darkMode);
    btn.setAttribute('aria-pressed', on === state.settings.darkMode ? 'true' : 'false');
  });
  if(typeof syncLoginOsButtons === 'function') syncLoginOsButtons();
  else if(typeof updateLoginDarkModeButton === 'function') updateLoginDarkModeButton();
}

function isFullscreenEnabled(){
  return !!document.fullscreenElement;
}

function updateFullscreenButtons(root=document){
  const on = isFullscreenEnabled();
  $$('[data-set-fullscreen]', root).forEach(btn => {
    syncSettingsBooleanControl(btn, on);
  });
  $$('[data-toggle-fullscreen]', root).forEach(input => {
    input.checked = on;
    input.setAttribute('aria-checked', on ? 'true' : 'false');
  });
}

function setFullscreen(enabled){
  const shouldEnable = !!enabled;
  const isOn = isFullscreenEnabled();
  if(shouldEnable === isOn){
    updateFullscreenButtons();
    return;
  }
  const request = shouldEnable
    ? (document.documentElement && document.documentElement.requestFullscreen
      ? document.documentElement.requestFullscreen()
      : Promise.resolve())
    : (document.exitFullscreen ? document.exitFullscreen() : Promise.resolve());
  Promise.resolve(request).catch(()=>{}).finally(()=>{
    updateFullscreenButtons();
  });
}

function updateBlissOSDarkButtons(root=document){
  $$('[data-set-blissos-darkmode]', root).forEach(btn => {
    const on = btn.dataset.setBlissosDarkmode === 'on';
    btn.classList.toggle('pressed', on === state.settings.blissosDarkMode);
  });
  $$('[data-toggle-blissos-darkmode]', root).forEach(input => {
    input.checked = !!state.settings.blissosDarkMode;
    input.setAttribute('aria-checked', state.settings.blissosDarkMode ? 'true' : 'false');
  });
  if(typeof syncLoginOsButtons === 'function') syncLoginOsButtons();
  else if(typeof updateLoginDarkModeButton === 'function') updateLoginDarkModeButton();
}

function updateBlissOSAquaButtons(root=document){
  const enabled = getCurrentOsThemeChoice() === 'blissaqua';
  $$('[data-set-blissos-aqua]', root).forEach(btn => {
    const on = btn.dataset.setBlissosAqua === 'on';
    btn.classList.toggle('pressed', on === enabled);
  });
  $$('[data-toggle-blissos-aqua]', root).forEach(input => {
    input.checked = !!enabled;
    input.setAttribute('aria-checked', enabled ? 'true' : 'false');
  });
}

function updateBlissosAccentButtons(root=document){
  $$('[data-set-blissos-accent]', root).forEach(btn => {
    const active = btn.dataset.setBlissosAccent === state.settings.blissosAccent;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    // Remove 'pressed' class which might have been used by old button styling
    btn.classList.remove('pressed');
  });
}

function updateBliss98AccentButtons(root=document){
  $$('[data-set-bliss98-accent]', root).forEach(btn => {
    const active = btn.dataset.setBliss98Accent === state.settings.bliss98Accent;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.classList.remove('pressed');
  });
}

function applyBliss98Accent(accent){
  const palette = BLISS98_ACCENT_COLORS[accent] || BLISS98_ACCENT_COLORS.classic;
  const dark = !!state.settings.darkMode;
  const tone = dark ? palette.dark : palette.light;
  const rgb = hexToRgb(tone.accent) || { r:0, g:0, b:128 };
  const root = document.body;
  root.style.setProperty('--bliss98-accent', tone.accent);
  root.style.setProperty('--selection-border', tone.accent);
  root.style.setProperty('--selection-bg', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${dark ? 0.3 : 0.22})`);
  root.style.setProperty('--select', tone.accent);
  root.style.setProperty('--select-text', tone.text);
  updateBliss98AccentButtons();
}

function setBliss98Accent(accent, opts = {}){
  if(!BLISS98_ACCENT_COLORS[accent]) return;
  state.settings.bliss98Accent = accent;
  saveBliss98Accent();
  applyBliss98Accent(accent);
  if(!opts.fromPreset && !themeApplying && state.settings.theme !== 'blissos'){
    setThemePresetCustom();
  }
  syncOsProfile();
}

function setDarkMode(enabled, fromPreset=false){
  state.settings.darkMode = !!enabled;
  applyDarkMode();
  updateDarkModeButtons();
  if(!fromPreset && !themeApplying && state.settings.theme !== 'blissos') setThemePresetCustom();
  syncOsProfile();
}

function setBlissOSDarkMode(enabled){
  if(state.settings.theme !== 'blissos') return;
  state.settings.blissosDarkMode = !!enabled;
  applyDarkMode();
  applyBlissosAccent(state.settings.blissosAccent);
  updateBlissOSDarkButtons();
  syncOsProfile();
}

function applyBlissOSAqua(){
  const isBlissOS = state.settings.theme === 'blissos';
  const isAqua = getCurrentOsThemeChoice() === 'blissaqua';
  document.body.dataset.blissosStyle = (isBlissOS && isAqua) ? 'aqua' : 'classic';
  if(typeof applyBlissSystemBranding === 'function') applyBlissSystemBranding();
  if(typeof updateBlissOSActiveApp === 'function') updateBlissOSActiveApp();
  if(typeof positionBlissOSSystemMenus === 'function') positionBlissOSSystemMenus();
  updateBlissOSAquaButtons();
}

function setBlissOSAqua(enabled){
  const choice = enabled ? 'blissaqua' : 'blissos';
  setOsTheme(choice);
}

function loadScanlines(){
  try{
    const raw = safeStorage.getItem(SCANLINES_KEY);
    if(raw === null) return false;
    return raw === '1';
  } catch {
    return false;
  }
}

function loadClockFormat(){
  try{
    const raw = safeStorage.getItem(CLOCK_KEY);
    if(raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

function saveClockFormat(){
  try{
    safeStorage.setItem(CLOCK_KEY, state.settings.clock24 ? '1' : '0');
  } catch {}
}

function loadOldCrt(){
  try{
    const raw = safeStorage.getItem(OLDCRT_KEY);
    if(raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

function saveOldCrt(){
  try{
    safeStorage.setItem(OLDCRT_KEY, state.settings.oldCrt ? '1' : '0');
  } catch {}
}

function areSystemSoundsEnabled(){
  return state.settings.systemSoundsEnabled !== false;
}

function loadSystemSoundsEnabled(){
  try{
    const raw = safeStorage.getItem(SYSTEM_SOUNDS_ENABLED_KEY);
    if(raw === null) return true;
    return raw === '1';
  } catch {
    return true;
  }
}

function saveSystemSoundsEnabled(){
  try{
    safeStorage.setItem(SYSTEM_SOUNDS_ENABLED_KEY, areSystemSoundsEnabled() ? '1' : '0');
  } catch {}
}

function loadMasterVolume(){
  try{
    const raw = safeStorage.getItem(MASTER_VOL_KEY);
    if(raw === null) return 0.8;
    const val = parseFloat(raw);
    return Number.isFinite(val) ? clamp(val, 0, 1) : 0.8;
  } catch {
    return 0.8;
  }
}

function saveMasterVolume(){
  try{
    safeStorage.setItem(MASTER_VOL_KEY, String(state.settings.masterVolume));
  } catch {}
}

function loadSystemVolume(){
  try{
    const raw = safeStorage.getItem(SYSTEM_VOL_KEY);
    if(raw === null) return 0.8;
    const val = parseFloat(raw);
    return Number.isFinite(val) ? clamp(val, 0, 1) : 0.8;
  } catch {
    return 0.8;
  }
}

function saveSystemVolume(){
  try{
    safeStorage.setItem(SYSTEM_VOL_KEY, String(state.settings.systemVolume));
  } catch {}
}

function applySoundVolumes(){
  const master = state.settings.masterVolume ?? 0.8;
  const system = state.settings.systemVolume ?? 0.8;
  const enabled = areSystemSoundsEnabled();
  const mute = window.BlissPlatinumControlStrip?.getMuteMultiplier() ?? 1;
  const vol = enabled ? clamp(master * system * mute, 0, 1) : 0;
  Object.values(SFX).forEach(entry => {
    if(entry.audio) entry.audio.volume = vol;
  });
  window.BlissPlatinumControlStrip?.applyAudioMaster();
}

function getMusicVolume(){
  const vol = (typeof mp === 'object' && mp && typeof mp.vol === 'number') ? mp.vol : 0.1;
  return clamp(vol, 0, 1);
}

function updateSystemSoundsToggle(root=document){
  const on = areSystemSoundsEnabled();
  const label = on ? t('settings.sound.toggleOn') : t('settings.sound.toggleOff');
  $$('[data-toggle-system-sounds]', root).forEach(control => {
    if(control.matches('input.aqua-ui-switch')){
      syncSettingsBooleanControl(control, on);
      return;
    }
    if(control.querySelector('.settings-boolean-state')){
      syncSettingsBooleanControl(control, on);
      return;
    }
    // Preserve the older inline presentation if another legacy consumer still
    // uses this attribute while Settings adopts the canonical controls.
    control.textContent = label;
    control.dataset.enabled = on ? '1' : '0';
    control.classList.toggle('pressed', on);
    control.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function updateSoundUI(root=document){
  const masterSlider = root.querySelector('[data-sound-slider="master"]');
  const systemSlider = root.querySelector('[data-sound-slider="system"]');
  const musicSlider = root.querySelector('[data-sound-slider="music"]');
  const masterLabel = root.querySelector('[data-sound-value="master"]');
  const systemLabel = root.querySelector('[data-sound-value="system"]');
  const musicLabel = root.querySelector('[data-sound-value="music"]');
  const masterValue = Math.round((state.settings.masterVolume ?? 0.8) * 100);
  const systemValue = Math.round((state.settings.systemVolume ?? 0.8) * 100);
  const musicValue = Math.round(getMusicVolume() * 100);

  if(masterSlider) masterSlider.value = String(masterValue);
  if(systemSlider) systemSlider.value = String(systemValue);
  if(musicSlider) musicSlider.value = String(musicValue);
  if(masterLabel) masterLabel.textContent = `${masterValue}%`;
  if(systemLabel) systemLabel.textContent = `${systemValue}%`;
  if(musicLabel) musicLabel.textContent = `${musicValue}%`;

  const mpVolSlider = document.getElementById('mpVol');
  if(mpVolSlider) mpVolSlider.value = String(getMusicVolume());

  const settingsWindow = masterSlider?.closest('#win_settings');
  if(settingsWindow && masterSlider?.classList.contains('pui-range-input')){
    window.BlissPlatinumUIKit?.refresh(settingsWindow);
  }

  updateSystemSoundsToggle(root);
  if(root !== document){
    updateSystemSoundsToggle(document);
  }
}

function setMasterVolume(val){
  state.settings.masterVolume = clamp(val, 0, 1);
  saveMasterVolume();
  applySoundVolumes();
  updateSoundUI();
  syncOsProfile();
}

function setSystemVolume(val){
  state.settings.systemVolume = clamp(val, 0, 1);
  saveSystemVolume();
  applySoundVolumes();
  updateSoundUI();
  syncOsProfile();
}

function setMusicVolume(val){
  mp.vol = clamp(val, 0, 1);
  const els = mpEls();
  if(els){
    if(els.vol) els.vol.value = String(mp.vol);
    mpSetOutputVolume(els);
  }
  debounceVolumeSave(()=> mpSaveState());
  updateSoundUI();
}

function setSystemSoundsEnabled(enabled){
  state.settings.systemSoundsEnabled = !!enabled;
  saveSystemSoundsEnabled();
  applySoundVolumes();
  updateSoundUI();
  syncOsProfile();
}

const dockDefaultMarkerObservers = new WeakMap();

function measureDockDefaultMarkers(settingsRoot){
  const wrappers = $$('.settings-dock-slider-wrap[data-dock-default-marker="true"]', settingsRoot);
  wrappers.forEach(wrapper=>{
    const input = wrapper.querySelector('[data-dock-slider]');
    if(!input) return;
    const rail = input.closest('.pui-range-control') || input;
    const railWidth = rail.offsetWidth;
    if(!railWidth) return;
    const puiThumb = rail.querySelector('.pui-range-thumb');
    const thumbWidth = puiThumb
      ? puiThumb.offsetWidth
      : input.classList.contains('aqua-ui-slider-directional')
        ? 19
        : (Number.parseFloat(getComputedStyle(input, '::-webkit-slider-thumb').width) || 19);
    const defaultPercent = Number.parseFloat(getComputedStyle(wrapper).getPropertyValue('--dock-default-pct'));
    const defaultRatio = Number.isFinite(defaultPercent) ? Math.max(0, Math.min(100, defaultPercent)) / 100 : 0;
    const railLeft = rail.offsetParent === wrapper ? rail.offsetLeft - wrapper.clientLeft : 0;
    const markerX = railLeft + thumbWidth / 2 + (railWidth - thumbWidth) * defaultRatio;
    wrapper.style.setProperty('--dock-marker-left', `${markerX}px`);
  });
}

function syncDockDefaultMarkers(root=document){
  const settingsRoot = root?.matches?.('#win_settings') ? root : root?.closest?.('#win_settings') || root;
  const wrappers = $$('.settings-dock-slider-wrap[data-dock-default-marker="true"]', settingsRoot);
  if(!wrappers.length) return;

  const observerRoot = settingsRoot?.nodeType === 9
    ? settingsRoot.querySelector('#win_settings') || settingsRoot
    : settingsRoot;
  if(observerRoot && typeof ResizeObserver === 'function'){
    let observer = dockDefaultMarkerObservers.get(observerRoot);
    if(!observer){
      observer = new ResizeObserver(()=>measureDockDefaultMarkers(observerRoot));
      dockDefaultMarkerObservers.set(observerRoot, observer);
    }
    wrappers.forEach(wrapper=>{
      observer.observe(wrapper);
      const rail = wrapper.querySelector('.pui-range-control, [data-dock-slider]');
      if(rail) observer.observe(rail);
    });
  }
  measureDockDefaultMarkers(observerRoot);
}

function getDockSizePercent(){
  const raw = Number(state.settings.dockSize);
  if(!Number.isFinite(raw)) return 58;
  return clamp(Math.round(raw), 0, 100);
}

function getDockMagnificationStrengthPercent(){
  const raw = Number(state.settings.dockMagnificationStrength);
  if(!Number.isFinite(raw)) return 60;
  return clamp(Math.round(raw), 0, 100);
}

function getDockOpacityPercent(){
  const raw = Number(state.settings.dockOpacity);
  if(!Number.isFinite(raw)) return 100;
  return clamp(Math.round(raw), 0, 100);
}

function isDockMagnificationEnabled(){
  return state.settings.dockMagnification !== false;
}

function isDockAutoHideEnabled(){
  return !!state.settings.dockAutoHide;
}

function isPlatinumClassicControlStrip(){
  return state.settings.theme === 'blissos' && !state.settings.blissosAqua;
}

function updateDockSettingsUI(root=document){
  const size = getDockSizePercent();
  const magnification = isDockMagnificationEnabled();
  const magnificationStrength = getDockMagnificationStrengthPercent();
  const opacity = getDockOpacityPercent();
  const autoHide = isDockAutoHideEnabled();

  $$('[data-dock-slider="size"]', root).forEach(slider => {
    slider.value = String(size);
  });
  $$('[data-dock-slider="magnification"]', root).forEach(slider => {
    slider.value = String(magnificationStrength);
    slider.disabled = !magnification;
  });
  $$('[data-dock-slider="opacity"]', root).forEach(slider => {
    slider.value = String(opacity);
  });
  $$('[data-dock-toggle="magnification"]', root).forEach(input => {
    input.checked = magnification;
    input.setAttribute('aria-checked', magnification ? 'true' : 'false');
  });
  $$('[data-dock-toggle="autohide"]', root).forEach(input => {
    input.checked = autoHide;
    input.setAttribute('aria-checked', autoHide ? 'true' : 'false');
  });
  $$('[data-dock-slider="magnification"]', root).forEach(slider => {
    const row = slider.closest('.settings-dock-row-toggle');
    if(row) row.classList.toggle('disabled', !magnification);
  });
  if(isPlatinumClassicControlStrip()){
    const settingsRoot = root?.matches?.('#win_settings') ? root : root?.closest?.('#win_settings') || root;
    window.BlissPlatinumUIKit?.refresh(settingsRoot);
  }
  syncDockDefaultMarkers(root);
}

function setDockSize(value){
  state.settings.dockSize = clamp(Math.round(Number(value) || 0), 0, 100);
  updateDockSettingsUI();
  if(isPlatinumClassicControlStrip()) window.BlissPlatinumControlStrip?.setSizePercent(state.settings.dockSize);
  else renderBlissOSDock();
  syncOsProfile();
}

function setDockMagnification(enabled){
  state.settings.dockMagnification = !!enabled;
  updateDockSettingsUI();
  renderBlissOSDock();
  syncOsProfile();
}

function setDockMagnificationStrength(value){
  state.settings.dockMagnificationStrength = clamp(Math.round(Number(value) || 0), 0, 100);
  updateDockSettingsUI();
  renderBlissOSDock();
  syncOsProfile();
}

function setDockOpacity(value){
  state.settings.dockOpacity = clamp(Math.round(Number(value) || 0), 0, 100);
  updateDockSettingsUI();
  if(isPlatinumClassicControlStrip()) window.BlissPlatinumControlStrip?.setOpacityPercent(state.settings.dockOpacity);
  else renderBlissOSDock();
  syncOsProfile();
}

function setDockAutoHide(enabled){
  state.settings.dockAutoHide = !!enabled;
  updateDockSettingsUI();
  renderBlissOSDock();
  syncOsProfile();
}

function loadDarkMode(){
  try{
    const raw = safeStorage.getItem(DARKMODE_KEY);
    if(raw === null) return false;
    return raw === '1';
  } catch {
    return false;
  }
}

function loadTitlebarTheme(){
  try{
    const raw = safeStorage.getItem(TITLEBAR_KEY);
    if(raw === 'transparent') return 'blank';
    return raw || 'defaultBlue';
  } catch {
    return 'defaultBlue';
  }
}

function loadThemePreset(){
  try{
    const raw = safeStorage.getItem(THEME_PRESET_KEY);
    return raw || 'default';
  } catch {
    return 'default';
  }
}

function saveScanlines(){
  try{
    safeStorage.setItem(SCANLINES_KEY, state.settings.scanlines ? '1' : '0');
  } catch {}
}

function saveDarkMode(){
  try{
    safeStorage.setItem(DARKMODE_KEY, state.settings.darkMode ? '1' : '0');
  } catch {}
}

function saveTitlebarTheme(){
  try{
    safeStorage.setItem(TITLEBAR_KEY, state.theme.titlebar);
  } catch {}
}

function saveThemePreset(){
  try{
    safeStorage.setItem(THEME_PRESET_KEY, state.theme.preset);
  } catch {}
}

function loadTrash(){
  try{
    const raw = safeStorage.getItem(TRASH_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTrash(){
  try{
    safeStorage.setItem(TRASH_KEY, JSON.stringify(Array.from(state.trash)));
  } catch {}
}

function loadDockItems(){
  try{
    const raw = safeStorage.getItem(DOCK_KEY);
    if(!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveDockItems(){
  try{
    safeStorage.setItem(DOCK_KEY, JSON.stringify(state.dockItems));
  } catch {}
}

function loadIconLabels(){
  try{
    const raw = safeStorage.getItem(ICON_LABELS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveIconLabels(){
  try{
    safeStorage.setItem(ICON_LABELS_KEY, JSON.stringify(state.iconLabels));
  } catch {}
}

function loadFolders(){
  try{
    const raw = safeStorage.getItem(FOLDER_KEY);
    if(raw){
      const folders = JSON.parse(raw);
      return folders;
    }
  } catch {}
  return {};
}

function saveFolders(){
  try{
    safeStorage.setItem(FOLDER_KEY, JSON.stringify(state.folders));
  } catch {}
  if(typeof document !== 'undefined' && document.getElementById('win_seeker')){
    refreshOpenSeekerWindows();
  }
}

function loadWallpaper(){
  try{
    const saved = safeStorage.getItem(WALLPAPER_KEY);
    return saved || 'classic';
  } catch {
    return 'classic';
  }
}

const WALLPAPER_MODE_KEY = 'bliss98_wallpaper_mode';
const WALLPAPER_MODES = new Set(['fill', 'blur', 'color']);
let wallpaperMode = (()=>{
  try{
    const saved = safeStorage.getItem(WALLPAPER_MODE_KEY);
    return WALLPAPER_MODES.has(saved) ? saved : 'fill';
  } catch { return 'fill'; }
})();

function updateWallpaperModeButtons(root=document){
  $$('[data-set-wallpaper-mode]', root).forEach(btn => {
    const active = btn.dataset.setWallpaperMode === wallpaperMode;
    btn.classList.toggle('pressed', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function extractWallpaperAverageColor(src){
  return new Promise(resolve => {
    if(!src || typeof Image === 'undefined') return resolve(null);
    const image = new Image();
    image.crossOrigin = 'Anonymous';
    image.onload = ()=>{
      try{
        const canvas = document.createElement('canvas');
        const size = 32;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently:true });
        if(!ctx) return resolve(null);
        ctx.drawImage(image, 0, 0, size, size);
        const pixels = ctx.getImageData(0, 0, size, size).data;
        let red = 0, green = 0, blue = 0, count = 0;
        for(let y = 0; y < size; y += 1){
          for(let x = 0; x < size; x += 1){
            if(x !== 0 && x !== size - 1 && y !== 0 && y !== size - 1) continue;
            const i = (y * size + x) * 4;
            if(pixels[i + 3] < 128) continue;
            red += pixels[i];
            green += pixels[i + 1];
            blue += pixels[i + 2];
            count += 1;
          }
        }
        resolve(count
          ? `rgb(${Math.round(red / count)}, ${Math.round(green / count)}, ${Math.round(blue / count)})`
          : null);
      } catch { resolve(null); }
    };
    image.onerror = ()=>resolve(null);
    image.src = src;
  });
}

function applyWallpaperDisplayMode(wp){
  const desktop = $('#desktop');
  if(!desktop) return;
  const match = typeof wp.background === 'string' ? wp.background.match(/^url\((['"]?)(.*?)\1\)$/i) : null;
  const imageSrc = match ? match[2] : '';
  desktop.dataset.wallpaperMode = wallpaperMode;
  desktop.dataset.wallpaperImage = imageSrc ? '1' : '0';
  desktop.style.setProperty('--wallpaper-image', imageSrc ? `url("${imageSrc}")` : 'none');
  if(wallpaperMode !== 'color' || !imageSrc) return;
  desktop.style.setProperty('--wallpaper-average-color', '#20242b');
  const requestId = String((Number(desktop.dataset.wallpaperColorRequest) || 0) + 1);
  desktop.dataset.wallpaperColorRequest = requestId;
  extractWallpaperAverageColor(imageSrc).then(color => {
    if(color && desktop.isConnected && desktop.dataset.wallpaperColorRequest === requestId){
      desktop.style.setProperty('--wallpaper-average-color', color);
    }
  });
}

function setWallpaperMode(mode){
  if(!WALLPAPER_MODES.has(mode)) return;
  wallpaperMode = mode;
  try{ safeStorage.setItem(WALLPAPER_MODE_KEY, mode); } catch {}
  applyWallpaperDisplayMode(WALLPAPERS.find(wp => wp.id === state.wallpaper) || WALLPAPERS[0]);
  updateWallpaperModeButtons();
}

      function updateWallpaperButtons(root=document){
        $$('[data-set-wallpaper]', root).forEach(btn => {
          const active = btn.dataset.setWallpaper === state.wallpaper;
          btn.classList.toggle('pressed', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        updateWallpaperModeButtons(root);
      }

      function updateOsThemeButtons(root=document){
        const current = getCurrentOsThemeChoice();
        $$('[data-set-os-theme]', root).forEach(btn => {
          syncSettingsLatchedButton(btn, btn.dataset.setOsTheme === current);
        });
      }

let themeApplying = false;

function loadGamesLayout(){
  try{
    const raw = safeStorage.getItem(GAMES_VIEW_KEY);
    return raw || 'grid';
  } catch {
    return 'grid';
  }
}

function saveGamesLayout(){
  try{
    safeStorage.setItem(GAMES_VIEW_KEY, state.games.layout);
  } catch {}
}

function loadGamesBigIcons(){
  try{
    const raw = safeStorage.getItem(GAMES_BIG_KEY);
    return raw === '1';
  } catch {
    return false;
  }
}

function saveGamesBigIcons(){
  try{
    safeStorage.setItem(GAMES_BIG_KEY, state.games.bigIcons ? '1' : '0');
  } catch {}
}

function loadOsTheme(){
  try{
    const raw = safeStorage.getItem(OS_THEME_KEY);
    return normalizeOsThemeChoice(raw || 'bliss98');
  } catch {
    return 'bliss98';
  }
}

function getSavedOsTheme(){
  try{
    const raw = safeStorage.getItem(OS_THEME_KEY);
    if(raw === 'blissos'){
      try{
        const profilesRaw = safeStorage.getItem(OS_PROFILE_KEY);
        if(profilesRaw){
          const parsed = JSON.parse(profilesRaw);
          if(parsed && parsed.blissos && parsed.blissos.blissosAqua){
            return 'blissaqua';
          }
        }
      } catch {}
    }
    const normalized = normalizeOsThemeChoice(raw || '');
    if(normalized !== 'bliss98' || raw === 'bliss98') return normalized;
    if(raw === 'bliss98') return 'bliss98';
    if(raw === 'blissos') return 'blissos';
  } catch {}
  return null;
}

function detectDefaultOSForFirstVisit(){
  const uaData = navigator.userAgentData;
  if(uaData && typeof uaData.platform === 'string'){
    const platform = uaData.platform.toLowerCase();
    if(platform.includes('windows')) return 'bliss98';
    if(platform.includes('mac')) return 'blissaqua';
    if(platform.includes('android')) return 'bliss98';
    if(platform.includes('ios')) return 'blissaqua';
  }
  const ua = (navigator.userAgent || '').toLowerCase();
  if(/iphone|ipad|ipod/.test(ua)) return 'blissaqua';
  if(ua.includes('android')) return 'bliss98';
  if(ua.includes('windows nt')) return 'bliss98';
  if(ua.includes('macintosh')) return 'blissaqua';
  return null;
}

function loadBlissosAccent(){
  try{
    const raw = safeStorage.getItem(BLISSOS_ACCENT_KEY);
    if(raw && Object.prototype.hasOwnProperty.call(BLISSOS_ACCENT_COLORS, raw)){
      return raw;
    }
    return 'multicolor'; // Default accent
  } catch {
    return 'multicolor';
  }
}

function loadBliss98Accent(){
  try{
    const raw = safeStorage.getItem(BLISS98_ACCENT_KEY);
    if(raw && Object.prototype.hasOwnProperty.call(BLISS98_ACCENT_COLORS, raw)){
      return raw;
    }
    return 'classic';
  } catch {
    return 'classic';
  }
}

function saveBliss98Accent(){
  try{
    safeStorage.setItem(BLISS98_ACCENT_KEY, state.settings.bliss98Accent || 'classic');
  } catch {}
}

const BLISS98_ACCENT_COLORS = {
  classic: {
    light: { accent:'#000080', text:'#ffffff' },
    dark: { accent:'#7fa8ff', text:'#10192a' },
  },
  teal: {
    light: { accent:'#006f6f', text:'#ffffff' },
    dark: { accent:'#4dc7c7', text:'#102020' },
  },
  green: {
    light: { accent:'#1f7f39', text:'#ffffff' },
    dark: { accent:'#67d28a', text:'#0f2415' },
  },
  purple: {
    light: { accent:'#5a2b9a', text:'#ffffff' },
    dark: { accent:'#b08cff', text:'#1d1430' },
  },
  pink: {
    light: { accent:'#e54de4', text:'#ffffff' },
    dark: { accent:'#fa80fa', text:'#2a102a' },
  },
  rose: {
    light: { accent:'#a13268', text:'#ffffff' },
    dark: { accent:'#f08dbc', text:'#2f1020' },
  },
  red: {
    light: { accent:'#e53d3d', text:'#ffffff' },
    dark: { accent:'#fa6a6a', text:'#2a1010' },
  },
  orange: {
    light: { accent:'#e58a3d', text:'#111111' },
    dark: { accent:'#faac6a', text:'#2e1b08' },
  },
  yellow: {
    light: { accent:'#e5d13d', text:'#111111' },
    dark: { accent:'#fae26a', text:'#2d2808' },
  },
  graphite: {
    light: { accent:'#4f545d', text:'#ffffff' },
    dark: { accent:'#aeb7c4', text:'#111827' },
  },
};

const BLISSOS_ACCENT_COLORS = {
  multicolor: {
    // Neutral blue base for multicolor
    '--blissos-accent': '#1B7BE5',
    '--blissos-accent-2': '#2B8BEF',
    '--blissos-accent-weak': 'rgba(27, 123, 229, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#4F9BFA',
    '--blissos-accent-2-dark': '#5FAAFF',
    '--blissos-accent-weak-dark': 'rgba(79, 155, 250, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  blue: {
    '--blissos-accent': '#1B7BE5',
    '--blissos-accent-2': '#2B8BEF',
    '--blissos-accent-weak': 'rgba(27, 123, 229, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#4F9BFA',
    '--blissos-accent-2-dark': '#5FAAFF',
    '--blissos-accent-weak-dark': 'rgba(79, 155, 250, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  teal: {
    '--blissos-accent': '#006f6f',
    '--blissos-accent-2': '#0b8686',
    '--blissos-accent-weak': 'rgba(0, 111, 111, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    '--blissos-accent-dark': '#4dc7c7',
    '--blissos-accent-2-dark': '#66d9d9',
    '--blissos-accent-weak-dark': 'rgba(77, 199, 199, 0.16)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  purple: {
    '--blissos-accent': '#9B4AEE',
    '--blissos-accent-2': '#A958FF',
    '--blissos-accent-weak': 'rgba(155, 74, 238, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#BE80FA',
    '--blissos-accent-2-dark': '#D090FF',
    '--blissos-accent-weak-dark': 'rgba(190, 128, 250, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  pink: {
    '--blissos-accent': '#E54DE4',
    '--blissos-accent-2': '#EF5DED',
    '--blissos-accent-weak': 'rgba(229, 77, 228, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#FA80FA',
    '--blissos-accent-2-dark': '#FF90FF',
    '--blissos-accent-weak-dark': 'rgba(250, 128, 250, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  rose: {
    '--blissos-accent': '#A13268',
    '--blissos-accent-2': '#B83F7A',
    '--blissos-accent-weak': 'rgba(161, 50, 104, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    '--blissos-accent-dark': '#F08DBC',
    '--blissos-accent-2-dark': '#F59EC7',
    '--blissos-accent-weak-dark': 'rgba(240, 141, 188, 0.16)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  red: {
    '--blissos-accent': '#E53D3D',
    '--blissos-accent-2': '#EF4D4D',
    '--blissos-accent-weak': 'rgba(229, 61, 61, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#FA6A6A',
    '--blissos-accent-2-dark': '#FF7A7A',
    '--blissos-accent-weak-dark': 'rgba(250, 106, 106, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  orange: {
    '--blissos-accent': '#E58A3D',
    '--blissos-accent-2': '#EF9A4D',
    '--blissos-accent-weak': 'rgba(229, 138, 61, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#FAAC6A',
    '--blissos-accent-2-dark': '#FFBC7A',
    '--blissos-accent-weak-dark': 'rgba(250, 172, 106, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  yellow: {
    '--blissos-accent': '#E5D13D',
    '--blissos-accent-2': '#E5D84D',
    '--blissos-accent-weak': 'rgba(229, 209, 61, 0.15)',
    '--blissos-accent-contrast': '#111111', // Black text for yellow
    // Dark mode specific
    '--blissos-accent-dark': '#FAE26A',
    '--blissos-accent-2-dark': '#FFEA7A',
    '--blissos-accent-weak-dark': 'rgba(250, 226, 106, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
  green: {
    '--blissos-accent': '#19B34A',
    '--blissos-accent-2': '#29C35A',
    '--blissos-accent-weak': 'rgba(25, 179, 74, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#3CBF6A',
    '--blissos-accent-2-dark': '#4CD07A',
    '--blissos-accent-weak-dark': 'rgba(60, 191, 106, 0.15)',
    '--blissos-accent-contrast-dark': '#ffffff',
  },
  graphite: {
    '--blissos-accent': '#8C8C8C',
    '--blissos-accent-2': '#999999',
    '--blissos-accent-weak': 'rgba(140, 140, 140, 0.15)',
    '--blissos-accent-contrast': '#ffffff',
    // Dark mode specific
    '--blissos-accent-dark': '#AFAFAF',
    '--blissos-accent-2-dark': '#BBBBBB',
    '--blissos-accent-weak-dark': 'rgba(175, 175, 175, 0.15)',
    '--blissos-accent-contrast-dark': '#111111',
  },
};

function saveOsTheme(){
  try{
    safeStorage.setItem(OS_THEME_KEY, getCurrentOsThemeChoice());
  } catch {}
}

function getDefaultOsProfiles(){
  const desktopIconsVisible = loadDesktopIconsVisible();
  const bliss98Accent = loadBliss98Accent();
  return {
    bliss98: {
      wallpaper: loadWallpaper(),
      themePreset: loadThemePreset(),
      titlebar: loadTitlebarTheme(),
      bliss98Accent,
      darkMode: loadDarkMode(),
      blissosDarkMode: false,
      blissosAqua: false,
      dockSize: 58,
      dockMagnification: true,
      dockMagnificationStrength: 60,
      dockOpacity: 100,
      dockAutoHide: false,
      showDesktopIcons: desktopIconsVisible,
      retroGlow: loadRetroGlow(),
      scanlines: loadScanlines(),
      clock24: loadClockFormat(),
      oldCrt: loadOldCrt(),
      masterVolume: loadMasterVolume(),
      systemVolume: loadSystemVolume(),
      systemSoundsEnabled: loadSystemSoundsEnabled(),
    },
    blissos: {
      blissosAccent: loadBlissosAccent(),
      wallpaper: 'bigcat',
      themePreset: 'default',
      titlebar: 'defaultBlue',
      bliss98Accent,
      darkMode: false,
      blissosDarkMode: false,
      platinumControlStripExpanded: true,
      platinumControlStripWidth: 360,
      platinumColorDepth: 'millions',
      platinumDithering: true,
      platinumMuted: false,
      blissosAqua: false,
      dockSize: 58,
      dockMagnification: true,
      dockMagnificationStrength: 60,
      dockOpacity: 100,
      dockAutoHide: false,
      showDesktopIcons: desktopIconsVisible,
      retroGlow: false,
      scanlines: false,
      clock24: true,
      oldCrt: true,
      masterVolume: loadMasterVolume(),
      systemVolume: loadSystemVolume(),
      systemSoundsEnabled: loadSystemSoundsEnabled(),
    },
    blissaqua: {
      blissosAccent: loadBlissosAccent(),
      wallpaper: 'galaxy',
      themePreset: 'default',
      titlebar: 'defaultBlue',
      bliss98Accent,
      darkMode: false,
      blissosDarkMode: false,
      blissosAqua: true,
      dockSize: 58,
      dockMagnification: true,
      dockMagnificationStrength: 60,
      dockOpacity: 100,
      dockAutoHide: false,
      showDesktopIcons: desktopIconsVisible,
      retroGlow: false,
      scanlines: false,
      clock24: true,
      oldCrt: false,
      masterVolume: loadMasterVolume(),
      systemVolume: loadSystemVolume(),
      systemSoundsEnabled: loadSystemSoundsEnabled(),
    },
  };
}

function loadOsProfiles(){
  try{
    const raw = safeStorage.getItem(OS_PROFILE_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      const defaults = getDefaultOsProfiles();
      const legacyBlissos = parsed && parsed.blissos ? parsed.blissos : {};
      const migratedBlissAqua = (parsed && parsed.blissaqua) ? parsed.blissaqua : (
        legacyBlissos && legacyBlissos.blissosAqua
          ? { ...legacyBlissos, blissosAqua: true, wallpaper: legacyBlissos.wallpaper || 'aqua' }
          : {}
      );
      return {
        bliss98: { ...defaults.bliss98, ...(parsed.bliss98 || {}) },
        blissos: { ...defaults.blissos, ...legacyBlissos, blissosAqua: false },
        blissaqua: { ...defaults.blissaqua, ...migratedBlissAqua, blissosAqua: true },
      };
    }
  } catch {}
  return getDefaultOsProfiles();
}

function saveOsProfiles(){
  try{
    safeStorage.setItem(OS_PROFILE_KEY, JSON.stringify(state.settings.osProfiles || getDefaultOsProfiles()));
  } catch {}
}

function syncOsProfile(){
  if(!state.settings.osProfiles) state.settings.osProfiles = getDefaultOsProfiles();
  const theme = getCurrentOsThemeChoice();
  state.settings.osProfiles[theme] = {
    wallpaper: state.wallpaper,
    themePreset: state.theme.preset,
    titlebar: state.theme.titlebar,
    bliss98Accent: state.settings.bliss98Accent || 'classic',
    darkMode: state.settings.darkMode,
    blissosDarkMode: state.settings.blissosDarkMode,
    blissosAqua: state.settings.blissosAqua,
    dockSize: getDockSizePercent(),
    dockMagnification: isDockMagnificationEnabled(),
    dockMagnificationStrength: getDockMagnificationStrengthPercent(),
    dockOpacity: getDockOpacityPercent(),
    dockAutoHide: isDockAutoHideEnabled(),
    showDesktopIcons: state.settings.showDesktopIcons !== false,
    retroGlow: state.settings.retroGlow,
    scanlines: state.settings.scanlines,
    clock24: state.settings.clock24,
    oldCrt: state.settings.oldCrt,
    masterVolume: state.settings.masterVolume,
    systemVolume: state.settings.systemVolume,
    systemSoundsEnabled: state.settings.systemSoundsEnabled,
  };
  if(theme !== 'bliss98') state.settings.osProfiles[theme].blissosAccent = state.settings.blissosAccent || loadBlissosAccent();
  if(theme === 'blissos'){
    const profile = state.settings.osProfiles[theme];
    profile.platinumControlStripExpanded = state.settings.platinumControlStripExpanded !== false;
    profile.platinumControlStripWidth = Number.isFinite(state.settings.platinumControlStripWidth) ? state.settings.platinumControlStripWidth : 360;
    profile.platinumColorDepth = state.settings.platinumColorDepth || 'millions';
    profile.platinumDithering = state.settings.platinumDithering !== false;
    profile.platinumMuted = !!state.settings.platinumMuted;
  }
  saveOsProfiles();
}

function applyOsProfile(theme){
  if(!state.settings.osProfiles) state.settings.osProfiles = getDefaultOsProfiles();
  const profileTheme = normalizeOsThemeChoice(theme || getCurrentOsThemeChoice());
  const defaults = getDefaultOsProfiles();
  const profile = state.settings.osProfiles[profileTheme] || defaults[profileTheme];
  const blissFamily = profileTheme !== 'bliss98';
  const isAqua = profileTheme === 'blissaqua';
  if(profileTheme !== 'bliss98') state.settings.blissosAccent = profile.blissosAccent || loadBlissosAccent();
  if(profileTheme === 'blissos'){
    state.settings.platinumControlStripExpanded = profile.platinumControlStripExpanded !== false;
    state.settings.platinumControlStripWidth = Number.isFinite(profile.platinumControlStripWidth) ? profile.platinumControlStripWidth : 360;
    state.settings.platinumColorDepth = profile.platinumColorDepth || 'millions';
    state.settings.platinumDithering = profile.platinumDithering !== false;
    state.settings.platinumMuted = !!profile.platinumMuted;
  }
  state.settings.theme = blissFamily ? 'blissos' : 'bliss98';
  state.settings.blissosAqua = isAqua;
  state.wallpaper = profile.wallpaper || (isAqua ? 'aqua' : (blissFamily ? 'bigcat' : 'classic'));
  state.theme.preset = profile.themePreset || 'default';
  state.theme.titlebar = profile.titlebar || 'defaultBlue';
  state.settings.bliss98Accent = profile.bliss98Accent || loadBliss98Accent();
  saveBliss98Accent();
  if(blissFamily && state.theme.titlebar === 'blank'){
    state.theme.titlebar = 'defaultBlue';
  }
  state.settings.darkMode = !!profile.darkMode;
  state.settings.blissosDarkMode = !!profile.blissosDarkMode;
  state.settings.dockSize = typeof profile.dockSize === 'number' ? clamp(Math.round(profile.dockSize), 0, 100) : 58;
  state.settings.dockMagnification = profile.dockMagnification !== false;
  state.settings.dockMagnificationStrength = typeof profile.dockMagnificationStrength === 'number' ? clamp(Math.round(profile.dockMagnificationStrength), 0, 100) : 60;
  state.settings.dockOpacity = typeof profile.dockOpacity === 'number' ? clamp(Math.round(profile.dockOpacity), 0, 100) : 100;
  state.settings.dockAutoHide = !!profile.dockAutoHide;
  state.settings.showDesktopIcons = profile.showDesktopIcons !== false;
  state.settings.retroGlow = !!profile.retroGlow;
  state.settings.scanlines = !!profile.scanlines;
  state.settings.clock24 = profile.clock24 !== false;
  state.settings.oldCrt = profile.oldCrt !== false;
  state.settings.masterVolume = typeof profile.masterVolume === 'number' ? profile.masterVolume : loadMasterVolume();
  state.settings.systemVolume = typeof profile.systemVolume === 'number' ? profile.systemVolume : loadSystemVolume();
  state.settings.systemSoundsEnabled = profile.systemSoundsEnabled !== false;

  if(profileTheme === 'bliss98'){
    if(state.theme.preset !== 'custom'){
      setThemePreset(state.theme.preset, { init:true });
    } else {
      applyThemePalette();
      applyTitlebarTheme();
    }
  } else {
    applyThemePalette();
    applyTitlebarTheme();
  }
  applyWallpaper(state.wallpaper);
  applyDarkMode();
  applyRetroGlow();
  applyScanlines();
  applyOldCrt();
  applySoundVolumes();
  updateSoundUI();
  updateDockSettingsUI();
  updateClockButtons();
  updateFullscreenButtons();
  updateWallpaperButtons();
  updateOsThemeButtons();
  applyDesktopIconsVisibility();
}

function applyOsTheme(){
  const current = getCurrentOsThemeChoice();
  APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).forEach(app => ensureFsItemForApp(app.id, { save:false }));
  const theme = current === 'bliss98' ? 'bliss98' : 'blissos';
  state.settings.theme = theme;
  state.settings.blissosAqua = current === 'blissaqua';
  document.body.dataset.theme = theme;
  const blissos = theme === 'blissos';
  const menubar = $('#blissosMenubar');
  const dock = $('#blissosDock');
  const appleMenu = $('#blissosAppleMenu');
  const appMenu = $('#blissosAppMenuDrop');
  if(menubar) menubar.classList.toggle('hidden', !blissos);
  if(dock) dock.classList.toggle('hidden', !blissos);
  if(appleMenu && !blissos) appleMenu.classList.add('hidden');
  if(appMenu && !blissos){
    if(typeof closeBlissOSAppMenu === 'function') closeBlissOSAppMenu();
    else appMenu.classList.add('hidden');
  }
  if(!blissos) closeStartMenu();
  updateOsThemeButtons();
  renderBlissOSDock();
  applySettingsIcons();
  renderIcons();
  renderStartMenu();
  refreshOpenFolderWindows();
  refreshOpenTxtWindows();
  refreshOpenSeekerWindows();
  renderPoetryWindow();
  renderTaskButtons();
  updateBlissOSActiveApp();
  updateOpenWindowTitleIcons();

  if(blissos){
    applyBlissosAccent(state.settings.blissosAccent);
  } else {
    applyBliss98Accent(state.settings.bliss98Accent || 'classic');
  }
  applyBlissOSAqua();
  refreshOpenAquaGameWindowShells();
  refreshSnakeTilePalette();
  refreshOpenGamesThemeIcons();
  const icalWindow = document.getElementById('win_ical');
  if(icalWindow && typeof initICalWindow === 'function'){
    if(typeof disposeICalWindow === 'function') disposeICalWindow(icalWindow);
    initICalWindow(icalWindow);
  }
  applyDesktopIconsVisibility();
  if(getCurrentOsThemeChoice() !== 'blissaqua' && typeof closeAquaLaunchpad === 'function') closeAquaLaunchpad(true);
}

function setOsTheme(theme){
  const nextTheme = normalizeOsThemeChoice(theme);
  const settingsWinOpen = !!document.getElementById('win_settings');
  const currentSettingsTab = settingsWinOpen ? (state.settings.tab || '') : '';
  syncOsProfile();
  applyOsProfile(nextTheme);
  saveOsTheme();
  applyOsTheme();
  if(settingsWinOpen){
    state.settings.pendingOpenTab = currentSettingsTab;
    renderSettingsWindow();
  }
}

function loadRetroGlow(){
  try{
    const raw = safeStorage.getItem(RETRO_KEY);
    return raw === '1';
  } catch {
    return false;
  }
}

function saveRetroGlow(){
  try{
    safeStorage.setItem(RETRO_KEY, state.settings.retroGlow ? '1' : '0');
  } catch {}
}

function updateTitlebarButtons(root=document){
  $$('[data-set-titlebar]', root).forEach(btn => {
    const selected = btn.dataset.setTitlebar === state.theme.titlebar;
    btn.classList.toggle('pressed', selected);
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}

function updateThemeButtons(root=document){
  $$('[data-set-theme]', root).forEach(btn => {
    btn.classList.toggle('pressed', btn.dataset.setTheme === state.theme.preset);
  });
  const current = root.querySelector('[data-theme-current]');
  if(current){
    const key = `theme.${state.theme.preset}`;
    current.textContent = t(key);
  }
}

function applyThemePalette(){
  const palette = state.theme.palette || (state.theme.preset === 'xp98' ? 'xp98' : 'default');
  document.body.classList.toggle('theme-xp98', palette === 'xp98');
}

function setThemePresetCustom(){
  if(state.theme.preset !== 'custom'){
    state.theme.preset = 'custom';
    saveThemePreset();
    applyThemePalette();
    updateThemeButtons();
    updateThemeThumbs();
  }
  syncOsProfile();
}

const MATRIX_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const matrixFx = {
  canvas: null,
  ctx: null,
  rafId: 0,
  running: false,
  columns: [],
  fontSize: 16,
  width: 0,
  height: 0,
  lastTime: 0,
  frameInterval: 48,
  speed: 0.6,
  bound: false,
};

function ensureMatrixCanvas(){
  if(matrixFx.canvas) return matrixFx.canvas;
  const canvas = $('#matrixCanvas');
  if(!canvas) return null;
  matrixFx.canvas = canvas;
  matrixFx.ctx = canvas.getContext('2d');
  return canvas;
}

function resizeMatrixCanvas(){
  const canvas = ensureMatrixCanvas();
  if(!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if(rect.width === 0 || rect.height === 0) return;
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.floor(rect.width * dpr));
  const height = Math.max(1, Math.floor(rect.height * dpr));
  if(canvas.width !== width) canvas.width = width;
  if(canvas.height !== height) canvas.height = height;
  matrixFx.width = width;
  matrixFx.height = height;
  matrixFx.fontSize = Math.max(12, Math.round(14 * dpr));
  const cols = Math.max(1, Math.floor(width / matrixFx.fontSize));
  matrixFx.columns = Array.from({ length: cols }, () => Math.floor(Math.random() * (height / matrixFx.fontSize)));
  if(matrixFx.ctx) matrixFx.ctx.font = `${matrixFx.fontSize}px monospace`;
}

function drawMatrixFrame(ts){
  if(!matrixFx.running || !matrixFx.ctx) return;
  if(!matrixFx.lastTime) matrixFx.lastTime = ts;
  const elapsed = ts - matrixFx.lastTime;
  if(elapsed < matrixFx.frameInterval){
    matrixFx.rafId = requestAnimationFrame(drawMatrixFrame);
    return;
  }
  matrixFx.lastTime = ts;
  const { ctx, width, height, columns, fontSize } = matrixFx;
  if(width <= 0 || height <= 0){
    matrixFx.rafId = requestAnimationFrame(drawMatrixFrame);
    return;
  }
  ctx.fillStyle = 'rgba(2,2,2,0.18)';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#00ff6a';
  ctx.textBaseline = 'top';
  for(let i = 0; i < columns.length; i++){
    const char = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
    const x = i * fontSize;
    const y = columns[i] * fontSize;
    ctx.fillText(char, x, y);
    if(y > height && Math.random() > 0.985) columns[i] = 0;
    columns[i] += matrixFx.speed;
  }
  matrixFx.rafId = requestAnimationFrame(drawMatrixFrame);
}

function startMatrixEffect(){
  const canvas = ensureMatrixCanvas();
  if(!canvas) return;
  if(matrixFx.rafId) cancelAnimationFrame(matrixFx.rafId);
  matrixFx.rafId = 0;
  matrixFx.running = true;
  matrixFx.lastTime = 0;
  canvas.classList.remove('hidden');
  resizeMatrixCanvas();
  matrixFx.rafId = requestAnimationFrame(drawMatrixFrame);
}

function stopMatrixEffect(){
  if(matrixFx.rafId){
    cancelAnimationFrame(matrixFx.rafId);
    matrixFx.rafId = 0;
  }
  matrixFx.running = false;
  if(matrixFx.ctx && matrixFx.canvas){
    matrixFx.ctx.clearRect(0, 0, matrixFx.canvas.width, matrixFx.canvas.height);
  }
  if(matrixFx.canvas) matrixFx.canvas.classList.add('hidden');
}

function updateMatrixEffect(){
  const desktop = $('#desktop');
  const shouldRun = !!desktop && !desktop.classList.contains('hidden') && state.wallpaper === 'matrix';
  if(shouldRun){
    startMatrixEffect();
  } else {
    stopMatrixEffect();
  }
}

function initMatrixEffect(){
  if(matrixFx.bound) return;
  matrixFx.bound = true;
  const onResize = ()=>{
    if(!matrixFx.running) return;
    resizeMatrixCanvas();
  };
  window.addEventListener('resize', onResize);
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize', onResize);
  }
}

function applyWallpaper(id){
  const wp = WALLPAPERS.find(w => w.id === id) || WALLPAPERS[0];
  state.wallpaper = wp.id;
  const desktop = $('#desktop');
  if(desktop){
    desktop.classList.remove('wallpaper-matrix', 'wallpaper-grid');
    if(wp.className){
      desktop.classList.add(wp.className);
      desktop.style.background = '';
      desktop.style.backgroundSize = '';
      desktop.style.backgroundRepeat = '';
      desktop.style.backgroundPosition = '';
    } else {
      desktop.style.background = wp.background;
      desktop.style.backgroundSize = wp.size || 'auto';
      desktop.style.backgroundRepeat = wp.repeat || 'repeat';
      desktop.style.backgroundPosition = wp.position || 'top left';
    }
    applyWallpaperDisplayMode(wp);
  }
  updateMatrixEffect();
  if(state.settings.theme !== 'blissos'){
    try{ safeStorage.setItem(WALLPAPER_KEY, wp.id); } catch {}
  }
  updateWallpaperButtons();
  renderCtxMenu();
  if(!themeApplying && state.settings.theme !== 'blissos') setThemePresetCustom();
  syncOsProfile();
}

function setTitlebarTheme(id, fromPreset=false){
  state.theme.titlebar = id;
  saveTitlebarTheme();
  applyTitlebarTheme();
  updateTitlebarButtons();
  if(!fromPreset && !themeApplying && state.settings.theme !== 'blissos') setThemePresetCustom();
  syncOsProfile();
}

function applyTitlebarTheme(){
  const isBlissOS = state.settings.theme === 'blissos';
  const isBlank = state.theme.titlebar === 'blank';
  const cur = (isBlissOS && isBlank)
    ? TITLEBAR_THEMES.defaultBlue
    : (TITLEBAR_THEMES[state.theme.titlebar] || TITLEBAR_THEMES.defaultBlue);
  document.body.dataset.titlebarTheme = state.theme.titlebar || 'defaultBlue';
  document.body.classList.toggle('titlebar-blank', !isBlissOS && isBlank);
  document.body.style.setProperty('--title', cur.bar1);
  document.body.style.setProperty('--title2', cur.bar2);
  document.body.style.setProperty('--titlebar-text', cur.text);
  if(!isBlissOS){
    applyBliss98Accent(state.settings.bliss98Accent || 'classic');
  }
  updateRetroGlowPalette();
}

function setThemePreset(id, opts={}){
  const preset = THEME_PRESETS.find(t => t.id === id);
  if(!preset) return;
  themeApplying = true;
  state.theme.preset = id;
  state.theme.palette = (id === 'xp98') ? 'xp98' : 'default';
  saveThemePreset();
  applyThemePalette();
  setDarkMode(preset.darkMode, true);
  applyWallpaper(preset.wallpaperId);
  setTitlebarTheme(preset.titlebarColor, true);
  if(preset.bliss98Accent){
    setBliss98Accent(preset.bliss98Accent, { fromPreset:true });
  }
  themeApplying = false;
  updateThemeButtons();
  updateThemeThumbs();
  if(!opts.init) renderCtxMenu();
  syncOsProfile();
}

function loadCustomTheme(){
  try{
    const raw = safeStorage.getItem(THEME_CUSTOM_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveCustomTheme(data){
  try{
    safeStorage.setItem(THEME_CUSTOM_KEY, JSON.stringify(data));
  } catch {}
}

function updateThemeThumbs(root=document){
  $$('[data-theme-thumb]', root).forEach(btn => {
    const selected = btn.dataset.themeThumb === state.theme.preset;
    btn.classList.toggle('selected', selected);
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
  const customBtn = root.querySelector('[data-theme-custom="load"]');
  if(customBtn){
    const hasCustom = !!loadCustomTheme();
    customBtn.classList.toggle('disabled', !hasCustom);
    customBtn.setAttribute('aria-disabled', hasCustom ? 'false' : 'true');
    customBtn.setAttribute('aria-pressed', state.theme.preset === 'custom' ? 'true' : 'false');
    const label = customBtn.querySelector('[data-theme-custom-label]');
    if(label) label.textContent = hasCustom ? t('theme.custom') : t('theme.customEmpty');
  }
}

function saveCustomThemeFromState(){
  const data = {
    wallpaper: state.wallpaper,
    titlebar: state.theme.titlebar,
    bliss98Accent: state.settings.bliss98Accent || 'classic',
    darkMode: state.settings.darkMode,
    scanlines: state.settings.scanlines,
    retroGlow: state.settings.retroGlow,
    palette: state.theme.palette || 'default'
  };
  saveCustomTheme(data);
  updateThemeThumbs();
}

function applyCustomTheme(){
  const data = loadCustomTheme();
  if(!data) return;
  themeApplying = true;
  state.theme.preset = 'custom';
  state.theme.palette = data.palette || 'default';
  saveThemePreset();
  applyThemePalette();
  setDarkMode(!!data.darkMode, true);
  applyWallpaper(data.wallpaper || WALLPAPERS[0].id);
  state.settings.bliss98Accent = data.bliss98Accent || loadBliss98Accent();
  saveBliss98Accent();
  setTitlebarTheme(data.titlebar || 'defaultBlue', true);
  state.settings.scanlines = !!data.scanlines;
  applyScanlines();
  state.settings.retroGlow = !!data.retroGlow;
  applyRetroGlow();
  themeApplying = false;
  updateThemeButtons();
  updateThemeThumbs();
  renderCtxMenu();
}

function applyMusicState(winEl){
  const win = winEl || document.getElementById('win_music');
  if(!win) return;
  const grid = win.querySelector('.music-grid');
  if(!grid) return;
  grid.classList.toggle('music-small', state.music.tileSize === 'small');
  win.classList.toggle('music-hide-icons', !state.music.showIcons);
  grid.querySelectorAll('[data-music-id]').forEach(card => {
    const id = card.dataset.musicId;
    card.classList.toggle('selected', state.music.selected.has(id));
  });
}

function applyMediaplayerState(winEl){
  const win = winEl || document.getElementById('win_mediaplayer');
  if(!win) return;
  win.classList.add('mp-app-window');
  win.classList.toggle('mp-mobile-player', !!state.isMobile);
  const hasList = !!win.querySelector('#mpList');
  if(hasList){
    win.classList.toggle('mp-hide-list', !state.mediaplayer.showPlaylist);
  }
  win.classList.toggle('mp-compact', state.mediaplayer.compact);
}

function applyDievState(winEl){
  const win = winEl || document.getElementById('win_diev');
  if(!win) return;
  win.classList.toggle('diev-small', state.diev.textSize === 'small');
  win.classList.toggle('diev-large', state.diev.textSize === 'large');
  win.classList.toggle('diev-contrast', state.diev.highContrast);
}

function applyArtState(winEl){
  const win = winEl || document.getElementById('win_art');
  if(!win) return;
  win.classList.toggle('art-zoom-50', state.art.zoom === 50);
  win.classList.toggle('art-zoom-100', state.art.zoom === 100);
  win.classList.toggle('art-zoom-200', state.art.zoom === 200);
}

function isAppAvailableInCurrentTheme(appOrId){
  const app = typeof appOrId === 'string' ? APPS.find(item => item.id === appOrId) : appOrId;
  if(!app) return false;
  return !app.onlyTheme || getCurrentOsThemeChoice() === app.onlyTheme;
}

function getAppById(id){
  return APPS.find(a => a.id === id) || null;
}

function getVirtualIconById(id){
  const app = getAppById(id);
  return app?.category === 'game' ? { ...app, showOnDesktop:false } : null;
}

function openAppFromDesktopIcon(appId, iconEl, { skipGameDispatch=false }={}){
  if(!state.animations || !state.settings.appOpenAnim || !iconEl || document.body.matches('[data-theme="blissos"][data-blissos-style="aqua"]')){
    return openApp(appId, { skipGameDispatch, sourceEl: iconEl || null });
  }
  cancelAppOpenAnimation({ revealPending: true });
  const winEl = openApp(appId, { deferReveal: true, skipAnimOpen: true, skipGameDispatch, sourceEl: iconEl });
  if(!winEl){
    return openApp(appId, { skipGameDispatch });
  }
  let finished = false;
  const finalize = ()=>{
    if(finished) return;
    finished = true;
    revealWindow(appId, { skipAnim: true });
    focusWindowAndRefreshTaskbar(appId);
  };
  const timeoutId = window.setTimeout(finalize, 900);
  waitForSmartFitCompletion(appId).then(targetRect => {
    if(finished) return;
    window.clearTimeout(timeoutId);
    if(!targetRect){
      finalize();
      return;
    }
    animateAppOpenFromIcon(iconEl, targetRect, finalize, appId);
  }).catch(finalize);
  return winEl;
}

function openIconById(id, opts = {}){
  const sourceEl = opts.sourceEl || null;
  const isDesktopIcon = !!(opts.fromDesktop && sourceEl && sourceEl.closest && sourceEl.closest('#iconGrid'));
  let fsItem = getFsItem(id);
  if(!fsItem && !getGameById(id)) fsItem = ensureFsItemForApp(id, { save: false }) || fsItem;
  if(id === 'trash'){
    if(state.windows.has('trash')) closeApp('trash');
    openSeekerSection('trash', { sourceEl });
    return;
  }
  if(fsItem && fsItem.type === 'game-shortcut'){
    const gameId = fsItem.gameId;
    if(!gameId || !getGameById(gameId)) showMessage('games.unavailable.title', 'games.unavailable.body');
    else openGameFromHub(gameId, { sourceEl, fromDesktop:isDesktopIcon });
    return;
  }
  if(getGameById(id)){
    openGameFromHub(id, { sourceEl, fromDesktop:isDesktopIcon });
    return;
  }
  if(fsItem?.type === 'virtual' && !getAppById(fsItem.appId || fsItem.id) && !getVirtualIconById(fsItem.appId || fsItem.id)){
    showMessage('games.unavailable.title', 'games.unavailable.body');
    return;
  }
  if(fsItem && fsItem.type === 'folder'){
    openFolderWindow(id, { sourceEl, fromDesktop: isDesktopIcon });
    return;
  }
  if(fsItem && fsItem.type === 'txt'){
    openTxtFileWindow(id, { sourceEl, fromDesktop: isDesktopIcon });
    return;
  }
  if(isDesktopIcon && !state.windows.has(id)){
    openAppFromDesktopIcon(id, sourceEl);
    return;
  }
  openApp(id, { sourceEl });
}

let fsIdCounter = 0;

function generateFsId(prefix){
  fsIdCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${fsIdCounter.toString(36)}`;
}

function getFsItemLabel(item){
  if(!item) return '';
  if(item.type === 'game-shortcut') return getGameNameForSort(item.gameId);
  if(item.type === 'app'){
    const app = getAppById(item.appId || item.id);
    return app ? getIconLabel(app) : (item.name || item.id);
  }
  if(item.type === 'virtual'){
    const virtual = getVirtualIconById(item.appId || item.id);
    const app = getAppById(item.appId || item.id);
    return virtual ? t(virtual.titleKey) : (app ? getIconLabel(app) : (item.name || item.id));
  }
  return item.name || item.id;
}

function isInFolder(id){
  const item = getFsItem(id);
  return !!(item && item.parentId);
}

function isDesktopVisibleItem(item){
  if(!item || item.parentId != null) return false;
  if(item.id === 'trash' && getCurrentOsThemeChoice() === 'blissaqua') return false;
  if(item.id !== 'trash' && state.trash.has(item.id)) return false;
  if(item.type === 'game-shortcut') return item.hiddenByDefault !== true;
  if(item.type === 'app'){
    const app = getAppById(item.appId || item.id);
    return !!app && app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app);
  }
  if(item.type === 'virtual'){
    const app = getAppById(item.appId || item.id);
    if(app?.category === 'game') return false;
    const virtual = getVirtualIconById(item.appId || item.id);
    if(virtual?.showOnDesktop === false) return false;
    return !!virtual;
  }
  return true;
}

function getSiblingNames(parentId, excludeId){
  const lower = new Set();
  getFsChildren(parentId).forEach(it => {
    if(excludeId && it.id === excludeId) return;
    lower.add(String(getFsItemLabel(it)).toLowerCase());
  });
  return lower;
}

function makeUniqueName(parentId, baseName, ext, excludeId){
  const suffix = ext ? `.${ext}` : '';
  const root = ext && baseName.toLowerCase().endsWith(suffix)
    ? baseName.slice(0, -suffix.length)
    : baseName;
  const taken = getSiblingNames(parentId, excludeId);
  const baseFull = `${root}${suffix}`;
  if(!taken.has(baseFull.toLowerCase())) return baseFull;
  let i = 2;
  while(i < 1000){
    const candidate = `${root} (${i})${suffix}`;
    if(!taken.has(candidate.toLowerCase())) return candidate;
    i += 1;
  }
  return `${root}-${Date.now()}${suffix}`;
}

function clampIconPosToSize(x, y, width, height){
  const maxX = Math.max(0, Math.floor(width - ICON_SIZE.w - 6));
  const maxY = Math.max(0, Math.floor(height - ICON_SIZE.h - 6));
  return {
    x: clamp(Math.floor(x), 0, maxX),
    y: clamp(Math.floor(y), 0, maxY),
  };
}

function getDesktopPosFromClient(clientX, clientY){
  const area = $('#desktopArea').getBoundingClientRect();
  const localX = clientX - area.left - (ICON_SIZE.w / 2);
  const localY = clientY - area.top - (ICON_SIZE.h / 2);
  return clampIconPos(localX, localY);
}

function getFreeIconPlacement(parentId, preferred, containerEl, excludeIds){
  const normalized = normalizeFolderNavId(parentId);
  const isDesktop = normalized == null;
  const isFolderView = !!(containerEl && containerEl.dataset && containerEl.dataset.folderView === '1');
  const metrics = (!isDesktop || isFolderView)
    ? getFolderGridMetrics(containerEl, getRenderableFsChildren(normalized), 1)
    : (containerEl ? getGridMetricsForContainer(containerEl) : getGridMetrics());
  const base = preferred || { x: 0, y: 0 };
  const bounds = isDesktop
    ? (containerEl ? containerEl.getBoundingClientRect() : $('#desktopArea').getBoundingClientRect())
    : (containerEl ? containerEl.getBoundingClientRect() : FOLDER_VIEW_FALLBACK_SIZE);
  const clamped = clampIconPosToSize(base.x, base.y, bounds.width, bounds.height);
  if(isDesktop && !isFolderView && !state.gridSnap){
    return { x: clamped.x, y: clamped.y };
  }
  const occupied = buildOccupiedFromFs(normalized, excludeIds, metrics, { visibleOnly: isDesktop });
  return placeOnFreeCell(clamped.x, clamped.y, occupied, metrics);
}

function isDescendantFolder(targetId, ancestorId){
  if(!targetId || !ancestorId) return false;
  let cur = getFsItem(targetId);
  const guard = new Set();
  while(cur && cur.parentId && !guard.has(cur.id)){
    guard.add(cur.id);
    if(cur.parentId === ancestorId) return true;
    cur = getFsItem(cur.parentId);
  }
  return false;
}

function canPlaceItemInFolder(itemId, folderId, opts = {}){
  if(!itemId) return false;
  const allowTrashed = !!opts.allowTrashed;
  if(!allowTrashed && state.trash.has(itemId)) return false;
  if(folderId == null) return true;
  const folder = getFsItem(folderId);
  if(!folder || folder.type !== 'folder') return false;
  if(state.trash.has(folderId)) return false;
  if(itemId === folderId) return false;
  const item = getFsItem(itemId) || ensureFsItemForApp(itemId, { save: false });
  if(!item) return false;
  let cur = folder;
  const guard = new Set();
  while(cur && cur.parentId && !guard.has(cur.id)){
    guard.add(cur.id);
    if(state.trash.has(cur.parentId)) return false;
    cur = getFsItem(cur.parentId);
  }
  if(item.type === 'folder' && isDescendantFolder(folderId, itemId)) return false;
  return true;
}

function canMoveItemToFolder(itemId, folderId){
  return canPlaceItemInFolder(itemId, folderId, { allowTrashed: false });
}

function moveItemToFolder(itemId, folderId, opts = {}){
  const item = getFsItem(itemId) || ensureFsItemForApp(itemId, { save: false });
  if(!item) return false;
  const targetParentId = folderId || null;
  if(item.parentId === targetParentId && !opts.force) return true;
  if(!canMoveItemToFolder(itemId, targetParentId)) return false;

  if(targetParentId !== 'games'){
    removeFromFolder('games', [itemId]);
  }

  const shouldRememberOrigin = targetParentId !== null
    && item.parentId == null
    && isCoreFsItem(itemId)
    && !Number.isFinite(item.originalDesktopX)
    && !Number.isFinite(item.originalDesktopY);

  const preferred = opts.preferredPos || { x: (item.x || 0) + 16, y: (item.y || 0) + 16 };
  const placed = getFreeIconPlacement(targetParentId, preferred, opts.containerEl, [itemId]);
  upsertFsItem({
    id: itemId,
    parentId: targetParentId,
    x: placed.x,
    y: placed.y,
    originalDesktopX: shouldRememberOrigin ? item.x : item.originalDesktopX,
    originalDesktopY: shouldRememberOrigin ? item.y : item.originalDesktopY,
    originalDesktopParent: shouldRememberOrigin ? null : item.originalDesktopParent,
  }, { save: false, syncIconPos: true, iconPosCache: opts.iconPosCache });

  if(opts.save !== false) saveDesktopFs();
  return true;
}

function addToFolder(folderId, ids){
  const folder = state.folders[folderId] || [];
  ids.forEach(id => {
    if(id === 'games' || id === 'trash') return;
    if(!folder.includes(id)) folder.push(id);
    const item = ensureFsItemForApp(id, { save: false });
    if(item && item.parentId){
      upsertFsItem({ id, parentId: null }, { save: false, syncIconPos: false });
    }
  });
  state.folders[folderId] = folder;
  saveFolders();
  saveDesktopFs();
}

function removeFromFolder(folderId, ids, opts = {}){
  const folder = state.folders[folderId] || [];
  const next = folder.filter(id => !ids.includes(id));
  state.folders[folderId] = next;
  if(opts.save !== false && next.length !== folder.length) saveFolders();
}

function getDropTargetElement(x, y, dragEls){
  if(!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const dragLayer = $('#dragLayer');
  const prevLayerPe = dragLayer ? (dragLayer.style.pointerEvents || '') : '';
  const prevEls = (dragEls || []).map(el => el.style.pointerEvents || '');
  if(dragLayer) dragLayer.style.pointerEvents = 'none';
  (dragEls || []).forEach(el => { el.style.pointerEvents = 'none'; });
  const target = document.elementFromPoint(x, y);
  (dragEls || []).forEach((el, idx) => { el.style.pointerEvents = prevEls[idx]; });
  if(dragLayer) dragLayer.style.pointerEvents = prevLayerPe;
  return target;
}

function getFolderDropTargetAt(x, y, dragEls, draggedIds, opts = {}){
  if(!dragEls || dragEls.length === 0) return null;
  const target = getDropTargetElement(x, y, dragEls);
  const folderEl = target && target.closest ? target.closest('.icon[data-item-type="folder"]') : null;
  if(!folderEl || !folderEl.dataset) return null;
  const folderId = folderEl.dataset.appId;
  if(!folderId) return null;
  const canMoveAll = (draggedIds || []).every(id => canPlaceItemInFolder(id, folderId, { allowTrashed: !!opts.allowTrashed }));
  return canMoveAll ? { id: folderId, el: folderEl } : null;
}

function normalizeDraggedFsIds(ids){
  const out = [];
  const seen = new Set();
  (ids || []).forEach(id => {
    if(!id || id === 'trash' || seen.has(id)) return;
    const item = getFsItem(id) || ensureFsItemForApp(id, { save: false });
    if(!item) return;
    seen.add(id);
    out.push(id);
  });
  return out;
}

function moveDraggedItemsToFolderTarget(ids, folderId, opts = {}){
  const filtered = normalizeDraggedFsIds(ids);
  if(!filtered.length) return false;
  const iconPosCache = opts.iconPosCache || loadIconPositions();
  const basePreferred = opts.preferredPos || null;
  let movedAny = false;
  let restoredAny = false;
  filtered.forEach((id, idx) => {
    if(!canPlaceItemInFolder(id, folderId, { allowTrashed: true })) return;
    const wasTrashed = state.trash.has(id);
    const trashedItem = getFsItem(id);
    if(wasTrashed){
      state.trash.delete(id);
      restoredAny = true;
    }
    const preferred = wasTrashed && folderId == null && trashedItem?.type === 'game-shortcut'
      ? { x: trashedItem.x || 0, y: trashedItem.y || 0 }
      : basePreferred
      ? {
          x: Math.max(0, Math.floor(basePreferred.x + (idx * 16))),
          y: Math.max(0, Math.floor(basePreferred.y + (idx * 14))),
        }
      : { x: 16 + (idx * 16), y: 16 + (idx * 14) };
    if(moveItemToFolder(id, folderId, {
      force: true,
      save: false,
      iconPosCache,
      preferredPos: preferred,
      containerEl: opts.containerEl || null,
    })){
      movedAny = true;
    }
  });
  if(restoredAny){
    playSfx('trashRestore');
    saveTrash();
  }
  if(movedAny){
    saveIconPositions(iconPosCache);
    saveDesktopFs();
  }
  if(restoredAny || movedAny){
    renderIcons();
    refreshOpenFolderWindows();
    renderTrashWindow();
    updateTrashIconUI();
  }
  return restoredAny || movedAny;
}

function seekerSectionAcceptsDrag(sectionId){
  const section = normalizeSeekerSection(sectionId);
  return section === 'trash' || !!getSeekerFolderIdFromSection(section);
}

function clearSeekerDropPreview(){
  const win = document.getElementById('win_seeker');
  if(!win) return;
  win.querySelectorAll('.seeker-drop-target').forEach(el => el.classList.remove('seeker-drop-target'));
}

function setSeekerDropPreview(target){
  clearSeekerDropPreview();
  if(!target || !target.el) return;
  target.el.classList.add('seeker-drop-target');
}

function getSeekerDropTargetAt(x, y, dragEls, draggedIds){
  const ids = normalizeDraggedFsIds(draggedIds);
  if(!ids.length || !dragEls || dragEls.length === 0) return null;
  const target = getDropTargetElement(x, y, dragEls);
  if(!target || !target.closest) return null;
  const win = target.closest('#win_seeker');
  if(!win || win.classList.contains('hidden')) return null;
  const shell = win.querySelector('[data-seeker-shell="1"]');
  if(!shell) return null;
  const section = normalizeSeekerSection(ensureSeekerState().section || 'desktop');

  const trashSideItem = target.closest('.seeker-side-item[data-seeker-open="trash"]');
  if(trashSideItem){
    return { kind: 'trash', section, shell, el: trashSideItem };
  }

  if(!seekerSectionAcceptsDrag(section)) return null;

  if(section === 'trash'){
    const main = shell.querySelector('.seeker-main');
    if(main && (main.contains(target) || target === main)){
      return { kind: 'trash', section, shell, el: main };
    }
    return null;
  }

  const currentFolderId = getSeekerFolderIdFromSection(section);
  if(!currentFolderId) return null;

  const itemEl = target.closest('[data-seeker-item]');
  if(itemEl && shell.contains(itemEl)){
    const key = itemEl.dataset ? itemEl.dataset.seekerItem : '';
    const items = Array.isArray(shell._seekerItems) ? shell._seekerItems : [];
    const entry = items.find(it => it.key === key);
    if(entry && entry.kind === 'folder'){
      const canAll = ids.every(id => canPlaceItemInFolder(id, entry.id, { allowTrashed: true }));
      if(canAll){
        return { kind: 'folder', folderId: entry.id, section, shell, el: itemEl };
      }
    }
  }

  const itemsHost = shell.querySelector('[data-seeker-items="1"]');
  if(itemsHost && (itemsHost.contains(target) || target.closest('.seeker-main'))){
    const canAll = ids.every(id => canPlaceItemInFolder(id, currentFolderId, { allowTrashed: true }));
    if(canAll){
      return { kind: 'folder', folderId: currentFolderId, section, shell, el: itemsHost };
    }
  }

  return null;
}

function getRelativeIconPosFromClient(containerEl, clientX, clientY){
  if(!containerEl) return { x: 0, y: 0 };
  const rect = containerEl.getBoundingClientRect();
  const localX = clientX - rect.left - (ICON_SIZE.w / 2);
  const localY = clientY - rect.top - (ICON_SIZE.h / 2);
  return clampIconPosToSize(localX, localY, rect.width, rect.height);
}

const DESKTOP_NAV_ID = 'desktop';

function normalizeFolderNavId(navId){
  if(navId == null || navId === '' || navId === DESKTOP_NAV_ID) return null;
  return navId;
}

function getTxtWindowId(txtId){
  return `txt_${txtId}`;
}

function isTxtWindowId(winId){
  return typeof winId === 'string' && winId.startsWith('txt_');
}

function getTxtIdFromWindowId(winId){
  return isTxtWindowId(winId) ? winId.slice(4) : null;
}

function resolveFolderContainer(parentId, containerEl){
  const normalized = normalizeFolderNavId(parentId);
  if(normalized == null) return containerEl || null;
  return containerEl || null;
}

function resolvePreferredPos(parentId, opts, containerEl){
  const hasPoint = Number.isFinite(opts.clientX) && Number.isFinite(opts.clientY);
  if(!hasPoint) return opts.preferredPos || null;
  const normalized = normalizeFolderNavId(parentId);
  if(normalized == null){
    if(containerEl) return getRelativeIconPosFromClient(containerEl, opts.clientX, opts.clientY);
    return getDesktopPosFromClient(opts.clientX, opts.clientY);
  }
  if(containerEl) return getRelativeIconPosFromClient(containerEl, opts.clientX, opts.clientY);
  return opts.preferredPos || null;
}

function refreshOpenFolderWindows(){
  refreshOpenSeekerWindows();
}

function refreshOpenTxtWindows(txtId){
  state.windows.forEach(w => {
    if(!w || w.kind !== 'txt') return;
    if(txtId && w.txtId !== txtId) return;
    renderTxtFileWindow(w.id);
  });
}

function createTxtFile(opts = {}){
  const parentId = opts.parentId || null;
  if(parentId){
    const parent = getFsItem(parentId);
    if(!parent || parent.type !== 'folder' || state.trash.has(parentId)) return null;
  }
  const containerEl = resolveFolderContainer(parentId, opts.containerEl);
  const baseName = t('fs.newTextFileName');
  const name = makeUniqueName(parentId, baseName, 'txt');
  const preferred = resolvePreferredPos(parentId, opts, containerEl);
  const placed = getFreeIconPlacement(parentId, preferred, containerEl);
  const id = generateFsId('txt');
  const item = {
    id,
    type: 'txt',
    name,
    parentId,
    x: placed.x,
    y: placed.y,
    content: '',
    iconFile: './assets/themes/bliss98/icons/txt.png',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  upsertFsItem(item, { save: false, syncIconPos: false });
  saveDesktopFs();
  renderIcons();
  refreshOpenFolderWindows();
  if(parentId == null){
    selectIcon(id, $('#iconGrid'));
    if(opts.renameOnCreate === true){
      startDesktopIconRename(id, name, (value, label)=>commitDesktopFsRename(item, value, label), {
        selectLength:name.replace(/\.txt$/i, '').length,
      });
    }
  } else if(containerEl){
    selectIcon(id, containerEl);
  }
  return item;
}

function createFolder(opts = {}){
  const parentId = opts.parentId || null;
  if(parentId){
    const parent = getFsItem(parentId);
    if(!parent || parent.type !== 'folder' || state.trash.has(parentId)) return null;
  }
  const containerEl = resolveFolderContainer(parentId, opts.containerEl);
  const baseName = t('fs.newFolderName');
  const name = makeUniqueName(parentId, baseName);
  const preferred = resolvePreferredPos(parentId, opts, containerEl);
  const placed = getFreeIconPlacement(parentId, preferred, containerEl);
  const id = generateFsId('folder');
  const item = {
    id,
    type: 'folder',
    name,
    parentId,
    x: placed.x,
    y: placed.y,
    iconFile: './assets/themes/bliss98/icons/folder.png',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  upsertFsItem(item, { save: false, syncIconPos: false });
  saveDesktopFs();
  renderIcons();
  refreshOpenFolderWindows();
  if(parentId == null){
    selectIcon(id, $('#iconGrid'));
    if(opts.renameOnCreate === true){
      startDesktopIconRename(id, name, (value, label)=>commitDesktopFsRename(item, value, label));
    }
  } else if(containerEl){
    selectIcon(id, containerEl);
  }
  return item;
}

function duplicateTxtFile(txtId, opts = {}){
  const original = getFsItem(txtId);
  if(!original || original.type !== 'txt') return null;
  let parentId = original.parentId || null;
  if(parentId){
    const parent = getFsItem(parentId);
    if(!parent || parent.type !== 'folder' || state.trash.has(parentId)) parentId = null;
  }
  const containerEl = resolveFolderContainer(parentId, opts.containerEl);
  const base = original.name.replace(/\.txt$/i, '');
  const copyBase = `${base} ${t('fs.copySuffix')}`.trim();
  const name = makeUniqueName(parentId, copyBase, 'txt');
  const preferred = opts.preferredPos || { x: (original.x || 0) + 16, y: (original.y || 0) + 16 };
  const placed = getFreeIconPlacement(parentId, preferred, containerEl);
  const id = generateFsId('txt');
  const item = {
    ...original,
    id,
    name,
    parentId,
    x: placed.x,
    y: placed.y,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  upsertFsItem(item, { save: false, syncIconPos: false });
  saveDesktopFs();
  renderIcons();
  refreshOpenFolderWindows();
  return item;
}

function setWindowTitle(winId, title){
  const w = state.windows.get(winId);
  const titleChanged = !w || w.title !== title;
  if(w) w.title = title;
  const winEl = document.getElementById(`win_${winId}`);
  if(winEl){
    const strong = winEl.querySelector('.title-left strong');
    if(strong && titleChanged) strong.textContent = title;
    const iconHost = winEl.querySelector('[data-win-title-icon="1"]');
    if(iconHost && w){
      iconHost.innerHTML = getThemedIconHtml(w, title, 16);
    }
  }
  if(titleChanged) renderTaskButtons();
  if(state.activeWindowId === winId) updateBlissOSActiveApp();
}

function openFolderWindow(folderId, opts = {}){
  const folder = getFsItem(folderId);
  if(!folder || folder.type !== 'folder' || state.trash.has(folderId)) return null;
  let navId = opts.navId || folderId;
  if(navId === DESKTOP_NAV_ID) navId = folderId;
  const navItem = getFsItem(navId);
  const targetFolderId = (navItem && navItem.type === 'folder' && !state.trash.has(navItem.id))
    ? navItem.id
    : folderId;
  const seekerWasOpen = state.windows.has('seeker');
  rememberSeekerRecent({ kind:'folder', id:targetFolderId }, { refresh: false });
  const winEl = openSeekerSection(getSeekerSectionForFolderId(targetFolderId), { sourceEl: opts.sourceEl || null });
  if(seekerWasOpen) playSfx('fileOpen');
  return winEl;
}

function openTxtFileWindow(txtId, opts = {}){
  const item = getFsItem(txtId);
  if(!item || item.type !== 'txt' || state.trash.has(txtId)) return null;
  rememberSeekerRecent({ kind:'txt', id:txtId });
  playSfx('fileOpen');
  const winId = getTxtWindowId(txtId);

  if(state.windows.has(winId)){
    const w = state.windows.get(winId);
    w.minimized = false;
    const el = document.getElementById(`win_${winId}`);
    if(el){
      el.classList.remove('hidden');
      renderTxtFileWindow(winId);
    }
    focusWindowAndRefreshTaskbar(winId);
    return el;
  }

  const area = $('#desktopArea').getBoundingClientRect();
  const rect = normalizeWindowRect(defaultWindowRect(), area, 16);
  const wstate = {
    id: winId,
    title: item.name,
    icon: 'file',
    iconFile: './assets/themes/bliss98/icons/txt.png',
    minimized: false,
    fit: false,
    prevRect: null,
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    z: ++state.zTop,
    savedRect: false,
    userSized: false,
    autoFitObserver: null,
    lastFitKey: '',
    lastFitW: 0,
    lastFitH: 0,
    fitCache: null,
    lastSmartFit: null,
    mediaplayerFixed: false,
    deferReveal: false,
    skipAnimOpen: false,
    animationOriginEl: opts.sourceEl || null,
    animationOriginKind: opts.sourceEl && opts.sourceEl.closest('#blissosDock') ? 'dock' : opts.sourceEl && opts.sourceEl.closest('#taskQuickLaunch') ? 'quicklaunch' : 'desktop',
    animationOriginRect: opts.sourceEl ? opts.sourceEl.getBoundingClientRect() : null,
    smartFitPromise: Promise.resolve(getWindowRectFromState({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })),
    kind: 'txt',
    txtId,
    txtDirty: false,
    txtSaveTimer: null,
    contentHTML: () => `
      <div class="txt-shell" data-txt-shell="1">
        <div class="txt-toolbar">
          <button class="btn bevel" type="button" data-txt-action="new" data-i18n="menu.txt.new">${t('menu.txt.new')}</button>
          <button class="btn bevel" type="button" data-txt-action="save" data-i18n="menu.txt.save">${t('menu.txt.save')}</button>
          <button class="btn bevel" type="button" data-txt-action="duplicate" data-i18n="menu.txt.duplicate">${t('menu.txt.duplicate')}</button>
        </div>
        <textarea class="txt-editor bevel-in" data-txt-editor="1" spellcheck="false"></textarea>
      </div>
    `,
  };
  state.windows.set(winId, wstate);
  createWindowElement(wstate);
  const winEl = document.getElementById(`win_${winId}`);
  focusWindowAndRefreshTaskbar(winId);
  return winEl;
}

function getRenderableFsChildren(parentId){
  return getFsChildren(parentId).filter(item => {
    if(item.type === 'app') return !!getAppById(item.appId || item.id);
    if(item.type === 'virtual'){
      const legacyAppId = item.appId || item.id;
      return !!getVirtualIconById(legacyAppId) || !getAppById(legacyAppId);
    }
    return true;
  });
}

function saveTxtFileContent(txtId, content){
  const item = getFsItem(txtId);
  if(!item || item.type !== 'txt') return false;
  upsertFsItem({ id: txtId, content }, { save: false, syncIconPos: false });
  saveDesktopFs();
  return true;
}

function scheduleTxtAutosave(winId, content){
  const wstate = state.windows.get(winId);
  if(!wstate || wstate.kind !== 'txt') return;
  if(wstate.txtSaveTimer) clearTimeout(wstate.txtSaveTimer);
  wstate.txtSaveTimer = setTimeout(()=>{
    saveTxtFileContent(wstate.txtId, content);
    wstate.txtDirty = false;
    wstate.txtSaveTimer = null;
  }, 600);
}

function handleTxtAction(winId, action){
  const wstate = state.windows.get(winId);
  if(!wstate || wstate.kind !== 'txt') return;
  const item = getFsItem(wstate.txtId);
  if(!item) return;
  const winEl = document.getElementById(`win_${winId}`);
  if(!winEl) return;
  const textarea = winEl.querySelector('[data-txt-editor="1"]');
  const parentId = item.parentId || null;
  const containerEl = resolveFolderContainer(parentId, null);

  if(action === 'new'){
    const created = createTxtFile({ parentId, containerEl });
    if(created) openTxtFileWindow(created.id);
    return;
  }
  if(action === 'duplicate'){
    const dup = duplicateTxtFile(item.id, { containerEl });
    if(dup) openTxtFileWindow(dup.id);
    return;
  }
  if(action === 'save' && textarea){
    if(wstate.txtSaveTimer) clearTimeout(wstate.txtSaveTimer);
    wstate.txtSaveTimer = null;
    saveTxtFileContent(item.id, textarea.value);
    wstate.txtDirty = false;
  }
}

function renderTxtFileWindow(winId){
  const wstate = state.windows.get(winId);
  if(!wstate || wstate.kind !== 'txt') return;
  const item = getFsItem(wstate.txtId);
  if(!item){
    closeApp(winId);
    return;
  }
  if(wstate.title !== item.name){
    setWindowTitle(winId, item.name);
  }
  const winEl = document.getElementById(`win_${winId}`);
  if(!winEl) return;
  const content = winEl.querySelector('.content');
  if(!content) return;
  let shell = content.querySelector('[data-txt-shell="1"]');
  if(!shell){
    content.innerHTML = wstate.contentHTML ? wstate.contentHTML() : '';
    shell = content.querySelector('[data-txt-shell="1"]');
  }
  if(!shell) return;
  const textarea = shell.querySelector('[data-txt-editor="1"]');
  if(!textarea) return;
  const value = item.content || '';
  if(textarea.value !== value) textarea.value = value;

  if(!shell.dataset.bound){
    shell.addEventListener('click', (e)=>{
      const target = getEventTargetEl(e);
      const btn = target && target.closest ? target.closest('[data-txt-action]') : null;
      if(btn && btn.dataset){
        e.preventDefault();
        e.stopPropagation();
        handleTxtAction(winId, btn.dataset.txtAction);
      }
    });
    textarea.addEventListener('input', ()=>{
      wstate.txtDirty = true;
      scheduleTxtAutosave(winId, textarea.value);
    });
    textarea.addEventListener('blur', ()=>{
      if(wstate.txtDirty) handleTxtAction(winId, 'save');
    });
    shell.dataset.bound = '1';
  }

  smartFitWindow(winEl, 'tabChange');
}

function isOverTrashWindow(x, y){
  const win = document.getElementById('win_trash');
  if(!win || win.classList.contains('hidden')) return false;
  const content = win.querySelector('.content');
  if(!content) return false;
  const r = content.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function isOverGamesWindow(x, y){
  const win = document.getElementById('win_games');
  if(!win || win.classList.contains('hidden')) return false;
  if(state.games.view !== 'list') return false;
  const content = win.querySelector('.content');
  if(!content) return false;
  const r = content.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

function isOverDesktopArea(x, y){
  const area = $('#desktopArea').getBoundingClientRect();
  return x >= area.left && x <= area.right && y >= area.top && y <= area.bottom;
}

function setIconPosition(id, x, y){
  const item = getFsItem(id) || ensureFsItemForApp(id, { save: false });
  if(!item) return;
  const saved = loadIconPositions();
  let nx = x;
  let ny = y;
  if(state.gridSnap){
    const snapped = snapToGrid(nx, ny);
    nx = snapped.x;
    ny = snapped.y;
  }
  let placed;
  if(state.gridSnap){
    const metrics = getGridMetrics();
    const occupied = buildOccupiedFromFs(null, [id], metrics, { visibleOnly: true });
    placed = placeOnFreeCell(nx, ny, occupied, metrics);
  } else {
    const clamped = clampIconPos(nx, ny);
    placed = { x: clamped.x, y: clamped.y };
  }
  upsertFsItem({ id, parentId: null, x: placed.x, y: placed.y }, { save: false, syncIconPos: true, iconPosCache: saved });
  saveIconPositions(saved);
  saveDesktopFs();
}

function makeGameItemDraggable(itemEl, id){
  let down = false;
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let ghost = null;
  const dragLayer = $('#dragLayer');

  const onPointerDown = (e)=>{
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    down = true;
    dragging = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    itemEl.setPointerCapture(pointerId);
    itemEl.addEventListener('pointermove', onPointerMove);
    itemEl.addEventListener('pointerup', onPointerUp);
    itemEl.addEventListener('pointercancel', onPointerUp);
  };

  const onPointerMove = (e)=>{
    if(!down) return;
    if(pointerId !== null && e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if(!dragging && (Math.abs(dx) + Math.abs(dy) > 4)){
      dragging = true;
      if(dragLayer){
        dragLayer.classList.add('active');
        ghost = itemEl.cloneNode(true);
        ghost.classList.add('games-drag-ghost');
        if(state.games.bigIcons && state.games.layout === 'grid') ghost.classList.add('big');
        dragLayer.appendChild(ghost);
      }
    }
    if(!dragging || !ghost) return;
    const area = $('#desktopArea').getBoundingClientRect();
    ghost.style.left = (e.clientX - area.left - 20) + 'px';
    ghost.style.top = (e.clientY - area.top - 20) + 'px';
  };

  const onPointerUp = (e)=>{
    if(pointerId !== null && e.pointerId !== pointerId) return;
    down = false;
    try{ itemEl.releasePointerCapture(e.pointerId); } catch {}
    itemEl.removeEventListener('pointermove', onPointerMove);
    itemEl.removeEventListener('pointerup', onPointerUp);
    itemEl.removeEventListener('pointercancel', onPointerUp);

    if(ghost && dragLayer){
      ghost.remove();
      dragLayer.classList.remove('active');
      ghost = null;
    }

    if(dragging){
      itemEl.dataset.dragged = '1';
      window.setTimeout(()=>{ delete itemEl.dataset.dragged; }, 0);
      const dragEls = [itemEl];
      const iconPosCache = loadIconPositions();
      const topTarget = getDropTargetElement(e.clientX, e.clientY, dragEls);
      const overWindow = topTarget && topTarget.closest ? topTarget.closest('.window') : null;

      if(isOverTrashWindow(e.clientX, e.clientY) || isOverTrash(e.clientX, e.clientY)){
        // Games remain in the Games hub; dragging a card to the trash does not delete it.
      } else if(!isOverGamesWindow(e.clientX, e.clientY)){
        const folderTarget = getFolderDropTargetAt(e.clientX, e.clientY, dragEls, [id]);
        if(folderTarget){
          removeFromFolder('games', [id]);
          moveItemToFolder(id, folderTarget.id, { force: true, save: false, iconPosCache, preferredPos: { x: 0, y: 0 } });
          saveIconPositions(iconPosCache);
          saveDesktopFs();
          renderIcons();
          refreshOpenFolderWindows();
          renderGamesWindow();
        } else if(isOverDesktopArea(e.clientX, e.clientY) && !overWindow){
          const preferred = getDesktopPosFromClient(e.clientX, e.clientY);
          const shortcutId = `game-shortcut-${id}`;
          const iconSrc = itemEl.querySelector('img')?.getAttribute('src') || '';
          const placed = getFreeIconPlacement(null, preferred, null, [shortcutId]);
          upsertFsItem({
            id: shortcutId,
            type: 'game-shortcut',
            gameId: id,
            name: getGameNameForSort(id),
            iconFile: iconSrc,
            parentId: null,
            hiddenByDefault:false,
            x: placed.x,
            y: placed.y,
          }, { save: false, syncIconPos: false });
          saveDesktopFs();
          renderIcons();
        }
      }
    }

    dragging = false;
    pointerId = null;
  };

  itemEl.addEventListener('pointerdown', onPointerDown);
}

const VIDEO_DEFAULT_THUMB = './assets/themes/bliss98/icons/videos.png';
const VIDEO_THUMBS = new Map();

const LOCAL_VIDEOS = [
  {
    id: 'feb-22',
    src: './assets/media/videos/feb.22.mp4',
    title: 'FEB.22',
    meta: 'MP4',
    thumbTime: 1.2,
  },
  {
    id: 'bliss4life',
    src: './assets/media/videos/bliss4life.mp4',
    title: 'bliss4life',
    meta: 'MP4',
    thumbTime: 1.2,
  }
];

function getVideoTitleFromSrc(src){
  const file = String(src || '').split('/').pop() || '';
  return file.replace(/\.[^.]+$/, '');
}

function getLocalVideos(){
  return LOCAL_VIDEOS.map((item, index) => {
    const id = item.id || `local-video-${index + 1}`;
    return {
      id,
      src: item.src || '',
      thumb: VIDEO_THUMBS.get(id) || item.thumb || VIDEO_DEFAULT_THUMB,
      title: item.title || getVideoTitleFromSrc(item.src),
      meta: item.meta || '',
      thumbTime: Number.isFinite(item.thumbTime) ? item.thumbTime : 1.2,
    };
  }).filter(item => item.src);
}

function captureVideoThumbnail(src, seekTime = 1.2){
  return new Promise(resolve => {
    const video = document.createElement('video');
    let done = false;
    let timeoutId = null;

    const onError = ()=> finish('');
    const onSeeked = ()=> drawFrame();

    function cleanup(){
      if(timeoutId) clearTimeout(timeoutId);
      video.removeEventListener('error', onError);
      video.removeEventListener('seeked', onSeeked);
      try{ video.pause(); } catch {}
      try{
        video.removeAttribute('src');
        video.load();
      } catch {}
    }

    function finish(value){
      if(done) return;
      done = true;
      cleanup();
      resolve(value || '');
    }

    function drawFrame(){
      try{
        const width = video.videoWidth || 320;
        const height = video.videoHeight || 180;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if(!ctx){
          finish('');
          return;
        }
        ctx.drawImage(video, 0, 0, width, height);
        finish(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        finish('');
      }
    }

    function onLoadedData(){
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      if(duration <= 0.05){
        drawFrame();
        return;
      }
      const target = Math.min(Math.max(seekTime, 0), Math.max(duration - 0.05, 0));
      if(target <= 0.01){
        drawFrame();
        return;
      }
      video.addEventListener('seeked', onSeeked, { once:true });
      try{
        video.currentTime = target;
      } catch {
        drawFrame();
      }
    }

    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    timeoutId = setTimeout(()=>finish(''), 8000);
    video.addEventListener('error', onError, { once:true });
    video.addEventListener('loadeddata', onLoadedData, { once:true });
    video.src = src;
    video.load();
  });
}

function generateLocalVideoThumbnails(items){
  if(state && state.isMobile) return;
  const pending = (items || []).filter(item => item && item.id && item.src && !VIDEO_THUMBS.has(item.id));
  if(!pending.length) return;
  pending.forEach(item => {
    captureVideoThumbnail(item.src, item.thumbTime).then(thumb => {
      if(!thumb) return;
      VIDEO_THUMBS.set(item.id, thumb);
      const stateItem = (state.videos.items || []).find(v => v.id === item.id);
      if(!stateItem) return;
      stateItem.thumb = thumb;
      const cardPlayer = document.querySelector(`#win_videos [data-video-card="${item.id}"] .videos-card-player`);
      if(cardPlayer) cardPlayer.poster = thumb;
    });
  });
}

function renderVideosList(winEl, items){
  const win = winEl || document.getElementById('win_videos');
  if(!win) return;
  const list = win.querySelector('#videosList');
  if(!list) return;
  if(!items || items.length === 0){
    list.innerHTML = '';
    return;
  }
  list.innerHTML = items.map(it => {
    const meta = it.meta || '';
    const poster = it.thumb ? ` poster="${escapeHTML(it.thumb)}"` : '';
    return `
      <article class="videos-item bevel-in" data-video-card="${it.id}">
        <video class="videos-thumb videos-card-player pixel" src="${it.src}" controls playsinline webkit-playsinline preload="none"${poster}></video>
        <div class="videos-meta">
          <div class="videos-title">${escapeHTML(it.title)}</div>
          <div class="videos-sub">${escapeHTML(meta)}</div>
        </div>
      </article>
    `;
  }).join('');
  const players = list.querySelectorAll('.videos-card-player');
  players.forEach(player => {
    player.addEventListener('play', ()=>{
      players.forEach(other => {
        if(other !== player) other.pause();
      });
    });
  });
}

function initVideosWindow(winEl){
  const win = winEl || document.getElementById('win_videos');
  if(!win) return;
  state.videos.items = getLocalVideos();
  state.videos.selectedId = state.videos.items[0]?.id || null;
  renderVideosList(win, state.videos.items);
  generateLocalVideoThumbnails(state.videos.items);
}

function ensureSeekerState(){
  if(!state.seeker || typeof state.seeker !== 'object'){
    state.seeker = {};
  }
  if(!Array.isArray(state.seeker.history)) state.seeker.history = ['desktop'];
  if(typeof state.seeker.historyIndex !== 'number') state.seeker.historyIndex = 0;
  if(!state.seeker.history[state.seeker.historyIndex]) state.seeker.history = ['desktop'];
  if(typeof state.seeker.section !== 'string') state.seeker.section = state.seeker.history[state.seeker.historyIndex] || 'desktop';
  const viewModes=['large-icons','small-icons','list','details'];
  if(state.seeker.viewModeVersion !== 2){
    if(state.seeker.view === 'list') state.seeker.view = 'details';
    else if(state.seeker.view === 'icons' || !viewModes.includes(state.seeker.view)) state.seeker.view = 'large-icons';
    state.seeker.viewModeVersion = 2;
  }else if(!viewModes.includes(state.seeker.view)){
    state.seeker.view = 'large-icons';
  }
  if(!['name','location','size','type'].includes(state.seeker.sortKey)) state.seeker.sortKey='name';
  if(state.seeker.sortDirection!=='descending') state.seeker.sortDirection='ascending';
  if(typeof state.seeker.search !== 'string') state.seeker.search = '';
  if(!Array.isArray(state.seeker.recent)) state.seeker.recent = [];
  if(!Array.isArray(state.seeker.selectedKeys)) state.seeker.selectedKeys = [];
  if(typeof state.seeker.selectedKey !== 'string') state.seeker.selectedKey = '';
  if(typeof state.seeker.lastClickKey !== 'string') state.seeker.lastClickKey = '';
  if(typeof state.seeker.lastClickTs !== 'number') state.seeker.lastClickTs = 0;
  return state.seeker;
}

function refreshOpenSeekerWindows(){
  const win = document.getElementById('win_seeker');
  if(win) renderSeekerWindow(win);
}

function rememberSeekerRecent(entry, opts = {}){
  const seeker = ensureSeekerState();
  if(!entry || !entry.kind || !entry.id) return;
  if(entry.kind === 'app' && entry.id === 'seeker') return;
  const key = `${entry.kind}:${entry.id}`;
  const list = Array.isArray(seeker.recent) ? seeker.recent.slice() : [];
  const next = list.filter(it => `${it.kind}:${it.id}` !== key);
  next.unshift({
    kind: entry.kind,
    id: entry.id,
    ts: Date.now(),
  });
  seeker.recent = next.slice(0, 40);
  if(opts.refresh !== false) refreshOpenSeekerWindows();
}

const SEEKER_FOLDER_PREFIX = 'folder:';
const SEEKER_COMPUTER_SECTION = 'device-macintosh';
const SEEKER_COMPUTER_HD_SECTION = 'computer-hd';

function getSeekerComputerLabel(){
  const user = (state.user || '').trim();
  if(!user) return t('seeker.device.macintosh');
  return `${user}'s Computer`;
}

function getSeekerSectionForFolderId(folderId){
  const folder = getFsItem(folderId);
  if(!folder || folder.type !== 'folder' || state.trash.has(folder.id)){
    return 'desktop';
  }
  return `${SEEKER_FOLDER_PREFIX}${folder.id}`;
}

function getSeekerFolderIdFromSection(sectionId){
  if(typeof sectionId !== 'string') return null;
  const token = sectionId.trim();
  if(!token || !token.startsWith(SEEKER_FOLDER_PREFIX)) return null;
  const folderId = token.slice(SEEKER_FOLDER_PREFIX.length);
  if(!folderId) return null;
  const folder = getFsItem(folderId);
  if(!folder || folder.type !== 'folder' || state.trash.has(folder.id)) return null;
  return folder.id;
}

function getSeekerSectionMeta(sectionId){
  const section = normalizeSeekerSection(sectionId || 'desktop');
  const folderId = getSeekerFolderIdFromSection(section);
  if(folderId){
    const folder = getFsItem(folderId);
    return {
      id: section,
      title: folder ? getFsItemLabel(folder) : t('seeker.section.desktop'),
      icon: getFolderIconPath(),
    };
  }
  if(section === SEEKER_COMPUTER_SECTION){
    return { id:SEEKER_COMPUTER_SECTION, title:getSeekerComputerLabel(), icon:'./assets/themes/bliss98/icons/computer.png' };
  }
  if(section === SEEKER_COMPUTER_HD_SECTION){
    return { id:SEEKER_COMPUTER_HD_SECTION, title:t('seeker.section.hd'), icon:'./assets/themes/bliss98/icons/hd.png' };
  }
  if(section === 'applications'){
    return { id:'applications', title:t('seeker.section.applications'), icon:'./assets/themes/bliss98/icons/applications.png' };
  }
  if(section === 'documents'){
    return { id:'documents', title:t('seeker.section.documents'), icon:'./assets/themes/bliss98/icons/documents.png' };
  }
  if(section === 'trash'){
    return { id:'trash', title:t('seeker.section.trash'), icon:getTrashIconFile() };
  }
  if(section === 'recent'){
    return { id:'recent', title:t('seeker.section.recent'), icon:'./assets/themes/bliss98/icons/recents.png' };
  }
  return { id:'desktop', title:t('seeker.section.desktop'), icon:'./assets/themes/bliss98/icons/desktop.png' };
}

function getSeekerSidebarIconSpec(sectionId){
  const section = normalizeSeekerSection(sectionId || 'desktop');
  if(section === SEEKER_COMPUTER_SECTION){
    return {
      id: 'seeker-device-mac',
      icon: 'app',
      iconFile: './assets/themes/bliss98/icons/computer.png',
      label: getSeekerComputerLabel(),
    };
  }
  if(section === 'desktop'){
    return {
      id: 'seeker-place-desktop',
      icon: 'app',
      iconFile: './assets/themes/bliss98/icons/desktop.png',
      label: t('seeker.section.desktop'),
    };
  }
  if(section === 'applications'){
    return {
      id: 'seeker-place-apps',
      icon: 'app',
      iconFile: './assets/themes/bliss98/icons/applications.png',
      label: t('seeker.section.applications'),
    };
  }
  if(section === 'documents'){
    return {
      id: 'seeker-place-docs',
      icon: 'file',
      iconFile: './assets/themes/bliss98/icons/documents.png',
      label: t('seeker.section.documents'),
    };
  }
  if(section === 'trash'){
    return {
      id: 'seeker-place-trash',
      icon: 'trash',
      iconFile: getTrashIconFile,
      label: t('seeker.section.trash'),
    };
  }
  if(section === 'recent'){
    return {
      id: 'seeker-place-recent',
      icon: 'settings',
      iconFile: './assets/themes/bliss98/icons/recents.png',
      label: t('seeker.section.recent'),
    };
  }
  return null;
}

function normalizeSeekerSection(sectionId){
  if(typeof sectionId !== 'string') return 'desktop';
  const token = sectionId.trim();
  if(!token) return 'desktop';
  const folderTokenId = getSeekerFolderIdFromSection(token);
  if(folderTokenId) return `${SEEKER_FOLDER_PREFIX}${folderTokenId}`;
  const plainFolder = getFsItem(token);
  if(plainFolder && plainFolder.type === 'folder' && !state.trash.has(plainFolder.id)){
    return `${SEEKER_FOLDER_PREFIX}${plainFolder.id}`;
  }
  if(
    token === SEEKER_COMPUTER_SECTION ||
    token === SEEKER_COMPUTER_HD_SECTION ||
    token === 'applications' ||
    token === 'documents' ||
    token === 'trash' ||
    token === 'recent'
  ){
    return token;
  }
  return 'desktop';
}

function getSeekerContentIconSize(){
  return state.isMobile ? 34 : 48;
}

function buildSeekerAppItem(app){
  if(!app) return null;
  const label = getIconLabel(app);
  const iconSize = getSeekerContentIconSize();
  return {
    key: `app:${app.id}`,
    kind: 'app',
    id: app.id,
    label,
    subtitle: t('seeker.section.applications'),
    iconHtml: getThemedIconHtml(app, label, iconSize),
  };
}

function buildSeekerGameItem(gameId){
  const game = getGameById(gameId);
  if(!game) return null;
  const label = getGameNameForSort(gameId);
  const iconSize = getSeekerContentIconSize();
  return {
    key: `game:${gameId}`,
    kind: 'game',
    id: gameId,
    label,
    subtitle: t('app.games'),
    iconHtml: getThemedIconHtml(game, label, iconSize),
  };
}

function buildSeekerFsItem(fsItem){
  if(!fsItem) return null;
  const label = getFsItemLabel(fsItem);
  const iconSize = getSeekerContentIconSize();
  let subtitle = '';
  if(fsItem.type === 'folder') subtitle = t('fs.newFolderName');
  if(fsItem.type === 'txt') subtitle = t('seeker.section.documents');
  if(fsItem.type === 'app') subtitle = t('seeker.section.applications');
  return {
    key: `fs:${fsItem.id}`,
    kind: fsItem.type,
    id: fsItem.id,
    label,
    subtitle,
    iconHtml: getFsIconHtml(fsItem, label, iconSize),
  };
}

function buildSeekerPoemItem(poem){
  if(!poem) return null;
  const iconSize = getSeekerContentIconSize();
  return {
    key: `poem:${poem.id}`,
    kind: 'poem',
    id: poem.id,
    label: getPoemTitle(poem),
    subtitle: t('app.poetry'),
    iconHtml: getThemedIconHtml({ id:`poem-${poem.id}`, icon:'file', iconFile:'./assets/themes/bliss98/icons/poetry2.png' }, getPoemTitle(poem), iconSize),
  };
}

function buildSeekerComputerHdItem(){
  const label = 'HD';
  const iconSize = getSeekerContentIconSize();
  return {
    key: `virtual:${SEEKER_COMPUTER_HD_SECTION}`,
    kind: 'virtual',
    id: SEEKER_COMPUTER_HD_SECTION,
    label,
    subtitle: '',
    openSection: SEEKER_COMPUTER_HD_SECTION,
    iconHtml: getThemedIconHtml({ id:'seeker-hd', icon:'folder', iconFile:'./assets/themes/bliss98/icons/hd.png' }, label, iconSize),
  };
}

function getSeekerComputerItems(){
  const hd = buildSeekerComputerHdItem();
  return hd ? [hd] : [];
}

function getSeekerDesktopItems(){
  const items = getRenderableFsChildren(null)
    .filter(isDesktopVisibleItem)
    .map(buildSeekerFsItem)
    .filter(Boolean);
  return items.sort((a, b) => a.label.localeCompare(b.label));
}

function getSeekerApplicationsItems(){
  const gameIds = getGamesHubIds();
  const apps = APPS
    .filter(app => app.id !== 'trash' && app.category !== 'game' && isAppAvailableInCurrentTheme(app))
    .map(buildSeekerAppItem)
    .filter(Boolean);
  const games = gameIds.map(buildSeekerGameItem).filter(Boolean);
  return apps.concat(games).sort((a, b) => a.label.localeCompare(b.label));
}

function getSeekerDocumentsItems(){
  const docs = Object.values(state.fs.items || {})
    .filter(item => item && item.type === 'txt' && !state.trash.has(item.id))
    .map(buildSeekerFsItem)
    .filter(Boolean);
  const poems = POEMS.map(buildSeekerPoemItem).filter(Boolean);
  return docs.concat(poems).sort((a, b) => a.label.localeCompare(b.label));
}

function buildSeekerVirtualSectionItem(section, label, iconFile){
  const iconSize = getSeekerContentIconSize();
  return {
    key: `virtual:${section}`,
    kind: 'virtual',
    id: section,
    label,
    subtitle: '',
    openSection: section,
    iconHtml: getThemedIconHtml({ id:`seeker-location-${section}`, icon:'folder', iconFile }, label, iconSize),
  };
}

function getSeekerComputerHdItems(){
  return [
    buildSeekerVirtualSectionItem('applications', t('seeker.section.applications'), './assets/themes/bliss98/icons/applications.png'),
    buildSeekerVirtualSectionItem('documents', t('seeker.section.documents'), './assets/themes/bliss98/icons/documents.png'),
    buildSeekerVirtualSectionItem('recent', t('seeker.section.recent'), './assets/themes/bliss98/icons/recents.png'),
    buildSeekerVirtualSectionItem('desktop', t('seeker.section.desktop'), './assets/themes/bliss98/icons/desktop.png'),
  ];
}

function getSeekerTrashItems(){
  const items = Array.from(state.trash)
    .map(id => {
      const app = getAppById(id);
      if(app){
        const appItem = buildSeekerAppItem(app);
        if(!appItem) return null;
        appItem.subtitle = t('seeker.section.trash');
        return appItem;
      }
      const fsItem = getFsItem(id);
      if(!fsItem) return null;
      const entry = buildSeekerFsItem(fsItem);
      if(!entry) return null;
      entry.subtitle = t('seeker.section.trash');
      return entry;
    })
    .filter(Boolean);
  return items.sort((a, b) => a.label.localeCompare(b.label));
}

function getSeekerFolderItems(folderId){
  const folder = getFsItem(folderId);
  if(!folder || folder.type !== 'folder' || state.trash.has(folder.id)) return [];
  const orderedIds = APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).map(app => app.id);
  const orderIndex = new Map(orderedIds.map((id, idx) => [id, idx]));
  const items = getRenderableFsChildren(folderId)
    .map(buildSeekerFsItem)
    .filter(Boolean);
  items.sort((a, b) => {
    const ia = orderIndex.has(a.id) ? orderIndex.get(a.id) : 1e6;
    const ib = orderIndex.has(b.id) ? orderIndex.get(b.id) : 1e6;
    if(ia !== ib) return ia - ib;
    const fsA = getFsItem(a.id);
    const fsB = getFsItem(b.id);
    const createdA = fsA && Number.isFinite(fsA.createdAt) ? fsA.createdAt : 0;
    const createdB = fsB && Number.isFinite(fsB.createdAt) ? fsB.createdAt : 0;
    if(createdA !== createdB) return createdA - createdB;
    return a.label.localeCompare(b.label);
  });
  return items;
}

function resolveSeekerRecentEntry(entry){
  if(!entry || !entry.kind || !entry.id) return null;
  if(entry.kind === 'app'){
    const app = getAppById(entry.id);
    if(!app) return null;
    return buildSeekerAppItem(app);
  }
  if(entry.kind === 'folder' || entry.kind === 'txt'){
    const fsItem = getFsItem(entry.id);
    if(!fsItem || state.trash.has(entry.id)) return null;
    return buildSeekerFsItem(fsItem);
  }
  if(entry.kind === 'poem'){
    const poem = getPoemById(entry.id);
    if(!poem) return null;
    return buildSeekerPoemItem(poem);
  }
  if(entry.kind === 'game'){
    if(!getGamesHubIds().includes(entry.id)) return null;
    return buildSeekerGameItem(entry.id);
  }
  return null;
}

function getSeekerOpenWindowItems(){
  const windows = Array.from(state.windows.values())
    .filter(win => !!win)
    .sort((a, b) => (b.z || 0) - (a.z || 0));
  const items = [];
  windows.forEach(win => {
    if(win.id === 'seeker') return;
    if(win.kind === 'folder'){
      const folder = getFsItem(win.folderId || win.folderNavId);
      if(folder && !state.trash.has(folder.id)){
        const item = buildSeekerFsItem(folder);
        if(item) items.push(item);
      }
      return;
    }
    if(win.kind === 'txt'){
      const txt = getFsItem(win.txtId);
      if(txt && !state.trash.has(txt.id)){
        const item = buildSeekerFsItem(txt);
        if(item) items.push(item);
      }
      return;
    }
    const app = getAppById(win.id);
    if(!app || app.id === 'trash') return;
    const item = app.category === 'game' ? buildSeekerGameItem(app.id) : buildSeekerAppItem(app);
    if(item) items.push(item);
  });
  return items;
}

function getSeekerRecentKey(item){
  if(!item) return '';
  if(item.kind === 'folder' || item.kind === 'txt' || item.kind === 'app' || item.kind === 'poem' || item.kind === 'game'){
    return `${item.kind}:${item.id}`;
  }
  return item.key || '';
}

function getSeekerRecentItems(){
  const seeker = ensureSeekerState();
  const items = [];
  const seen = new Set();
  getSeekerOpenWindowItems().forEach(item => {
    if(!item) return;
    const key = getSeekerRecentKey(item);
    if(!key || seen.has(key)) return;
    seen.add(key);
    items.push(item);
  });
  seeker.recent.forEach(entry => {
    const key = `${entry.kind}:${entry.id}`;
    if(seen.has(key)) return;
    const item = resolveSeekerRecentEntry(entry);
    if(!item) return;
    seen.add(key);
    items.push(item);
  });
  return items;
}

function getSeekerItemsBySection(sectionId){
  const section = normalizeSeekerSection(sectionId);
  const folderId = getSeekerFolderIdFromSection(section);
  if(folderId) return getSeekerFolderItems(folderId);
  if(section === SEEKER_COMPUTER_SECTION) return getSeekerComputerItems();
  if(section === SEEKER_COMPUTER_HD_SECTION) return getSeekerComputerHdItems();
  if(section === 'applications') return getSeekerApplicationsItems();
  if(section === 'documents') return getSeekerDocumentsItems();
  if(section === 'trash') return getSeekerTrashItems();
  if(section === 'recent') return getSeekerRecentItems();
  return getSeekerDesktopItems();
}

function updateSeekerHistory(sectionId, opts = {}){
  const seeker = ensureSeekerState();
  const section = normalizeSeekerSection(sectionId);
  seeker.section = section;
  if(opts.fromHistory) return;
  const currentToken = seeker.history[seeker.historyIndex];
  if(currentToken === section) return;
  seeker.history = seeker.history.slice(0, seeker.historyIndex + 1);
  seeker.history.push(section);
  seeker.historyIndex = seeker.history.length - 1;
}

function setSeekerView(mode){
  const seeker = ensureSeekerState();
  if(mode==='icons') mode='large-icons';
  if(!['details','large-icons','small-icons','list'].includes(mode))return;
  if(seeker.view === mode) return;
  seeker.view = mode;
  refreshOpenSeekerWindows();
}

function getSeekerViewForTheme(){
  const view=ensureSeekerState().view;
  if(document.body.dataset.theme==='bliss98')return view;
  return view==='small-icons'||view==='large-icons'?'icons':'list';
}

function setSeekerSort(column){
  if(!['name','location','size','type'].includes(column))return;
  const seeker=ensureSeekerState();
  const restoreFocus=document.activeElement?.matches?.('[data-seeker-sort]')?column:null;
  if(seeker.sortKey===column)seeker.sortDirection=seeker.sortDirection==='ascending'?'descending':'ascending';
  else{seeker.sortKey=column;seeker.sortDirection='ascending';}
  refreshOpenSeekerWindows();
  if(restoreFocus)document.querySelector('#win_seeker [data-seeker-sort="'+restoreFocus+'"]')?.focus({preventScroll:true});
}

function moveSeekerHistory(delta){
  const seeker = ensureSeekerState();
  const nextIndex = clamp(seeker.historyIndex + delta, 0, seeker.history.length - 1);
  if(nextIndex === seeker.historyIndex) return;
  seeker.historyIndex = nextIndex;
  seeker.section = normalizeSeekerSection(seeker.history[nextIndex] || 'desktop');
  refreshOpenSeekerWindows();
}

function getFsIdFromSeekerEntry(entry){
  if(!entry) return null;
  if(entry.kind === 'folder' || entry.kind === 'txt' || entry.kind === 'app' || entry.kind === 'virtual'){
    return entry.id || null;
  }
  return null;
}

function installRubberbandSelection(container, selector, getCurrentSelection, setSelection){
  if(!container) return;
  container._rubberbandGetCurrentSelection = getCurrentSelection;
  container._rubberbandSetSelection = setSelection;
  if(container.dataset.rubberbandBound === '1'){
    if(!container.querySelector('.seeker-selection-box')){
      const replacementBox = document.createElement('div');
      replacementBox.className = 'rubberband seeker-selection-box hidden';
      container.appendChild(replacementBox);
    }
    return;
  }
  container.dataset.rubberbandBound = '1';
  if(getComputedStyle(container).position === 'static') container.style.position = 'relative';
  const box = document.createElement('div');
  box.className = 'rubberband seeker-selection-box hidden';
  container.appendChild(box);
  let down = false;
  let active = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let additive = false;

  const updateBox = (x, y)=>{
    const activeBox = container.querySelector('.seeker-selection-box');
    if(!activeBox) return;
    const left = Math.min(startX, x);
    const top = Math.min(startY, y);
    activeBox.style.left = `${left + container.scrollLeft}px`;
    activeBox.style.top = `${top + container.scrollTop}px`;
    activeBox.style.width = `${Math.abs(x - startX)}px`;
    activeBox.style.height = `${Math.abs(y - startY)}px`;
  };
  const onPointerDown = e=>{
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    if(e.target.closest && e.target.closest(selector)) return;
    if(e.target.closest && e.target.closest('button, a[href], input, select, textarea, [role="button"], [role="menuitem"], [data-seeker-sort]')) return;
    down = true;
    active = false;
    pointerId = e.pointerId;
    const rect = container.getBoundingClientRect();
    startX = e.clientX - rect.left;
    startY = e.clientY - rect.top;
    additive = !!(e.ctrlKey || e.metaKey);
    try{ container.setPointerCapture(pointerId); } catch {}
  };
  const onPointerMove = e=>{
    if(!down || e.pointerId !== pointerId) return;
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if(!active && Math.abs(x - startX) + Math.abs(y - startY) > 6){
      active = true;
      container.querySelector('.seeker-selection-box')?.classList.remove('hidden');
      document.body.classList.add('dragging');
      if(!additive) container._rubberbandSetSelection([]);
    }
    if(!active) return;
    e.preventDefault();
    updateBox(x, y);
    const region = { left:Math.min(e.clientX, startX + rect.left), right:Math.max(e.clientX, startX + rect.left), top:Math.min(e.clientY, startY + rect.top), bottom:Math.max(e.clientY, startY + rect.top) };
    const selected = new Set(additive ? container._rubberbandGetCurrentSelection() : []);
    container.querySelectorAll(selector).forEach(item=>{
      const itemRect = item.getBoundingClientRect();
      const hit = !(itemRect.right < region.left || itemRect.left > region.right || itemRect.bottom < region.top || itemRect.top > region.bottom);
      if(hit) selected.add(item.dataset.seekerItem || item.dataset.trashId);
    });
    container._rubberbandSetSelection(Array.from(selected));
  };
  const onPointerUp = e=>{
    if(!down || (pointerId !== null && e.pointerId !== pointerId)) return;
    down = false;
    try{ container.releasePointerCapture(pointerId); } catch {}
    if(active){
      e.preventDefault();
      e.stopPropagation();
    }
    active = false;
    pointerId = null;
    container.querySelector('.seeker-selection-box')?.classList.add('hidden');
    document.body.classList.remove('dragging');
  };
  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointercancel', onPointerUp);
}

function makeSeekerItemDraggable(itemEl, shell){
  if(!itemEl || !shell || itemEl.dataset.seekerDragBound === '1') return;
  itemEl.dataset.seekerDragBound = '1';

  let down = false;
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let ghost = null;
  let dragId = null;
  let lastEvent = null;
  const dragLayer = $('#dragLayer');

  const cleanup = ()=>{
    itemEl.removeEventListener('pointermove', onPointerMove);
    itemEl.removeEventListener('pointerup', onPointerUp);
    itemEl.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('blur', onWindowBlur);
    if(ghost && dragLayer){
      ghost.remove();
      ghost = null;
      dragLayer.classList.remove('active');
    }
    clearSeekerDropPreview();
    dragging = false;
    pointerId = null;
    dragId = null;
  };

  const endDrag = (e, cancel = false)=>{
    if(!down) return;
    if(pointerId !== null && e && e.pointerId !== pointerId) return;
    down = false;
    try{ itemEl.releasePointerCapture(pointerId); } catch {}

    const eventRef = e || lastEvent;
    const didDrag = dragging;

    if(didDrag && !cancel && eventRef && dragId){
      const ids = [dragId];
      const dragEls = [];
      if(ghost) dragEls.push(ghost);
      dragEls.push(itemEl);

      if(isOverTrashWindow(eventRef.clientX, eventRef.clientY) || isOverTrash(eventRef.clientX, eventRef.clientY)){
        moveIconsToTrash(ids);
      } else {
        const seekerTarget = getSeekerDropTargetAt(eventRef.clientX, eventRef.clientY, dragEls, ids);
        if(seekerTarget){
          if(seekerTarget.kind === 'trash'){
            moveIconsToTrash(ids);
          } else if(seekerTarget.kind === 'folder'){
            moveDraggedItemsToFolderTarget(ids, seekerTarget.folderId, {
              preferredPos: { x: 20, y: 20 },
            });
          }
        } else {
          const folderTarget = getFolderDropTargetAt(eventRef.clientX, eventRef.clientY, dragEls, ids, { allowTrashed: true });
          if(folderTarget){
            moveDraggedItemsToFolderTarget(ids, folderTarget.id, {
              preferredPos: { x: 20, y: 20 },
            });
          } else {
            const targetEl = getDropTargetElement(eventRef.clientX, eventRef.clientY, dragEls);
            const overWindow = targetEl && targetEl.closest ? targetEl.closest('.window') : null;
            if(isOverDesktopArea(eventRef.clientX, eventRef.clientY) && !overWindow){
              const preferred = getDesktopPosFromClient(eventRef.clientX, eventRef.clientY);
              moveDraggedItemsToFolderTarget(ids, null, { preferredPos: preferred });
            }
          }
        }
      }
      itemEl.dataset.dragged = '1';
    }

    cleanup();
  };

  const onWindowBlur = ()=> endDrag(lastEvent, true);

  const onPointerMove = (e)=>{
    if(!down) return;
    if(pointerId !== null && e.pointerId !== pointerId) return;
    lastEvent = e;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if(!dragging && (Math.abs(dx) + Math.abs(dy) > 4)){
      dragging = true;
      if(dragLayer){
        dragLayer.classList.add('active');
        ghost = itemEl.cloneNode(true);
        ghost.classList.add('folder-drag-ghost', 'seeker-drag-ghost');
        const rect = itemEl.getBoundingClientRect();
        ghost.style.width = `${Math.max(110, Math.round(rect.width))}px`;
        dragLayer.appendChild(ghost);
      }
    }
    if(!dragging) return;
    if(ghost){
      const area = $('#desktopArea').getBoundingClientRect();
      ghost.style.left = `${Math.round(e.clientX - area.left - 54)}px`;
      ghost.style.top = `${Math.round(e.clientY - area.top - 28)}px`;
    }
    if(dragId){
      const dragEls = [];
      if(ghost) dragEls.push(ghost);
      dragEls.push(itemEl);
      const seekerTarget = getSeekerDropTargetAt(e.clientX, e.clientY, dragEls, [dragId]);
      setSeekerDropPreview(seekerTarget);
    }
    e.preventDefault();
  };

  const onPointerUp = (e)=> endDrag(e, false);

  const onPointerDown = (e)=>{
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    const section = normalizeSeekerSection(ensureSeekerState().section || 'desktop');
    if(!seekerSectionAcceptsDrag(section)) return;
    const key = itemEl.dataset ? itemEl.dataset.seekerItem : '';
    const items = Array.isArray(shell._seekerItems) ? shell._seekerItems : [];
    const entry = items.find(it => it.key === key);
    const nextId = getFsIdFromSeekerEntry(entry);
    if(!nextId || nextId === 'trash') return;

    down = true;
    dragging = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastEvent = e;
    dragId = nextId;
    itemEl.dataset.dragged = '0';

    try{ itemEl.setPointerCapture(pointerId); } catch {}
    itemEl.addEventListener('pointermove', onPointerMove);
    itemEl.addEventListener('pointerup', onPointerUp);
    itemEl.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onWindowBlur);
    e.preventDefault();
    e.stopPropagation();
  };

  itemEl.addEventListener('pointerdown', onPointerDown);
}

function openSeekerSection(sectionId, opts = {}){
  const openOpts = sectionId === 'trash'
    ? { ...opts, seekerSection:sectionId, hideSeekerControlsUntilOpen:true }
    : { ...opts, seekerSection:sectionId };
  const winEl = openApp('seeker', openOpts);
  updateSeekerHistory(sectionId);
  renderSeekerWindow(winEl);
  return winEl;
}

function openSeekerItem(item){
  if(!item) return;
  if(item.kind === 'game-shortcut' && state.trash.has(item.id)){
    restoreFromTrash([item.id]);
    return;
  }
  if(item.kind === 'app'){
    openApp(item.id);
    return;
  }
  if(item.kind === 'game'){
    openGameFromHub(item.id);
    return;
  }
  if(item.kind === 'game-shortcut'){
    openIconById(item.id);
    return;
  }
  if(item.kind === 'virtual'){
    if(item.openSection){
      openSeekerSection(item.openSection);
      return;
    }
    openIconById(item.id);
    return;
  }
  if(item.kind === 'folder'){
    openFolderWindow(item.id);
    return;
  }
  if(item.kind === 'txt'){
    openTxtFileWindow(item.id);
    return;
  }
  if(item.kind === 'poem'){
    state.poetry.view = 'read';
    state.poetry.currentId = item.id;
    state.poetry.readLang = state.lang;
    rememberSeekerRecent({ kind:'poem', id:item.id });
    if(!state.windows.has('poetry')){
      openApp('poetry');
    }
    renderPoetryWindow();
  }
}


function getSeekerSectionPath(sectionId){
  const section=normalizeSeekerSection(sectionId);
  const computer={section:SEEKER_COMPUTER_SECTION,label:getSeekerComputerLabel()};
  const hd={section:SEEKER_COMPUTER_HD_SECTION,label:t('seeker.section.hd')};
  const desktop={section:'desktop',label:t('seeker.section.desktop')};
  const folderId=getSeekerFolderIdFromSection(section);
  if(folderId){
    const folders=[];let current=getFsItem(folderId);const seen=new Set();
    while(current&&current.type==='folder'&&!seen.has(current.id)){seen.add(current.id);folders.unshift(current);current=current.parentId?getFsItem(current.parentId):null;}
    return [computer,hd,desktop].concat(folders.map(folder=>({section:getSeekerSectionForFolderId(folder.id),label:getFsItemLabel(folder)})));
  }
  if(section===SEEKER_COMPUTER_SECTION)return [computer];
  if(section===SEEKER_COMPUTER_HD_SECTION)return [computer,hd];
  if(section==='applications'||section==='documents'||section==='recent')return [computer,hd,{section,label:getSeekerSectionMeta(section).title}];
  if(section==='desktop')return [computer,hd,desktop];
  return [{section,label:getSeekerSectionMeta(section).title}];
}

function getSeekerParentSection(sectionId){
  const section=normalizeSeekerSection(sectionId);
  const folderId=getSeekerFolderIdFromSection(section);
  if(folderId){const folder=getFsItem(folderId);return folder&&folder.parentId?getSeekerSectionForFolderId(folder.parentId):'desktop';}
  if(section===SEEKER_COMPUTER_HD_SECTION)return SEEKER_COMPUTER_SECTION;
  if(section==='desktop'||section==='applications'||section==='documents'||section==='recent')return SEEKER_COMPUTER_HD_SECTION;
  return null;
}

function getSeekerEntryByteSize(entry){
  if(!entry)return null;
  const item=getFsItem(entry.id);
  if(entry.kind==='txt'&&item&&typeof item.content==='string')return new TextEncoder().encode(item.content).byteLength;
  return item&&Number.isSafeInteger(item.sizeBytes)&&item.sizeBytes>=0?item.sizeBytes:null;
}

function formatSeekerBytes(bytes){
  return bytes===null?t('seeker.size.unknown'):bytes.toLocaleString(state.lang==='pt'?'pt-BR':'en-US')+' '+t('seeker.bytes');
}

function getSeekerEntriesSizeLabel(entries){
  if(!entries.length)return t('seeker.size.unknown');
  const sizes=entries.map(getSeekerEntryByteSize),known=sizes.filter(size=>size!==null);
  if(!known.length)return t('seeker.size.unknown');
  const total=known.reduce((sum,size)=>sum+size,0),unknownCount=sizes.length-known.length;
  const formatted=formatSeekerBytes(total);
  return unknownCount?t('seeker.size.atLeast').replace('{size}',formatted):formatted;
}

function getSeekerEntriesSizeDetail(entries){
  const sizes=entries.map(getSeekerEntryByteSize),known=sizes.filter(size=>size!==null),unknownCount=sizes.length-known.length;
  if(!unknownCount)return '';
  if(!known.length)return t('seeker.size.partialUnknown').replace('{count}',String(unknownCount));
  const formatted=formatSeekerBytes(known.reduce((sum,size)=>sum+size,0));
  return t('seeker.size.partialDetail').replace('{size}',formatted).replace('{count}',String(unknownCount));
}

function getSeekerEntryTypeLabel(entry){
  if(!entry)return '—';
  if(entry.kind==='folder')return t('seeker.kind.folder');
  if(entry.kind==='txt')return t('seeker.kind.text');
  if(entry.kind==='app')return t('seeker.kind.application');
  if(entry.kind==='game')return t('seeker.kind.game');
  if(entry.kind==='poem')return t('seeker.kind.document');
  if(entry.kind==='virtual')return t('seeker.kind.folder');
  return '—';
}

function getSeekerLocationFromParent(parentId){
  if(parentId==null)return t('seeker.section.desktop');
  const folders=[],seen=new Set();let current=getFsItem(parentId);
  while(current&&current.type==='folder'&&!seen.has(current.id)){
    seen.add(current.id);folders.unshift(current);
    if(current.parentId==null){current=null;break;}
    current=getFsItem(current.parentId);
  }
  if(!folders.length||!folders.some(folder=>folder.id===parentId)||current)return t('seeker.originalLocation.unknown');
  return [t('seeker.section.desktop'),...folders.map(folder=>getFsItemLabel(folder))].join(' › ');
}

function getSeekerOriginalLocationLabel(entry){
  const item=entry&&getFsItem(entry.id),origin=item&&item.trashOrigin;
  if(origin)return origin.known===true?getSeekerLocationFromParent(origin.parentId):t('seeker.originalLocation.unknown');
  if(item&&Object.prototype.hasOwnProperty.call(item,'parentId'))return getSeekerLocationFromParent(item.parentId);
  return t('seeker.originalLocation.unknown');
}

function getSeekerEntrySortValue(entry,column){
  if(column==='location')return getSeekerOriginalLocationLabel(entry);
  if(column==='size')return getSeekerEntryByteSize(entry);
  if(column==='type')return getSeekerEntryTypeLabel(entry);
  return entry&&entry.label||'';
}

function sortSeekerEntries(entries,section){
  const seeker=ensureSeekerState(),column=seeker.sortKey||'name',direction=seeker.sortDirection==='descending'?-1:1;
  const collator=new Intl.Collator(state.lang==='pt'?'pt-BR':'en-US',{numeric:true,sensitivity:'base'});
  return entries.map((entry,index)=>({entry,index})).sort((left,right)=>{
    const a=getSeekerEntrySortValue(left.entry,column),b=getSeekerEntrySortValue(right.entry,column);
    if(column==='size'){
      if(a===null&&b!==null)return 1;
      if(a!==null&&b===null)return -1;
    }
    let result=column==='size'?(a===b?0:(a<b?-1:1))*direction:collator.compare(String(a),String(b))*direction;
    if(result===0)result=collator.compare(left.entry.label||'',right.entry.label||'');
    if(result===0)result=left.index-right.index;
    return result;
  }).map(record=>record.entry);
}

function updateSeekerListColumns(itemsHost){
  if(!itemsHost)return;
  if(!itemsHost.classList.contains('seeker-items-list')||itemsHost.classList.contains('seeker-items-details')){
    itemsHost.style.removeProperty('grid-template-rows');
    return;
  }
  const rowHeight=24,usable=Math.max(0,itemsHost.clientHeight-10),rows=Math.max(1,Math.floor(usable/rowHeight));
  itemsHost.style.gridTemplateRows=`repeat(${rows}, minmax(20px, 1fr))`;
}

function renderSeekerDetailsTable(entries,section){
  const inTrash=section==='trash';
  const columns=inTrash?[
    {key:'name',label:t('seeker.column.name'),className:'b98-seeker-col-name'},
    {key:'location',label:t('seeker.column.originalLocation'),className:'b98-seeker-col-location'},
    {key:'size',label:t('seeker.column.size'),className:'b98-seeker-col-size'},
    {key:'type',label:t('seeker.column.type'),className:'b98-seeker-col-type'},
  ]:[
    {key:'name',label:t('seeker.column.name'),className:'b98-seeker-col-name'},
    {key:'size',label:t('seeker.column.size'),className:'b98-seeker-col-size'},
    {key:'type',label:t('seeker.column.type'),className:'b98-seeker-col-type'},
  ];
  const seeker=ensureSeekerState(),sortKey=seeker.sortKey||'name',direction=seeker.sortDirection||'ascending';
  const heads=columns.map(column=>{
    const active=sortKey===column.key,sort=active?direction:'none',marker=active?(direction==='ascending'?'▲':'▼'):'';
    return '<th class="'+column.className+'" scope="col" aria-sort="'+sort+'"><button class="b98-seeker-sort" type="button" data-seeker-sort="'+column.key+'" aria-label="'+escapeHTML(column.label)+'">'+escapeHTML(column.label)+'<span class="b98-seeker-sort-marker" aria-hidden="true">'+marker+'</span></button></th>';
  }).join('');
  const rows=entries.map(entry=>{
    const selected=seeker.selectedKeys.includes(entry.key),size=getSeekerEntryByteSize(entry),name='<span class="b98-seeker-name-content"><span class="seeker-item-icon pixel" aria-hidden="true">'+(entry.iconHtml||'')+'</span><span class="seeker-item-label b98-file-label">'+escapeHTML(entry.label)+'</span></span>';
    const cells=columns.map(column=>{
      if(column.key==='name')return '<td class="b98-seeker-name-cell">'+name+'</td>';
      if(column.key==='location'){const location=getSeekerOriginalLocationLabel(entry);return '<td class="b98-seeker-location-cell"><span class="b98-seeker-cell-text">'+escapeHTML(location)+'</span></td>';}
      if(column.key==='size')return '<td class="b98-seeker-size-cell">'+escapeHTML(formatSeekerBytes(size))+'</td>';
      return '<td class="b98-seeker-type-cell">'+escapeHTML(getSeekerEntryTypeLabel(entry))+'</td>';
    }).join('');
    return '<tr class="seeker-item b98-seeker-detail-row'+(selected?' selected':'')+'" role="row" tabindex="0" data-seeker-item="'+escapeHTML(entry.key)+'" aria-selected="'+selected+'">'+cells+'</tr>';
  }).join('');
  return '<div class="b98-table-wrap b98-seeker-table-wrap"><table class="b98-table b98-seeker-table'+(inTrash?' b98-seeker-trash-table':'')+'" role="grid" aria-label="'+escapeHTML(t('seeker.view.details'))+'"><colgroup>'+columns.map(column=>'<col class="'+column.className+'">').join('')+'</colgroup><thead><tr role="row">'+heads+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}

const seekerTrashConfirmations=new WeakMap();

function requestEmptyTrashConfirmation(ownerWindow){
  if(!state.trash||state.trash.size===0)return false;
  const win=typeof ownerWindow==='string'?document.getElementById(ownerWindow):ownerWindow;
  if(document.body.dataset.theme!=='bliss98'){
    emptyTrash();
    if(win?.id==='win_seeker')renderSeekerWindow(win);
    return true;
  }
  let owner=win&&win.classList?win:(document.getElementById('win_seeker')||document.getElementById('win_trash'));
  if(!owner&&typeof openApp==='function')owner=openApp('trash');
  if(!owner)return false;
  const existing=seekerTrashConfirmations.get(owner);
  if(existing?.element?.isConnected){existing.element.querySelector('[data-dialog-action="cancel"]')?.focus({preventScroll:true});return true;}
  if(typeof window.BlissDialogs?.open!=='function')return false;
  const dialog=window.BlissDialogs.open({
    type:'destructive',
    title:t('seeker.confirm.title'),
    message:t('seeker.confirm.body'),
    icon:'./assets/shared/ui/alert.png',
    owner,
    modal:false,
    presentation:'bliss98',
    actions:['delete','cancel'],
    defaultAction:'cancel',
    cancelAction:'cancel',
    translate:key=>key==='dialogs.delete'?t('seeker.confirm.yes'):(key==='dialogs.close'?t('seeker.confirm.close'):t('seeker.confirm.no')),
  });
  seekerTrashConfirmations.set(owner,dialog);
  dialog.result.then(result=>{
    if(seekerTrashConfirmations.get(owner)===dialog)seekerTrashConfirmations.delete(owner);
    if(result.action==='delete'&&state.trash&&state.trash.size>0){
      emptyTrash();
      const seekerWin=document.getElementById('win_seeker');
      if(seekerWin)renderSeekerWindow(seekerWin);
    }
  });
  return true;
}

function renderSeekerBreadcrumbs(shell,section){
  const host=shell.querySelector('[data-seeker-breadcrumbs="1"]');if(!host)return;
  const parts=getSeekerSectionPath(section);
  host.innerHTML=parts.map((part,index)=>'<button class="b98-seeker-crumb" type="button" data-seeker-open="'+escapeHTML(part.section)+'"'+(index===parts.length-1?' aria-current="location"':'')+'>'+escapeHTML(part.label)+'</button>').join('<span class="b98-seeker-crumb-separator" aria-hidden="true">›</span>');
}

function renderSeekerAddressMenu(shell,section){
  const menu=shell.querySelector('[data-seeker-address-menu="1"]');if(!menu)return;
  const items=[
    {section:SEEKER_COMPUTER_SECTION,label:getSeekerComputerLabel(),depth:0},
    {section:SEEKER_COMPUTER_HD_SECTION,label:t('seeker.section.hd'),depth:1},
    {section:'applications',label:t('seeker.section.applications'),depth:2},
    {section:'documents',label:t('seeker.section.documents'),depth:2},
    {section:'recent',label:t('seeker.section.recent'),depth:2},
    {section:'desktop',label:t('seeker.section.desktop'),depth:2},
    {section:'trash',label:t('seeker.section.trash'),depth:0},
  ];
  menu.innerHTML=items.map(item=>{
    const current=normalizeSeekerSection(item.section)===section;
    const meta=getSeekerSectionMeta(item.section);
    const icon=getThemedIconHtml({id:`seeker-address-option-${item.section}`,icon:'folder',iconFile:meta.icon},item.label,16);
    return '<button class="menu-item b98-seeker-address-option" type="button" role="option" tabindex="'+(current?'0':'-1')+'" aria-selected="'+current+'" data-seeker-open="'+escapeHTML(item.section)+'" style="--seeker-address-depth:'+item.depth+'"><span class="b98-seeker-address-option-icon" aria-hidden="true">'+icon+'</span><span class="b98-seeker-address-option-label">'+escapeHTML(item.label)+'</span></button>';
  }).join('');
}

function getSeekerCountLabel(count){
  return count+' '+t(count===1?'seeker.itemSingular':'seeker.itemLabel');
}

function getSeekerSelectedItems(shell){
  const selected=new Set(ensureSeekerState().selectedKeys);
  return (shell&&shell._seekerItems||[]).filter(item=>selected.has(item.key));
}

function isSeekerCommandEnabled(command,shell,section){
  const selected=getSeekerSelectedItems(shell),inTrash=section==='trash',seeker=ensureSeekerState();
  if(command==='select-all'||command==='invert-selection')return !!shell?._seekerItems?.length;
  if(command==='new-folder'||command==='new-text')return !inTrash&&(section==='desktop'||!!getSeekerFolderIdFromSection(section));
  if(command==='open')return selected.length===1;
  if(command==='rename')return selected.length===1&&['folder','txt'].includes(selected[0].kind);
  if(command==='delete')return !inTrash&&selected.length>0&&selected.every(item=>item.kind==='folder'||item.kind==='txt');
  if(command==='properties')return false;
  if(command==='restore-selected')return inTrash&&selected.length>0&&selected.every(item=>isSeekerEntryRestorable(item,selected));
  if(command==='empty-trash')return inTrash&&state.trash.size>0;
  if(command==='back')return seeker.historyIndex>0;
  if(command==='forward')return seeker.historyIndex<seeker.history.length-1;
  if(command==='up')return !!getSeekerParentSection(section);
  return !['cut','copy','paste','undo','properties'].includes(command);
}

function isSeekerEntryRestorable(entry,selectedEntries=[]){
  if(!entry||!state.trash.has(entry.id))return false;
  const item=getFsItem(entry.id);
  if(!item)return !!getAppById(entry.id)||!!getVirtualIconById(entry.id);
  const parentId=item.trashOrigin?item.trashOrigin.parentId:(Object.prototype.hasOwnProperty.call(item,'parentId')?item.parentId:null);
  if(parentId==null)return true;
  const parent=getFsItem(parentId);
  return !!parent&&parent.type==='folder'&&(!state.trash.has(parentId)||selectedEntries.some(selected=>selected.id===parentId));
}

function updateSeekerSelectionPresentation(shell){
  const selected=getSeekerSelectedItems(shell),selectedKeys=new Set(selected.map(item=>item.key));
  shell.querySelectorAll('[data-seeker-item]').forEach(el=>{const active=selectedKeys.has(el.dataset.seekerItem);el.classList.toggle('selected',active);el.setAttribute('aria-selected',String(active));if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(active));});
  const section=normalizeSeekerSection(ensureSeekerState().section);
  const meta=getSeekerSectionMeta(section),path=getSeekerSectionPath(section).map(part=>part.label).join(' › ');
  const title=shell.querySelector('[data-seeker-info-title="1"]'),icon=shell.querySelector('[data-seeker-info-icon="1"]');
  const selectedName=shell.querySelector('[data-seeker-info-selected-name="1"]'),object=shell.querySelector('[data-seeker-info-object="1"]'),objectIcon=shell.querySelector('[data-seeker-info-object-icon="1"]'),list=shell.querySelector('[data-seeker-info-list="1"]');
  const type=shell.querySelector('[data-seeker-info-type="1"]'),size=shell.querySelector('[data-seeker-info-size="1"]');
  const note=shell.querySelector('[data-seeker-info-note="1"]');
  if(title)title.textContent=meta.title;
  if(icon)icon.innerHTML=getThemedIconHtml({id:'seeker-info-'+meta.id,icon:'folder',iconFile:meta.icon},meta.title,32);
  if(selected.length===1){
    const entry=selected[0],entrySize=getSeekerEntryByteSize(entry);if(selectedName)selectedName.textContent=entry.label;
    if(objectIcon)objectIcon.innerHTML=entry.iconHtml||'';
    if(type)type.textContent=getSeekerEntryTypeLabel(entry);if(size){size.textContent=formatSeekerBytes(entrySize);size.title=entrySize===null?t('seeker.size.unknown'):'';}
    if(note)note.textContent=entry.subtitle||'';
  }else if(selected.length>1){
    if(selectedName)selectedName.textContent=selected.length+' '+t('seeker.selected');
    if(objectIcon)objectIcon.innerHTML='';
    if(type)type.textContent=selected.length+' '+t('seeker.itemLabel');if(size){size.textContent=getSeekerEntriesSizeLabel(selected);size.title=getSeekerEntriesSizeDetail(selected);}
    if(note)note.textContent=t('seeker.info.multiple');
  }else{
    if(selectedName)selectedName.textContent='';if(type)type.textContent='';
    if(objectIcon)objectIcon.innerHTML='';
    const detail=getSeekerEntriesSizeDetail(shell._seekerItems||[]);if(size){size.textContent='';size.title=detail;}
    if(note)note.textContent=t('seeker.info.empty');
  }
  if(object)object.classList.toggle('hidden',selected.length!==1);
  if(list)list.classList.toggle('hidden',selected.length===0);
  if(list)list.classList.toggle('b98-seeker-info-list-multiple',selected.length>1);
  const count=shell._seekerItems?shell._seekerItems.length:0;
  const countEl=shell.querySelector('[data-seeker-status-count="1"]'),sizeEl=shell.querySelector('[data-seeker-status-size="1"]');
  const locationNameEl=shell.querySelector('[data-seeker-status-location-name="1"]'),locationIconEl=shell.querySelector('[data-seeker-status-location-icon="1"]');
  if(countEl)countEl.textContent=selected.length?selected.length+' '+t('seeker.selected'):getSeekerCountLabel(count);
  if(sizeEl){const measured=selected.length?selected:(shell._seekerItems||[]);sizeEl.textContent=getSeekerEntriesSizeLabel(measured);sizeEl.title=getSeekerEntriesSizeDetail(measured);}
  if(locationNameEl)locationNameEl.textContent=path;
  if(locationIconEl){const meta=getSeekerSectionMeta(section);locationIconEl.innerHTML=getThemedIconHtml({id:'seeker-status-'+meta.id,icon:'folder',iconFile:meta.icon},meta.title,16);}
  shell.querySelectorAll('[data-seeker-command]').forEach(button=>{const enabled=isSeekerCommandEnabled(button.dataset.seekerCommand,shell,section);button.disabled=!enabled;button.setAttribute('aria-disabled',String(!enabled));});
  const back=shell.querySelector('[data-seeker-nav="back"]'),forward=shell.querySelector('[data-seeker-nav="forward"]');
  if(back)back.disabled=!isSeekerCommandEnabled('back',shell,section);if(forward)forward.disabled=!isSeekerCommandEnabled('forward',shell,section);
}

function ensureSeekerPopupLayer(win,shell){
  if(!win||!shell)return null;
  let layer=shell.querySelector('[data-seeker-popup-layer="1"]');
  if(!layer){layer=document.createElement('div');layer.className='b98-seeker-popup-layer';layer.dataset.seekerPopupLayer='1';shell.appendChild(layer);}
  const menu=win.querySelector('.menu-drop');
  if(menu&&menu.parentElement!==layer)layer.appendChild(menu);
  [shell.querySelector('.b98-seeker-view-menu'),shell.querySelector('[data-seeker-address-menu="1"]')].forEach(popup=>{if(popup&&popup.parentElement!==layer)layer.appendChild(popup);});
  return layer;
}

function positionSeekerPopup(shell,popup,anchor,align='left'){
  if(!shell||!popup||!anchor)return;
  const layer=shell.querySelector('[data-seeker-popup-layer="1"]');if(!layer)return;
  popup.style.position='absolute';popup.style.right='auto';popup.style.bottom='auto';popup.style.left='0px';popup.style.top='0px';
  if(popup.dataset.seekerAddressMenu==='1'){popup.style.width=Math.round(anchor.getBoundingClientRect().width)+'px';popup.style.minWidth='0px';}
  popup.classList.remove('hidden');
  const area=layer.getBoundingClientRect(),anchorRect=anchor.getBoundingClientRect(),popupRect=popup.getBoundingClientRect(),pad=4;
  const maxLeft=Math.max(pad,window.innerWidth-popupRect.width-pad),maxTop=Math.max(pad,window.innerHeight-popupRect.height-pad);
  let left=align==='right'?anchorRect.right-popupRect.width:anchorRect.left;
  let top=anchorRect.bottom+2;
  if(top+popupRect.height>window.innerHeight-pad)top=anchorRect.top-popupRect.height-2;
  popup.style.left=Math.round(clamp(left,pad,maxLeft)-area.left)+'px';
  popup.style.top=Math.round(clamp(top,pad,maxTop)-area.top)+'px';
}

function repositionOpenSeekerPopups(win,shell){
  if(!win||!shell)return;
  const address=shell.querySelector('[data-seeker-address-menu="1"]'),addressAnchor=shell.querySelector('.b98-seeker-address-well');
  const views=shell.querySelector('.b98-seeker-view-menu'),viewsAnchor=shell.querySelector('[data-seeker-views-toggle]');
  if(address&&!address.classList.contains('hidden'))positionSeekerPopup(shell,address,addressAnchor,'left');
  if(views&&!views.classList.contains('hidden'))positionSeekerPopup(shell,views,viewsAnchor,'left');
}

function beginSeekerRename(win,shell){
  const selected=getSeekerSelectedItems(shell);if(selected.length!==1||!['folder','txt'].includes(selected[0].kind))return;
  const entry=selected[0],fsItem=getFsItem(entry.id),item=Array.from(shell.querySelectorAll('[data-seeker-item]')).find(node=>node.dataset.seekerItem===entry.key),label=item?.querySelector('.seeker-item-label');
  if(!fsItem||!label)return;
  const input=document.createElement('input');input.className='b98-input b98-seeker-rename';input.type='text';input.value=entry.label;input.setAttribute('aria-label',t('dialog.rename.title'));
  label.replaceWith(input);input.focus();input.select();let finished=false;
  const finish=commit=>{if(finished)return;finished=true;if(commit)commitDesktopFsRename(fsItem,input.value,null);renderSeekerWindow(win);};
  input.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Enter'){event.preventDefault();finish(true);}else if(event.key==='Escape'){event.preventDefault();finish(false);}});
  input.addEventListener('blur',()=>finish(true));
}

function selectSeekerItem(shell,key,toggle=false){
  const seeker=ensureSeekerState();
  if(toggle&&seeker.selectedKeys.includes(key))seeker.selectedKeys=seeker.selectedKeys.filter(current=>current!==key);
  else seeker.selectedKeys=toggle?seeker.selectedKeys.concat(key):[key];
  seeker.selectedKey=key||'';
  if(normalizeSeekerSection(seeker.section)==='trash')state.trashSelection=new Set((shell._seekerItems||[]).filter(item=>seeker.selectedKeys.includes(item.key)).map(item=>item.id));
  updateSeekerSelectionPresentation(shell);
}

function runSeekerCommand(command,win,shell){
  const seeker=ensureSeekerState(),section=normalizeSeekerSection(seeker.section),selected=getSeekerSelectedItems(shell);
  shell.querySelectorAll('.b98-menu[open]').forEach(menu=>menu.removeAttribute('open'));
  shell.querySelector('[data-seeker-address-menu="1"]')?.classList.add('hidden');shell.querySelector('[data-seeker-address-toggle]')?.setAttribute('aria-expanded','false');
  shell.querySelector('.b98-seeker-view-menu')?.classList.add('hidden');shell.querySelector('[data-seeker-views-toggle]')?.setAttribute('aria-expanded','false');
  if(command==='back'){moveSeekerHistory(-1);return;}
  if(command==='forward'){moveSeekerHistory(1);return;}
  if(command==='up'){const parent=getSeekerParentSection(section);if(parent)openSeekerSection(parent);return;}
  if(command==='select-all'){
    seeker.selectedKeys=(shell._seekerItems||[]).map(item=>item.key);seeker.selectedKey=seeker.selectedKeys[seeker.selectedKeys.length-1]||'';
    if(section==='trash')state.trashSelection=new Set((shell._seekerItems||[]).map(item=>item.id));
    updateSeekerSelectionPresentation(shell);return;
  }
  if(command==='invert-selection'){
    const current=new Set(seeker.selectedKeys),visible=shell._seekerItems||[];
    seeker.selectedKeys=visible.filter(item=>!current.has(item.key)).map(item=>item.key);seeker.selectedKey=seeker.selectedKeys[seeker.selectedKeys.length-1]||'';
    if(section==='trash')state.trashSelection=new Set(visible.filter(item=>seeker.selectedKeys.includes(item.key)).map(item=>item.id));
    updateSeekerSelectionPresentation(shell);return;
  }
  const places={'place-computer':SEEKER_COMPUTER_SECTION,'place-hd':SEEKER_COMPUTER_HD_SECTION,'place-applications':'applications','place-documents':'documents','place-recent':'recent','place-desktop':'desktop','place-trash':'trash'};
  if(places[command]){openSeekerSection(places[command]);return;}
  if(command==='view-icons'||command==='view-large-icons'){setSeekerView('large-icons');return;}
  if(command==='view-small-icons'){setSeekerView('small-icons');return;}
  if(command==='view-list'){setSeekerView('list');return;}
  if(command==='view-details'){setSeekerView('details');return;}
  if(command.startsWith('view-')){setSeekerView(command.slice('view-'.length));return;}
  if(command==='refresh'){renderSeekerWindow(win);return;}
  if(command==='new-folder'||command==='new-text'){
    const parentId=getSeekerFolderIdFromSection(section),containerEl=parentId?shell.querySelector('[data-seeker-items="1"]'):null;
    const created=command==='new-folder'?createFolder({parentId:parentId,containerEl:containerEl}):createTxtFile({parentId:parentId,containerEl:containerEl});
    if(created){seeker.selectedKeys=['fs:'+created.id];seeker.selectedKey='fs:'+created.id;renderSeekerWindow(win);}return;
  }
  if(command==='open'){if(selected.length===1)openSeekerItem(selected[0]);return;}
  if(command==='rename'){beginSeekerRename(win,shell);return;}
  if(command==='delete'){
    const ids=selected.filter(item=>item.kind==='folder'||item.kind==='txt').map(item=>item.id);
    seeker.selectedKeys=[];seeker.selectedKey='';moveIconsToTrash(ids);renderSeekerWindow(win);return;
  }
  if(command==='restore-selected'){
    const restorable=selected.filter(item=>isSeekerEntryRestorable(item,selected)),ids=restorable.map(item=>item.id);
    restoreFromTrash(ids);
    seeker.selectedKeys=selected.filter(item=>state.trash.has(item.id)).map(item=>item.key);
    seeker.selectedKey=seeker.selectedKeys[seeker.selectedKeys.length-1]||'';
    state.trashSelection=new Set(selected.filter(item=>state.trash.has(item.id)).map(item=>item.id));
    renderSeekerWindow(win);return;
  }
  if(command==='empty-trash'){requestEmptyTrashConfirmation(win);return;}
  if(command==='close'){win.querySelector('.title-controls [data-action="close"]')?.click();return;}
  if(command==='about'){openApp('about');return;}
}

function renderSeekerWindow(winEl){
  const win=winEl||document.getElementById('win_seeker');if(!win)return;
  const shell=win.querySelector('[data-seeker-shell="1"]');if(!shell)return;
  const seeker=ensureSeekerState(),isBliss98=document.body.dataset.theme==='bliss98';
  let section=normalizeSeekerSection(seeker.section);
  if(!isBliss98&&(section===SEEKER_COMPUTER_SECTION||section===SEEKER_COMPUTER_HD_SECTION||seeker.history.some(item=>item===SEEKER_COMPUTER_SECTION||item===SEEKER_COMPUTER_HD_SECTION))){
    const previousIndex=clamp(seeker.historyIndex,0,Math.max(0,seeker.history.length-1));
    const mappedHistory=[];let mappedIndex=0;
    seeker.history.forEach((item,index)=>{
      const mapped=item===SEEKER_COMPUTER_SECTION||item===SEEKER_COMPUTER_HD_SECTION?'desktop':item;
      if(mappedHistory[mappedHistory.length-1]!==mapped)mappedHistory.push(mapped);
      if(index<=previousIndex)mappedIndex=mappedHistory.length-1;
    });
    const mappedSection=section===SEEKER_COMPUTER_SECTION||section===SEEKER_COMPUTER_HD_SECTION?'desktop':section;
    if(mappedHistory[mappedIndex]!==mappedSection){
      if(mappedHistory[mappedHistory.length-1]!==mappedSection)mappedHistory.push(mappedSection);
      mappedIndex=mappedHistory.length-1;
    }
    seeker.history=mappedHistory.length?mappedHistory:['desktop'];
    seeker.historyIndex=clamp(mappedIndex,0,seeker.history.length-1);
    section=mappedSection;
  }
  seeker.section=section;
  const meta=getSeekerSectionMeta(section),query=(seeker.search||'').trim().toLowerCase(),allItems=getSeekerItemsBySection(section);
  let filtered=query?allItems.filter(item=>(item.label+' '+(item.subtitle||'')).toLowerCase().includes(query)):allItems;
  const displayView=getSeekerViewForTheme(),isTableView=displayView==='details'||(displayView==='list'&&!isBliss98);
  if(isTableView||displayView==='list')filtered=sortSeekerEntries(filtered,section);
  shell._seekerItems=filtered;
  win.classList.toggle('b98-seeker-window',isBliss98);
  win.classList.toggle('bliss98-ui',isBliss98);
  win.querySelectorAll('.title-controls .wctl').forEach(control=>control.classList.toggle('b98-window-control',isBliss98));
  const windowTitle=win.querySelector('.title-left strong');if(windowTitle)windowTitle.textContent=isBliss98?meta.title+' — '+t('app.seeker'):t('app.seeker');
  const titleIcon=win.querySelector('[data-win-title-icon="1"]');if(titleIcon&&isBliss98)titleIcon.innerHTML=getThemedIconHtml({id:'seeker-title-'+meta.id,icon:'folder',iconFile:meta.icon},meta.title,16);
  const locationName=shell.querySelector('[data-seeker-location-name="1"]'),mainTitle=shell.querySelector('[data-seeker-main-title="1"]');
  const itemsHost=shell.querySelector('[data-seeker-items="1"]'),search=shell.querySelector('[data-seeker-search="1"]'),empty=shell.querySelector('[data-seeker-trash-empty="1"]');
  if(search&&search.value!==seeker.search)search.value=seeker.search;
  if(locationName)locationName.textContent=meta.title;if(mainTitle)mainTitle.textContent=meta.title;
  renderSeekerBreadcrumbs(shell,section);
  renderSeekerAddressMenu(shell,section);
  const addressIcon=shell.querySelector('[data-seeker-address-icon="1"]');
  if(addressIcon)addressIcon.innerHTML=getThemedIconHtml({id:'seeker-address-'+meta.id,icon:'app',iconFile:meta.icon},meta.title,16);

  if(itemsHost){
    itemsHost.classList.toggle('seeker-items-list',displayView==='list');
    itemsHost.classList.toggle('seeker-items-icons',displayView==='icons'||displayView==='large-icons');
    itemsHost.classList.toggle('seeker-items-large-icons',displayView==='large-icons'||displayView==='icons');
    itemsHost.classList.toggle('seeker-items-small-icons',displayView==='small-icons');
    itemsHost.classList.toggle('seeker-items-details',isTableView);
    if(itemsHost.dataset.trashContextBound!=='1'){
      itemsHost.dataset.trashContextBound='1';
      itemsHost.addEventListener('contextmenu',e=>{
        if(normalizeSeekerSection(ensureSeekerState().section)!=='trash')return;
        e.preventDefault();e.stopPropagation();
        const targetItem=e.target.closest?.('[data-seeker-item]');
        if(targetItem){const entry=(shell._seekerItems||[]).find(item=>item.key===targetItem.dataset.seekerItem);if(entry&&!state.trashSelection.has(entry.id)){state.trashSelection=new Set([entry.id]);seeker.selectedKeys=[entry.key];updateSeekerSelectionPresentation(shell);}}
        openCtxMenu(e.clientX,e.clientY,'trash',null,{selectedIds:Array.from(state.trashSelection)});
      });
    }
    if(!filtered.length)itemsHost.innerHTML='<div class="seeker-empty b98-seeker-empty" data-i18n="'+(section==='trash'?'seeker.trash.emptyState':'seeker.empty')+'">'+escapeHTML(section==='trash'?t('seeker.trash.emptyState'):t('seeker.empty'))+'</div>';
    else if(isTableView)itemsHost.innerHTML=renderSeekerDetailsTable(filtered,section);
    else itemsHost.innerHTML=filtered.map(item=>'<button class="seeker-item seeker-item-card b98-seeker-item" type="button" data-seeker-item="'+escapeHTML(item.key)+'" aria-pressed="'+seeker.selectedKeys.includes(item.key)+'" aria-selected="'+seeker.selectedKeys.includes(item.key)+'"><span class="seeker-item-icon pixel">'+(item.iconHtml||'')+'</span><span class="seeker-item-label b98-file-label" title="'+escapeHTML(item.label)+'">'+escapeHTML(item.label)+'</span></button>').join('');
    updateSeekerListColumns(itemsHost);
    if(!itemsHost._seekerListResizeObserver&&typeof ResizeObserver==='function'){
      itemsHost._seekerListResizeObserver=new ResizeObserver(()=>updateSeekerListColumns(itemsHost));
      itemsHost._seekerListResizeObserver.observe(itemsHost);
    }
    itemsHost.querySelectorAll('[data-seeker-item]').forEach(itemEl=>makeSeekerItemDraggable(itemEl,shell));
    installRubberbandSelection(itemsHost,'[data-seeker-item]',()=>ensureSeekerState().selectedKeys,keys=>{
      seeker.selectedKeys=keys;
      if(section==='trash')state.trashSelection=new Set((shell._seekerItems||[]).filter(item=>keys.includes(item.key)).map(item=>item.id));
      updateSeekerSelectionPresentation(shell);
    });
  }
  if(empty){empty.classList.toggle('hidden',section!=='trash');empty.disabled=section!=='trash'||state.trash.size===0;}
  const trashGuidance=shell.querySelector('[data-seeker-trash-guidance="1"]');
  if(trashGuidance){
    trashGuidance.classList.toggle('hidden',section!=='trash');
    const emptyPrompt=trashGuidance.querySelector('[data-seeker-trash-empty-prompt]'),emptyState=trashGuidance.querySelector('[data-seeker-trash-empty-state]'),restorePrompt=trashGuidance.querySelector('[data-seeker-trash-restore-prompt]');
    if(emptyPrompt)emptyPrompt.classList.toggle('hidden',state.trash.size===0);
    if(emptyState)emptyState.classList.toggle('hidden',state.trash.size>0);
    if(restorePrompt)restorePrompt.classList.toggle('hidden',!isSeekerCommandEnabled('restore-selected',shell,section));
  }
  shell.querySelectorAll('[data-seeker-view]').forEach(button=>{
    const buttonView=button.dataset.seekerView==='icons'?'large-icons':button.dataset.seekerView;
    const active=isBliss98?buttonView===seeker.view:(buttonView==='small-icons'||buttonView==='large-icons'?displayView==='icons':displayView==='list');
    button.classList.toggle('pressed',active);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-checked',String(active));
  });
  shell.querySelectorAll('[data-seeker-open]').forEach(button=>button.classList.toggle('active',normalizeSeekerSection(button.dataset.seekerOpen||'desktop')===section));
  updateSeekerSelectionPresentation(shell);
}

function initSeekerWindow(winEl){
  const win=winEl||document.getElementById('win_seeker');if(!win)return;
  const shell=win.querySelector('[data-seeker-shell="1"]');if(!shell)return;ensureSeekerState();ensureSeekerPopupLayer(win,shell);
  if(!shell.dataset.seekerBound){
    shell.dataset.seekerBound='1';
    shell.addEventListener('click',e=>{
      const target=getEventTargetEl(e);if(!target?.closest)return;
      const addressToggle=target.closest('[data-seeker-address-toggle]');
      if(addressToggle){
        const menu=shell.querySelector('[data-seeker-address-menu="1"]'),open=menu?.classList.contains('hidden');
        if(open&&menu)positionSeekerPopup(shell,menu,shell.querySelector('.b98-seeker-address-well'),'left');else menu?.classList.add('hidden');addressToggle.setAttribute('aria-expanded',String(!!open));
        shell.querySelector('.b98-seeker-view-menu')?.classList.add('hidden');shell.querySelector('[data-seeker-views-toggle]')?.setAttribute('aria-expanded','false');
        if(open)menu?.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});return;
      }
      const viewsToggle=target.closest('[data-seeker-views-toggle]');
      if(viewsToggle){
        const menu=shell.querySelector('.b98-seeker-view-menu'),open=menu?.classList.contains('hidden');
        if(open&&menu)positionSeekerPopup(shell,menu,viewsToggle,'left');else menu?.classList.add('hidden');viewsToggle.setAttribute('aria-expanded',String(!!open));
        shell.querySelector('[data-seeker-address-menu="1"]')?.classList.add('hidden');shell.querySelector('[data-seeker-address-toggle]')?.setAttribute('aria-expanded','false');
        if(open)menu?.querySelector('.menu-item')?.focus({preventScroll:true});return;
      }
      const sort=target.closest('[data-seeker-sort]');
      if(sort){setSeekerSort(sort.dataset.seekerSort);return;}
      const command=target.closest('[data-seeker-command]');
      if(command){if(command.disabled)return;runSeekerCommand(command.dataset.seekerCommand,win,shell);return;}
      const place=target.closest('[data-seeker-open]');if(place?.dataset){if(place.closest('.b98-seeker-address-menu')){shell.querySelector('[data-seeker-address-menu="1"]')?.classList.add('hidden');shell.querySelector('[data-seeker-address-toggle]')?.setAttribute('aria-expanded','false');}openSeekerSection(place.dataset.seekerOpen||'desktop');return;}
      const empty=target.closest('[data-seeker-trash-empty]');if(empty){runSeekerCommand('empty-trash',win,shell);return;}
      const nav=target.closest('[data-seeker-nav]');if(nav?.dataset){moveSeekerHistory(nav.dataset.seekerNav==='back'?-1:1);return;}
      const view=target.closest('[data-seeker-view]');if(view?.dataset){const keyboardActivation=Number(e.detail||0)===0,trigger=shell.querySelector('[data-seeker-views-toggle]');setSeekerView(view.dataset.seekerView);shell.querySelector('.b98-seeker-view-menu')?.classList.add('hidden');trigger?.setAttribute('aria-expanded','false');if(keyboardActivation)trigger?.focus({preventScroll:true});return;}
      const element=target.closest('[data-seeker-item]');
      if(!element){
        if(target.closest('[data-seeker-items="1"]')){const seeker=ensureSeekerState();seeker.selectedKeys=[];seeker.selectedKey='';if(normalizeSeekerSection(seeker.section)==='trash')state.trashSelection=new Set();updateSeekerSelectionPresentation(shell);}
        return;
      }
      if(element.dataset.dragged==='1'){element.dataset.dragged='0';return;}
      const key=element.dataset.seekerItem,entry=(shell._seekerItems||[]).find(item=>item.key===key);if(!entry)return;
      const seeker=ensureSeekerState();selectSeekerItem(shell,key,e.ctrlKey||e.metaKey);
      if(Number(e.detail||0)===0){openSeekerItem(entry);seeker.lastClickKey='';seeker.lastClickTs=0;return;}
      const now=Date.now(),isDouble=seeker.lastClickKey===key&&now-seeker.lastClickTs<=420;
      seeker.lastClickKey=key;seeker.lastClickTs=now;
      if(isDouble){openSeekerItem(entry);seeker.lastClickKey='';seeker.lastClickTs=0;}
    });
    shell.addEventListener('keydown',e=>{
      const addressMenu=shell.querySelector('[data-seeker-address-menu="1"]'),viewMenu=shell.querySelector('.b98-seeker-view-menu');
      const activePopover=addressMenu&&!addressMenu.classList.contains('hidden')?addressMenu:(viewMenu&&!viewMenu.classList.contains('hidden')?viewMenu:null);
      if(e.key==='Escape'&&activePopover){
        activePopover.classList.add('hidden');shell.querySelector('[data-seeker-address-toggle]')?.setAttribute('aria-expanded','false');shell.querySelector('[data-seeker-views-toggle]')?.setAttribute('aria-expanded','false');
        (activePopover===addressMenu?shell.querySelector('[data-seeker-address-toggle]'):shell.querySelector('[data-seeker-views-toggle]'))?.focus();e.preventDefault();return;
      }
      if(activePopover===addressMenu&&e.target.closest?.('[data-seeker-address-menu="1"]')){
        const options=Array.from(addressMenu.querySelectorAll('[role="option"]')).filter(option=>!option.disabled);
        const current=options.indexOf(document.activeElement);let next=current;
        if(e.key==='ArrowDown')next=(current+1+options.length)%options.length;
        else if(e.key==='ArrowUp')next=(current-1+options.length)%options.length;
        else if(e.key==='Home')next=0;
        else if(e.key==='End')next=options.length-1;
        else if(e.key==='Enter'||e.key===' '){e.preventDefault();document.activeElement?.click();return;}
        else next=-1;
        if(next>=0&&options[next]){e.preventDefault();options[next].focus({preventScroll:true});options[next].scrollIntoView({block:'nearest'});return;}
      }
      if(activePopover===viewMenu&&e.target.closest?.('.b98-seeker-view-menu')){
        const options=Array.from(viewMenu.querySelectorAll('[data-seeker-view]')).filter(option=>!option.disabled),current=options.indexOf(document.activeElement);let next=current;
        if(e.key==='ArrowDown')next=(current+1+options.length)%options.length;
        else if(e.key==='ArrowUp')next=(current-1+options.length)%options.length;
        else if(e.key==='Home')next=0;
        else if(e.key==='End')next=options.length-1;
        else if(e.key==='Enter'||e.key===' '){e.preventDefault();document.activeElement?.click();return;}
        else next=-1;
        if(next>=0&&options[next]){e.preventDefault();options[next].focus({preventScroll:true});return;}
      }
      const element=e.target.closest?.('[data-seeker-item]');
      if(!element)return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        const items=Array.from(shell.querySelectorAll('[data-seeker-item]')).filter(item=>item.getClientRects().length),current=element.getBoundingClientRect();
        const originX=current.left+current.width/2,originY=current.top+current.height/2,vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        const next=items.map(item=>{const rect=item.getBoundingClientRect(),dx=rect.left+rect.width/2-originX,dy=rect.top+rect.height/2-originY,primary=dx*vector[0]+dy*vector[1],secondary=Math.abs(dx*vector[1]-dy*vector[0]);return{item,primary,secondary};}).filter(candidate=>candidate.primary>0).sort((a,b)=>a.primary-b.primary||a.secondary-b.secondary)[0]?.item;
        if(next){e.preventDefault();next.focus({preventScroll:true});next.scrollIntoView({block:'nearest',inline:'nearest'});selectSeekerItem(shell,next.dataset.seekerItem,false);}return;
      }
      if(e.key===' '){e.preventDefault();selectSeekerItem(shell,element.dataset.seekerItem,false);return;}
      if(e.key!=='Enter')return;
      e.preventDefault();
      const entry=(shell._seekerItems||[]).find(item=>item.key===element.dataset.seekerItem);
      if(entry){selectSeekerItem(shell,entry.key,false);openSeekerItem(entry);}
    });
    if(!win.dataset.seekerKeyboardBound){
      win.dataset.seekerKeyboardBound='1';
      win.addEventListener('keydown',e=>{
        if(document.body.dataset.theme!=='bliss98')return;
        const keyTarget=e.target;
        const editingTarget=keyTarget?.matches?.('input, textarea, select, [contenteditable="true"]');
        if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='a'&&!editingTarget){e.preventDefault();runSeekerCommand('select-all',win,shell);return;}
        const trigger=e.target.closest?.('.b98-seeker-menubar span[data-menu]');
        if(trigger&&['Enter',' ','ArrowDown'].includes(e.key)){e.preventDefault();openWindowMenu(win,trigger.dataset.menu,trigger);return;}
        const drop=win.querySelector('.menu-drop');
        if(!drop||drop.classList.contains('hidden')||state.menuOpen?.winId!=='seeker')return;
        const triggerForMenu=win.querySelector('.b98-seeker-menubar span[data-menu="'+state.menuOpen.menuKey+'"]');
        const active=document.activeElement;
        if(e.key==='Escape'){
          const parent=active.closest?.('.menu-sub')?.parentElement||drop.querySelector('.has-sub.is-open');
          if(parent?.classList.contains('has-sub')){
            e.preventDefault();e.stopPropagation();parent.dataset.subDismissed='true';parent.classList.remove('is-open');parent.setAttribute('aria-expanded','false');parent.querySelector(':scope > .menu-sub')?.style.setProperty('display','none');parent.focus({preventScroll:true});return;
          }
          e.preventDefault();e.stopPropagation();closeWindowMenu();triggerForMenu?.focus();return;
        }
        if(active.classList?.contains('has-sub')&&['Enter',' ','ArrowRight'].includes(e.key)){
          e.preventDefault();delete active.dataset.subDismissed;active.classList.add('is-open');active.setAttribute('aria-expanded','true');active.querySelector(':scope > .menu-sub')?.style.removeProperty('display');window.__bliss98PositionClassicSeekerSubmenu?.(win,active);active.querySelector('.menu-item:not(:disabled)')?.focus({preventScroll:true});return;
        }
        const visibleItems=()=>Array.from(drop.querySelectorAll('.menu-item')).filter(item=>!item.disabled&&item.getClientRects().length);
        const items=visibleItems(),index=items.indexOf(active);let next=null;
        if(e.key==='ArrowDown')next=items[(index+1+items.length)%items.length];
        if(e.key==='ArrowUp')next=items[(index-1+items.length)%items.length];
        if(e.key==='Home')next=items[0];if(e.key==='End')next=items[items.length-1];
        if(e.key==='ArrowLeft'&&active.closest('.menu-sub')){
          const parent=active.closest('.has-sub');if(parent){parent.dataset.subDismissed='true';parent.classList.remove('is-open');parent.setAttribute('aria-expanded','false');parent.querySelector(':scope > .menu-sub')?.style.setProperty('display','none');}next=parent;
        }else if(['ArrowLeft','ArrowRight'].includes(e.key)&&index>=0&&!active.closest('.menu-sub')){
          const triggers=Array.from(win.querySelectorAll('.b98-seeker-menubar span[data-menu]')),current=triggers.indexOf(triggerForMenu);
          const nextTrigger=triggers[(current+(e.key==='ArrowRight'?1:triggers.length-1))%triggers.length];if(nextTrigger){openWindowMenu(win,nextTrigger.dataset.menu,nextTrigger);e.preventDefault();return;}
        }
        if(next){e.preventDefault();next.focus({preventScroll:true});next.scrollIntoView?.({block:'nearest'});return;}
        if((e.key==='Enter'||e.key===' ')&&active.matches?.('.menu-item:not(:disabled)')){e.preventDefault();active.click();}
      });
    }
    if(!win.dataset.seekerPopupResizeBound){
      win.dataset.seekerPopupResizeBound='1';
      const reposition=()=>repositionOpenSeekerPopups(win,shell);
      window.addEventListener('resize',reposition,{passive:true});
      if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(reposition);observer.observe(shell);shell._seekerPopupResizeObserver=observer;}
    }
    if(!window.__bliss98SeekerPopoverCloserBound){
      window.__bliss98SeekerPopoverCloserBound=true;
      document.addEventListener('click',event=>{
        const currentShell=document.querySelector('#win_seeker [data-seeker-shell="1"]');if(!currentShell)return;
        if(event.target.closest?.('.b98-seeker-address-well, .b98-seeker-views, .b98-seeker-address-menu, .b98-seeker-view-menu, .menu-drop'))return;
        currentShell.querySelector('[data-seeker-address-menu="1"]')?.classList.add('hidden');currentShell.querySelector('[data-seeker-address-toggle]')?.setAttribute('aria-expanded','false');
        currentShell.querySelector('.b98-seeker-view-menu')?.classList.add('hidden');currentShell.querySelector('[data-seeker-views-toggle]')?.setAttribute('aria-expanded','false');
      });
    }
    const search=shell.querySelector('[data-seeker-search="1"]');
    if(search)search.addEventListener('input',()=>{ensureSeekerState().search=search.value||'';renderSeekerWindow(win);});
  }
  renderSeekerWindow(win);
}

function applyScanlines(){
  document.body.classList.toggle('scanlines', state.settings.scanlines);
  saveScanlines();
  updateScanlinesButtons();
  window.BlissPlatinumControlStrip?.refreshDisplayState();
}

function applyRetroGlow(){
  document.body.classList.toggle('retro-glow', state.settings.retroGlow);
  updateRetroGlowPalette();
  saveRetroGlow();
  updateRetroGlowButtons();
}

function applyOldCrt(){
  document.documentElement.classList.toggle('old-crt', state.settings.oldCrt);
  document.body.classList.toggle('old-crt', state.settings.oldCrt);
  saveOldCrt();
  updateOldCrtButtons();
  window.BlissPlatinumControlStrip?.refreshDisplayState();
}

function applyDarkMode(){
  const isBlissOS = state.settings.theme === 'blissos';
  document.body.classList.toggle('dark', !isBlissOS && state.settings.darkMode);
  document.body.dataset.blissosMode = (isBlissOS && state.settings.blissosDarkMode) ? 'dark' : 'classic';
  applyBlissOSAqua();
  refreshSnakeTilePalette();
  if(!isBlissOS) saveDarkMode();
  updateDarkModeButtons();
  if(isBlissOS) updateBlissOSDarkButtons();
  renderCtxMenu();
  applyTitlebarTheme();
}

function applyWindowState(winEl, appId){
  if(appId === 'music') applyMusicState(winEl);
  if(appId === 'clothes') applyClothesState(winEl);
  if(appId === 'mediaplayer') applyMediaplayerState(winEl);
  if(appId === 'diev') applyDievState(winEl);
  if(appId === 'art') applyArtState(winEl);
}

function getPoemById(id){
  return POEMS.find(p => p.id === id) || null;
}

function getPoemTitle(poem){
  if(!poem) return '';
  return state.lang === 'en' ? (poem.title_en || poem.title) : poem.title;
}

function getPoemBody(poem, lang){
  if(!poem) return '';
  if(lang === 'pt') return poem.body_pt || poem.body_en || '';
  return poem.body_en || poem.body_pt || '';
}

// Context menu state
let ctxState = { open:false, target:'desktop', appId:null, itemType:null, parentId:null, containerEl:null, dockId:null, selectedIds:[], lastX:0, lastY:0 };

function renderCtxMenu(){
  const menu = $('#ctxMenu');
  if(!menu) return;

  const isIcon = ctxState.target === 'icon' && !!ctxState.appId;
  const isDock = ctxState.target === 'dock' && !!ctxState.appId;
  const isTrashMenu = ctxState.target === 'trash';
  const isBliss98Theme = state.settings.theme === 'bliss98';
  const fsItem = ctxState.appId ? getFsItem(ctxState.appId) : null;
  const itemType = ctxState.itemType || (fsItem ? fsItem.type : null);
  const gridMark = state.gridSnap ? '✓' : '';

  const items = [];
  if(isDock){
    const disableRemove = ctxState.itemType === 'trash' || ctxState.appId === 'trash' || (ctxState.itemType === 'app' && ctxState.appId === 'seeker');
    if(ctxState.itemType === 'trash' || ctxState.appId === 'trash'){
      items.push({ action:'emptyTrash', label:t('ctx.emptyTrash'), disabled:state.trash.size === 0 });
      items.push({ sep:true });
    }
    items.push({ action:'removeDock', label:t('ctx.removeDock'), disabled: disableRemove });
    menu.innerHTML = items.map(it => {
      if(it.sep) return `<div class="ctx-sep"></div>`;
      const check = it.check ? `<span class="ctx-check" aria-hidden="true">${it.check}</span>` : `<span class="ctx-check" aria-hidden="true"></span>`;
      const right = it.right ? `<span class="ctx-shortcut">${it.right}</span>` : `<span class="ctx-shortcut"></span>`;
      const disabled = it.disabled ? ' disabled' : '';
      return `
        <button class="ctx-item${disabled}" type="button" role="menuitem" data-ctx-action="${it.action}" ${it.disabled ? 'disabled' : ''}>
          <span class="ctx-left">${check}<span>${it.label}</span></span>
          ${right}
        </button>
      `;
    }).join('');
    return;
  }
  if(isTrashMenu){
    const selectedTrashIds = Array.from(state.trashSelection || []).filter(id => state.trash.has(id));
    const restoreLabel = selectedTrashIds.length
      ? t('ctx.restoreSelectedItems')
      : t('ctx.restoreAllItems');
    items.push({ action:'refresh', label:t('ctx.refresh') });
    items.push({ action:'emptyTrash', label:t('ctx.emptyTrash'), disabled:state.trash.size === 0 });
    items.push({
      action:'restoreTrashItems',
      label:restoreLabel,
      disabled:state.trash.size === 0 || (selectedTrashIds.length === 0 && ctxState.selectedIds.length > 0),
    });
    if(isIcon){
      items.push({ sep:true });
      items.push({ action:'open', label:t('ctx.open') });
      const docked = isDockItemPresent('trash', 'trash');
      items.push({ action:'addDock', label:docked ? t('ctx.alreadyDock') : t('ctx.addDock'), disabled:docked });
    }
  } else if(isIcon){
    items.push({ action:'open', label:t('ctx.open') });
    if(ctxState.appId === 'trash'){
      items.push({ action:'emptyTrash', label:t('ctx.emptyTrash'), disabled:state.trash.size === 0 });
      const docked = isDockItemPresent('trash', 'trash');
      items.push({ action:'addDock', label:docked ? t('ctx.alreadyDock') : t('ctx.addDock'), disabled:docked });
    } else {
      items.push({ sep:true });
      items.push({ action:'rename', label:t('ctx.rename') });
      items.push({ action:'crop', label:t('ctx.crop') });
      items.push({ action:'copy', label:t('ctx.copy') });
      if(itemType === 'txt'){
        items.push({ action:'duplicateTxt', label:t('ctx.duplicateTxt') });
      }
      if(!isBliss98Theme && isDockableItem(itemType, ctxState.appId)){
        const dockType = itemType === 'app' ? 'app' : itemType;
        const docked = isDockItemPresent(dockType, ctxState.appId);
        const lockedDockItem = dockType === 'app' && ctxState.appId === 'seeker';
        if(lockedDockItem && docked){
          items.push({ action:'addDock', label:t('ctx.alreadyDock'), disabled:true });
        } else {
          items.push({ action: docked ? 'removeDock' : 'addDock', label: t(docked ? 'ctx.removeDock' : 'ctx.addDock') });
        }
      }
      items.push({ sep:true });
      items.push({ action:'moveTrash', label:t('ctx.moveTrash') });
      items.push({ sep:true });
    }
  }

  if(!isIcon && !isTrashMenu){
    items.push({ action:'newTxt', label:t('ctx.newTextFile') });
    items.push({ action:'newFolder', label:t('ctx.newFolder') });
    if(ctxState.target === 'desktop') items.push({ action:'refresh', label:t('ctx.refresh') });
    items.push({ sep:true });
    items.push({ action:'arrange', label:t('ctx.arrange') });
    if(ctxState.parentId == null){
      items.push({ action:'grid', label:t('ctx.grid'), check:gridMark });
      items.push({ action:'largeDesktopIcons', label:t('ctx.largeIcons'), check:state.settings.largeDesktopIcons !== false ? '✓' : '' });
      items.push({ action:'desktopIcons', label:t('ctx.showDesktopIcons'), check:(state.settings.showDesktopIcons !== false) ? '✓' : '' });
      items.push({ action:'wallpaper', label:t('ctx.wallpaper') });
      items.push({ sep:true });
      items.push({ action:'settings', label:t('ctx.settings') });
      items.push({ action:'language', label:t('ctx.language'), right: state.lang.toUpperCase() });
      items.push({ action:'about', label:t('ctx.about') });
      items.push({ sep:true });
      items.push({ action:'logoff', label:t('ctx.logoff') });
    }
  }

  menu.innerHTML = items.map(it => {
    if(it.sep) return `<div class="ctx-sep"></div>`;
    const check = it.check ? `<span class="ctx-check" aria-hidden="true">${it.check}</span>` : `<span class="ctx-check" aria-hidden="true"></span>`;
    const right = it.right ? `<span class="ctx-shortcut">${it.right}</span>` : `<span class="ctx-shortcut"></span>`;
    const disabled = it.disabled ? ' disabled' : '';
    return `
      <button class="ctx-item${disabled}" type="button" role="menuitem" data-ctx-action="${it.action}" ${it.disabled ? 'disabled' : ''}>
        <span class="ctx-left">${check}<span>${it.label}</span></span>
        ${right}
      </button>
    `;
  }).join('');
}

function positionCtxMenu(x, y){
  const menu = $('#ctxMenu');
  if(!menu) return;
  const area = $('#desktopArea').getBoundingClientRect();

  menu.classList.remove('hidden');
  menu.style.left = '0px';
  menu.style.top = '0px';
  const rect = menu.getBoundingClientRect();

  const maxX = area.left + area.width - rect.width - 6;
  const maxY = area.top + area.height - rect.height - 6;

  const px = clamp(x, area.left + 6, maxX);
  const py = clamp(y, area.top + 6, area.top + area.height - rect.height - 6);

  menu.style.left = (px - area.left) + 'px';
  menu.style.top = (py - area.top) + 'px';
}

function openCtxMenu(x, y, target='desktop', appId=null, opts = {}){
  if($('#desktop').classList.contains('hidden')) return;
  ctxState = {
    open: true,
    target,
    appId,
    itemType: opts.itemType || null,
    parentId: opts.parentId === undefined ? null : opts.parentId,
    containerEl: opts.containerEl || null,
    dockId: opts.dockId || null,
    selectedIds: Array.isArray(opts.selectedIds) ? opts.selectedIds.slice() : [],
    lastX: Number.isFinite(x) ? x : 0,
    lastY: Number.isFinite(y) ? y : 0,
  };
  closeStartMenu();
  closeWindowMenu();
  renderCtxMenu();
  positionCtxMenu(x, y);
  const menu = $('#ctxMenu');
  if(menu){
    menu.classList.remove('hidden');
    menu.setAttribute('tabindex', '-1');
    if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
    menu.focus();
  }
}

function closeCtxMenu(){
  const menu = $('#ctxMenu');
  if(!menu) return;
  menu.classList.add('hidden');
  ctxState = { open:false, target:'desktop', appId:null, itemType:null, parentId:null, containerEl:null, dockId:null, selectedIds:[], lastX:0, lastY:0 };
}

function commitDesktopFsRename(fsItem, value, labelEl){
  let next = String(value || '').trim();
  if(!next) return;
  if(fsItem.type === 'txt' && !next.toLowerCase().endsWith('.txt')) next += '.txt';
  const base = fsItem.type === 'txt' ? next.replace(/\.txt$/i, '') : next;
  const unique = fsItem.type === 'txt'
    ? makeUniqueName(fsItem.parentId, base, 'txt', fsItem.id)
    : makeUniqueName(fsItem.parentId, base, undefined, fsItem.id);
  upsertFsItem({ id:fsItem.id, name:unique }, { save:false, syncIconPos:false });
  saveDesktopFs();
  if(labelEl) labelEl.textContent = getDesktopIconDisplayLabel(unique);
  refreshOpenFolderWindows();
  refreshOpenTxtWindows(fsItem.id);
}

function startDesktopIconRename(id, currentValue, onCommit, opts = {}){
  const icon = Array.from(document.querySelectorAll('#iconGrid .icon')).find(el => el.dataset.appId === id);
  const label = icon?.querySelector(':scope > span');
  if(!label) return;
  const labelRect = label.getBoundingClientRect();
  const stack = document.elementsFromPoint(labelRect.left + labelRect.width / 2, labelRect.top + labelRect.height / 2);
  const iconIndex = stack.findIndex(el => icon.contains(el));
  const windowIndex = stack.findIndex(el => el.closest('.window') && !el.closest('.dock-genie-ghost'));
  if(iconIndex < 0 || (windowIndex >= 0 && windowIndex < iconIndex)) return;
  const input = document.createElement('textarea');
  input.rows = 1;
  input.className = 'icon-rename-input';
  input.value = currentValue;
  input.setAttribute('aria-label', t('dialog.rename.title'));
  icon.classList.add('renaming');
  const fitSize = ()=>{
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const style = getComputedStyle(input);
    if(context){
      context.font = style.font || `${style.fontSize} ${style.fontFamily}`;
      const textWidth = input.value.split(/\r?\n/).reduce((width, line)=>Math.max(width, context.measureText(line).width), 0);
      input.style.width = `${Math.min(164, Math.max(56, Math.ceil(textWidth + 20)))}px`;
    }
    input.style.height = 'auto';
    input.style.height = `${Math.max(input.scrollHeight, 26)}px`;
  };
  let finished = false;
  const finish = commit=>{
    if(finished) return;
    finished = true;
    const value = input.value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
    if(commit) onCommit(value, label);
    if(input.isConnected){
      input.replaceWith(label);
      icon.classList.remove('renaming');
    }
  };
  input.addEventListener('pointerdown', e=>e.stopPropagation());
  input.addEventListener('click', e=>e.stopPropagation());
  input.addEventListener('dblclick', e=>e.stopPropagation());
  input.addEventListener('keydown', e=>{
    e.stopPropagation();
    if(e.key === 'Enter'){ e.preventDefault(); finish(true); }
    else if(e.key === 'Escape'){ e.preventDefault(); finish(false); }
  });
  input.addEventListener('input', fitSize);
  input.addEventListener('blur', ()=>finish(true));
  label.replaceWith(input);
  fitSize();
  input.focus({ preventScroll:true });
  const selectLength = Number.isFinite(opts.selectLength) ? opts.selectLength : input.value.length;
  input.setSelectionRange(0, Math.max(0, Math.min(selectLength, input.value.length)));
}

function handleCtxAction(action){
  if(action === 'refresh'){
    renderIcons();
    refreshOpenFolderWindows();
    refreshOpenSeekerWindows();
    renderTrashWindow();
  }
  if(action === 'restoreTrashItems'){
    const selected = Array.from(state.trashSelection || []).filter(id => state.trash.has(id));
    restoreFromTrash(selected.length ? selected : Array.from(state.trash));
  }
  if(action === 'open' && ctxState.target === 'icon' && ctxState.appId){
    openIconById(ctxState.appId);
  }
  if(action === 'rename' && ctxState.target === 'icon' && ctxState.appId && ctxState.appId !== 'trash'){
    const fsItem = getFsItem(ctxState.appId);
    const isFsRename = fsItem && fsItem.type !== 'app' && fsItem.type !== 'virtual';
    if(isFsRename){
      const current = fsItem.name || '';
      startDesktopIconRename(ctxState.appId, current, (val, label)=>commitDesktopFsRename(fsItem, val, label), {
        selectLength:fsItem.type === 'txt' ? current.replace(/\.txt$/i, '').length : current.length,
      });
      return;
    }
    const app = getAppById(ctxState.appId);
    const virtual = getVirtualIconById(ctxState.appId);
    const key = app ? app.titleKey : (virtual ? virtual.titleKey : null);
    if(!key) return;
    const current = state.iconLabels[ctxState.appId] || t(key);
    const iconId = ctxState.appId;
    startDesktopIconRename(iconId, current, val=>{
      const next = String(val || '').trim();
      if(next) state.iconLabels[iconId] = next;
      else delete state.iconLabels[iconId];
      saveIconLabels();
      if(fsItem){
        upsertFsItem({ id: fsItem.id, name: state.iconLabels[fsItem.id] || t(key) }, { save: false, syncIconPos: false });
        saveDesktopFs();
      }
      renderIcons();
    });
  }
  if(action === 'crop' && ctxState.target === 'icon' && ctxState.appId){
    showMessage('dialog.notAvailable.title', 'dialog.notAvailable.body');
  }
  if(action === 'copy' && ctxState.target === 'icon' && ctxState.appId){
    const fsItem = getFsItem(ctxState.appId);
    const app = APPS.find(a => a.id === ctxState.appId);
    const label = fsItem ? getFsItemLabel(fsItem) : (app ? getIconLabel(app) : '');
    if(label){
      copyText(label).then(ok => ok && showMessage('dialog.copied.title', 'dialog.copied.body'));
    } else {
      showMessage('dialog.selectItem.title', 'dialog.selectItem.body');
    }
  }
  if(action === 'moveTrash' && ctxState.target === 'icon' && ctxState.appId){
    const ids = ctxState.selectedIds.includes(ctxState.appId) ? ctxState.selectedIds : [ctxState.appId];
    moveIconsToTrash(ids);
    refreshOpenFolderWindows();
  }
  if(action === 'emptyTrash' && (
    ctxState.target === 'trash' ||
    (ctxState.target === 'icon' && ctxState.appId === 'trash') ||
    (ctxState.target === 'dock' && (ctxState.itemType === 'trash' || ctxState.appId === 'trash'))
  )){
    const owner=document.getElementById('win_trash')||document.getElementById('win_seeker')||document.getElementById('win_'+state.activeAppId);
    requestEmptyTrashConfirmation(owner);
  }
  if(action === 'duplicateTxt' && ctxState.target === 'icon' && ctxState.appId){
    const dup = duplicateTxtFile(ctxState.appId);
    if(dup) openTxtFileWindow(dup.id);
  }
  if(action === 'addDock' && ctxState.appId){
    const type = ctxState.itemType === 'app' ? 'app' : ctxState.itemType;
    if(isDockableItem(type, ctxState.appId)){
      addDockItem(type, ctxState.appId);
    }
  }
  if(action === 'removeDock' && ctxState.appId){
    const type = ctxState.itemType === 'app' ? 'app' : ctxState.itemType;
    if(isDockableItem(type, ctxState.appId)){
      if(ctxState.appId === 'trash' || type === 'trash' || (type === 'app' && ctxState.appId === 'seeker')) return;
      removeDockItem(type, ctxState.appId);
    }
  }
  if(action === 'newTxt' && ctxState.target === 'desktop'){
    createTxtFile({ clientX: ctxState.lastX, clientY: ctxState.lastY, parentId: ctxState.parentId, containerEl: ctxState.containerEl, renameOnCreate:true });
  }
  if(action === 'newFolder' && ctxState.target === 'desktop'){
    createFolder({ clientX: ctxState.lastX, clientY: ctxState.lastY, parentId: ctxState.parentId, containerEl: ctxState.containerEl, renameOnCreate:true });
  }
  if(action === 'arrange') arrangeIcons(ctxState.parentId || null, ctxState.containerEl || null);
  if(action === 'grid'){
    state.gridSnap = !state.gridSnap;
    saveGridSnap();
    renderCtxMenu();
  }
  if(action === 'largeDesktopIcons'){
    setLargeDesktopIcons(!(state.settings.largeDesktopIcons !== false));
    renderCtxMenu();
  }
  if(action === 'desktopIcons'){
    setDesktopIconsVisible(!(state.settings.showDesktopIcons !== false));
    renderCtxMenu();
  }
  if(action === 'wallpaper'){
    openSettingsAndTab('appearance', 'settingsWallpaper');
  }
  if(action === 'settings') openApp('settings');
  if(action === 'language') toggleLang();
  if(action === 'about') openApp('about');
  if(action === 'logoff'){
    closeCtxMenu();
    closeStartMenu();
    doLogoff();
  }
}

// Long-press support (mobile/touch)
function installLongPress(el, getTarget){
  let timer = null;
  let start = null;
  let pointerId = null;
  const threshold = 8;
  const delay = 520;

  const clear = ()=>{
    if(timer){ clearTimeout(timer); timer = null; }
    start = null;
    if(pointerId !== null){
      try { el.releasePointerCapture(pointerId); } catch {}
      pointerId = null;
    }
  };

  el.addEventListener('pointerdown', (e)=>{
    if(e.pointerType !== 'touch') return;
    
    // Filter: if this is #desktopArea, don't start long-press if touch begins on interactive elements
    if(el.id === 'desktopArea'){
      const target = e.target;
      if(!target) return;
      // List of selectors to filter out (don't start long-press on these)
      const blockedSelectors = '.window, .icon, #startMenu, #ctxMenu, .menu-drop, .menu-sub, .modal, .blissos-menubar, .blissos-menu-drop, .blissos-appmenu-drop, .blissos-apple-menu';
      if(target.closest && target.closest(blockedSelectors)){
        return;
      }
    }
    
    start = { x:e.clientX, y:e.clientY };
    pointerId = e.pointerId;
    
    // Capture pointer to ensure pointerup/pointercancel arrives even if DOM changes
    try { el.setPointerCapture(pointerId); } catch {}
    
    timer = setTimeout(()=>{
      const tgt = getTarget ? getTarget() : { target:'desktop', appId:null };
      openCtxMenu(start.x, start.y, tgt.target, tgt.appId, { itemType: tgt.itemType, parentId: tgt.parentId, containerEl: tgt.containerEl });
      clear();
    }, delay);
  });

  el.addEventListener('pointermove', (e)=>{
    if(!start || !timer) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if(Math.hypot(dx,dy) > threshold){
      clear();
    }
  });

  el.addEventListener('pointerup', clear);
  el.addEventListener('pointercancel', clear);
}
