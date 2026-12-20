import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const PROFILE_ID = 'u51e1-startup-review';
const PROFILE_KEY = 'bliss98_user_profile_v1';
const HISTORY_KEY = `bliss98_games_play_stats_v1:profile:${encodeURIComponent(PROFILE_ID)}`;
const HISTORY = { snake:{ count:6, lastPlayedAt:'2026-12-18T12:00:00.000Z' } };
const CAPTURE_DIR = process.env.BLISS_STARTUP_CAPTURE_DIR || '/private/tmp/BLISS-U5.1-E1-review';
const SYSTEMS = ['bliss98', 'blissos', 'blissaqua'];
const STARTUP_ASSETS = {
  bliss98:'./assets/branding/logos/bliss98.png',
  blissos:'./assets/branding/logos/blissplatinum.png',
  blissaqua:'./assets/branding/logos/Bliss X rainbow logo.png',
};

await mkdir(CAPTURE_DIR, { recursive:true });

async function blockExternalTraffic(context, baseURL){
  const allowedOrigin = new URL(baseURL).origin;
  await context.route('**/*', route=>{
    try{
      if(new URL(route.request().url()).origin !== allowedOrigin) return route.abort();
    } catch { return route.abort(); }
    return route.continue();
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function seedCompletedProfile(context, system, mode){
  const dark = mode === 'dark';
  await context.addInitScript(({ system, dark, profileId, history })=>{
    if(localStorage.getItem('bliss98_user_profile_v1') !== null) return;
    localStorage.setItem('bliss98_user', 'Startup Review');
    localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
      version:1, id:profileId, displayName:'Startup Review', profilePictureId:'eight-ball', installationComplete:true,
    }));
    localStorage.setItem('bliss98_os_theme', system);
    localStorage.setItem('bliss98_os_profiles', JSON.stringify({
      bliss98:{ darkMode:dark, themePreset:dark ? 'custom' : 'default', oldCrt:true },
      blissos:{ blissosDarkMode:dark, blissosAqua:false, wallpaper:'bigcat', dockSize:58, dockOpacity:100, oldCrt:true },
      blissaqua:{ blissosDarkMode:dark, blissosAqua:true, wallpaper:'galaxy', dockSize:73, dockOpacity:100, oldCrt:false },
    }));
    localStorage.setItem('bliss98_lang', 'en');
    localStorage.setItem(`bliss98_games_play_stats_v1:profile:${encodeURIComponent(profileId)}`, JSON.stringify(history));
  }, { system, dark, profileId:PROFILE_ID, history:HISTORY });
}

function entrySelector(system){
  if(system === 'bliss98') return '#systemLoginEnter98';
  if(system === 'blissos') return '#systemLoginProfile';
  return '#systemLoginEnterX';
}

function modeForSystem(system){
  return system === 'bliss98' ? 'darkMode' : 'blissosDarkMode';
}

async function expectBootIdentity(page, system){
  const boot = page.locator('#bootScreen');
  const logo = page.locator('#bootLogo');
  await expect(boot).toBeVisible();
  await expect(logo).toHaveAttribute('src', STARTUP_ASSETS[system]);
  await expect(logo).toHaveAttribute('data-startup-system', system);
  await expect.poll(()=>logo.evaluate(image=>image.complete && image.naturalWidth > 0)).toBe(true);
}

async function waitForLogin(page, system, mode){
  await expect(page.locator('#bootScreen')).toHaveClass(/hidden/);
  const login = page.locator('#systemLogin');
  await expect(login).toBeVisible();
  await expect(login).toHaveAttribute('data-system', system);
  await expect(login).toHaveAttribute('data-mode', mode);
  await expect(page.locator('#desktop')).toHaveClass(/hidden/);
  await expect(page.locator('#windows > #win_mediaplayer:visible, #windows > #win_music:visible')).toHaveCount(0);
}

async function enterDesktop(page, system, mode, captureName=null){
  await page.locator(entrySelector(system)).click();
  await expect(page.locator('#systemLogin')).toHaveClass(/hidden/);
  await expect(page.locator('#desktop')).toBeVisible();
  const media = page.locator('#windows > #win_mediaplayer');
  const music = page.locator('#windows > #win_music');
  await expect(media).toBeVisible();
  await expect(music).toBeVisible();
  await expect(page.locator('#windows > #win_mediaplayer')).toHaveCount(1);
  await expect(page.locator('#windows > #win_music')).toHaveCount(1);
  await expect(page.locator('#windows > .window.anim-open')).toHaveCount(0);
  await expect.poll(()=>page.locator('#mpMsg').textContent(), { timeout:12000 }).not.toMatch(/Loading tracks/i);
  const expectedTracks = [
    '6 Years Like This', 'Hard Enough', 'Sorry For My Rage', 'Talking About', 'WOW',
    'On My Void', 'Living is Everything', 'Still All Good', 'Tell Me', 'Floating',
  ];
  await expect.poll(()=>page.locator('#win_mediaplayer #mpList .mp-item-title').allTextContents(), { timeout:12000 }).toEqual(expectedTracks);
  await expect(page.locator('#win_mediaplayer #mpList [data-mp-pick="6"] .mp-item-artist')).toHaveText('DIEV, Sujeirapermanente');
  const composition = await page.evaluate(()=>{
    const media=document.querySelector('#win_mediaplayer');
    const music=document.querySelector('#win_music');
    const rect=(element)=>{
      const r=element.getBoundingClientRect();
      return { left:r.left, top:r.top, width:r.width, height:r.height, z:Number(getComputedStyle(element).zIndex) };
    };
    return {
      media:rect(media), music:rect(music),
      active:document.querySelector('#windows > .window.active')?.id || null,
      theme:document.body.dataset.theme,
      style:document.body.dataset.blissosStyle || null,
    };
  });
  expect(composition.media.width).toBeGreaterThan(0);
  expect(composition.media.height).toBeGreaterThan(0);
  expect(composition.music.width).toBeGreaterThan(0);
  expect(composition.music.height).toBeGreaterThan(0);
  expect(composition.music.z).toBeGreaterThan(composition.media.z);
  expect(composition.active).toBe('win_music');
  expect(composition.theme).toBe(system === 'bliss98' ? 'bliss98' : 'blissos');
  expect(composition.style).toBe(system === 'blissaqua' ? 'aqua' : 'classic');
  if(captureName){
    await page.screenshot({ path:join(CAPTURE_DIR, captureName), animations:'disabled' });
  }
  return composition;
}

async function closeStartupApps(page){
  await page.locator('#win_music [data-action="close"]').click();
  await expect(page.locator('#windows > #win_music')).toHaveCount(0);
  await page.locator('#win_mediaplayer [data-action="close"]:visible').first().click({ timeout:5000 });
  await expect(page.locator('#windows > #win_mediaplayer')).toHaveCount(0);
  // Re-entering the same active session must not resurrect apps the user closed.
  await page.evaluate(()=>window.enterBlissDesktop());
  await expect(page.locator('#desktop')).toBeVisible();
  await expect(page.locator('#windows > #win_mediaplayer, #windows > #win_music')).toHaveCount(0);
}

async function switchThemeThroughSettings(page, target, mode){
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  if(await settings.locator('.settings-shell[data-settings-aqua-enhanced="1"]').count()){
    await settings.locator('[data-settings-open="system"]').click();
  } else {
    await settings.locator('.settings-tab[data-tab="system"]').click();
  }
  await settings.locator(`[data-set-os-theme="${target}"]`).click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_os_theme'))).toBe(target);
  if(target === 'bliss98'){
    if(mode === 'dark') await expect(page.locator('body')).toHaveClass(/dark/);
    else await expect(page.locator('body')).not.toHaveClass(/dark/);
  } else {
    await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', mode === 'dark' ? 'dark' : 'classic');
    await expect(page.locator('body')).toHaveAttribute('data-blissos-style', target === 'blissaqua' ? 'aqua' : 'classic');
  }
  const preferences = await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(preferences[target][modeForSystem(target)]).toBe(mode === 'dark');
  await page.locator('#win_settings [data-action="close"]').click();
  await expect(page.locator('#windows > #win_settings')).toHaveCount(0);
}

async function logOutThroughSystemUI(page, system){
  if(system === 'bliss98'){
    await page.locator('#startBtn').click();
    const menu = page.locator('#startMenu');
    await expect(menu).toBeVisible();
    await menu.getByText('Log off…', { exact:true }).click();
  } else {
    await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
    await page.locator('#blissosAppleMenu [data-blissos-action="logoff"]').click();
  }
}

async function verifySavedProfile(page, expectedSystem){
  const saved = await page.evaluate(()=>({
    profile:JSON.parse(localStorage.getItem('bliss98_user_profile_v1')),
    history:JSON.parse(localStorage.getItem(`bliss98_games_play_stats_v1:profile:${encodeURIComponent('u51e1-startup-review')}`)),
    system:localStorage.getItem('bliss98_os_theme'),
  }));
  expect(saved.profile).toMatchObject({ id:PROFILE_ID, displayName:'Startup Review', installationComplete:true });
  expect(saved.history).toEqual(HISTORY);
  expect(saved.system).toBe(expectedSystem);
}

async function runLogoutAndCheck(page, system, mode){
  await logOutThroughSystemUI(page, system);
  await expectBootIdentity(page, system);
  await verifySavedProfile(page, system);
  await waitForLogin(page, system, mode);
}

test.beforeEach(async ({ context, baseURL })=>{
  await blockExternalTraffic(context, baseURL);
});

const transitionSequences = [
  { start:'bliss98', next:'blissos', last:'bliss98' },
  { start:'blissos', next:'blissaqua', last:'blissos' },
  { start:'blissaqua', next:'bliss98', last:'blissaqua' },
];

for(const sequence of transitionSequences){
  for(const mode of ['light','dark']){
    test(`Startup/logout preserves branding and app stack through ${sequence.start} → ${sequence.next} → ${sequence.last} (${mode})`, async ({ page, context })=>{
      test.setTimeout(90000);
      await seedCompletedProfile(context, sequence.start, mode);
      await page.setViewportSize({ width:1280, height:900 });
      await page.goto('/', { waitUntil:'domcontentloaded' });
      await expectBootIdentity(page, sequence.start);
      await waitForLogin(page, sequence.start, mode);
      await enterDesktop(page, sequence.start, mode, `startup-desktop-${sequence.start}-${mode}.png`);

      for(const [index, target] of [sequence.next, sequence.last].entries()){
        if(index === 1) await closeStartupApps(page);
        await switchThemeThroughSettings(page, target, mode);
        await runLogoutAndCheck(page, target, mode);
        await verifySavedProfile(page, target);
        await enterDesktop(page, target, mode);
      }

      // A normal reload still chooses the persisted system before showing the boot mark.
      await page.reload({ waitUntil:'domcontentloaded' });
      await expectBootIdentity(page, sequence.last);
      await waitForLogin(page, sequence.last, mode);
      await verifySavedProfile(page, sequence.last);
      await enterDesktop(page, sequence.last, mode);
    });
  }
}

for(const system of ['blissos','blissaqua']){
  for(const mode of ['light','dark']){
    test(`${system} Restart reuses the active startup identity and returns to its Login (${mode})`, async ({ page, context })=>{
      await seedCompletedProfile(context, system, mode);
      await page.goto('/', { waitUntil:'domcontentloaded' });
      await expectBootIdentity(page, system);
      await waitForLogin(page, system, mode);
      const before = await page.evaluate(()=>({
        profile:localStorage.getItem('bliss98_user_profile_v1'),
        preferences:localStorage.getItem('bliss98_os_profiles'),
        history:localStorage.getItem(`bliss98_games_play_stats_v1:profile:${encodeURIComponent('u51e1-startup-review')}`),
        theme:localStorage.getItem('bliss98_os_theme'),
      }));
      const restart = system === 'blissos' ? '#systemLoginPlatinumRestart' : '#systemLoginXRestart';
      await page.locator(restart).click();
      await expectBootIdentity(page, system);
      await waitForLogin(page, system, mode);
      const after = await page.evaluate(()=>({
        profile:localStorage.getItem('bliss98_user_profile_v1'),
        preferences:localStorage.getItem('bliss98_os_profiles'),
        history:localStorage.getItem(`bliss98_games_play_stats_v1:profile:${encodeURIComponent('u51e1-startup-review')}`),
        theme:localStorage.getItem('bliss98_os_theme'),
      }));
      expect(after).toEqual(before);
      await enterDesktop(page, system, mode);
    });
  }
}
