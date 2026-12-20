(function(){
  const root = document.getElementById('bliss-installer');
  if(!root) return;

  const SYSTEMS = Object.freeze([
    { id:'bliss98', nameKey:'system.name.bliss98', modeKey:'darkMode' },
    { id:'blissos', nameKey:'system.name.platinum', modeKey:'blissosDarkMode' },
    { id:'blissaqua', nameKey:'system.name.x', modeKey:'blissosDarkMode' },
  ]);
  const PROFILE_KEY = 'bliss98_user_profile_v1';
  const OS_THEME_KEY = 'bliss98_os_theme';
  const OS_PROFILES_KEY = 'bliss98_os_profiles';
  const NAME_LIMIT = 32;
  const $ = (selector, scope=root) => scope.querySelector(selector);
  const $$ = (selector, scope=root) => Array.from(scope.querySelectorAll(selector));
  const draft = { name:'', profilePictureId:null, system:'bliss98', darkMode:false };
  let currentStep = 0;
  let busy = false;
  let profilePictures = [];

  function message(key){ return typeof t === 'function' ? t(key) : key; }

  function systemById(id){ return SYSTEMS.find(system => system.id === id) || SYSTEMS[0]; }

  function getThemeLogo(systemId, darkMode=draft.darkMode, useRainbowForBlissX=false){
    const mode = useRainbowForBlissX && systemId === 'blissaqua' ? 'dark' : darkMode ? 'dark' : 'light';
    return typeof resolveBlissIdentityAsset === 'function'
      ? resolveBlissIdentityAsset('systemMenuBar', { system:systemId, mode })
      : null;
  }

  function refreshLogos(){
    $$('[data-installer-logo-system]').forEach(image => {
      const src = getThemeLogo(image.dataset.installerLogoSystem, draft.darkMode, true);
      if(src && image.getAttribute('src') !== src) image.setAttribute('src', src);
    });
    $$('[data-installer-system-logo]').forEach(image => {
      const src = getThemeLogo(image.dataset.installerSystemLogo, draft.darkMode, true);
      if(src && image.getAttribute('src') !== src) image.setAttribute('src', src);
    });
  }

  function validName(value){
    const name = String(value || '').trim();
    return name.length > 0 && name.length <= NAME_LIMIT && !/[\u0000-\u001f\u007f]/.test(name);
  }

  function ensureSelectedPicture(){
    profilePictures = window.BlissUserProfile?.listPictures?.() || [];
    if(!profilePictures.length){
      draft.profilePictureId = null;
      return;
    }
    if(profilePictures.some(picture => picture.id === draft.profilePictureId)) return;
    const resolved = window.BlissUserProfile?.resolvePicture?.(draft.profilePictureId);
    draft.profilePictureId = resolved?.id || profilePictures[0].id;
  }

  function createPictureChoice(picture, index){
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'profile-choice';
    button.dataset.profilePicture = picture.id;
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(picture.id === draft.profilePictureId));
    button.tabIndex = picture.id === draft.profilePictureId || (index === 0 && !draft.profilePictureId) ? 0 : -1;
    button.title = picture.name;

    const disk = document.createElement('span');
    disk.className = 'profile-disk';
    const presentation = picture.presentation || {};
    const fit = presentation.fit === 'cover' ? 'cover' : 'contain';
    disk.dataset.pictureFit = fit;
    const image = document.createElement('img');
    image.src = picture.asset;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.style.setProperty('--avatar-fit', fit);
    image.style.setProperty('--avatar-position', presentation.position || '50% 50%');
    image.style.setProperty('--avatar-scale', String(Number.isFinite(presentation.scale) ? presentation.scale : 1));
    image.style.setProperty('--avatar-offset-x', `${Number.isFinite(presentation.offsetX) ? presentation.offsetX : 0}px`);
    image.style.setProperty('--avatar-offset-y', `${Number.isFinite(presentation.offsetY) ? presentation.offsetY : 0}px`);
    disk.appendChild(image);

    const label = document.createElement('b');
    label.textContent = picture.name;
    const radio = document.createElement('span');
    radio.className = 'radio';
    radio.setAttribute('aria-hidden', 'true');
    button.append(disk, label, radio);
    button.addEventListener('click', ()=>selectPicture(picture.id, true));
    return button;
  }

  function renderPictures(){
    ensureSelectedPicture();
    const grid = $('#installerProfileGrid');
    if(!grid) return;
    const fragment = document.createDocumentFragment();
    profilePictures.forEach((picture, index)=>fragment.appendChild(createPictureChoice(picture, index)));
    grid.replaceChildren(fragment);
    updatePictureSelection();
  }

  function updatePictureSelection(){
    $$('#installerProfileGrid [data-profile-picture]').forEach((button, index, choices)=>{
      const selected = button.dataset.profilePicture === draft.profilePictureId;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    const picture = profilePictures.find(entry => entry.id === draft.profilePictureId);
    const status = $('#installerProfileSelection');
    if(status) status.textContent = picture ? message('installer.profile.selected').replace('{name}', picture.name) : '';
  }

  function selectPicture(id, focus=false){
    if(!profilePictures.some(picture => picture.id === id)) return;
    draft.profilePictureId = id;
    updatePictureSelection();
    if(focus) $(`[data-profile-picture="${CSS.escape(id)}"]`)?.focus();
    updateControls();
  }

  function selectSystem(id, focus=false){
    if(!SYSTEMS.some(system => system.id === id)) return;
    draft.system = id;
    $$('#installerSystemChoices [data-installer-system-choice]').forEach(button => {
      const selected = button.dataset.installerSystemChoice === id;
      button.setAttribute('aria-checked', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    refreshLogos();
    updateControls();
    if(focus) $(`[data-installer-system-choice="${CSS.escape(id)}"]`)?.focus();
  }

  function setError(key){
    const error = $('#installerError');
    if(!error) return;
    error.textContent = key ? message(key) : '';
    error.hidden = !key;
  }

  function maxAvailableStep(){
    if(!validName($('#installerName')?.value ?? draft.name)) return 0;
    if(!profilePictures.some(picture => picture.id === draft.profilePictureId)) return 1;
    return 2;
  }

  function updateControls(){
    const nameInput = $('#installerName');
    if(nameInput && nameInput.value !== draft.name) draft.name = nameInput.value;
    const validUser = validName(draft.name);
    const validPhoto = profilePictures.some(picture => picture.id === draft.profilePictureId);
    const validSystem = SYSTEMS.some(system => system.id === draft.system);
    const canAdvance = currentStep === 0 ? validUser : currentStep === 1 ? validUser && validPhoto : validUser && validPhoto && validSystem;
    const next = $('#installerNext');
    const back = $('#installerBack');
    const dark = $('#installerDarkMode');
    if(next){
      next.disabled = busy || !canAdvance;
      const key = currentStep === 2 ? 'installer.install' : 'installer.continue';
      next.dataset.i18n = key;
      next.textContent = message(key);
    }
    if(back){
      back.hidden = currentStep === 0 || busy;
      back.disabled = busy;
    }
    if(dark){
      dark.hidden = currentStep !== 2 || busy;
      dark.setAttribute('aria-pressed', String(draft.darkMode));
      dark.classList.toggle('dark-active', draft.darkMode);
      dark.textContent = message(draft.darkMode ? 'installer.dark.on' : 'installer.dark.off');
    }
    $$('.installer-step').forEach(button => {
      const target = Number(button.dataset.installerStep);
      const isInstall = target === 3;
      const reachable = target <= maxAvailableStep();
      button.disabled = busy || (isInstall ? currentStep !== 2 || !canAdvance : !reachable);
      button.classList.toggle('is-done', target < currentStep);
      if(target === currentStep && !isInstall) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }

  function setStep(step, focus=true){
    currentStep = Math.max(0, Math.min(2, Number(step) || 0));
    $$('#installerBody [data-installer-panel]').forEach(panel => {
      panel.hidden = Number(panel.dataset.installerPanel) !== currentStep;
    });
    setError(null);
    updateControls();
    if(focus){
      const target = currentStep === 0 ? $('#installerName')
        : currentStep === 1 ? $(`[data-profile-picture="${CSS.escape(draft.profilePictureId || '')}"]`)
          : $(`[data-installer-system-choice="${CSS.escape(draft.system)}"]`);
      target?.focus();
    }
  }

  function readInitialDraft(profile){
    const current = profile || window.BlissUserProfile?.get?.() || {};
    const legacyName = safeStorage.getItem('bliss98_user') || '';
    const name = current.displayName || legacyName;
    draft.name = String(name || '').slice(0, NAME_LIMIT);
    draft.profilePictureId = current.profilePictureId || null;
    draft.system = typeof getCurrentOsThemeChoice === 'function' ? getCurrentOsThemeChoice() : 'bliss98';
    draft.darkMode = draft.system === 'bliss98' ? !!state.settings.darkMode : !!state.settings.blissosDarkMode;
    const input = $('#installerName');
    if(input) input.value = draft.name;
    ensureSelectedPicture();
    renderPictures();
    selectSystem(draft.system, false);
    refreshLogos();
  }

  function show(profile){
    if(!root) return;
    if(profile?.installationComplete || window.BlissUserProfile?.get?.().installationComplete){
      hide();
      return;
    }
    readInitialDraft(profile);
    root.classList.remove('hidden');
    root.setAttribute('aria-hidden', 'false');
    const login = document.getElementById('login');
    const desktop = document.getElementById('desktop');
    if(login) login.inert = true;
    if(desktop) desktop.inert = true;
    if(typeof applyI18nTo === 'function') applyI18nTo(root);
    setStep(0, false);
    $('#installerName')?.focus();
  }

  function hide(){
    root.classList.add('hidden');
    root.setAttribute('aria-hidden', 'true');
    const login = document.getElementById('login');
    const desktop = document.getElementById('desktop');
    if(login) login.inert = false;
    if(desktop) desktop.inert = false;
  }

  function storageWritable(){
    let storage;
    try{ storage = window.localStorage; } catch { return false; }
    const key = `__bliss_installer_write_probe_${Date.now()}_${Math.random().toString(36).slice(2)}__`;
    let previous = null;
    let hadPrevious = false;
    let writable = false;
    try{
      previous = storage.getItem(key);
      hadPrevious = true;
      const marker = `ok-${Date.now()}`;
      storage.setItem(key, marker);
      writable = storage.getItem(key) === marker;
    } catch {}
    if(hadPrevious){
      try{
        if(previous === null) storage.removeItem(key);
        else storage.setItem(key, previous);
      } catch { writable = false; }
    }
    return writable;
  }

  function persistSelectedPreferences(){
    setOsTheme(draft.system);
    if(draft.system === 'bliss98') setDarkMode(draft.darkMode, true);
    else setBlissOSDarkMode(draft.darkMode);

    const selectedTheme = window.localStorage.getItem(OS_THEME_KEY);
    const profiles = JSON.parse(window.localStorage.getItem(OS_PROFILES_KEY) || '{}');
    const profile = profiles[draft.system];
    return selectedTheme === draft.system && !!profile && profile[systemById(draft.system).modeKey] === draft.darkMode;
  }

  function enterStartup(){
    const startup = $('#installerStartup');
    const body = $('#installerBody');
    const footer = $('#installerFooter');
    const logo = $('#installerStartupLogo');
    const name = $('#installerStartupName');
    const selectedSystem = systemById(draft.system);
    const logoPath = getThemeLogo(draft.system, draft.darkMode);
    if(body) body.hidden = true;
    if(footer) footer.hidden = true;
    if(startup){
      startup.hidden = false;
      startup.dataset.system = draft.system;
    }
    if(logo && logoPath) logo.src = logoPath;
    if(name) name.textContent = message(selectedSystem.nameKey);
    setError(null);
  }

  async function install(){
    if(busy) return;
    const name = String($('#installerName')?.value || '').trim();
    draft.name = name;
    ensureSelectedPicture();
    updateControls();
    if(!validName(name) || !profilePictures.some(picture => picture.id === draft.profilePictureId) || !SYSTEMS.some(system => system.id === draft.system)) return;
    if(typeof window.enterBlissDesktop !== 'function'){
      setError('installer.installError');
      return;
    }
    if(!storageWritable()){
      setError('installer.storageError');
      return;
    }

    busy = true;
    setError(null);
    updateControls();
    try{
      if(!persistSelectedPreferences()) throw new Error('System preference persistence could not be verified.');
      const completed = window.BlissUserProfile?.completeInstallation?.({
        displayName:name,
        profilePictureId:draft.profilePictureId,
      });
      if(!completed?.installationComplete){
        setError('installer.installError');
        busy = false;
        updateControls();
        return;
      }
      const profileRaw = window.localStorage.getItem(PROFILE_KEY);
      if(!profileRaw || JSON.parse(profileRaw).installationComplete !== true) throw new Error('Completed profile was not durable.');

      enterStartup();
      try{ playSfxOnce('boot', { allowPending:true }); } catch {}
      await new Promise(resolve => window.setTimeout(resolve, 2000));
      const username = document.getElementById('username');
      if(username) username.value = name;
      hide();
      window.enterBlissDesktop();
    } catch(error){
      console.error('BlissOS Installer:', error);
      const startup = $('#installerStartup');
      const body = $('#installerBody');
      const footer = $('#installerFooter');
      if(startup) startup.hidden = true;
      if(body) body.hidden = false;
      if(footer) footer.hidden = false;
      setError('installer.installError');
      busy = false;
      updateControls();
    }
  }

  function advance(){
    if(currentStep < 2){
      if($('#installerNext')?.disabled) return;
      setStep(currentStep + 1);
    } else {
      install();
    }
  }

  function handleRadioKey(event, selector){
    const buttons = $$(selector);
    if(!buttons.length) return;
    const focusedIndex = buttons.findIndex(button => button === document.activeElement);
    const checkedIndex = buttons.findIndex(button => button.getAttribute('aria-checked') === 'true');
    const current = focusedIndex >= 0 ? focusedIndex : checkedIndex;
    let next = current < 0 ? 0 : current;
    if(event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (next + 1) % buttons.length;
    else if(event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (next - 1 + buttons.length) % buttons.length;
    else if(event.key === 'Home') next = 0;
    else if(event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[next].click();
    buttons[next].focus();
  }

  $('#installerName')?.addEventListener('input', ()=>{
    draft.name = $('#installerName').value;
    setError(null);
    updateControls();
  });
  $('#installerName')?.addEventListener('keydown', event=>{
    if(event.key === 'Enter' && !$('#installerNext')?.disabled){ event.preventDefault(); advance(); }
  });
  $('#installerNext')?.addEventListener('click', advance);
  $('#installerBack')?.addEventListener('click', ()=>setStep(currentStep - 1));
  $('#installerDarkMode')?.addEventListener('click', ()=>{
    draft.darkMode = !draft.darkMode;
    refreshLogos();
    updateControls();
  });
  $$('.installer-step').forEach(button => button.addEventListener('click', ()=>{
    const target = Number(button.dataset.installerStep);
    if(target === 3){ if(currentStep === 2 && !button.disabled) install(); return; }
    if(!button.disabled) setStep(target);
  }));
  $('#installerProfileGrid')?.addEventListener('keydown', event=>handleRadioKey(
    event,
    '#installerProfileGrid [data-profile-picture]',
  ));
  $('#installerSystemChoices')?.addEventListener('click', event=>{
    const button = event.target.closest('[data-installer-system-choice]');
    if(button) selectSystem(button.dataset.installerSystemChoice, false);
  });
  $('#installerSystemChoices')?.addEventListener('keydown', event=>handleRadioKey(
    event,
    '#installerSystemChoices [data-installer-system-choice]',
  ));

  window.showBlissInstaller = show;
  window.hideBlissInstaller = hide;
  window.BlissInstaller = Object.freeze({ show, hide });
})();
