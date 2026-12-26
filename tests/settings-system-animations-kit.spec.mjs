import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const origin = 'http://127.0.0.1:4174';
const captureDir = process.env.BLISS_SETTINGS_SYSTEM_ANIMATIONS_CAPTURE_DIR
  || '/private/tmp/bliss-u4-i-system-animations-captures';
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

async function openSettings(page, variant){
  await page.setViewportSize({ width:1280, height:850 });
  await startInstalledSession(page, {
    system:variant.system,
    dark:variant.dark,
    language:variant.dark ? 'en' : 'pt',
    displayName:'System and Animations Kit Review',
    profileId:`u4-i-system-animations-${variant.system}-${variant.dark ? 'dark' : 'light'}`,
  });
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  return settings;
}

async function openPanel(settings, system, tab){
  const panel=settings.locator(`#settingsPanel_${tab}`);
  if(system === 'blissaqua'){
    if(!(await panel.evaluate(node=>node.classList.contains('active')))){
      const home=settings.locator('[data-settings-home]');
      if(!(await home.isVisible())) await settings.locator('[data-settings-show-all]').click();
      await settings.locator(`[data-settings-open="${tab}"]`).click();
    }
  } else {
    await settings.locator(`.settings-tab[data-tab="${tab}"]`).click();
  }
  await expect(panel).toHaveClass(/active/);
  return panel;
}

function selectionClasses(system){
  if(system === 'bliss98') return ['b98-button','b98-toggle'];
  if(system === 'blissos') return ['pui-button','pui-toggle'];
  return ['aqua-ui-push'];
}

function booleanControl(panel, name){
  return panel.locator(`[data-set-${name}]`);
}

async function currentBooleanValue(control, system){
  return system === 'blissaqua'
    ? control.isChecked()
    : (await control.getAttribute('aria-pressed')) === 'true';
}

async function setBooleanValue(control, system, enabled){
  const wasEnabled=await currentBooleanValue(control, system);
  if(wasEnabled !== enabled) await control.click();
  if(system === 'blissaqua'){
    await expect(control).toBeChecked({ checked:enabled });
    await expect(control).toHaveAttribute('aria-checked', String(enabled));
    const state=control.locator('+ .settings-boolean-state');
    await expect(state.locator(`[data-settings-state="${enabled ? 'on' : 'off'}"]`)).toBeVisible();
    await expect(state.locator(`[data-settings-state="${enabled ? 'off' : 'on'}"]`)).toBeHidden();
  } else {
    await expect(control).toHaveAttribute('aria-pressed', String(enabled));
    const state=control.locator('.settings-boolean-state');
    await expect(state.locator(`[data-settings-state="${enabled ? 'on' : 'off'}"]`)).toBeVisible();
    await expect(state.locator(`[data-settings-state="${enabled ? 'off' : 'on'}"]`)).toBeHidden();
  }
}

async function readControlBox(control, system){
  const target=system === 'blissaqua' ? control.locator('xpath=..') : control;
  return target.evaluate(node=>({ width:node.offsetWidth, height:node.offsetHeight }));
}

async function reopenSettingsAfterReload(page, system){
  if(system === 'bliss98'){
    await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  } else {
    await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
    await page.locator('#blissosAppleMenu .has-submenu').first().hover();
    await page.locator('#blissosAppleMenu [data-blissos-settings-tab="system"]').click();
  }
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  return settings;
}

async function openCanonicalGallery(context, system, dark){
  const gallery=await context.newPage();
  const file=system === 'bliss98' ? 'bliss98-ui-gallery.html'
    : system === 'blissos' ? 'platinum-ui-gallery.html' : 'aqua-ui-gallery.html';
  await gallery.goto(`${origin}/dev/${file}`);
  if(dark) await gallery.locator(system === 'blissaqua' ? '#gallery-mode' : '#mode-toggle').click();
  return gallery;
}

function galleryBooleanControl(gallery, system){
  if(system === 'bliss98') return gallery.locator('.b98-toggle').first();
  if(system === 'blissos') return gallery.locator('#sample-toggle');
  return gallery.locator('.gallery-card[data-component="switch"] input.aqua-ui-switch');
}

async function setGalleryBooleanState(control, system, enabled){
  if(system === 'blissaqua'){
    await control.evaluate((node, checked)=>{ node.checked=checked; }, enabled);
  } else {
    await control.evaluate((node, pressed)=>node.setAttribute('aria-pressed', String(pressed)), enabled);
  }
}

async function booleanVisualSignature(control, system){
  return control.evaluate((node, system)=>{
    const style=getComputedStyle(node);
    const properties=[
      'backgroundColor','backgroundImage','borderTopColor','borderRightColor',
      'borderBottomColor','borderLeftColor','borderTopStyle','borderRightStyle',
      'borderBottomStyle','borderLeftStyle','borderTopWidth','borderRightWidth',
      'borderBottomWidth','borderLeftWidth','borderRadius','boxShadow','color',
      'fontFamily','fontSize','fontWeight','lineHeight','opacity','textShadow',
    ];
    // The Aqua switch input does not paint its inherited text color. Its visible
    // state is the switch track and thumb, which are compared below.
    if(system === 'blissaqua') properties.splice(properties.indexOf('color'), 1);
    return Object.fromEntries(properties.map(property=>[property, style[property]]));
  }, system);
}

async function expectGalleryVisualMatch(control, gallery, system, enabled, label, page){
  const sample=galleryBooleanControl(gallery, system);
  await setGalleryBooleanState(sample, system, enabled);
  // Compare matching interaction states. A click leaves the pointer over the
  // product control, while gallery samples are set programmatically.
  await page.mouse.move(1, 1);
  await gallery.mouse.move(1, 1);
  expect(await booleanVisualSignature(control, system), label).toEqual(await booleanVisualSignature(sample, system));
  await control.hover();
  await sample.hover();
  expect(await booleanVisualSignature(control, system), `${label} under hover`).toEqual(await booleanVisualSignature(sample, system));
  await page.mouse.move(1, 1);
  await gallery.mouse.move(1, 1);
}

for(const variant of variants){
  const mode=variant.dark ? 'dark' : 'light';
  const key=`${variant.system}-${mode}`;
  test(`System and Animations use canonical boolean controls and preserve state in ${key}`, async ({ page, context })=>{
    await isolate(context);
    const settings=await openSettings(page, variant);
    const gallery=await openCanonicalGallery(context, variant.system, variant.dark);
    const systemPanel=await openPanel(settings, variant.system, 'system');

    const expectedSelectionClasses=selectionClasses(variant.system);
    const systemChoices=systemPanel.locator('[data-set-os-theme]');
    const clockChoices=systemPanel.locator('[data-set-clock]');
    await expect(systemChoices).toHaveCount(3);
    await expect(clockChoices).toHaveCount(2);
    await expect(systemPanel.locator(`[data-set-os-theme="${variant.system}"]`)).toHaveAttribute('aria-pressed','true');
    for(const choice of [...await systemChoices.all(), ...await clockChoices.all()]){
      for(const className of expectedSelectionClasses){
        await expect(choice).toHaveClass(new RegExp(`(?:^|\\s)${className}(?:\\s|$)`));
      }
      await expect(choice).toHaveAttribute('aria-pressed', /^(true|false)$/);
      await expect(choice).not.toHaveClass(/(?:^|\s)(?:btn|bevel)(?:\s|$)/);
    }
    if(variant.system === 'blissaqua'){
      for(const choice of [...await systemChoices.all(), ...await clockChoices.all()]){
        const computed=await choice.evaluate(node=>({minWidth:getComputedStyle(node).minWidth,width:node.getBoundingClientRect().width}));
        expect(computed.minWidth).toBe('0px');
        expect(computed.width).toBeLessThan(120);
      }
    }

    const systemBooleanSpecs=[
      { panel:systemPanel, name:'fullscreen', value:'false', desired:true },
      { panel:systemPanel, name:'retro', value:'true', desired:true },
      { panel:systemPanel, name:'scanlines', value:'true', desired:true },
      { panel:systemPanel, name:'oldcrt', value:'false', desired:false },
    ];
    for(const spec of systemBooleanSpecs){
      const control=booleanControl(spec.panel, spec.name);
      await expect(control, `${key} ${spec.name} has one canonical control`).toHaveCount(1);
      if(variant.system === 'blissaqua'){
        await expect(control).toHaveClass(/(?:^|\s)aqua-ui-switch(?:\s|$)/);
        await expect(control).toHaveAttribute('role','switch');
        await expect(control).not.toHaveClass(/(?:^|\s)aqua-ui-bevel(?:\s|$)/);
      } else {
        await expect(control).toBeVisible();
        await expect(control).toHaveAttribute('aria-pressed', /^(true|false)$/);
        await expect(control).not.toHaveClass(/(?:^|\s)(?:btn|bevel)(?:\s|$)/);
        await expect(control).toHaveClass(new RegExp(`(?:^|\\s)${expectedSelectionClasses[0]}(?:\\s|$)`));
        await expect(control).toHaveClass(new RegExp(`(?:^|\\s)${variant.system === 'bliss98' ? 'b98-toggle' : 'pui-toggle'}(?:\\s|$)`));
      }
      if(spec.name === 'scanlines'){
        await setBooleanValue(control, variant.system, false);
        await expectGalleryVisualMatch(control, gallery, variant.system, false, `${key} Off visual matches its official gallery`, page);
      }
      const before=await readControlBox(control, variant.system);
      await setBooleanValue(control, variant.system, spec.desired);
      if(spec.name === 'scanlines'){
        await expectGalleryVisualMatch(control, gallery, variant.system, true, `${key} On visual matches its official gallery`, page);
      }
      const after=await readControlBox(control, variant.system);
      expect(Math.abs(after.width-before.width), `${key} ${spec.name} width remains stable when state changes`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(after.height-before.height), `${key} ${spec.name} height remains stable when state changes`).toBeLessThanOrEqual(0.5);
    }

    const fullscreen=booleanControl(systemPanel,'fullscreen');
    await setBooleanValue(fullscreen, variant.system, true);
    await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
    await setBooleanValue(fullscreen, variant.system, false);
    await expect.poll(()=>page.evaluate(()=>!document.fullscreenElement)).toBe(true);

    const clock12=systemPanel.locator('[data-set-clock="12"]');
    await clock12.click();
    await expect(clock12).toHaveAttribute('aria-pressed','true');
    await expect(systemPanel.locator('[data-set-clock="24"]')).toHaveAttribute('aria-pressed','false');

    const scanlines=booleanControl(systemPanel,'scanlines');
    await scanlines.focus();
    await expect(scanlines).toBeFocused();
    await page.keyboard.press('Space');
    await setBooleanValue(scanlines, variant.system, false);
    await setBooleanValue(scanlines, variant.system, true);
    const scanlineState=variant.system === 'blissaqua'
      ? scanlines.locator('+ .settings-boolean-state')
      : scanlines.locator('.settings-boolean-state');
    const localizedOn=variant.system === 'blissaqua'
      ? (variant.dark ? 'Enabled' : 'Ativado')
      : (variant.dark ? 'On' : 'Ligado');
    const localizedOff=variant.system === 'blissaqua'
      ? (variant.dark ? 'Disabled' : 'Desativado')
      : (variant.dark ? 'Off' : 'Desligado');
    await expect(scanlineState.locator('[data-settings-state="on"]')).toHaveText(localizedOn);
    await expect(scanlineState.locator('[data-settings-state="off"]')).toHaveText(localizedOff);

    await page.keyboard.press('Escape');
    await settings.screenshot({ path:`${captureDir}/${key}-system-on.png`, animations:'disabled' });

    const performancePanel=await openPanel(settings, variant.system, 'performance');
    const performanceBooleanSpecs=[
      { panel:performancePanel, name:'animations', desired:false },
      { panel:performancePanel, name:'appopenanim', desired:true },
    ];
    for(const spec of performanceBooleanSpecs){
      const control=booleanControl(spec.panel, spec.name);
      await expect(control, `${key} ${spec.name} has one canonical control`).toHaveCount(1);
      if(variant.system === 'blissaqua'){
        await expect(control).toHaveClass(/(?:^|\s)aqua-ui-switch(?:\s|$)/);
        await expect(control).toHaveAttribute('role','switch');
        await expect(control).not.toHaveClass(/(?:^|\s)aqua-ui-bevel(?:\s|$)/);
      } else {
        await expect(control).toBeVisible();
        await expect(control).toHaveAttribute('aria-pressed', /^(true|false)$/);
        await expect(control).not.toHaveClass(/(?:^|\s)(?:btn|bevel)(?:\s|$)/);
        await expect(control).toHaveClass(new RegExp(`(?:^|\\s)${expectedSelectionClasses[0]}(?:\\s|$)`));
        await expect(control).toHaveClass(new RegExp(`(?:^|\\s)${variant.system === 'bliss98' ? 'b98-toggle' : 'pui-toggle'}(?:\\s|$)`));
      }
      if(spec.name === 'scanlines'){
        await setBooleanValue(control, variant.system, false);
        await expectGalleryVisualMatch(control, gallery, variant.system, false, `${key} Off visual matches its official gallery`);
      }
      const before=await readControlBox(control, variant.system);
      await setBooleanValue(control, variant.system, spec.desired);
      if(spec.name === 'scanlines'){
        await expectGalleryVisualMatch(control, gallery, variant.system, true, `${key} On visual matches its official gallery`);
      }
      const after=await readControlBox(control, variant.system);
      expect(Math.abs(after.width-before.width), `${key} ${spec.name} width remains stable when state changes`).toBeLessThanOrEqual(0.5);
      expect(Math.abs(after.height-before.height), `${key} ${spec.name} height remains stable when state changes`).toBeLessThanOrEqual(0.5);
    }
    const animationsOff=booleanControl(performancePanel,'animations');
    await animationsOff.focus();
    await expect(animationsOff).toBeFocused();
    await page.keyboard.press(variant.system === 'blissaqua' ? 'Space' : 'Enter');
    await setBooleanValue(animationsOff, variant.system, false);
    await settings.screenshot({ path:`${captureDir}/${key}-animations-off.png`, animations:'disabled' });

    await page.reload();
    const login=page.locator('#systemLogin');
    await expect(login).toBeVisible();
    await page.locator(variant.system === 'bliss98' ? '#systemLoginEnter98'
      : variant.system === 'blissos' ? '#systemLoginProfile' : '#systemLoginEnterX').click();
    await expect(page.locator('#desktop')).toBeVisible();
    const restoredSettings=await reopenSettingsAfterReload(page, variant.system);
    const restoredSystem=await openPanel(restoredSettings, variant.system, 'system');
    const restoredPerformance=await openPanel(restoredSettings, variant.system, 'performance');
    await expect(restoredSystem.locator('[data-set-clock="12"]')).toHaveAttribute('aria-pressed','true');
    await expect(booleanControl(restoredSystem,'scanlines')).toHaveAttribute(
      variant.system === 'blissaqua' ? 'aria-checked' : 'aria-pressed', 'true');
    await expect(booleanControl(restoredSystem,'retro')).toHaveAttribute(
      variant.system === 'blissaqua' ? 'aria-checked' : 'aria-pressed', 'true');
    await expect(booleanControl(restoredSystem,'oldcrt')).toHaveAttribute(
      variant.system === 'blissaqua' ? 'aria-checked' : 'aria-pressed', 'false');
    await expect(booleanControl(restoredPerformance,'animations')).toHaveAttribute(
      variant.system === 'blissaqua' ? 'aria-checked' : 'aria-pressed', 'false');
    await expect(booleanControl(restoredPerformance,'appopenanim')).toHaveAttribute(
      variant.system === 'blissaqua' ? 'aria-checked' : 'aria-pressed', 'true');

    const targetSystem=variant.system === 'bliss98' ? 'blissos' : variant.system === 'blissos' ? 'blissaqua' : 'bliss98';
    await openPanel(restoredSettings, variant.system, 'system');
    await restoredSystem.locator(`[data-set-os-theme="${targetSystem}"]`).focus();
    await page.keyboard.press('Enter');
    await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bliss98_os_theme'))).toBe(targetSystem);
    await expect.poll(()=>page.locator('body').getAttribute('data-theme')).toBe(
      targetSystem === 'bliss98' ? 'bliss98' : 'blissos');
    if(targetSystem !== 'bliss98'){
      await expect.poll(()=>page.locator('body').getAttribute('data-blissos-style')).toBe(
        targetSystem === 'blissaqua' ? 'aqua' : 'classic');
    }
  });
}
