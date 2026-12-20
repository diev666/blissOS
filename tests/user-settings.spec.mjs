import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const USER_PROFILE_KEY = 'bliss98_user_profile_v1';
const OS_THEME_KEY = 'bliss98_os_theme';
const OS_PROFILES_KEY = 'bliss98_os_profiles';
const PROFILE_ID = 'local-user-settings-review';
const INITIAL_NAME = 'User Settings Review';
const HISTORY_KEY = `bliss98_games_play_stats_v1:profile:${encodeURIComponent(PROFILE_ID)}`;
const HISTORY = { snake:{ count:4, lastPlayedAt:'2026-12-18T12:00:00.000Z' } };
const CAPTURE_DIR = process.env.BLISS_USER_SETTINGS_CAPTURE_DIR || '/private/tmp/BLISS-U5.1-D-R1-review';

const variants = [
  { system:'bliss98', mode:'light' },
  { system:'bliss98', mode:'dark' },
  { system:'blissos', mode:'light' },
  { system:'blissos', mode:'dark' },
  { system:'blissaqua', mode:'light' },
  { system:'blissaqua', mode:'dark' },
];

await mkdir(CAPTURE_DIR, { recursive:true });

async function blockExternalTraffic(context, baseURL){
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route=>{
    try{
      if(new URL(route.request().url()).origin !== origin) return route.abort();
    } catch { return route.abort(); }
    return route.continue();
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function seedProfile(context, system, mode, pictureId='eight-ball'){
  await context.addInitScript(({ system, dark, profileId, name, history, pictureId })=>{
    if(localStorage.getItem('bliss98_user_profile_v1') !== null) return;
    localStorage.setItem('bliss98_user', name);
    localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
      version:1, id:profileId, displayName:name, profilePictureId:pictureId, installationComplete:true,
    }));
    localStorage.setItem('bliss98_os_theme', system);
    localStorage.setItem('bliss98_os_profiles', JSON.stringify({
      bliss98:{ darkMode:system === 'bliss98' && dark, themePreset:system === 'bliss98' && dark ? 'custom' : 'default' },
      blissos:{ blissosDarkMode:system === 'blissos' && dark, blissosAqua:false, wallpaper:'bigcat', dockSize:64 },
      blissaqua:{ blissosDarkMode:system === 'blissaqua' && dark, blissosAqua:true, wallpaper:'galaxy', dockSize:73 },
    }));
    localStorage.setItem('bliss98_games_play_stats_v1:profile:' + encodeURIComponent(profileId), JSON.stringify(history));
  }, { system, dark:mode === 'dark', profileId:PROFILE_ID, name:INITIAL_NAME, history:HISTORY, pictureId });
}

async function enterDesktop(page, system){
  await page.goto('/', { waitUntil:'domcontentloaded' });
  const login = page.locator('#systemLogin');
  await expect(login).toBeVisible({ timeout:20000 });
  const entry = system === 'bliss98' ? '#systemLoginEnter98'
    : system === 'blissos' ? '#systemLoginProfile'
      : '#systemLoginEnterX';
  await page.locator(entry).click();
  await expect(login).toHaveClass(/hidden/, { timeout:15000 });
  await expect(page.locator('#desktop')).toBeVisible({ timeout:15000 });
}

async function openUserSettings(page){
  const settingsIcon = page.locator('#desktopArea .icon[data-app-id="settings"]');
  await expect(settingsIcon).toBeVisible();
  await settingsIcon.dblclick();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  const userTile = settings.locator('[data-settings-open="user"]');
  if(await userTile.isVisible()) await userTile.click();
  else await settings.locator('.settings-tab[data-tab="user"]').click();
  const panel = settings.locator('.settings-panel[data-tab="user"]');
  await expect(panel).toHaveClass(/active/);
  await expect(panel.getByLabel(/Full name|Nome completo/)).toBeVisible();
  return { settings, panel };
}

test.beforeEach(async ({ context, baseURL })=>{
  await blockExternalTraffic(context, baseURL);
});

for(const variant of variants){
  test(`User Settings renders 20 registered pictures in ${variant.system} ${variant.mode}`, async ({ page, context, baseURL })=>{
    await seedProfile(context, variant.system, variant.mode, 'doggo');
    await page.setViewportSize({ width:1280, height:900 });
    await enterDesktop(page, variant.system);
    const { panel } = await openUserSettings(page);
    const expectedPlatinumMode = variant.mode === 'dark' ? 'dark' : 'classic';
    if(variant.system === 'blissaqua'){
      await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
      await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', expectedPlatinumMode);
      await expect(panel.locator('.settings-user-avatar-frame')).toHaveCSS('border-radius', '50%');
    } else if(variant.system === 'blissos'){
      await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'classic');
      await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', expectedPlatinumMode);
      await expect(panel.locator('.settings-user-avatar-frame')).toHaveCSS('border-radius', '0px');
    } else {
      await expect(page.locator('body')).toHaveAttribute('data-theme', 'bliss98');
      expect(await page.locator('body').evaluate(body=>body.classList.contains('dark'))).toBe(variant.mode === 'dark');
    }
    const formLayout = await panel.evaluate(element=>{
      const form = element.querySelector('[data-user-settings-form]');
      const header = element.querySelector('.settings-panel-header');
      const apply = form.querySelector('[type="submit"]');
      const formRect = form.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const applyRect = apply.getBoundingClientRect();
      return {
        maxWidth:getComputedStyle(form).maxWidth,
        width:formRect.width,
        formLeft:formRect.left,
        headerLeft:headerRect.left,
        formRight:formRect.right,
        applyRight:applyRect.right,
      };
    });
    expect(formLayout.maxWidth).toBe('500px');
    expect(formLayout.width).toBeLessThanOrEqual(500.5);
    expect(Math.abs(formLayout.formLeft - formLayout.headerLeft)).toBeLessThan(1);
    expect(Math.abs(formLayout.formRight - formLayout.applyRight)).toBeLessThan(1);
    const userSettingsIcon = panel.locator('.settings-panel-icon img[data-settings-icon="user.png"]');
    await expect.poll(()=>userSettingsIcon.evaluate(image=>image.complete && image.naturalWidth > 0)).toBe(true);
    const resolvedUserIcon = await userSettingsIcon.evaluate(image=>new URL(image.currentSrc).pathname);
    const iconThemeDirectory = variant.system === 'bliss98' ? '/assets/themes/bliss98/icons/'
      : variant.system === 'blissaqua' ? '/assets/themes/aqua/icons/'
        : '/assets/themes/blissos/icons/';
    expect(resolvedUserIcon).toContain(iconThemeDirectory);
    const avatar = panel.locator('[data-user-current-frame] img');
    await expect.poll(()=>avatar.evaluate(image=>image.complete && image.naturalWidth > 0)).toBe(true);
    const geometry = await panel.evaluate(element=>{
      const frame = element.querySelector('[data-user-current-frame]');
      const image = frame.querySelector('img');
      const frameStyle = getComputedStyle(frame);
      const imageStyle = getComputedStyle(image);
      return {
        frame:[parseFloat(frameStyle.width), parseFloat(frameStyle.height)],
        image:[parseFloat(imageStyle.width), parseFloat(imageStyle.height)],
      };
    });
    expect(geometry.frame).toEqual([100, 100]);
    expect(geometry.image).toEqual([82, 82]);

    await page.screenshot({
      path:join(CAPTURE_DIR, `${variant.system}-${variant.mode}.png`),
      animations:'disabled',
    });

    await panel.locator('[data-user-change-picture]').click();
    const gallery = panel.locator('[data-user-gallery]');
    await expect(gallery).toBeVisible();
    await expect(gallery.locator('[data-user-picture-id]')).toHaveCount(20);
    await page.screenshot({
      path:join(CAPTURE_DIR, `${variant.system}-${variant.mode}-gallery.png`),
      animations:'disabled',
    });
    const decoded = await gallery.locator('img').evaluateAll(async images=>Promise.all(images.map(async image=>{
      try{ await image.decode(); }catch{}
      return image.complete && image.naturalWidth > 0;
    })));
    expect(decoded.every(Boolean), 'all registry pictures decode locally').toBe(true);
    if(variant.system === 'blissaqua'){
      const maskStates = await gallery.locator('[data-user-picture-id]').evaluateAll(buttons=>buttons.map(button=>{
        const frame = button.querySelector('.settings-user-picture-choice-frame');
        const image = frame.querySelector('img');
        return {
          id:button.dataset.userPictureId,
          fit:frame.dataset.pictureFit,
          frameRadius:getComputedStyle(frame).borderRadius,
          imageRadius:getComputedStyle(image).borderRadius,
          imageFit:getComputedStyle(image).objectFit,
        };
      }));
      expect(maskStates).toHaveLength(20);
      for(const state of maskStates){
        if(state.fit === 'cover'){
          expect(state.frameRadius, `${state.id} thumbnail circle`).toBe('50%');
          expect(state.imageRadius, `${state.id} image mask`).toBe('50%');
          expect(state.imageFit, `${state.id} cover crop`).toBe('cover');
        } else {
          expect(state.imageFit, `${state.id} transparent artwork fit`).toBe('contain');
          expect(state.imageRadius, `${state.id} transparency remains unmasked`).toBe('0px');
        }
      }
      const pictureIds = await gallery.locator('[data-user-picture-id]').evaluateAll(buttons=>buttons.map(button=>button.dataset.userPictureId));
      for(const id of pictureIds){
        const choice = gallery.locator(`[data-user-picture-id="${id}"]`);
        await choice.click();
        await expect(choice).toHaveAttribute('aria-checked', 'true');
        const expected = await page.evaluate(pictureId=>{
          const picture = window.BlissUserProfile.listPictures().find(item=>item.id === pictureId);
          const presentation = picture.presentation || {};
          return {
            fit:presentation.fit === 'cover' ? 'cover' : 'contain',
            position:typeof presentation.position === 'string' ? presentation.position : '50% 50%',
            scale:Number.isFinite(presentation.scale) ? String(presentation.scale) : '1',
            offsetX:`${Number.isFinite(presentation.offsetX) ? presentation.offsetX : 0}px`,
            offsetY:`${Number.isFinite(presentation.offsetY) ? presentation.offsetY : 0}px`,
          };
        }, id);
        const previewMask = await panel.locator('[data-user-current-frame]').evaluate(frame=>{
          const image = frame.querySelector('img');
          return {
            fit:frame.dataset.pictureFit,
            frameRadius:getComputedStyle(frame).borderRadius,
            imageRadius:getComputedStyle(image).borderRadius,
            imageFit:getComputedStyle(image).objectFit,
            position:image.style.getPropertyValue('--settings-user-position'),
            scale:image.style.getPropertyValue('--settings-user-scale'),
            offsetX:image.style.getPropertyValue('--settings-user-offset-x'),
            offsetY:image.style.getPropertyValue('--settings-user-offset-y'),
          };
        });
        expect(previewMask).toMatchObject({
          fit:expected.fit,
          frameRadius:'50%',
          imageRadius:expected.fit === 'cover' ? '50%' : '0px',
          imageFit:expected.fit,
          position:expected.position,
          scale:expected.scale,
          offsetX:expected.offsetX,
          offsetY:expected.offsetY,
        });
      }
    }
    expect(await page.evaluate(()=>new URL(location.href).origin)).toBe(new URL(baseURL).origin);
  });
}

test('Apply validates profile changes, preserves ID and history, and the next login reads the saved name and picture', async ({ page, context })=>{
  await seedProfile(context, 'bliss98', 'light');
  await page.setViewportSize({ width:1280, height:900 });
  await enterDesktop(page, 'bliss98');
  const { panel } = await openUserSettings(page);
  const input = panel.locator('[data-user-name]');
  const apply = panel.locator('[data-user-settings-form] [type="submit"]');
  const before = await page.evaluate(()=>({
    raw:localStorage.getItem('bliss98_user_profile_v1'),
    history:localStorage.getItem('bliss98_games_play_stats_v1:profile:local-user-settings-review'),
  }));

  await input.fill('');
  await apply.click();
  await expect(panel.locator('[data-user-error]')).toBeVisible();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(await page.evaluate(()=>localStorage.getItem('bliss98_user_profile_v1'))).toBe(before.raw);

  await input.fill('DIEV Review Name');
  await panel.locator('[data-user-change-picture]').focus();
  await page.keyboard.press('Enter');
  const gallery = panel.locator('[data-user-gallery]');
  await expect(gallery).toBeVisible();
  const vinyl = gallery.locator('[data-user-picture-id="vinyl"]');
  await gallery.locator('[aria-checked="true"]').focus();
  await page.keyboard.press('End');
  await expect(vinyl).toHaveAttribute('aria-checked', 'true');
  await expect(vinyl).toBeFocused();
  const previewSource = await panel.locator('[data-user-current-frame] img').getAttribute('src');
  expect(previewSource).toContain('vinyl.png');
  expect(await page.evaluate(()=>localStorage.getItem('bliss98_user_profile_v1'))).toBe(before.raw);

  await page.keyboard.press('Tab');
  await expect(apply).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel.locator('[data-user-status]')).toHaveText('Changes applied.');
  const saved = await page.evaluate(()=>({
    profile:JSON.parse(localStorage.getItem('bliss98_user_profile_v1')),
    history:JSON.parse(localStorage.getItem('bliss98_games_play_stats_v1:profile:local-user-settings-review')),
    preferences:JSON.parse(localStorage.getItem('bliss98_os_profiles')),
  }));
  expect(saved.profile).toMatchObject({ id:PROFILE_ID, displayName:'DIEV Review Name', profilePictureId:'vinyl', installationComplete:true });
  expect(saved.history).toEqual(HISTORY);
  expect(saved.preferences.blissos.dockSize).toBe(64);
  expect(saved.preferences.blissaqua.dockSize).toBe(73);

  await page.reload({ waitUntil:'domcontentloaded' });
  await expect(page.locator('#systemLogin')).toBeVisible({ timeout:20000 });
  await expect(page.locator('#systemLogin [data-profile-name]').first()).toHaveText('DIEV Review Name');
  const loginAvatar = page.locator('#systemLogin [data-login-avatar]').first();
  await expect(loginAvatar.locator('img')).toHaveAttribute('src', /vinyl\.png/);
  await expect.poll(()=>loginAvatar.locator('img').evaluate(image=>image.complete && image.naturalWidth > 0)).toBe(true);
  expect(await page.evaluate(()=>window.BlissUserProfile.get().id)).toBe(PROFILE_ID);

  await page.locator('#systemLoginEnter98').click();
  await expect(page.locator('#desktop')).toBeVisible();
  const { settings } = await openUserSettings(page);
  await settings.locator('.settings-tab[data-tab="system"]').click();
  await settings.locator('[data-set-os-theme="blissaqua"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'blissos');
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
  const switchedProfile = await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_user_profile_v1')));
  expect(switchedProfile).toMatchObject({ id:PROFILE_ID, displayName:'DIEV Review Name', profilePictureId:'vinyl' });
  expect(await page.evaluate(()=>localStorage.getItem('bliss98_games_play_stats_v1:profile:local-user-settings-review'))).toBe(JSON.stringify(HISTORY));
  await page.reload({ waitUntil:'domcontentloaded' });
  await expect(page.locator('#systemLogin')).toBeVisible({ timeout:20000 });
  await expect(page.locator('#systemLogin [data-profile-name]').first()).toHaveText('DIEV Review Name');
  await expect(page.locator('#systemLogin [data-login-avatar] img').first()).toHaveAttribute('src', /vinyl\.png/);
});

test('Platinum Control Panels opens the existing User section after General', async ({ page, context })=>{
  await seedProfile(context, 'blissos', 'light');
  await page.setViewportSize({ width:1280, height:900 });
  await enterDesktop(page, 'blissos');
  const strip = page.locator('#platinumControlStrip');
  await expect(strip).toBeVisible();
  const module = strip.locator('[data-pcs-module="control-panels"]');
  await module.scrollIntoViewIfNeeded();
  await module.click();
  const menu = strip.locator('[data-pcs-settings-tab]');
  await expect(menu.first()).toBeVisible();
  const ids = await menu.evaluateAll(items=>items.map(item=>item.dataset.pcsSettingsTab));
  expect(ids.indexOf('user')).toBe(ids.indexOf('general') + 1);
  await menu.filter({ hasText:'User' }).click();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  await expect(settings.locator('.settings-panel[data-tab="user"]')).toHaveClass(/active/);
});

const menuBarVariants = [
  { system:'blissos', mode:'light', iconDirectory:'/assets/themes/blissos/icons/' },
  { system:'blissos', mode:'dark', iconDirectory:'/assets/themes/blissos/icons/' },
  { system:'blissaqua', mode:'light', iconDirectory:'/assets/themes/aqua/icons/' },
  { system:'blissaqua', mode:'dark', iconDirectory:'/assets/themes/aqua/icons/' },
];

for(const variant of menuBarVariants){
  test(`Menu Bar Control Panels opens User in the existing Settings window (${variant.system} ${variant.mode})`, async ({ page, context })=>{
    await seedProfile(context, variant.system, variant.mode);
    await page.setViewportSize({ width:1280, height:900 });
    await enterDesktop(page, variant.system);
    await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
    const settings = page.locator('#win_settings');
    await expect(settings).toBeVisible();
    const generalTile = settings.locator('[data-settings-open="general"]');
    if(await generalTile.isVisible()) await generalTile.click();
    else await settings.locator('.settings-tab[data-tab="general"]').click();
    const originalWindow = await settings.elementHandle();

    await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
    const systemMenu = page.locator('#blissosAppleMenu');
    await expect(systemMenu).toBeVisible();
    await systemMenu.locator('.has-submenu').first().hover();
    const entries = systemMenu.locator('[data-blissos-settings-tab]');
    const tabIds = await entries.evaluateAll(items=>items.map(item=>item.dataset.blissosSettingsTab));
    expect(tabIds.indexOf('user')).toBe(tabIds.indexOf('general') + 1);
    const directUserEntry = systemMenu.locator('[data-blissos-settings-tab="user"]');
    await expect(directUserEntry).toBeVisible();
    await expect(directUserEntry.locator('.menu-label')).toHaveText('User');
    const icon = directUserEntry.locator('.menu-icon img');
    await expect.poll(()=>icon.evaluate(image=>image.complete && image.naturalWidth > 0)).toBe(true);
    expect(await icon.evaluate(image=>new URL(image.currentSrc).pathname)).toContain(variant.iconDirectory);
    await directUserEntry.click();

    await expect(settings.locator('.settings-panel[data-tab="user"]')).toHaveClass(/active/);
    expect(await page.evaluate(element=>element === document.getElementById('win_settings'), originalWindow)).toBe(true);
    await expect(page.locator('#win_settings')).toHaveCount(1);
  });
}

for(const mode of ['light', 'dark']){
  test(`Bliss X System Login clips each registered cover picture to the circular avatar (${mode})`, async ({ page, context })=>{
    await seedProfile(context, 'blissaqua', mode, 'doggo');
    await page.setViewportSize({ width:1280, height:900 });
    await page.goto('/', { waitUntil:'domcontentloaded' });
    await expect(page.locator('#systemLogin')).toBeVisible();
    await expect(page.locator('#systemLogin')).toHaveAttribute('data-system', 'blissaqua');
    const avatar = page.locator('#systemLoginXProfile [data-login-avatar]');
    const image = avatar.locator('img');
    for(const pictureId of ['doggo', 'buddha', 'angry', 'lego']){
      await page.evaluate(id=>{
        const profile = window.BlissUserProfile.get();
        window.BlissUserProfile.update({ displayName:profile.displayName, profilePictureId:id });
      }, pictureId);
      await page.reload({ waitUntil:'domcontentloaded' });
      await expect(page.locator('#systemLogin')).toHaveAttribute('data-mode', mode);
      await expect(avatar).toHaveAttribute('data-picture-fit', 'cover');
      await expect.poll(()=>image.evaluate(img=>img.complete && img.naturalWidth > 0)).toBe(true);
      const mask = await page.evaluate(element=>({
        fit:getComputedStyle(element).objectFit,
        radius:getComputedStyle(element).borderRadius,
        frameRadius:getComputedStyle(element.parentElement).borderRadius,
        overflow:getComputedStyle(element.parentElement).overflow,
      }), await image.elementHandle());
      expect(mask).toEqual({ fit:'cover', radius:'50%', frameRadius:'50%', overflow:'hidden' });
      expect(await image.getAttribute('src')).toContain(`${pictureId}.`);
    }
  });
}

test('User picture gallery remains reachable by keyboard in a narrow viewport', async ({ page, context })=>{
  await seedProfile(context, 'blissaqua', 'dark');
  await page.setViewportSize({ width:1280, height:900 });
  await enterDesktop(page, 'blissaqua');
  const { settings, panel } = await openUserSettings(page);
  await page.setViewportSize({ width:390, height:844 });
  const change = panel.locator('[data-user-change-picture]');
  await expect(change).toBeVisible();
  await change.focus();
  await page.keyboard.press('Enter');
  const gallery = panel.locator('[data-user-gallery]');
  await expect(gallery).toBeVisible();
  await expect(gallery.locator('[data-user-picture-id]')).toHaveCount(20);
  await gallery.locator('[aria-checked="true"]').press('End');
  await expect(gallery.locator('[data-user-picture-id="vinyl"]')).toHaveAttribute('aria-checked', 'true');
  const geometry = await panel.evaluate(element=>({
    viewportWidth:innerWidth,
    documentWidth:document.documentElement.scrollWidth,
    settingsWidth:element.closest('.window')?.getBoundingClientRect().width,
    form:element.querySelector('[data-user-settings-form]').getBoundingClientRect().toJSON(),
    galleryWidth:element.querySelector('[data-user-gallery]').getBoundingClientRect().width,
    gallery:element.querySelector('[data-user-gallery]').getBoundingClientRect().toJSON(),
    apply:element.querySelector('[data-user-settings-form] [type="submit"]').getBoundingClientRect().toJSON(),
  }));
  expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
  expect(geometry.form.width).toBeLessThanOrEqual(500.5);
  expect(geometry.galleryWidth).toBeGreaterThan(0);
  expect(geometry.gallery.left).toBeGreaterThanOrEqual(geometry.form.left - 1);
  expect(geometry.gallery.right).toBeLessThanOrEqual(geometry.form.right + 1);
  expect(geometry.apply.left).toBeGreaterThanOrEqual(0);
  expect(geometry.apply.right).toBeLessThanOrEqual(geometry.viewportWidth);
  expect(geometry.apply.right).toBeCloseTo(geometry.form.right, 0);
});
