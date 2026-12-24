import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { enterSavedSystemLogin, seedInstalledProfile, startInstalledSession } from './helpers/system-session.mjs';

const captureDir = process.env.BLISS_U2_CAPTURE_DIR;
const assets = {
  bliss98:'./assets/branding/logos/bliss98.png',
  bliss98Taskbar:'./assets/branding/logos/blisstaskbar.png',
  platinum:'./assets/branding/logos/blissplatinum.png',
  xLogo:'./assets/branding/logos/Bliss X Logo.png',
  xMetallicLogo:'./assets/branding/logos/bliss X metallic logo.png',
  xLight:'./assets/branding/logos/Bliss X top menu bar icon.png',
  xDark:'./assets/branding/logos/Bliss X rainbow logo.png',
  seeker:'./assets/themes/blissos/icons/seeker e blissOS application menu icon.png',
};

test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
});

async function login(page, system, dark = false) {
  await page.setViewportSize({ width:1280, height:800 });
  await startInstalledSession(page, { system, dark, displayName:'U2 Review' });
  await expect(page.locator('#blissosMenubar')).toBeVisible();
}

async function openAppFromSystemMenu(page, appId) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  const item = page.locator('#blissosAppleMenu [data-blissos-open-app="' + appId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function openSettingsTabFromSystemMenu(page, tabId) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  await page.locator('#blissosAppleMenu .has-submenu').first().hover();
  const item = page.locator('#blissosAppleMenu [data-blissos-settings-tab="' + tabId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function focusAppFromApplicationMenu(page, appId) {
  await page.locator('#blissosAppMenu').click();
  const item = page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="' + appId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function takeCapture(page, name) {
  if(!captureDir) return;
  await mkdir(captureDir, { recursive:true });
  await page.screenshot({ path:join(captureDir, name), animations:'disabled' });
}

async function takeMenuBarCapture(page, name) {
  if(!captureDir) return;
  await mkdir(captureDir, { recursive:true });
  await page.screenshot({
    path:join(captureDir, name),
    clip:{ x:0, y:0, width:1280, height:70 },
    animations:'disabled',
  });
}

async function toggleDarkFromSettings(page, dark) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  await page.locator('#blissosAppleMenu .has-submenu').first().hover();
  const appearanceEntry = page.locator('#blissosAppleMenu [data-blissos-settings-tab="appearance"]');
  await expect(appearanceEntry).toBeVisible();
  await appearanceEntry.click();
  const settings = page.locator('#windows #win_settings');
  await expect(settings).toBeVisible();
  const toggle = settings.locator('[data-toggle-blissos-darkmode]');
  await expect(toggle).toBeVisible();
  if(dark) await toggle.check();
  else await toggle.uncheck();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', dark ? 'dark' : 'classic');
}

test('Platinum branding and menu bar use the classic UI Kit surface in Light/Dark', async ({ page }) => {
  await login(page, 'blissos');
  const favicon = page.locator('link[rel="icon"]');
  await expect(favicon).toHaveAttribute('href', './assets/branding/favicons/bliss favicon.png');
  const brand = page.locator('#blissosMenubar .blissos-menu-brand img');
  await expect(brand).toHaveAttribute('src', assets.platinum);
  await expect.poll(() => brand.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.locator('#blissosMenubar')).toHaveClass(/platinum-ui/);

  const light = await page.locator('#blissosMenubar').evaluate(element => {
    const style = getComputedStyle(element);
    return {
      background:style.backgroundColor,
      filter:style.backdropFilter,
      shadow:style.boxShadow,
      height:style.height,
      boxHeight:element.getBoundingClientRect().height,
      ink:style.color,
    };
  });
  expect(light.background).not.toBe('rgba(0, 0, 0, 0)');
  expect(light.filter).toBe('none');
  expect(light.shadow).not.toContain('rgba(0, 0, 0, 0)');
  expect(light.height).toBe('30px');
  expect(light.boxHeight).toBeCloseTo(30, 0);
  await takeCapture(page, 'Platinum-Light.png');

  await toggleDarkFromSettings(page, true);
  await expect(brand).toHaveAttribute('src', assets.platinum);
  const dark = await page.locator('#blissosMenubar').evaluate(element => ({
    background:getComputedStyle(element).backgroundColor,
    color:getComputedStyle(element).color,
    height:getComputedStyle(element).height,
    boxHeight:element.getBoundingClientRect().height,
  }));
  expect(dark.background).not.toBe(light.background);
  expect(dark.height).toBe(light.height);
  expect(dark.boxHeight).toBeCloseTo(light.boxHeight, 3);
  await takeCapture(page, 'Platinum-Dark.png');
});

async function expectBelowBar(page, menu) {
  const menubar = page.locator('#blissosMenubar');
  await expect.poll(async () => {
    const [bar, bounds] = await Promise.all([menubar.boundingBox(), menu.boundingBox()]);
    return bounds ? Math.abs(bounds.y - (bar.y + bar.height)) : Infinity;
  }).toBeLessThan(0.1);
  const bar = await menubar.boundingBox();
  const bounds = await menu.boundingBox();
  const viewport = page.viewportSize();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
  return { bar, bounds };
}

for(const dark of [false, true]){
  const mode = dark ? 'Dark' : 'Light';
  test(`Platinum R1 menu surfaces, assets and positioning in ${mode}`, async ({ page }) => {
    await login(page, 'blissos', dark);
    const bar = page.locator('#blissosMenubar');
    const trigger = page.locator('#blissosAppMenu');
    const appMenu = page.locator('#blissosAppMenuDrop');
    const drop = page.locator('#blissosMenuDrop');
    const desktop = page.locator('#desktopArea');
    const file = bar.locator('[data-blissos-menu="file"]');
    const view = bar.locator('[data-blissos-menu="view"]');
    const player = page.locator('#windows #win_mediaplayer');
    const surface = dark ? 'rgb(59, 61, 65)' : 'rgb(221, 221, 221)';

    await expect(bar).toHaveCSS('height', '30px');
    await expect(file).toHaveCSS('font-size', '15px');
    await expect(file).toHaveCSS('font-weight', '700');
    await expect(file).toHaveCSS('padding-left', '10px');
    await expect(page.locator('#blissosClock')).toHaveCSS('font-weight', '700');
    const barBounds = await bar.boundingBox();
    expect(Math.abs((await desktop.boundingBox()).y - (barBounds.y + barBounds.height))).toBeLessThan(0.1);

    await trigger.click();
    await appMenu.locator('[data-blissos-appmenu-app="bliss"]').click();
    const seeker = trigger.locator('img');
    await expect(seeker).toHaveAttribute('src', assets.seeker);
    await expect.poll(() => seeker.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const icon = trigger.locator('.blissos-appmenu-icon');
    await expect(icon).toHaveCSS('width', '22px');
    await expect(seeker).toHaveCSS('width', '34px');
    await takeCapture(page, `Platinum-${mode}-Application-Closed.png`);

    await trigger.click();
    const edges = await expectBelowBar(page, appMenu);
    expect(Math.abs((edges.bounds.x + edges.bounds.width) - (edges.bar.x + edges.bar.width))).toBeLessThan(1);
    await expect(appMenu).toHaveCSS('background-color', surface);
    await expect(appMenu).toHaveCSS('border-top-style', 'solid');
    await expect(appMenu).toHaveCSS('border-radius', '0px');
    await expect(appMenu).not.toHaveCSS('box-shadow', 'none');
    await expect(trigger).toHaveCSS('background-color', 'rgb(57, 51, 154)');
    const actions = appMenu.locator('[data-blissos-appmenu-action]');
    await expect(actions).toHaveCount(3);
    await expect(actions.last()).toBeDisabled();
    await expect(actions.last()).toHaveCSS('height', '24px');
    await expect(appMenu.locator('[aria-current="true"] .menu-check')).toHaveText('✓');
    await expect(appMenu.locator('[role="separator"]')).toHaveCSS('border-bottom-width', '1px');
    await takeCapture(page, `Platinum-${mode}-Application-Open.png`);

    await page.keyboard.press('Escape');
    await player.locator('.titlebar').click();
    await file.click();
    await expectBelowBar(page, drop);
    await expect(drop).toHaveCSS('background-color', surface);
    await expect(file).toHaveCSS('background-color', 'rgb(57, 51, 154)');
    await expect(file).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(file).toHaveCSS('height', '28px');
    await takeCapture(page, `Platinum-${mode}-File.png`);
    const open = drop.locator('[data-menu-action="player:openTrack"]');
    await expect(open).toHaveCSS('height', '24px');
    await open.hover();
    await expect(open).toHaveCSS('background-color', 'rgb(57, 51, 154)');
    await expect(open).toHaveCSS('color', 'rgb(255, 255, 255)');
    await takeCapture(page, `Platinum-${mode}-File-Selected.png`);

    await view.click();
    const repeat = drop.locator('.has-sub').filter({ hasText:'Repeat' });
    await repeat.hover();
    const submenu = repeat.locator('.menu-sub');
    await expect(submenu).toBeVisible();
    await expect(submenu).toHaveCSS('background-color', surface);
    await expect(repeat.locator(':scope > .menu-right')).toHaveCSS('border-left-width', '6px');
    await takeCapture(page, `Platinum-${mode}-View-Repeat.png`);

    await page.setViewportSize({ width:390, height:560 });
    await expectBelowBar(page, drop);
    const subBounds = await submenu.boundingBox();
    expect(subBounds.x).toBeGreaterThanOrEqual(0);
    expect(subBounds.x + subBounds.width).toBeLessThanOrEqual(390);
    expect(subBounds.y + subBounds.height).toBeLessThanOrEqual(560);
    await submenu.locator('[data-menu-action]').first().hover();
    await expect(submenu).toBeVisible();
    await trigger.click();
    await expectBelowBar(page, appMenu);
    await takeCapture(page, `Platinum-${mode}-Application-Compact.png`);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width:1280, height:800 });
    await toggleDarkFromSettings(page, dark);
    const accent = page.locator('#win_settings [data-set-blissos-accent="yellow"]');
    await accent.click();
    await expect(page.locator('body')).toHaveAttribute('data-blissos-accent', 'yellow');
    await trigger.click();
    await expect(trigger).not.toHaveCSS('background-color', 'rgb(57, 51, 154)');
    await expect(trigger).toHaveCSS('color', 'rgb(255, 255, 255)');
  });
}

test('Bliss X menu identity switches between the approved Light/Dark assets live', async ({ page }) => {
  await login(page, 'blissaqua');
  const brandButton = page.locator('#blissosMenubar .blissos-menu-brand');
  const brand = brandButton.locator('img');
  await expect(brand).toHaveAttribute('src', assets.xLight);
  await expect.poll(() => brand.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  const lightBounds = await brandButton.boundingBox();
  const lightImageBounds = await brand.boundingBox();
  await takeCapture(page, 'Bliss-X-Light.png');

  await toggleDarkFromSettings(page, true);
  await expect(brand).toHaveAttribute('src', assets.xDark);
  await expect.poll(() => brand.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  const darkBounds = await brandButton.boundingBox();
  const darkImageBounds = await brand.boundingBox();
  expect(darkBounds).toEqual(lightBounds);
  expect(darkImageBounds).toEqual(lightImageBounds);
  await takeCapture(page, 'Bliss-X-Dark.png');
  await toggleDarkFromSettings(page, false);
  await expect(brand).toHaveAttribute('src', assets.xLight);
});

test('Media Player menu actions follow focus and localize in English and Portuguese', async ({ page }) => {
  await login(page, 'blissos');
  const player = page.locator('#windows #win_mediaplayer');
  await expect(player).toBeVisible();
  await player.locator('.titlebar').click();

  const topMenu = page.locator('#blissosMenubar');
  await topMenu.locator('[data-blissos-menu="file"]').click();
  const drop = page.locator('#blissosMenuDrop');
  await expect(drop.locator('[data-menu-action="player:openTrack"]')).toContainText('Open Track');
  await topMenu.locator('[data-blissos-menu="edit"]').click();
  await expect(drop.locator('[data-menu-action="player:selectAll"]')).toContainText('Select All');
  await topMenu.locator('[data-blissos-menu="view"]').click();
  await expect(drop.locator('[data-menu-action="player:toggleShuffle"]')).toContainText('Shuffle');
  await expect(drop.locator('.menu-item.has-sub')).toContainText('Repeat');
  await topMenu.locator('[data-blissos-menu="help"]').click();
  await expect(drop.locator('[data-menu-action="player:tips"]')).toContainText('Playback tips');

  await openSettingsTabFromSystemMenu(page, 'language');
  const settings = page.locator('#windows #win_settings');
  await settings.locator('[data-set-lang="pt"]').click();
  await focusAppFromApplicationMenu(page, 'mediaplayer');
  await topMenu.locator('[data-blissos-menu="view"]').click();
  await expect(topMenu.locator('[data-blissos-menu="file"]')).toHaveText('Arquivo');
  await expect(drop.locator('[data-menu-action="player:toggleShuffle"]')).toContainText('Aleatório');
  await expect(drop.locator('.menu-item.has-sub')).toContainText('Repetir');
});

test('Application Menu tracks the focused app and restores only windows hidden by its commands', async ({ page }) => {
  await login(page, 'blissos');
  const trigger = page.locator('#blissosAppMenu');
  const menu = page.locator('#blissosAppMenuDrop');
  await trigger.click();
  await expect(menu).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(menu.locator('[aria-current="true"]')).toHaveCount(1);
  await expect(page.locator(':focus')).toHaveAttribute('data-blissos-appmenu-action', 'hide-app');
  await page.keyboard.press('End');
  await expect(page.locator(':focus')).toHaveAttribute('data-blissos-appmenu-app', 'bliss');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();

  await trigger.click();
  const desktopEntry = menu.locator('[data-blissos-appmenu-app="bliss"]');
  await expect(desktopEntry).toContainText('Seeker');
  await desktopEntry.click();
  await expect(trigger.locator('#blissosAppMenuLabel')).toHaveText('Seeker');
  await expect(trigger.locator('#blissosAppMenuIcon img')).toHaveAttribute('src', assets.seeker);

  const player = page.locator('#windows #win_mediaplayer');
  const playerInstance = await player.elementHandle();
  const playerShade = player.locator('[data-action="shade"]:visible').first();
  await expect(player.locator('[data-action="min"]')).toHaveCount(0);
  await playerShade.click();
  await expect(player).toHaveClass(/\bpui-window-shaded\b/);
  await expect(player).toBeVisible();
  await openSettingsTabFromSystemMenu(page, 'general');
  const settings = page.locator('#windows #win_settings');
  const music = page.locator('#windows #win_music');
  await expect(settings).toBeVisible();
  await openAppFromSystemMenu(page, 'music');
  await expect(music).toBeVisible();
  await trigger.click();
  await menu.locator('[data-blissos-appmenu-action="hide-others"]').click();
  await expect(settings).toBeHidden();
  await expect(player).toBeHidden();
  await trigger.click();
  await expect(menu.locator('[data-blissos-appmenu-action="show-all"]')).toBeEnabled();
  await menu.locator('[data-blissos-appmenu-action="show-all"]').click();
  await expect(settings).toBeVisible();
  await expect(player).toBeVisible();
  await expect(player).toHaveClass(/\bpui-window-shaded\b/);
  await expect(page.locator('#windows #win_mediaplayer')).toHaveCount(1);

  await page.setViewportSize({ width:390, height:560 });
  await trigger.click();
  const bounds = await menu.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(391);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(561);
  await menu.locator('[data-blissos-appmenu-app="mediaplayer"]').click();
  await expect(player).toBeVisible();
  await expect(player).not.toHaveClass(/\bpui-window-shaded\b/);
  await expect(trigger.locator('#blissosAppMenuLabel')).toHaveText('BLISS Media Player');
  expect(await player.evaluate((window, original) => window === original, playerInstance)).toBe(true);
  await trigger.click();
  await menu.locator('[data-blissos-appmenu-action="hide-app"]').click();
  await expect(player).toBeHidden();
  await trigger.click();
  await menu.locator('[data-blissos-appmenu-action="show-all"]').click();
  await expect(player).toBeVisible();
  await page.setViewportSize({ width:1280, height:800 });
});

test.describe('compact touch viewport', () => {
  test.use({ hasTouch:true, isMobile:true });

  test('Platinum R1 keeps the system controls reachable by touch', async ({ page }) => {
    await login(page, 'blissos');
    await page.setViewportSize({ width:390, height:560 });
    const bar = page.locator('#blissosMenubar');
    await expect.poll(() => page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await expect(bar).toHaveCSS('height', '30px');
    await expect(page.locator('#desktopArea')).toHaveCSS('top', '30px');
    const file = bar.locator('[data-blissos-menu="file"]');
    await file.tap();
    await expectBelowBar(page, page.locator('#blissosMenuDrop'));
    const appMenu = page.locator('#blissosAppMenu');
    await appMenu.tap();
    await expect(appMenu).toHaveAttribute('aria-expanded', 'true');
    await expectBelowBar(page, page.locator('#blissosAppMenuDrop'));
  });
});

test('U.2 R2 keeps menu contents centered and selection flush with the bar top', async ({ page }) => {
  await login(page, 'blissos');
  const bar = page.locator('#blissosMenubar');
  const appMenu = page.locator('#blissosAppMenu');
  const appMenuDrop = page.locator('#blissosAppMenuDrop');
  const brand = bar.locator('.blissos-menu-brand');
  const edit = bar.locator('[data-blissos-menu="edit"]');
  const special = bar.locator('[data-blissos-menu="special"]');

  async function activateDesktopMenu() {
    await appMenu.click();
    await appMenuDrop.locator('[data-blissos-appmenu-app="bliss"]').click();
    await expect(special).toBeVisible();
  }

  async function expectVerticalCenters() {
    const report = await page.evaluate(() => {
      const bar = document.querySelector('#blissosMenubar');
      const bounds = bar.getBoundingClientRect();
      const center = (bounds.top + bounds.bottom) / 2;
      const selectors = [
        ['BLISS logo', '.blissos-menu-brand img'],
        ['File', '[data-blissos-menu="file"]'],
        ['Edit', '[data-blissos-menu="edit"]'],
        ['View', '[data-blissos-menu="view"]'],
        ['Special', '[data-blissos-menu="special"]'],
        ['Help', '[data-blissos-menu="help"]'],
        ['Clock', '#blissosClock'],
        ['Separator', '.blissos-menu-sep'],
        ['Application icon', '#blissosAppMenuIcon'],
        ['Application name', '#blissosAppMenuLabel'],
      ];
      return {
        top:bounds.top,
        leftScrollportTop:document.querySelector('.blissos-menu-left').getBoundingClientRect().top,
        height:bounds.height,
        cssHeight:parseFloat(getComputedStyle(bar).height),
        elements:selectors.map(([name, selector]) => {
          const element = document.querySelector(selector);
          const rect = element.getBoundingClientRect();
          const visible = !!(rect.width && rect.height && getComputedStyle(element).visibility !== 'hidden');
          return { name, visible, center:visible ? (rect.top + rect.bottom) / 2 : null, barCenter:center };
        }),
      };
    });
    expect(report.cssHeight).toBe(30);
    expect(report.height).toBeCloseTo(29.6, 0);
    expect(Math.abs(report.leftScrollportTop - report.top)).toBeLessThan(0.02);
    for(const item of report.elements){
      expect(item.visible, `${item.name} must be visible for the alignment check`).toBe(true);
      expect(Math.abs(item.center - item.barCenter), `${item.name} vertical center`).toBeLessThan(0.25);
    }
  }

  async function expectSelectionCoversTopBorder(locator, expectedColor) {
    const geometry = await locator.evaluate(element => {
      const bar = document.querySelector('#blissosMenubar');
      const barRect = bar.getBoundingClientRect();
      const itemRect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const barStyle = getComputedStyle(bar);
      return {
        topGap:itemRect.top - barRect.top,
        bottomGap:barRect.bottom - itemRect.bottom,
        scale:barRect.height / parseFloat(barStyle.height),
        topBorder:parseFloat(barStyle.borderTopWidth),
        bottomBorder:parseFloat(barStyle.borderBottomWidth),
        background:style.backgroundColor,
        color:style.color,
        shadow:style.boxShadow,
      };
    });
    expect(geometry.topGap).toBeCloseTo(geometry.topBorder * geometry.scale, 2);
    expect(geometry.bottomGap).toBeCloseTo(geometry.bottomBorder * geometry.scale, 2);
    expect(geometry.background).toBe(expectedColor);
    expect(geometry.color).toBe('rgb(255, 255, 255)');
    expect(geometry.shadow).toContain(`${expectedColor} 0px -1px 0px`);
  }

  await page.locator('#windows #win_mediaplayer .titlebar').click();
  await activateDesktopMenu();
  await expectVerticalCenters();
  await edit.hover();
  await expectSelectionCoversTopBorder(edit, 'rgb(57, 51, 154)');
  await takeCapture(page, 'U2-R2-Light-Edit-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Light-Edit-Selected-Bar.png');
  await brand.click();
  await expectSelectionCoversTopBorder(brand, 'rgb(57, 51, 154)');
  await takeCapture(page, 'U2-R2-Light-Brand-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Light-Brand-Selected-Bar.png');
  await page.keyboard.press('Escape');
  await appMenu.click();
  await expectSelectionCoversTopBorder(appMenu, 'rgb(57, 51, 154)');
  await takeCapture(page, 'U2-R2-Light-Application-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Light-Application-Selected-Bar.png');
  await page.keyboard.press('Escape');

  await toggleDarkFromSettings(page, true);
  await activateDesktopMenu();
  await expectVerticalCenters();
  await edit.hover();
  await expectSelectionCoversTopBorder(edit, 'rgb(57, 51, 154)');
  await takeCapture(page, 'U2-R2-Dark-Edit-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Dark-Edit-Selected-Bar.png');
  await brand.click();
  await expectSelectionCoversTopBorder(brand, 'rgb(57, 51, 154)');
  await takeCapture(page, 'U2-R2-Dark-Brand-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Dark-Brand-Selected-Bar.png');
  await page.keyboard.press('Escape');
  await appMenu.click();
  await expectSelectionCoversTopBorder(appMenu, 'rgb(57, 51, 154)');
  await takeCapture(page, 'U2-R2-Dark-Application-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Dark-Application-Selected-Bar.png');
  await page.keyboard.press('Escape');

  await openSettingsTabFromSystemMenu(page, 'appearance');
  await page.locator('#windows #win_settings [data-set-blissos-accent="yellow"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-accent', 'yellow');
  await activateDesktopMenu();
  await edit.hover();
  const accentSelection = await edit.evaluate(element => getComputedStyle(element).backgroundColor);
  expect(accentSelection).not.toBe('rgb(57, 51, 154)');
  await expectSelectionCoversTopBorder(edit, accentSelection);
  await takeCapture(page, 'U2-R2-Dark-Accent-Selected.png');
  await takeMenuBarCapture(page, 'U2-R2-Dark-Accent-Selected-Bar.png');
});

test('Bliss98 boot, menu and Start load the canonical identity asset', async ({ page }) => {
  await seedInstalledProfile(page.context(), { system:'bliss98', displayName:'Branding Validation' });
  await page.goto('/');
  const boot = page.locator('.boot-logo');
  await expect(boot).toHaveAttribute('src', assets.bliss98);
  await expect.poll(() => boot.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await enterSavedSystemLogin(page, 'bliss98');
  const menu = page.locator('#blissosMenubar .blissos-menu-brand img');
  const start = page.locator('#startBtn img[data-bliss-identity="bliss98-start"]');
  await expect(menu).toHaveAttribute('src', assets.bliss98);
  await expect.poll(() => menu.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(start).toHaveAttribute('src', assets.bliss98Taskbar);
  await expect.poll(() => start.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  const otherXLogos=await page.evaluate(async paths => Promise.all(paths.map(async src => {
    const image=new Image();
    image.src=src;
    await image.decode();
    return {src:image.getAttribute('src'),loaded:image.complete&&image.naturalWidth>0};
  })), [assets.xLogo,assets.xMetallicLogo]);
  expect(otherXLogos).toEqual([
    {src:assets.xLogo,loaded:true},
    {src:assets.xMetallicLogo,loaded:true},
  ]);
});
