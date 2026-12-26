import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { enterSavedSystemLogin, startInstalledSession } from './helpers/system-session.mjs';

const origin='http://127.0.0.1:4174';
const captureDir='/private/tmp/bliss-u4-i-dock-control-strip-r3-captures';
const variants=[
  { system:'blissos', dark:false }, { system:'blissos', dark:true },
  { system:'blissaqua', dark:false }, { system:'blissaqua', dark:true },
];
await mkdir(captureDir,{recursive:true});

async function isolate(context){
  await context.route('**/*',route=>{
    try { return new URL(route.request().url()).origin===origin ? route.continue() : route.abort(); }
    catch { return route.abort(); }
  });
  await context.routeWebSocket('**/*',socket=>socket.close());
}

async function enterSettings(page,variant){
  await page.setViewportSize({width:1280,height:850});
  await page.addInitScript(()=>{
    localStorage.setItem('bliss98_scanlines','0');
    localStorage.setItem('bliss98_oldcrt','0');
    localStorage.setItem('bliss98_retro_glow','0');
  });
  await startInstalledSession(page,{
    system:variant.system,
    dark:variant.dark,
    language:variant.dark?'en':'pt',
    displayName:'Dock & Control Strip Kit Review',
    profileId:`u4-i-dock-kit-${variant.system}-${variant.dark?'dark':'light'}`,
  });
  await page.evaluate(()=>{
    document.body.classList.remove('scanlines','old-crt','retro-glow');
    document.documentElement.classList.remove('old-crt');
  });
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  await waitForSettingsMotion(settings);
  return settings;
}

async function openPanel(settings,system,tab){
  const panel=settings.locator(`#settingsPanel_${tab}`);
  if(system==='blissaqua'){
    if(!(await panel.evaluate(node=>node.classList.contains('active')))){
      const home=settings.locator('[data-settings-home]');
      if(!(await home.isVisible())) await settings.locator('[data-settings-show-all]').click();
      await settings.locator(`[data-settings-open="${tab}"]`).click();
    }
  } else if(!(await panel.evaluate(node=>node.classList.contains('active')))){
    await settings.locator(`.settings-tab[data-tab="${tab}"]`).click();
  }
  await expect(panel).toHaveClass(/active/);
  return panel;
}

async function waitForSettingsMotion(settings){
  await settings.evaluate(async node=>{
    const active=node.getAnimations({subtree:true}).filter(animation=>{
      const timing=animation.effect?.getTiming();
      return animation.playState==='running'&&timing?.iterations!==Infinity;
    });
    await Promise.all(active.map(animation=>animation.finished.catch(()=>{})));
  });
}

function gallerySlider(gallery,system){
  return system==='blissos'
    ? gallery.locator('#sample-slider')
    : gallery.locator('.gallery-card[data-component="slider-directional"] input.aqua-ui-slider-directional');
}

async function captureDockGeometry(panel,system){
  return panel.evaluate((node,systemName)=>{
    const sliderNames=systemName==='blissos'?['size','opacity']:['size','magnification','opacity'];
    const rect=element=>{
      const box=element.getBoundingClientRect();
      return {x:box.x,y:box.y,width:box.width,height:box.height,right:box.right,bottom:box.bottom,cssWidth:Number.parseFloat(getComputedStyle(element).width),offsetWidth:element.offsetWidth};
    };
    const sliders=Object.fromEntries(sliderNames.map(name=>{
      const input=node.querySelector(`[data-dock-slider="${name}"]`);
      const wrap=input.closest('.settings-dock-slider-wrap');
      const rail=input.closest('.pui-range-control')||input;
      const puiThumb=rail.querySelector('.pui-range-thumb');
      const thumbWidth=puiThumb?.offsetWidth||(input.classList.contains('aqua-ui-slider-directional')?19:Number.parseFloat(getComputedStyle(input,'::-webkit-slider-thumb').width)||19);
      const wrapStyle=getComputedStyle(wrap);
      const marker=getComputedStyle(wrap,'::after');
      const ratio=Number.parseFloat(wrapStyle.getPropertyValue('--dock-default-pct'))/100;
      const railBox=rect(rail),wrapBox=rect(wrap);
      const railLeft=rail.offsetParent===wrap?rail.offsetLeft-wrap.clientLeft:0;
      const formula=railLeft+thumbWidth/2+(rail.offsetWidth-thumbWidth)*ratio;
      const block=input.closest('.settings-dock-block');
      const scale=block.querySelector('.settings-dock-scale');
      const scaleLabels=scale.querySelectorAll(':scope > span');
      const scaleBefore=getComputedStyle(scale,'::before');
      const scaleAfter=getComputedStyle(scale,'::after');
      return [name,{
        value:Number(input.value), defaultPercent:ratio*100,
        rail:railBox, thumbWidth,
        marker:{display:marker.display,left:wrapStyle.getPropertyValue('--dock-marker-left').trim(),formula},
        scale:{...rect(scale),labelStartDelta:scaleLabels[0].getBoundingClientRect().left-railBox.x,labelEndDelta:railBox.right-scaleLabels[scaleLabels.length-1].getBoundingClientRect().right,before:{width:scaleBefore.width,height:scaleBefore.height,left:scaleBefore.left,right:scaleBefore.right,top:scaleBefore.top,color:scaleBefore.backgroundColor},after:{width:scaleAfter.width,height:scaleAfter.height,left:scaleAfter.left,right:scaleAfter.right,top:scaleAfter.top,color:scaleAfter.backgroundColor}},
        row:{...rect(input.closest('.settings-dock-row')),columns:getComputedStyle(input.closest('.settings-dock-row')).gridTemplateColumns,gap:getComputedStyle(input.closest('.settings-dock-row')).columnGap},
        separator:getComputedStyle(block).borderTopWidth,
      }];
    }));
    const layout=node.querySelector('.settings-dock-layout');
    return {system:systemName,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},layout:rect(layout),layoutTransform:getComputedStyle(layout).transform,sliders};
  },system);
}

function numberFromCss(value){
  const parsed=Number.parseFloat(value);
  return Number.isFinite(parsed)?parsed:0;
}

async function verifyR3Geometry(panel,system,key){
  const snapshot=await captureDockGeometry(panel,system);
  const expectedRail=system==='blissos'?300:253;
  const expectedLayout=system==='blissos'?414:337;
  expect(snapshot.layout.cssWidth,`${key} R3 composition CSS width`).toBe(expectedLayout);
  expect(snapshot.sliders.size.defaultPercent,`${key} Size marker default remains 58%`).toBeCloseTo(58,5);
  expect(snapshot.sliders.opacity.defaultPercent,`${key} hidden Opacity marker keeps its 100% reference`).toBeCloseTo(100,5);
  if(system==='blissaqua') expect(snapshot.sliders.magnification.defaultPercent,`${key} Magnification marker default remains 60%`).toBeCloseTo(60,5);
  for(const [name,geometry] of Object.entries(snapshot.sliders)){
    expect(geometry.rail.cssWidth,`${key} ${name} rail CSS width`).toBe(expectedRail);
    expect(geometry.marker.display,`${key} ${name} marker visibility`).toBe(name==='size'||(system==='blissaqua'&&name==='magnification')?'block':'none');
    const markerLeft=numberFromCss(geometry.marker.left);
    if(geometry.marker.display==='block') expect(markerLeft,`${key} ${name} marker uses the approved thumb-center formula`).toBeCloseTo(geometry.marker.formula,1);
    expect(geometry.scale.before.width,`${key} ${name} start marker width`).toBe('1px');
    expect(geometry.scale.before.height,`${key} ${name} start marker height`).toBe('4px');
    expect(geometry.scale.after.width,`${key} ${name} end marker width`).toBe('1px');
    expect(geometry.scale.after.height,`${key} ${name} end marker height`).toBe('4px');
    expect(geometry.scale.before.color,`${key} ${name} start tick has a neutral gray`).not.toBe('rgba(0, 0, 0, 0)');
    expect(geometry.scale.after.color,`${key} ${name} end tick has a neutral gray`).toBe(geometry.scale.before.color);
    if(system==='blissaqua') expect(geometry.separator,`${key} Aqua Dock removes row separators`).toBe('0px');
    else expect(Number.parseFloat(geometry.separator),`${key} Platinum separators remain`).toBeGreaterThan(0);
    expect(geometry.row.columns,`${key} ${name} uses the approved label and rail columns`).toContain(system==='blissos'?'102px':'65px');
    expect(geometry.row.gap,`${key} ${name} uses the approved label gap`).toBe(system==='blissos'?'12px':'19px');
    expect(geometry.scale.labelStartDelta,`${key} ${name} start label aligns with the rail`).toBeCloseTo(system==='blissos'?0:1,0);
    expect(geometry.scale.labelEndDelta,`${key} ${name} end label aligns with the rail`).toBeCloseTo(system==='blissos'?0:1,0);
  }
  if(system==='blissaqua'){
    expect(snapshot.layoutTransform,`${key} Aqua Dock applies the approved left offset`).toContain('-37');
    expect(snapshot.sliders.size.thumbWidth,`${key} Aqua directional thumb width`).toBe(19);
    expect(snapshot.sliders.size.scale.before.left,`${key} Aqua start tick aligns to thumb travel`).toBe('93px');
    expect(snapshot.sliders.size.scale.after.right,`${key} Aqua end tick aligns to thumb travel`).toBe('9px');
  } else {
    expect(snapshot.sliders.size.thumbWidth,`${key} PUI thumb width`).toBe(21);
    expect(snapshot.sliders.size.scale.before.left,`${key} Platinum start tick aligns to thumb travel`).toBe('124px');
    expect(snapshot.sliders.size.scale.after.right,`${key} Platinum end tick aligns to thumb travel`).toBe('10px');
  }
  return snapshot;
}

async function rangeSignature(input,system){
  if(system==='blissos') return input.evaluate(node=>{
    const wrapper=node.closest('.pui-range-control');
    const style=(element,keys)=>Object.fromEntries(keys.map(key=>[key,getComputedStyle(element)[key]]));
    return {
      track:style(wrapper.querySelector('.pui-range-track'),['height','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','boxShadow']),
      thumb:style(wrapper.querySelector('.pui-range-thumb'),['width','height','backgroundColor','borderRadius']),
      svg:style(wrapper.querySelector('.pui-range-thumb svg'),['width','height','overflow']),
    };
  });
  return input.evaluate(node=>{
    const keys=['height','appearance','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow','opacity'];
    const pseudo=selector=>{
      const style=getComputedStyle(node,selector);
      return Object.fromEntries(['height','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow'].map(key=>[key,style[key]]));
    };
    const base=getComputedStyle(node);
    return {input:Object.fromEntries(keys.map(key=>[key,base[key]])),track:pseudo('::-webkit-slider-runnable-track'),thumb:pseudo('::-webkit-slider-thumb')};
  });
}

async function checkboxSignature(input){
  return input.evaluate(node=>{
    const style=getComputedStyle(node);
    const pseudo=getComputedStyle(node,'::after');
    const keys=['width','height','appearance','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow','opacity'];
    const checkKeys=['content','width','height','transform','opacity',...(node.checked?['borderLeftWidth','borderBottomWidth','borderLeftColor','borderBottomColor']:[])];
    return {
      input:Object.fromEntries(keys.map(key=>[key,style[key]])),
      check:Object.fromEntries(checkKeys.map(key=>[key,pseudo[key]])),
    };
  });
}

async function setRangeByMouse(page,slider,value){
  const box=await slider.boundingBox();
  expect(box,'slider has an interactive hit region').not.toBeNull();
  await page.mouse.click(box.x+box.width*(value/100),box.y+box.height/2);
  await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThanOrEqual(value-6);
  await expect.poll(async()=>Number(await slider.inputValue())).toBeLessThanOrEqual(value+6);
}

async function verifyRange(page,slider,gallerySample,system,key){
  await expect(slider).toHaveAttribute('type','range');
  await expect(slider).toHaveAttribute('min','0');
  await expect(slider).toHaveAttribute('max','100');
  await expect(slider).toHaveAttribute('step','1');
  await expect(slider).toHaveAttribute('aria-labelledby',/.+/);
  if(system==='blissos'){
    await expect(slider).toHaveClass(/(?:^|\s)pui-range-input(?:\s|$)/);
    await expect(slider.locator('xpath=..')).toHaveClass(/(?:^|\s)pui-range-control(?:\s|$)/);
    await expect(slider).toHaveAttribute('data-pui-range-enhanced','true');
    await expect(slider.locator('xpath=..').locator('.pui-range-track')).toHaveCount(1);
    await expect(slider.locator('xpath=..').locator('.pui-range-thumb svg')).toHaveCount(1);
  } else {
    await expect(slider).toHaveClass(/(?:^|\s)aqua-ui-slider-directional(?:\s|$)/);
    await expect(slider).not.toHaveClass(/aqua-ui-slider-horizontal/);
    await expect(slider).not.toHaveClass(/(?:^|\s)retro-slider(?:\s|$)/);
  }
  await page.mouse.move(1,1);
  await gallerySample.page().mouse.move(1,1);
  expect(await rangeSignature(slider,system),`${key} computed slider style matches the official gallery`).toEqual(await rangeSignature(gallerySample,system));
  await slider.focus();
  await expect(slider).toBeFocused();
  await slider.press('Home');
  await expect(slider).toHaveValue('0');
  await slider.press('End');
  await expect(slider).toHaveValue('100');
  await setRangeByMouse(page,slider,50);
}

async function switchSystem(settings,from,to){
  await openPanel(settings,from,'system');
  await settings.locator(`#settingsPanel_system [data-set-os-theme="${to}"]`).click();
  await expect(settings.locator('#settingsPanel_system')).toHaveClass(/active/);
  await expect(settings.locator(`[data-set-os-theme="${to}"]`)).toHaveAttribute('aria-pressed','true');
}

for(const variant of variants){
  const mode=variant.dark?'dark':'light';
  const key=`${variant.system}-${mode}`;
  test(`Settings Dock/Control Strip uses canonical controls and preserves preferences in ${key}`,async({page,context})=>{
    test.setTimeout(90_000);
    await isolate(context);
    const settings=await enterSettings(page,variant);
    let panel=await openPanel(settings,variant.system,'dock');
    await waitForSettingsMotion(settings);
    const gallery=await context.newPage();
    const galleryFile=variant.system==='blissos'?'platinum-ui-gallery.html':'aqua-ui-gallery.html';
    await gallery.goto(`${origin}/dev/${galleryFile}`);
    if(variant.dark) await gallery.locator(variant.system==='blissaqua'?'#gallery-mode':'#mode-toggle').click();

    const sliders=Object.fromEntries(['size','opacity',...(variant.system==='blissaqua'?['magnification']:[])].map(name=>[name,panel.locator(`[data-dock-slider="${name}"]`)]));
    const magnification=panel.locator('[data-dock-toggle="magnification"]');
    const autoHide=panel.locator('[data-dock-toggle="autohide"]');
    await expect(panel.locator('.settings-panel-header')).toBeVisible();
    await expect(sliders.size).toHaveCount(1);
    await expect(sliders.opacity).toHaveCount(1);
    await expect(sliders.size).toHaveAttribute('aria-labelledby','settingsDockSizeLabel');
    await expect(sliders.opacity).toHaveAttribute('aria-labelledby','settingsDockOpacityLabel');

    const dock=page.locator('#blissosDock');
    const strip=page.locator('#platinumControlStrip');
    if(variant.system==='blissos'){
      await expect(panel.locator('strong').first()).toHaveText('Control Strip');
      await expect(sliders.size).toHaveClass(/(?:^|\s)pui-range-input(?:\s|$)/);
      await expect(sliders.opacity).toHaveClass(/(?:^|\s)pui-range-input(?:\s|$)/);
      await expect(magnification).toHaveCount(0);
      await expect(autoHide).toHaveCount(0);
    } else {
      await expect(panel.locator('strong').first()).toHaveText('Dock');
      await expect(dock).toBeVisible();
      await expect(sliders.magnification).toBeVisible();
      await expect(magnification).toHaveClass(/(?:^|\s)aqua-ui-checkbox(?:\s|$)/);
      await expect(autoHide).toHaveClass(/(?:^|\s)aqua-ui-checkbox(?:\s|$)/);
      await expect(magnification).not.toHaveClass(/aqua-ui-switch/);
      await expect(autoHide).not.toHaveClass(/aqua-ui-switch/);
    }

    const initialGeometry=await verifyR3Geometry(panel,variant.system,key);
    expect(initialGeometry.sliders.size.value,`${key} existing Size preference is preserved`).toBe(variant.system==='blissaqua'?73:58);
    expect(initialGeometry.sliders.opacity.value,`${key} approved Opacity default is preserved`).toBe(100);
    if(variant.system==='blissaqua'){
      expect(initialGeometry.sliders.magnification.value,`${key} approved Magnification default is preserved`).toBe(60);
      await expect(magnification).toBeChecked();
      await expect(autoHide).not.toBeChecked();
    }
    await panel.screenshot({path:`${captureDir}/${key}-dock.png`,animations:'disabled'});
    await writeFile(`${captureDir}/${key}-measurements.json`,JSON.stringify(initialGeometry,null,2));

    if(variant.system==='blissaqua'){
      const galleryCheckbox=gallery.locator('.gallery-card[data-component="checkbox"] input.aqua-ui-checkbox');
      await expect(galleryCheckbox).toHaveCount(1);
      for(const checkbox of [magnification,autoHide]){
        await galleryCheckbox.uncheck();
        if(await checkbox.isChecked()) await checkbox.uncheck();
        await expect(checkbox).not.toBeChecked();
        await page.mouse.move(1,1);
        await gallery.mouse.move(1,1);
        expect(await checkboxSignature(checkbox),`${key} unchecked Dock checkbox matches the Aqua gallery`).toEqual(await checkboxSignature(galleryCheckbox));
        await checkbox.focus();
        await checkbox.press('Space');
        await expect(checkbox).toBeChecked();
        const outline=await checkbox.evaluate(node=>({style:getComputedStyle(node).outlineStyle,width:getComputedStyle(node).outlineWidth}));
        expect(outline,`${key} Aqua checkbox exposes visible keyboard focus`).toEqual({style:'solid',width:'2px'});
        await galleryCheckbox.check();
        await page.mouse.move(1,1);
        await gallery.mouse.move(1,1);
        expect(await checkboxSignature(checkbox),`${key} checked Dock checkbox matches the Aqua gallery`).toEqual(await checkboxSignature(galleryCheckbox));
        await checkbox.uncheck();
      }
      await expect(sliders.magnification).toBeDisabled();
      await magnification.check();
      await expect(sliders.magnification).toBeEnabled();
    }

    for(const [name,slider] of Object.entries(sliders)){
      if(name==='magnification') await expect(slider).toBeEnabled();
      const markerBefore=name==='magnification'||name==='size'?await slider.evaluate(node=>getComputedStyle(node.closest('.settings-dock-slider-wrap')).getPropertyValue('--dock-marker-left').trim()):null;
      await verifyRange(page,slider,gallerySlider(gallery,variant.system),variant.system,key);
      if(markerBefore){
        await expect.poll(()=>slider.evaluate(node=>getComputedStyle(node.closest('.settings-dock-slider-wrap')).getPropertyValue('--dock-marker-left').trim())).toBe(markerBefore);
      }
      if(variant.system==='blissos'){
        const wrapper=slider.locator('xpath=..');
        const offset=()=>wrapper.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--pui-range-thumb-offset'))||0);
        await slider.focus();
        await slider.press('Home');
        await expect.poll(offset).toBe(0);
        await slider.press('End');
        await expect.poll(offset).toBeGreaterThan(0);
        await setRangeByMouse(page,slider,50);
        await expect.poll(offset).toBeGreaterThan(0);
      }
    }

    const dockLayout=panel.locator('.settings-dock-layout');
    const layout=await dockLayout.boundingBox();
    expect(layout).not.toBeNull();
    for(const slider of Object.values(sliders)){
      const box=await slider.boundingBox();
      expect(box,`${key} slider remains measurable`).not.toBeNull();
      expect(box.x,`${key} slider begins inside the Settings panel`).toBeGreaterThanOrEqual(layout.x-1);
      expect(box.x+box.width,`${key} slider ends inside the Settings panel`).toBeLessThanOrEqual(layout.x+layout.width+1);
    }
    if(variant.system==='blissos'){
      const initialHeight=(await strip.boundingBox()).height;
      await sliders.size.focus();
      await sliders.size.press('Home');
      await expect.poll(async()=>(await strip.boundingBox()).height).toBeLessThan(initialHeight);
      const minimumHeight=(await strip.boundingBox()).height;
      await sliders.size.press('End');
      await expect.poll(async()=>(await strip.boundingBox()).height).toBeGreaterThan(minimumHeight);
      await sliders.opacity.focus();
      await sliders.opacity.press('Home');
      await expect(strip).toHaveCSS('opacity','0');
      await sliders.opacity.press('ArrowRight');
      await expect(strip).toHaveCSS('opacity','0.01');
      await sliders.opacity.press('End');
      await expect(strip).toHaveCSS('opacity','1');
    } else {
      await expect.poll(()=>dock.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--blissos-dock-scale')))).toBeGreaterThan(0);
      await sliders.size.focus();
      await sliders.size.press('Home');
      const minScale=await dock.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--blissos-dock-scale')));
      await sliders.size.press('End');
      await expect.poll(()=>dock.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--blissos-dock-scale')))).toBeGreaterThan(minScale);
      await sliders.opacity.focus();
      await sliders.opacity.press('Home');
      await expect.poll(()=>dock.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--blissos-dock-opacity')))).toBe(0);
      await sliders.opacity.press('ArrowRight');
      await expect.poll(()=>dock.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--blissos-dock-opacity')))).toBe(0.01);
      await sliders.opacity.press('End');
      await expect.poll(()=>dock.evaluate(node=>Number.parseFloat(getComputedStyle(node).getPropertyValue('--blissos-dock-opacity')))).toBe(1);
      await sliders.magnification.focus();
      await sliders.magnification.press('End');
      await expect(sliders.magnification).toHaveValue('100');
      await magnification.uncheck();
      await expect(sliders.magnification).toBeDisabled();
      await autoHide.check();
      await expect(dock).toHaveClass(/dock-autohide/);
    }

    let profiles=await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_os_profiles')||'{}'));
    const ownProfile=profiles[variant.system];
    expect(ownProfile.dockSize).toBe(Number(await sliders.size.inputValue()));
    expect(ownProfile.dockOpacity).toBe(Number(await sliders.opacity.inputValue()));
    if(variant.system==='blissaqua'){
      expect(ownProfile).toMatchObject({dockMagnification:false,dockAutoHide:true,dockMagnificationStrength:100});
    }

    const otherSystem=variant.system==='blissos'?'blissaqua':'blissos';
    await switchSystem(settings,variant.system,otherSystem);
    panel=await openPanel(settings,otherSystem,'dock');
    await switchSystem(settings,otherSystem,variant.system);
    panel=await openPanel(settings,variant.system,'dock');
    await expect(panel.locator('[data-dock-slider="size"]')).toHaveValue(String(ownProfile.dockSize));
    await expect(panel.locator('[data-dock-slider="opacity"]')).toHaveValue(String(ownProfile.dockOpacity));
    profiles=await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_os_profiles')||'{}'));
    expect(profiles[variant.system]).toMatchObject({dockSize:ownProfile.dockSize,dockOpacity:ownProfile.dockOpacity});
    if(variant.system==='blissaqua') expect(profiles.blissaqua).toMatchObject({dockMagnification:false,dockAutoHide:true,dockMagnificationStrength:100});

    await page.reload();
    await enterSavedSystemLogin(page,variant.system);
    const restored=page.locator('#win_settings');
    await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
    await expect(restored).toBeVisible();
    panel=await openPanel(restored,variant.system,'dock');
    await expect(panel.locator('[data-dock-slider="size"]')).toHaveValue(String(ownProfile.dockSize));
    await expect(panel.locator('[data-dock-slider="opacity"]')).toHaveValue(String(ownProfile.dockOpacity));
    if(variant.system==='blissaqua'){
      await expect(panel.locator('[data-dock-slider="magnification"]')).toHaveValue('100');
      await expect(panel.locator('[data-dock-toggle="magnification"]')).not.toBeChecked();
      await expect(panel.locator('[data-dock-toggle="autohide"]')).toBeChecked();
    }
    const maximize=restored.locator('.wctl[data-action="max"]').first();
    if(await maximize.count()){
      await maximize.click();
      await expect(restored).toBeVisible();
      await waitForSettingsMotion(restored);
      const maximizedGeometry=await captureDockGeometry(panel,variant.system);
      for(const geometry of Object.values(maximizedGeometry.sliders)) expect(geometry.rail.cssWidth,`${key} maximized rail remains capped`).toBeLessThanOrEqual(variant.system==='blissos'?300:253);
      await maximize.click();
      await expect(restored).toBeVisible();
      await waitForSettingsMotion(restored);
    }
    await page.setViewportSize({width:480,height:720});
    await waitForSettingsMotion(restored);
    await expect(restored).toBeVisible();
    const narrowPanel=await panel.boundingBox();
    const narrowLayout=await restored.locator('.settings-dock-layout').boundingBox();
    expect(narrowPanel,`${key} Settings panel remains measurable in a narrow viewport`).not.toBeNull();
    expect(narrowLayout,`${key} Dock controls remain measurable in a narrow viewport`).not.toBeNull();
    expect(narrowLayout.x,`${key} Dock controls stay inside the panel at 480 px`).toBeGreaterThanOrEqual(narrowPanel.x-1);
    expect(narrowLayout.x+narrowLayout.width,`${key} Dock controls do not overflow horizontally at 480 px`).toBeLessThanOrEqual(narrowPanel.x+narrowPanel.width+1);
    for(const slider of Object.values(sliders)) await expect(slider).toBeVisible();
    const narrowGeometry=await captureDockGeometry(panel,variant.system);
    for(const geometry of Object.values(narrowGeometry.sliders)) expect(geometry.rail.width,`${key} narrow rail adapts and remains usable`).toBeLessThanOrEqual(variant.system==='blissos'?300:253);
  });
}

for(const dark of [false,true]){
  const mode=dark?'dark':'light';
  test(`Dock default markers remain measured after system switching in ${mode}`,async({page,context})=>{
    test.setTimeout(90_000);
    await isolate(context);
    let settings=await enterSettings(page,{system:'blissaqua',dark});

    const readMarkers=async(panel,phase)=>{
      const result=await panel.evaluate(node=>Object.fromEntries(['size','magnification'].map(name=>{
        const input=node.querySelector(`[data-dock-slider="${name}"]`);
        const wrapper=input?.closest('.settings-dock-slider-wrap');
        const rail=input?.closest('.pui-range-control')||input;
        if(!input||!wrapper||!rail) return [name,{present:false}];
        const thumbWidth=input.classList.contains('aqua-ui-slider-directional')?19:rail.querySelector('.pui-range-thumb')?.offsetWidth||19;
        const ratio=Number.parseFloat(getComputedStyle(wrapper).getPropertyValue('--dock-default-pct'))/100;
        const expected=rail.offsetLeft+(thumbWidth/2)+(rail.offsetWidth-thumbWidth)*ratio;
        const marker=getComputedStyle(wrapper).getPropertyValue('--dock-marker-left').trim();
        return [name,{present:true,visible:rail.getBoundingClientRect().width>0,railWidth:rail.offsetWidth,marker,expected}];
      })));
      console.log(`Dock marker geometry ${phase} ${mode}: ${JSON.stringify(result)}`);
      for(const name of ['size','magnification']){
        expect(result[name].present,`${phase} ${name} marker control exists`).toBe(true);
        expect(result[name].visible,`${phase} ${name} rail is rendered`).toBe(true);
        expect(result[name].railWidth,`${phase} ${name} rail has measurable width`).toBeGreaterThan(0);
        expect(Number.parseFloat(result[name].marker),`${phase} ${name} marker is positioned from the thumb travel geometry`).toBeCloseTo(result[name].expected,1);
      }
      return result;
    };

    let panel=await openPanel(settings,'blissaqua','dock');
    await waitForSettingsMotion(settings);
    await readMarkers(panel,'initial');

    for(const target of ['blissos','bliss98','blissos','bliss98']){
      await openPanel(settings,'blissaqua','system');
      await settings.locator(`#settingsPanel_system [data-set-os-theme="${target}"]`).click();
      await expect(settings.locator('#settingsPanel_system')).toHaveClass(/active/);
      await settings.locator('#settingsPanel_system [data-set-os-theme="blissaqua"]').click();
      await expect(settings.locator('#settingsPanel_system')).toHaveClass(/active/);
      panel=await openPanel(settings,'blissaqua','dock');
      await waitForSettingsMotion(settings);
      await readMarkers(panel,`after X-to-${target}-to-X`);

      await settings.locator('.title-controls [data-action="close"]').click();
      await expect(settings).toHaveCount(0);
      await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
      settings=page.locator('#win_settings');
      await expect(settings).toBeVisible();
      await waitForSettingsMotion(settings);
      panel=await openPanel(settings,'blissaqua','dock');
      await waitForSettingsMotion(settings);
      await readMarkers(panel,`after close-reopen following ${target}`);
    }

    const resizeHandle=settings.locator('.resize');
    const resizeBounds=await resizeHandle.boundingBox();
    expect(resizeBounds,'Settings exposes its native resize handle').not.toBeNull();
    const windowBeforeResize=await settings.boundingBox();
    await page.mouse.move(resizeBounds.x+resizeBounds.width-1,resizeBounds.y+resizeBounds.height-1);
    await page.mouse.down();
    await page.mouse.move(resizeBounds.x+resizeBounds.width-141,resizeBounds.y+resizeBounds.height-101,{steps:5});
    await page.mouse.up();
    const windowAfterResize=await settings.boundingBox();
    expect(windowAfterResize.width,`${mode} Settings window resized horizontally`).toBeLessThan(windowBeforeResize.width-50);
    expect(windowAfterResize.height,`${mode} Settings window resized vertically`).toBeLessThan(windowBeforeResize.height-30);
    await readMarkers(panel,'after manual resize');

    for(const name of ['size','magnification']){
      const slider=panel.locator(`[data-dock-slider="${name}"]`);
      const wrapper=slider.locator('xpath=..');
      const markerBefore=await wrapper.evaluate(node=>getComputedStyle(node).getPropertyValue('--dock-marker-left').trim());
      await slider.focus();
      await slider.press('Home');
      await expect(slider).toHaveValue('0');
      expect(await wrapper.evaluate(node=>getComputedStyle(node).getPropertyValue('--dock-marker-left').trim()),`${name} marker remains fixed at minimum`).toBe(markerBefore);
      await slider.press('End');
      await expect(slider).toHaveValue('100');
      expect(await wrapper.evaluate(node=>getComputedStyle(node).getPropertyValue('--dock-marker-left').trim()),`${name} marker remains fixed at maximum`).toBe(markerBefore);
    }
  });
}
