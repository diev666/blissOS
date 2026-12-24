import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const CAPTURE_DIR = '/private/tmp/bliss-u4-i-settings-correction/captures';
const TEST_ORIGIN = 'http://127.0.0.1:4174';
const variants = [
  { system:'bliss98', dark:false },
  { system:'bliss98', dark:true },
  { system:'blissos', dark:false },
  { system:'blissos', dark:true },
  { system:'blissaqua', dark:false },
  { system:'blissaqua', dark:true },
];

await mkdir(CAPTURE_DIR, { recursive:true });

async function blockExternalTraffic(context){
  const origin = TEST_ORIGIN;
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

async function rect(element){
  return element.evaluate(node=>{
    const r=node.getBoundingClientRect();
    return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom };
  });
}

async function sampleWindowFrames(settings, count=8){
  return settings.evaluate((node, sampleCount)=>new Promise(resolve=>{
    const samples=[];
    const read=()=>{
      const r=node.getBoundingClientRect();
      samples.push({ x:r.x, y:r.y, width:r.width, height:r.height });
      if(samples.length >= sampleCount) resolve(samples);
      else requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  }), count);
}

async function waitForInitialWindowFit(settings){
  return settings.evaluate(node=>new Promise(resolve=>{
    let frames=0;
    let previous=null;
    const read=()=>{
      const r=node.getBoundingClientRect();
      const current={ x:r.x, y:r.y, width:r.width, height:r.height };
      const unchanged=previous && Object.keys(current).every(key=>Math.abs(current[key]-previous[key]) < 0.5);
      previous=current;
      frames+=1;
      if(frames>=32 && unchanged){ resolve(current); return; }
      requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  }));
}

async function waitForStableWindowGeometry(settings, stableFrames=4, maxFrames=120){
  return settings.evaluate((node, { stableCount, limit })=>new Promise((resolve, reject)=>{
    let frames=0;
    let stable=0;
    let previous=null;
    const read=()=>{
      const r=node.getBoundingClientRect();
      const current={ x:r.x, y:r.y, width:r.width, height:r.height };
      const unchanged=previous && Object.keys(current).every(key=>Math.abs(current[key]-previous[key]) < 0.5);
      stable=unchanged ? stable + 1 : 0;
      previous=current;
      frames+=1;
      if(stable>=stableCount){ resolve(current); return; }
      if(frames>=limit){ reject(new Error('Settings window geometry did not settle')); return; }
      requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  }), { stableCount:stableFrames, limit:maxFrames });
}

function expectStableGeometry(samples, expected, label){
  for(const sample of samples){
    expect(sample, label).toEqual(expected);
  }
}

for(const variant of variants){
  const label = `${variant.system} ${variant.dark ? 'Dark' : 'Light'}`;
  test(`Settings navigation and window geometry are stable in ${label}`, async ({ page, context })=>{
    await blockExternalTraffic(context);
    await page.setViewportSize({ width:1280, height:850 });
    await startInstalledSession(page, {
      system:variant.system,
      dark:variant.dark,
      language:'en',
      displayName:'Settings Correction Review',
      profileId:`u4-i-correction-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
    });
    const settings = await openSettings(page);
    await waitForInitialWindowFit(settings);
    const key = `${variant.system}-${variant.dark ? 'dark' : 'light'}`;

    if(variant.system === 'bliss98'){
      const tablist = settings.locator('.settings-navigation-kit.bliss98-ui .settings-tabs.b98-tabs');
      const tabs = tablist.locator('.settings-tab.b98-tab');
      const panels = settings.locator('.settings-panels');
      const active = tablist.locator('.settings-tab[aria-selected="true"]');
      const inactive = tablist.locator('.settings-tab:not([aria-selected="true"])').first();
      const beforePanel = await rect(panels);
      const beforeActive = await rect(active);
      const inactiveRect = await rect(inactive);
      expect(beforeActive.y).toBeLessThan(inactiveRect.y);
      expect(beforeActive.height).toBeGreaterThan(inactiveRect.height);
      expect(await active.evaluate(node=>getComputedStyle(node).backgroundColor))
        .toBe(await settings.locator('#settingsPanel_general').evaluate(node=>getComputedStyle(node).backgroundColor));

      await tabs.filter({ hasText:'Language' }).click();
      await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      const afterPanel = await rect(panels);
      expect(Math.abs(afterPanel.x-beforePanel.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(afterPanel.y-beforePanel.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(afterPanel.width-beforePanel.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(afterPanel.height-beforePanel.height)).toBeLessThanOrEqual(1);
      await settings.screenshot({ path:`${CAPTURE_DIR}/${key}-tabs.png` });
    } else {
      const toolbar = settings.locator('[data-settings-aqua-toolbar]');
      const row = toolbar.locator('.settings-kit-toolbar-row');
      const search = toolbar.locator('[data-settings-search]');
      const searchBox = toolbar.locator('.settings-kit-search');
      const allHomeItems = variant.system === 'blissos'
        ? await settings.locator('.settings-aqua-item').count()
        : 0;

      if(variant.system === 'blissaqua'){
        const back = toolbar.locator('[data-settings-nav="back"]');
        const forward = toolbar.locator('[data-settings-nav="forward"]');
        const showAll = toolbar.locator('[data-settings-show-all]');
        await expect(row).toBeVisible();
        const heights = await Promise.all([rect(back), rect(forward), rect(showAll)]);
        expect(heights[0].height).toBe(24);
        expect(heights[1].height).toBe(24);
        expect(heights[2].height).toBe(heights[0].height);
        expect(Math.abs(heights[0].y-heights[2].y)).toBeLessThanOrEqual(1);
        expect(Math.abs(heights[1].y-heights[2].y)).toBeLessThanOrEqual(1);
        const searchBounds = await rect(searchBox);
        const showBounds = await rect(showAll);
        expect(searchBounds.right).toBeGreaterThan(showBounds.right);
        expect(searchBounds.right).toBeLessThanOrEqual((await rect(toolbar)).right + 1);
      } else {
        await expect(row).toHaveClass(/pui-navigation-toolbar/);
        const controls = await row.locator(':scope > *').evaluateAll(nodes=>nodes.map(node=>{
          if(node.matches('.settings-aqua-nav')) return 'navigation';
          if(node.matches('[data-settings-nav]')) return 'navigation';
          if(node.matches('[data-settings-show-all]')) return 'home';
          if(node.matches('.settings-kit-search')) return 'search';
          if(node.matches('[data-settings-search-submit]')) return 'submit';
          return 'unknown';
        }));
        expect(controls).toEqual(['navigation', 'home', 'search', 'submit']);
        await expect(row.locator('.pui-nav-icon--home')).toBeVisible();
        await expect(search).not.toHaveAttribute('placeholder');
        expect(await search.evaluate(node=>node.classList.contains('pui-search'))).toBe(false);
        await expect(search.locator('xpath=..')).not.toHaveClass(/pui-search-wrap/);
        expect(await search.evaluate(node=>parseFloat(getComputedStyle(node).paddingLeft))).toBeLessThan(20);
        const searchBounds = await rect(searchBox);
        const homeBounds = await rect(row.locator('[data-settings-show-all]'));
        expect(searchBounds.x).toBeGreaterThanOrEqual(homeBounds.right);
        expect(searchBounds.right).toBeLessThanOrEqual((await rect(row.locator('[data-settings-search-submit]'))).x + 1);
      }

      await search.fill('Language');
      if(variant.system === 'blissos'){
        const visibleItems = await settings.locator('.settings-aqua-item:not(.hidden)').count();
        await expect(search).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(settings.locator('[data-settings-home]')).toBeVisible();
        expect(await settings.locator('.settings-aqua-item:not(.hidden)').count()).toBe(visibleItems);
        await row.locator('[data-settings-search-submit]').click();
      } else if(variant.system === 'blissaqua'){
        await page.keyboard.press('Enter');
      }
      await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      await toolbar.locator('[data-settings-nav="back"]').click();
      await expect(settings.locator('[data-settings-home]')).toBeVisible();
      await toolbar.locator('[data-settings-nav="forward"]').click();
      await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      if(variant.system === 'blissos'){
        await search.fill('General');
        await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
        await page.keyboard.press('Enter');
        await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
        await row.locator('[data-settings-search-submit]').click();
        await expect(settings.locator('#settingsPanel_general')).toHaveClass(/active/);
      }
      const geometryBeforeHomeClick = variant.system === 'blissos' ? await rect(settings) : null;
      await toolbar.locator('[data-settings-show-all]').click();
      await expect(settings.locator('[data-settings-home]')).toBeVisible();
      if(variant.system === 'blissos'){
        await expect(search).toHaveValue('');
        expect(await settings.locator('.settings-aqua-item:not(.hidden)').count()).toBe(allHomeItems);
        const expectedWindowRect = {
          x:geometryBeforeHomeClick.x, y:geometryBeforeHomeClick.y,
          width:geometryBeforeHomeClick.width, height:geometryBeforeHomeClick.height,
        };
        expectStableGeometry(await sampleWindowFrames(settings, 8), expectedWindowRect, `${label} Home changed the Settings window geometry`);
        await search.fill('Language');
        await toolbar.locator('[data-settings-show-all]').click();
        await expect(search).toHaveValue('');
        expect(await settings.locator('.settings-aqua-item:not(.hidden)').count()).toBe(allHomeItems);
        expectStableGeometry(await sampleWindowFrames(settings, 8), expectedWindowRect, `${label} Home from the filtered home screen changed the Settings window geometry`);
        await search.fill('Language');
        await row.locator('[data-settings-search-submit]').click();
        await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      } else {
        await search.fill('');
        await settings.locator('[data-settings-open="language"]').click();
      }

      if(variant.system === 'blissos') await search.fill('');
      const searchAfterNav = await rect(searchBox);
      expect(searchAfterNav.right).toBeLessThanOrEqual((await rect(toolbar)).right + 1);
      await settings.screenshot({ path:`${CAPTURE_DIR}/${key}-toolbar.png` });
    }

    const beforeLanguageChange = await rect(settings);
    await settings.locator('#settingsPanel_language [data-set-lang="pt"]').click();
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_lang'))).toBe('pt');
    await expect(settings.locator('#settingsPanel_language .settings-panel-header strong')).toHaveText('Idioma');
    expectStableGeometry(await sampleWindowFrames(settings, 20), {
      x:beforeLanguageChange.x, y:beforeLanguageChange.y,
      width:beforeLanguageChange.width, height:beforeLanguageChange.height,
    }, `${label} Settings changed geometry during Portuguese rebuild`);
    await settings.locator('#settingsPanel_language [data-set-lang="en"]').click();
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_lang'))).toBe('en');
    await expect(settings.locator('#settingsPanel_language .settings-panel-header strong')).toHaveText('Language');
    expectStableGeometry(await sampleWindowFrames(settings, 20), {
      x:beforeLanguageChange.x, y:beforeLanguageChange.y,
      width:beforeLanguageChange.width, height:beforeLanguageChange.height,
    }, `${label} Settings changed geometry during English rebuild`);

    // Resizing is a real pointer gesture; following navigation must not auto-fit the window.
    const resizeHandle = settings.locator('.resize');
    const handleBounds = await rect(resizeHandle);
    const beforeResize = await rect(settings);
    await page.mouse.move(handleBounds.right - 1, handleBounds.bottom - 1);
    await page.mouse.down();
    await page.mouse.move(handleBounds.right - 141, handleBounds.bottom - 101, { steps:4 });
    await page.mouse.up();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const manuallySized = await rect(settings);
    expect(manuallySized.width).toBeLessThan(beforeResize.width - 50);
    expect(manuallySized.height).toBeLessThan(beforeResize.height - 30);

    const currentNav = variant.system === 'bliss98'
      ? settings.locator('.settings-tab[data-tab="general"]')
      : settings.locator('[data-settings-show-all]');
    await currentNav.click();
    const afterNavigation = await rect(settings);
    expect(afterNavigation).toEqual(manuallySized);

    const maxButton = settings.locator('.wctl[data-action="max"]');
    await maxButton.click();
    await expect(settings).toHaveClass(/fit/);
    const maximized = await waitForStableWindowGeometry(settings);
    if(variant.system === 'bliss98') await settings.locator('.settings-tab[data-tab="language"]').click();
    else await settings.locator('[data-settings-open="language"]').click();
    expectStableGeometry(await sampleWindowFrames(settings), {
      x:maximized.x, y:maximized.y, width:maximized.width, height:maximized.height,
    }, `${label} maximized Settings changed geometry during internal navigation`);

    await maxButton.click();
    await expect(settings).not.toHaveClass(/fit/);
    if(variant.system === 'bliss98'){
      await expect(settings).toHaveClass(/genie-animating/);
      await expect(settings).not.toHaveClass(/genie-animating/);
    }
    const restored = await rect(settings);
    expect(Math.abs(restored.x-manuallySized.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(restored.y-manuallySized.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(restored.width-manuallySized.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(restored.height-manuallySized.height)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width:680, height:760 });
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    if(variant.system !== 'bliss98'){
      const toolbar = settings.locator('[data-settings-aqua-toolbar]');
      const row = toolbar.locator('.settings-kit-toolbar-row');
      const measured = await row.evaluate(node=>({ client:node.clientWidth, scroll:node.scrollWidth }));
      expect(measured.scroll).toBeLessThanOrEqual(measured.client + 1);
    }
  });
}
