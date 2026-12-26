import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const origin = 'http://127.0.0.1:4174';
const captureDir = process.env.BLISS_SETTINGS_FULL_WINDOW_CAPTURE_DIR
  || '/Users/dieverson/.codex/visualizations/2026/12/15/01a27b01-5bdb-7612-be0a-2bf19a89b7fd/BLISS-U4-I-Settings-Full-Window';
const variants = [
  { system:'bliss98', dark:false }, { system:'bliss98', dark:true },
  { system:'blissos', dark:false }, { system:'blissos', dark:true },
  { system:'blissaqua', dark:false }, { system:'blissaqua', dark:true },
];

await mkdir(captureDir, { recursive:true });

async function blockExternalTraffic(context){
  await context.route('**/*', route=>{
    try { return new URL(route.request().url()).origin === origin ? route.continue() : route.abort(); }
    catch { return route.abort(); }
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function openSettings(page, context, variant){
  await blockExternalTraffic(context);
  await page.setViewportSize({ width:1600, height:1100 });
  await page.goto(origin);
  await startInstalledSession(page, {
    system:variant.system,
    dark:variant.dark,
    language:'en',
    displayName:'Full Window Layout Review',
    profileId:`u4-i-full-window-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
  });
  const icon = page.locator('#desktopArea .icon[data-app-id="settings"]');
  await expect(icon).toBeVisible();
  await icon.dblclick();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  await expect(settings.locator('.settings-shell')).toBeVisible();
  return settings;
}

async function readRect(node){
  return node.evaluate(element=>{
    const r = element.getBoundingClientRect();
    return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom };
  });
}

async function expectSettingsPanelFillsRegion(settings){
  const metrics = await settings.evaluate(root=>{
    const area = root.querySelector('.content');
    const shell = root.querySelector('.settings-shell');
    const region = root.querySelector('.settings-panels');
    const panel = root.querySelector('.settings-panel.active');
    const box = node => {
      const r = node.getBoundingClientRect();
      return { top:r.top, bottom:r.bottom, height:r.height, width:r.width, clientHeight:node.clientHeight };
    };
    return {
      contentOverflow:getComputedStyle(area).overflowY,
      shell:box(shell),
      content:box(area),
      region:box(region),
      panel:panel ? box(panel) : null,
    };
  });
  expect(metrics.contentOverflow).toBe('hidden');
  expect(metrics.shell.height).toBeGreaterThan(metrics.region.height);
  expect(metrics.region.height).toBeGreaterThan(100);
  expect(metrics.panel).not.toBeNull();
  const geometryTolerance = Math.max(5, metrics.region.clientHeight * 0.01);
  expect(metrics.panel.height).toBeGreaterThanOrEqual(metrics.region.clientHeight - geometryTolerance);
  expect(metrics.panel.bottom).toBeGreaterThanOrEqual(metrics.region.bottom - 4);
  return metrics;
}

async function checkDesktopSettingsSections(page, settings){
  const tabs = settings.locator('.settings-tab');
  const tabCount = await tabs.count();
  const windowRect = await readRect(settings);
  expect(tabCount).toBeGreaterThanOrEqual(7);

  for(let index = 0; index < tabCount; index += 1){
    const tab = tabs.nth(index);
    const tabId = await tab.getAttribute('data-tab');
    await tab.click();
    const panel = settings.locator(`#settingsPanel_${tabId}`);
    await expect(panel).toHaveClass(/active/);
    await expect(panel).toBeVisible();
    await expectSettingsPanelFillsRegion(settings);
    expect(await readRect(settings)).toMatchObject({
      x:windowRect.x, y:windowRect.y, width:windowRect.width, height:windowRect.height,
    });
  }
}

async function checkAquaSettingsSections(settings){
  if(await settings.locator('[data-settings-home]').isHidden()){
    await settings.locator('[data-settings-nav="back"]').click();
    await expect(settings.locator('[data-settings-home]')).toBeVisible();
  }
  const items = settings.locator('.settings-aqua-item[data-settings-open]');
  const itemCount = await items.count();
  const windowRect = await readRect(settings);
  expect(itemCount).toBeGreaterThanOrEqual(7);

  for(let index = 0; index < itemCount; index += 1){
    const item = items.nth(index);
    const tabId = await item.getAttribute('data-settings-open');
    await item.click();
    const panel = settings.locator(`#settingsPanel_${tabId}`);
    await expect(panel).toHaveClass(/active/);
    await expect(panel).toBeVisible();
    await expectSettingsPanelFillsRegion(settings);
    expect(await readRect(settings)).toMatchObject({
      x:windowRect.x, y:windowRect.y, width:windowRect.width, height:windowRect.height,
    });
    await settings.locator('[data-settings-nav="back"]').click();
    await expect(settings.locator('[data-settings-home]')).toBeVisible();
  }
}

for(const variant of variants){
  const mode = variant.dark ? 'dark' : 'light';
  const label = `${variant.system} ${mode}`;

  test(`Settings full-window layout, scrolling, and header icons in ${label}`, async ({ page, context })=>{
    const settings = await openSettings(page, context, variant);
    const windowBefore = await readRect(settings);

    if(variant.system === 'blissaqua'){
      const home = settings.locator('[data-settings-home]');
      await expect(home).toBeVisible();
      const homeRect = await readRect(home);
      expect(homeRect.height).toBeGreaterThan(250);
      expect(homeRect.bottom).toBeGreaterThanOrEqual((await readRect(settings.locator('.content'))).bottom - 2);
      await settings.screenshot({ path:`${captureDir}/${variant.system}-${mode}-home.png` });
      await settings.locator('[data-settings-open="appearance"]').click();
      await expect(settings.locator('#settingsPanel_appearance')).toBeVisible();
      await settings.screenshot({ path:`${captureDir}/${variant.system}-${mode}-appearance.png` });
      await expect(settings.locator('.settings-aqua-home')).toBeHidden();
      await checkAquaSettingsSections(settings);
      await settings.locator('[data-settings-open="appearance"]').click();
      await expect(settings.locator('#settingsPanel_appearance')).toBeVisible();
    } else {
      await settings.locator('.settings-tab[data-tab="general"]').click();
      await expect(settings.locator('#settingsPanel_general')).toHaveClass(/active/);
      await settings.screenshot({ path:`${captureDir}/${variant.system}-${mode}-general.png` });
      await expectSettingsPanelFillsRegion(settings);
      await settings.locator('.settings-tab[data-tab="appearance"]').click();
      await expect(settings.locator('#settingsPanel_appearance')).toHaveClass(/active/);
      await settings.screenshot({ path:`${captureDir}/${variant.system}-${mode}-appearance.png` });
      await checkDesktopSettingsSections(page, settings);
    }

    await expectSettingsPanelFillsRegion(settings);
    const before = await readRect(settings);

    if(variant.system === 'blissaqua'){
      const swatches = settings.locator('#settingsPanel_appearance [data-set-blissos-accent]');
      await expect(swatches).toHaveCount(11);
      const swatchMetrics = await swatches.evaluateAll(nodes=>nodes.map(node=>{
        const r=node.getBoundingClientRect();
        const circle=node.querySelector('.color-circle').getBoundingClientRect();
        const swatchStyle=getComputedStyle(node);
        const circleStyle=getComputedStyle(node.querySelector('.color-circle'));
        const label=node.querySelector('span:last-child').getBoundingClientRect();
        return { width:parseFloat(swatchStyle.width), circleWidth:parseFloat(circleStyle.width), circleHeight:parseFloat(circleStyle.height), circleCenter:circle.left + circle.width/2, labelCenter:label.left + label.width/2 };
      }));
      expect(new Set(swatchMetrics.map(item=>Math.round(item.circleWidth * 100) / 100)).size).toBe(1);
      for(const item of swatchMetrics){
        expect(item.width).toBeCloseTo(78, 0);
        expect(item.circleWidth).toBeCloseTo(20, 0);
        expect(item.circleHeight).toBeCloseTo(20, 0);
        expect(Math.abs(item.circleCenter - item.labelCenter)).toBeLessThanOrEqual(1);
      }
      const searchInput = settings.locator('.settings-aqua-toolbar input[type="search"]');
      const searchStyle = await searchInput.evaluate(node=>({
        border:getComputedStyle(node).borderWidth,
        shadow:getComputedStyle(node).boxShadow,
        appearance:getComputedStyle(node).appearance,
      }));
      expect(searchStyle.border).toBe('0px');
      expect(searchStyle.shadow).toBe('none');
      expect(searchStyle.appearance).toBe('none');
      await settings.locator('[data-set-blissos-accent="blue"]').click();
      await expect(settings.locator('[data-set-blissos-accent="blue"]')).toHaveAttribute('aria-pressed', 'true');
      const preference = await page.evaluate(()=>localStorage.getItem('bliss98_blissos_accent'));
      expect(preference).toBe('blue');
      await settings.locator('[data-settings-nav="back"]').click();
      await expect(settings.locator('[data-settings-home]')).toBeVisible();
    } else {
      const tablist = settings.locator('.settings-tabs');
      const finalTab = settings.locator('.settings-tab[data-tab="performance"]');
      await finalTab.focus();
      await page.keyboard.press('Enter');
      await expect(settings.locator('#settingsPanel_performance')).toHaveClass(/active/);
      const tabBounds = await finalTab.evaluate(node=>{
        const list=node.closest('.settings-tabs').getBoundingClientRect();
        const tab=node.getBoundingClientRect();
        return { visible:tab.left >= list.left - 1 && tab.right <= list.right + 1, listWidth:list.width, tabWidth:tab.width };
      });
      expect(tabBounds.visible).toBe(true);
      await settings.locator('.settings-tab[data-tab="general"]').click();
      await expectSettingsPanelFillsRegion(settings);
      if(variant.system === 'blissos'){
        const wrapper = settings.locator('.pui-scroll-region');
        await expect(wrapper).toHaveAttribute('data-pui-overflow-y', 'false');
        await expect(wrapper.locator('.pui-scrollbar-vertical')).toHaveCSS('display', 'none');
        await settings.locator('#settingsPanel_general').evaluate(panel=>{
          const node=document.createElement('div');
          node.dataset.testOverflowSentinel='1';
          node.style.height='1200px';
          node.setAttribute('aria-hidden','true');
          panel.appendChild(node);
        });
        await expect(wrapper).toHaveAttribute('data-pui-overflow-y', 'true');
        await expect(wrapper.locator('.pui-scrollbar-vertical')).not.toHaveCSS('display', 'none');
        await settings.locator('[data-test-overflow-sentinel]').evaluate(node=>node.remove());
        await expect(wrapper).toHaveAttribute('data-pui-overflow-y', 'false');
        await expect(wrapper.locator('.pui-scrollbar-vertical')).toHaveCSS('display', 'none');
      }
    }

    expect(await readRect(settings)).toMatchObject({ x:windowBefore.x, y:windowBefore.y, width:windowBefore.width, height:windowBefore.height });
    expect(await readRect(settings)).toMatchObject({ x:before.x, y:before.y, width:before.width, height:before.height });

    const iconFrames = await settings.locator('.settings-logo, .settings-panel-icon').evaluateAll(nodes=>nodes.map(node=>{
      const style=getComputedStyle(node);
      return { border:style.borderTopWidth, shadow:style.boxShadow, background:style.backgroundColor };
    }));
    expect(iconFrames.length).toBeGreaterThan(0);
    for(const frame of iconFrames){
      expect(frame.border).toBe('0px');
      expect(frame.shadow).toBe('none');
      expect(frame.background).toBe('rgba(0, 0, 0, 0)');
    }

    await page.setViewportSize({ width:680, height:760 });
    await expect(settings).toBeVisible();
    const narrow = await settings.evaluate(root=>{
      const content=root.querySelector('.content');
      const shell=root.querySelector('.settings-shell');
      return {
        overflow:getComputedStyle(content).overflowY,
        contentWidth:content.clientWidth,
        shellWidth:shell.getBoundingClientRect().width,
      };
    });
    expect(narrow.overflow).toBe('hidden');
    expect(narrow.shellWidth).toBeLessThanOrEqual(narrow.contentWidth + 1);
    if(variant.system === 'blissaqua'){
      await settings.locator('[data-settings-show-all]').click();
      await expect(settings.locator('[data-settings-home]')).toBeVisible();
      const circles=await settings.locator('#settingsPanel_appearance .color-circle').count();
      expect(circles).toBe(11);
    } else {
      await settings.locator('.settings-tab[data-tab="appearance"]').focus();
      await page.keyboard.press('Enter');
      await expect(settings.locator('#settingsPanel_appearance')).toHaveClass(/active/);
    }
  });
}
