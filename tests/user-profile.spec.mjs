import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', route => {
    let origin = '';
    try{ origin = new URL(route.request().url()).origin; } catch {}
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
});

test('legacy display name and game history migrate to a stable local profile', async ({ page, context }) => {
  const legacyStatsKey = 'bliss98_games_play_stats_v1:legacy%20player';
  const oldHistory = { minesweeper:{ count:3, lastPlayedAt:'2026-12-16T12:00:00.000Z' } };
  await context.addInitScript(({ legacyStatsKey, oldHistory }) => {
    localStorage.setItem('bliss98_user', 'Legacy Player');
    localStorage.setItem(legacyStatsKey, JSON.stringify(oldHistory));
    localStorage.setItem('bliss98_os_theme', 'blissos');
    localStorage.setItem('bliss98_os_profiles', JSON.stringify({
      bliss98:{ darkMode:true, wallpaper:'classic' },
      blissos:{ darkMode:false, blissosDarkMode:true, blissosAqua:false, dockSize:73, wallpaper:'bigcat' },
      blissaqua:{ darkMode:false, blissosDarkMode:false, blissosAqua:true, dockSize:64, wallpaper:'galaxy' },
    }));
  }, { legacyStatsKey, oldHistory });

  await page.goto('/');
  const initial = await page.evaluate(() => ({
    profile:window.BlissUserProfile.get(),
    canonicalStats:window.getGamesPlayStatsStorageKey(),
    stats:window.getGamesPlayStats(),
    savedLegacyStats:localStorage.getItem('bliss98_games_play_stats_v1:legacy%20player'),
    preferences:JSON.parse(localStorage.getItem('bliss98_os_profiles')),
    profileRaw:JSON.parse(localStorage.getItem('bliss98_user_profile_v1')),
  }));
  expect(initial.profile).toMatchObject({ version:1, displayName:'Legacy Player', profilePictureId:null, installationComplete:false });
  expect(initial.profile.id).toMatch(/^local-/);
  expect(initial.canonicalStats).toBe(`bliss98_games_play_stats_v1:profile:${encodeURIComponent(initial.profile.id)}`);
  expect(initial.stats).toEqual(oldHistory);
  expect(initial.profileRaw).toEqual(initial.profile);
  expect(JSON.parse(initial.savedLegacyStats)).toEqual(oldHistory);
  expect(initial.preferences.bliss98.darkMode).toBe(true);
  expect(initial.preferences.blissos.dockSize).toBe(73);
  expect(initial.preferences.blissaqua.dockSize).toBe(64);
  expect(initial.profile).not.toHaveProperty('theme');
  expect(initial.profile).not.toHaveProperty('darkMode');

  const renamed = await page.evaluate(() => window.BlissUserProfile.update({
    displayName:'Renamed Player',
    id:'attempted-id-replacement',
    installationComplete:true,
    theme:'blissaqua',
    darkMode:false,
  }));
  expect(renamed.id).toBe(initial.profile.id);
  expect(renamed.displayName).toBe('Renamed Player');
  expect(renamed.installationComplete).toBe(false);
  expect(await page.evaluate(() => window.getGamesPlayStats())).toEqual(oldHistory);

  const completedBeforeLegacyLogin = await page.evaluate(() => window.BlissUserProfile.completeInstallation({ displayName:'Renamed Player' }));
  expect(completedBeforeLegacyLogin.installationComplete).toBe(true);
  await page.reload();
  await expect(page.locator('#bliss-installer')).toBeHidden();

  await page.evaluate(() => {
    setOsTheme('blissaqua');
    setBlissOSDarkMode(true);
  });
  const afterSystemSwitch = await page.evaluate(() => ({
    profile:window.BlissUserProfile.get(),
    selectedSystem:localStorage.getItem('bliss98_os_theme'),
    preferences:JSON.parse(localStorage.getItem('bliss98_os_profiles')),
    stats:window.getGamesPlayStats(),
  }));
  expect(afterSystemSwitch.selectedSystem).toBe('blissaqua');
  expect(afterSystemSwitch.profile.id).toBe(initial.profile.id);
  expect(afterSystemSwitch.profile.displayName).toBe('Renamed Player');
  expect(afterSystemSwitch.preferences.blissaqua.blissosDarkMode).toBe(true);
  expect(afterSystemSwitch.preferences.blissos.dockSize).toBe(73);
  expect(afterSystemSwitch.preferences.blissaqua.dockSize).toBe(64);
  expect(afterSystemSwitch.stats).toEqual(oldHistory);

  await page.reload();
  const afterReload = await page.evaluate(() => ({
    profile:window.BlissUserProfile.get(),
    stats:window.getGamesPlayStats(),
    username:document.querySelector('#username')?.value,
  }));
  expect(afterReload.profile.id).toBe(initial.profile.id);
  expect(afterReload.profile.displayName).toBe('Renamed Player');
  expect(afterReload.username).toBe('Renamed Player');
  expect(afterReload.stats).toEqual(oldHistory);
});

test('installation stays incomplete until explicit confirmation and picture registry resolves locally', async ({ page }) => {
  await page.goto('/');
  const initial = await page.evaluate(async () => {
    const profile = window.BlissUserProfile.get();
    const pictures = window.BlissUserProfile.listPictures();
    const images = await Promise.all(pictures.map(async picture => {
      const image = new Image();
      image.src = picture.asset;
      await image.decode();
      return { id:picture.id, width:image.naturalWidth, height:image.naturalHeight };
    }));
    return {
      profile,
      keys:Object.keys(profile).sort(),
      pictures,
      images,
      fallback:window.BlissUserProfile.resolvePicture('removed-picture-id'),
    };
  });
  expect(initial.profile.installationComplete).toBe(false);
  expect(initial.keys).toEqual(['displayName','id','installationComplete','profilePictureId','version']);
  expect(initial.pictures.length).toBeGreaterThan(0);
  expect(new Set(initial.pictures.map(picture => picture.id)).size).toBe(initial.pictures.length);
  expect(initial.images.every(image => image.width > 0 && image.height > 0)).toBe(true);
  expect(initial.fallback.usedFallback).toBe(true);
  expect(initial.pictures.some(picture => picture.id === initial.fallback.id && picture.asset === initial.fallback.asset)).toBe(true);

  const missingSelection = await page.evaluate(() => {
    const profile = window.BlissUserProfile.update({ profilePictureId:'removed-picture-id' });
    return { profile, resolved:window.BlissUserProfile.resolvePicture(profile.profilePictureId) };
  });
  expect(missingSelection.profile.profilePictureId).toBe('removed-picture-id');
  expect(missingSelection.resolved.usedFallback).toBe(true);
  expect(initial.pictures.some(picture => picture.id === missingSelection.resolved.id)).toBe(true);

  const attemptedUpdate = await page.evaluate(() => window.BlissUserProfile.update({ installationComplete:true }));
  expect(attemptedUpdate.installationComplete).toBe(false);
  const completed = await page.evaluate(() => window.BlissUserProfile.completeInstallation({
    displayName:'Installer Test',
    profilePictureId:'buddha',
  }));
  expect(completed).toMatchObject({ displayName:'Installer Test', profilePictureId:'buddha', installationComplete:true });

  await page.reload();
  await expect.poll(() => page.evaluate(() => window.BlissUserProfile.get())).toMatchObject({
    displayName:'Installer Test', profilePictureId:'buddha', installationComplete:true,
  });
});

test('invalid stored profile data falls back safely and retains its raw value for recovery', async ({ page, context }) => {
  const invalidRaw = '{invalid-profile-json';
  await context.addInitScript(invalidRaw => {
    localStorage.setItem('bliss98_user_profile_v1', invalidRaw);
    localStorage.setItem('bliss98_user', 'Legacy Fallback');
  }, invalidRaw);
  await page.goto('/');
  const result = await page.evaluate(() => ({
    profile:window.BlissUserProfile.get(),
    backup:localStorage.getItem('bliss98_user_profile_invalid_backup_v1'),
    saved:JSON.parse(localStorage.getItem('bliss98_user_profile_v1')),
  }));
  expect(result.backup).toBe(invalidRaw);
  expect(result.profile.displayName).toBe('Legacy Fallback');
  expect(result.profile.id).toMatch(/^local-/);
  expect(result.profile.installationComplete).toBe(false);
  expect(result.saved).toEqual(result.profile);
});
