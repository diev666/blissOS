import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession, enterSavedSystemLogin } from './helpers/system-session.mjs';

const CAPTURE_DIR = process.env.BLISS_SETTINGS_APPEARANCE_CAPTURE_DIR || '/private/tmp/bliss-u4-i-settings-appearance-second-slice';
const variants = [
  { system:'bliss98', dark:false },
  { system:'bliss98', dark:true },
  { system:'blissos', dark:false },
  { system:'blissos', dark:true },
  { system:'blissaqua', dark:false },
  { system:'blissaqua', dark:true },
];

await mkdir(CAPTURE_DIR, { recursive:true });

async function blockExternalTraffic(context, baseURL){
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route=>{
    try { return new URL(route.request().url()).origin === origin ? route.continue() : route.abort(); }
    catch { return route.abort(); }
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function openSettings(page){
  const icon = page.locator('#desktopArea .icon[data-app-id="settings"]');
  await expect(icon).toBeVisible();
  await icon.dblclick();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  return settings;
}

async function openAppearance(settings, system){
  if(system === 'bliss98' || system === 'blissos') await settings.locator('.settings-tab[data-tab="appearance"]').click();
  else await settings.locator('[data-settings-open="appearance"]').click();
  const panel = settings.locator('#settingsPanel_appearance');
  await expect(panel).toBeVisible();
  return panel;
}

for(const variant of variants){
  const label = `${variant.system} ${variant.dark ? 'Dark' : 'Light'}`;
  test(`Settings Appearance kit controls persist and remain contained in ${label}`, async ({ page, context, baseURL })=>{
    await blockExternalTraffic(context, baseURL);
    await page.setViewportSize({ width:1280, height:900 });
    await startInstalledSession(page, {
      system:variant.system,
      dark:variant.dark,
      language:'en',
      displayName:'Appearance Slice Review',
      profileId:`u4-i-appearance-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
    });

    const settings = await openSettings(page);
    const panel = await openAppearance(settings, variant.system);
    await expect(panel.locator('.settings-panel-header')).toBeVisible();
    await panel.locator('.settings-panel-header').click();
    const suffix = `${variant.system}-${variant.dark ? 'dark' : 'light'}`;
    await settings.screenshot({ path:`${CAPTURE_DIR}/${suffix}-appearance.png` });
    if(variant.system === 'bliss98'){
      const selectedTab = settings.locator('.settings-tab[data-tab="appearance"]');
      await expect(settings.locator('.settings-tabs.b98-tabs')).toHaveCount(1);
      await expect(settings.locator('.settings-panels.b98-scroll-region')).toHaveCount(1);
      await expect(selectedTab).toHaveClass(/b98-tab/);
      const tabSurface = await selectedTab.evaluate(element=>({
        bottomBorder:getComputedStyle(element).borderBottomWidth,
        bottom:getComputedStyle(element).borderBottomColor,
        panelTop:getComputedStyle(element.closest('.settings-navigation-kit').querySelector('.settings-panel.active')).borderTopWidth,
        panelBackground:getComputedStyle(element.closest('.settings-navigation-kit').querySelector('.settings-panel.active')).backgroundColor,
      }));
      expect(tabSurface.bottomBorder).toBe('0px');
      expect(tabSurface.panelTop).toBe('0px');
      expect(tabSurface.panelBackground).toBe(variant.dark ? 'rgb(48, 48, 48)' : 'rgb(192, 192, 192)');
      const systemSurface = await settings.evaluate(element=>getComputedStyle(element.querySelector('.content')).backgroundColor);
      expect(systemSurface).toBe(variant.dark ? 'rgb(31, 31, 31)' : 'rgb(192, 192, 192)');
    } else if(variant.system === 'blissos'){
      await expect(settings.locator('.settings-tabs.pui-tablist')).toHaveCount(1);
      await expect(settings.locator('.settings-aqua-toolbar, [data-settings-aqua-toolbar], [data-settings-home]')).toHaveCount(0);
      await expect(settings.locator('.settings-panels.pui-scrollbox')).toHaveCount(1);
      await expect(settings.locator('.pui-scroll-region[data-pui-bars="vertical"]')).toHaveCount(1);
      const platinumTablist = settings.locator('.settings-tabs.pui-tablist');
      const tabWidths = await platinumTablist.locator('.pui-tab').evaluateAll(nodes=>nodes.map(node=>({ width:node.clientWidth, scrollWidth:node.scrollWidth })));
      expect(tabWidths.every(item=>item.width + 1 >= item.scrollWidth)).toBe(true);
      const finalTab = settings.locator('.settings-tab[data-tab="performance"]');
      await finalTab.focus();
      const finalTabVisible = await finalTab.evaluate(tab=>{
        const list=tab.closest('.settings-tabs.pui-tablist');
        const listRect=list.getBoundingClientRect();
        const tabRect=tab.getBoundingClientRect();
        return document.activeElement === tab && tabRect.left >= listRect.left - 1 && tabRect.right <= listRect.right + 1;
      });
      expect(finalTabVisible).toBe(true);
      const platinumPalette = await settings.evaluate(element=>({
        outer:getComputedStyle(element.querySelector('.pui-settings')).backgroundColor,
        selected:getComputedStyle(element.querySelector('.settings-tab[aria-selected="true"]'), '::after').backgroundColor,
        inactive:getComputedStyle(element.querySelector('.settings-tab[aria-selected="false"]'), '::after').backgroundColor,
        panel:getComputedStyle(element.querySelector('.settings-panel.active')).backgroundColor,
      }));
      if(!variant.dark){
        expect(platinumPalette.outer).toBe('rgb(221, 221, 221)');
        expect(platinumPalette.selected).toBe('rgb(238, 238, 238)');
        expect(platinumPalette.inactive).toBe('rgb(204, 204, 204)');
        expect(platinumPalette.panel).toBe('rgb(238, 238, 238)');
      }
    } else {
      await expect(settings.locator('[data-settings-aqua-toolbar]')).toHaveCount(1);
      await expect(settings.locator('.settings-panels.aqua-ui-scroll-vertical.aqua-ui-settings-scroll')).toHaveCount(1);
      const toolbar = settings.locator('[data-settings-aqua-toolbar]');
      const navMetrics = await toolbar.evaluate(element=>{
        const back = element.querySelector('[data-settings-nav="back"]');
        const showAll = element.querySelector('[data-settings-show-all]');
        const search = element.querySelector('[data-settings-search]')?.closest('label');
        const rect = node=>{ const box=node.getBoundingClientRect(); return {left:box.left,right:box.right,height:box.height}; };
        return {back:rect(back),showAll:rect(showAll),search:rect(search)};
      });
      expect(navMetrics.showAll.height).toBe(navMetrics.back.height);
      expect(navMetrics.search.right).toBeGreaterThan(navMetrics.showAll.right);
    }
    const geometryBeforePreferences = await settings.evaluate(element=>{
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    });
    await expect(panel.locator('.wallpaper-card[aria-pressed="true"]')).toHaveCount(1);

    const expectedButtonClass = variant.system === 'bliss98' ? 'b98-button'
      : variant.system === 'blissaqua' ? 'aqua-ui-bevel' : 'pui-button';
    const wallpaperModes = panel.locator('[data-set-wallpaper-mode]');
    const wallpaperNav = panel.locator('[data-wallpaper-nav]');
    await expect(wallpaperModes).toHaveCount(3);
    await expect(wallpaperNav).toHaveCount(2);
    await expect(wallpaperModes.first()).toHaveClass(new RegExp(expectedButtonClass));
    const expectedNavClass = variant.system === 'bliss98' ? /b98-icon-button/
      : variant.system === 'blissaqua' ? /aqua-ui-bevel/ : /pui-nav-button/;
    await expect(wallpaperNav.first()).toHaveClass(expectedNavClass);
    await expect(panel.locator('[data-set-wallpaper-mode][aria-pressed="true"]')).toHaveCount(1);

    // Keyboard activation must use the same real preference handler as a pointer click.
    const blurMode = panel.locator('[data-set-wallpaper-mode="blur"]');
    await blurMode.focus();
    await expect(blurMode).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(blurMode).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_wallpaper_mode'))).toBe('blur');

    let preferenceKey = '';
    let preferenceValue = '';
    if(variant.system === 'bliss98'){
      const root = panel;
      await expect(root).toHaveClass(/bliss98-ui/);
      await expect(root.locator('.theme-thumb[aria-pressed="true"]')).toHaveCount(1);
      const accent = panel.locator('[data-set-bliss98-accent="teal"]');
      await expect(accent).toHaveClass(/b98-button/);
      await accent.focus();
      await page.keyboard.press('Enter');
      await expect(accent).toHaveAttribute('aria-pressed', 'true');
      preferenceKey = 'bliss98_bliss98_accent';
      preferenceValue = 'teal';

      const titleColor = panel.locator('[data-set-titlebar="graphite"]');
      await titleColor.click();
      await expect(titleColor).toHaveAttribute('aria-pressed', 'true');
      const darkButton = panel.locator(`[data-set-darkmode="${variant.dark ? 'off' : 'on'}"]`);
      await expect(darkButton).toHaveClass(/b98-button/);
      await darkButton.click();
      if(variant.dark) await expect(page.locator('body')).not.toHaveClass(/dark/);
      else await expect(page.locator('body')).toHaveClass(/dark/);
      await panel.locator(`[data-set-darkmode="${variant.dark ? 'on' : 'off'}"]`).click();
    } else {
      await expect(panel.locator('[data-set-blissos-accent]')).toHaveCount(11);
      const accent = panel.locator('[data-set-blissos-accent="purple"]');
      await expect(accent).toHaveClass(new RegExp(expectedButtonClass));
      await accent.focus();
      await page.keyboard.press('Enter');
      await expect(accent).toHaveAttribute('aria-pressed', 'true');
      preferenceKey = 'bliss98_blissos_accent';
      preferenceValue = 'purple';

      const darkMode = panel.locator('[data-toggle-blissos-darkmode]');
      await expect(darkMode).toHaveClass(variant.system === 'blissaqua' ? /aqua-ui-checkbox/ : /pui-checkbox/);
      await darkMode.setChecked(!variant.dark);
      await expect(darkMode).toBeChecked({ checked:!variant.dark });
      await darkMode.setChecked(variant.dark);
    }

    await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key), preferenceKey)).toBe(preferenceValue);
    const geometryAfterPreferences = await settings.evaluate(element=>{
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    });
    expect(geometryAfterPreferences).toEqual(geometryBeforePreferences);

    await page.setViewportSize({ width:390, height:844 });
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const narrowBounds = await settings.evaluate(element=>{
      const rect=element.getBoundingClientRect();
      return { left:rect.left, right:rect.right, width:rect.width, viewport:innerWidth };
    });
    expect(narrowBounds.left).toBeGreaterThanOrEqual(-1);
    expect(narrowBounds.right).toBeLessThanOrEqual(narrowBounds.viewport + 1);

    await page.reload();
    await enterSavedSystemLogin(page, variant.system);
    const settingsAfterReload = await openSettings(page);
    const panelAfterReload = await openAppearance(settingsAfterReload, variant.system);
    await expect(panelAfterReload.locator('[data-set-wallpaper-mode="blur"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(panelAfterReload.locator('.wallpaper-card[aria-pressed="true"]')).toHaveCount(1);
    await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key), preferenceKey)).toBe(preferenceValue);
    if(variant.system === 'bliss98'){
      await expect(panelAfterReload.locator('[data-set-bliss98-accent="teal"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(panelAfterReload.locator('[data-set-titlebar="graphite"]')).toHaveAttribute('aria-pressed', 'true');
    } else {
      await expect(panelAfterReload.locator('[data-set-blissos-accent="purple"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(panelAfterReload.locator('[data-toggle-blissos-darkmode]')).toBeChecked({ checked:variant.dark });
    }
  });
}
