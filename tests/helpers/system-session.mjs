const ENTRY_BUTTONS = Object.freeze({
  bliss98:'#systemLoginEnter98',
  blissos:'#systemLoginProfile',
  blissaqua:'#systemLoginEnterX',
});
function writeProfileFixture({ system, dark, language, displayName, profileId, onlyIfMissing = false }){
  if(onlyIfMissing && localStorage.getItem('bliss98_user_profile_v1') !== null) return;
  localStorage.setItem('bliss98_user', displayName);
  localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
    version:1, id:profileId, displayName, profilePictureId:'eight-ball', installationComplete:true,
  }));
  localStorage.setItem('bliss98_os_theme', system);
  localStorage.setItem('bliss98_os_profiles', JSON.stringify({
    bliss98:{ darkMode:system === 'bliss98' ? dark : false, themePreset:system === 'bliss98' && dark ? 'custom' : 'default' },
    blissos:{ blissosDarkMode:system === 'blissos' ? dark : false, wallpaper:'bigcat', dockSize:58, dockOpacity:100 },
    blissaqua:{ blissosDarkMode:system === 'blissaqua' ? dark : false, wallpaper:'galaxy', dockSize:73, dockOpacity:100 },
  }));
  localStorage.setItem('bliss98_lang', language === 'pt' ? 'pt' : 'en');
}

/** Seed a disposable completed local profile and enter through the current System Login. */
export async function startInstalledSession(page, {
  system = 'bliss98',
  dark = false,
  language = 'en',
  displayName = 'BLISS Test User',
  profileId = 'bliss-e2-test-profile',
} = {}){
  const context = page.context();
  const seed = { system, dark:Boolean(dark), language, displayName, profileId };
  if(page.url().startsWith('http://') || page.url().startsWith('https://')){
    await writeCompletedProfile(page, seed);
    await page.reload();
  } else {
    await seedInstalledProfile(context, seed);
    await page.goto('/');
  }
  return enterSavedSystemLogin(page, system);
}

/** Seed the isolated browser context before the first navigation. */
export async function seedInstalledProfile(context, {
  system = 'bliss98',
  dark = false,
  language = 'en',
  displayName = 'BLISS Test User',
  profileId = 'bliss-e2-test-profile',
} = {}){
  await context.addInitScript(writeProfileFixture, { system, dark:Boolean(dark), language, displayName, profileId, onlyIfMissing:true });
}

async function writeCompletedProfile(page, { system, dark, language, displayName, profileId }){
  await page.evaluate(writeProfileFixture, { system, dark, language, displayName, profileId });
}

/** Enter a profile that is already installed and persisted in this isolated browser context. */
export async function enterSavedSystemLogin(page, system){
  const entry = ENTRY_BUTTONS[system];
  if(!entry) throw new Error(`Unsupported test system: ${system}`);
  await page.locator('#systemLogin').waitFor({ state:'visible' });
  await page.locator('#bootScreen').waitFor({ state:'hidden' });
  await page.locator(entry).click();
  await page.locator('#desktop').waitFor({ state:'visible' });
  return page.locator('#systemLogin');
}
