import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { startInstalledSession } from './helpers/system-session.mjs';

const origin = 'http://127.0.0.1:4174';
const captureDir = '/private/tmp/bliss-u4-i-erase-buttons-captures';
await mkdir(captureDir, { recursive:true });

async function isolate(context){
  await context.route('**/*', route=>{
    try { return new URL(route.request().url()).origin === origin ? route.continue() : route.abort(); }
    catch { return route.abort(); }
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function openSystemPanel(page, dark){
  await page.setViewportSize({ width:1280, height:850 });
  await startInstalledSession(page, {
    system:'blissaqua',
    dark,
    language:dark ? 'en' : 'pt',
    displayName:'Aqua Erase Button Review',
    profileId:`u4-i-aqua-erase-${dark ? 'dark' : 'light'}`,
  });
  await page.locator('#desktopArea .icon[data-app-id="settings"]').dblclick();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  const systemPanel=settings.locator('#settingsPanel_system');
  if(!(await systemPanel.evaluate(node=>node.classList.contains('active')))){
    const home=settings.locator('[data-settings-home]');
    if(!(await home.isVisible())) await settings.locator('[data-settings-show-all]').click();
    await settings.locator('[data-settings-open="system"]').click();
  }
  await expect(systemPanel).toHaveClass(/active/);
  return { settings, systemPanel };
}

async function pushSignature(button){
  return button.evaluate(node=>{
    const style=getComputedStyle(node);
    return Object.fromEntries([
      'backgroundColor','backgroundImage','borderTopColor','borderRightColor',
      'borderBottomColor','borderLeftColor','borderTopStyle','borderRightStyle',
      'borderBottomStyle','borderLeftStyle','borderTopWidth','borderRightWidth',
      'borderBottomWidth','borderLeftWidth','borderRadius','boxShadow','color',
      'fontFamily','fontSize','fontWeight','lineHeight','opacity','textShadow',
    ].map(property=>[property,style[property]]));
  });
}

for(const dark of [false,true]){
  const mode=dark ? 'dark' : 'light';
  test(`Aqua Settings erase actions use canonical Push Button and cancel safely in ${mode}`, async ({ page, context })=>{
    await isolate(context);
    const { settings, systemPanel }=await openSystemPanel(page,dark);
    await expect(page.locator('body')).toHaveAttribute('data-blissos-style','aqua');
    await expect(page.locator('body')).toHaveAttribute('data-blissos-mode',dark ? 'dark' : 'classic');

    const gallery=await context.newPage();
    await gallery.goto(`${origin}/dev/aqua-ui-gallery.html`);
    if(dark) await gallery.locator('#gallery-mode').click();
    const canonicalPush=gallery.locator('.gallery-card[data-component="push"] .gallery-stage .aqua-ui-push');
    const eraseSection=systemPanel.locator('#settingsErase');
    await eraseSection.scrollIntoViewIfNeeded();
    await settings.screenshot({ path:`${captureDir}/blissaqua-${mode}-erase-actions.png`, animations:'disabled' });

    const actions=[
      {
        value:'settings',
        title:dark ? 'Erase all settings?' : 'Apagar todos os ajustes?',
        label:dark ? 'Erase all settings' : 'Apagar todos os ajustes',
      },
      {
        value:'content',
        title:dark ? 'Erase all content and settings?' : 'Apagar conteudo e ajustes?',
        label:dark ? 'Erase all content and settings' : 'Apagar conteudo e ajustes',
      },
    ];
    for(const action of actions){
      const button=eraseSection.locator(`[data-system-erase="${action.value}"]`);
      await expect(button).toHaveText(action.label);
      await expect(button).toHaveClass(/(?:^|\s)aqua-ui-push(?:\s|$)/);
      await expect(button).not.toHaveClass(/(?:^|\s)(?:btn|bevel|aqua-ui-default|settings-erase-btn--all)(?:\s|$)/);

      await page.mouse.move(1,1);
      await gallery.mouse.move(1,1);
      expect(await pushSignature(button), `${mode} ${action.value} normal face matches Aqua Push Button`)
        .toEqual(await pushSignature(canonicalPush));
      await button.hover();
      await canonicalPush.hover();
      expect(await pushSignature(button), `${mode} ${action.value} hover face matches Aqua Push Button`)
        .toEqual(await pushSignature(canonicalPush));
      await page.mouse.move(1,1);
      await gallery.mouse.move(1,1);

      await page.evaluate(()=>localStorage.setItem('bliss_u4_i_erase_cancel_sentinel','preserve'));
      const storageBefore=await page.evaluate(()=>Object.fromEntries([
        'bliss98_user_profile_v1','bliss98_user','bliss98_os_theme','bliss98_os_profiles',
        'bliss98_lang','bliss_u4_i_erase_cancel_sentinel',
      ].map(key=>[key,localStorage.getItem(key)])));
      await button.click();
      const modal=page.locator('#modal');
      await expect(modal).toBeVisible();
      await expect(modal).toHaveAttribute('aria-modal','true');
      await expect(modal.locator('#modalTitle')).toHaveText(action.title);
      await modal.locator('[data-modal-action="close"]').click();
      await expect(modal).toBeHidden();
      expect(await page.evaluate(()=>Object.fromEntries([
        'bliss98_user_profile_v1','bliss98_user','bliss98_os_theme','bliss98_os_profiles',
        'bliss98_lang','bliss_u4_i_erase_cancel_sentinel',
      ].map(key=>[key,localStorage.getItem(key)])))).toEqual(storageBefore);
      await expect(settings).toBeVisible();
    }
  });
}
