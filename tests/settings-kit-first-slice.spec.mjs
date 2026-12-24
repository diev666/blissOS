import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const CAPTURE_DIR = process.env.BLISS_SETTINGS_KIT_CAPTURE_DIR || '/private/tmp/bliss-u4-i-settings-first-slice/after';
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

for(const variant of variants){
  const label = `${variant.system} ${variant.dark ? 'Dark' : 'Light'}`;
  test(`Settings first slice uses canonical navigation and Language controls in ${label}`, async ({ page, context, baseURL })=>{
    await blockExternalTraffic(context, baseURL);
    await page.setViewportSize({ width:1280, height:850 });
    await startInstalledSession(page, {
      system:variant.system,
      dark:variant.dark,
      language:'en',
      displayName:'Settings Slice Review',
      profileId:`u4-i-settings-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
    });

    if(variant.system === 'bliss98'){
      await expect(page.locator('body')).toHaveAttribute('data-theme', 'bliss98');
      expect(await page.locator('body').evaluate(body=>body.classList.contains('dark'))).toBe(variant.dark);
    } else {
      await expect(page.locator('body')).toHaveAttribute('data-theme', 'blissos');
      await expect(page.locator('body')).toHaveAttribute('data-blissos-style', variant.system === 'blissaqua' ? 'aqua' : 'classic');
      await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', variant.dark ? 'dark' : 'classic');
    }

    const settings = await openSettings(page);
    const preferenceSnapshot = await page.evaluate(()=>({
      theme:localStorage.getItem('bliss98_os_theme'),
      profiles:localStorage.getItem('bliss98_os_profiles'),
      profileId:window.BlissUserProfile?.get?.().id || null,
      userFormClass:document.querySelector('[data-user-settings-form]')?.className || '',
      userName:document.querySelector('[data-user-name]')?.value || '',
    }));
    const key = `${variant.system}-${variant.dark ? 'dark' : 'light'}`;
    await settings.screenshot({ path:`${CAPTURE_DIR}/${key}-settings.png` });

    if(variant.system === 'bliss98'){
      const tablist = settings.locator('.settings-navigation-kit.bliss98-ui .settings-tabs.b98-tabs');
      await expect(tablist).toBeVisible();
      const tabs = tablist.locator('.settings-tab.b98-tab');
      expect(await tabs.count()).toBeGreaterThan(4);
      const activeTab = tablist.locator('.settings-tab[aria-selected="true"]');
      const tabIndex = await activeTab.evaluate(element=>Array.from(element.parentElement.children).indexOf(element));
      await activeTab.focus();
      await page.keyboard.press('ArrowRight');
      await expect(tabs.nth((tabIndex + 1) % await tabs.count())).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(tabs.nth((tabIndex + 1) % await tabs.count())).toHaveAttribute('aria-selected', 'true');
      await settings.locator('.settings-tab[data-tab="language"]').click();
    } else {
      const toolbar = settings.locator('[data-settings-aqua-toolbar]');
      await expect(toolbar).toBeVisible();
      if(variant.system === 'blissaqua'){
        await expect(toolbar.locator('.aqua-ui-back-forward')).toBeVisible();
        await expect(toolbar.locator('[data-settings-show-all].aqua-ui-bevel')).toBeVisible();
        await expect(toolbar.locator('.aqua-ui-search-field .search-glyph')).toBeVisible();
      } else {
        await expect(toolbar).toHaveClass(/pui-navigation-toolbar/);
        await expect(toolbar.locator('.pui-icon-button.pui-nav-button')).toHaveCount(2);
        await expect(toolbar.locator('.pui-search-wrap .pui-search-field')).toBeVisible();
      }
      const search = toolbar.locator('[data-settings-search]');
      await search.focus();
      await expect(search).toBeFocused();
      await search.fill('Language');
      await page.keyboard.press('Enter');
      await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      await expect(toolbar.locator('[data-settings-nav="back"]')).toBeEnabled();
      await toolbar.locator('[data-settings-nav="back"]').click();
      await expect(settings.locator('[data-settings-home]')).toBeVisible();
      await expect(toolbar.locator('[data-settings-nav="forward"]')).toBeEnabled();
      await toolbar.locator('[data-settings-nav="forward"]').click();
      await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      await toolbar.locator('[data-settings-show-all]').click();
      await expect(settings.locator('[data-settings-home]')).toBeVisible();
      await search.fill('');
      await settings.locator('[data-settings-open="language"]').click();
    }

    const languagePanel = settings.locator('#settingsPanel_language');
    await expect(languagePanel).toHaveClass(/active/);
    await expect(languagePanel.locator('.settings-language-actions')).toBeVisible();
    if(variant.system === 'bliss98'){
      await expect(languagePanel.locator('.settings-language-actions.bliss98-ui .b98-button')).toHaveCount(2);
    } else if(variant.system === 'blissaqua'){
      await expect(languagePanel.locator('.settings-language-actions .aqua-ui-bevel')).toHaveCount(2);
    } else {
      await expect(languagePanel.locator('.settings-language-actions.platinum-ui .pui-button.pui-bevel-button')).toHaveCount(2);
    }
    await settings.screenshot({ path:`${CAPTURE_DIR}/${key}-language.png` });

    const portugueseButton = languagePanel.locator('[data-set-lang="pt"]');
    await portugueseButton.focus();
    await expect(portugueseButton).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_lang'))).toBe('pt');
    await expect(languagePanel.locator('.settings-panel-header strong')).toHaveText('Idioma');
    await expect(languagePanel).toHaveClass(/active/);

    await page.reload();
    const login = page.locator('#systemLogin');
    await expect(login).toBeVisible();
    const entry = variant.system === 'bliss98' ? '#systemLoginEnter98'
      : variant.system === 'blissos' ? '#systemLoginProfile' : '#systemLoginEnterX';
    await page.locator(entry).click();
    await expect(page.locator('#desktop')).toBeVisible();
    const settingsAfterReload = await openSettings(page);
    if(variant.system === 'bliss98') await settingsAfterReload.locator('.settings-tab[data-tab="language"]').click();
    else await settingsAfterReload.locator('[data-settings-open="language"]').click();
    const languageAfterReload = settingsAfterReload.locator('#settingsPanel_language');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_lang'))).toBe('pt');
    await expect(languageAfterReload.locator('.settings-panel-header strong')).toHaveText('Idioma');
    await languageAfterReload.locator('[data-set-lang="en"]').focus();
    await page.keyboard.press('Enter');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_lang'))).toBe('en');

    const afterPreferences = await page.evaluate(()=>({
      theme:localStorage.getItem('bliss98_os_theme'),
      profiles:localStorage.getItem('bliss98_os_profiles'),
      profileId:window.BlissUserProfile?.get?.().id || null,
      userFormClass:document.querySelector('[data-user-settings-form]')?.className || '',
      userName:document.querySelector('[data-user-name]')?.value || '',
    }));
    expect(afterPreferences).toEqual(preferenceSnapshot);

    await page.setViewportSize({ width:390, height:844 });
    await expect(page.locator('#win_settings')).toBeVisible();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const narrowLayout = await settingsAfterReload.evaluate(element=>{
      const rect=element.getBoundingClientRect();
      const panel=element.querySelector('#settingsPanel_language');
      const controls=panel?.querySelector('.settings-language-actions');
      const bounds=controls?.getBoundingClientRect();
      return {
        viewportWidth:innerWidth,
        windowLeft:rect.left,
        windowRight:rect.right,
        controlsLeft:bounds?.left ?? null,
        controlsRight:bounds?.right ?? null,
      };
    });
    expect(narrowLayout.windowLeft).toBeGreaterThanOrEqual(-1);
    expect(narrowLayout.windowRight).toBeLessThanOrEqual(narrowLayout.viewportWidth + 1);
    expect(narrowLayout.controlsLeft).not.toBeNull();
    expect(narrowLayout.controlsRight).toBeLessThanOrEqual(narrowLayout.viewportWidth + 1);
  });
}
