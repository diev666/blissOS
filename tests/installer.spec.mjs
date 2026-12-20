import { expect, test } from '@playwright/test';

const USER_PROFILE_KEY = 'bliss98_user_profile_v1';
const OS_THEME_KEY = 'bliss98_os_theme';
const OS_PROFILES_KEY = 'bliss98_os_profiles';
const installerCaptureDir = process.env.BLISS_INSTALLER_CAPTURE_DIR;
const SYSTEMS = [
  { id:'bliss98', label:'Bliss98', dark:true, preferenceKey:'darkMode' },
  { id:'blissos', label:'Bliss Platinum', dark:false, preferenceKey:'blissosDarkMode' },
  { id:'blissaqua', label:'Bliss X', dark:true, preferenceKey:'blissosDarkMode' },
];

async function blockExternalTraffic(context, baseURL, expansionFixture=false){
  const allowedOrigin = new URL(baseURL).origin;
  await context.route('**/*', route=>{
    const requestURL = route.request().url();
    let parsed;
    try{ parsed = new URL(requestURL); } catch { return route.abort(); }
    if(parsed.origin !== allowedOrigin) return route.abort();
    if(expansionFixture && parsed.pathname.includes('installer-expansion-fixture-')){
      return route.fulfill({
        status:200,
        contentType:'image/svg+xml',
        body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#65788b"/><path d="M20 54 40 20l20 34z" fill="#f5d66a"/></svg>',
      });
    }
    return route.continue();
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function waitForFirstVisit(page){
  await page.goto('/');
  await expect(page.locator('#bliss-installer')).toBeVisible();
  await expect(page.locator('#bootScreen')).toHaveClass(/hidden/);
}

async function goToSystemStep(page, name='Installer Guest'){
  const nameInput = page.locator('#installerName');
  await nameInput.fill(name);
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerProfile')).toBeVisible();
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerSystems')).toBeVisible();
}

async function captureInstallerStage(page, name){
  if(!installerCaptureDir) return;
  const { mkdir } = await import('node:fs/promises');
  const { join } = await import('node:path');
  await mkdir(installerCaptureDir, { recursive:true });
  await page.screenshot({ path:join(installerCaptureDir, name), animations:'disabled' });
}

async function visibleLogoSizes(images){
  return images.evaluateAll(nodes=>nodes.map(image=>{
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d', { willReadFrequently:true });
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
    for(let y=0;y<canvas.height;y++) for(let x=0;x<canvas.width;x++){
      if(pixels[(y*canvas.width+x)*4+3] > 8){
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
    }
    const bounds = image.getBoundingClientRect();
    return {
      src:new URL(image.currentSrc).pathname,
      visibleWidth:bounds.width * (maxX-minX+1) / canvas.width,
      visibleHeight:bounds.height * (maxY-minY+1) / canvas.height,
    };
  }));
}

async function seedExistingProfile(context){
  const profileId = 'local-installer-existing-user';
  const history = { minesweeper:{ count:4, lastPlayedAt:'2026-12-16T12:00:00.000Z' } };
  const oldPreferences = {
    bliss98:{ wallpaper:'classic', darkMode:false, masterVolume:41, scanlines:true },
    blissos:{ wallpaper:'bigcat', blissosDarkMode:false, dockSize:72, platinumControlStripExpanded:false },
    blissaqua:{ wallpaper:'galaxy', blissosDarkMode:false, dockSize:64 },
  };
  await context.addInitScript(({ profileId, history, oldPreferences })=>{
    if(localStorage.getItem('bliss98_user_profile_v1') !== null) return;
    localStorage.setItem('bliss98_user', 'Legacy Name');
    localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
      version:1,
      id:profileId,
      displayName:'Legacy Name',
      profilePictureId:'buddha',
      installationComplete:false,
    }));
    localStorage.setItem(`bliss98_games_play_stats_v1:profile:${encodeURIComponent(profileId)}`, JSON.stringify(history));
    localStorage.setItem('bliss98_games_play_stats_v1:legacy%20name', JSON.stringify(history));
    localStorage.setItem('bliss98_os_theme', 'bliss98');
    localStorage.setItem('bliss98_os_profiles', JSON.stringify(oldPreferences));
  }, { profileId, history, oldPreferences });
  return { profileId, history, oldPreferences };
}

test.beforeEach(async ({ context, baseURL })=>{
  await blockExternalTraffic(context, baseURL);
});

test('first visit keeps choices as drafts while navigating and exposes a localized, accessible Installer', async ({ page })=>{
  await waitForFirstVisit(page);
  expect(await page.locator('#installerWelcome h1').textContent()).toBe('Welcome to the BlissOS Installer');
  expect(await page.locator('#installerWelcome .installer-lead').textContent()).toBe("Make BlissOS your own. Enter your name and choose the operating system you'd like to explore. You can change both later in Settings.");
  await expect(page.locator('#bliss-installer [role="dialog"]')).toHaveAttribute('aria-modal', 'true');
  await expect(page.locator('#installerNext')).toBeDisabled();

  const initialStorage = await page.evaluate(()=>({
    profile:localStorage.getItem('bliss98_user_profile_v1'),
    theme:localStorage.getItem('bliss98_os_theme'),
    preferences:localStorage.getItem('bliss98_os_profiles'),
  }));
  await page.locator('#installerName').fill('Draft Name');
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerProfile')).toBeVisible();
  const firstChoice = page.locator('#installerProfileGrid [role="radio"]').first();
  await expect(firstChoice).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight');
  const selectedPhoto = await page.locator('#installerProfileGrid [aria-checked="true"]').getAttribute('data-profile-picture');
  expect(selectedPhoto).not.toBe(await firstChoice.getAttribute('data-profile-picture'));
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerSystems')).toBeVisible();
  await page.locator('[data-installer-system-choice="blissaqua"]').click();
  await page.locator('#installerDarkMode').click();
  await expect(page.locator('#installerDarkMode')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#installerBack').click();
  await expect(page.locator('#installerProfile')).toBeVisible();
  await expect(page.locator(`#installerProfileGrid [data-profile-picture="${selectedPhoto}"]`)).toHaveAttribute('aria-checked', 'true');
  await page.locator('#installerBack').click();
  await expect(page.locator('#installerName')).toHaveValue('Draft Name');

  const afterDraft = await page.evaluate(()=>({
    profile:localStorage.getItem('bliss98_user_profile_v1'),
    theme:localStorage.getItem('bliss98_os_theme'),
    preferences:localStorage.getItem('bliss98_os_profiles'),
    complete:window.BlissUserProfile.get().installationComplete,
  }));
  expect(afterDraft).toEqual({ ...initialStorage, complete:false });

  await page.evaluate(()=>{
    localStorage.setItem('bliss98_lang', 'pt');
    location.reload();
  });
  await expect(page.locator('#bliss-installer')).toBeVisible();
  await expect(page.locator('#bootScreen')).toHaveClass(/hidden/);
  await expect(page.locator('#installerWelcome h1')).toHaveText('Bem-vindo ao Instalador BlissOS');
  await expect(page.locator('#installerNext')).toHaveText('Continuar');
});

test('profile gallery renders every registered picture, supports keyboard selection, and scrolls when the registry expands', async ({ page, context, baseURL })=>{
  const expansionPictures = Array.from({ length:24 }, (_, index)=>({
    id:`installer-expansion-${String(index + 1).padStart(2, '0')}`,
    name:`Fixture Picture ${index + 1}`,
    asset:`./assets/shared/Profile Pictures/installer-expansion-fixture-${String(index + 1).padStart(2, '0')}.svg`,
  }));
  await context.route('**/*', route=>{
    const requestURL = route.request().url();
    let parsed;
    try{ parsed = new URL(requestURL); } catch { return route.abort(); }
    if(parsed.origin !== new URL(baseURL).origin) return route.abort();
    if(parsed.pathname.includes('installer-expansion-fixture-')){
      return route.fulfill({ status:200, contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="#65788b"/><path d="M20 54 40 20l20 34z" fill="#f5d66a"/></svg>' });
    }
    return route.continue();
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
  await context.addInitScript(expansionPictures=>{
    Object.defineProperty(window, 'BlissUserProfile', {
      configurable:true,
      get(){ return undefined; },
      set(api){
        const augmented = {
          ...api,
          listPictures:()=>[...api.listPictures(), ...expansionPictures],
        };
        Object.defineProperty(window, 'BlissUserProfile', { configurable:true, writable:true, value:augmented });
      },
    });
  }, expansionPictures);
  await page.goto('/');
  await expect(page.locator('#bliss-installer')).toBeVisible();
  await expect(page.locator('#bootScreen')).toHaveClass(/hidden/);
  await page.locator('#installerName').fill('Gallery Guest');
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerProfile')).toBeVisible();

  const registeredPictures = await page.evaluate(()=>window.BlissUserProfile.listPictures());
  const registeredIds = registeredPictures.map(picture=>picture.id);
  const choices = page.locator('#installerProfileGrid [role="radio"]');
  expect(await choices.count()).toBe(registeredIds.length);
  expect(await choices.evaluateAll(nodes=>nodes.map(node=>node.dataset.profilePicture))).toEqual(registeredIds);
  expect(await page.locator('#installerProfileGrid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4);
  const gallery = page.locator('#installerGallery');
  expect(await gallery.evaluate(el=>el.scrollHeight > el.clientHeight)).toBe(true);

  for(const id of registeredIds){
    const choice = page.locator(`#installerProfileGrid [data-profile-picture="${id}"]`);
    await choice.scrollIntoViewIfNeeded();
    await choice.click();
    await expect.poll(()=>choice.locator('img').evaluate(image=>image.naturalWidth)).toBeGreaterThan(0);
    await expect(choice).toHaveAttribute('aria-checked', 'true');
    const record = registeredPictures.find(picture=>picture.id === id);
    if(record?.presentation){
      expect(await choice.locator('.profile-disk').getAttribute('data-picture-fit')).toBe(record.presentation.fit);
      expect(await choice.locator('img').evaluate(image=>getComputedStyle(image).objectFit)).toBe(record.presentation.fit);
      const diskStyle = await choice.locator('.profile-disk').evaluate(disk=>({
        background:getComputedStyle(disk).backgroundImage,
        borderWidth:getComputedStyle(disk).borderWidth,
        borderRadius:getComputedStyle(disk).borderRadius,
      }));
      expect(diskStyle.background).toBe('none');
      expect(diskStyle.borderWidth).toBe('0px');
      if(record.presentation.fit === 'cover') expect(diskStyle.borderRadius).toBe('50%');
    }
  }
  await page.keyboard.press('ArrowRight');
  await expect(page.locator(`#installerProfileGrid [data-profile-picture="${registeredIds[0]}"]`)).toHaveAttribute('aria-checked', 'true');

  const lastFixtureId = expansionPictures.at(-1).id;
  const lastFixture = page.locator(`#installerProfileGrid [data-profile-picture="${lastFixtureId}"]`);
  await lastFixture.scrollIntoViewIfNeeded();
  await lastFixture.click();
  await expect(lastFixture).toHaveAttribute('aria-checked', 'true');
  expect(await lastFixture.locator('img').evaluate(image=>image.naturalWidth)).toBeGreaterThan(0);
  expect(await gallery.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
});

test('brand marks return and visible logo dimensions are normalized across Welcome and System', async ({ page })=>{
  await waitForFirstVisit(page);
  await captureInstallerStage(page, 'installer-welcome-three-logos.png');
  const sharedBrandAsset = './assets/shared/icons/bliss.png';
  await expect(page.locator('.installer-mark')).toHaveAttribute('src', sharedBrandAsset);
  await expect(page.locator('.installer-railmark img')).toHaveAttribute('src', sharedBrandAsset);
  await expect(page.locator('.installer-emblem')).toHaveAttribute('src', sharedBrandAsset);
  await expect(page.locator('.installer-chrome')).toHaveCSS('color', 'rgb(242, 243, 245)');
  await expect(page.locator('.installer-panel')).toHaveCSS('color', 'rgb(240, 243, 248)');

  const welcomeLogos = page.locator('.installer-welcome-logo');
  await expect.poll(async()=>welcomeLogos.evaluateAll(images=>images.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
  const welcomeSizes = await visibleLogoSizes(welcomeLogos);
  await expect(welcomeLogos.first()).toHaveCSS('transform', 'none');
  for(const logo of welcomeSizes){
    expect(Math.max(logo.visibleWidth, logo.visibleHeight)).toBeGreaterThanOrEqual(55);
    expect(Math.max(logo.visibleWidth, logo.visibleHeight)).toBeLessThanOrEqual(57);
  }
  expect(welcomeSizes[2].src).toContain('Bliss%20X%20rainbow%20logo.png');

  await page.locator('#installerName').fill('Visual Guest');
  await page.locator('#installerNext').click();
  await page.locator('#installerNext').click();
  const systemLogos = page.locator('.system-disk img');
  await expect.poll(async()=>systemLogos.evaluateAll(images=>images.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
  const systemSizes = await visibleLogoSizes(systemLogos);
  await expect(systemLogos.first()).toHaveCSS('transform', 'none');
  const diskSizes = await page.locator('.system-disk').evaluateAll(disks=>disks.map(disk=>disk.getBoundingClientRect().width));
  expect(diskSizes.every(size=>Math.abs(size-110)<=1)).toBe(true);
  const normalizedSystemSizes = systemSizes.map(logo=>Math.max(logo.visibleWidth, logo.visibleHeight));
  const platinumVisibleSize = normalizedSystemSizes[1];
  await captureInstallerStage(page, 'installer-system-choice-three-logos.png');
  console.log('Installer System visible logo bounds:', JSON.stringify(systemSizes));
  expect(Math.abs(normalizedSystemSizes[0]-88)).toBeLessThanOrEqual(1);
  expect(Math.abs(platinumVisibleSize-88.5)).toBeLessThanOrEqual(0.1);
  expect(Math.abs(normalizedSystemSizes[2]-88.5)).toBeLessThanOrEqual(0.1);
  expect(systemSizes[2].src).toContain('Bliss%20X%20rainbow%20logo.png');
});

test('responsive layout and system radio navigation remain usable on narrow viewports', async ({ page })=>{
  await page.setViewportSize({ width:390, height:844 });
  await waitForFirstVisit(page);
  await page.locator('#installerName').fill('Mobile Guest');
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerProfile')).toBeVisible();
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerSystems')).toBeVisible();
  const systems = page.locator('#installerSystemChoices [role="radio"]');
  await systems.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(systems.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect(systems.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(systems.nth(2)).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(systems.first()).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(systems.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect(systems.nth(1)).toBeFocused();
  const bounds = await page.evaluate(()=>({
    viewport:document.documentElement.clientWidth,
    root:document.getElementById('bliss-installer').scrollWidth,
    window:document.querySelector('#bliss-installer .installer-window').getBoundingClientRect().width,
    windowRight:document.querySelector('#bliss-installer .installer-window').getBoundingClientRect().right,
  }));
  expect(bounds.root).toBeLessThanOrEqual(bounds.viewport);
  expect(bounds.windowRight).toBeLessThanOrEqual(bounds.viewport + 1);
  expect(bounds.window).toBeLessThanOrEqual(700);

  await page.setViewportSize({ width:320, height:720 });
  await expect.poll(()=>page.evaluate(()=>document.getElementById('bliss-installer').scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const profileGridColumns = await page.locator('#installerProfileGrid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(profileGridColumns).toBe(3);
});

test('install persists each system, Dark Mode and profile only on confirmation, then preserves the completed-profile login route', async ({ browser, baseURL })=>{
  test.setTimeout(60000);
  for(const system of SYSTEMS){
    const context = await browser.newContext({ baseURL, serviceWorkers:'block' });
    await blockExternalTraffic(context, baseURL);
    const fixture = await seedExistingProfile(context);
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error=>pageErrors.push(error.message));
    try{
      await waitForFirstVisit(page);
      await expect(page.locator('#installerName')).toHaveValue('Legacy Name');
      await expect(page.locator('#windows > #win_mediaplayer, #windows > #win_music')).toHaveCount(0);
      await goToSystemStep(page, 'Legacy Name');
      await page.locator(`[data-installer-system-choice="${system.id}"]`).click();
      const darkButton = page.locator('#installerDarkMode');
      if(system.dark) await darkButton.click();
      await expect(darkButton).toHaveAttribute('aria-pressed', String(system.dark));
      const photoId = await page.locator('#installerProfileGrid [aria-checked="true"]').getAttribute('data-profile-picture');
      expect(photoId).toBe('buddha');
      const beforeInstall = await page.evaluate(()=>({
        profile:window.BlissUserProfile.get(),
        theme:localStorage.getItem('bliss98_os_theme'),
        preferences:JSON.parse(localStorage.getItem('bliss98_os_profiles')),
      }));
      expect(beforeInstall.profile.installationComplete).toBe(false);
      expect(beforeInstall.profile.displayName).toBe('Legacy Name');
      expect(beforeInstall.theme).toBe('bliss98');
      expect(beforeInstall.preferences.blissos.dockSize).toBe(fixture.oldPreferences.blissos.dockSize);

      const start = Date.now();
      await page.locator('#installerNext').click();
      const startup = page.locator('#installerStartup');
      await expect(startup).toBeVisible();
      await expect(startup).toHaveAttribute('data-system', system.id);
      await expect(page.locator('#installerStartupName')).toHaveText(system.label);
      await expect(page.locator('#bliss-installer')).toBeHidden({ timeout:6000 });
      await expect(page.locator('#desktop')).toBeVisible();
      await expect(page.locator('#windows > #win_mediaplayer')).toBeVisible();
      await expect(page.locator('#windows > #win_music')).toBeVisible();
      await expect(page.locator('#windows > #win_mediaplayer')).toHaveCount(1);
      await expect(page.locator('#windows > #win_music')).toHaveCount(1);
      const startupStack = await page.evaluate(()=>({
        media:Number(getComputedStyle(document.getElementById('win_mediaplayer')).zIndex),
        music:Number(getComputedStyle(document.getElementById('win_music')).zIndex),
        active:document.querySelector('#windows > .window.active')?.id || null,
      }));
      expect(startupStack.music).toBeGreaterThan(startupStack.media);
      expect(startupStack.active).toBe('win_music');
      expect(Date.now() - start).toBeGreaterThanOrEqual(1800);

      const installed = await page.evaluate(()=>({
        profile:window.BlissUserProfile.get(),
        storedProfile:JSON.parse(localStorage.getItem('bliss98_user_profile_v1')),
        theme:localStorage.getItem('bliss98_os_theme'),
        preferences:JSON.parse(localStorage.getItem('bliss98_os_profiles')),
        history:window.getGamesPlayStats(),
        legacyHistory:JSON.parse(localStorage.getItem('bliss98_games_play_stats_v1:legacy%20name')),
        bodyTheme:document.body.dataset.theme,
        blissosStyle:document.body.dataset.blissosStyle,
      }));
      expect(installed.profile).toMatchObject({ id:fixture.profileId, displayName:'Legacy Name', profilePictureId:'buddha', installationComplete:true });
      expect(installed.storedProfile).toEqual(installed.profile);
      expect(installed.theme).toBe(system.id);
      expect(installed.bodyTheme).toBe(system.id === 'bliss98' ? 'bliss98' : 'blissos');
      if(system.id === 'blissaqua') expect(installed.blissosStyle).toBe('aqua');
      expect(installed.preferences[system.id][system.preferenceKey]).toBe(system.dark);
      expect(installed.preferences.blissos.dockSize).toBe(fixture.oldPreferences.blissos.dockSize);
      expect(installed.preferences.blissaqua.dockSize).toBe(fixture.oldPreferences.blissaqua.dockSize);
      expect(installed.history).toEqual(fixture.history);
      expect(installed.legacyHistory).toEqual(fixture.history);

      await page.reload();
      await expect(page.locator('#bliss-installer')).toBeHidden();
      await expect(page.locator('#systemLogin')).toBeVisible({ timeout:6000 });
      await expect(page.locator('#systemLogin')).toHaveAttribute('data-system', system.id);
      await expect(page.locator('#systemLogin [data-profile-name]').first()).toHaveText('Legacy Name');
      await expect(page.locator('#windows > #win_mediaplayer, #windows > #win_music')).toHaveCount(0);
      expect(await page.evaluate(()=>window.BlissUserProfile.get().installationComplete)).toBe(true);
      const loginEntry = system.id === 'bliss98' ? '#systemLoginEnter98'
        : system.id === 'blissos' ? '#systemLoginProfile' : '#systemLoginEnterX';
      await page.locator(loginEntry).click();
      await expect(page.locator('#systemLogin')).toHaveClass(/hidden/);
      await expect(page.locator('#windows > #win_mediaplayer')).toBeVisible();
      await expect(page.locator('#windows > #win_music')).toBeVisible();
      await expect(page.locator('#windows > #win_mediaplayer')).toHaveCount(1);
      await expect(page.locator('#windows > #win_music')).toHaveCount(1);
      await expect.poll(()=>page.locator('#windows > .window.active').getAttribute('id')).toBe('win_music');
      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  }
});

test('storage failure never marks an installation complete or leaves the Installer', async ({ page, context })=>{
  await context.addInitScript(()=>{
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value){
      if(String(key) === 'bliss98_user_profile_v1') throw new Error('fixture blocks user profile persistence');
      return originalSetItem.call(this, key, value);
    };
  });
  await waitForFirstVisit(page);
  await goToSystemStep(page, 'Storage Guest');
  await page.locator('#installerNext').click();
  await expect(page.locator('#installerError')).toBeVisible();
  await expect(page.locator('#installerError')).toContainText('Installation could not be completed');
  await expect(page.locator('#bliss-installer')).toBeVisible();
  const profile = await page.evaluate(()=>window.BlissUserProfile.get());
  expect(profile.installationComplete).toBe(false);
  await expect(page.locator('#desktop')).toBeHidden();
});
