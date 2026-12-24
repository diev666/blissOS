(() => {
  'use strict';

  const body = document.body;
  const status = document.getElementById('gallery-status');
  const say = (primary, secondary = body.classList.contains('dark') ? 'Dark' : 'Light') => {
    if (!status) return;
    const cells = status.querySelectorAll('.b98-status-cell');
    if (cells[0]) cells[0].textContent = primary;
    if (cells[1]) cells[1].textContent = secondary;
  };

  document.getElementById('mode-toggle')?.addEventListener('click', event => {
    const dark = !body.classList.contains('dark');
    body.classList.toggle('dark', dark);
    event.currentTarget.setAttribute('aria-pressed', String(dark));
    event.currentTarget.textContent = dark ? 'Light Mode' : 'Dark Mode';
    say(`Gallery mode: ${dark ? 'Dark' : 'Light'}.`, dark ? 'Dark' : 'Light');
  });
  document.getElementById('gallery-reset')?.addEventListener('click', () => window.location.reload());

  document.querySelectorAll('[data-demo-action]').forEach(button => {
    button.addEventListener('click', () => say(`${button.dataset.demoAction} activated in the gallery.`));
  });
  document.querySelectorAll('.b98-toggle').forEach(button => {
    button.addEventListener('click', () => {
      const pressed = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(pressed));
      button.textContent = `${button.dataset.toggleLabel}: ${pressed ? 'On' : 'Off'}`;
      say(`${button.dataset.toggleLabel}: ${pressed ? 'On' : 'Off'}.`);
    });
  });

  const tabs = [...document.querySelectorAll('[role="tablist"] .b98-tab')];
  const activateTab = tab => {
    tabs.forEach(candidate => {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(candidate.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
    say(`Tab selected: ${tab.textContent.trim()}.`);
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', event => {
      let nextIndex = index;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[nextIndex].focus();
      activateTab(tabs[nextIndex]);
    });
  });

  const stepValue = document.getElementById('step-value');
  document.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => {
      if (!stepValue) return;
      const value = Math.max(0, Math.min(9, Number(stepValue.value || stepValue.textContent) + Number(button.dataset.step)));
      stepValue.value = String(value);
      stepValue.textContent = String(value);
      say(`Sample quantity: ${value}.`);
    });
  });

  const range = document.getElementById('sample-range');
  const rangeValue = document.getElementById('range-value');
  range?.addEventListener('input', () => {
    if (rangeValue) rangeValue.value = range.value;
    if (rangeValue) rangeValue.textContent = range.value;
    say(`Sample range: ${range.value}.`);
  });

  document.querySelectorAll('.b98-menu-item[data-menu-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const menu = button.closest('details');
      if (menu) menu.open = false;
      say(`Gallery command: ${button.dataset.menuChoice}.`);
    });
  });

  document.querySelectorAll('.b98-listbox').forEach(listbox => {
    const options = [...listbox.querySelectorAll('[role="option"]')];
    const select = option => {
      options.forEach(candidate => candidate.setAttribute('aria-selected', String(candidate === option)));
      option.focus();
      say(`List selection: ${option.textContent.trim()}.`);
    };
    options.forEach((option, index) => option.addEventListener('click', () => select(option)));
    listbox.addEventListener('keydown', event => {
      const selected = Math.max(0, options.findIndex(option => option.getAttribute('aria-selected') === 'true'));
      let next = selected;
      if (event.key === 'ArrowDown') next = Math.min(options.length - 1, selected + 1);
      else if (event.key === 'ArrowUp') next = Math.max(0, selected - 1);
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = options.length - 1;
      else return;
      event.preventDefault();
      select(options[next]);
    });
  });

  document.querySelectorAll('.b98-table tbody tr').forEach(row => {
    row.tabIndex = 0;
    row.addEventListener('click', () => {
      row.parentElement.querySelectorAll('tr').forEach(candidate => candidate.setAttribute('aria-selected', String(candidate === row)));
      say(`Table row selected: ${row.cells[0]?.textContent.trim() || ''}.`);
    });
  });
})();
