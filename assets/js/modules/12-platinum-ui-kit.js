(function(global){
  'use strict';

  const POPUP_SELECTOR = '.platinum-ui select.pui-popup:not([data-pui-enhanced])';
  const SCROLL_SELECTOR = '.platinum-ui .pui-scrollbox:not([data-pui-enhanced])';
  const VOLUME_SELECTOR = '.platinum-ui .pui-volume-control:not([data-pui-volume-enhanced])';
  const RANGE_SELECTOR = '.platinum-ui input.pui-range-input:not([data-pui-range-enhanced]), .platinum-ui input.pui-volume-input:not([data-pui-range-enhanced])';
  const initializedRoots = new WeakMap();
  const popupStates = new WeakMap();
  const scrollStates = new WeakMap();
  const volumeStates = new WeakMap();
  const rangeStates = new WeakMap();
  const rangeWrapperStates = new WeakMap();
  let generatedId = 0;

  function getDocument(root){
    return root && root.nodeType === Node.DOCUMENT_NODE ? root : (root && root.ownerDocument) || global.document;
  }

  function asElement(target){
    if(target instanceof Element) return target;
    return target && target.parentElement;
  }

  function elementsWithin(root, selector){
    const found = Array.from(root.querySelectorAll(selector));
    if(root instanceof Element && root.matches(selector)) found.unshift(root);
    return found;
  }

  function uniqueId(doc, prefix){
    let id;
    do { id = `${prefix}-${++generatedId}`; }
    while(doc.getElementById(id));
    return id;
  }

  function activeTheme(doc){
    return Boolean(doc && doc.body && doc.body.matches('body[data-theme="blissos"][data-blissos-style="classic"]'));
  }

  function syncRange(state){
    if(!state || !state.input.isConnected || !state.wrapper.isConnected) return;
    const input = state.input;
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const value = Number(input.value);
    const fraction = Number.isFinite(value) && Number.isFinite(min) && Number.isFinite(max) && max > min
      ? Math.max(0, Math.min(1, (value - min) / (max - min)))
      : 0;
    if(state.kind === 'volume'){
      const travel = parseFloat(getComputedStyle(state.wrapper).getPropertyValue('--pui-r2-volume-travel')) || 64;
      state.wrapper.style.setProperty('--pui-volume-thumb-offset', (Math.round((1 - fraction) * travel * 1000) / 1000) + 'px');
    } else {
      const thumbWidth = parseFloat(getComputedStyle(state.wrapper).getPropertyValue('--pui-r2-slider-thumb-width')) || 21;
      const travel = Math.max(0, state.wrapper.clientWidth - thumbWidth);
      state.wrapper.style.setProperty('--pui-range-thumb-offset', (fraction * travel) + 'px');
    }
  }

  function createRange(input, instance){
    if(rangeStates.has(input)) return;
    const wrapper = input.closest('.pui-range-control, .pui-volume-slider');
    if(!wrapper) return;
    const kind = input.classList.contains('pui-volume-input') ? 'volume' : 'horizontal';
    const styleName = kind === 'volume' ? '--pui-volume-thumb-offset' : '--pui-range-thumb-offset';
    const state = {
      input, wrapper, kind, styleName,
      originalStyle:wrapper.style.getPropertyValue(styleName),
      originalPriority:wrapper.style.getPropertyPriority(styleName),
      originalMarker:saveAttribute(input, 'data-pui-range-enhanced')
    };
    input.setAttribute('data-pui-range-enhanced', 'true');
    rangeStates.set(input, state);
    rangeWrapperStates.set(wrapper, state);
    instance.ranges.add(state);
    if(instance.resizeObserver) instance.resizeObserver.observe(wrapper);
    syncRange(state);
  }

  function restoreRange(state){
    if(state.originalStyle) state.wrapper.style.setProperty(state.styleName, state.originalStyle, state.originalPriority);
    else state.wrapper.style.removeProperty(state.styleName);
    restoreAttribute(state.input, 'data-pui-range-enhanced', state.originalMarker);
    rangeStates.delete(state.input);
    rangeWrapperStates.delete(state.wrapper);
  }

  function createVolumeControl(control, instance){
    const button = control.querySelector(':scope > .pui-volume-button');
    const panel = control.querySelector(':scope > .pui-volume-panel');
    if(!button || !panel || volumeStates.has(control)) return;
    const state = {
      control, button, panel,
      originalMarker:saveAttribute(control, 'data-pui-volume-enhanced'),
      originalExpanded:saveAttribute(button, 'aria-expanded'),
      originalHidden:panel.hidden
    };
    control.setAttribute('data-pui-volume-enhanced', 'true');
    volumeStates.set(control, state);
    instance.volumes.add(state);
  }

  function volumeStateFrom(target){
    const element = asElement(target);
    const control = element && element.closest('.pui-volume-control');
    return control && volumeStates.get(control) || null;
  }

  function setVolumeOpen(state, open, restoreFocus){
    if(!state) return;
    state.panel.hidden = !open;
    state.button.setAttribute('aria-expanded', String(open));
    if(restoreFocus) state.button.focus();
  }

  function restoreVolumeControl(state){
    state.panel.hidden = state.originalHidden;
    restoreAttribute(state.button, 'aria-expanded', state.originalExpanded);
    restoreAttribute(state.control, 'data-pui-volume-enhanced', state.originalMarker);
    volumeStates.delete(state.control);
  }

  function saveAttribute(element, name){
    return element.hasAttribute(name) ? element.getAttribute(name) : null;
  }

  function restoreAttribute(element, name, value){
    if(value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }

  function enabledOption(option){
    return Boolean(option && !option.disabled && !(option.parentElement instanceof HTMLOptGroupElement && option.parentElement.disabled));
  }

  function popupStateFrom(target){
    const element = asElement(target);
    if(!element) return null;
    const control = element.closest('.pui-popup-control');
    return control && popupStates.get(control) || null;
  }

  function scrollStateFrom(target){
    const element = asElement(target);
    if(!element) return null;
    const region = element.closest('.pui-scroll-region');
    const box = (region && region.querySelector(':scope > .pui-scrollbox')) || element.closest('.pui-scrollbox');
    return box && scrollStates.get(box) || null;
  }

  function setPopupActive(state, index, scrollIntoView){
    const enabled = state.options.map((option, optionIndex) => enabledOption(option) ? optionIndex : -1).filter(optionIndex => optionIndex >= 0);
    if(!enabled.length){
      state.activeIndex = -1;
      state.trigger.removeAttribute('aria-activedescendant');
      return;
    }
    let next = index;
    if(!enabled.includes(next)){
      const following = enabled.find(optionIndex => optionIndex >= index);
      const preceding = [...enabled].reverse().find(optionIndex => optionIndex <= index);
      next = following ?? preceding ?? enabled[0];
    }
    state.activeIndex = next;
    const active = state.optionNodes[next];
    state.optionNodes.forEach((node, optionIndex) => node.setAttribute('data-active', String(optionIndex === next)));
    state.trigger.setAttribute('aria-activedescendant', active.id);
    if(scrollIntoView && active.scrollIntoView) active.scrollIntoView({ block:'nearest' });
  }

  function movePopupActive(state, direction){
    const enabled = state.options.map((option, index) => enabledOption(option) ? index : -1).filter(index => index >= 0);
    if(!enabled.length) return;
    const current = enabled.indexOf(state.activeIndex);
    const next = (Math.max(0, current) + direction + enabled.length) % enabled.length;
    setPopupActive(state, enabled[next], true);
  }

  function syncPopup(state){
    if(!state || !state.source.isConnected) return;
    const selected = state.source.options[state.source.selectedIndex];
    state.value.textContent = selected ? (selected.label || selected.textContent || '') : '';
    state.trigger.disabled = state.source.disabled || !state.source.options.length;
    state.trigger.setAttribute('aria-disabled', String(state.trigger.disabled));
    state.trigger.setAttribute('aria-required', String(state.source.required));
    state.optionNodes.forEach((node, index) => {
      node.setAttribute('aria-selected', String(index === state.source.selectedIndex));
      node.disabled = !enabledOption(state.source.options[index]);
    });
    if(state.isOpen) positionPopup(state);
  }

  function buildPopupOptions(state){
    const previousActive = state.activeIndex;
    state.options = Array.from(state.source.options);
    state.list.replaceChildren();
    state.optionNodes = state.options.map((option, index) => {
      const node = state.doc.createElement('div');
      node.className = 'pui-popup-option';
      node.id = uniqueId(state.doc, 'pui-option');
      node.setAttribute('role', 'option');
      node.setAttribute('data-option-index', String(index));
      node.textContent = option.label || option.textContent || '';
      node.setAttribute('aria-disabled', String(!enabledOption(option)));
      node.setAttribute('aria-selected', String(index === state.source.selectedIndex));
      state.list.appendChild(node);
      return node;
    });
    const active = state.options[previousActive] && enabledOption(state.options[previousActive])
      ? previousActive
      : state.source.selectedIndex;
    setPopupActive(state, active, false);
    syncPopup(state);
  }

  function positionPopup(state){
    if(!state.isOpen || state.list.hidden) return;
    const viewportWidth = Math.max(1, state.doc.documentElement.clientWidth || global.innerWidth || 1);
    const viewportHeight = Math.max(1, state.doc.documentElement.clientHeight || global.innerHeight || 1);
    const triggerRect = state.trigger.getBoundingClientRect();
    const margin = 8;
    const maxWidth = Math.max(1, viewportWidth - margin * 2);
    const maxHeight = Math.max(1, viewportHeight - margin * 2);
    state.list.style.left = `${margin}px`;
    state.list.style.top = `${margin}px`;
    state.list.style.width = 'max-content';
    state.list.style.maxWidth = `${maxWidth}px`;
    state.list.style.maxHeight = `${maxHeight}px`;
    const width = Math.min(maxWidth, Math.max(triggerRect.width, state.list.scrollWidth));
    const height = Math.min(maxHeight, state.list.scrollHeight);
    const left = Math.max(margin, Math.min(triggerRect.left, viewportWidth - margin - width));
    const rowHeight = Math.max(1, state.optionNodes[state.activeIndex]?.getBoundingClientRect().height || 24);
    const activeIndex = Math.max(0, state.activeIndex);
    const selectedInset = state.list.clientTop + (parseFloat(global.getComputedStyle(state.list).paddingTop) || 0);
    const desiredTop = triggerRect.top - activeIndex * rowHeight - selectedInset;
    const top = Math.max(margin, Math.min(desiredTop, viewportHeight - margin - height));
    state.list.style.left = `${left}px`;
    state.list.style.top = `${top}px`;
    state.list.style.width = `${width}px`;
    const selectedTop = activeIndex * rowHeight;
    const currentTop = state.list.scrollTop;
    if(selectedTop < currentTop) state.list.scrollTop = selectedTop;
    else if(selectedTop + rowHeight > currentTop + state.list.clientHeight){
      state.list.scrollTop = selectedTop + rowHeight - state.list.clientHeight;
    }
  }

  function closePopup(state, restoreFocus){
    if(!state || !state.isOpen) return;
    state.isOpen = false;
    state.trigger.setAttribute('aria-expanded', 'false');
    state.control.removeAttribute('data-open');
    state.list.hidden = true;
    state.list.removeAttribute('style');
    if(restoreFocus) state.trigger.focus();
  }

  function openPopup(state){
    if(!state || state.trigger.disabled) return;
    state.isOpen = true;
    state.control.setAttribute('data-open', 'true');
    state.trigger.setAttribute('aria-expanded', 'true');
    state.list.hidden = false;
    const initial = state.source.selectedIndex >= 0 ? state.source.selectedIndex : 0;
    setPopupActive(state, initial, false);
    positionPopup(state);
  }

  function choosePopupOption(state, index){
    const option = state.source.options[index];
    if(!enabledOption(option)) return;
    state.source.selectedIndex = index;
    state.source.dispatchEvent(new global.Event('input', { bubbles:true }));
    state.source.dispatchEvent(new global.Event('change', { bubbles:true }));
    syncPopup(state);
    closePopup(state, true);
  }

  function createPopup(source, instance){
    if(source.multiple || source.dataset.puiEnhanced === 'true') return null;
    const doc = getDocument(source);
    const parent = source.parentNode;
    if(!parent) return null;
    const labels = source.id ? Array.from(doc.querySelectorAll('label')).filter(label => label.htmlFor === source.id) : [];
    const control = doc.createElement('span');
    control.className = 'pui-popup-control';
    control.setAttribute('data-pui-enhanced-popup', 'true');
    parent.insertBefore(control, source);
    control.appendChild(source);

    const sourceState = {
      ariaHidden:saveAttribute(source, 'aria-hidden'),
      tabIndex:saveAttribute(source, 'tabindex'),
      hadSourceClass:source.classList.contains('pui-popup-source'),
      labels:labels.map(label => ({ label, htmlFor:label.htmlFor }))
    };
    const trigger = doc.createElement('button');
    trigger.type = 'button';
    trigger.className = 'pui-popup-trigger';
    trigger.id = uniqueId(doc, 'pui-popup-trigger');
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', uniqueId(doc, 'pui-popup-list'));
    if(source.hasAttribute('aria-label')) trigger.setAttribute('aria-label', source.getAttribute('aria-label'));
    if(source.hasAttribute('aria-labelledby')) trigger.setAttribute('aria-labelledby', source.getAttribute('aria-labelledby'));
    const value = doc.createElement('span');
    value.className = 'pui-popup-value';
    const arrows = doc.createElement('span');
    arrows.className = 'pui-popup-arrows';
    arrows.setAttribute('aria-hidden', 'true');
    arrows.append(doc.createElement('i'), doc.createElement('i'));
    trigger.append(value, arrows);
    const list = doc.createElement('div');
    list.className = 'pui-popup-list';
    list.id = trigger.getAttribute('aria-controls');
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    const label = source.getAttribute('aria-label') || labels[0]?.textContent?.trim();
    if(label) list.setAttribute('aria-label', `${label} options`);
    control.append(trigger, list);

    source.classList.add('pui-popup-source');
    source.setAttribute('data-pui-enhanced', 'true');
    source.setAttribute('aria-hidden', 'true');
    source.tabIndex = -1;
    labels.forEach(labelElement => { labelElement.htmlFor = trigger.id; });

    const state = {
      doc, source, sourceState, control, trigger, value, list, labels,
      options:[], optionNodes:[], activeIndex:source.selectedIndex, isOpen:false, instance
    };
    popupStates.set(control, state);
    popupStates.set(trigger, state);
    popupStates.set(source, state);
    instance.popups.add(state);
    buildPopupOptions(state);
    return state;
  }

  function restorePopup(state){
    closePopup(state, false);
    state.sourceState.labels.forEach(({label, htmlFor}) => { if(label.isConnected) label.htmlFor = htmlFor; });
    restoreAttribute(state.source, 'aria-hidden', state.sourceState.ariaHidden);
    restoreAttribute(state.source, 'tabindex', state.sourceState.tabIndex);
    if(!state.sourceState.hadSourceClass) state.source.classList.remove('pui-popup-source');
    state.source.removeAttribute('data-pui-enhanced');
    if(state.control.parentNode){
      state.control.parentNode.insertBefore(state.source, state.control);
      state.control.remove();
    }
    popupStates.delete(state.control);
    popupStates.delete(state.trigger);
    popupStates.delete(state.source);
  }

  function parseScrollAxes(element){
    const raw = (element.getAttribute('data-pui-scrollbars') || '').trim().toLowerCase();
    if(!raw) return element.classList.contains('is-horizontal') ? { x:true, y:false } : { x:false, y:true };
    const values = new Set(raw.split(/[\s,]+/).filter(Boolean));
    return { x:values.has('horizontal') || values.has('both'), y:values.has('vertical') || values.has('both') };
  }

  function makeScrollbar(doc, state, axis, name){
    const vertical = axis === 'y';
    const bar = doc.createElement('div');
    bar.className = `pui-scrollbar pui-scrollbar-${vertical ? 'vertical' : 'horizontal'}`;
    bar.setAttribute('data-pui-axis', axis);
    bar.setAttribute('aria-disabled', 'true');
    const track = doc.createElement('div');
    track.className = 'pui-scrollbar-track';
    track.setAttribute('role', 'scrollbar');
    track.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');
    track.setAttribute('aria-label', `${name} ${vertical ? 'vertical' : 'horizontal'} scrollbar`);
    track.setAttribute('aria-controls', state.element.id);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '0');
    track.setAttribute('aria-valuenow', '0');
    track.tabIndex = 0;
    const thumb = doc.createElement('div');
    thumb.className = 'pui-scrollbar-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    track.appendChild(thumb);
    const buttons = doc.createElement('div');
    buttons.className = 'pui-scrollbar-buttons';
    const directions = vertical ? [['up', 'Scroll up'], ['down', 'Scroll down']] : [['left', 'Scroll left'], ['right', 'Scroll right']];
    const arrows = directions.map(([direction, label]) => {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'pui-scrollbar-arrow';
      button.setAttribute('data-direction', direction);
      button.setAttribute('aria-label', `${label} ${name}`);
      button.setAttribute('aria-controls', state.element.id);
      button.disabled = true;
      buttons.appendChild(button);
      return button;
    });
    bar.append(track, buttons);
    state.wrapper.appendChild(bar);
    state.bars[axis] = bar;
    state.tracks[axis] = track;
    state.thumbs[axis] = thumb;
    state.arrows[axis] = arrows;
    return bar;
  }

  function createScrollbox(element, instance){
    if(element.dataset.puiEnhanced === 'true') return null;
    const doc = getDocument(element);
    const parent = element.parentNode;
    if(!parent) return null;
    const axes = parseScrollAxes(element);
    if(!axes.x && !axes.y) return null;
    const original = {
      id:saveAttribute(element, 'id'),
      role:saveAttribute(element, 'role'),
      tabIndex:saveAttribute(element, 'tabindex'),
      ariaLabel:saveAttribute(element, 'aria-label')
    };
    const wrapper = doc.createElement('div');
    wrapper.className = 'pui-scroll-region';
    wrapper.setAttribute('data-pui-enhanced-scroll-region', 'true');
    wrapper.setAttribute('data-pui-bars', axes.x && axes.y ? 'both' : axes.x ? 'horizontal' : 'vertical');
    parent.insertBefore(wrapper, element);
    wrapper.appendChild(element);
    if(!element.id) element.id = uniqueId(doc, 'pui-scroll-content');
    if(!element.hasAttribute('role')) element.setAttribute('role', 'region');
    if(!element.hasAttribute('aria-label')) element.setAttribute('aria-label', 'Scrollable content');
    if(!element.hasAttribute('tabindex')) element.tabIndex = 0;
    element.setAttribute('data-pui-enhanced', 'true');
    const name = element.getAttribute('aria-label') || element.id;
    const state = { doc, element, wrapper, axes, original, bars:{}, tracks:{}, thumbs:{}, arrows:{}, observedNodes:new Set(), contentObserver:null, instance };
    scrollStates.set(element, state);
    instance.scrollboxes.add(state);
    if(axes.y) makeScrollbar(doc, state, 'y', name);
    if(axes.x) makeScrollbar(doc, state, 'x', name);
    if(axes.x && axes.y){
      const corner = doc.createElement('span');
      corner.className = 'pui-scrollbar-corner';
      corner.setAttribute('aria-hidden', 'true');
      wrapper.appendChild(corner);
      state.corner = corner;
    }
    observeScrollContent(state, instance);
    state.contentObserver = new global.MutationObserver(() => {
      observeScrollContent(state, instance);
      scheduleSync(state);
    });
    state.contentObserver.observe(element, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['src','width','height','style','class','hidden'] });
    syncScrollbox(state);
    return state;
  }

  function observeScrollContent(state, instance){
    if(!instance.resizeObserver) return;
    const nodes = [state.element, ...state.element.querySelectorAll('*')];
    nodes.forEach(node => {
      if(instance.observedNodes.has(node)) return;
      instance.observedNodes.add(node);
      instance.resizeObserver.observe(node);
    });
  }

  function axisMetrics(state, axis){
    const vertical = axis === 'y';
    const extent = vertical ? state.element.scrollHeight : state.element.scrollWidth;
    const viewport = vertical ? state.element.clientHeight : state.element.clientWidth;
    const position = vertical ? state.element.scrollTop : state.element.scrollLeft;
    return { extent, viewport, position, max:Math.max(0, extent - viewport) };
  }

  function syncScrollbox(state){
    if(!state || !state.element.isConnected) return;
    ['y', 'x'].forEach(axis => {
      if(!state.axes[axis === 'x' ? 'x' : 'y']) return;
      const metrics = axisMetrics(state, axis);
      const track = state.tracks[axis];
      const thumb = state.thumbs[axis];
      const bar = state.bars[axis];
      const vertical = axis === 'y';
      const trackLength = vertical ? track.clientHeight : track.clientWidth;
      const wrapperStyle = getComputedStyle(state.wrapper);
      const minThumb = parseFloat(wrapperStyle.getPropertyValue('--pui-scrollbar-thumb-min')) || 24;
      const thumbScale = (parseFloat(wrapperStyle.getPropertyValue('--pui-r2-scroll-thumb-scale')) || 100) / 100;
      const thumbLength = metrics.max <= 0 || metrics.extent <= 0
        ? trackLength
        : Math.min(trackLength, Math.max(Math.min(minThumb, trackLength), trackLength * metrics.viewport / metrics.extent * thumbScale));
      const travel = Math.max(0, trackLength - thumbLength);
      const thumbPosition = metrics.max > 0 ? (metrics.position / metrics.max) * travel : 0;
      if(vertical){
        thumb.style.top = `${thumbPosition}px`;
        thumb.style.height = `${thumbLength}px`;
        thumb.style.left = '0px';
        thumb.style.width = '100%';
      } else {
        thumb.style.left = `${thumbPosition}px`;
        thumb.style.width = `${thumbLength}px`;
        thumb.style.top = '0px';
        thumb.style.height = '100%';
      }
      const disabled = metrics.max <= 0;
      bar.setAttribute('aria-disabled', String(disabled));
      track.setAttribute('aria-disabled', String(disabled));
      track.setAttribute('aria-valuemax', String(Math.round(metrics.max)));
      track.setAttribute('aria-valuenow', String(Math.max(0, Math.min(Math.round(metrics.max), Math.round(metrics.position)))));
      track.tabIndex = disabled ? -1 : 0;
      state.arrows[axis].forEach(button => { button.disabled = disabled; });
      state.wrapper.setAttribute(`data-pui-overflow-${axis === 'x' ? 'x' : 'y'}`, String(!disabled));
    });
  }

  function scheduleSync(state){
    const instance = state.instance;
    if(instance.frame) return;
    instance.frame = global.requestAnimationFrame(() => {
      instance.frame = 0;
      instance.scrollboxes.forEach(syncScrollbox);
      instance.popups.forEach(popup => { if(popup.isOpen) positionPopup(popup); });
    });
  }

  function setScrollPosition(state, axis, value){
    const metrics = axisMetrics(state, axis);
    const bounded = Math.max(0, Math.min(metrics.max, value));
    if(axis === 'y') state.element.scrollTop = bounded;
    else state.element.scrollLeft = bounded;
    syncScrollbox(state);
  }

  function scrollByArrow(button){
    const state = scrollStateFrom(button);
    if(!state || button.disabled) return;
    const direction = button.getAttribute('data-direction');
    const axis = direction === 'left' || direction === 'right' ? 'x' : 'y';
    const sign = direction === 'up' || direction === 'left' ? -1 : 1;
    const metrics = axisMetrics(state, axis);
    setScrollPosition(state, axis, metrics.position + sign * 24);
  }

  function stopRepeat(instance, wasCancelled){
    const repeat = instance.repeat;
    if(!repeat) return;
    global.clearTimeout(repeat.delay);
    global.clearInterval(repeat.interval);
    if(!wasCancelled) instance.suppressArrowClick = repeat.button;
    instance.repeat = null;
  }

  function startRepeat(instance, button, event){
    const scroll = scrollStateFrom(button);
    if(!scroll || scroll.instance !== instance) return;
    stopRepeat(instance, true);
    if(button.disabled || event.button !== 0) return;
    scrollByArrow(button);
    const repeat = { button, pointerId:event.pointerId, delay:0, interval:0 };
    repeat.delay = global.setTimeout(() => {
      if(instance.repeat !== repeat) return;
      repeat.interval = global.setInterval(() => scrollByArrow(button), 70);
    }, 360);
    instance.repeat = repeat;
    try { button.setPointerCapture(event.pointerId); } catch {}
    event.preventDefault();
  }

  function startThumbDrag(state, axis, track, event){
    if(event.button !== 0) return;
    const metrics = axisMetrics(state, axis);
    if(metrics.max <= 0) return;
    const thumb = state.thumbs[axis];
    const trackRect = track.getBoundingClientRect();
    const thumbLength = axis === 'y' ? thumb.offsetHeight : thumb.offsetWidth;
    const trackLength = axis === 'y' ? track.clientHeight : track.clientWidth;
    const travel = Math.max(0, trackLength - thumbLength);
    if(!travel) return;
    state.instance.drag = {
      state, axis, track, pointerId:event.pointerId,
      startPointer:axis === 'y' ? event.clientY : event.clientX,
      startScroll:metrics.position,
      maxScroll:metrics.max,
      travel,
      trackRect
    };
    try { track.setPointerCapture(event.pointerId); } catch {}
    event.preventDefault();
  }

  function pageTrack(state, axis, track, event){
    if(event.button !== 0) return;
    const thumbRect = state.thumbs[axis].getBoundingClientRect();
    const pointer = axis === 'y' ? event.clientY : event.clientX;
    const thumbStart = axis === 'y' ? thumbRect.top : thumbRect.left;
    const sign = pointer < thumbStart ? -1 : 1;
    const metrics = axisMetrics(state, axis);
    setScrollPosition(state, axis, metrics.position + sign * Math.max(24, Math.round(metrics.viewport * .85)));
    event.preventDefault();
  }

  function updateDrag(instance, event){
    const drag = instance.drag;
    if(!drag || drag.pointerId !== event.pointerId) return;
    const pointer = drag.axis === 'y' ? event.clientY : event.clientX;
    const delta = pointer - drag.startPointer;
    setScrollPosition(drag.state, drag.axis, drag.startScroll + delta / drag.travel * drag.maxScroll);
    event.preventDefault();
  }

  function closeDropdown(menu, restoreFocus){
    if(!menu || !menu.open) return;
    menu.open = false;
    if(restoreFocus) menu.querySelector(':scope > summary')?.focus();
  }

  function menuItems(menu){
    return Array.from(menu.querySelectorAll(':scope > .pui-menu-list [role="menuitem"]')).filter(item => !item.disabled && item.getAttribute('aria-disabled') !== 'true' && !item.closest('[hidden]'));
  }

  function moveMenuFocus(menu, current, key){
    const items = menuItems(menu);
    if(!items.length) return;
    const index = items.indexOf(current);
    let next = index;
    if(key === 'Home') next = 0;
    else if(key === 'End') next = items.length - 1;
    else if(key === 'ArrowDown') next = (index + 1 + items.length) % items.length;
    else if(key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    items[next < 0 ? 0 : next].focus();
  }

  function handleClick(instance, event){
    const target = asElement(event.target);
    if(!target) return;
    const volumeButton = target.closest('.pui-volume-button');
    if(volumeButton){
      const state = volumeStateFrom(volumeButton);
      if(state) setVolumeOpen(state, state.panel.hidden, false);
      return;
    }
    const popupTrigger = target.closest('.pui-popup-trigger');
    if(popupTrigger){
      const state = popupStateFrom(popupTrigger);
      if(!state || popupTrigger.disabled) return;
      state.isOpen ? closePopup(state, false) : openPopup(state);
      return;
    }
    const popupOption = target.closest('.pui-popup-option');
    if(popupOption){
      const state = popupStateFrom(popupOption);
      if(state) choosePopupOption(state, Number(popupOption.getAttribute('data-option-index')));
      return;
    }
    const arrow = target.closest('.pui-scrollbar-arrow');
    if(arrow){
      if(instance.suppressArrowClick === arrow && event.detail > 0){
        instance.suppressArrowClick = null;
        event.preventDefault();
        return;
      }
      instance.suppressArrowClick = null;
      scrollByArrow(arrow);
      event.preventDefault();
      return;
    }
    const menuItem = target.closest('.pui-menu-list [role="menuitem"]');
    if(menuItem && !menuItem.disabled && menuItem.getAttribute('aria-disabled') !== 'true'){
      const menu = menuItem.closest('.pui-menu');
      menuItem.dispatchEvent(new global.CustomEvent('pui:action', {
        bubbles:true,
        detail:{ action:menuItem.getAttribute('data-pui-action') || 'select', item:menuItem, label:menuItem.textContent.trim() }
      }));
      closeDropdown(menu, true);
      return;
    }
  }

  function handleKeydown(instance, event){
    const target = asElement(event.target);
    if(!target) return;
    const volume = volumeStateFrom(target);
    if(event.key === 'Escape' && volume && !volume.panel.hidden){
      event.preventDefault();
      setVolumeOpen(volume, false, true);
      return;
    }
    const popupTrigger = target.closest('.pui-popup-trigger');
    if(popupTrigger){
      const state = popupStateFrom(popupTrigger);
      if(!state || popupTrigger.disabled) return;
      if(event.key === 'Escape'){
        if(state.isOpen){ event.preventDefault(); closePopup(state, true); }
      } else if(event.key === 'Tab'){
        closePopup(state, false);
      } else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
        event.preventDefault();
        if(!state.isOpen) openPopup(state);
        if(event.key === 'Home') setPopupActive(state, 0, true);
        else if(event.key === 'End') setPopupActive(state, state.options.length - 1, true);
        else movePopupActive(state, event.key === 'ArrowDown' ? 1 : -1);
        positionPopup(state);
      } else if(event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar'){
        event.preventDefault();
        if(state.isOpen) choosePopupOption(state, state.activeIndex);
        else openPopup(state);
      }
      return;
    }
    const popupOption = target.closest('.pui-popup-option');
    if(popupOption){
      const state = popupStateFrom(popupOption);
      if(state && ['Escape','Tab'].includes(event.key)){
        if(event.key === 'Escape'){ event.preventDefault(); closePopup(state, true); }
        else closePopup(state, false);
      }
      return;
    }
    const menu = target.closest('.pui-menu');
    if(menu){
      const summary = target.closest('.pui-menu > summary');
      const item = target.closest('.pui-menu-list [role="menuitem"]');
      if(event.key === 'Escape' && menu.open){ event.preventDefault(); closeDropdown(menu, true); return; }
      if(event.key === 'Tab' && menu.open){ closeDropdown(menu, false); return; }
      if(summary && ['ArrowDown','ArrowUp'].includes(event.key)){
        event.preventDefault();
        menu.open = true;
        const items = menuItems(menu);
        (event.key === 'ArrowUp' ? items.at(-1) : items[0])?.focus();
      } else if(item && ['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
        event.preventDefault();
        moveMenuFocus(menu, item, event.key);
      }
      return;
    }
    const track = target.closest('.pui-scrollbar-track[role="scrollbar"]');
    if(track){
      const state = scrollStateFrom(track);
      if(!state) return;
      const axis = track.getAttribute('aria-orientation') === 'vertical' ? 'y' : 'x';
      const metrics = axisMetrics(state, axis);
      const line = 24;
      const page = Math.max(line, Math.round(metrics.viewport * .85));
      const moves = {
        ArrowDown:[axis === 'y' ? line : 0], ArrowRight:[axis === 'x' ? line : 0],
        ArrowUp:[axis === 'y' ? -line : 0], ArrowLeft:[axis === 'x' ? -line : 0],
        PageDown:[page], PageUp:[-page], Home:[-Infinity], End:[Infinity]
      };
      if(Object.prototype.hasOwnProperty.call(moves, event.key)){
        event.preventDefault();
        const move = moves[event.key][0];
        setScrollPosition(state, axis, !Number.isFinite(move) ? (move < 0 ? 0 : metrics.max) : metrics.position + move);
      }
    }
  }

  function handleChange(event){
    const target = asElement(event.target);
    const range = target && rangeStates.get(target);
    if(range) syncRange(range);
    const popup = target && popupStates.get(target);
    if(popup) syncPopup(popup);
  }

  function handleReset(instance, event){
    const form = asElement(event.target);
    if(!form || form.tagName !== 'FORM') return;
    global.requestAnimationFrame(() => {
      instance.popups.forEach(state => { if(state.source.form === form) syncPopup(state); });
    });
  }

  function handleScroll(event){
    const state = scrollStateFrom(event.target);
    if(state) syncScrollbox(state);
  }

  function handleFocusOut(event){
    const target = asElement(event.target);
    if(!target) return;
    const popup = popupStateFrom(target);
    if(popup && !popup.control.contains(event.relatedTarget)) closePopup(popup, false);
    const volume = volumeStateFrom(target);
    if(volume && !volume.control.contains(event.relatedTarget)) setVolumeOpen(volume, false, false);
    const menu = target.closest('.pui-menu');
    if(menu && !menu.contains(event.relatedTarget)) closeDropdown(menu, false);
  }

  function handleDocumentPointerDown(instance, event){
    const target = asElement(event.target);
    instance.popups.forEach(state => { if(state.isOpen && !state.control.contains(target)) closePopup(state, false); });
    instance.volumes.forEach(state => { if(!state.panel.hidden && !state.control.contains(target)) setVolumeOpen(state, false, false); });
    elementsWithin(instance.root, '.pui-menu[open]').forEach(menu => { if(!menu.contains(target)) closeDropdown(menu, false); });
    const arrow = target && target.closest('.pui-scrollbar-arrow');
    if(arrow){ startRepeat(instance, arrow, event); return; }
    const thumb = target && target.closest('.pui-scrollbar-thumb');
    const track = target && target.closest('.pui-scrollbar-track[role="scrollbar"]');
    if(!track) return;
    const state = scrollStateFrom(track);
    if(!state) return;
    const axis = track.getAttribute('aria-orientation') === 'vertical' ? 'y' : 'x';
    if(thumb) startThumbDrag(state, axis, track, event);
    else pageTrack(state, axis, track, event);
  }

  function handleDocumentPointerMove(instance, event){ updateDrag(instance, event); }

  function handleDocumentPointerEnd(instance, event, cancelled){
    const drag = instance.drag;
    if(drag && drag.pointerId === event.pointerId){
      try { if(drag.track.hasPointerCapture(event.pointerId)) drag.track.releasePointerCapture(event.pointerId); } catch {}
      instance.drag = null;
    }
    if(instance.repeat && instance.repeat.pointerId === event.pointerId) stopRepeat(instance, cancelled);
  }

  function scan(instance){
    if(!activeTheme(instance.doc)) return;
    elementsWithin(instance.root, POPUP_SELECTOR).forEach(source => createPopup(source, instance));
    elementsWithin(instance.root, SCROLL_SELECTOR).forEach(element => createScrollbox(element, instance));
    elementsWithin(instance.root, VOLUME_SELECTOR).forEach(element => createVolumeControl(element, instance));
    elementsWithin(instance.root, RANGE_SELECTOR).forEach(input => createRange(input, instance));
  }

  function onMutations(instance, mutations){
    mutations.forEach(mutation => {
      const element = asElement(mutation.target);
      if(!element) return;
      const source = element.matches('select.pui-popup') ? element : element.closest('select.pui-popup');
      const popup = source && popupStates.get(source);
      if(popup && (mutation.type === 'childList' || mutation.type === 'characterData')) buildPopupOptions(popup);
      else if(popup && mutation.type === 'attributes') syncPopup(popup);
      const box = element.matches('.pui-scrollbox') ? element : element.closest('.pui-scrollbox');
      const scroll = box && scrollStates.get(box);
      if(scroll){ observeScrollContent(scroll, instance); scheduleSync(scroll); }
    });
    scan(instance);
  }

  function init(root){
    const target = root || global.document;
    if(!target || initializedRoots.has(target)) return target;
    const doc = getDocument(target);
    if(!activeTheme(doc)) return target;
    const instance = {
      root:target, doc, popups:new Set(), scrollboxes:new Set(), volumes:new Set(), ranges:new Set(), observedNodes:new Set(),
      resizeObserver:null, mutationObserver:null, frame:0, repeat:null, drag:null, suppressArrowClick:null
    };
    const handlers = {
      click:event => handleClick(instance, event),
      keydown:event => handleKeydown(instance, event),
      change:handleChange,
      input:handleChange,
      reset:event => handleReset(instance, event),
      scroll:handleScroll,
      focusout:handleFocusOut,
      documentPointerDown:event => handleDocumentPointerDown(instance, event),
      documentPointerMove:event => handleDocumentPointerMove(instance, event),
      documentPointerUp:event => handleDocumentPointerEnd(instance, event, false),
      documentPointerCancel:event => handleDocumentPointerEnd(instance, event, true),
      windowResize:() => {
        instance.scrollboxes.forEach(syncScrollbox);
        instance.popups.forEach(popup => { if(popup.isOpen) positionPopup(popup); });
        instance.ranges.forEach(syncRange);
      },
      windowBlur:() => { stopRepeat(instance, true); instance.drag = null; }
    };
    instance.handlers = handlers;
    if(typeof global.ResizeObserver === 'function'){
      instance.resizeObserver = new global.ResizeObserver(entries => {
        entries.forEach(entry => {
          const element = asElement(entry.target);
          const box = element && (element.matches('.pui-scrollbox') ? element : element.closest('.pui-scrollbox'));
          const state = box && scrollStates.get(box);
          if(state) syncScrollbox(state);
          const range = element && rangeWrapperStates.get(element);
          if(range) syncRange(range);
        });
      });
    }
    target.addEventListener('click', handlers.click);
    target.addEventListener('keydown', handlers.keydown, true);
    target.addEventListener('change', handlers.change);
    target.addEventListener('input', handlers.input);
    target.addEventListener('reset', handlers.reset);
    target.addEventListener('scroll', handlers.scroll, true);
    target.addEventListener('focusout', handlers.focusout);
    doc.addEventListener('pointerdown', handlers.documentPointerDown, true);
    doc.addEventListener('pointermove', handlers.documentPointerMove, true);
    doc.addEventListener('pointerup', handlers.documentPointerUp, true);
    doc.addEventListener('pointercancel', handlers.documentPointerCancel, true);
    global.addEventListener('resize', handlers.windowResize, { passive:true });
    global.addEventListener('blur', handlers.windowBlur);
    instance.mutationObserver = new global.MutationObserver(mutations => onMutations(instance, mutations));
    instance.mutationObserver.observe(target.nodeType === Node.DOCUMENT_NODE ? target.documentElement : target, {
      childList:true, subtree:true, characterData:true, attributes:true,
      attributeFilter:['selected','disabled','label','value','aria-label','aria-labelledby','src','width','height','style','class','hidden']
    });
    initializedRoots.set(target, instance);
    scan(instance);
    return target;
  }

  function restoreScrollbox(state){
    if(state.contentObserver) state.contentObserver.disconnect();
    const scrollLeft = state.element.scrollLeft;
    const scrollTop = state.element.scrollTop;
    restoreAttribute(state.element, 'id', state.original.id);
    restoreAttribute(state.element, 'role', state.original.role);
    restoreAttribute(state.element, 'tabindex', state.original.tabIndex);
    restoreAttribute(state.element, 'aria-label', state.original.ariaLabel);
    state.element.removeAttribute('data-pui-enhanced');
    if(state.wrapper.parentNode){
      state.wrapper.parentNode.insertBefore(state.element, state.wrapper);
      state.wrapper.remove();
    }
    state.element.scrollLeft = scrollLeft;
    state.element.scrollTop = scrollTop;
    scrollStates.delete(state.element);
  }

  function destroy(root){
    const target = root || global.document;
    const instance = target && initializedRoots.get(target);
    if(!instance) return;
    if(instance.mutationObserver) instance.mutationObserver.disconnect();
    if(instance.resizeObserver) instance.resizeObserver.disconnect();
    if(instance.frame) global.cancelAnimationFrame(instance.frame);
    stopRepeat(instance, true);
    instance.drag = null;
    target.removeEventListener('click', instance.handlers.click);
    target.removeEventListener('keydown', instance.handlers.keydown, true);
    target.removeEventListener('change', instance.handlers.change);
    target.removeEventListener('input', instance.handlers.input);
    target.removeEventListener('reset', instance.handlers.reset);
    target.removeEventListener('scroll', instance.handlers.scroll, true);
    target.removeEventListener('focusout', instance.handlers.focusout);
    instance.doc.removeEventListener('pointerdown', instance.handlers.documentPointerDown, true);
    instance.doc.removeEventListener('pointermove', instance.handlers.documentPointerMove, true);
    instance.doc.removeEventListener('pointerup', instance.handlers.documentPointerUp, true);
    instance.doc.removeEventListener('pointercancel', instance.handlers.documentPointerCancel, true);
    global.removeEventListener('resize', instance.handlers.windowResize);
    global.removeEventListener('blur', instance.handlers.windowBlur);
    instance.popups.forEach(restorePopup);
    instance.scrollboxes.forEach(restoreScrollbox);
    instance.volumes.forEach(restoreVolumeControl);
    instance.ranges.forEach(restoreRange);
    instance.popups.clear();
    instance.scrollboxes.clear();
    instance.volumes.clear();
    instance.ranges.clear();
    initializedRoots.delete(target);
  }

  function refresh(root){
    const target = root || global.document;
    if(!target) return target;
    const doc = getDocument(target);
    const instances = new Set([initializedRoots.get(target), initializedRoots.get(doc)].filter(Boolean));
    if(!instances.size) return init(target);
    const contains = element => target === doc || target === element || Boolean(target.contains?.(element));
    instances.forEach(instance => {
      scan(instance);
      instance.scrollboxes.forEach(state => { if(contains(state.element)) syncScrollbox(state); });
      instance.ranges.forEach(state => { if(contains(state.input)) syncRange(state); });
    });
    return target;
  }

  global.BlissPlatinumUIKit = Object.freeze({ init, refresh, destroy });
})(window);
