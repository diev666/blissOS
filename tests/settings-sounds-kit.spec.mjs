import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const origin='http://127.0.0.1:4174';
const captureDir='/private/tmp/bliss-u4-i-sounds-captures';
const variants=[
  { system:'bliss98', dark:false }, { system:'bliss98', dark:true },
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
  await startInstalledSession(page,{
    system:variant.system,
    dark:variant.dark,
    language:variant.dark?'en':'pt',
    displayName:'Sounds UI Kit Review',
    profileId:`u4-i-sounds-${variant.system}-${variant.dark?'dark':'light'}`,
  });
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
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

function rangeClass(system){
  return system==='bliss98'?'b98-range':system==='blissos'?'pui-range-input':'aqua-ui-slider-horizontal';
}

function soundToggle(panel,system){
  return system==='blissaqua'
    ? panel.locator('input.aqua-ui-switch[data-toggle-system-sounds]')
    : panel.locator('button[data-toggle-system-sounds]');
}

async function toggleValue(control,system){
  return system==='blissaqua'
    ? control.isChecked()
    : (await control.getAttribute('aria-pressed'))==='true';
}

async function setToggle(control,system,enabled){
  if(await toggleValue(control,system)!==enabled) await control.click();
  if(system==='blissaqua'){
    await expect(control).toBeChecked({checked:enabled});
    await expect(control).toHaveAttribute('aria-checked',String(enabled));
    await expect.poll(()=>control.evaluate(node=>Number(new DOMMatrixReadOnly(getComputedStyle(node,'::after').transform).m41.toFixed(2)))).toBe(enabled?19:0);
  } else {
    await expect(control).toHaveAttribute('aria-pressed',String(enabled));
  }
  const state=system==='blissaqua'
    ? control.locator('xpath=..').locator('.settings-boolean-state')
    : control.locator('.settings-boolean-state');
  const onLabel=system==='blissaqua'?/^(Enabled|Ativado)$/:/^(On|Ligado)$/;
  const offLabel=system==='blissaqua'?/^(Disabled|Desativado)$/:/^(Off|Desligado)$/;
  await expect(state.locator('[data-settings-state="on"]')).toHaveText(onLabel);
  await expect(state.locator('[data-settings-state="off"]')).toHaveText(offLabel);
  await expect(state.locator(`[data-settings-state="${enabled?'on':'off'}"]`)).toBeVisible();
  await expect(state.locator(`[data-settings-state="${enabled?'off':'on'}"]`)).toBeHidden();
}

function galleryRange(gallery,system){
  return system==='bliss98'
    ? gallery.locator('#sample-range')
    : system==='blissos'
      ? gallery.locator('#sample-slider')
      : gallery.locator('.gallery-card[data-component="slider-horizontal"] input.aqua-ui-slider-horizontal');
}

async function nativeRangeSignature(input){
  return input.evaluate(node=>{
    const properties=['height','appearance','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow','opacity'];
    const pseudo=selector=>{
      const style=getComputedStyle(node,selector);
      return Object.fromEntries(['height','width','marginTop','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow'].map(key=>[key,style[key]]));
    };
    const base=getComputedStyle(node);
    return {
      input:Object.fromEntries(properties.map(key=>[key,base[key]])),
      track:pseudo('::-webkit-slider-runnable-track'),
      thumb:pseudo('::-webkit-slider-thumb'),
    };
  });
}

async function platinumRangeSignature(input){
  return input.evaluate(node=>{
    const wrapper=node.closest('.pui-range-control');
    const css=(element,keys)=>{
      const style=getComputedStyle(element);
      return Object.fromEntries(keys.map(key=>[key,style[key]]));
    };
    return {
      track:css(wrapper.querySelector('.pui-range-track'),['height','backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','boxShadow']),
      thumb:css(wrapper.querySelector('.pui-range-thumb'),['width','height','backgroundColor','borderRadius']),
      svg:css(wrapper.querySelector('.pui-range-thumb svg'),['width','height','overflow']),
    };
  });
}

async function rangeSignature(input,system){
  return system==='blissos'?platinumRangeSignature(input):nativeRangeSignature(input);
}

function galleryToggle(gallery,system){
  return system==='bliss98'
    ? gallery.locator('.b98-gallery-card').filter({has:gallery.getByRole('heading',{name:'Selected row and toggle'})}).locator('.b98-toggle')
    : system==='blissos'
      ? gallery.locator('#sample-toggle')
      : gallery.locator('.gallery-card[data-component="switch"] input.aqua-ui-switch');
}

async function setGalleryToggle(control,system,enabled){
  if(system==='blissaqua'){
    await control.evaluate((node,value)=>{node.checked=value;node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));},enabled);
    await expect.poll(()=>control.evaluate(node=>Number(new DOMMatrixReadOnly(getComputedStyle(node,'::after').transform).m41.toFixed(2)))).toBe(enabled?19:0);
  }
  else await control.evaluate((node,value)=>node.setAttribute('aria-pressed',String(value)),enabled);
}

async function toggleSignature(control,system){
  return control.evaluate((node,system)=>{
    const read=(element,properties,pseudo=null)=>{
      const style=getComputedStyle(element,pseudo);
      return Object.fromEntries(properties.map(key=>[key,style[key]]));
    };
    const surface=['backgroundColor','backgroundImage','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow','fontFamily','fontSize','fontWeight','lineHeight','opacity'];
    return system==='blissaqua'
      ? {track:read(node,[...surface,'width','height']),thumbPseudo:read(node,['content','width','height','backgroundColor','backgroundImage','borderRadius','boxShadow','transform','opacity'],'::after')}
      : read(node,surface);
  },system);
}

async function setRangeValueByMouse(page,slider,expected){
  const box=await slider.boundingBox();
  expect(box,'range input has a hit-testable box').not.toBeNull();
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThanOrEqual(expected-5);
  await expect.poll(async()=>Number(await slider.inputValue())).toBeLessThanOrEqual(expected+5);
}

async function reenterSettings(page,system){
  await page.reload();
  const login=page.locator('#systemLogin');
  await expect(login).toBeVisible();
  await page.locator(system==='bliss98'?'#systemLoginEnter98':system==='blissos'?'#systemLoginProfile':'#systemLoginEnterX').click();
  await expect(page.locator('#desktop')).toBeVisible();
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  return settings;
}

for(const variant of variants){
  const mode=variant.dark?'dark':'light';
  const key=`${variant.system}-${mode}`;
  test(`Settings Sounds uses canonical kit controls and preserves audio preferences in ${key}`,async({page,context})=>{
    await isolate(context);
    const settings=await enterSettings(page,variant);
    const panel=await openPanel(settings,variant.system,'sound');
    const gallery=await context.newPage();
    const galleryFile=variant.system==='bliss98'?'bliss98-ui-gallery.html':variant.system==='blissos'?'platinum-ui-gallery.html':'aqua-ui-gallery.html';
    await gallery.goto(`${origin}/dev/${galleryFile}`);
    if(variant.dark) await gallery.locator(variant.system==='blissaqua'?'#gallery-mode':'#mode-toggle').click();

    const soundToggleControl=soundToggle(panel,variant.system);
    if(variant.system==='blissaqua'){
      await expect(soundToggleControl).toHaveClass(/(?:^|\s)aqua-ui-switch(?:\s|$)/);
      await expect(soundToggleControl).toHaveAttribute('role','switch');
      await expect(soundToggleControl).not.toHaveClass(/(?:^|\s)(?:aqua-ui-bevel|btn|bevel)(?:\s|$)/);
    } else {
      await expect(soundToggleControl).toHaveAttribute('aria-pressed',/^(true|false)$/);
      await expect(soundToggleControl).toHaveClass(new RegExp(`(?:^|\\s)${variant.system==='bliss98'?'b98-button b98-toggle':'pui-button pui-toggle'}(?:\\s|$)`));
      await expect(soundToggleControl).not.toHaveClass(/(?:^|\s)(?:btn|bevel)(?:\s|$)/);
    }

    const sampleToggle=galleryToggle(gallery,variant.system);
    const sliders={
      master:panel.locator('[data-sound-slider="master"]'),
      music:panel.locator('[data-sound-slider="music"]'),
      system:panel.locator('[data-sound-slider="system"]'),
    };
    for(const [name,slider] of Object.entries(sliders)){
      await expect(slider).toHaveClass(new RegExp(`(?:^|\\s)${rangeClass(variant.system)}(?:\\s|$)`));
      await expect(slider).not.toHaveClass(/(?:^|\s)retro-slider(?:\s|$)/);
      await expect(slider).toHaveAttribute('type','range');
      await expect(slider).toHaveAttribute('min','0');
      await expect(slider).toHaveAttribute('max','100');
      await expect(slider).toHaveAttribute('step','1');
      await expect(slider).toHaveAttribute('aria-labelledby',`settingsSound${name[0].toUpperCase()}${name.slice(1)}Label`);
      if(variant.system==='blissos'){
        await expect(slider).toHaveAttribute('data-pui-range-enhanced','true');
        await expect(slider.locator('xpath=..')).toHaveClass(/(?:^|\s)pui-range-control(?:\s|$)/);
        await expect(slider.locator('xpath=..').locator('.pui-range-track')).toHaveCount(1);
        await expect(slider.locator('xpath=..').locator('.pui-range-thumb svg')).toHaveCount(1);
      }
      const gallerySlider=galleryRange(gallery,variant.system);
      await page.mouse.move(1,1);
      await gallery.mouse.move(1,1);
      expect(await rangeSignature(slider,variant.system),`${key} ${name} slider presentation matches its official gallery`).toEqual(await rangeSignature(gallerySlider,variant.system));
      await slider.focus();
      await expect(slider).toBeFocused();
      await slider.press('Home');
      await expect.poll(async()=>Number(await slider.inputValue())).toBe(0);
      await slider.press('End');
      await expect.poll(async()=>Number(await slider.inputValue())).toBe(100);
      await setRangeValueByMouse(page,slider,50);
    }

    const toggleInitiallyEnabled=await toggleValue(soundToggleControl,variant.system);
    await setToggle(soundToggleControl,variant.system,toggleInitiallyEnabled);
    await setGalleryToggle(sampleToggle,variant.system,toggleInitiallyEnabled);
    expect(await toggleSignature(soundToggleControl,variant.system),`${key} System Sounds starts with the gallery's canonical state`).toEqual(await toggleSignature(sampleToggle,variant.system));
    await soundToggleControl.focus();
    await soundToggleControl.press('Space');
    await setToggle(soundToggleControl,variant.system,!toggleInitiallyEnabled);
    await setGalleryToggle(sampleToggle,variant.system,!toggleInitiallyEnabled);
    if(variant.system==='blissos'){
      await expect(soundToggleControl).toBeFocused();
      const focusStyle=await soundToggleControl.evaluate(node=>({style:getComputedStyle(node).outlineStyle,width:getComputedStyle(node).outlineWidth}));
      expect(focusStyle,`${key} Platinum toggle retains its keyboard focus indicator`).toEqual({style:'solid',width:'2px'});
      await soundToggleControl.evaluate(node=>node.blur());
    }
    expect(await toggleSignature(soundToggleControl,variant.system),`${key} System Sounds keyboard state matches the gallery`).toEqual(await toggleSignature(sampleToggle,variant.system));
    await soundToggleControl.click();
    await setToggle(soundToggleControl,variant.system,toggleInitiallyEnabled);
    await setGalleryToggle(sampleToggle,variant.system,toggleInitiallyEnabled);
    await page.mouse.move(1,1);
    await gallery.mouse.move(1,1);
    expect(await toggleSignature(soundToggleControl,variant.system),`${key} System Sounds mouse state matches the gallery`).toEqual(await toggleSignature(sampleToggle,variant.system));
    const appToggleBox=await soundToggleControl.boundingBox();
    const galleryToggleBox=await sampleToggle.boundingBox();
    expect(appToggleBox).not.toBeNull();
    expect(galleryToggleBox).not.toBeNull();
    await page.mouse.move(appToggleBox.x+appToggleBox.width/2,appToggleBox.y+appToggleBox.height/2);
    await gallery.mouse.move(galleryToggleBox.x+galleryToggleBox.width/2,galleryToggleBox.y+galleryToggleBox.height/2);
    expect(await toggleSignature(soundToggleControl,variant.system),`${key} System Sounds hover state matches the gallery`).toEqual(await toggleSignature(sampleToggle,variant.system));
    await page.mouse.move(1,1);
    await gallery.mouse.move(1,1);

    const values={master:sliders.master,music:sliders.music,system:sliders.system};
    await values.master.press('Home');
    await values.system.press('End');
    await expect(panel.locator('[data-sound-value="master"]')).toHaveText('0%');
    await expect(panel.locator('[data-sound-value="music"]')).toHaveText(/^(50|4[5-9]|5[1-5])%$/);
    await expect(panel.locator('[data-sound-value="system"]')).toHaveText('100%');

    await setToggle(soundToggleControl,variant.system,false);
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_system_sounds_enabled'))).toBe('0');
    await expect(panel.locator('[data-sound-value="master"]')).toHaveText('0%');
    await expect(panel.locator('[data-sound-value="system"]')).toHaveText('100%');
    await setToggle(soundToggleControl,variant.system,true);
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_system_sounds_enabled'))).toBe('1');
    await expect.poll(async()=>JSON.parse(await page.evaluate(()=>localStorage.getItem('bliss98_mp_state'))||'{}').vol).toBeGreaterThanOrEqual(0.45);
    await expect.poll(async()=>JSON.parse(await page.evaluate(()=>localStorage.getItem('bliss98_mp_state'))||'{}').vol).toBeLessThanOrEqual(0.55);
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_master_volume'))).toBe('0');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_system_volume'))).toBe('1');

    await panel.locator('#settingsSoundSystemLabel').scrollIntoViewIfNeeded();
    await settings.screenshot({path:`${captureDir}/${key}-sounds.png`,animations:'disabled'});
    const initialLabels={master:await panel.locator('[data-sound-value="master"]').innerText(),music:await panel.locator('[data-sound-value="music"]').innerText(),system:await panel.locator('[data-sound-value="system"]').innerText()};

    const systemPanel=await openPanel(settings,variant.system,'system');
    const otherSystem=variant.system==='bliss98'?'blissos':'bliss98';
    await systemPanel.locator(`[data-set-os-theme="${otherSystem}"]`).click();
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_os_theme'))).toBe(otherSystem);
    const otherSettings=page.locator('#win_settings');
    const otherSystemPanel=await openPanel(otherSettings,otherSystem,'system');
    await otherSystemPanel.locator(`[data-set-os-theme="${variant.system}"]`).click();
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_os_theme'))).toBe(variant.system);
    const restoredSettings=page.locator('#win_settings');
    const restoredPanel=await openPanel(restoredSettings,variant.system,'sound');
    await expect(restoredPanel.locator('[data-sound-value="master"]')).toHaveText(initialLabels.master);
    await expect(restoredPanel.locator('[data-sound-value="music"]')).toHaveText(initialLabels.music);
    await expect(restoredPanel.locator('[data-sound-value="system"]')).toHaveText(initialLabels.system);
    await expect.poll(()=>toggleValue(soundToggle(restoredPanel,variant.system),variant.system)).toBe(true);

    await page.setViewportSize({width:760,height:560});
    await expect.poll(async()=>{
      const content=await restoredSettings.locator('.content').boundingBox();
      const row=await restoredPanel.locator('[data-sound-slider="master"]').boundingBox();
      return !!content&&!!row&&row.x>=content.x-1&&row.x+row.width<=content.x+content.width+1;
    }).toBe(true);

    const reloaded=await reenterSettings(page,variant.system);
    const reloadedPanel=await openPanel(reloaded,variant.system,'sound');
    await expect(reloadedPanel.locator('[data-sound-value="master"]')).toHaveText(initialLabels.master);
    await expect(reloadedPanel.locator('[data-sound-value="music"]')).toHaveText(initialLabels.music);
    await expect(reloadedPanel.locator('[data-sound-value="system"]')).toHaveText(initialLabels.system);
    await expect.poll(()=>toggleValue(soundToggle(reloadedPanel,variant.system),variant.system)).toBe(true);
  });
}
