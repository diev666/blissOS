(() => {
  const families = Object.freeze({
    information: ['ok'], error: ['ok'], warning: ['ok'],
    confirmation: ['cancel', 'ok'], destructive: ['cancel', 'delete'],
    save: ['cancel', 'discard', 'save'], input: ['cancel', 'ok'],
    progress: ['cancel'], about: ['ok']
  });
  const icons = {
    information: 'i', error: '!', warning: '!', confirmation: '?',
    destructive: '!', save: '?', input: '', progress: '', about: 'i'
  };
  let sequence = 0;

  function open({ type, title, message, icon, owner, modal = false, actions = families[type],
    defaultAction, cancelAction, opener = document.activeElement, available = () => true,
    translate = key => key, value = '' }) {
    if (!Object.hasOwn(families, type) || !actions?.length) throw new TypeError('Invalid dialog family or actions');
    const resolveLabel = id => translate('dialogs.' + id);
    const destructive = new Set(['delete', 'discard']);
    if (cancelAction === undefined) {
      cancelAction = actions.includes('cancel') ? 'cancel' : actions.length === 1 && actions[0] === 'ok' ? 'ok' : null;
    }
    const safe = id => actions.includes(id) && !destructive.has(id) && !(type === 'destructive' && id !== 'cancel');
    const primary = (safe(defaultAction) && defaultAction) ||
      ((type === 'destructive' || type === 'save') && safe(cancelAction) && cancelAction) ||
      actions.find(id => id !== cancelAction && safe(id)) || actions.find(safe);
    const dialog = document.createElement('dialog');
    const id = 'bliss-universal-dialog-' + ++sequence;
    dialog.className = 'bliss-universal-dialog platinum-ui';
    dialog.dataset.dialogType = type;
    dialog.setAttribute('aria-labelledby', id);
    dialog.setAttribute('aria-describedby', id + '-message');
    if (type === 'error' || type === 'destructive') dialog.setAttribute('role', 'alertdialog');
    const heading = document.createElement('h2');
    heading.id = id;
    heading.textContent = title;
    const body = document.createElement('p');
    body.id = id + '-message';
    body.textContent = message;
    const mark = document.createElement('span');
    mark.className = 'bliss-universal-dialog-icon';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = icons[type] || '';
    if (icon) {
      const image = document.createElement('img');
      image.src = icon;
      image.alt = '';
      mark.replaceChildren(image);
    }
    const footer = document.createElement('footer');
    const input = type === 'input' ? document.createElement('input') : null;
    const progress = type === 'progress' ? document.createElement('progress') : null;
    if (input) {
      input.className = 'pui-input';
      input.value = value;
      input.setAttribute('aria-label', resolveLabel('value'));
    }
    if (progress) {
      progress.className = 'pui-progress';
      progress.max = 100;
      progress.setAttribute('aria-label', title);
    }
    dialog.append(heading, body, mark, ...(input ? [input] : []), ...(progress ? [progress] : []), footer);
    const listeners = new AbortController();
    const buttons = new Map();
    let complete;
    let finished = false;
    let stackObserver;
    const ownerWindow = owner?.closest('.window') || owner;
    const result = new Promise(resolve => { complete = resolve; });
    const observer = new MutationObserver(() => {
      if (!dialog.isConnected) finish('dismissed');
      else if (!available() || (owner && (!owner.isConnected || owner.closest('[hidden], .hidden, [inert]')))) finish('owner-unavailable');
    });
    function syncOwnerStack() {
      if (!ownerWindow || !dialog.isConnected) return;
      const ownerZ = Number.parseFloat(getComputedStyle(ownerWindow).zIndex) || 0;
      const active = ownerWindow.classList.contains('active') || ownerWindow.dataset.active === '1';
      dialog.style.zIndex = String(ownerZ + (active ? 1 : -1));
    }
    function finish(action) {
      if (finished) return;
      finished = true;
      observer.disconnect();
      stackObserver?.disconnect();
      listeners.abort();
      const restore = dialog.contains(document.activeElement);
      if (dialog.open) dialog.close();
      dialog.remove();
      if (restore && opener?.isConnected && !opener.closest('[hidden], .hidden, [inert]')) {
        opener.focus({ preventScroll: true });
      }
      complete({ action, ...(input && action === 'ok' ? { value: input.value } : {}) });
    }
    for (const action of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pui-button' + (action === primary ? ' pui-button-default' : '');
      button.textContent = resolveLabel(action);
      button.addEventListener('click', () => finish(action), { signal: listeners.signal });
      buttons.set(action, button);
      footer.append(button);
    }
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (cancelAction) finish(cancelAction);
    }, { signal: listeners.signal });
    dialog.addEventListener('close', () => finish('dismissed'), { signal: listeners.signal });
    dialog.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (cancelAction) finish(cancelAction);
      } else if (event.key === 'Enter') {
        const focused = document.activeElement;
        if (focused?.tagName === 'BUTTON' && !destructive.has([...buttons].find(([, button]) => button === focused)?.[0])) return;
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat && primary) finish(primary);
      }
    }, { signal: listeners.signal });
    if (!available() || (owner && (!owner.isConnected || owner.closest('[hidden], .hidden, [inert]')))) {
      finish('owner-unavailable');
    } else {
      document.body.append(dialog);
      if (modal) dialog.showModal();
      else dialog.show();
      (input || buttons.get(primary) || footer.firstElementChild).focus();
      if (owner) observer.observe(owner, { attributes: true, attributeFilter: ['class', 'hidden', 'inert', 'style'] });
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'data-blissos-style'], childList: true, subtree: true });
      if (ownerWindow) {
        stackObserver = new MutationObserver(syncOwnerStack);
        stackObserver.observe(document.getElementById('windows') || document.body, {
          attributes: true, attributeFilter: ['class', 'style', 'data-active'], subtree: true
        });
        syncOwnerStack();
      }
    }
    return {
      element: dialog,
      result,
      close: () => finish('dismissed'),
      setProgress(number) {
        if (progress && Number.isFinite(number)) progress.value = number;
      }
    };
  }

  window.BlissDialogs = Object.freeze({ families: Object.freeze(Object.keys(families)), open });
})();
