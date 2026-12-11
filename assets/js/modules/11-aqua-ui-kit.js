(function(global){
  'use strict';

  const MENU_SELECTOR = '.aqua-ui-popup, .aqua-ui-pulldown, .aqua-ui-dropdown, .aqua-ui-settings-gear, .aqua-ui-context-menu, .aqua-ui-submenu';
  const MENU_TRIGGER_SELECTOR = '.aqua-ui-popup > button, .aqua-ui-pulldown > button, .aqua-ui-dropdown > button, .aqua-ui-settings-gear > button, .aqua-ui-context-menu > button, .aqua-ui-submenu > button';
  const MENU_ITEM_SELECTOR = MENU_SELECTOR.split(', ').map(selector => `${selector} .menu-item`).join(', ');
  const initializedRoots = new WeakMap();
  let generatedId = 0;

  function asElement(target){
    return target instanceof Element ? target : target && target.parentElement;
  }

  function setInputModality(target, modality){
    const doc = target && (target.nodeType === Node.DOCUMENT_NODE ? target : target.ownerDocument);
    if(doc && doc.body) doc.body.setAttribute('data-aqua-input-modality', modality);
  }

  function isTextEntryTarget(target){
    return Boolean(target && (target.isContentEditable || target.closest('[contenteditable="true"], textarea, input:not([type="button"],[type="checkbox"],[type="color"],[type="file"],[type="hidden"],[type="radio"],[type="range"],[type="reset"],[type="submit"]')));
  }

  function shouldSetKeyboardModality(event, target){
    if(event.key === 'Tab') return true;
    const navigationKeys = ['ArrowDown','ArrowLeft','ArrowRight','ArrowUp','End','Enter','Escape','Home',' ','Spacebar'];
    if(!navigationKeys.includes(event.key)) return false;
    if(!isTextEntryTarget(target)) return true;
    const comboInput = target.closest('.aqua-ui-combo-box input[role="combobox"]');
    return Boolean(comboInput && ['ArrowDown','ArrowUp','Enter','Escape'].includes(event.key));
  }

  function elementsWithin(root, selector){
    const found = Array.from(root.querySelectorAll(selector));
    if(root instanceof Element && root.matches(selector)) found.unshift(root);
    return found;
  }

  function emit(target, type, detail){
    target.dispatchEvent(new CustomEvent(`aqua-ui:${type}`, { bubbles:true, detail }));
  }

  function uniqueId(doc, prefix){
    let id;
    do { id = `${prefix}-${++generatedId}`; }
    while(doc.getElementById(id));
    return id;
  }

  function isDisabled(element){
    return !element || element.matches(':disabled, [aria-disabled="true"]') || Boolean(element.closest('[aria-disabled="true"]'));
  }

  function menuPanel(menu){
    return menu && menu.querySelector(':scope > .menu-panel');
  }

  function menuTrigger(menu){
    return menu && menu.querySelector(':scope > button');
  }

  function setExpanded(trigger, panel, expanded){
    if(!trigger || !panel) return;
    trigger.setAttribute('aria-expanded', String(Boolean(expanded)));
    panel.hidden = !expanded;
  }

  function setMenuOpen(menu, expanded, focusFirst){
    const trigger = menuTrigger(menu);
    const panel = menuPanel(menu);
    setExpanded(trigger, panel, expanded);
    if(expanded && focusFirst){
      const first = Array.from(menu.querySelectorAll('.menu-panel .menu-item')).find(item => !isDisabled(item) && !item.closest('[hidden]'));
      if(first) first.focus();
    }
  }

  function setSubmenuOpen(trigger, expanded, focusFirst){
    const panel = trigger && trigger.nextElementSibling;
    if(!panel || !panel.matches('.nested-menu')) return;
    setExpanded(trigger, panel, expanded);
    if(expanded && focusFirst){
      const first = Array.from(panel.querySelectorAll('.menu-item')).find(item => !isDisabled(item));
      if(first) first.focus();
    }
  }

  function closeMenu(menu, restoreFocus){
    if(!menu) return;
    menu.querySelectorAll('.nested-menu').forEach(panel => { panel.hidden = true; });
    const trigger = menuTrigger(menu);
    setMenuOpen(menu, false, false);
    if(restoreFocus && trigger) trigger.focus();
  }

  function setExclusivePressed(group, selected, notify = true){
    const isTabs = group.matches('.aqua-ui-tabs');
    group.querySelectorAll(':scope > button').forEach(button => {
      const active = button === selected;
      button.setAttribute('aria-pressed', String(active));
      if(isTabs){
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
      }
    });
    if(notify) emit(group, 'change', { component:group.className, selected:selected.textContent.trim(), button:selected });
  }

  function setListSelection(list, selected){
    const multiple = list.getAttribute('aria-multiselectable') === 'true';
    if(!multiple){
      list.querySelectorAll('[role="option"]').forEach(option => option.setAttribute('aria-selected', String(option === selected)));
    } else {
      selected.setAttribute('aria-selected', String(selected.getAttribute('aria-selected') !== 'true'));
    }
    emit(list, 'change', { component:'list-selection', selected:Array.from(list.querySelectorAll('[role="option"][aria-selected="true"]')).map(option => option.textContent.trim()) });
  }

  function visibleEnabled(items){
    return items.filter(item => !isDisabled(item) && !item.closest('[hidden]') && getComputedStyle(item).display !== 'none');
  }

  function moveFocus(items, current, key){
    const candidates = visibleEnabled(items);
    if(!candidates.length) return;
    const index = candidates.indexOf(current);
    let next = index;
    if(key === 'Home') next = 0;
    else if(key === 'End') next = candidates.length - 1;
    else if(key === 'ArrowDown' || key === 'ArrowRight') next = (index + 1 + candidates.length) % candidates.length;
    else if(key === 'ArrowUp' || key === 'ArrowLeft') next = (index - 1 + candidates.length) % candidates.length;
    candidates[next < 0 ? 0 : next].focus();
  }

  function closeOpenMenus(root, except){
    elementsWithin(root, MENU_SELECTOR).forEach(menu => {
      if(menu !== except && menu.contains(except)) return;
      const trigger = menuTrigger(menu);
      if(trigger && trigger.getAttribute('aria-expanded') === 'true') closeMenu(menu, false);
    });
    elementsWithin(root, '.aqua-ui-combo-box').forEach(combo => {
      if(combo !== except && combo.contains(except)) return;
      const trigger = combo.querySelector('.combo-trigger');
      const panel = combo.querySelector('.combo-options');
      if(trigger && panel && trigger.getAttribute('aria-expanded') === 'true') setExpanded(trigger, panel, false);
    });
  }

  function prepare(root){
    const doc = root.nodeType === Node.DOCUMENT_NODE ? root : root.ownerDocument;
    if(!doc) return;
    elementsWithin(root, MENU_SELECTOR).forEach(menu => {
      const trigger = menuTrigger(menu);
      const panel = menuPanel(menu);
      if(!trigger || !panel) return;
      if(!panel.id) panel.id = uniqueId(doc, 'aqua-ui-menu');
      if(!trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-controls', panel.id);
      if(!trigger.hasAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', String(!panel.hidden));
      if(trigger.getAttribute('aria-expanded') !== 'true') panel.hidden = true;
      menu.querySelectorAll('.submenu-trigger').forEach(subTrigger => {
        const nested = subTrigger.nextElementSibling;
        if(!nested || !nested.matches('.nested-menu')) return;
        if(!nested.id) nested.id = uniqueId(doc, 'aqua-ui-submenu');
        if(!subTrigger.hasAttribute('aria-controls')) subTrigger.setAttribute('aria-controls', nested.id);
        if(!subTrigger.hasAttribute('aria-expanded')) subTrigger.setAttribute('aria-expanded', String(!nested.hidden));
      });
    });
    elementsWithin(root, '.aqua-ui-combo-box').forEach(combo => {
      const input = combo.querySelector('input[role="combobox"]');
      const trigger = combo.querySelector('.combo-trigger');
      const panel = combo.querySelector('.combo-options');
      if(!panel) return;
      if(!panel.id) panel.id = uniqueId(doc, 'aqua-ui-options');
      [input, trigger].filter(Boolean).forEach(control => {
        control.setAttribute('aria-controls', panel.id);
        if(!control.hasAttribute('aria-expanded')) control.setAttribute('aria-expanded', String(!panel.hidden));
      });
      if(input && !input.hasAttribute('role')) input.setAttribute('role', 'combobox');
      panel.querySelectorAll('[role="option"]').forEach(option => {
        if(!option.id) option.id = uniqueId(doc, 'aqua-ui-option');
        if(!option.hasAttribute('aria-selected')) option.setAttribute('aria-selected', 'false');
      });
      if(trigger && trigger.getAttribute('aria-expanded') !== 'true') panel.hidden = true;
    });
    elementsWithin(root, '.aqua-ui-tabs').forEach(group => {
      group.setAttribute('role', 'tablist');
      const selected = group.querySelector(':scope > button[aria-pressed="true"]') || group.querySelector(':scope > button');
      if(selected) setExclusivePressed(group, selected, false);
    });
    elementsWithin(root, '.aqua-ui-list-selection').forEach(list => {
      if(!list.hasAttribute('tabindex')) list.tabIndex = 0;
      list.querySelectorAll('[role="option"]').forEach(option => { if(!option.hasAttribute('tabindex')) option.tabIndex = -1; });
    });
    elementsWithin(root, '.aqua-ui-stepper').forEach(stepper => {
      stepper.querySelectorAll('button[data-step="1"]').forEach(button => { if(!button.hasAttribute('aria-label')) button.setAttribute('aria-label', 'Increase value'); });
      stepper.querySelectorAll('button[data-step="-1"]').forEach(button => { if(!button.hasAttribute('aria-label')) button.setAttribute('aria-label', 'Decrease value'); });
    });
  }

  function handleClick(event){
    const target = asElement(event.target);
    if(!target) return;

    const menuItem = target.closest(MENU_ITEM_SELECTOR);
    if(menuItem){
      if(isDisabled(menuItem)) return;
      const submenuTrigger = menuItem.closest('.submenu-trigger') || (menuItem.matches('.submenu-trigger') ? menuItem : null);
      if(submenuTrigger){
        const open = submenuTrigger.getAttribute('aria-expanded') !== 'true';
        setSubmenuOpen(submenuTrigger, open, false);
        emit(submenuTrigger, 'toggle', { expanded:open, component:'submenu' });
        return;
      }
      if(menuItem.hasAttribute('aria-pressed')){
        const pressed = menuItem.getAttribute('aria-pressed') !== 'true';
        menuItem.setAttribute('aria-pressed', String(pressed));
        emit(menuItem, 'action', { action:'toggle', pressed, label:menuItem.textContent.trim() });
        return;
      }
      const option = menuItem.closest('[role="option"]');
      if(option){
        const list = option.closest('[role="listbox"]');
        if(list && list.matches('.aqua-ui-combo-box .combo-options')) selectComboOption(list, option);
      }
      emit(menuItem, 'action', { action:'select', label:menuItem.textContent.trim() });
      const menu = menuItem.closest(MENU_SELECTOR);
      if(menu) closeMenu(menu, true);
      return;
    }

    const comboTrigger = target.closest('.aqua-ui-combo-box .combo-trigger');
    if(comboTrigger){
      if(isDisabled(comboTrigger)) return;
      const combo = comboTrigger.closest('.aqua-ui-combo-box');
      const panel = combo && combo.querySelector('.combo-options');
      const open = comboTrigger.getAttribute('aria-expanded') !== 'true';
      setExpanded(comboTrigger, panel, open);
      const input = combo && combo.querySelector('input[role="combobox"]');
      if(input) input.setAttribute('aria-expanded', String(open));
      if(open && input) input.focus();
      emit(combo, 'toggle', { expanded:open, component:'combo-box' });
      return;
    }

    const comboOption = target.closest('.aqua-ui-combo-box .combo-options [role="option"]');
    if(comboOption){
      if(isDisabled(comboOption)) return;
      const panel = comboOption.closest('.combo-options');
      selectComboOption(panel, comboOption);
      return;
    }

    const menuTriggerButton = target.closest(MENU_TRIGGER_SELECTOR);
    if(menuTriggerButton){
      if(isDisabled(menuTriggerButton)) return;
      const menu = menuTriggerButton.parentElement;
      const open = menuTriggerButton.getAttribute('aria-expanded') !== 'true';
      closeOpenMenus(event.currentTarget, menu);
      setMenuOpen(menu, open, false);
      emit(menu, 'toggle', { expanded:open, component:menuClass(menu) });
      return;
    }

    const segment = target.closest('.aqua-ui-back-forward > button, .aqua-ui-segmented > button, .aqua-ui-tabs > button, .aqua-ui-breadcrumbs > button');
    if(segment){
      if(isDisabled(segment)) return;
      const group = segment.parentElement;
      if(group.matches('.aqua-ui-back-forward')){
        emit(group, 'navigate', { direction:segment === group.firstElementChild ? 'back' : 'forward', button:segment });
      } else {
        setExclusivePressed(group, segment);
      }
      return;
    }

    const listOption = target.closest('.aqua-ui-list-selection [role="option"]');
    if(listOption){
      if(isDisabled(listOption)) return;
      setListSelection(listOption.closest('.aqua-ui-list-selection'), listOption);
      return;
    }

    const stepButton = target.closest('.aqua-ui-stepper button[data-step]');
    if(stepButton){
      if(isDisabled(stepButton)) return;
      stepValue(stepButton.closest('.aqua-ui-stepper'), Number(stepButton.dataset.step));
      return;
    }

    const toolbarToggle = target.closest('.aqua-ui-toolbar-buttons button[aria-pressed]');
    if(toolbarToggle){
      if(isDisabled(toolbarToggle)) return;
      const pressed = toolbarToggle.getAttribute('aria-pressed') !== 'true';
      toolbarToggle.setAttribute('aria-pressed', String(pressed));
      emit(toolbarToggle, 'action', { action:'toggle', pressed, label:toolbarToggle.textContent.trim() });
    }
  }

  function menuClass(menu){
    return Array.from(menu.classList).find(name => name.startsWith('aqua-ui-')) || 'menu';
  }

  function selectComboOption(panel, option){
    const combo = panel && panel.closest('.aqua-ui-combo-box');
    const input = combo && combo.querySelector('input[role="combobox"]');
    const trigger = combo && combo.querySelector('.combo-trigger');
    if(!combo || !input) return;
    const value = option.dataset.comboOption || option.textContent.trim();
    input.value = value;
    panel.querySelectorAll('[role="option"]').forEach(item => item.setAttribute('aria-selected', String(item === option)));
    input.removeAttribute('aria-activedescendant');
    setExpanded(trigger, panel, false);
    input.setAttribute('aria-expanded', 'false');
    input.focus();
    input.dispatchEvent(new Event('input', { bubbles:true }));
    input.dispatchEvent(new Event('change', { bubbles:true }));
    emit(combo, 'change', { component:'combo-box', value });
  }

  function stepValue(stepper, amount){
    const input = stepper && stepper.querySelector('input[type="number"]');
    if(!input || !Number.isFinite(amount)) return;
    const current = Number(input.value || 0);
    const step = Number(input.step || 1);
    const min = input.min === '' ? -Infinity : Number(input.min);
    const max = input.max === '' ? Infinity : Number(input.max);
    const next = Math.max(min, Math.min(max, current + amount * step));
    input.value = String(next);
    input.dispatchEvent(new Event('input', { bubbles:true }));
    input.dispatchEvent(new Event('change', { bubbles:true }));
    emit(stepper, 'change', { component:'stepper', value:next });
  }

  function updateRange(input){
    const output = input.closest('.range-fixture, .lab-menu-volume')?.querySelector('output');
    if(output) output.value = `${input.value}%`;
    input.setAttribute('aria-valuetext', `${input.value}%`);
    emit(input, 'change', { component:input.className, value:Number(input.value) });
  }

  function filterCombo(input){
    const combo = input.closest('.aqua-ui-combo-box');
    const panel = combo && combo.querySelector('.combo-options');
    const trigger = combo && combo.querySelector('.combo-trigger');
    if(!panel) return;
    const query = input.value.trim().toLocaleLowerCase();
    let first = null;
    panel.querySelectorAll('[role="option"]').forEach(option => {
      const match = !query || (option.dataset.comboOption || option.textContent).toLocaleLowerCase().includes(query);
      option.hidden = !match;
      option.setAttribute('aria-selected', 'false');
      if(match && !first) first = option;
    });
    setExpanded(trigger, panel, true);
    input.setAttribute('aria-expanded', 'true');
    if(first) input.setAttribute('aria-activedescendant', first.id);
    else input.removeAttribute('aria-activedescendant');
  }

  function handleInput(event){
    const target = asElement(event.target);
    if(!target) return;
    if(target.matches('.aqua-ui-combo-box input[role="combobox"]')) filterCombo(target);
    if(target.matches('input[type="range"]')) updateRange(target);
  }

  function handleChange(event){
    const target = asElement(event.target);
    if(!target || !target.matches('input[type="checkbox"], input[type="radio"]')) return;
    emit(target, 'change', { component:target.className, checked:target.checked, value:target.value });
  }

  function handleContextMenu(event){
    const target = asElement(event.target);
    const menu = target && target.closest('.aqua-ui-context-menu');
    if(!menu) return;
    event.preventDefault();
    closeOpenMenus(event.currentTarget, menu);
    setMenuOpen(menu, true, true);
    emit(menu, 'toggle', { expanded:true, component:'context-menu' });
  }

  function handlePointerDown(event){
    const target = asElement(event.target);
    setInputModality(event.currentTarget, 'pointer');
    closeOpenMenus(event.currentTarget, target);
  }

  function handleKeydown(event){
    const target = asElement(event.target);
    if(shouldSetKeyboardModality(event, target)) setInputModality(event.currentTarget, 'keyboard');
    if(!target) return;

    const comboInput = target.closest('.aqua-ui-combo-box input[role="combobox"]');
    if(comboInput){
      const combo = comboInput.closest('.aqua-ui-combo-box');
      const panel = combo.querySelector('.combo-options');
      const trigger = combo.querySelector('.combo-trigger');
      const options = visibleEnabled(Array.from(panel.querySelectorAll('[role="option"]')));
      const active = options.find(option => option.id === comboInput.getAttribute('aria-activedescendant')) || options.find(option => option.getAttribute('aria-selected') === 'true');
      if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
        event.preventDefault();
        if(panel.hidden){ setExpanded(trigger, panel, true); comboInput.setAttribute('aria-expanded', 'true'); }
        const currentIndex = options.indexOf(active);
        const nextIndex = event.key === 'ArrowDown' ? Math.min(options.length - 1, currentIndex + 1) : Math.max(0, currentIndex < 0 ? 0 : currentIndex - 1);
        if(options[nextIndex]) comboInput.setAttribute('aria-activedescendant', options[nextIndex].id);
      } else if(event.key === 'Enter' && active){
        event.preventDefault();
        selectComboOption(panel, active);
      } else if(event.key === 'Escape' && !panel.hidden){
        event.preventDefault();
        setExpanded(trigger, panel, false);
        comboInput.setAttribute('aria-expanded', 'false');
        comboInput.removeAttribute('aria-activedescendant');
      }
      return;
    }

    const menuTriggerButton = target.closest(MENU_TRIGGER_SELECTOR);
    if(menuTriggerButton && (event.key === 'ArrowDown' || event.key === 'ArrowUp')){
      event.preventDefault();
      const menu = menuTriggerButton.parentElement;
      setMenuOpen(menu, true, true);
      return;
    }

    const menuItem = target.closest(MENU_ITEM_SELECTOR);
    if(menuItem){
      const menu = menuItem.closest(MENU_SELECTOR);
      const items = Array.from(menu.querySelectorAll('.menu-panel .menu-item'));
      if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
        event.preventDefault();
        moveFocus(items, menuItem, event.key);
      } else if(event.key === 'Escape'){
        event.preventDefault();
        closeMenu(menu, true);
      } else if(event.key === 'ArrowRight' && menuItem.matches('.submenu-trigger')){
        event.preventDefault();
        setSubmenuOpen(menuItem, true, true);
      } else if(event.key === 'ArrowLeft' && menuItem.closest('.nested-menu')){
        event.preventDefault();
        const parentTrigger = menuItem.closest('.nested-menu').previousElementSibling;
        setSubmenuOpen(parentTrigger, false, false);
        if(parentTrigger) parentTrigger.focus();
      }
      return;
    }

    const listOption = target.closest('.aqua-ui-list-selection [role="option"]');
    if(listOption && ['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();
      const list = listOption.closest('.aqua-ui-list-selection');
      const options = Array.from(list.querySelectorAll('[role="option"]'));
      moveFocus(options, listOption, event.key);
      const next = list.querySelector(':focus[role="option"]');
      if(next) setListSelection(list, next);
      return;
    }

    const group = target.closest('.aqua-ui-segmented, .aqua-ui-tabs, .aqua-ui-breadcrumbs');
    if(group && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();
      const buttons = Array.from(group.querySelectorAll(':scope > button')).filter(button => !isDisabled(button));
      moveFocus(buttons, target.closest('button'), event.key);
      const next = group.querySelector(':focus');
      if(next) setExclusivePressed(group, next);
    }
  }

  function init(root){
    const target = root || global.document;
    if(!target || initializedRoots.has(target)) return target;
    prepare(target);
    const handlers = {
      click:handleClick,
      input:handleInput,
      change:handleChange,
      keydown:handleKeydown,
      contextmenu:handleContextMenu,
      pointerdown:handlePointerDown
    };
    Object.entries(handlers).forEach(([type, handler]) => target.addEventListener(type, handler, type === 'pointerdown'));
    initializedRoots.set(target, handlers);
    return target;
  }

  function destroy(root){
    const target = root || global.document;
    const handlers = target && initializedRoots.get(target);
    if(!handlers) return;
    Object.entries(handlers).forEach(([type, handler]) => target.removeEventListener(type, handler, type === 'pointerdown'));
    if(target.nodeType === Node.DOCUMENT_NODE && target.body) target.body.removeAttribute('data-aqua-input-modality');
    initializedRoots.delete(target);
  }

  function setValueIndicator(element, value){
    if(!element || !element.matches('.aqua-ui-progress, .aqua-ui-level')) return false;
    const numeric = Number(value);
    if(!Number.isFinite(numeric)) return false;
    const min = Number(element.getAttribute('aria-valuemin') || 0);
    const max = Number(element.getAttribute('aria-valuemax') || 100);
    const bounded = Math.max(min, Math.min(max, numeric));
    element.setAttribute('aria-valuenow', String(bounded));
    const fill = element.querySelector('.fill');
    if(fill) fill.style.width = `${max === min ? 0 : ((bounded - min) / (max - min)) * 100}%`;
    return true;
  }

  const api = Object.freeze({ init, destroy, setValueIndicator });
  global.BlissAquaUIKit = api;
  if(global.document){
    if(global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', () => init(global.document), { once:true });
    else init(global.document);
  }
})(window);
