(function(global){
  'use strict';

  const assets = Object.freeze({
    favicon:'./assets/branding/favicons/bliss favicon.png',
    neutral:'./assets/shared/icons/bliss.png',
    systems:Object.freeze({
      bliss98:Object.freeze({ menuBar:'./assets/branding/logos/bliss98.png', startupLogo:'./assets/branding/logos/bliss98.png', taskbarLogo:'./assets/branding/logos/blisstaskbar.png' }),
      blissos:Object.freeze({ menuBar:'./assets/branding/logos/blissplatinum.png', startupLogo:'./assets/branding/logos/blissplatinum.png' }),
      blissaqua:Object.freeze({
        logo:'./assets/branding/logos/Bliss X Logo.png',
        metallicLogo:'./assets/branding/logos/bliss X metallic logo.png',
        menuBarLight:'./assets/branding/logos/Bliss X top menu bar icon.png',
        menuBarDark:'./assets/branding/logos/Bliss X rainbow logo.png',
        startupLogo:'./assets/branding/logos/Bliss X rainbow logo.png'
      })
    }),
    applicationMenu:Object.freeze({ seeker:'./assets/themes/blissos/icons/seeker e blissOS application menu icon.png' })
  });

  function storedSystem(){
    let value=null;
    try{ value=global.safeStorage?.getItem('bliss98_os_theme') || global.localStorage?.getItem('bliss98_os_theme') || null; } catch {}
    return value === 'bliss98' || value === 'blissos' || value === 'blissaqua' ? value : null;
  }

  function storedDarkMode(system){
    try{
      const profiles=JSON.parse(global.safeStorage?.getItem('bliss98_os_profiles') || global.localStorage?.getItem('bliss98_os_profiles') || '{}');
      const profile=profiles && profiles[system] || {};
      return system === 'bliss98' ? profile.darkMode === true : profile.blissosDarkMode === true;
    } catch { return false; }
  }

  function resolve(surface, options={}){
    const hasSelectedSystem=Object.prototype.hasOwnProperty.call(options,'system');
    const selectedSystem=hasSelectedSystem ? options.system : storedSystem();
    const system=selectedSystem || 'bliss98';
    const mode=options.mode || (storedDarkMode(system) ? 'dark' : 'light');
    if(surface === 'favicon') return assets.favicon;
    if(surface === 'startupLogo') return selectedSystem ? assets.systems[system]?.startupLogo || assets.neutral : assets.neutral;
    if(surface === 'systemMenuBar'){
      if(system === 'blissaqua') return mode === 'dark' ? assets.systems.blissaqua.menuBarDark : assets.systems.blissaqua.menuBarLight;
      return assets.systems[system]?.menuBar || assets.systems.bliss98.menuBar;
    }
    if(surface === 'applicationMenuSeeker') return assets.applicationMenu.seeker;
    if(surface === 'bliss98Taskbar') return assets.systems.bliss98.taskbarLogo;
    if(surface === 'blissXLogo') return assets.systems.blissaqua.logo;
    if(surface === 'blissXMetallicLogo') return assets.systems.blissaqua.metallicLogo;
    return null;
  }

  global.BLISS_IDENTITY_ASSETS=assets;
  global.resolveBlissIdentityAssetBase=resolve;
  global.resolveBlissIdentityAsset=resolve;
})(window);
