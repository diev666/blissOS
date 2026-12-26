import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const origin = 'http://127.0.0.1:4174';
const captureDir = process.env.BLISS_SETTINGS_SHELL_CAPTURE_DIR
  || '/Users/dieverson/.codex/visualizations/2026/12/15/01a27b01-5bdb-7612-be0a-2bf19a89b7fd/BLISS-U4-I-Targeted-Visual-Debugging';
const variants = [
  { system:'bliss98', dark:false }, { system:'bliss98', dark:true },
  { system:'blissos', dark:false }, { system:'blissos', dark:true },
  { system:'blissaqua', dark:false }, { system:'blissaqua', dark:true },
];

await mkdir(captureDir, { recursive:true });

async function isolate(context){
  await context.route('**/*', route=>{
    try { return new URL(route.request().url()).origin === origin ? route.continue() : route.abort(); }
    catch { return route.abort(); }
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function openSettings(page, context, variant){
  await isolate(context);
  await page.setViewportSize({ width:1600, height:1100 });
  await page.goto(origin);
  await startInstalledSession(page, {
    system:variant.system,
    dark:variant.dark,
    language:'en',
    displayName:'Shell Integration Review',
    profileId:`u4-i-shell-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
  });
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  return settings;
}

async function captureContentTop(page, settings, file){
  const box=await settings.locator('.content').boundingBox();
  await page.screenshot({
    path:`${captureDir}/${file}`,
    clip:{ x:box.x, y:box.y, width:box.width, height:Math.min(200, box.height) },
    animations:'disabled',
  });
}

async function waitForAquaTransition(settings){
  await expect(settings.locator('.settings-aqua-enter-home, .settings-aqua-enter-forward, .settings-aqua-enter-back')).toHaveCount(0);
}

for(const variant of variants){
  const mode=variant.dark ? 'dark' : 'light';
  test(`Settings shell integration and tab surfaces in ${variant.system} ${mode}`, async ({ page, context })=>{
    const settings=await openSettings(page, context, variant);

    if(variant.system === 'bliss98'){
      await expect(settings.locator(':scope > .frame > .menubar')).toBeHidden();
      await expect(settings.locator('.titlebar')).toBeVisible();
      const firstTabAlignment=await settings.evaluate(root=>{
        const tab=root.querySelector('.settings-tab[data-tab="general"]');
        const panel=root.querySelector('.settings-panels');
        return { tabLeft:tab.getBoundingClientRect().left, panelLeft:panel.getBoundingClientRect().left };
      });
      expect(Math.abs(firstTabAlignment.tabLeft-firstTabAlignment.panelLeft)).toBeLessThanOrEqual(1);
      const reset=settings.locator('#settingsPanel_system [data-menu-action="settings:reset"]');
      await settings.locator('.settings-tab[data-tab="system"]').click();
      await expect(reset).toBeVisible();
      await reset.scrollIntoViewIfNeeded();
      await settings.screenshot({ path:`${captureDir}/bliss98-${mode}-system-reset.png`, animations:'disabled' });
      await reset.click();
      await expect(page.locator('#modal')).toBeVisible();
      await page.keyboard.press('Escape');

      for(const tab of await settings.locator('.settings-tab').all()){
        const id=await tab.getAttribute('data-tab');
        await tab.click();
        await expect(tab).toHaveAttribute('aria-selected','true');
        const metrics=await tab.evaluate(node=>{
          const style=getComputedStyle(node);
          const panel=node.closest('.settings-shell').querySelector('.settings-panel.active');
          const panelStyle=getComputedStyle(panel);
          const regionStyle=getComputedStyle(node.closest('.settings-shell').querySelector('.settings-panels.b98-scroll-region'));
          return {
            strokeImage:style.backgroundImage,
            strokeSize:style.backgroundSize,
            rightWidth:style.borderRightWidth,
            rightColor:style.borderRightColor,
            bottomWidth:style.borderBottomWidth,
            bottomColor:style.borderBottomColor,
            topWidth:style.borderTopWidth,
            topColor:style.borderTopColor,
            leftColor:style.borderLeftColor,
            panelTopWidth:panelStyle.borderTopWidth,
            panelLeftColor:regionStyle.borderLeftColor,
            panelRightColor:regionStyle.borderRightColor,
            panelBottomColor:regionStyle.borderBottomColor,
            panelShadow:panelStyle.boxShadow,
            regionShadow:regionStyle.boxShadow,
            tabFace:style.backgroundColor,
            panelFace:panelStyle.backgroundColor,
            active:node.getAttribute('aria-selected')==='true',
          };
        });
        const expectedHighlight=variant.dark ? 'rgb(112, 112, 112)' : 'rgb(255, 255, 255)';
        const expectedShadow=variant.dark ? 'rgb(23, 23, 23)' : 'rgb(10, 10, 10)';
        expect(metrics.strokeImage).toContain(expectedHighlight);
        expect(metrics.strokeImage).toContain(expectedShadow);
        expect(metrics.strokeSize).toContain('2px');
        expect(metrics.strokeSize).toContain('1px');
        expect(metrics.rightWidth).toBe('2px');
        expect(metrics.bottomWidth).toBe(metrics.active ? '0px' : '2px');
        expect(metrics.rightColor).toBe('rgba(0, 0, 0, 0)');
        expect(metrics.bottomColor).toBe('rgba(0, 0, 0, 0)');
        expect(metrics.topWidth).toBe('2px');
        expect(metrics.topColor).toBe('rgba(0, 0, 0, 0)');
        expect(metrics.leftColor).toBe('rgba(0, 0, 0, 0)');
        expect(metrics.panelTopWidth).toBe('0px');
        expect(metrics.panelLeftColor).toBe(expectedHighlight);
        expect(metrics.panelRightColor).toBe(expectedShadow);
        expect(metrics.panelBottomColor).toBe(expectedShadow);
        expect(metrics.panelShadow).toBe('none');
        expect(metrics.regionShadow).toBe('none');
        expect(metrics.panelLeftColor).toBe(expectedHighlight);
        expect(metrics.tabFace).toBe(metrics.panelFace);
        if(metrics.active) expect(metrics.strokeSize).toContain('2px 100%');
        await captureContentTop(page, settings, `bliss98-${mode}-tab-${id}.png`);
      }
      const firstTab=settings.locator('.settings-tab[data-tab="general"]');
      await firstTab.click();
      const firstActiveAlignment=await settings.evaluate(root=>{
        const tab=root.querySelector('.settings-tab[data-tab="general"]');
        const panel=root.querySelector('.settings-panels');
        return {
          delta:tab.getBoundingClientRect().left-panel.getBoundingClientRect().left,
          selected:tab.getAttribute('aria-selected'),
        };
      });
      expect(firstActiveAlignment.selected).toBe('true');
      expect(Math.abs(firstActiveAlignment.delta)).toBeLessThanOrEqual(1);
      await settings.screenshot({ path:`${captureDir}/bliss98-${mode}-first-tab-frame.png`, animations:'disabled' });
      const joinedTabs=await settings.evaluate(root=>{
        const active=root.querySelector('.settings-tab[aria-selected="true"]');
        const inactive=root.querySelector('.settings-tab:not([aria-selected="true"])');
        const region=root.querySelector('.settings-panels');
        const activeBox=active.getBoundingClientRect();
        const inactiveBox=inactive.getBoundingClientRect();
        const regionBox=region.getBoundingClientRect();
        const activeSeamHit=document.elementFromPoint(activeBox.left+activeBox.width/2,regionBox.top+1);
        return {
          activeSurface:getComputedStyle(active).backgroundColor,
          panelSurface:getComputedStyle(region).backgroundColor,
          inactiveBevel:getComputedStyle(inactive).boxShadow,
          listBottom:getComputedStyle(active.parentElement).borderBottomWidth,
          baselineHeight:getComputedStyle(active.parentElement,'::after').height,
          activeAtSurface:activeBox.bottom >= regionBox.top - 1,
          inactiveAtSurface:inactiveBox.bottom <= regionBox.top + 1,
          activePaintedOverSeam:activeSeamHit === active,
        };
      });
      expect(joinedTabs.activeSurface).toBe(joinedTabs.panelSurface);
      expect(joinedTabs.listBottom).toBe('0px');
      expect(joinedTabs.baselineHeight).toBe('2px');
      expect(joinedTabs.inactiveBevel).toBe('none');
      expect(joinedTabs.activeAtSurface).toBe(true);
      expect(joinedTabs.inactiveAtSurface).toBe(true);
      expect(joinedTabs.activePaintedOverSeam).toBe(true);
      await settings.screenshot({ path:`${captureDir}/bliss98-${mode}-tabs-joined.png`, animations:'disabled' });
      await settings.locator('.settings-tab[data-tab="user"]').click();
      const activeOverlap=await settings.evaluate(root=>{
        const prior=root.querySelector('.settings-tab[data-tab="general"]');
        const active=root.querySelector('.settings-tab[data-tab="user"]');
        const priorRect=prior.getBoundingClientRect();
        const activeRect=active.getBoundingClientRect();
        return {
          overlap:priorRect.right-activeRect.left,
          priorZ:Number(getComputedStyle(prior).zIndex),
          activeZ:Number(getComputedStyle(active).zIndex),
        };
      });
      expect(activeOverlap.overlap).toBeGreaterThanOrEqual(1);
      expect(activeOverlap.activeZ).toBeGreaterThan(activeOverlap.priorZ);
      await settings.screenshot({ path:`${captureDir}/bliss98-${mode}-user-tab-frame.png`, animations:'disabled' });
      const seekerIcon=page.locator('#iconGrid .icon[data-app-id="seeker"]');
      await expect(seekerIcon).toBeVisible();
      await seekerIcon.dblclick();
      const seeker=page.locator('#win_seeker');
      await expect(seeker.locator('.menubar')).toBeVisible();
    }

    if(variant.system === 'blissos'){
      const scrollbox=settings.locator('.settings-panels.pui-scrollbox');
      const tabs=settings.locator('.settings-tabs.pui-tablist');
      const frameMetrics=await settings.evaluate(root=>{
        const frame=root.querySelector(':scope > .frame');
        const content=frame.querySelector(':scope > .content');
        const tablist=root.querySelector('.settings-tabs');
        const shell=root.querySelector('.settings-navigation-kit');
        const style=getComputedStyle(root);
        const shellStyle=getComputedStyle(shell);
        const frameStyle=getComputedStyle(frame);
        return {
          outlineToken:style.getPropertyValue('--platinum-frame-outline').trim(),
          topInset:frameStyle.paddingTop,
          sideInset:frameStyle.paddingLeft,
          bottomInset:frameStyle.paddingBottom,
          contentOutline:getComputedStyle(content).outlineWidth,
          contentOutlineColor:getComputedStyle(content).outlineColor,
          frameShadow:frameStyle.boxShadow,
          tabTopPadding:getComputedStyle(tablist).paddingTop,
          tabLeftPadding:getComputedStyle(tablist).paddingLeft,
          tabRightPadding:getComputedStyle(tablist).paddingRight,
          tabCanvas:getComputedStyle(tablist).backgroundColor,
          tabBaseline:getComputedStyle(tablist).backgroundImage,
          contentSurface:getComputedStyle(root.querySelector('.settings-panel.active')).backgroundColor,
          activePanelBorder:getComputedStyle(root.querySelector('.settings-panel.active')).border,
          activePanelShadow:getComputedStyle(root.querySelector('.settings-panel.active')).boxShadow,
          panelSurface:shellStyle.backgroundColor,
          contentBorder:getComputedStyle(content).border,
          regionTopBorder:getComputedStyle(root.querySelector('.pui-scroll-region')).borderTopWidth,
          seamContent:getComputedStyle(root.querySelector('.pui-scroll-region'),'::before').content,
          selectedLowerClip:getComputedStyle(root.querySelector('.settings-tab[aria-selected="true"]'),'::before').clipPath,
        };
      });
      expect(frameMetrics.topInset).toBe('2px');
      expect(frameMetrics.sideInset).toBe('5px');
      expect(frameMetrics.bottomInset).toBe('5px');
      expect(frameMetrics.contentBorder).toBe('2px solid rgb(17, 17, 17)');
      expect(frameMetrics.contentOutline).toBe('0px');
      expect(frameMetrics.frameShadow).toContain('1px');
      expect(frameMetrics.frameShadow).not.toContain('3px');
      expect(frameMetrics.frameShadow).toContain('rgb(17, 17, 17)');
      expect(frameMetrics.tabTopPadding).toBe('12px');
      expect(frameMetrics.contentSurface).toBe(variant.dark ? 'rgb(59, 61, 65)' : 'rgb(238, 238, 238)');
      expect(frameMetrics.activePanelBorder).toMatch(/^0px none /);
      expect(frameMetrics.activePanelShadow).toBe('none');
      expect(frameMetrics.panelSurface).toBe(variant.dark ? 'rgb(37, 39, 42)' : 'rgb(238, 238, 238)');
      expect(frameMetrics.tabBaseline).toContain('2px');
      expect(frameMetrics.tabLeftPadding).toBe('6px');
      expect(frameMetrics.tabRightPadding).toBe('6px');
      expect(frameMetrics.tabCanvas).toBe(variant.dark ? 'rgb(37, 39, 42)' : 'rgb(221, 221, 221)');
      expect(frameMetrics.regionTopBorder).toBe('0px');
      expect(frameMetrics.seamContent).toBe('none');
      expect(frameMetrics.selectedLowerClip).not.toBe('none');
      await settings.screenshot({ path:`${captureDir}/platinum-${mode}-window-frame-tabs.png`, animations:'disabled' });
      await expect(scrollbox).toHaveCSS('overflow-x','hidden');
      const rootSurface=await settings.locator('.settings-navigation-kit.platinum-ui.pui-settings').evaluate(node=>{
        const style=getComputedStyle(node);
        const rect=node.getBoundingClientRect();
        return { background:style.backgroundColor,padding:style.padding,border:style.borderWidth,width:rect.width,height:rect.height };
      });
      expect(rootSurface.padding).toBe('0px');
      expect(rootSurface.border).toBe('0px');
      expect(rootSurface.background).toBe(variant.dark ? 'rgb(37, 39, 42)' : 'rgb(238, 238, 238)');
      await settings.locator('.settings-tab[data-tab="system"]').click();
      const system=settings.locator('#settingsPanel_system');
      const initial=await scrollbox.evaluate(node=>({client:node.clientHeight,scroll:node.scrollHeight}));
      expect(initial.scroll).toBeGreaterThan(initial.client + 20);
      const wrapper=settings.locator('.pui-scroll-region[data-pui-bars="vertical"]');
      await expect(wrapper).toHaveAttribute('data-pui-overflow-y','true');
      await expect(wrapper.locator('.pui-scrollbar-vertical')).not.toHaveCSS('display','none');
      const surface=await scrollbox.evaluate(node=>({
        scrollBackground:getComputedStyle(node).backgroundColor,
        panelBackground:getComputedStyle(node.querySelector('.settings-panel.active')).backgroundColor,
        border:getComputedStyle(node).borderTopWidth,
        panelBorder:getComputedStyle(node.querySelector('.settings-panel.active')).border,
        panelShadow:getComputedStyle(node.querySelector('.settings-panel.active')).boxShadow,
      }));
      expect(surface.scrollBackground).toBe(surface.panelBackground);
      expect(surface.border).toBe('0px');
      expect(surface.panelBorder).toMatch(/^0px none /);
      expect(surface.panelShadow).toBe('none');

      for(const name of ['top','middle','bottom']){
        const position=await scrollbox.evaluate((node,where)=>new Promise(resolve=>{
          requestAnimationFrame(()=>{
            const oldBehavior=node.style.scrollBehavior;
            node.style.scrollBehavior='auto';
            const max=Math.max(0,node.scrollHeight-node.clientHeight);
            node.scrollTop=where==='top' ? 0 : where==='middle' ? Math.floor(max/2) : max;
            requestAnimationFrame(()=>{
              const result={top:node.scrollTop,max:Math.max(0,node.scrollHeight-node.clientHeight)};
              node.style.scrollBehavior=oldBehavior;
              resolve(result);
            });
          });
        }),name);
        if(name==='top') expect(position.top).toBe(0);
        if(name==='middle') expect(position.top).toBeGreaterThan(0);
        if(name==='bottom') expect(position.top).toBeGreaterThanOrEqual(Math.max(0,position.max-1));
        await expect(settings.locator('.settings-panel.active')).toHaveCSS('box-shadow','none');
        await expect(settings.locator('.settings-panel.active')).toHaveCSS('border-top-width','0px');
        await settings.screenshot({ path:`${captureDir}/platinum-${mode}-system-${name}.png`, animations:'disabled' });
      }
      await settings.locator('.settings-tab[data-tab="sound"]').click();
      await expect(settings.locator('#settingsPanel_sound')).toHaveClass(/active/);
      await expect(scrollbox).toHaveCSS('background-color', surface.panelBackground);
      await expect(wrapper).toHaveAttribute('data-pui-overflow-y','false');
      await expect(wrapper.locator('.pui-scrollbar-vertical')).toHaveCSS('display','none');
      await settings.screenshot({ path:`${captureDir}/platinum-${mode}-sounds.png`, animations:'disabled' });

      for(const tab of await tabs.locator('.settings-tab').all()){
        const id=await tab.getAttribute('data-tab');
        await tab.click();
        const geometry=await tab.evaluate(node=>{
          const r=node.getBoundingClientRect();
          const list=node.closest('.pui-tablist').getBoundingClientRect();
          const style=getComputedStyle(node);
          const after=getComputedStyle(node,'::after');
          const panel=node.closest('.settings-shell').querySelector('.settings-panel.active');
          return {
            within: r.left>=list.left-1 && r.right<=list.right+1,
            borderBottom:style.borderBottomWidth,
            panelTop:getComputedStyle(panel).borderTopWidth,
            activeFace:after.backgroundColor,
            overlapBottom: r.bottom >= list.bottom-2,
          };
        });
        expect(geometry.within).toBe(true);
        expect(geometry.borderBottom).toBe('0px');
        expect(geometry.panelTop).toBe('0px');
        expect(geometry.overlapBottom).toBe(true);
        await captureContentTop(page, settings, `platinum-${mode}-tab-${id}.png`);
      }
      await settings.locator('.settings-tab[data-tab="appearance"]').click();
      const wallpaperStrip=settings.locator('#settingsPanel_appearance .wallpaper-strip');
      const wallpaperRegion=wallpaperStrip.locator('xpath=..');
      const horizontalBar=settings.locator('#settingsPanel_appearance .pui-scrollbar-horizontal');
      await expect(settings.locator('#settingsPanel_appearance [data-wallpaper-nav]')).toHaveCount(0);
      await expect(horizontalBar).toBeVisible();
      await expect(horizontalBar.locator('.pui-scrollbar-track[role="scrollbar"]')).toBeVisible();
      await expect(horizontalBar.locator('.pui-scrollbar-thumb')).toBeVisible();
      await expect(horizontalBar.locator('.pui-scrollbar-arrow[data-direction="left"]')).toBeVisible();
      await expect(horizontalBar.locator('.pui-scrollbar-arrow[data-direction="right"]')).toBeVisible();
      const maxWallpaperScroll=await wallpaperStrip.evaluate(node=>node.scrollWidth-node.clientWidth);
      expect(maxWallpaperScroll).toBeGreaterThan(0);
      const nextWallpaper=horizontalBar.locator('.pui-scrollbar-arrow[data-direction="right"]');
      await expect(nextWallpaper).toBeEnabled();
      await nextWallpaper.click();
      await expect.poll(()=>wallpaperStrip.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0);
      const track=horizontalBar.locator('.pui-scrollbar-track[role="scrollbar"]');
      await track.focus();
      await page.keyboard.press('End');
      await expect.poll(()=>wallpaperStrip.evaluate(node=>node.scrollLeft)).toBeGreaterThanOrEqual(maxWallpaperScroll-2);
      await page.keyboard.press('Home');
      await expect.poll(()=>wallpaperStrip.evaluate(node=>node.scrollLeft)).toBe(0);
      await page.mouse.move((await wallpaperStrip.boundingBox()).x+100,(await wallpaperStrip.boundingBox()).y+60);
      await page.mouse.wheel(300,0);
      await expect.poll(()=>wallpaperStrip.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0);
      const thumb=horizontalBar.locator('.pui-scrollbar-thumb');
      const thumbBox=await thumb.boundingBox();
      const trackBox=await track.boundingBox();
      await page.mouse.move(thumbBox.x+thumbBox.width/2,thumbBox.y+thumbBox.height/2);
      await page.mouse.down();
      await page.mouse.move(trackBox.x+trackBox.width-10,thumbBox.y+thumbBox.height/2,{steps:5});
      await page.mouse.up();
      await expect.poll(()=>wallpaperStrip.evaluate(node=>node.scrollLeft)).toBeGreaterThanOrEqual(maxWallpaperScroll-4);
      await settings.locator('#settingsPanel_appearance [data-set-wallpaper="galaxy"]').click();
      await expect(settings.locator('#settingsPanel_appearance [data-set-wallpaper="galaxy"]')).toHaveAttribute('aria-pressed','true');
      await settings.screenshot({ path:`${captureDir}/platinum-${mode}-wallpaper-scrollbar.png`, animations:'disabled' });
      await page.setViewportSize({ width:720, height:760 });
      const finalTab=settings.locator('.settings-tab[data-tab="performance"]');
      await finalTab.focus();
      await page.keyboard.press('Enter');
      await expect(finalTab).toBeVisible();
      await expect(finalTab).toHaveAttribute('aria-selected','true');
      const narrowTabGeometry=await finalTab.evaluate(node=>{
        const tab=node.getBoundingClientRect();
        const list=node.closest('.pui-tablist').getBoundingClientRect();
        return {tabLeft:tab.left,tabRight:tab.right,listLeft:list.left,listRight:list.right};
      });
      expect(narrowTabGeometry.tabLeft).toBeGreaterThanOrEqual(narrowTabGeometry.listLeft-1);
      expect(narrowTabGeometry.tabRight).toBeLessThanOrEqual(narrowTabGeometry.listRight+1);
      await settings.screenshot({ path:`${captureDir}/platinum-${mode}-tabs-narrow.png`, animations:'disabled' });
    }

    if(variant.system === 'blissaqua'){
      const home=settings.locator('.settings-aqua-home');
      const homeView=settings.locator('[data-settings-home]');
      const mainMetrics=async()=>settings.evaluate(root=>{
        const selectors=['.content','.settings-shell-aqua','.settings-aqua-toolbar','.settings-kit-toolbar-row-aqua','.settings-aqua-search','.settings-aqua-home','.settings-panels.aqua-ui-settings-scroll','.settings-panel.active'];
        return selectors.map(selector=>{
          const element=root.querySelector(selector);
          if(!element || getComputedStyle(element).display==='none') return { selector, hidden:true };
          const style=getComputedStyle(element);
            const rect=element.getBoundingClientRect();
            return { selector, hidden:false, clientWidth:element.clientWidth, scrollWidth:element.scrollWidth, minWidth:style.minWidth, width:style.width, boxSizing:style.boxSizing, paddingInline:`${style.paddingLeft} ${style.paddingRight}`, rectLeft:rect.left, rectRight:rect.right, overflowX:style.overflowX, borderWidth:style.borderTopWidth };
        });
      });

      await expect(homeView).toBeVisible();
      const homeFrame=await home.evaluate(node=>({border:getComputedStyle(node).borderTopWidth,shadow:getComputedStyle(node).boxShadow}));
      expect(homeFrame).toEqual({border:'0px',shadow:'none'});
      for(const item of await mainMetrics()){
        if(!item.hidden) expect(item.scrollWidth, `${item.selector} overflow`).toBeLessThanOrEqual(item.clientWidth+1);
      }
      await expect(home).toHaveCSS('border-top-width','0px');
      await settings.screenshot({ path:`${captureDir}/aqua-${mode}-home.png`, animations:'disabled' });

      const items=settings.locator('.settings-aqua-item[data-settings-open]');
      const count=await items.count();
      expect(count).toBeGreaterThanOrEqual(7);
      for(let index=0; index<count; index+=1){
        const item=items.nth(index);
        const id=await item.getAttribute('data-settings-open');
        await item.click();
        await expect(settings.locator(`#settingsPanel_${id}`)).toBeVisible();
        await waitForAquaTransition(settings);
        const contentFrame=await settings.locator('.settings-panels.aqua-ui-settings-scroll').evaluate(node=>({
          border:getComputedStyle(node).borderTopWidth,
          shadow:getComputedStyle(node).boxShadow,
          background:getComputedStyle(node).backgroundColor,
          panelBorder:getComputedStyle(node.querySelector('.settings-panel.active')).borderTopWidth,
          panelShadow:getComputedStyle(node.querySelector('.settings-panel.active')).boxShadow,
        }));
        expect(contentFrame.border).toBe('0px');
        expect(contentFrame.shadow).toBe('none');
        expect(contentFrame.background).not.toBe('rgb(249, 249, 249)');
        expect(contentFrame.panelBorder).toBe('0px');
        expect(contentFrame.panelShadow).toBe('none');
        const metrics=await mainMetrics();
        for(const metric of metrics){
          if(!metric.hidden) expect(metric.scrollWidth, `${id} ${metric.selector} overflow`).toBeLessThanOrEqual(metric.clientWidth+1);
        }
        if(id==='appearance'){
          const swatches=settings.locator('#settingsPanel_appearance [data-set-blissos-accent]');
          await settings.evaluate(root=>{root.style.left='20px'; root.style.width='1500px';});
          const sizes=await swatches.evaluateAll(nodes=>nodes.map(node=>{
            const r=node.getBoundingClientRect();
            const c=node.querySelector('.color-circle').getBoundingClientRect();
            const style=getComputedStyle(node);
            return { x:r.left,y:r.top,width:r.width,height:r.height,circleWidth:c.width,circleHeight:c.height,paddingTop:style.paddingTop,paddingBottom:style.paddingBottom };
          }));
          for(const size of sizes){
            expect(size.width).toBeLessThan(78);
            expect(size.width).toBeGreaterThan(30);
            expect(size.height).toBe(44);
            expect(size.circleWidth).toBeCloseTo(20,0);
            expect(size.circleHeight).toBeCloseTo(20,0);
            expect(size.paddingTop).toBe('3px');
            expect(size.paddingBottom).toBe('2px');
          }
          expect(new Set(sizes.map(size=>Math.round(size.y))).size).toBe(1);
          const secondSwatch=swatches.nth(1);
          const thirdSwatch=swatches.nth(2);
          await secondSwatch.hover();
          const hoverBox=await secondSwatch.boundingBox();
          expect(hoverBox.width).toBeCloseTo(sizes[1].width,1);
          expect(hoverBox.height).toBeCloseTo(sizes[1].height,1);
          await thirdSwatch.click();
          const selectedBox=await thirdSwatch.boundingBox();
          expect(selectedBox.width).toBeCloseTo(sizes[2].width,1);
          expect(selectedBox.height).toBeCloseTo(sizes[2].height,1);
          await settings.screenshot({ path:`${captureDir}/aqua-${mode}-appearance-compact.png`, animations:'disabled' });
          await settings.evaluate(root=>{root.style.width=''; root.style.left='';});
          const carousel=settings.locator('#settingsPanel_appearance .wallpaper-strip');
          const carouselMetrics=await carousel.evaluate(node=>({client:node.clientWidth,scroll:node.scrollWidth,overflow:getComputedStyle(node).overflowX}));
          expect(carouselMetrics.overflow).toBe('auto');
          expect(carouselMetrics.scroll).toBeGreaterThan(carouselMetrics.client);
          await carousel.evaluate(node=>{node.scrollLeft=20;});
          await expect.poll(()=>carousel.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0);
          await settings.screenshot({ path:`${captureDir}/aqua-${mode}-appearance.png`, animations:'disabled' });
        }
        await settings.locator('[data-settings-nav="back"]').click();
        await expect(homeView).toBeVisible();
        await waitForAquaTransition(settings);
      }

      await page.setViewportSize({ width:700, height:760 });
      await expect(settings).toBeVisible();
      for(const metric of await mainMetrics()){
        if(!metric.hidden) expect(metric.scrollWidth, `narrow ${metric.selector} overflow`).toBeLessThanOrEqual(metric.clientWidth+1);
      }
      await settings.locator('[data-settings-open="appearance"]').click();
      await expect(settings.locator('#settingsPanel_appearance')).toBeVisible();
      await waitForAquaTransition(settings);
      await settings.screenshot({ path:`${captureDir}/aqua-${mode}-appearance-narrow.png`, animations:'disabled' });
    }
  });
}
