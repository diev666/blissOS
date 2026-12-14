(() => {
  'use strict';

  const body = document.body;
  const status = document.getElementById('gallery-status');
  const platinumRoot = document.querySelector('.platinum-ui');
  if (window.BlissPlatinumUIKit) window.BlissPlatinumUIKit.init(platinumRoot);
  else if (status) status.textContent = 'Platinum UI Kit module failed to load.';
  const indeterminate = document.getElementById('sample-indeterminate');
  if (indeterminate) indeterminate.indeterminate = true;
  const say = message => { if (status) status.textContent = message; };

  const dialogSamples = [
    ['information', 'Information', 'The demo uses disposable data.'],
    ['error', 'Error', 'The sample file could not be opened.'],
    ['warning', 'Warning', 'The sample folder is nearly full.'],
    ['confirmation', 'Confirmation', 'Continue with this demonstration?', true],
    ['destructive', 'Destructive Confirmation', 'Delete the sample item?', true],
    ['save', "Save / Don’t Save / Cancel", 'Choose what to do with the sample changes.', true],
    ['input', 'Input', 'Enter a name for the sample item.', true],
    ['progress', 'Progress', 'Sample progress at 62%.'],
    ['about', 'About & Credits', 'BlissOS · Design by DIEV']
  ];
  const dialogLabels = { ok: 'OK', cancel: 'Cancel', delete: 'Delete', discard: "Don’t Save", save: 'Save', value: 'Name' };
  const sampleOwner = document.getElementById('dialog-samples');
  dialogSamples.forEach(([type, title, message, modal]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pui-button';
    button.textContent = title;
    button.addEventListener('click', async () => {
      const active = document.querySelector('.bliss-universal-dialog[open]');
      if (active) {
        active.querySelector('.pui-button-default, button')?.focus();
        return;
      }
      const dialog = window.BlissDialogs.open({
        type, title, message, modal, owner: sampleOwner, opener: button,
        translate: key => dialogLabels[key.split('.').pop()],
        icon: type === 'error' ? '../assets/shared/ui/alert.png' : undefined
      });
      if (type === 'progress') dialog.setProgress(62);
      const { action, value } = await dialog.result;
      document.getElementById('dialog-result').textContent = value === undefined
        ? `Result: ${action}` : `Result: ${action} (${value})`;
    });
    sampleOwner.append(button);
  });

  const navigationForm = document.getElementById('sample-navigation-toolbar');
  if (navigationForm) {
    const back = document.getElementById('sample-nav-back');
    const forward = document.getElementById('sample-nav-forward');
    const home = document.getElementById('sample-nav-home');
    const query = document.getElementById('sample-nav-search');
    const location = document.getElementById('sample-nav-location');
    const history = ['Home', 'Documents'];
    let historyIndex = 1;
    const renderLocation = () => {
      back.disabled = historyIndex === 0;
      forward.disabled = historyIndex >= history.length - 1;
      location.textContent = 'Current location: ' + history[historyIndex];
    };
    const visit = value => {
      history.splice(historyIndex + 1);
      history.push(value);
      historyIndex = history.length - 1;
      renderLocation();
    };
    back.addEventListener('click', () => {
      if (historyIndex > 0) { historyIndex -= 1; renderLocation(); }
    });
    forward.addEventListener('click', () => {
      if (historyIndex < history.length - 1) { historyIndex += 1; renderLocation(); }
    });
    home.addEventListener('click', () => visit('Home'));
    navigationForm.addEventListener('submit', event => {
      event.preventDefault();
      const term = query.value.trim();
      if (!term) return;
      visit('Search results for “' + term + '”');
      say('Local gallery search: ' + term);
    });
    document.getElementById('sample-focus-search')?.addEventListener('click', () => {
      document.getElementById('sample-focused-search')?.focus();
    });
    renderLocation();
  }

  document.getElementById('mode-toggle')?.addEventListener('click', event => {
    const dark = body.getAttribute('data-blissos-mode') !== 'dark';
    body.setAttribute('data-blissos-mode', dark ? 'dark' : 'light');
    event.currentTarget.setAttribute('aria-pressed', String(dark));
    event.currentTarget.textContent = dark ? 'Light Mode' : 'Dark Mode';
    say(`Gallery mode: ${dark ? 'Dark' : 'Light'}.`);
  });

  document.getElementById('gallery-reset')?.addEventListener('click', () => window.location.reload());

  document.querySelectorAll('[data-demo-action]').forEach(button => {
    button.addEventListener('click', () => say(`${button.dataset.demoAction} activated in the sample.`));
  });

  const toggle = document.getElementById('sample-toggle');
  toggle?.addEventListener('click', () => {
    const pressed = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed', String(pressed));
    toggle.textContent = `Grid: ${pressed ? 'On' : 'Off'}`;
    say(`Latched toggle: ${pressed ? 'On' : 'Off'}.`);
  });

  document.querySelectorAll('[data-menu-choice]').forEach(item => {
    item.addEventListener('pui:action', () => {
      say(`Menu item selected: ${item.dataset.menuChoice}.`);
    });
  });

  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const selectTab = tab => {
    tabs.forEach(candidate => {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(candidate.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      selectTab(tabs[next]);
      tabs[next].focus();
    });
  });

  const stepperValue = document.getElementById('stepper-value');
  document.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => {
      const current = Number(stepperValue?.textContent || 0);
      const next = Math.max(0, Math.min(9, current + Number(button.dataset.step)));
      if (stepperValue) stepperValue.textContent = String(next);
      say(`Stepper value: ${next}.`);
    });
  });

  document.getElementById('sample-popup')?.addEventListener('change', event => say(`Pop-up selection: ${event.currentTarget.value}.`));
  document.getElementById('sample-list')?.addEventListener('change', event => say(`List selection: ${event.currentTarget.value}.`));

  const selectableRows = Array.from(document.querySelectorAll('[data-selectable-row]'));
  const selectRow = (row, moveFocus = false) => {
    selectableRows.forEach(candidate => {
      const selected = candidate === row;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
    });
    if (moveFocus) row.focus();
    say(`Table item selected: ${row.cells[0]?.textContent || 'item'}.`);
  };
  selectableRows.forEach((row, index) => {
    row.addEventListener('click', () => selectRow(row));
    row.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowDown') next = Math.min(selectableRows.length - 1, index + 1);
      else if (event.key === 'ArrowUp') next = Math.max(0, index - 1);
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = selectableRows.length - 1;
      else if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); selectRow(row); return; }
      else return;
      event.preventDefault();
      selectRow(selectableRows[next], true);
    });
  });

  document.querySelectorAll('input[type="range"]').forEach(input => {
    input.addEventListener('input', () => say(`${input.getAttribute('aria-label')}: ${input.value}%.`));
  });
})();
