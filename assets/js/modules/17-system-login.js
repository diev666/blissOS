(function(){
  const root = document.getElementById('systemLogin');
  if(!root) return;

  const $ = selector => root.querySelector(selector);
  const $$ = selector => Array.from(root.querySelectorAll(selector));
  const views = $$('[data-login-view]');
  const sleepOverlay = $('#systemLoginSleepOverlay');
  const shutdownOverlay = $('#systemLoginShutdownOverlay');
  const helpButton = $('#systemLoginHelp');
  const helpPanel = $('#systemLoginHelpPanel');
  let currentProfile = null;
  let activeSystem = 'bliss98';
  let entering = false;
  let clockTimer = 0;
  let closeCheckTimer = 0;

  function message(key){
    return typeof t === 'function' ? t(key) : key;
  }

  function currentSystem(){
    const chosen = typeof getCurrentOsThemeChoice === 'function'
      ? getCurrentOsThemeChoice()
      : (window.localStorage.getItem('bliss98_os_theme') || 'bliss98');
    return chosen === 'bliss98' || chosen === 'blissaqua' ? chosen : 'blissos';
  }

  function darkModeFor(system){
    if(typeof state !== 'undefined' && state.settings){
      return system === 'bliss98' ? !!state.settings.darkMode : !!state.settings.blissosDarkMode;
    }
    try{
      const profiles = JSON.parse(window.localStorage.getItem('bliss98_os_profiles') || '{}');
      const profile = profiles[system] || {};
      return system === 'bliss98' ? !!profile.darkMode : !!profile.blissosDarkMode;
    } catch {
      return false;
    }
  }

  function resolveLogo(system, dark){
    if(system === 'blissaqua'){
      return typeof resolveBlissIdentityAsset === 'function'
        ? resolveBlissIdentityAsset('blissXLogo')
        : './assets/branding/logos/Bliss X Logo.png';
    }
    return typeof resolveBlissIdentityAsset === 'function'
      ? resolveBlissIdentityAsset('systemMenuBar', { system:system, mode:dark ? 'dark' : 'light' })
      : (system === 'bliss98' ? './assets/branding/logos/bliss98.png' : './assets/branding/logos/blissplatinum.png');
  }

  function profileName(){
    return String(currentProfile?.displayName || '').trim() || 'Anonymous';
  }

  function renderProfile(){
    currentProfile = window.BlissUserProfile?.get?.() || null;
    const name = profileName();
    $$('[data-profile-name]').forEach(node => { node.textContent = name; });

    const picture = window.BlissUserProfile?.resolvePicture?.(currentProfile?.profilePictureId) || null;
    $$('[data-profile-picture]').forEach(image => {
      const frame = image.closest('[data-login-avatar]');
      const presentation = picture?.presentation || {};
      const fit = presentation.fit === 'cover' ? 'cover' : 'contain';
      const scale = Number.isFinite(presentation.scale) ? presentation.scale : 1;
      const position = presentation.position || '50% 50%';
      const offsetX = Number.isFinite(presentation.offsetX) ? presentation.offsetX : 0;
      const offsetY = Number.isFinite(presentation.offsetY) ? presentation.offsetY : 0;
      if(frame){
        frame.dataset.pictureFit = fit;
        frame.dataset.initial = name.slice(0,1).toUpperCase() || '?';
        frame.classList.remove('is-unavailable');
      }
      image.alt = '';
      image.style.objectFit = fit;
      image.style.objectPosition = position;
      image.style.transform = 'translate(' + offsetX + 'px, ' + offsetY + 'px) scale(' + scale + ')';
      image.onerror = () => frame?.classList.add('is-unavailable');
      if(picture?.asset) image.src = picture.asset;
      else image.removeAttribute('src');
    });

    const profileButton = $('#systemLoginProfile');
    const xProfileButton = $('#systemLoginXProfile');
    $('#systemLoginEnterX')?.setAttribute('aria-label', message('login.enter'));
    [profileButton, xProfileButton].filter(Boolean).forEach(button => {
      button.setAttribute('aria-label', message('systemLogin.enterProfile') + ' ' + name);
    });
    const username = document.getElementById('username');
    if(username) username.value = String(currentProfile?.displayName || '');
  }

  function updateClock(){
    const language = typeof state !== 'undefined' && state.lang === 'pt' ? 'pt-BR' : 'en-US';
    const now = new Date();
    const options = { dateStyle:'medium', timeStyle:'short' };
    const text = new Intl.DateTimeFormat(language, options).format(now);
    const platinum = $('#systemLoginPlatinumClock');
    const x = $('#systemLoginXClock');
    if(platinum){ platinum.textContent = text; platinum.dateTime = now.toISOString(); }
    if(x){ x.textContent = text; x.dateTime = now.toISOString(); }
  }

  function updateNetwork(){
    const indicator = $('#systemLoginNetwork');
    const label = $('#systemLoginNetworkLabel');
    if(!indicator) return;
    const online = navigator.onLine !== false;
    indicator.classList.toggle('is-offline', !online);
    indicator.setAttribute('aria-label', message(online ? 'systemLogin.online' : 'systemLogin.offline'));
    if(label) label.textContent = message(online ? 'systemLogin.online' : 'systemLogin.offline');
  }

  function updateView(){
    activeSystem = currentSystem();
    const dark = darkModeFor(activeSystem);
    const mode = dark ? 'dark' : 'light';
    root.dataset.system = activeSystem;
    root.dataset.mode = mode;
    views.forEach(view => { view.hidden = view.dataset.loginView !== activeSystem; });

    const logoPath = resolveLogo(activeSystem, dark);
    const logoMap = {
      systemLogin98TitleLogo:resolveLogo('bliss98', false),
      systemLoginBliss98Logo:resolveLogo('bliss98', false),
      systemLoginPlatinumLogo:resolveLogo('blissos', dark),
      systemLoginPlatinumMenuLogo:resolveLogo('blissos', dark),
      systemLoginXLogo:resolveLogo('blissaqua', dark),
      systemLoginSeekerIcon:resolveBlissIdentityAsset('applicationMenuSeeker', { system:'blissos' }),
    };
    for(const id of Object.keys(logoMap)){
      const image = document.getElementById(id);
      const src = logoMap[id];
      if(image && src && image.getAttribute('src') !== src) image.setAttribute('src', src);
    }
    if(typeof applyI18nTo === 'function') applyI18nTo(root);
    renderProfile();
    updateClock();
    updateNetwork();
    helpPanel.hidden = true;
    helpButton?.setAttribute('aria-expanded', 'false');
    if(clockTimer) window.clearInterval(clockTimer);
    clockTimer = window.setInterval(updateClock, 30000);

    if(activeSystem === 'bliss98') $('#systemLoginEnter98')?.focus({ preventScroll:true });
    else if(activeSystem === 'blissos') $('#systemLoginProfile')?.focus({ preventScroll:true });
    else $('#systemLoginEnterX')?.focus({ preventScroll:true });
  }

  function hide(){
    root.classList.add('hidden');
    root.setAttribute('aria-hidden', 'true');
    if(clockTimer) window.clearInterval(clockTimer);
    clockTimer = 0;
    helpPanel.hidden = true;
    helpButton?.setAttribute('aria-expanded', 'false');
  }

  function show(){
    const profile = window.BlissUserProfile?.get?.();
    if(!profile?.installationComplete) return false;
    if(root.classList.contains('hidden')){
      entering = false;
      sleepOverlay.hidden = true;
      shutdownOverlay.hidden = true;
    }
    root.classList.remove('hidden');
    root.setAttribute('aria-hidden', 'false');
    updateView();
    return true;
  }

  function closeHelp(returnFocus=false){
    if(!helpPanel || helpPanel.hidden) return;
    helpPanel.hidden = true;
    helpButton?.setAttribute('aria-expanded', 'false');
    if(returnFocus) helpButton?.focus({ preventScroll:true });
  }

  function toggleHelp(){
    if(!helpPanel || !helpButton) return;
    const open = helpPanel.hidden;
    helpPanel.hidden = !open;
    helpButton.setAttribute('aria-expanded', String(open));
    if(open) helpPanel.focus?.({ preventScroll:true });
  }

  function wakeSleep(event){
    if(sleepOverlay.hidden) return;
    if(event?.type === 'keydown') event.preventDefault();
    sleepOverlay.hidden = true;
    const focusTarget = activeSystem === 'blissos' ? $('#systemLoginProfile')
      : activeSystem === 'blissaqua' ? $('#systemLoginEnterX') : $('#systemLoginEnter98');
    focusTarget?.focus({ preventScroll:true });
  }

  function sleep(){
    closeHelp();
    sleepOverlay.hidden = false;
    sleepOverlay.focus({ preventScroll:true });
  }

  function shutdown(){
    closeHelp();
    shutdownOverlay.hidden = true;
    try{ window.close(); } catch {}
    if(closeCheckTimer) window.clearTimeout(closeCheckTimer);
    closeCheckTimer = window.setTimeout(()=>{
      if(!root.classList.contains('hidden')){
        shutdownOverlay.hidden = false;
        $('#systemLoginReturn')?.focus({ preventScroll:true });
      }
    }, 250);
  }

  function startSystem(){
    if(entering) return;
    const profile = window.BlissUserProfile?.get?.();
    if(!profile?.installationComplete) return;
    entering = true;
    currentProfile = profile;
    renderProfile();
    closeHelp();
    sleepOverlay.hidden = true;
    shutdownOverlay.hidden = true;
    try{
      if(typeof playSfxOnce === 'function'
        && (typeof areSystemSoundsEnabled !== 'function' || areSystemSoundsEnabled())){
        Promise.resolve(playSfxOnce('boot', { allowPending:true })).catch(()=>{});
      }
    } catch {}
    if(typeof window.enterBlissDesktop !== 'function'){
      entering = false;
      console.error('BlissOS desktop entry is unavailable.');
      return;
    }
    try{
      window.enterBlissDesktop();
    } catch(error){
      entering = false;
      console.error('BlissOS desktop entry failed.', error);
    }
  }

  function bindPower(prefix){
    const sleepButton = document.getElementById(prefix + 'Sleep');
    const restartButton = document.getElementById(prefix + 'Restart');
    const shutdownButton = document.getElementById(prefix + 'Shutdown');
    sleepButton?.addEventListener('click', sleep);
    restartButton?.addEventListener('click', ()=>window.location.reload());
    shutdownButton?.addEventListener('click', shutdown);
  }

  $('#systemLoginEnter98')?.addEventListener('click', startSystem);
  $('#systemLoginProfile')?.addEventListener('click', startSystem);
  $('#systemLoginEnterX')?.addEventListener('click', startSystem);
  bindPower('systemLoginPlatinum');
  bindPower('systemLoginX');

  helpButton?.addEventListener('click', toggleHelp);
  $('#systemLoginReturn')?.addEventListener('click', ()=>{
    shutdownOverlay.hidden = true;
    const focusTarget = activeSystem === 'blissos' ? $('#systemLoginProfile')
      : activeSystem === 'blissaqua' ? $('#systemLoginEnterX') : $('#systemLoginEnter98');
    focusTarget?.focus({ preventScroll:true });
  });
  sleepOverlay?.addEventListener('pointermove', wakeSleep);
  sleepOverlay?.addEventListener('pointerdown', wakeSleep);
  sleepOverlay?.addEventListener('touchstart', wakeSleep, { passive:true });
  sleepOverlay?.addEventListener('keydown', wakeSleep);
  root.addEventListener('keydown', event=>{
    if(event.key === 'Escape' && helpPanel && !helpPanel.hidden){
      event.preventDefault();
      closeHelp(true);
    }
  });
  document.addEventListener('pointerdown', event=>{
    if(!root.classList.contains('hidden') && helpPanel && !helpPanel.hidden
      && !helpPanel.contains(event.target) && !helpButton?.contains(event.target)){
      closeHelp();
    }
  });
  window.addEventListener('online', updateNetwork);
  window.addEventListener('offline', updateNetwork);

  window.showSystemLogin = show;
  window.hideSystemLogin = hide;
  hide();
})();
