(function(){
  'use strict';

  const body = document.body;
  const disabledSnapshots = new WeakMap();
  const historyByCard = new WeakMap();

  function feedback(card, message){
    const output = card && card.querySelector('.gallery-feedback');
    if(output) output.textContent = message;
  }

  function setDemoDisabled(card, disabled){
    const stage = card.querySelector('.gallery-stage');
    const button = card.querySelector('[data-gallery-disable]');
    if(!stage || !button) return;
    let snapshot = disabledSnapshots.get(stage);
    if(disabled){
      snapshot = Array.from(stage.querySelectorAll('button,input,textarea,select,[role="option"]')).map(control => ({
        control,
        disabled:('disabled' in control) ? control.disabled : null,
        ariaDisabled:control.getAttribute('aria-disabled')
      }));
      disabledSnapshots.set(stage, snapshot);
      stage.setAttribute('aria-disabled','true');
      snapshot.forEach(({control}) => {
        if('disabled' in control && !control.disabled) control.disabled = true;
        else if(control.matches('[role="option"]')) control.setAttribute('aria-disabled','true');
      });
      button.setAttribute('aria-pressed','true');
      button.textContent = 'Enable sample';
      feedback(card,'Disabled state applied to the sample controls.');
      return;
    }
    stage.removeAttribute('aria-disabled');
    (snapshot || []).forEach(({control,disabled:wasDisabled,ariaDisabled}) => {
      if('disabled' in control && wasDisabled !== null) control.disabled = wasDisabled;
      if(ariaDisabled === null) control.removeAttribute('aria-disabled');
      else control.setAttribute('aria-disabled',ariaDisabled);
    });
    disabledSnapshots.delete(stage);
    button.setAttribute('aria-pressed','false');
    button.textContent = 'Disable sample';
    feedback(card,'Sample controls enabled.');
  }

  function setNavigationState(card, index){
    const group = card.querySelector('.aqua-ui-back-forward');
    if(!group) return;
    const buttons = Array.from(group.querySelectorAll(':scope > button'));
    const pages = ['History: Previous','History: Current','History: Next'];
    const bounded = Math.max(0,Math.min(pages.length - 1,index));
    historyByCard.set(card,bounded);
    if(buttons[0]) buttons[0].disabled = bounded === 0;
    if(buttons[1]) buttons[1].disabled = bounded === pages.length - 1;
    feedback(card,pages[bounded]);
  }

  document.getElementById('gallery-mode')?.addEventListener('click',event => {
    const dark = body.getAttribute('data-blissos-mode') !== 'dark';
    body.setAttribute('data-blissos-mode',dark ? 'dark' : 'light');
    event.currentTarget.setAttribute('aria-pressed',String(dark));
    event.currentTarget.textContent = dark ? 'Light Mode' : 'Dark Mode';
  });

  document.getElementById('gallery-window-state')?.addEventListener('click',event => {
    const inactive = event.currentTarget.getAttribute('aria-pressed') !== 'true';
    document.querySelectorAll('.gallery-stage.window').forEach(stage => stage.setAttribute('data-active',inactive ? '0' : '1'));
    event.currentTarget.setAttribute('aria-pressed',String(inactive));
    event.currentTarget.textContent = inactive ? 'Windows inactive' : 'Window active';
  });

  document.getElementById('gallery-reset')?.addEventListener('click',() => window.location.reload());

  document.querySelectorAll('.gallery-card').forEach(card => {
    const disableButton = card.querySelector('[data-gallery-disable]');
    disableButton?.addEventListener('click',() => {
      setDemoDisabled(card,disableButton.getAttribute('aria-pressed') !== 'true');
    });

    if(card.dataset.component === 'back-forward') setNavigationState(card,1);

    const valueControl = card.querySelector('[data-gallery-indicator-value]');
    if(valueControl){
      const update = () => {
        const indicator = card.querySelector(`.aqua-ui-${valueControl.dataset.galleryIndicatorValue}`);
        if(window.BlissAquaUIKit?.setValueIndicator(indicator,valueControl.value)){
          const output = valueControl.parentElement.querySelector('output');
          if(output) output.value = `${valueControl.value}%`;
        }
      };
      valueControl.addEventListener('input',update);
      update();
    }
  });

  document.addEventListener('aqua-ui:navigate',event => {
    const card = event.target.closest('.gallery-card');
    if(!card) return;
    const current = historyByCard.get(card) ?? 1;
    setNavigationState(card,current + (event.detail.direction === 'back' ? -1 : 1));
  });

  document.addEventListener('aqua-ui:change',event => {
    const card = event.target.closest('.gallery-card');
    if(!card) return;
    const detail = event.detail || {};
    if(Array.isArray(detail.selected)) feedback(card,`Selected: ${detail.selected.join(', ') || 'none'}`);
    else if(detail.selected) feedback(card,`Selected: ${detail.selected}`);
    else if(typeof detail.value === 'number') feedback(card,`Demo value: ${detail.value}${event.target.matches('input[type="range"]') ? '%' : ''}`);
    else if(typeof detail.checked === 'boolean') feedback(card,detail.checked ? 'Checked / enabled.' : 'Unchecked / disabled.');
  });

  document.addEventListener('aqua-ui:action',event => {
    const card = event.target.closest('.gallery-card');
    if(!card) return;
    const detail = event.detail || {};
    if(detail.action === 'toggle') feedback(card,`${detail.label || 'Control'}: ${detail.pressed ? 'on' : 'off'} (demo only)`);
    else feedback(card,`${detail.label || 'Menu action'} selected (demo only)`);
  });

  document.addEventListener('aqua-ui:toggle',event => {
    const card = event.target.closest('.gallery-card');
    if(card) feedback(card,`${event.detail.component} ${event.detail.expanded ? 'opened' : 'closed'}.`);
  });
})();
