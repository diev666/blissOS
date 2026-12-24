import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { installS51Diagnostics, markS51DiagnosticStep } from './s51-diagnostics.mjs';
import { enterSavedSystemLogin, startInstalledSession } from './helpers/system-session.mjs';

installS51Diagnostics(test);

const captureDir = process.env.BLISS_U5_CAPTURE_DIR;
// The isolated browser host has high per-action latency. A completed shell
// scenario took 5.5 minutes, so keep the functional suite within a measured
// environment ceiling without adding retries or fixed sleeps.
const colorModes = ['bw','gray4','color4','gray16','color16','gray256','color256','thousands','millions'];
const modules = ['appearance','display','desktop-pictures','monitor-colors','control-panels','music','sound'];

function makeWav(frequency) {
  const rate = 8000;
  const samples = rate * 2;
  const pcm = Buffer.alloc(samples * 2);
  for(let index = 0; index < samples; index++) {
    const sample = Math.round(Math.sin(2 * Math.PI * frequency * index / rate) * 5000);
    pcm.writeInt16LE(sample, index * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

const fixtureWavA = makeWav(440);
const fixtureWavB = makeWav(660);

async function login(page, system = 'blissos', dark = false) {
  await blockExternalTraffic(page);
  await page.setViewportSize({ width:1280, height:800 });
  await startInstalledSession(page, { system, dark, displayName:'U5 Disposable Review' });
  await expect(page.locator('#blissosMenubar')).toBeVisible();
}

async function blockExternalTraffic(page) {
  await page.context().route('**/*', route=>{
    try { return new URL(route.request().url()).origin === 'http://127.0.0.1:4174' ? route.fallback() : route.abort(); }
    catch { return route.abort(); }
  });
  await page.context().routeWebSocket('**/*', socket=>socket.close());
}

async function capture(page, name) {
  if(!captureDir) return;
  await mkdir(captureDir, { recursive:true });
  await page.screenshot({ path:join(captureDir, name), animations:'disabled' });
}

async function expectCssNumberWithin(locator, property, expected, tolerance=0.02) {
  await expect.poll(async()=>Math.abs(Number.parseFloat(await locator.evaluate((element, name)=>
    getComputedStyle(element).getPropertyValue(name), property)) - expected))
    .toBeLessThanOrEqual(tolerance);
}

async function waitForStripTransitions(strip) {
  await expect.poll(()=>strip.evaluate(root=>root.getAnimations({subtree:true})
    .filter(animation=>animation.playState==='running'||animation.playState==='pending').length))
    .toBe(0);
}

async function clickControlStripModule(page, module) {
  const button = page.locator(`#platinumControlStrip [data-pcs-module="${module}"]`);
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  const hit = await button.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      target:top?.getAttribute('data-pcs-module') || top?.closest?.('[data-pcs-module]')?.getAttribute('data-pcs-module') || null,
      module:element.getAttribute('data-pcs-module'),
      x:rect.left + rect.width / 2,
      y:rect.top + rect.height / 2,
    };
  });
  expect(hit.target, JSON.stringify(hit)).toBe(module);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

async function clickVisibleCenter(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const hit = await locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      tag:top?.tagName || null,
      id:top?.id || null,
      className:typeof top?.className === 'string' ? top.className : top?.className?.baseVal || '',
      belongsToTarget:!!top && (top === element || element.contains(top)),
    };
  });
  expect(hit.belongsToTarget, JSON.stringify(hit)).toBe(true);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === origin ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/assets/media/music/manifest.json', route =>
    route.fulfill({ status:404, contentType:'application/json', body:'[]' }));
  await context.route('**/assets/media/audio/tracks.json', route =>
    route.fulfill({ status:200, contentType:'application/json', body:JSON.stringify([
      { file:'/__bliss_u5__/track-a.wav', title:'U5 Fixture A' },
      { file:'/__bliss_u5__/track-b.wav', title:'U5 Fixture B' },
    ]) }));
  await context.route('**/__bliss_u5__/track-a.wav', route =>
    route.fulfill({ status:200, contentType:'audio/wav', body:fixtureWavA }));
  await context.route('**/__bliss_u5__/track-b.wav', route =>
    route.fulfill({ status:200, contentType:'audio/wav', body:fixtureWavB }));
});

test('Platinum keeps the Dock absent, hides app groups, and restores shaded windows through the Application Menu', async ({ page }) => {
  await login(page);
  const strip = page.locator('#platinumControlStrip');
  const dock = page.locator('#blissosDock');
  const desktop = page.locator('#desktop');
  const desktopArea = page.locator('#desktopArea');
  await expect(strip).toBeVisible();
  await expectCssNumberWithin(strip, 'height', 38.5);
  const visualBounds=await strip.boundingBox();
  const desktopBounds=await page.locator('#desktop').boundingBox();
  expect(visualBounds.height).toBeCloseTo(48,0);
  expect(Math.abs(visualBounds.x - desktopBounds.x)).toBeLessThanOrEqual(0.02);
  expect(Math.abs(visualBounds.y + visualBounds.height - (desktopBounds.y + desktopBounds.height))).toBeLessThanOrEqual(0.02);
  await expect(strip).toHaveCSS('left', '0px');
  await expect(strip).toHaveCSS('bottom', '0px');
  await expect(dock).toBeHidden();
  await expect(dock).toBeEmpty();
  expect(await dock.evaluate(element => getComputedStyle(element).display)).toBe('none');
  expect(await dock.boundingBox()).toBeNull();
  const [desktopBox, areaBox] = await Promise.all([desktop.boundingBox(), desktopArea.boundingBox()]);
  expect(Math.abs(areaBox.y + areaBox.height - (desktopBox.y + desktopBox.height))).toBeLessThan(1);
  expect(await strip.evaluate(element => element.dataset.width)).toBe('319');
  expect(await page.evaluate(() => window.BlissPlatinumControlStrip.modules)).toEqual(modules);
  await capture(page, 'Platinum-Control-Strip-Light.png');

  const player = page.locator('#windows #win_mediaplayer');
  const music = page.locator('#windows #win_music');
  await expect(player).toBeVisible();
  await expect(music).toBeVisible();
  await page.evaluate(() => { window.__u5PlayerInstance = document.querySelector('#win_mediaplayer'); });
  await page.locator('#blissosAppMenu').click();
  const menu = page.locator('#blissosAppMenuDrop');
  await expect(menu.locator('[data-blissos-appmenu-action="hide-others"]')).toBeEnabled();
  await menu.locator('[data-blissos-appmenu-action="hide-others"]').click();
  await expect(player).toBeHidden();
  await page.locator('#blissosAppMenu').click();
  await expect(menu.locator('[data-blissos-appmenu-action="show-all"]')).toBeEnabled();
  await menu.locator('[data-blissos-appmenu-action="show-all"]').click();
  await expect(player).toBeVisible();

  const shade = player.locator('.title-controls [data-action="shade"]');
  await expect(player.locator('.title-controls [data-action="min"]')).toHaveCount(0);
  await shade.click();
  await expect(player).toHaveClass(/\bpui-window-shaded\b/);
  await expect(player).toBeVisible();
  await expect(player.locator('.frame > .content')).toBeHidden();
  await page.locator('#blissosAppMenu').click();
  await menu.locator('[data-blissos-appmenu-app="mediaplayer"]').click();
  await expect(player).toBeVisible();
  await expect(player).not.toHaveClass(/\bpui-window-shaded\b/);
  expect(await page.evaluate(() => window.__u5PlayerInstance === document.querySelector('#win_mediaplayer'))).toBe(true);
});

test('all seven modules use existing Platinum settings, wallpaper, display and Settings flows in Light/Dark', async ({ page }) => {
  test.setTimeout(90_000);
  await login(page);
  const strip = page.locator('#platinumControlStrip');
  const panel = page.locator('#pcsModulePanel');
  const lightSurfaces = {};
  for(const module of modules) {
    await clickControlStripModule(page, module);
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('data-module', module);
    lightSurfaces[module] = await panel.evaluate(element => getComputedStyle(element).backgroundColor);
    const bounds = await panel.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(1280);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(800);
    await capture(page, `Platinum-Control-Strip-${module}.png`);
  }

  await clickControlStripModule(page, 'appearance');
  await panel.locator('[data-pcs-theme-mode="dark"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  await panel.locator('[data-pcs-accent]').nth(1).click();
  const platinumAccent = await page.locator('body').getAttribute('data-blissos-accent');
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  await capture(page, 'Platinum-Control-Strip-Dark.png');
  for(const module of modules) {
    if(await panel.getAttribute('data-module') !== module || await panel.isHidden()){
      await clickControlStripModule(page, module);
    }
    await expect(panel).toHaveAttribute('data-module', module);
    const darkSurface = await panel.evaluate(element => getComputedStyle(element).backgroundColor);
    expect(darkSurface).not.toBe(lightSurfaces[module]);
    await capture(page, `Platinum-Control-Strip-Dark-${module}.png`);
  }
  await clickControlStripModule(page, 'appearance');
  await panel.locator('[data-pcs-theme-mode="light"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'classic');

  await clickControlStripModule(page, 'display');
  for(const id of ['crt','scanlines']) {
    const toggle = panel.locator(`[data-pcs-display="${id}"]`);
    const before = await toggle.isChecked();
    await toggle.click();
    await expect(toggle).toBeChecked({ checked:!before });
    await page.evaluate(({ displayId, checked }) => {
      if(displayId === 'crt') window.setOldCrt(checked);
      else window.setScanlines(checked);
    }, { displayId:id, checked:before });
    await expect(toggle).toBeChecked({ checked:before });
    await expect(panel).toBeVisible();
  }

  await clickControlStripModule(page, 'desktop-pictures');
  const wallpaperButtons = panel.locator('[data-pcs-wallpaper]');
  await expect(wallpaperButtons).not.toHaveCount(0);
  const activeWallpaperIndex = await wallpaperButtons.evaluateAll(buttons => buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true'));
  const wallpaperCount = await wallpaperButtons.count();
  expect(activeWallpaperIndex).toBeGreaterThanOrEqual(0);
  expect(wallpaperCount).toBeGreaterThan(1);
  const newWallpaper = wallpaperButtons.nth((activeWallpaperIndex + 1) % wallpaperCount);
  const targetId = await newWallpaper.getAttribute('data-pcs-wallpaper');
  await newWallpaper.scrollIntoViewIfNeeded();
  await newWallpaper.click();
  await expect(newWallpaper).toHaveAttribute('aria-pressed', 'true');
  const savedProfile = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(savedProfile.blissos.wallpaper).toBe(targetId);

  await clickControlStripModule(page, 'control-panels');
  const systemShortcut = panel.locator('[data-pcs-settings-tab="system"]');
  await expect(systemShortcut).toBeVisible();
  expect(await panel.locator('[data-pcs-settings-tab]').evaluateAll(items=>items.map(item=>item.dataset.pcsSettingsTab)))
    .toEqual(['general','user','language','appearance','dock','system','sound','performance']);
  await systemShortcut.click();
  const settings = page.locator('#windows #win_settings');
  await expect(settings).toBeVisible();
  await expect(settings.locator('.settings-tab[data-tab="system"]')).toHaveAttribute('aria-selected', 'true');
  const aquaThemeButton = settings.locator('[data-set-os-theme="blissaqua"]');
  await aquaThemeButton.scrollIntoViewIfNeeded();
  const aquaThemeBox = await aquaThemeButton.boundingBox();
  expect(aquaThemeBox).not.toBeNull();
  const aquaThemeHit = await aquaThemeButton.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      button:{ x:rect.x, y:rect.y, width:rect.width, height:rect.height },
      hit:hit?.tagName + (hit?.id ? '#' + hit.id : '') + (hit?.className?.baseVal || hit?.className || ''),
      belongsToButton:!!hit && (hit === element || element.contains(hit)),
    };
  });
  expect(aquaThemeHit.belongsToButton, JSON.stringify(aquaThemeHit)).toBe(true);
  await page.mouse.click(aquaThemeBox.x + aquaThemeBox.width / 2, aquaThemeBox.y + aquaThemeBox.height / 2);
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(strip).toBeHidden();
  await expect(dockFor(page)).toBeVisible();
  // The theme switch preserves the current System pane, so return to Aqua's
  // home view before selecting Appearance through the real navigation UI.
  await clickVisibleCenter(page, settings.locator('[data-settings-nav="back"]'));
  const aquaAppearanceTile = settings.locator('[data-settings-open="appearance"]');
  await expect(aquaAppearanceTile).toBeVisible();
  await clickVisibleCenter(page, aquaAppearanceTile);
  await clickVisibleCenter(page, settings.locator('[data-set-blissos-accent]').nth(2));
  await clickVisibleCenter(page, settings.locator('[data-settings-nav="back"]'));
  const aquaSystemTile = settings.locator('[data-settings-open="system"]');
  await expect(aquaSystemTile).toBeVisible();
  await clickVisibleCenter(page, aquaSystemTile);
  await clickVisibleCenter(page, settings.locator('[data-set-os-theme="blissos"]'));
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'classic');
  await expect(strip).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-accent', platinumAccent);
  const profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.blissosAccent).toBe(platinumAccent);
  expect(profiles.blissaqua.blissosAccent).not.toBe(platinumAccent);
});

function dockFor(page) { return page.locator('#blissosDock'); }

test('sound master volume and Music controls preserve the player session', async ({ page }) => {
  markS51DiagnosticStep(page, 'login');
  await login(page);
  const strip = page.locator('#platinumControlStrip');
  const panel = page.locator('#pcsModulePanel');
  const player = page.locator('#windows #win_mediaplayer');
  const audio = player.locator('#mpAudio');
  await expect(audio).toHaveCount(1);
  await page.evaluate(() => { window.__u5AudioInstance = document.querySelector('#win_mediaplayer #mpAudio'); });
  const individualVolume = await player.locator('#mpVol').inputValue();

  markS51DiagnosticStep(page, 'open sound module');
  await clickControlStripModule(page, 'sound');
  const master = panel.locator('[data-pcs-volume="master"]');
  await expect(master).toBeVisible();
  markS51DiagnosticStep(page, 'set master volume');
  await master.focus();
  await master.press('Home');
  for(let i = 0; i < 5; i++) await master.press('ArrowRight');
  const selectedVolume = Number(await master.inputValue()) / 100;
  let profile = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profile.blissos.masterVolume).toBeCloseTo(selectedVolume, 4);
  expect(await player.locator('#mpVol').inputValue()).toBe(individualVolume);
  await expect(master).toHaveCount(1);
  await expect(panel.locator('[data-pcs-action="toggle-mute"]')).toHaveCount(0);

  markS51DiagnosticStep(page, 'open music module');
  await clickControlStripModule(page, 'music');
  const trackTitle = panel.locator('[data-pcs-track-title]');
  const playToggle = panel.locator('[data-pcs-action="toggle-play"]');
  await expect(trackTitle).toContainText('U5 Fixture');
  const initialTrack = await trackTitle.textContent();
  expect(['U5 Fixture A','U5 Fixture B']).toContain(initialTrack);
  const nextTrack = initialTrack === 'U5 Fixture A' ? 'U5 Fixture B' : 'U5 Fixture A';
  markS51DiagnosticStep(page, 'next track');
  await panel.locator('[data-pcs-action="next-track"]').click();
  await expect(trackTitle).toHaveText(nextTrack);
  await expect.poll(() => audio.evaluate(element => !element.paused)).toBe(true);
  markS51DiagnosticStep(page, 'previous track');
  await panel.locator('[data-pcs-action="previous-track"]').click();
  await expect(trackTitle).toHaveText(initialTrack);
  await expect(playToggle.locator('.pcs-menu-action-label')).toHaveText('Pause');
  await page.evaluate(() => { window.__u5PlayToggle = document.querySelector('#pcsModulePanel [data-pcs-action="toggle-play"]'); });
  markS51DiagnosticStep(page, 'toggle pause and stable control');
  await panel.locator('[data-pcs-action="toggle-play"]').click();
  await expect.poll(() => audio.evaluate(element => element.paused)).toBe(true);
  await expect(playToggle.locator('.pcs-menu-action-label')).toHaveText('Play');
  expect(await page.evaluate(() => window.__u5PlayToggle === document.querySelector('#pcsModulePanel [data-pcs-action="toggle-play"]'))).toBe(true);
  await page.evaluate(() => {
    const audioElement = document.querySelector('#win_mediaplayer #mpAudio');
    for(let index = 0; index < 3; index++) audioElement.dispatchEvent(new Event('timeupdate'));
  });
  await expect(playToggle.locator('.pcs-menu-action-label')).toHaveText('Play');
  expect(await page.evaluate(() => window.__u5PlayToggle === document.querySelector('#pcsModulePanel [data-pcs-action="toggle-play"]'))).toBe(true);
  markS51DiagnosticStep(page, 'open Media Player action');
  await panel.locator('[data-pcs-action="open-player"]').click();
  await expect(audio).toHaveCount(1);
  expect(await page.evaluate(() => window.__u5AudioInstance === document.querySelector('#win_mediaplayer #mpAudio'))).toBe(true);
});

test('Monitor Colors preserves selected preferences while runtime stays at Millions of Colors', async ({ page }) => {
  test.setTimeout(90_000);
  markS51DiagnosticStep(page, 'login');
  await login(page);
  const panel = page.locator('#pcsModulePanel');
  markS51DiagnosticStep(page, 'open Monitor Colors module');
  await clickControlStripModule(page, 'monitor-colors');
  const options = panel.locator('[data-pcs-depth]');
  markS51DiagnosticStep(page, 'verify visible color-depth options');
  await expect(options).toHaveCount(9);
  expect(await options.evaluateAll(items => items.map(item => item.getAttribute('data-pcs-depth')))).toEqual(colorModes);
  await expect(panel.locator('[data-pcs-depth][aria-checked="true"]')).toHaveCount(1);

  const gray4Option = panel.locator('[data-pcs-depth="gray4"]');
  await gray4Option.evaluate(element => {
    window.__s52Gray4Click = { dispatched:false, target:null };
    document.addEventListener('click', event => {
      const target = event.target.closest?.('[data-pcs-depth="gray4"]');
      if(target){
        window.__s52Gray4Click.dispatched = true;
        window.__s52Gray4Click.target = target.getAttribute('data-pcs-depth');
      }
    }, { capture:true, once:true });
  });
  markS51DiagnosticStep(page, 'gray4 locator click started');
  await gray4Option.click();
  markS51DiagnosticStep(page, 'gray4 locator click completed; checking handler effects');
  expect(await page.evaluate(() => window.__s52Gray4Click)).toEqual({ dispatched:true, target:'gray4' });
  await expect(page.locator('#desktop')).toHaveAttribute('data-platinum-color-depth', 'millions');
  expect(await page.locator('#desktop').evaluate(element => getComputedStyle(element).filter)).toBe('none');
  await expect(page.locator('#pcs-spatial-color-depth')).toHaveCount(0);
  let profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.platinumColorDepth).toBe('gray4');
  markS51DiagnosticStep(page, 'gray4 handler and preference assertions passed');

  await clickControlStripModule(page, 'monitor-colors');
  const dither = panel.locator('[data-pcs-action="toggle-dithering"]');
  await expect(dither).toHaveAttribute('aria-checked', 'true');
  await dither.click();
  await expect(dither).toHaveAttribute('aria-checked', 'false');
  expect(await page.locator('#desktop').evaluate(element => getComputedStyle(element).filter)).toBe('none');
  profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.platinumDithering).toBe(false);
  await dither.click();
  await expect(dither).toHaveAttribute('aria-checked', 'true');
  expect(await page.locator('#desktop').evaluate(element => getComputedStyle(element).filter)).toBe('none');

  await panel.locator('[data-pcs-depth="color256"]').click();
  await expect(page.locator('#desktop')).toHaveAttribute('data-platinum-color-depth', 'millions');
  profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.platinumColorDepth).toBe('color256');
  await clickControlStripModule(page, 'monitor-colors');
  await panel.locator('[data-pcs-depth="millions"]').click();
  await expect(page.locator('#desktop')).toHaveAttribute('data-platinum-color-depth', 'millions');
  expect(await page.locator('#desktop').evaluate(element => getComputedStyle(element).filter)).toBe('none');
  profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.platinumColorDepth).toBe('millions');
  expect(profiles.blissaqua.platinumColorDepth).toBeUndefined();
});

test('Control Strip collapse, keyboard, resizing and popovers stay available in a compact viewport', async ({ page }) => {
  await login(page);
  const strip = page.locator('#platinumControlStrip');
  const resize = strip.locator('[data-pcs-action="resize"]');
  const panel = page.locator('#pcsModulePanel');
  await resize.click();
  await expect(strip).toHaveClass(/is-collapsed/);
  await expectCssNumberWithin(strip, 'width', 22.5);
  let profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.platinumControlStripExpanded).toBe(false);
  await capture(page, 'Platinum-Control-Strip-Collapsed.png');
  await resize.click();
  await expect(strip).not.toHaveClass(/is-collapsed/);
  await waitForStripTransitions(strip);
  profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissos.platinumControlStripExpanded).toBe(true);

  const first = strip.locator('[data-pcs-module]').first();
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(strip.locator('[data-pcs-module="display"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(strip.locator('[data-pcs-module="display"]')).toBeFocused();

  const before = (await strip.boundingBox()).width;
  const handle = await resize.boundingBox();
  const minimum = Number(await resize.getAttribute('aria-valuemin'));
  const visualScale = Number.parseFloat(await strip.evaluate(element=>getComputedStyle(element).zoom)) || 1;
  const oneModuleWidth = minimum + 2;
  const oneModuleVisualWidth = oneModuleWidth * visualScale;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  // Pointer coordinates are zoomed; stop just inside the one-module layout width.
  await page.mouse.move(handle.x + handle.width / 2 - (before - oneModuleVisualWidth), handle.y + handle.height / 2);
  await expectCssNumberWithin(strip, 'width', oneModuleWidth);
  await expect(strip).not.toHaveClass(/is-collapsed/);
  const visibleModulesAtMinimum = await strip.locator('.pcs-module-viewport').evaluate(viewport => {
    const bounds = viewport.getBoundingClientRect();
    return [...viewport.querySelectorAll('.pcs-module')].filter(module => {
      const rect = module.getBoundingClientRect();
      return rect.left >= bounds.left && rect.right <= bounds.right;
    }).length;
  });
  expect(visibleModulesAtMinimum).toBe(1);
  await page.mouse.move(handle.x + handle.width / 2 - (before - 50), handle.y + handle.height / 2);
  await expect(strip).toHaveClass(/is-collapsed/);
  await page.mouse.move(handle.x + handle.width / 2 - (before - 20), handle.y + handle.height / 2);
  await page.mouse.up();
  await expectCssNumberWithin(strip, 'width', 22.5);
  let stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(stored.blissos.platinumControlStripExpanded).toBe(false);
  expect(stored.blissos.platinumControlStripWidth).toBe(oneModuleWidth);

  const collapsedHandle = await resize.boundingBox();
  await page.mouse.move(collapsedHandle.x + collapsedHandle.width / 2, collapsedHandle.y + collapsedHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(collapsedHandle.x + collapsedHandle.width / 2 + 120, collapsedHandle.y + collapsedHandle.height / 2);
  await page.mouse.up();
  await expect(strip).not.toHaveClass(/is-collapsed/);
  const after = (await strip.boundingBox()).width;
  expect(after).toBeGreaterThan(minimum);
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(stored.blissos.platinumControlStripExpanded).toBe(true);
  expect(stored.blissos.platinumControlStripWidth).toBe(Math.round(after / visualScale));

  await page.setViewportSize({ width:230, height:320 });
  await expect(strip).toBeVisible();
  const next = strip.locator('[data-pcs-action="next"]');
  await expect(next).toBeVisible();
  await next.click();
  await expect(strip.locator('[data-pcs-action="previous"]')).toBeVisible();
  await clickControlStripModule(page, 'monitor-colors');
  await expect(panel).toBeVisible();
  const [bounds, viewport] = await Promise.all([panel.boundingBox(), page.evaluate(() => ({ width:innerWidth, height:innerHeight }))]);
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
  await expect(panel.locator('[data-pcs-depth="millions"]')).toBeVisible();
  await expect(panel.locator('[data-pcs-action="toggle-dithering"]')).toBeVisible();
  await capture(page, 'Platinum-Control-Strip-Compact.png');
});

test('Chromium: CRT and Scanlines checkboxes update live without remounting', async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);
  const strip = page.locator('#platinumControlStrip');
  const panel = page.locator('#pcsModulePanel');
  if(captureDir) {
    await mkdir(captureDir, { recursive:true });
    await page.mouse.move(600, 250);
    await strip.screenshot({ path:join(captureDir, 'Bliss-Platinum-Control-Strip-R3-Chromium.png') });
  }
  await expectCssNumberWithin(strip, 'height', 38.5);
  await expect(strip.locator('[data-pcs-module]').first()).toHaveCSS('background-color', 'rgb(192, 192, 192)');
  await expect(strip.locator('.pcs-cap-icon')).toHaveAttribute('viewBox', '0 0 22.5 38.5');

  await clickControlStripModule(page, 'control-panels');
  await panel.locator('[data-pcs-settings-tab="system"]').click();
  const settings = page.locator('#windows #win_settings');
  await expect(settings).toBeVisible();
  await expect(settings.locator('.settings-tab[data-tab="system"]')).toHaveAttribute('aria-selected', 'true');

  await clickControlStripModule(page, 'display');
  await expect(panel).toBeVisible();
  const settingsResults = {};
  await page.evaluate(() => {
    window.__r5DisplayPanel = document.querySelector('#pcsModulePanel');
  });

  for(const id of ['crt', 'scanlines']) {
    const checkbox = panel.locator(`[data-pcs-display="${id}"]`);
    const initial = await checkbox.isChecked();
    await checkbox.focus();
    await checkbox.click();
    await expect(checkbox).toBeChecked({ checked:!initial });
    await expect(checkbox).toBeFocused();
    await expect(panel).toBeVisible();
    expect(await page.evaluate(() => window.__r5DisplayPanel === document.querySelector('#pcsModulePanel'))).toBe(true);

    await checkbox.click();
    await expect(checkbox).toBeChecked({ checked:initial });
    await expect(checkbox).toBeFocused();
    await expect(panel).toBeVisible();

    const desired = !initial;
    const settingsAttribute = id === 'crt' ? 'oldcrt' : 'scanlines';
    settingsResults[id] = desired;
    const settingsControl = settings.locator(`[data-set-${settingsAttribute}="${desired ? 'on' : 'off'}"]`);
    await settingsControl.evaluate(button => button.click());
    await expect(checkbox).toBeChecked({ checked:desired });
    await expect(checkbox).toBeFocused();
    await expect(panel).toBeVisible();
  }

  await strip.locator('[data-pcs-module="display"]').click();
  await expect(panel).toBeHidden();
  await clickControlStripModule(page, 'display');
  await expect(panel.locator('[data-pcs-display="crt"]')).toBeChecked({ checked:settingsResults.crt });
  await expect(panel.locator('[data-pcs-display="scanlines"]')).toBeChecked({ checked:settingsResults.scanlines });

});

test('Platinum Settings controls Control Strip size and opacity while Bliss X keeps its Dock settings', async ({ page }) => {
  test.setTimeout(90_000);
  await login(page);

  const strip = page.locator('#platinumControlStrip');
  const panel = page.locator('#pcsModulePanel');
  const openSettingsSection = async (settings, id) => {
    const tile = settings.locator(`[data-settings-open="${id}"]`);
    if(await tile.isVisible()) {
      await tile.click();
      return;
    }
    const tab = settings.locator(`.settings-tabs [data-tab="${id}"]`);
    if(await tab.isVisible()) {
      await tab.click();
      return;
    }
    const back = settings.locator('[data-settings-nav="back"]');
    if(await back.isVisible()) {
      await back.click();
      await expect(tile).toBeVisible();
      await tile.click();
      return;
    }
    const showAll = settings.locator('[data-settings-show-all="1"]');
    if(await showAll.isVisible()) {
      await showAll.click();
      await tile.click();
      return;
    }
    throw new Error(`Settings section is unavailable: ${id}`);
  };
  const openControlStripSettings = async () => {
    await clickControlStripModule(page, 'control-panels');
    await panel.locator('[data-pcs-settings-tab="system"]').click();
    const settings = page.locator('#windows #win_settings');
    await expect(settings).toBeVisible();
    await openSettingsSection(settings, 'dock');
    return settings;
  };

  const appearance = strip.locator('[data-pcs-module="appearance"]');
  const lightSurface = await appearance.evaluate(element => getComputedStyle(element).backgroundColor);
  expect(lightSurface).toMatch(/rgb\(192, 192, 192\)|color\(srgb 0\.752941 0\.752941 0\.752941\)/);
  await clickControlStripModule(page, 'appearance');
  await panel.locator('[data-pcs-theme-mode="dark"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  const darkSurface = await appearance.evaluate(element => getComputedStyle(element).backgroundColor);
  expect(darkSurface).not.toBe(lightSurface);

  const settings = await openControlStripSettings();
  await expect(settings.locator('.settings-tab[data-tab="dock"]')).toHaveText('Control Strip');
  await expect(settings.locator('#settingsPanel_dock strong')).toHaveText('Control Strip');
  await expect(settings.locator('#settingsPanel_dock [data-settings-icon="dock.png"]')).toHaveCount(1);
  await expect(settings.locator('#settingsPanel_dock [data-dock-slider="magnification"]')).toHaveCount(0);
  await expect(settings.locator('#settingsPanel_dock [data-dock-toggle="magnification"]')).toHaveCount(0);
  await expect(settings.locator('#settingsPanel_dock [data-dock-toggle="autohide"]')).toHaveCount(0);

  const size = settings.locator('#settingsDockSize');
  const opacity = settings.locator('#settingsDockOpacity');
  await size.focus();
  await page.keyboard.press('End');
  await expect(size).toHaveValue('100');
  await expectCssNumberWithin(strip, 'height', 48.125);
  await expectCssNumberWithin(strip.locator('[data-pcs-module="appearance"]'), 'width', 44.375);
  await expectCssNumberWithin(strip.locator('[data-pcs-action="resize"]'), 'height', 48.125);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')).blissos.platinumControlStripWidth)).toBe(360);

  await clickControlStripModule(page, 'sound');
  await expect(panel).toBeVisible();
  const defaultVolumeBounds = await panel.boundingBox();
  expect(defaultVolumeBounds.width).toBeCloseTo(70, 0);
  expect(defaultVolumeBounds.height).toBeCloseTo(93, 0);
  const trackCenter = await page.evaluate(()=>{
    const panelBox = document.querySelector('#pcsModulePanel').getBoundingClientRect();
    const trackBox = document.querySelector('#pcsModulePanel .pui-volume-track').getBoundingClientRect();
    return Math.abs((panelBox.left + panelBox.width / 2) - (trackBox.left + trackBox.width / 2));
  });
  expect(trackCenter).toBeLessThan(1);
  await expect(panel.locator('[data-pcs-volume="master"]')).toBeVisible();

  const readStripLayers = () => strip.evaluate(root => {
    const selectors = {
      shell:'.pcs-shell',
      button:'[data-pcs-module="appearance"]',
      icon:'[data-pcs-module="appearance"] .pcs-icon',
      label:'[data-pcs-module="appearance"] .pcs-module-label',
      arrow:'.pcs-arrow',
      cap:'.pcs-resize',
      capIcon:'.pcs-cap-icon',
      volumePanel:'#pcsModulePanel',
      volumeTrack:'#pcsModulePanel .pui-volume-track',
      volumeThumb:'#pcsModulePanel .pui-volume-thumb',
      volumeInput:'#pcsModulePanel [data-pcs-volume="master"]'
    };
    const layers = Object.fromEntries(Object.entries(selectors).map(([name, selector]) => {
      const element = root.querySelector(selector);
      if(!element) return [name, null];
      const style = getComputedStyle(element);
      return [name, {
        contained:root.contains(element),
        opacity:style.opacity,
        background:style.backgroundColor,
        borderTop:style.borderTopColor,
        boxShadow:style.boxShadow,
        filter:style.filter
      }];
    }));
    const shell = root.querySelector('.pcs-shell');
    const frame = shell && getComputedStyle(shell, '::before');
    layers.frameDecoration = frame ? {
      contained:root.contains(shell),
      borderTopWidth:frame.borderTopWidth,
      borderBottomWidth:frame.borderBottomWidth,
      borderTopColor:frame.borderTopColor,
      borderBottomColor:frame.borderBottomColor,
      boxShadow:frame.boxShadow
    } : null;
    return layers;
  });
  const waitForStableStripStyles = async () => {
    await expect.poll(() => strip.evaluate(root => root.getAnimations({ subtree:true })
      .filter(animation => animation.playState === 'running' || animation.playState === 'pending').length))
      .toBe(0);
  };

  await opacity.focus();
  await page.keyboard.press('Home');
  await expect(opacity).toHaveValue('0');
  await expect(strip).toHaveCSS('opacity', '0');
  await expect(strip.locator('[data-pcs-module="appearance"]')).toBeEnabled();
  await clickControlStripModule(page, 'appearance');
  await expect(panel).toBeVisible();
  await clickControlStripModule(page, 'sound');
  await expect(panel.locator('[data-pcs-volume="master"]')).toBeEnabled();

  await opacity.focus();
  await page.keyboard.press('End');
  await expect(opacity).toHaveValue('100');
  await expect(strip).toHaveCSS('opacity', '1');
  await waitForStableStripStyles();
  const opaqueLayers = await readStripLayers();
  for(const [name, layer] of Object.entries(opaqueLayers)) {
    expect(layer, `${name} remains inside the strip compositing root`).not.toBeNull();
    expect(layer.contained, `${name} belongs to the strip compositing root`).toBe(true);
  }

  await page.keyboard.press('Home');
  for(let step = 0; step < 50; step++) await page.keyboard.press('ArrowRight');
  await expect(opacity).toHaveValue('50');
  await expect(strip).toHaveCSS('opacity', '0.5');
  await waitForStableStripStyles();
  const halfOpacityLayers = await readStripLayers();
  expect(halfOpacityLayers).toEqual(opaqueLayers);
  await expect(strip.locator('[data-pcs-module="appearance"]')).toBeEnabled();
  await expect(panel.locator('[data-pcs-volume="master"]')).toBeEnabled();
  const platinumProfile = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')).blissos);
  expect(platinumProfile).toMatchObject({ dockSize:100, dockOpacity:50, platinumControlStripWidth:360 });

  await page.reload({ waitUntil:'domcontentloaded' });
  // Re-enter the persisted profile without re-seeding the values this test just changed.
  await enterSavedSystemLogin(page, 'blissos');
  await expectCssNumberWithin(strip, 'height', 48.125);
  await expect(strip).toHaveCSS('opacity', '0.5');
  const reloadedProfile = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')).blissos);
  expect(reloadedProfile).toMatchObject({ dockSize:100, dockOpacity:50, platinumControlStripWidth:360 });

  const settingsAfterReload = await openControlStripSettings();
  await expect(settingsAfterReload.locator('#settingsDockSize')).toHaveValue('100');
  await expect(settingsAfterReload.locator('#settingsDockOpacity')).toHaveValue('50');
  await openSettingsSection(settingsAfterReload, 'system');
  await settingsAfterReload.locator('#settingsOsTheme [data-set-os-theme="blissaqua"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(strip).toBeHidden();
  await expect(page.locator('#blissosDock')).toBeVisible();
  await openSettingsSection(settingsAfterReload, 'dock');
  await expect(settingsAfterReload.locator('#settingsPanel_dock strong')).toHaveText('Dock');
  await expect(settingsAfterReload.locator('#settingsPanel_dock [data-dock-slider="magnification"]')).toBeVisible();
  await expect(settingsAfterReload.locator('#settingsPanel_dock [data-dock-toggle="magnification"]')).toBeVisible();
  await expect(settingsAfterReload.locator('#settingsPanel_dock [data-dock-toggle="autohide"]')).toBeVisible();
  const profiles = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles')));
  expect(profiles.blissaqua).toMatchObject({ dockSize:73, dockOpacity:100 });
});

test('U.5.1-C-R3 Control Strip uses the 48px reference, retains Settings Size/Opacity, and remains reachable on narrow screens', async ({ page })=>{
  test.setTimeout(35_000);
  await page.context().addInitScript(()=>{
    localStorage.setItem('bliss98_user', 'U5 Disposable Review');
    localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
      version:1, id:'local-u51-c-r1-control-strip', displayName:'U5 Disposable Review',
      profilePictureId:null, installationComplete:true,
    }));
    localStorage.setItem('bliss98_os_theme', 'blissos');
    localStorage.setItem('bliss98_os_profiles', JSON.stringify({
      bliss98:{},
      blissos:{ darkMode:false, blissosDarkMode:false, blissosAqua:false, dockSize:58, dockOpacity:100, platinumControlStripWidth:360 },
      blissaqua:{},
    }));
  });
  await blockExternalTraffic(page);
  await page.setViewportSize({ width:1280, height:800 });
  await page.goto('/', { waitUntil:'domcontentloaded' });
  await expect(page.locator('#systemLogin')).toBeVisible();
  await page.locator('#systemLoginProfile').click();
  await expect(page.locator('#blissosMenubar')).toBeVisible();
  const gamesIcon=page.locator('#iconGrid .icon[data-app-id="games"] img');
  await expect(gamesIcon).toHaveAttribute('src', /assets\/themes\/blissos\/icons\/games\.png/);
  await expect.poll(()=>gamesIcon.evaluate(image=>image.complete && image.naturalWidth>0)).toBe(true);
  const strip=page.locator('#platinumControlStrip');
  const modules=await page.evaluate(()=>window.BlissPlatinumControlStrip.modules);
  expect(modules).toEqual(['appearance','display','desktop-pictures','monitor-colors','control-panels','music','sound']);
  await expect(strip).toHaveCSS('zoom','1.24675');
  let bounds=await strip.boundingBox();
  expect(bounds.height).toBeCloseTo(48,0)
  await expect(strip).toHaveCSS('left','0px');
  const desktopBounds=await page.locator('#desktop').boundingBox();
  expect(bounds.x).toBeCloseTo(desktopBounds.x,0);
  expect(bounds.y+bounds.height).toBeCloseTo(desktopBounds.y+desktopBounds.height,0);
  await capture(page,'U5.1-C-R3-Control-Strip-48px.png');

  await clickControlStripModule(page,'control-panels');
  const panel=page.locator('#pcsModulePanel');
  await expect(panel).toBeVisible();
  await panel.locator('[data-pcs-settings-tab="system"]').click();
  const settings=page.locator('#windows #win_settings');
  await expect(settings).toBeVisible();
  const openSection=async id=>{
    const tile=settings.locator(`[data-settings-open="${id}"]`);
    if(await tile.isVisible()){
      await tile.click();
      return;
    }
    const tab=settings.locator(`.settings-tabs [data-tab="${id}"]`);
    if(await tab.isVisible()){
      await tab.click();
      return;
    }
    const back=settings.locator('[data-settings-nav="back"]');
    if(await back.isVisible()){
      await back.click();
      await expect(tile).toBeVisible();
      await tile.click();
      return;
    }
    const showAll=settings.locator('[data-settings-show-all="1"]');
    if(await showAll.isVisible()){
      await showAll.click();
      await tile.click();
      return;
    }
    throw new Error(`Settings section is unavailable: ${id}`);
  };
  await openSection('dock');
  const size=settings.locator('#settingsDockSize');
  const opacity=settings.locator('#settingsDockOpacity');
  await expect(size).toHaveValue('58');
  await expect(opacity).toHaveValue('100');

  await size.focus();
  await page.keyboard.press('End');
  await expect(size).toHaveValue('100');
  await expect.poll(async()=> (await strip.boundingBox()).height).toBeCloseTo(60,0);
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(size).toHaveValue('58');
  await expect.poll(async()=> (await strip.boundingBox()).height).toBeCloseTo(48,0);

  await opacity.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await expect(opacity).toHaveValue('50');
  await expect(strip).toHaveCSS('opacity','0.5');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_os_profiles')).blissos);
  expect(saved).toMatchObject({ dockSize:58, dockOpacity:50 });

  await settings.locator('[data-action="close"]').click();
  await expect(settings).toBeHidden();
  await page.setViewportSize({ width:390,height:844 });
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  bounds=await strip.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(-0.5);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(390.5);
  const sound=strip.locator('[data-pcs-module="sound"]');
  const moduleViewport=strip.locator('.pcs-module-viewport');
  const next=strip.locator('[data-pcs-action="next"]');
  const moduleViewportHandle=await moduleViewport.elementHandle();
  const isSoundFullyAvailable=()=>sound.evaluate((element, viewport)=>{
    const item=element.getBoundingClientRect();
    const view=viewport.getBoundingClientRect();
    return item.left>=view.left-1 && item.right<=view.right+1;
  }, moduleViewportHandle);
  if(!(await isSoundFullyAvailable())){
    await expect(next).toBeEnabled();
    await next.click({ timeout:5000 });
    await expect.poll(isSoundFullyAvailable,{ timeout:5000 }).toBe(true);
  }
  expect(await isSoundFullyAvailable()).toBe(true);
  const soundBounds=await sound.boundingBox();
  expect(soundBounds.x).toBeGreaterThanOrEqual(-0.5);
  expect(soundBounds.x+soundBounds.width).toBeLessThanOrEqual(390.5);
  await sound.click({ timeout:5000 });
  await expect(panel).toBeVisible({ timeout:5000 });
  const volume=await panel.boundingBox();
  expect(volume).not.toBeNull();
  expect(volume.x).toBeGreaterThanOrEqual(-0.5);
  expect(volume.x+volume.width).toBeLessThanOrEqual(390.5);
  expect(volume.y).toBeGreaterThanOrEqual(-0.5);
  expect(volume.y+volume.height).toBeLessThanOrEqual(844.5);
  expect(volume.height).toBeGreaterThan(92);
  expect(volume.height).toBeLessThan(95);
  expect(volume.width).toBeGreaterThan(68);
  expect(volume.width).toBeLessThan(72);
  await capture(page,'Platinum-Control-Strip-R3-48px-volume-narrow.png');
  await expect(panel.locator('[data-pcs-volume="master"]')).toBeEnabled();
});


test('U.5.1-C-R3 Control Strip Settings shortcut, Size/Opacity and Light/Dark captures', async ({ page })=>{
  test.setTimeout(60_000);
  await page.context().addInitScript(()=>{
    localStorage.setItem('bliss98_user', 'U5 Disposable Review');
    localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
      version:1, id:'local-u51-c-r2-control-strip-menu', displayName:'U5 Disposable Review',
      profilePictureId:null, installationComplete:true,
    }));
    localStorage.setItem('bliss98_os_theme', 'blissos');
    localStorage.setItem('bliss98_os_profiles', JSON.stringify({
      bliss98:{},
      blissos:{ darkMode:false, blissosDarkMode:false, blissosAqua:false, dockSize:58, dockOpacity:100, platinumControlStripWidth:360 },
      blissaqua:{},
    }));
  });
  await blockExternalTraffic(page);
  await page.setViewportSize({ width:1280,height:800 });
  await page.goto('/',{ waitUntil:'domcontentloaded' });
  await expect(page.locator('#systemLogin')).toBeVisible();
  await page.locator('#systemLoginProfile').click();
  await expect(page.locator('#blissosMenubar')).toBeVisible();
  const strip=page.locator('#platinumControlStrip');
  const bounds=await strip.boundingBox();
  expect(bounds.height).toBeCloseTo(48,0)

  await clickControlStripModule(page,'sound');
  await expect(page.locator('#pcsModulePanel')).toBeVisible();
  await capture(page,'U5.1-C-R3-Control-Strip-Light.png');
  await clickControlStripModule(page,'appearance');
  const panel=page.locator('#pcsModulePanel');
  await panel.locator('[data-pcs-theme-mode="dark"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode','dark');
  await clickControlStripModule(page,'sound');
  await capture(page,'U5.1-C-R3-Control-Strip-Dark.png');
  await clickControlStripModule(page,'appearance');
  await panel.locator('[data-pcs-theme-mode="light"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode','classic');

  await clickControlStripModule(page,'control-panels');
  expect(await panel.locator('[data-pcs-settings-tab]').evaluateAll(items=>items.map(item=>item.dataset.pcsSettingsTab)))
    .toEqual(['general','user','language','appearance','dock','system','sound','performance']);
  await panel.locator('[data-pcs-settings-tab="dock"]').click();
  const settings=page.locator('#windows #win_settings');
  await expect(settings).toBeVisible();
  await expect(settings.locator('.settings-tab[data-tab="dock"]')).toHaveAttribute('aria-selected','true');
  await expect(settings.locator('#settingsPanel_dock strong')).toHaveText('Control Strip');
  const size=settings.locator('#settingsDockSize');
  const opacity=settings.locator('#settingsDockOpacity');
  await expect(size).toBeVisible();
  await expect(opacity).toBeVisible();
  await size.focus();
  await page.keyboard.press('End');
  await expect(size).toHaveValue('100');
  await expect.poll(async()=> (await strip.boundingBox()).height).toBeCloseTo(60,0);
  await opacity.focus();
  await page.keyboard.press('End');
  for(let index=0; index<5; index++) await page.keyboard.press('PageDown');
  await expect(opacity).toHaveValue('50');
  await expect(strip).toHaveCSS('opacity','0.5');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_os_profiles')).blissos);
  expect(saved).toMatchObject({ dockSize:100, dockOpacity:50 });
});


for(const language of ['en','pt']){
  test('U.5.1-C-R3 Control Strip keeps volume compact and Monitor Colors labels complete ('+language+')', async ({ page, context })=>{
    await context.addInitScript(({language})=>{
      localStorage.setItem('bliss98_user','U5 Disposable Review');
      localStorage.setItem('bliss98_user_profile_v1',JSON.stringify({
        version:1,id:'local-u51-c-r3-colors-'+language,displayName:'U5 Disposable Review',
        profilePictureId:null,installationComplete:true,
      }));
      localStorage.setItem('bliss98_os_theme','blissos');
      localStorage.setItem('bliss98_os_profiles',JSON.stringify({
        bliss98:{},
        blissos:{darkMode:false,blissosDarkMode:false,dockSize:58,dockOpacity:100,platinumColorDepth:'gray4',platinumDithering:true},
        blissaqua:{},
      }));
      localStorage.setItem('bliss98_lang',language);
    },{language});
    await blockExternalTraffic(page);
    await page.setViewportSize({width:1280,height:800});
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('#systemLogin')).toBeVisible();
    await page.locator('#systemLoginProfile').click();
    await expect(page.locator('#blissosMenubar')).toBeVisible();
    const strip=page.locator('#platinumControlStrip');
    await expect(strip).toHaveCSS('zoom','1.24675');
    await expect.poll(async()=> (await strip.boundingBox()).height).toBeCloseTo(48,0);
    await capture(page,'U5.1-C-R3-Control-Strip-'+(language==='pt'?'PT':'EN')+'.png');
    await clickControlStripModule(page,'sound');
    const panel=page.locator('#pcsModulePanel');
    await expect(panel).toBeVisible();
    const volume=await panel.boundingBox();
    expect(volume.width).toBeGreaterThan(68); expect(volume.width).toBeLessThan(72);
    expect(volume.height).toBeGreaterThan(92); expect(volume.height).toBeLessThan(95);
    const slider=panel.locator('[data-pcs-volume="master"]');
    await expect(slider).toBeEnabled();
    const centers=await page.evaluate(()=>{
      const panel=document.querySelector('#pcsModulePanel').getBoundingClientRect();
      const track=document.querySelector('#pcsModulePanel .pui-volume-track').getBoundingClientRect();
      return {panel:panel.left+panel.width/2,track:track.left+track.width/2};
    });
    expect(Math.abs(centers.panel-centers.track)).toBeLessThan(1);
    await capture(page,'U5.1-C-R3-Volume-'+(language==='pt'?'PT':'EN')+'.png');
    await clickControlStripModule(page,'monitor-colors');
    await expect(panel.locator('.pcs-depth-item')).toHaveCount(9);
    const expected=language==='pt'?['Milhares de cores','Milh\u00f5es de cores']:['Thousands of Colors','Millions of Colors'];
    await expect(panel.locator('[data-pcs-depth="thousands"]')).toContainText(expected[0]);
    await expect(panel.locator('[data-pcs-depth="millions"]')).toContainText(expected[1]);
    const layout=await panel.evaluate(node=>{
      const box=node.getBoundingClientRect();
      const rows=Array.from(node.querySelectorAll('.pcs-depth-item, .pcs-dither-item')).map(row=>{
        const label=row.querySelector('span:last-child') || row; const r=row.getBoundingClientRect(), t=label.getBoundingClientRect();
        return {text:row.innerText.trim(),rowWidth:row.scrollWidth,clientWidth:row.clientWidth,labelWidth:label.scrollWidth,labelClientWidth:label.clientWidth,labelLeft:t.left,labelRight:t.right};
      });
      return {scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,left:box.left,right:box.right,rows};
    });
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.clientWidth+1);
    for(const row of layout.rows){
      expect(row.rowWidth,JSON.stringify(row)).toBeLessThanOrEqual(row.clientWidth+1);
      expect(row.labelWidth,JSON.stringify(row)).toBeLessThanOrEqual(row.labelClientWidth+1);
      expect(row.labelLeft).toBeGreaterThanOrEqual(layout.left-1);
      expect(row.labelRight).toBeLessThanOrEqual(layout.right+1);
    }
    await capture(page,'U5.1-C-R3-Monitor-Colors-'+(language==='pt'?'PT':'EN')+'.png');
  });
}
