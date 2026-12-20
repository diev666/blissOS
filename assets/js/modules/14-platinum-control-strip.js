(function(global){
  'use strict';

  const PCS_ICON_SPRITE = './assets/themes/blissos/icons/platinum-control-strip.svg';
  // Emergency performance switch. Keep the implementation below for later investigation.
  const PCS_COLOR_FILTER_RUNTIME_ENABLED = false;
  const PCS_BAYER = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  const PCS_MODULES = Object.freeze([
    { id:'appearance', label:'controlStrip.appearance', icon:'appearance' },
    { id:'display', label:'controlStrip.display', icon:'display' },
    { id:'desktop-pictures', label:'controlStrip.desktopPictures', icon:'wallpaper' },
    { id:'monitor-colors', label:'controlStrip.monitorColors', icon:'colors' },
    { id:'control-panels', label:'controlStrip.controlPanels', icon:'panels' },
    { id:'music', label:'controlStrip.music', icon:'music' },
    { id:'sound', label:'controlStrip.sound', icon:'sound' }
  ]);
  const PCS_COLOR_MODES = Object.freeze([
    { id:'bw', label:'controlStrip.depth.bw', gray:true, levels:[2,2,2] },
    { id:'gray4', label:'controlStrip.depth.gray4', gray:true, levels:[4,4,4] },
    { id:'color4', label:'controlStrip.depth.color4', gray:false, levels:[2,2,1] },
    { id:'gray16', label:'controlStrip.depth.gray16', gray:true, levels:[16,16,16] },
    { id:'color16', label:'controlStrip.depth.color16', gray:false, levels:[4,2,2] },
    { id:'gray256', label:'controlStrip.depth.gray256', gray:true, levels:[256,256,256] },
    { id:'color256', label:'controlStrip.depth.color256', gray:false, levels:[8,8,4] },
    { id:'thousands', label:'controlStrip.depth.thousands', gray:false, levels:[32,32,32] },
    { id:'millions', label:'controlStrip.depth.millions', gray:false, levels:null }
  ]);
  const PCS_DEPTH_KEY = Object.freeze({
    bw:'bw', gray4:'gray4', color4:'color4', gray16:'gray16',
    color16:'color16', gray256:'gray256', color256:'color256',
    thousands:'thousands', millions:'millions'
  });
  const PCS_SCALABLE_TOKENS = Object.freeze([
    'height', 'module-width', 'icon-size', 'icon-gap', 'arrow-size',
    'close-size', 'scroll-size', 'cap-width', 'bevel'
  ]);

  let pcsRoot = null;
  let pcsPanel = null;
  let pcsModuleViewport = null;
  let pcsModuleList = null;
  let pcsPrevious = null;
  let pcsNext = null;
  let pcsFilterSvg = null;
  let pcsFilter = null;
  let pcsGrayMatrix = null;
  let pcsPatternImage = null;
  let pcsPatternTile = null;
  let pcsPatternComposite = null;
  let pcsAppliedFilterSignature = '';
  let pcsRedTransfer = null;
  let pcsGreenTransfer = null;
  let pcsBlueTransfer = null;
  let pcsOpaqueMatrix = null;
  let pcsAlphaComposite = null;
  let pcsActiveModule = '';
  let pcsResizePointer = null;
  let pcsSuppressResizeClick = false;
  let pcsOriginalDesktopFilter = null;
  let pcsMediaObserver = null;
  let pcsDocumentObservers = new Map();
  let pcsWatchedFrames = new WeakSet();
  let pcsMediaElements = new Set();
  let pcsLogicalMediaVolumes = new WeakMap();
  let pcsNativeVolumeDescriptor = null;
  let pcsLanguageRefresh = false;
  let pcsBaseScalableTokens = null;

  function pcsText(key){
    return typeof t === 'function' ? t(key) : key;
  }

  function pcsEscape(value){
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    })[character]);
  }

  function pcsIcon(id, className, viewBox){
    return '<svg class="' + (className || 'pcs-icon') + '" viewBox="' + (viewBox || '0 0 24 24') + '" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><use href="' +
      PCS_ICON_SPRITE + '#' + id + '"></use></svg>';
  }

  function pcsIsPlatinum(){
    return !!(state && state.settings && state.settings.theme === 'blissos' && !state.settings.blissosAqua);
  }

  function pcsVisualScale(){
    if(!pcsRoot) return 1;
    const scale = parseFloat(getComputedStyle(pcsRoot).getPropertyValue('--pcs-visual-scale'));
    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  }

  function pcsPreferences(){
    const settings = state.settings || {};
    return {
      expanded:settings.platinumControlStripExpanded !== false,
      width:Number.isFinite(settings.platinumControlStripWidth) ? settings.platinumControlStripWidth : pcsNaturalWidth(),
      depth:PCS_DEPTH_KEY[settings.platinumColorDepth] ? settings.platinumColorDepth : 'millions',
      dithering:settings.platinumDithering !== false,
      muted:!!settings.platinumMuted
    };
  }

  function pcsSizeScale(sizePercent){
    const percent = clamp(Math.round(Number(sizePercent) || 0), 0, 100);
    // Preserve the established Size default (58) as the original 100% geometry.
    return percent <= 58
      ? 0.75 + (0.25 * percent / 58)
      : 1 + (0.25 * (percent - 58) / 42);
  }

  function pcsApplyUserSettings(){
    if(!pcsRoot) return;
    if(!pcsBaseScalableTokens){
      const styles = getComputedStyle(pcsRoot);
      const availableTokens = Object.fromEntries(PCS_SCALABLE_TOKENS.map(name => {
        const value = parseFloat(styles.getPropertyValue('--pcs-' + name));
        return [name, Number.isFinite(value) ? value : null];
      }));
      if(Object.values(availableTokens).every(Number.isFinite)) pcsBaseScalableTokens = availableTokens;
    }
    const settings = state.settings || {};
    const size = Number.isFinite(Number(settings.dockSize)) ? settings.dockSize : 58;
    const scale = pcsSizeScale(size);
    pcsRoot.dataset.sizeScale = scale.toFixed(4);
    if(pcsBaseScalableTokens){
      PCS_SCALABLE_TOKENS.forEach(name => {
        const base = pcsBaseScalableTokens[name];
        pcsRoot.style.setProperty('--pcs-' + name, (base * scale) + 'px');
      });
    }
    const opacity = clamp(Number.isFinite(Number(settings.dockOpacity)) ? Number(settings.dockOpacity) : 100, 0, 100);
    pcsRoot.style.removeProperty('--pcs-surface-opacity');
    pcsRoot.style.opacity = String(opacity / 100);
  }

  function pcsNaturalWidth(){
    if(!pcsRoot) return 319;
    const styles = getComputedStyle(pcsRoot);
    const token = name => parseFloat(styles.getPropertyValue(name)) || 0;
    const width = token('--pcs-close-size') + token('--pcs-scroll-size') * 2 +
      token('--pcs-module-width') * PCS_MODULES.length + token('--pcs-cap-width');
    return width > 0 ? width : 319;
  }

  function pcsPersist(name, value){
    state.settings[name] = value;
    if(pcsIsPlatinum()){
      syncOsProfile();
    }
    pcsRefreshState();
  }

  function pcsStoreDesktopFilter(){
    const desktop = document.getElementById('desktop');
    if(!desktop || pcsOriginalDesktopFilter !== null) return;
    pcsOriginalDesktopFilter = {
      value:desktop.style.getPropertyValue('filter'),
      priority:desktop.style.getPropertyPriority('filter')
    };
  }

  function pcsSetDesktopFilter(value){
    const desktop = document.getElementById('desktop');
    if(!desktop) return;
    pcsStoreDesktopFilter();
    if(value){
      if(desktop.style.getPropertyValue('filter') !== value || desktop.style.getPropertyPriority('filter')){
        desktop.style.setProperty('filter', value);
      }
    } else if(pcsOriginalDesktopFilter && pcsOriginalDesktopFilter.value){
      if(desktop.style.getPropertyValue('filter') !== pcsOriginalDesktopFilter.value ||
          desktop.style.getPropertyPriority('filter') !== pcsOriginalDesktopFilter.priority){
        desktop.style.setProperty('filter', pcsOriginalDesktopFilter.value, pcsOriginalDesktopFilter.priority);
      }
    } else if(desktop.style.getPropertyValue('filter')){
      desktop.style.removeProperty('filter');
    }
  }

  function pcsSvgElement(name, attributes){
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes || {}).forEach(entry => element.setAttribute(entry[0], entry[1]));
    return element;
  }

  function pcsCreateFilter(){
    const desktop = document.getElementById('desktop');
    if(!desktop || pcsFilter) return;
    pcsFilterSvg = pcsSvgElement('svg', { class:'pcs-filter-defs', width:'0', height:'0', 'aria-hidden':'true', focusable:'false' });
    const defs = pcsSvgElement('defs');
    pcsFilter = pcsSvgElement('filter', {
      id:'pcs-spatial-color-depth',
      filterUnits:'userSpaceOnUse',
      primitiveUnits:'userSpaceOnUse',
      x:'-1%', y:'-1%', width:'102%', height:'102%',
      'color-interpolation-filters':'sRGB'
    });
    pcsGrayMatrix = pcsSvgElement('feColorMatrix', {
      type:'matrix',
      in:'SourceGraphic',
      values:'1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0',
      result:'pcs-base'
    });
    pcsPatternImage = pcsSvgElement('feImage', {
      x:'0', y:'0', width:'4', height:'4',
      preserveAspectRatio:'none',
      href:pcsDitherTileDataUri(),
      result:'pcs-bayer'
    });
    pcsPatternTile = pcsSvgElement('feTile', {
      in:'pcs-bayer', result:'pcs-bayer-tile'
    });
    pcsPatternComposite = pcsSvgElement('feComposite', {
      in:'pcs-base', in2:'pcs-bayer-tile', operator:'arithmetic',
      k1:'0', k2:'1', k3:'0', k4:'0',
      result:'pcs-dithered'
    });
    const transfer = pcsSvgElement('feComponentTransfer', { in:'pcs-dithered', result:'pcs-quantized' });
    pcsRedTransfer = pcsSvgElement('feFuncR', { type:'discrete', tableValues:'0 1' });
    pcsGreenTransfer = pcsSvgElement('feFuncG', { type:'discrete', tableValues:'0 1' });
    pcsBlueTransfer = pcsSvgElement('feFuncB', { type:'discrete', tableValues:'0 1' });
    transfer.append(pcsRedTransfer, pcsGreenTransfer, pcsBlueTransfer);
    pcsOpaqueMatrix = pcsSvgElement('feColorMatrix', {
      in:'pcs-quantized', type:'matrix',
      values:'1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1',
      result:'pcs-opaque'
    });
    pcsAlphaComposite = pcsSvgElement('feComposite', {
      in:'pcs-opaque', in2:'SourceAlpha', operator:'in'
    });
    pcsFilter.append(pcsGrayMatrix, pcsPatternImage, pcsPatternTile, pcsPatternComposite, transfer, pcsOpaqueMatrix, pcsAlphaComposite);
    pcsAppliedFilterSignature = '';
    defs.appendChild(pcsFilter);
    pcsFilterSvg.appendChild(defs);
    desktop.appendChild(pcsFilterSvg);
  }

  function pcsDitherTileDataUri(){
    const cells = [];
    for(let y=0; y<4; y++){
      for(let x=0; x<4; x++){
        const value = Math.round(((PCS_BAYER[y][x] + 0.5) / 16) * 255);
        cells.push('<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="rgb(' + value + ',' + value + ',' + value + ')"/>');
      }
    }
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4">' + cells.join('') + '</svg>');
  }

  function pcsTableValues(levels){
    if(levels <= 1) return '0';
    const values = [];
    for(let index=0; index<levels; index++) values.push((index / (levels - 1)).toFixed(6));
    return values.join(' ');
  }

  function pcsUpdateFilter(){
    const desktop = document.getElementById('desktop');
    if(!desktop || !pcsIsPlatinum()) return;
    if(!PCS_COLOR_FILTER_RUNTIME_ENABLED){
      desktop.dataset.platinumColorDepth = 'millions';
      pcsSetDesktopFilter('');
      return;
    }
    const prefs = pcsPreferences();
    const mode = PCS_COLOR_MODES.find(candidate => candidate.id === prefs.depth) || PCS_COLOR_MODES[8];
    desktop.dataset.platinumColorDepth = mode.id;
    if(mode.id === 'millions'){
      pcsAppliedFilterSignature = 'millions';
      pcsSetDesktopFilter('');
      return;
    }
    pcsCreateFilter();
    if(!pcsFilter) return;
    const levels = mode.levels || [2,2,2];
    const signature = mode.id + ':' + (prefs.dithering ? 'dither' : 'solid');
    if(signature !== pcsAppliedFilterSignature){
      if(mode.gray){
        pcsGrayMatrix.setAttribute('values',
          '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0');
      } else {
        pcsGrayMatrix.setAttribute('values',
          '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0');
      }
      const amount = prefs.dithering ? 1 / Math.max(1, Math.max.apply(null, levels) - 1) : 0;
      pcsPatternComposite.setAttribute('k1', '0');
      pcsPatternComposite.setAttribute('k2', '1');
      pcsPatternComposite.setAttribute('k3', String(amount));
      pcsPatternComposite.setAttribute('k4', String(-amount / 2));
      pcsRedTransfer.setAttribute('tableValues', pcsTableValues(levels[0]));
      pcsGreenTransfer.setAttribute('tableValues', pcsTableValues(levels[1]));
      pcsBlueTransfer.setAttribute('tableValues', pcsTableValues(levels[2]));
      pcsAppliedFilterSignature = signature;
    }
    pcsSetDesktopFilter('url("#pcs-spatial-color-depth")');
  }

  function pcsMinimumExpandedWidth(){
    if(!pcsRoot) return 106;
    const styles = getComputedStyle(pcsRoot);
    const token = name => parseFloat(styles.getPropertyValue(name)) || 0;
    return Math.ceil(token('--pcs-close-size') + token('--pcs-scroll-size') * 2 +
      token('--pcs-module-width') + token('--pcs-cap-width'));
  }

  function pcsSetRootWidth(width){
    if(!pcsRoot) return;
    const minimum = pcsMinimumExpandedWidth();
    const viewportMaximum = Math.max(minimum, ((global.innerWidth || 800) - 12) / pcsVisualScale());
    const maximum = Math.max(minimum, Math.min(viewportMaximum, Math.ceil(pcsNaturalWidth())));
    const clamped = Math.max(minimum, Math.min(maximum, Math.round(width)));
    pcsRoot.style.width = clamped + 'px';
    pcsRoot.dataset.width = String(clamped);
    const resize = pcsRoot.querySelector('[data-pcs-action="resize"]');
    if(resize){
      resize.setAttribute('aria-valuemin', String(minimum));
      resize.setAttribute('aria-valuemax', String(maximum));
      resize.setAttribute('aria-valuenow', String(clamped));
    }
    pcsUpdateArrowState();
    return clamped;
  }

  function pcsUpdateArrowState(){
    if(!pcsModuleViewport || !pcsPrevious || !pcsNext) return;
    const overflow = pcsModuleViewport.scrollWidth > pcsModuleViewport.clientWidth + 1;
    pcsPrevious.disabled = !overflow || pcsModuleViewport.scrollLeft <= 1;
    pcsNext.disabled = !overflow || pcsModuleViewport.scrollLeft + pcsModuleViewport.clientWidth >= pcsModuleViewport.scrollWidth - 1;
  }

  function pcsButtonMarkup(module){
    return '<button type="button" class="pcs-module pui-button" data-pcs-module="' + module.id +
      '" aria-label="' + pcsEscape(pcsText(module.label)) + '" title="' + pcsEscape(pcsText(module.label)) +
      '" aria-haspopup="dialog" aria-expanded="false" aria-controls="pcsModulePanel">' +
      pcsIcon('module-' + module.icon, 'pcs-icon') + '<span class="pcs-module-arrow" aria-hidden="true"></span><span class="pcs-module-label">' +
      pcsEscape(pcsText(module.label)) + '</span></button>';
  }

  function pcsModuleToolbarMarkup(){
    return '<div class="pcs-shell" role="toolbar" aria-label="' + pcsEscape(pcsText('controlStrip.label')) + '">' +
      '<button type="button" class="pcs-grip pui-button" data-pcs-action="toggle-expanded" aria-expanded="true" aria-label="' +
      pcsEscape(pcsText('controlStrip.collapse')) + '" title="' + pcsEscape(pcsText('controlStrip.collapse')) +
      '">' + pcsIcon('control-strip-close', 'pcs-close-icon') + '</button>' +
      '<button type="button" class="pcs-arrow pui-button" data-pcs-action="previous" aria-label="' +
      pcsEscape(pcsText('controlStrip.previous')) + '" title="' + pcsEscape(pcsText('controlStrip.previous')) +
      '">' + pcsIcon('control-strip-left', 'pcs-arrow-icon') + '</button>' +
      '<div class="pcs-module-viewport" aria-label="' + pcsEscape(pcsText('controlStrip.label')) + '">' +
      '<div class="pcs-module-list">' + PCS_MODULES.map(pcsButtonMarkup).join('') + '</div></div>' +
      '<button type="button" class="pcs-arrow pui-button" data-pcs-action="next" aria-label="' +
      pcsEscape(pcsText('controlStrip.next')) + '" title="' + pcsEscape(pcsText('controlStrip.next')) +
      '">' + pcsIcon('control-strip-right', 'pcs-arrow-icon') + '</button>' +
      '<button type="button" class="pcs-resize pui-button" data-pcs-action="resize" aria-label="' +
      pcsEscape(pcsText('controlStrip.resize')) + '" title="' + pcsEscape(pcsText('controlStrip.resize')) +
      '" role="slider" aria-orientation="horizontal">' + pcsIcon('control-strip-cap', 'pcs-cap-icon', '0 0 22.5 38.5') + '</button>' +
      '</div><div id="pcsModulePanel" class="pcs-popover platinum-ui" hidden role="region" aria-live="polite"></div>';
  }

  function pcsEnsureRoot(){
    if(pcsRoot && pcsRoot.isConnected) return pcsRoot;
    const desktop = document.getElementById('desktop');
    if(!desktop) return null;
    pcsRoot = document.createElement('aside');
    pcsRoot.id = 'platinumControlStrip';
    pcsRoot.className = 'platinum-control-strip platinum-ui';
    pcsRoot.setAttribute('data-testid', 'platinum-control-strip');
    pcsRoot.setAttribute('aria-label', pcsText('controlStrip.label'));
    pcsRoot.innerHTML = pcsModuleToolbarMarkup();
    desktop.appendChild(pcsRoot);
    pcsPanel = pcsRoot.querySelector('#pcsModulePanel');
    pcsModuleViewport = pcsRoot.querySelector('.pcs-module-viewport');
    pcsModuleList = pcsRoot.querySelector('.pcs-module-list');
    pcsPrevious = pcsRoot.querySelector('[data-pcs-action="previous"]');
    pcsNext = pcsRoot.querySelector('[data-pcs-action="next"]');
    pcsOriginalDesktopFilter = null;
    pcsStoreDesktopFilter();
    pcsFilter = null;
    if(PCS_COLOR_FILTER_RUNTIME_ENABLED) pcsCreateFilter();
    pcsBindRoot();
    pcsBindMediaObservers();
    pcsRender();
    return pcsRoot;
  }

  function pcsRender(){
    const root = pcsEnsureRoot();
    if(!root) return;
    pcsApplyUserSettings();
    const desktop = document.getElementById('desktop');
    const visible = pcsIsPlatinum() && desktop && !desktop.classList.contains('hidden') &&
      !document.fullscreenElement &&
      !document.body.classList.contains('game-mobile-fullscreen') &&
      !document.body.classList.contains('doom-mobile-fullscreen');
    root.hidden = !visible;
    if(!visible){
      pcsClosePanel(false);
      pcsSetDesktopFilter('');
      desktop?.removeAttribute('data-platinum-color-depth');
      if(pcsPanel && !pcsPanel.hidden) pcsPanel.hidden = true;
      return;
    }
    const prefs = pcsPreferences();
    root.classList.toggle('is-collapsed', !prefs.expanded);
    root.setAttribute('aria-expanded', String(prefs.expanded));
    root.querySelector('.pcs-grip')?.setAttribute('aria-expanded', String(prefs.expanded));
    root.querySelector('.pcs-grip')?.setAttribute('aria-label', pcsText(prefs.expanded ? 'controlStrip.collapse' : 'controlStrip.expand'));
    root.querySelector('.pcs-grip')?.setAttribute('title', pcsText(prefs.expanded ? 'controlStrip.collapse' : 'controlStrip.expand'));
    if(prefs.expanded) pcsSetRootWidth(prefs.width);
    else root.style.width = 'var(--pcs-cap-width)';
    pcsRefreshState();
    pcsUpdateFilter();
    pcsUpdateArrowState();
    pcsPositionPanel();
  }

  function pcsRefreshState(){
    if(!pcsRoot) return;
    const prefs = pcsPreferences();
    pcsRoot.querySelectorAll('[data-pcs-module]').forEach(button => {
      const id = button.getAttribute('data-pcs-module');
      const record = PCS_MODULES.find(item => item.id === id);
      if(record){
        button.setAttribute('aria-label', pcsText(record.label));
        button.setAttribute('title', pcsText(record.label));
        const label = button.querySelector('.pcs-module-label');
        if(label) label.textContent = pcsText(record.label);
      }
      button.setAttribute('aria-expanded', String(pcsActiveModule === id));
    });
    pcsRoot.setAttribute('aria-label', pcsText('controlStrip.label'));
    pcsRoot.querySelector('.pcs-shell')?.setAttribute('aria-label', pcsText('controlStrip.label'));
    const mute = pcsPanel?.querySelector('[data-pcs-action="toggle-mute"]');
    if(mute){
      mute.setAttribute('aria-pressed', String(prefs.muted));
      mute.textContent = pcsText(prefs.muted ? 'controlStrip.unmute' : 'controlStrip.mute');
    }
    const dither = pcsPanel?.querySelector('[data-pcs-action="toggle-dithering"]');
    if(dither){
      dither.setAttribute('aria-checked', String(prefs.dithering));
      dither.classList.toggle('is-checked', prefs.dithering);
    }
    pcsPanel?.querySelectorAll('[data-pcs-depth]').forEach(button => {
      const selected = button.getAttribute('data-pcs-depth') === prefs.depth;
      button.setAttribute('aria-checked', String(selected));
      button.querySelector('.pcs-depth-marker')?.classList.toggle('is-selected', selected);
    });
    pcsPanel?.querySelectorAll('[data-pcs-accent]').forEach(button => {
      const selected = button.getAttribute('data-pcs-accent') === state.settings.blissosAccent;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-selected', selected);
    });
    pcsPanel?.querySelectorAll('[data-pcs-wallpaper]').forEach(button => {
      const selected = button.getAttribute('data-pcs-wallpaper') === state.wallpaper;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-selected', selected);
    });
    pcsPanel?.querySelectorAll('[data-pcs-theme-mode]').forEach(button => {
      const selected = button.getAttribute('data-pcs-theme-mode') === (state.settings.blissosDarkMode ? 'dark' : 'light');
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-selected', selected);
    });
    pcsRefreshDisplayChecks();
    pcsRefreshMusic();
  }

  function pcsRefreshDisplayChecks(){
    pcsPanel?.querySelectorAll('input[type="checkbox"][data-pcs-display]').forEach(input => {
      input.checked = input.getAttribute('data-pcs-display') === 'crt' ? !!state.settings.oldCrt : !!state.settings.scanlines;
    });
  }

  function pcsPanelMarkup(moduleId){
    if(moduleId === 'sound') return pcsSoundMarkup();
    if(moduleId === 'music') return pcsMusicMarkup();
    if(moduleId === 'appearance') return pcsAppearanceMarkup();
    if(moduleId === 'display') return pcsDisplayMarkup();
    if(moduleId === 'desktop-pictures') return pcsWallpaperMarkup();
    if(moduleId === 'monitor-colors') return pcsColorMarkup();
    if(moduleId === 'control-panels') return pcsSettingsMarkup();
    return '';
  }

  function pcsPanelHeading(moduleId){
    const record = PCS_MODULES.find(item => item.id === moduleId);
    return record ? pcsText(record.label) : pcsText('controlStrip.label');
  }

  function pcsSoundMarkup(){
    const volume = Math.round((Number(state.settings.masterVolume) || 0) * 100);
    return '<div class="pui-volume-slider pcs-sound-slider"><div class="pui-volume-track" aria-hidden="true"></div>' +
      '<div class="pui-volume-thumb" aria-hidden="true"><i></i><i></i><i></i></div><input class="pui-volume-input" type="range" min="0" max="100" step="1" value="' +
      volume + '" aria-label="' + pcsEscape(pcsText('controlStrip.volume')) + '" data-pcs-volume="master"></div>';
  }

  function pcsMusicMarkup(){
    return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.music')) + '</div>' +
      '<div class="pcs-track-title" data-pcs-track-title>' + pcsEscape(pcsCurrentTrackTitle()) + '</div>' +
      '<div class="pcs-music-controls">' +
      '<button type="button" class="pui-button pcs-transport" data-pcs-action="previous-track" aria-label="' + pcsEscape(pcsText('controlStrip.previousTrack')) + '" title="' + pcsEscape(pcsText('controlStrip.previousTrack')) + '">' + pcsIcon('previous-track') + '<span class="pcs-menu-action-label">' + pcsEscape(pcsText('controlStrip.previousTrack')) + '</span></button>' +
      '<button type="button" class="pui-button pcs-transport" data-pcs-action="toggle-play" aria-label="' + pcsEscape(pcsText(mp && mp.playing ? 'controlStrip.pause' : 'controlStrip.play')) + '" title="' + pcsEscape(pcsText(mp && mp.playing ? 'controlStrip.pause' : 'controlStrip.play')) + '" data-pcs-play-state="' + String(!!(mp && mp.playing)) + '">' + pcsIcon(mp && mp.playing ? 'pause' : 'play') + '<span class="pcs-menu-action-label">' + pcsEscape(pcsText(mp && mp.playing ? 'controlStrip.pause' : 'controlStrip.play')) + '</span></button>' +
      '<button type="button" class="pui-button pcs-transport" data-pcs-action="next-track" aria-label="' + pcsEscape(pcsText('controlStrip.nextTrack')) + '" title="' + pcsEscape(pcsText('controlStrip.nextTrack')) + '">' + pcsIcon('next-track') + '<span class="pcs-menu-action-label">' + pcsEscape(pcsText('controlStrip.nextTrack')) + '</span></button>' +
      '</div><button type="button" class="pui-button pcs-open-player" data-pcs-action="open-player">' + pcsEscape(pcsText('controlStrip.openPlayer')) + '</button>';
  }

  function pcsAppearanceMarkup(){
    const dark = !!state.settings.blissosDarkMode;
    const accents = Object.keys(BLISSOS_ACCENT_COLORS).map(id => {
      const colors = BLISSOS_ACCENT_COLORS[id] || {};
      const swatch = colors['--blissos-accent'] || '#9b97ff';
      const label = pcsText('blissosAccent.' + id);
      return '<button type="button" class="pcs-accent pui-button" data-pcs-accent="' + pcsEscape(id) +
        '" aria-pressed="' + String(state.settings.blissosAccent === id) + '" title="' + pcsEscape(label) +
        '" style="--pcs-swatch:' + pcsEscape(swatch) + '"><span class="pcs-accent-dot" aria-hidden="true"></span>' +
        '<span>' + pcsEscape(label) + '</span></button>';
    }).join('');
    return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.appearance')) + '</div>' +
      '<div class="pcs-theme-modes">' +
      '<button type="button" class="pui-button pcs-mode" data-pcs-theme-mode="light" aria-pressed="' + String(!dark) + '">' + pcsEscape(pcsText('controlStrip.light')) + '</button>' +
      '<button type="button" class="pui-button pcs-mode" data-pcs-theme-mode="dark" aria-pressed="' + String(dark) + '">' + pcsEscape(pcsText('controlStrip.dark')) + '</button>' +
      '</div><div class="pcs-accent-heading">' + pcsEscape(pcsText('settings.blissosAccent.title')) + '</div><div class="pcs-accent-grid">' + accents + '</div>';
  }

  function pcsDisplayMarkup(){
    return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.display')) + '</div>' +
      '<div class="pcs-action-list">' +
      '<label class="pui-check-label pcs-display-option"><input type="checkbox" class="pui-checkbox" data-pcs-display="crt"' + (state.settings.oldCrt ? ' checked' : '') + '><span>' + pcsEscape(pcsText('controlStrip.crt')) + '</span></label>' +
      '<label class="pui-check-label pcs-display-option"><input type="checkbox" class="pui-checkbox" data-pcs-display="scanlines"' + (state.settings.scanlines ? ' checked' : '') + '><span>' + pcsEscape(pcsText('controlStrip.scanlines')) + '</span></label></div>';
  }

  function pcsWallpaperMarkup(){
    const wallpapers = Array.isArray(WALLPAPERS) ? WALLPAPERS : [];
    if(!wallpapers.length) return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.desktopPictures')) + '</div><p class="pcs-empty">' + pcsEscape(pcsText('controlStrip.noWallpapers')) + '</p>';
    return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.desktopPictures')) + '</div><div class="pcs-wallpaper-list">' +
      wallpapers.map(wallpaper => '<button type="button" class="pui-menu-item pcs-wallpaper-item" data-pcs-wallpaper="' +
        pcsEscape(wallpaper.id) + '" aria-pressed="' + String(state.wallpaper === wallpaper.id) + '">' +
        '<span class="pcs-wallpaper-mark" aria-hidden="true"></span>' + pcsEscape(pcsText(wallpaper.labelKey)) + '</button>').join('') + '</div>' +
      '<button type="button" class="pui-button pcs-settings-shortcut" data-pcs-settings-tab="appearance">' + pcsEscape(pcsText('controlStrip.openSettings')) + '</button>';
  }

  function pcsColorMarkup(){
    const prefs = pcsPreferences();
    return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.monitorColors')) + '</div>' +
      '<div class="pcs-color-list" role="menu" aria-label="' + pcsEscape(pcsText('controlStrip.colorDepth')) + '">' +
      PCS_COLOR_MODES.map(mode => '<button type="button" role="menuitemradio" class="pui-menu-item pcs-depth-item" data-pcs-depth="' +
        mode.id + '" aria-checked="' + String(prefs.depth === mode.id) + '"><span class="pcs-depth-marker ' +
        (prefs.depth === mode.id ? 'is-selected' : '') + '" aria-hidden="true"></span><span>' +
        pcsEscape(pcsText(mode.label)) + '</span></button>').join('') + '</div>' +
      '<div class="pui-menu-separator" role="separator"></div>' +
      '<button type="button" role="menuitemcheckbox" class="pui-menu-item pcs-dither-item ' +
      (prefs.dithering ? 'is-checked' : '') + '" data-pcs-action="toggle-dithering" aria-checked="' +
      String(prefs.dithering) + '"><span class="pcs-dither-mark" aria-hidden="true"></span>' +
      pcsEscape(pcsText('controlStrip.dithering')) + '</button>';
  }

  function pcsSettingsMarkup(){
    let tabs = [];
    try{
      if(typeof CONTENT !== 'undefined' && CONTENT && typeof CONTENT.settings === 'function'){
        const template = document.createElement('template');
        template.innerHTML = CONTENT.settings();
        tabs = Array.from(template.content.querySelectorAll('.settings-tab[data-tab]'));
      }
    } catch {}
    const tabOrder = ['general','user','language','appearance','dock','system','sound','performance'];
    const tabsById = new Map(tabs.map(tab => [tab.dataset.tab, tab]));
    const orderedTabs = tabOrder.map(id => tabsById.get(id)).filter(Boolean);
    const items = orderedTabs.map(tab => {
      const key = tab.getAttribute('data-i18n');
      const label = key ? pcsText(key) : tab.textContent.trim();
      return '<button type="button" class="pui-menu-item pcs-settings-item" data-pcs-settings-tab="' +
        pcsEscape(tab.dataset.tab) + '">' + pcsEscape(label) + '</button>';
    });
    if(!items.length) items.push('<button type="button" class="pui-menu-item pcs-settings-item" data-pcs-settings-tab="general">' +
      pcsEscape(pcsText('settings.tab.general')) + '</button>');
    return '<div class="pcs-panel-heading">' + pcsEscape(pcsText('controlStrip.controlPanels')) + '</div>' +
      '<div class="pcs-settings-list">' + items.join('') + '</div>';
  }

  function pcsOpenPanel(moduleId, trigger){
    if(!pcsPanel) return;
    if(pcsActiveModule === moduleId && !pcsPanel.hidden){
      pcsClosePanel(true);
      return;
    }
    pcsClosePanel(false);
    pcsActiveModule = moduleId;
    const record = PCS_MODULES.find(item => item.id === moduleId);
    if(!record) return;
    pcsPanel.innerHTML = pcsPanelMarkup(moduleId);
    pcsPanel.setAttribute('aria-label', pcsPanelHeading(moduleId));
    pcsPanel.hidden = false;
    pcsPanel.dataset.module = moduleId;
    const button = trigger || pcsRoot.querySelector('[data-pcs-module="' + moduleId + '"]');
    button?.setAttribute('aria-expanded', 'true');
    if(global.BlissPlatinumUIKit?.refresh) global.BlissPlatinumUIKit.refresh(pcsPanel);
    else global.BlissPlatinumUIKit?.init(pcsPanel);
    pcsRefreshState();
    pcsPositionPanel(button);
    if(moduleId === 'music') pcsBindPlayerEvents();
  }

  function pcsClosePanel(restoreFocus){
    if(!pcsPanel) return;
    const wasOpen = !pcsPanel.hidden;
    const previous = pcsActiveModule;
    pcsPanel.hidden = true;
    pcsPanel.dataset.module = '';
    pcsRoot?.querySelectorAll('[data-pcs-module]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    pcsActiveModule = '';
    if(restoreFocus && wasOpen && previous){
      pcsRoot?.querySelector('[data-pcs-module="' + previous + '"]')?.focus();
    }
  }

  function pcsPositionPanel(anchor){
    if(!pcsPanel || pcsPanel.hidden || !pcsRoot) return;
    const trigger = anchor || pcsRoot.querySelector('[data-pcs-module="' + pcsActiveModule + '"]');
    if(!trigger) return;
    const desktop = document.getElementById('desktop');
    const desktopRect = desktop.getBoundingClientRect();
    const rootRect = pcsRoot.getBoundingClientRect();
    const triggerRect = trigger.getBoundingClientRect();
    const barRect = document.getElementById('blissosMenubar')?.getBoundingClientRect();
    const scale = pcsVisualScale();
    const topMinimum = Math.min(desktopRect.height - 12, Math.max(6, (barRect ? barRect.bottom - desktopRect.top + 8 : 30)));
    pcsPanel.style.visibility = 'hidden';
    pcsPanel.style.removeProperty('width');
    pcsPanel.style.maxHeight = Math.max(24, (desktopRect.height - topMinimum - 12) / scale) + 'px';
    pcsPanel.style.overflowY = 'auto';
    pcsPanel.style.setProperty('max-width', Math.max(80, (desktopRect.width - 16) / scale) + 'px', 'important');
    const rect = pcsPanel.getBoundingClientRect();
    const menuGap = Math.max(0, parseFloat(getComputedStyle(pcsRoot).getPropertyValue('--pcs-menu-gap')) || 0) * scale;
    const width = Math.min(rect.width || (260 * scale), Math.max(1, desktopRect.width - 16));
    pcsPanel.style.setProperty('width', (width / scale) + 'px', 'important');
    const leftViewport = Math.max(8, Math.min(
      desktopRect.width - width - 8,
      triggerRect.left + triggerRect.width / 2 - desktopRect.left - width / 2
    ));
    let topViewport = triggerRect.top - desktopRect.top - rect.height - menuGap;
    if(topViewport < topMinimum){
      const below = triggerRect.bottom - desktopRect.top + menuGap;
      if(below + rect.height <= desktopRect.height - 8) topViewport = below;
    }
    topViewport = Math.max(topMinimum, Math.min(desktopRect.height - rect.height - 8, topViewport));
    pcsPanel.style.left = ((desktopRect.left + leftViewport - rootRect.left) / scale) + 'px';
    pcsPanel.style.top = ((desktopRect.top + topViewport - rootRect.top) / scale) + 'px';
    pcsPanel.style.visibility = '';
  }

  function pcsRefreshLanguage(){
    if(!pcsRoot) return;
    const focusedModule = document.activeElement?.closest?.('[data-pcs-module]')?.getAttribute('data-pcs-module');
    const active = pcsActiveModule;
    const open = active && !pcsPanel.hidden;
    pcsRoot.querySelector('.pcs-shell')?.setAttribute('aria-label', pcsText('controlStrip.label'));
    pcsRoot.querySelectorAll('[data-pcs-module]').forEach(button => {
      const record = PCS_MODULES.find(item => item.id === button.dataset.pcsModule);
      if(record){
        button.setAttribute('aria-label', pcsText(record.label));
        button.setAttribute('title', pcsText(record.label));
        const label = button.querySelector('.pcs-module-label');
        if(label) label.textContent = pcsText(record.label);
      }
    });
    if(open){
      pcsPanel.innerHTML = pcsPanelMarkup(active);
      pcsPanel.setAttribute('aria-label', pcsPanelHeading(active));
      if(global.BlissPlatinumUIKit?.refresh) global.BlissPlatinumUIKit.refresh(pcsPanel);
      pcsRefreshState();
      pcsPositionPanel();
    }
    if(focusedModule) pcsRoot.querySelector('[data-pcs-module="' + focusedModule + '"]')?.focus();
  }

  function pcsRefreshMusic(){
    if(!pcsPanel || pcsPanel.dataset.module !== 'music') return;
    const title = pcsPanel.querySelector('[data-pcs-track-title]');
    if(title) title.textContent = pcsCurrentTrackTitle();
    const button = pcsPanel.querySelector('[data-pcs-action="toggle-play"]');
    const playing = !!(typeof mp !== 'undefined' && mp && mp.playing);
    if(button){
      button.dataset.pcsPlayState = String(playing);
      const label = pcsText(playing ? 'controlStrip.pause' : 'controlStrip.play');
      const href = PCS_ICON_SPRITE + '#' + (playing ? 'pause' : 'play');
      const iconUse = button.querySelector('svg use');
      const actionLabel = button.querySelector('.pcs-menu-action-label');
      button.setAttribute('aria-label', label);
      button.title = label;
      if(iconUse && iconUse.getAttribute('href') !== href) iconUse.setAttribute('href', href);
      if(actionLabel && actionLabel.textContent !== label) actionLabel.textContent = label;
    }
  }

  function pcsCurrentTrackTitle(){
    try{
      const track = typeof mp !== 'undefined' && mp && mp.tracks && mp.tracks[mp.idx];
      return track?.title || pcsText('controlStrip.noTrack');
    } catch { return pcsText('controlStrip.noTrack'); }
  }

  function pcsBindPlayerEvents(){
    try{
      const els = mpEls();
      if(!els || !els.audio || els.audio.dataset.pcsEventsBound === '1') return;
      els.audio.dataset.pcsEventsBound = '1';
      ['play','pause','ended','loadedmetadata'].forEach(type => {
        els.audio.addEventListener(type, pcsRefreshMusic);
      });
    } catch {}
  }

  function pcsEnsurePlayer(){
    if(state.windows.has('mediaplayer')){
      const windowElement = document.getElementById('win_mediaplayer');
      if(windowElement?.classList.contains('hidden')){
        openApp('mediaplayer');
      }
    } else {
      openApp('mediaplayer');
    }
    try{
      if(typeof mpLoadTracks === 'function' && !mp.loaded){
        const result = mpLoadTracks();
        Promise.resolve(result).then(() => {
          pcsBindPlayerEvents();
          pcsRefreshMusic();
        });
      }
    } catch {}
    pcsBindPlayerEvents();
  }

  function pcsRunMusicAction(action){
    pcsEnsurePlayer();
    try{
      if(!mp || !Array.isArray(mp.tracks) || !mp.tracks.length){
        pcsRefreshMusic();
        return;
      }
      if(action === 'previous-track') mpPrev(true);
      if(action === 'next-track') mpNext(true);
      if(action === 'toggle-play'){
        if(mp.playing) mpPause();
        else mpPlay();
      }
      pcsRefreshMusic();
    } catch {}
  }

  function pcsSetDepth(modeId){
    if(!PCS_DEPTH_KEY[modeId]) return;
    state.settings.platinumColorDepth = modeId;
    syncOsProfile();
    pcsUpdateFilter();
    pcsRefreshState();
    pcsClosePanel(true);
  }

  function pcsSetExpanded(expanded){
    state.settings.platinumControlStripExpanded = !!expanded;
    syncOsProfile();
    pcsRender();
    if(!expanded) pcsClosePanel(false);
  }

  function pcsResizeStart(event){
    const resize = event.target.closest('[data-pcs-action="resize"]');
    if(!resize || !pcsRoot || event.button !== 0 || event.isPrimary === false) return;
    const preferences = pcsPreferences();
    event.preventDefault();
    pcsSuppressResizeClick = false;
    pcsResizePointer = {
      pointerId:event.pointerId,
      x:event.clientX,
      y:event.clientY,
      width:preferences.expanded ? pcsRoot.getBoundingClientRect().width / pcsVisualScale() : (parseFloat(getComputedStyle(pcsRoot).getPropertyValue('--pcs-cap-width')) || 22.5),
      changed:false,
      moved:false,
      expanded:preferences.expanded,
    };
    resize.setPointerCapture?.(event.pointerId);
    pcsRoot.classList.add('is-resizing');
  }

  function pcsResizeMove(event){
    if(!pcsResizePointer || event.pointerId !== pcsResizePointer.pointerId) return;
    const deltaX = event.clientX - pcsResizePointer.x;
    const deltaY = event.clientY - pcsResizePointer.y;
    if(!pcsResizePointer.moved && Math.hypot(deltaX, deltaY) > 4){
      pcsResizePointer.moved = true;
    }
    if(!pcsResizePointer.moved) return;
    const width = pcsResizePointer.width + (deltaX / pcsVisualScale());
    const minimum = pcsMinimumExpandedWidth();
    const expanded = pcsPreferences().expanded;
    if(width < minimum || (!expanded && width < minimum + 8)){
      if(expanded){
        pcsSetExpanded(false);
        pcsResizePointer.changed = true;
      }
      pcsPositionPanel();
      return;
    }
    if(!expanded) pcsSetExpanded(true);
    const applied = pcsSetRootWidth(width);
    pcsResizePointer.changed = pcsResizePointer.changed || Math.abs(applied - pcsResizePointer.width) > 0.5;
    state.settings.platinumControlStripWidth = applied;
    pcsPositionPanel();
  }

  function pcsResizeEnd(event){
    if(!pcsResizePointer || (event && event.pointerId !== pcsResizePointer.pointerId)) return;
    const gesture = pcsResizePointer;
    pcsRoot?.classList.remove('is-resizing');
    if(gesture.changed && pcsPreferences().expanded){
      state.settings.platinumControlStripWidth = Math.round(pcsRoot.getBoundingClientRect().width / pcsVisualScale());
      syncOsProfile();
    }
    pcsResizePointer = null;
    if(event?.type === 'pointerup'){
      pcsSuppressResizeClick = true;
      if(!gesture.moved) pcsSetExpanded(!gesture.expanded);
    } else {
      pcsSuppressResizeClick = false;
    }
  }

  function pcsResizeByKeyboard(event){
    const target = event.target.closest('[data-pcs-action="resize"]');
    if(!target) return false;
    const prefs = pcsPreferences();
    const step = event.shiftKey ? 25 : 10;
    let width = prefs.width;
    if(event.key === 'ArrowRight') width += step;
    else if(event.key === 'ArrowLeft') width -= step;
    else if(event.key === 'Home') width = 250;
    else if(event.key === 'End') width = global.innerWidth - 12;
    else return false;
    event.preventDefault();
    state.settings.platinumControlStripWidth = pcsSetRootWidth(width);
    syncOsProfile();
    pcsPositionPanel();
    return true;
  }

  function pcsFocusPanelItem(current, direction){
    if(!pcsPanel || pcsPanel.hidden) return;
    const items = Array.from(pcsPanel.querySelectorAll('button:not(:disabled), input:not(:disabled)'));
    if(!items.length) return;
    const index = items.indexOf(current);
    const next = direction === 'end' ? items.length - 1 : direction === 'home' ? 0 :
      (index + direction + items.length) % items.length;
    items[next < 0 ? 0 : next].focus();
    items[next < 0 ? 0 : next].scrollIntoView?.({ block:'nearest' });
  }

  function pcsHandleKeydown(event){
    if(!pcsRoot || !pcsRoot.contains(event.target)) return;
    if(pcsResizeByKeyboard(event)) return;
    if(event.key === 'Escape'){
      if(event.target.matches('.pui-volume-input')){
        return;
      }
      if(pcsPanel && !pcsPanel.hidden){
        event.preventDefault();
        pcsClosePanel(true);
        return;
      }
      if(!pcsPreferences().expanded){
        event.preventDefault();
        pcsSetExpanded(true);
        pcsRoot.querySelector('.pcs-grip')?.focus();
        return;
      }
    }
    const moduleButton = event.target.closest('[data-pcs-module]');
    if(moduleButton && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      const buttons = Array.from(pcsRoot.querySelectorAll('[data-pcs-module]'));
      const index = buttons.indexOf(moduleButton);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
        (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      event.preventDefault();
      buttons[next].focus();
      buttons[next].scrollIntoView?.({ block:'nearest', inline:'nearest' });
      return;
    }
    if(pcsPanel && !pcsPanel.hidden && ['ArrowDown','ArrowUp','Home','End'].includes(event.key) &&
      event.target.matches('.pcs-depth-item, .pcs-dither-item, .pcs-settings-item, .pcs-wallpaper-item, .pcs-check-action, .pcs-mode')){
      event.preventDefault();
      const direction = event.key === 'Home' ? 'home' : event.key === 'End' ? 'end' : event.key === 'ArrowDown' ? 1 : -1;
      pcsFocusPanelItem(event.target, direction);
    }
  }

  function pcsSetPanelAction(action){
    if(action === 'toggle-mute'){
      const muted = !pcsPreferences().muted;
      state.settings.platinumMuted = muted;
      syncOsProfile();
      applySoundVolumes();
      pcsRefreshState();
      return true;
    }
    if(action === 'toggle-dithering'){
      state.settings.platinumDithering = !pcsPreferences().dithering;
      syncOsProfile();
      pcsUpdateFilter();
      pcsRefreshState();
      return true;
    }
    if(action === 'toggle-expanded'){
      pcsSetExpanded(!pcsPreferences().expanded);
      return true;
    }
    if(action === 'previous' || action === 'next'){
      if(!pcsModuleViewport) return true;
      pcsModuleViewport.scrollBy({ left:(action === 'next' ? 152 : -152), behavior:'smooth' });
      requestAnimationFrame(pcsUpdateArrowState);
      return true;
    }
    if(action === 'toggle-play' || action === 'previous-track' || action === 'next-track'){
      pcsRunMusicAction(action);
      return true;
    }
    if(action === 'open-player'){
      pcsEnsurePlayer();
      return true;
    }
    return false;
  }

  function pcsHandleClick(event){
    const target = event.target.closest('[data-pcs-module], [data-pcs-action], [data-pcs-depth], [data-pcs-accent], [data-pcs-theme-mode], [data-pcs-wallpaper], [data-pcs-settings-tab]');
    if(!target || !pcsRoot.contains(target)) return;
    const module = target.getAttribute('data-pcs-module');
    if(module){
      event.preventDefault();
      pcsOpenPanel(module, target);
      return;
    }
    const action = target.getAttribute('data-pcs-action');
    if(action === 'resize'){
      event.preventDefault();
      if(event.detail > 0 && pcsSuppressResizeClick){
        pcsSuppressResizeClick = false;
        return;
      }
      pcsSuppressResizeClick = false;
      pcsSetExpanded(!pcsPreferences().expanded);
      return;
    }
    if(action && pcsSetPanelAction(action)){
      if(action === 'toggle-expanded') event.preventDefault();
      return;
    }
    const depth = target.getAttribute('data-pcs-depth');
    if(depth){
      event.preventDefault();
      pcsSetDepth(depth);
      return;
    }
    const accent = target.getAttribute('data-pcs-accent');
    if(accent){
      event.preventDefault();
      setBlissosAccent(accent);
      pcsRefreshState();
      return;
    }
    const colorMode = target.getAttribute('data-pcs-theme-mode');
    if(colorMode){
      event.preventDefault();
      setBlissOSDarkMode(colorMode === 'dark');
      pcsRefreshState();
      return;
    }
    const wallpaper = target.getAttribute('data-pcs-wallpaper');
    if(wallpaper){
      event.preventDefault();
      applyWallpaper(wallpaper);
      pcsRefreshState();
      return;
    }
    const settingsTab = target.getAttribute('data-pcs-settings-tab');
    if(settingsTab){
      event.preventDefault();
      pcsClosePanel(false);
      openSettingsAndTab(settingsTab, settingsTab === 'appearance' ? 'settingsWallpaper' : undefined);
    }
  }

  function pcsHandleInput(event){
    const volume = event.target.closest('[data-pcs-volume="master"]');
    if(volume){
      setMasterVolume(Number(volume.value) / 100);
      return;
    }
  }

  function pcsHandleChange(event){
    const input = event.target.closest('input[type="checkbox"][data-pcs-display]');
    if(!input || !pcsRoot?.contains(input)) return;
    const display = input.getAttribute('data-pcs-display');
    if(display === 'crt') setOldCrt(input.checked);
    else if(display === 'scanlines') setScanlines(input.checked);
    input.focus({ preventScroll:true });
  }

  function pcsHandleOutsidePointer(event){
    if(!pcsRoot || pcsRoot.contains(event.target)) return;
    if(pcsPanel && !pcsPanel.hidden) pcsClosePanel(false);
  }

  function pcsHandleResize(){
    if(!pcsRoot) return;
    if(pcsPreferences().expanded) pcsSetRootWidth(pcsPreferences().width);
    if(pcsPanel && !pcsPanel.hidden) pcsPositionPanel();
    pcsUpdateArrowState();
    pcsRender();
  }

  function pcsBindRoot(){
    if(!pcsRoot || pcsRoot.dataset.bound === '1') return;
    pcsRoot.dataset.bound = '1';
    pcsRoot.addEventListener('click', pcsHandleClick);
    pcsRoot.addEventListener('input', pcsHandleInput);
    pcsRoot.addEventListener('change', pcsHandleChange);
    pcsRoot.addEventListener('keydown', pcsHandleKeydown);
    pcsRoot.addEventListener('pointerdown', pcsResizeStart);
    pcsRoot.addEventListener('pointermove', pcsResizeMove);
    pcsRoot.addEventListener('pointerup', pcsResizeEnd);
    pcsRoot.addEventListener('pointercancel', pcsResizeEnd);
    pcsRoot.addEventListener('scroll', pcsUpdateArrowState, true);
    document.addEventListener('pointerdown', pcsHandleOutsidePointer, true);
    global.addEventListener('resize', pcsHandleResize);
    global.addEventListener('orientationchange', pcsHandleResize);
    global.addEventListener('fullscreenchange', pcsRender);
    if(global.visualViewport) global.visualViewport.addEventListener('resize', pcsHandleResize);
  }

  function pcsFindVolumeDescriptor(){
    let prototype = global.HTMLMediaElement?.prototype;
    while(prototype){
      const descriptor = Object.getOwnPropertyDescriptor(prototype, 'volume');
      if(descriptor && descriptor.get && descriptor.set) return descriptor;
      prototype = Object.getPrototypeOf(prototype);
    }
    return null;
  }

  function pcsInstrumentMedia(media){
    if(!media || media.id === 'mpAudio' || pcsLogicalMediaVolumes.has(media)) return;
    if(!pcsNativeVolumeDescriptor) pcsNativeVolumeDescriptor = pcsFindVolumeDescriptor();
    const descriptor = pcsNativeVolumeDescriptor;
    if(!descriptor) return;
    let logical = 1;
    try{ logical = descriptor.get.call(media); } catch {}
    pcsLogicalMediaVolumes.set(media, { value:logical, descriptor });
    try{
      Object.defineProperty(media, 'volume', {
        configurable:true,
        enumerable:descriptor.enumerable,
        get(){ return pcsLogicalMediaVolumes.get(media)?.value ?? logical; },
        set(value){
          const record = pcsLogicalMediaVolumes.get(media);
          if(!record) return;
          record.value = Math.max(0, Math.min(1, Number(value) || 0));
          const multiplier = pcsGetMasterMultiplier();
          try{ descriptor.set.call(media, record.value * multiplier); } catch {}
        }
      });
      pcsMediaElements.add(media);
      const multiplier = pcsGetMasterMultiplier();
      try{ descriptor.set.call(media, logical * multiplier); } catch {}
    } catch {}
  }

  function pcsScanMediaDocument(doc){
    if(!doc || !doc.documentElement) return;
    try{
      doc.querySelectorAll('audio,video').forEach(pcsInstrumentMedia);
      doc.querySelectorAll('iframe').forEach(frame => {
        if(pcsWatchedFrames.has(frame)) return;
        pcsWatchedFrames.add(frame);
        frame.addEventListener('load', () => {
          try{
            const child = frame.contentDocument;
            if(child && child.location.origin === global.location.origin) pcsObserveMediaDocument(child);
          } catch {}
        });
        try{
          const child = frame.contentDocument;
          if(child && child.location.origin === global.location.origin) pcsObserveMediaDocument(child);
        } catch {}
      });
    } catch {}
  }

  function pcsObserveMediaDocument(doc){
    if(!doc || pcsDocumentObservers.has(doc)) return;
    pcsScanMediaDocument(doc);
    if(!global.MutationObserver || !doc.documentElement) return;
    const observer = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if(node.nodeType !== 1) return;
        if(node.matches?.('audio,video')) pcsInstrumentMedia(node);
        node.querySelectorAll?.('audio,video').forEach(pcsInstrumentMedia);
        if(node.matches?.('iframe')) pcsScanMediaDocument(doc);
        node.querySelectorAll?.('iframe').forEach(() => pcsScanMediaDocument(doc));
      }));
      pcsPruneMediaReferences();
    });
    observer.observe(doc.documentElement, { childList:true, subtree:true });
    pcsDocumentObservers.set(doc, observer);
  }

  function pcsPruneMediaReferences(){
    pcsMediaElements.forEach(media => {
      if(media.isConnected) return;
      pcsMediaElements.delete(media);
      try{
        const record = pcsLogicalMediaVolumes.get(media);
        if(record) record.descriptor.set.call(media, record.value);
      } catch {}
    });
    pcsDocumentObservers.forEach((observer, doc) => {
      if(doc === document) return;
      try{
        const frame = doc.defaultView?.frameElement;
        if(frame?.isConnected) return;
      } catch {}
      observer.disconnect();
      pcsDocumentObservers.delete(doc);
    });
  }

  function pcsBindMediaObservers(){
    if(pcsMediaObserver) return;
    pcsObserveMediaDocument(document);
    const windows = document.getElementById('windows');
    if(!windows || !global.MutationObserver) return;
    pcsMediaObserver = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if(node.nodeType === 1){
          if(node.matches?.('audio,video,iframe')) pcsScanMediaDocument(document);
          node.querySelectorAll?.('audio,video,iframe').forEach(() => pcsScanMediaDocument(document));
        }
      }));
      pcsPruneMediaReferences();
      pcsScanMediaDocument(document);
    });
    pcsMediaObserver.observe(windows, { childList:true, subtree:true });
  }

  function pcsGetMuteMultiplier(){
    return pcsIsPlatinum() && state.settings.platinumMuted ? 0 : 1;
  }

  function pcsGetMasterMultiplier(){
    if(!pcsIsPlatinum()) return 1;
    const master = Number.isFinite(state.settings.masterVolume) ? state.settings.masterVolume : 0.8;
    return Math.max(0, Math.min(1, master)) * pcsGetMuteMultiplier();
  }

  function pcsApplyAudioMaster(){
    pcsScanMediaDocument(document);
    const multiplier = pcsGetMasterMultiplier();
    pcsMediaElements.forEach(media => {
      const record = pcsLogicalMediaVolumes.get(media);
      if(!record){
        pcsMediaElements.delete(media);
        return;
      }
      if(!media.isConnected){
        pcsMediaElements.delete(media);
        try{ record.descriptor.set.call(media, record.value); } catch {}
        return;
      }
      try{ record.descriptor.set.call(media, record.value * multiplier); } catch {}
    });
    if(typeof mpSetOutputVolume === 'function' && typeof mpEls === 'function'){
      const els = mpEls();
      if(els) mpSetOutputVolume(els);
    }
  }

  function pcsBindPlayerMasterVolume(){
    if(typeof mpSetOutputVolume !== 'function' || mpSetOutputVolume.__pcsWrapped) return;
    const original = mpSetOutputVolume;
    const wrapped = function(els){
      original(els);
      pcsRefreshMusic();
    };
    wrapped.__pcsWrapped = true;
    mpSetOutputVolume = wrapped;
  }

  function pcsGetPublicApi(){
    return Object.freeze({
      render:pcsRender,
      refresh:pcsRefreshState,
      setSizePercent(value){
        if(state?.settings) state.settings.dockSize = clamp(Math.round(Number(value) || 0), 0, 100);
        pcsRender();
      },
      setOpacityPercent(value){
        if(state?.settings) state.settings.dockOpacity = clamp(Math.round(Number(value) || 0), 0, 100);
        pcsRender();
      },
      refreshDisplayState:pcsRefreshDisplayChecks,
      refreshLanguage:pcsRefreshLanguage,
      applyAudioMaster:pcsApplyAudioMaster,
      getMuteMultiplier:pcsGetMuteMultiplier,
      getMasterMultiplier:pcsGetMasterMultiplier,
      modules:PCS_MODULES.map(module => module.id),
      colorModes:PCS_COLOR_MODES.map(mode => mode.id)
    });
  }

  function pcsInit(){
    pcsBindPlayerMasterVolume();
    pcsEnsureRoot();
    pcsRender();
    pcsBindMediaObservers();
  }

  global.BlissPlatinumControlStrip = pcsGetPublicApi();
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', pcsInit, { once:true });
  } else {
    pcsInit();
  }
})(window);
