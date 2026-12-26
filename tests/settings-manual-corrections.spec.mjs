import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const origin = 'http://127.0.0.1:4174';
const captureDir = process.env.BLISS_SETTINGS_MANUAL_CAPTURE_DIR
  || '/private/tmp/bliss-u4-i-settings-manual-corrections/captures';
const variants = [
  { system:'blissaqua', dark:false },
  { system:'blissaqua', dark:true },
  { system:'blissos', dark:false },
  { system:'blissos', dark:true },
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
  await page.setViewportSize({ width:1280, height:900 });
  await page.goto(origin);
  await startInstalledSession(page, {
    system:variant.system,
    dark:variant.dark,
    language:'en',
    displayName:'Manual Corrections Review',
    profileId:`u4-i-manual-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
  });
  const icon=page.locator('#desktopArea .icon[data-app-id="settings"]');
  await expect(icon).toBeVisible();
  await icon.dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  return settings;
}

async function rect(node){
  return node.evaluate(element=>{
    const r=element.getBoundingClientRect();
    return { x:r.x, y:r.y, width:r.width, height:r.height, right:r.right, bottom:r.bottom };
  });
}

async function waitForStableRect(node){
  return node.evaluate(element=>new Promise(resolve=>{
    let previous=null;
    let stable=0;
    let frames=0;
    const read=()=>{
      const r=element.getBoundingClientRect();
      const current={ x:r.x, y:r.y, width:r.width, height:r.height };
      stable=previous && Object.keys(current).every(key=>Math.abs(current[key]-previous[key]) < 0.25) ? stable+1 : 0;
      previous=current;
      frames+=1;
      if((frames>=32 && stable>=4) || frames>=120){ resolve(current); return; }
      requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  }));
}

for(const variant of variants){
  const mode=variant.dark ? 'dark' : 'light';
  const label=`${variant.system} ${mode}`;

  test(`Settings manual geometry, surfaces, and navigation in ${label}`, async ({ page, context })=>{
    const settings=await openSettings(page, context, variant);
    const before=await waitForStableRect(settings);

    if(variant.system === 'blissaqua'){
      expect(before.width / before.height).toBeCloseTo(1263 / 970, 1);
      const desktop=await rect(page.locator('#desktopArea'));
      expect(before.x).toBeGreaterThanOrEqual(desktop.x + 15);
      expect(before.y).toBeGreaterThanOrEqual(desktop.y + 15);
      expect(before.x + before.width).toBeLessThanOrEqual(desktop.right - 15);
      expect(before.y + before.height).toBeLessThanOrEqual(desktop.bottom - 15);

      await settings.locator('[data-settings-open="appearance"]').click();
      const panel=settings.locator('#settingsPanel_appearance');
      await expect(panel).toBeVisible();
      expect(await rect(settings)).toMatchObject(before);
      const swatches=panel.locator('[data-set-blissos-accent]');
      await expect(swatches).toHaveCount(11);
      for(const swatch of await swatches.all()){
        const metrics=await swatch.evaluate(button=>{
          const circle=button.querySelector('.color-circle');
          const label=button.querySelector('span');
          const b=button.getBoundingClientRect();
          const c=circle.getBoundingClientRect();
          const t=label.getBoundingClientRect();
          const style=getComputedStyle(button);
          return {
            width:parseFloat(getComputedStyle(circle).width), height:parseFloat(getComputedStyle(circle).height),
            visualWidth:c.width, visualHeight:c.height,
            circleCenter:(c.left+c.right)/2,
            labelCenter:(t.left+t.right)/2,
            topGap:c.top-b.top-parseFloat(style.borderTopWidth),
            bottomGap:b.bottom-t.bottom-parseFloat(style.borderBottomWidth),
            leftGap:c.left-b.left-parseFloat(style.borderLeftWidth),
            rightGap:b.right-c.right-parseFloat(style.borderRightWidth),
          };
        });
        expect(metrics.width).toBe(20);
        expect(metrics.height).toBe(20);
        expect(Math.abs(metrics.visualWidth-20)).toBeLessThan(0.5);
        expect(Math.abs(metrics.visualHeight-20)).toBeLessThan(0.5);
        expect(Math.abs(metrics.circleCenter-metrics.labelCenter)).toBeLessThanOrEqual(1);
        expect(metrics.topGap).toBeGreaterThanOrEqual(7);
        expect(metrics.bottomGap).toBeGreaterThanOrEqual(7);
        expect(metrics.leftGap).toBeGreaterThanOrEqual(7);
        expect(metrics.rightGap).toBeGreaterThanOrEqual(7);
      }
      const nextColor=panel.locator('[data-set-blissos-accent="purple"]');
      await nextColor.click();
      await expect(nextColor).toHaveAttribute('aria-pressed','true');
      expect(await page.evaluate(()=>localStorage.getItem('bliss98_blissos_accent'))).toBe('purple');
      await waitForStableRect(settings);
      expect(await rect(settings)).toMatchObject(before);
      await settings.screenshot({ path:`${captureDir}/${mode}-aqua-appearance.png` });
    } else {
      const content=settings.locator('.content');
      await expect(settings.locator('.settings-panels.pui-scrollbox')).toHaveCount(1);
      await expect(settings.locator('.pui-scroll-region[data-pui-bars="vertical"]')).toHaveCount(1);
      expect(await content.evaluate(node=>getComputedStyle(node).overflowY)).toBe('hidden');
      const heights=await content.evaluate(node=>({client:node.clientHeight,scroll:node.scrollHeight}));
      expect(heights.scroll).toBeLessThanOrEqual(heights.client + 1);
      const activePanel=settings.locator('.settings-panel.active');
      const scrollRegion=settings.locator('.pui-scroll-region[data-pui-bars="vertical"]');
      const panelRect=await rect(activePanel);
      const regionRect=await rect(scrollRegion);
      expect(Math.abs(panelRect.height-regionRect.height)).toBeLessThanOrEqual(2);
      if(!variant.dark){
        expect(await settings.locator('.settings-navigation-kit').evaluate(node=>getComputedStyle(node).backgroundColor)).toBe('rgb(221, 221, 221)');
        expect(await activePanel.evaluate(node=>getComputedStyle(node).backgroundColor)).toBe('rgb(238, 238, 238)');
      }
      const generalLogo=settings.locator('#settingsPanel_general .settings-logo');
      expect(await generalLogo.evaluate(node=>({border:getComputedStyle(node).borderWidth,background:getComputedStyle(node).backgroundColor,shadow:getComputedStyle(node).boxShadow})))
        .toEqual({border:'0px',background:'rgba(0, 0, 0, 0)',shadow:'none'});

      const tablist=settings.locator('.settings-tabs.pui-tablist');
      expect(await tablist.evaluate(node=>getComputedStyle(node).scrollbarWidth)).toBe('none');
      const lastTab=settings.locator('.settings-tab[data-tab="performance"]');
      await lastTab.focus();
      const visible=await lastTab.evaluate(tab=>{
        const list=tab.closest('.pui-tablist').getBoundingClientRect();
        const item=tab.getBoundingClientRect();
        return item.left >= list.left-1 && item.right <= list.right+1;
      });
      expect(visible).toBe(true);
      expect(await lastTab.evaluate(node=>getComputedStyle(node).outlineStyle)).toBe('dotted');
      await lastTab.click();
      await expect(lastTab).toHaveAttribute('aria-selected','true');
      expect(await rect(settings)).toMatchObject(before);

      const appearanceTab=settings.locator('.settings-tab[data-tab="appearance"]');
      const appearancePanel=settings.locator('#settingsPanel_appearance');
      await appearanceTab.click();
      const focusAccentColor=async accent=>{
        await appearanceTab.click();
        await expect(appearancePanel).toHaveClass(/active/);
        const choice=appearancePanel.locator(`[data-set-blissos-accent="${accent}"]`);
        await choice.click();
        await expect(choice).toHaveAttribute('aria-pressed','true');
        await lastTab.focus();
        await page.keyboard.press('Enter');
        await expect(lastTab).toHaveAttribute('aria-selected','true');
        return lastTab.evaluate(node=>getComputedStyle(node).outlineColor);
      };
      const purpleFocus=await focusAccentColor('purple');
      const tealFocus=await focusAccentColor('teal');
      expect(purpleFocus).not.toBe(tealFocus);
      expect(await lastTab.evaluate(node=>getComputedStyle(node).outlineStyle)).toBe('dotted');

      const language=settings.locator('#settingsPanel_language');
      await settings.locator('.settings-tab[data-tab="language"]').click();
      await expect(language).toHaveClass(/active/);
      await expect(language.locator('.settings-language-choice')).toHaveCount(2);
      await expect(language.locator('[data-set-lang="en"]')).toHaveText('English');
      await expect(language.locator('[data-set-lang="pt"]')).toHaveText('Português (BR)');
      await expect(language.locator('.settings-language-choice .kbd')).toHaveCount(0);
      await language.locator('[data-set-lang="pt"]').click();
      await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_lang'))).toBe('pt');
      await expect(settings.locator('#settingsPanel_language')).toHaveClass(/active/);
      expect(await rect(settings)).toMatchObject(before);
      await settings.screenshot({ path:`${captureDir}/${mode}-platinum-language.png` });

      await settings.locator('.settings-tab[data-tab="dock"]').click();
      await expect(settings.locator('#settingsPanel_dock')).toHaveClass(/active/);
      expect(await settings.locator('.pui-scroll-region[data-pui-bars="vertical"]').count()).toBe(1);
      expect(await content.evaluate(node=>getComputedStyle(node).overflowY)).toBe('hidden');
      await settings.screenshot({ path:`${captureDir}/${mode}-platinum-control-strip.png` });

      await settings.locator('.settings-tab[data-tab="general"]').click();
      await expect(settings.locator('#settingsPanel_general')).toHaveClass(/active/);
      await settings.screenshot({ path:`${captureDir}/${mode}-platinum-general-tabs.png` });
    }
  });
}

test('Aqua Settings remains contained at a narrow viewport and keeps its initial ratio', async ({ page, context })=>{
  await blockExternalTraffic(context);
  await page.setViewportSize({ width:720, height:640 });
  await page.goto(origin);
  await startInstalledSession(page,{system:'blissaqua',dark:false,language:'en',displayName:'Narrow Review',profileId:'u4-i-narrow-aqua'});
  const icon=page.locator('#desktopArea .icon[data-app-id="settings"]');
  await icon.dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  const box=await waitForStableRect(settings);
  const desktop=await rect(page.locator('#desktopArea'));
  expect(box.width / box.height).toBeCloseTo(1263 / 970, 1);
  expect(box.x).toBeGreaterThanOrEqual(desktop.x-1);
  expect(box.y).toBeGreaterThanOrEqual(desktop.y-1);
  expect(box.x + box.width).toBeLessThanOrEqual(desktop.right+1);
  expect(box.y + box.height).toBeLessThanOrEqual(desktop.bottom+1);
});
