import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startInstalledSession, enterSavedSystemLogin } from './helpers/system-session.mjs';

test.beforeEach(async ({ context, page, baseURL }) => {
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
});

async function openSeeker(page, { system='bliss98', dark=false, width=1280, height=900, animations } = {}) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await startInstalledSession(page, { system, dark, language:'en', displayName:'I1 Test User', profileId:'bliss98-i1-disposable' });
  if(animations!==undefined){
    await page.evaluate(enabled=>localStorage.setItem('bliss98_animations',enabled?'1':'0'),Boolean(animations));
    await page.reload();
    await enterSavedSystemLogin(page,system);
  }
  const icon = page.locator('#iconGrid .icon[data-app-id="seeker"]');
  await expect(icon).toBeVisible();
  await icon.dblclick();
  const window = page.locator('#win_seeker');
  await expect(window).toBeVisible();
  return window;
}

async function openSeekerWithManyFiles(page, { count=40, width=1280, height=900 } = {}) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await startInstalledSession(page, { system:'bliss98', dark:false, language:'en', displayName:'I1 Geometry User', profileId:'bliss98-i1-r6-geometry' });
  await page.evaluate(({ count, now }) => {
    const key='bliss98_desktop_fs_v1';
    const saved=JSON.parse(localStorage.getItem(key)||'{"version":1,"items":[]}');
    const extras=Array.from({length:count},(_,index)=>({
      id:'txt_r6_fixture_'+String(index).padStart(3,'0'),
      type:'txt',
      name:index===0?'R6 geometry item with a deliberately long name for clipping measurement.txt':'R6 fixture '+String(index).padStart(3,'0')+'.txt',
      parentId:null,
      x:0,
      y:0,
      content:'R6 disposable geometry fixture',
      iconFile:'./assets/themes/bliss98/icons/txt.png',
      createdAt:now+index,
      updatedAt:now+index,
    }));
    saved.items=[...(saved.items||[]).filter(item=>!String(item.id||'').startsWith('txt_r6_fixture_')),...extras];
    localStorage.setItem(key,JSON.stringify(saved));
  },{ count, now:Date.now() });
  await page.reload();
  await enterSavedSystemLogin(page,'bliss98');
  const icon=page.locator('#iconGrid .icon[data-app-id="seeker"]');
  await expect(icon).toBeVisible();
  await icon.dblclick();
  const win=page.locator('#win_seeker');
  await expect(win).toBeVisible();
  return win;
}

async function openMenu(seeker, label) {
  const win = seeker.locator('xpath=ancestor::div[@id="win_seeker"]');
  await win.locator('.b98-seeker-menubar span[data-menu]').filter({ hasText:label }).click();
  const menu=win.locator('.menu-drop');
  await expect(menu).toBeVisible();
  await expect.poll(()=>menu.locator('.menu-item').count()).toBeGreaterThan(0);
  return menu;
}

async function chooseNewCommand(seeker, label) {
  const menu = await openMenu(seeker, 'File');
  await menu.locator('.menu-item.has-sub').filter({ hasText:'New' }).hover();
  await menu.getByRole('menuitem', { name:label, exact:true }).click();
}

async function clickPlace(seeker, placeLabel) {
  const menu = await openMenu(seeker, 'Places');
  await menu.getByRole('menuitem', { name:placeLabel, exact:true }).click();
}

async function expectCommandDisabled(seeker, command, page) {
  const win=seeker.locator('xpath=ancestor::div[@id="win_seeker"]');
  const controls=win.locator('[data-seeker-command="'+command+'"]');
  await expect(controls).toHaveCount(1);
  await expect.poll(()=>controls.evaluate(node=>node.disabled&&node.getAttribute('aria-disabled')==='true')).toBe(true);
  const menu=await openMenu(seeker,command==='properties'?'File':'Edit');
  await expect(menu.locator('[data-menu-action="seeker:'+command+'"]')).toBeDisabled();
  await page.keyboard.press('Escape');
}

test('Bliss98 Seeker uses the kit and keeps location, history, search and Details in sync', async ({ page }) => {
  const win = await openSeeker(page);
  const seeker = win.locator('[data-seeker-shell="1"]');
  await expect(win).toHaveClass(/bliss98-ui/);
  await expect(win.locator('.menubar span[data-menu]')).toHaveText(['File','Edit','View','Go','Places','Tools','Help']);
  await expect(win.locator('.b98-seeker-menubar')).toHaveCount(1);
  await expect(win.locator('.b98-menu')).toHaveCount(0);
  await expect(seeker.locator('.b98-seeker-info')).toHaveCount(1);

  await clickPlace(seeker, 'Computer');
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toContainText('Computer');
  await expect(seeker.locator('[data-seeker-breadcrumbs] [aria-current="location"]')).toContainText('Computer');
  const hd = seeker.locator('[data-seeker-item]').filter({ hasText:'HD' });
  await expect(hd).toBeVisible();
  await hd.dblclick();
  await expect(seeker.locator('[data-seeker-breadcrumbs]')).toContainText('HD');
  const goMenu = await openMenu(seeker, 'Go');
  await goMenu.getByRole('menuitem', { name:'Up', exact:true }).click();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toContainText('Computer');

  await clickPlace(seeker, 'Applications');
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Applications');
  await seeker.locator('.b98-seeker-toolbar [data-seeker-command="back"]').click();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toContainText('Computer');
  await seeker.locator('.b98-seeker-toolbar [data-seeker-command="forward"]').click();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Applications');

  const search = seeker.locator('[data-seeker-search="1"]');
  await search.fill('zz-no-file-matches');
  await expect(seeker.locator('.b98-seeker-empty')).toBeVisible();
  await search.fill('');
  await expect(seeker.locator('[data-seeker-item]').first()).toBeVisible();

  await seeker.locator('[data-seeker-views-toggle]').click();
  await seeker.locator('[data-seeker-view="details"]').click();
  await expect(seeker.locator('.b98-seeker-table')).toBeVisible();
  await expect(seeker.locator('.b98-seeker-table thead')).toContainText('Name');
  await expect(seeker.locator('.b98-seeker-table thead')).toContainText('Size');
  await expect(seeker.locator('.b98-seeker-table thead')).toContainText('Type');

  await page.setViewportSize({ width:390, height:844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(win).toBeVisible();
});

test('Bliss98 Seeker R4/P4: Go → Places transfers by mouse and Escape restores the trigger', async ({ page }) => {
  const win = await openSeeker(page);
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const drop = win.locator('.menu-drop');

  await go.click();
  await expect(drop).toBeVisible();
  await expect(go).toHaveAttribute('aria-expanded','true');
  await expect(drop.getByRole('menuitem', { name:'Up', exact:true })).toBeVisible();

  await places.hover();
  await expect(drop).toBeVisible();
  await expect(go).toHaveAttribute('aria-expanded','false');
  await expect(go).not.toHaveClass(/active/);
  await expect(places).toHaveAttribute('aria-expanded','true');
  await expect(places).toHaveClass(/active/);
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
  await expect(drop.locator('.menu-item:not(:disabled)').first()).toBeFocused();
  const captureDir = process.env.BLISS_CAPTURE_DIR;
  if(captureDir){
    mkdirSync(captureDir,{recursive:true});
    await win.screenshot({path:join(captureDir,'U4-B98-P4-Go-Places-After-Hover.png'),animations:'disabled'});
  }

  await page.keyboard.press('Escape');
  await expect(drop).toBeHidden();
  await expect(places).toHaveAttribute('aria-expanded','false');
  await expect(places).toBeFocused();
});

test('Bliss98 Seeker P4: Dark Mode keeps the hover transfer and click toggle', async ({ page }) => {
  const win = await openSeeker(page, { dark:true });
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const drop = win.locator('.menu-drop');

  await go.click();
  await places.hover();
  await places.click();
  await expect(drop).toBeVisible();
  await expect(go).toHaveAttribute('aria-expanded','false');
  await expect(places).toHaveAttribute('aria-expanded','true');
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
  const captureDir = process.env.BLISS_CAPTURE_DIR;
  if(captureDir){
    mkdirSync(captureDir,{recursive:true});
    await win.screenshot({path:join(captureDir,'U4-B98-P4-Go-Places-After-Hover-Dark.png'),animations:'disabled'});
  }
  await places.click();
  await expect(drop).toBeHidden();
});

test('Bliss98 Seeker P4: Places → Go transfers the active menu on hover', async ({ page }) => {
  const win = await openSeeker(page);
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const drop = win.locator('.menu-drop');

  await places.click();
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
  await go.hover();

  await expect(drop).toBeVisible();
  await expect(places).toHaveAttribute('aria-expanded','false');
  await expect(places).not.toHaveClass(/active/);
  await expect(go).toHaveAttribute('aria-expanded','true');
  await expect(go).toHaveClass(/active/);
  await expect(drop.getByRole('menuitem', { name:'Up', exact:true })).toBeVisible();
});

test('Bliss98 Seeker P4: hovering alone transfers menu content without a destination click', async ({ page }) => {
  const win = await openSeeker(page);
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const drop = win.locator('.menu-drop');

  await go.click();
  await places.hover();

  await expect(drop).toBeVisible();
  await expect(go).toHaveAttribute('aria-expanded','false');
  await expect(places).toHaveAttribute('aria-expanded','true');
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
});

test('Bliss98 Seeker P4: the first click after hover keeps the newly active menu open', async ({ page }) => {
  const win = await openSeeker(page);
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const drop = win.locator('.menu-drop');

  await go.click();
  await places.hover();
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
  await places.click();

  await expect(drop).toBeVisible();
  await expect(places).toHaveAttribute('aria-expanded','true');
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
});

test('Bliss98 Seeker P4: a subsequent intentional click closes the active menu', async ({ page }) => {
  const win = await openSeeker(page);
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const drop = win.locator('.menu-drop');

  await go.click();
  await places.hover();
  await places.click();
  await expect(drop).toBeVisible();
  await places.click();

  await expect(drop).toBeHidden();
  await expect(places).toHaveAttribute('aria-expanded','false');
  await expect(places).not.toHaveClass(/active/);
});

test('Bliss98 Seeker P4: Escape closes submenus and roots; an outside click closes the menu', async ({ page }) => {
  const win = await openSeeker(page);
  const seeker = win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker, 'Desktop');

  const fileMenu = await openMenu(seeker, 'File');
  const newItem = fileMenu.locator('.menu-item.has-sub').filter({ hasText:'New' });
  const submenu = newItem.locator(':scope > .menu-sub');
  await newItem.hover();
  await expect(submenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(submenu).toBeHidden();
  await expect(fileMenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(fileMenu).toBeHidden();

  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  await go.click();
  await expect(win.locator('.menu-drop')).toBeVisible();
  await page.locator('#desktop').click({ position:{ x:2, y:2 } });
  await expect(win.locator('.menu-drop')).toBeHidden();
});

test('Bliss98 Seeker R4: keyboard switches directly from Go to Places', async ({ page }) => {
  const win = await openSeeker(page);
  const seeker = win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker, 'Documents');
  const go = win.locator('.b98-seeker-menubar span[data-menu="go"]');
  const places = win.locator('.b98-seeker-menubar span[data-menu="places"]');
  const drop = win.locator('.menu-drop');
  await go.focus();
  await page.keyboard.press('Enter');
  await expect(drop).toBeVisible();
  await expect(go).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('ArrowRight');
  await expect(drop).toBeVisible();
  await expect(go).toHaveAttribute('aria-expanded','false');
  await expect(places).toHaveAttribute('aria-expanded','true');
  await expect(places).toHaveClass(/active/);
  await expect(drop.getByRole('menuitem', { name:'Computer', exact:true })).toBeVisible();
  await expect(drop.locator('.menu-item:not(:disabled)').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drop).toBeHidden();
  await expect(places).toBeFocused();
});

test('Bliss98 Seeker creates, edits, measures, selects, moves, trashes and restores real TXT files', async ({ page }) => {
  const win = await openSeeker(page);
  const seeker = win.locator('[data-seeker-shell="1"]');

  await clickPlace(seeker, 'Desktop');
  await chooseNewCommand(seeker, 'New Folder');
  const folder = seeker.locator('[data-seeker-item]').filter({ hasText:'New Folder' });
  await expect(folder).toBeVisible();
  await folder.dblclick();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('New Folder');
  await expect(seeker.locator('.b98-seeker-empty')).toBeVisible();

  await chooseNewCommand(seeker, 'New Text File');
  const textRow = seeker.locator('[data-seeker-item^="fs:txt_"]').filter({ hasText:'New Text File.txt' });
  await expect(textRow).toBeVisible();
  const itemKey = await textRow.getAttribute('data-seeker-item');
  const fileId = itemKey.slice(3);
  await textRow.dblclick();
  const textWindow = page.locator('#win_txt_' + fileId);
  await expect(textWindow).toBeVisible();
  await expect(textWindow.locator('[data-txt-shell="1"]')).toHaveAttribute('data-bound', '1');
  await textWindow.locator('[data-txt-editor="1"]').fill('BLISS98');
  await textWindow.locator('[data-txt-action="save"]').click();
  await expect.poll(async () => page.evaluate(id => {
    const saved = JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1') || '{"items":[]}');
    return saved.items.find(item => item.id === id)?.content;
  }, fileId)).toBe('BLISS98');
  await textWindow.locator('.title-controls [data-action="close"]').click();
  await expect(textWindow).toBeHidden();
  await page.locator('#task_seeker').click();
  await expect(page.locator('#task_seeker')).toHaveClass(/pressed/);

  await chooseNewCommand(seeker, 'New Text File');
  const textRows = seeker.locator('[data-seeker-item^="fs:txt_"]');
  await expect(textRows).toHaveCount(2);
  const keys = await textRows.evaluateAll(nodes => nodes.map(node => node.dataset.seekerItem));
  const secondKey = keys.find(key => key !== itemKey);
  await seeker.locator('[data-seeker-item="' + itemKey + '"]').click();
  await expect(seeker.locator('[data-seeker-status-count="1"]')).toContainText('1');
  await expect(seeker.locator('[data-seeker-status-size="1"]')).toHaveText('7 bytes');
  await expect(seeker.locator('[data-seeker-info-size="1"]')).toHaveText('7 bytes');
  await seeker.locator('[data-seeker-item="' + secondKey + '"]').click({ modifiers:process.platform === 'darwin' ? ['Meta'] : ['Control'] });
  await expect(seeker.locator('[data-seeker-status-count="1"]')).toContainText('2');
  await expect(seeker.locator('[data-seeker-status-size="1"]')).toHaveText('7 bytes');

  await chooseNewCommand(seeker, 'New Folder');
  const nestedFolder = seeker.locator('[data-seeker-item^="fs:folder_"]').filter({ hasText:'New Folder' });
  await expect(nestedFolder).toBeVisible();
  const sourceBox = await seeker.locator('[data-seeker-item="' + secondKey + '"]').boundingBox();
  const targetBox = await nestedFolder.boundingBox();
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(sourceBox.x + sourceBox.width / 2 + 10, sourceBox.y + sourceBox.height / 2 + 2, { steps:2 });
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps:8 });
  await page.mouse.up();
  await expect(textRows).toHaveCount(1);
  await nestedFolder.dblclick();
  await expect(seeker.locator('[data-seeker-item="' + secondKey + '"]')).toBeVisible();
  const goMenu = await openMenu(seeker, 'Go');
  await goMenu.getByRole('menuitem', { name:'Up', exact:true }).click();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('New Folder');
  await seeker.locator('[data-seeker-item="' + itemKey + '"]').click();

  await expectCommandDisabled(seeker, 'cut', page);
  await expectCommandDisabled(seeker, 'copy', page);
  await expectCommandDisabled(seeker, 'paste', page);
  await expectCommandDisabled(seeker, 'undo', page);
  await expectCommandDisabled(seeker, 'properties', page);
  const deleteButton = seeker.locator('.b98-seeker-toolbar [data-seeker-command="delete"]');
  await expect(deleteButton).toBeEnabled();
  await deleteButton.click();
  await expect(seeker.locator('[data-seeker-item^="fs:txt_"]')).toHaveCount(0);

  await clickPlace(seeker, 'Trash');
  const trashRows = seeker.locator('[data-seeker-item^="fs:txt_"]');
  await expect(trashRows).toHaveCount(1);
  await trashRows.click();
  await expect(seeker.locator('[data-seeker-status-count="1"]')).toContainText('1');
  const toolsMenu = await openMenu(seeker, 'Tools');
  await toolsMenu.getByRole('menuitem', { name:'Restore Selected', exact:true }).click();
  await expect(seeker.locator('[data-seeker-item^="fs:txt_"]')).toHaveCount(0);
  await clickPlace(seeker, 'Desktop');
  const desktopFolder = seeker.locator('[data-seeker-item^="fs:folder_"]').filter({ hasText:'New Folder' });
  await desktopFolder.dblclick();
  await expect(seeker.locator('[data-seeker-item="' + itemKey + '"]')).toBeVisible();
  const restoredNestedFolder = seeker.locator('[data-seeker-item^="fs:folder_"]').filter({ hasText:'New Folder' });
  await restoredNestedFolder.dblclick();
  await expect(seeker.locator('[data-seeker-item="' + secondKey + '"]')).toBeVisible();

  await page.reload();
  await enterSavedSystemLogin(page, 'bliss98');
  const seekerIcon = page.locator('#iconGrid .icon[data-app-id="seeker"]');
  await seekerIcon.dblclick();
  const reloadedSeeker = page.locator('#win_seeker [data-seeker-shell="1"]');
  await expect(reloadedSeeker).toBeVisible();
  await clickPlace(reloadedSeeker, 'Desktop');
  await reloadedSeeker.locator('[data-seeker-item^="fs:folder_"]').filter({ hasText:'New Folder' }).dblclick();
  await reloadedSeeker.locator('[data-seeker-item="' + itemKey + '"]').waitFor({ state:'visible' });
  await reloadedSeeker.locator('[data-seeker-item="' + itemKey + '"]').click();
  await expect(reloadedSeeker.locator('[data-seeker-info-size="1"]')).toHaveText('7 bytes');
  expect(await page.evaluate(id => {
    const saved = JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1') || '{"items":[]}');
    return saved.items.find(item => item.id === id)?.content;
  }, fileId)).toBe('BLISS98');
});

test('Bliss98 Seeker keeps Window Manager controls connected', async ({ page }) => {
  const win = await openSeeker(page);
  const beforeResize = await win.boundingBox();
  const resizeHandle = win.locator('.resize');
  const handleBox = await resizeHandle.boundingBox();
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(handleBox.x + handleBox.width / 2 + 80, handleBox.y + handleBox.height / 2 + 50, { steps:5 });
  await page.mouse.up();
  await expect.poll(async () => {
    const afterResize = await win.boundingBox();
    return afterResize.width > beforeResize.width + 30 && afterResize.height > beforeResize.height + 20;
  }).toBe(true);
  const statusBox = await win.locator('.b98-seeker-status').boundingBox();
  const windowBox = await win.boundingBox();
  expect(statusBox.y + statusBox.height).toBeLessThanOrEqual(windowBox.y + windowBox.height + 1);
  await win.locator('.title-controls [data-action="max"]').click();
  await expect(win).toHaveClass(/fit/);
  await win.locator('.title-controls [data-action="max"]').click();
  await expect(win).not.toHaveClass(/fit/);
  await win.locator('.title-controls [data-action="min"]').click();
  await expect(win).toBeHidden();
  await page.locator('#task_seeker').click();
  await expect(win).toBeVisible();
  await expect(win).toHaveClass(/active/);
  await win.locator('.title-controls [data-action="close"]').click();
  await expect(win).toBeHidden();
});

test('Bliss98 Seeker R2: keyboard menus, live address paths, rename and review captures', async ({ page }, testInfo) => {
  const win = await openSeeker(page, { width:1440, height:900 });
  const seeker = win.locator('[data-seeker-shell="1"]');
  const triggers = win.locator('.b98-seeker-menubar span[data-menu]');
  const fileTrigger = triggers.filter({ hasText:'File' });
  await fileTrigger.focus();
  await page.keyboard.press('Enter');
  await expect(win.locator('.menu-drop')).toBeVisible();
  await expect(fileTrigger).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Escape');
  await expect(win.locator('.menu-drop')).toBeHidden();
  await expect(fileTrigger).toBeFocused();

  await seeker.locator('[data-seeker-address-toggle]').click();
  await seeker.locator('[data-seeker-address-menu] [role="option"][data-seeker-open="documents"]').click();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Documents');
  await seeker.locator('[data-seeker-address-toggle]').click();
  await expect(seeker.locator('[data-seeker-address-menu] [role="option"]')).toContainText(["I1 Test User's Computer",'HD','Applications','Documents','Recent Opened','Desktop','Trash']);
  await seeker.locator('[data-seeker-address-toggle]').click();
  await clickPlace(seeker, 'Desktop');

  await chooseNewCommand(seeker, 'New Folder');
  const folder = seeker.locator('[data-seeker-item^="fs:folder_"]').filter({ hasText:'New Folder' });
  await expect(folder).toBeVisible();
  const fileMenu = await openMenu(seeker, 'File');
  await fileMenu.getByRole('menuitem', { name:'Rename', exact:true }).click();
  const rename = seeker.locator('.b98-seeker-rename');
  await expect(rename).toBeVisible();
  await rename.fill('Projects');
  await rename.press('Enter');
  await expect(seeker.locator('[data-seeker-item^="fs:folder_"]').filter({ hasText:'Projects' })).toBeVisible();

  const captureDir = process.env.BLISS_CAPTURE_DIR;
  if(captureDir){
    mkdirSync(captureDir,{recursive:true});
    await win.screenshot({path:join(captureDir,'U4-B98-I1-R2-Seeker-Light-1440x900.png'),animations:'disabled'});
    const placesMenu = await openMenu(seeker,'Places');
    await win.screenshot({path:join(captureDir,'U4-B98-I1-R2-Seeker-Places-1440x900.png'),animations:'disabled'});
    await placesMenu.getByRole('menuitem',{name:'Documents',exact:true}).click();
    await page.reload();
    await startInstalledSession(page,{system:'bliss98',dark:true,language:'en',displayName:'I1 R2 Test User',profileId:'bliss98-i1-r2-review'});
    await page.locator('#iconGrid .icon[data-app-id="seeker"]').dblclick();
    const darkWindow=page.locator('#win_seeker');
    await expect(darkWindow).toBeVisible();
    await darkWindow.screenshot({path:join(captureDir,'U4-B98-I1-R2-Seeker-Dark-1440x900.png'),animations:'disabled'});
  }
});

test('Bliss98 Seeker R3: lateral context, selected object and partial size are explicit', async ({ page }) => {
  const win = await openSeeker(page, { width:1200, height:820 });
  const seeker = win.locator('[data-seeker-shell="1"]');
  const panel = seeker.locator('[data-seeker-info-panel="1"]');
  const main = seeker.locator('.b98-seeker-main');
  const status = seeker.locator('.b98-seeker-status');
  await expect(panel.locator('[data-seeker-info-title="1"]')).toHaveText("I1 Test User's Computer");
  await clickPlace(seeker, 'Desktop');
  await expect(panel.locator('[data-seeker-info-title="1"]')).toHaveText('Desktop');
  await expect(panel.locator('[data-seeker-info-note="1"]')).toHaveText('Select an item to see its details.');
  await expect(status).toHaveCSS('height','23px');
  await expect(status.locator('[data-seeker-status-location-name="1"]')).toBeVisible();
  const panelBox = await panel.boundingBox();
  const mainBox = await main.boundingBox();
  expect(panelBox.x + panelBox.width).toBeLessThanOrEqual(mainBox.x + 1);
  await expect(panel.locator('.b98-seeker-info-accent')).toHaveCSS('height','2px');

  await chooseNewCommand(seeker, 'New Text File');
  const textItem = seeker.locator('[data-seeker-item^="fs:txt_"]').first();
  await expect(textItem).toBeVisible();
  await expect(panel.locator('[data-seeker-info-selected-name="1"]')).toHaveText('New Text File.txt');
  await expect(panel.locator('[data-seeker-info-object-icon="1"] img')).toBeVisible();
  await expect(panel.locator('[data-seeker-info-type="1"]')).toHaveText('Text document');
  await expect(panel.locator('[data-seeker-info-size="1"]')).toHaveText('0 bytes');

  await chooseNewCommand(seeker, 'New Folder');
  const unknownKey = await seeker.locator('[data-seeker-item^="fs:folder_"]').first().getAttribute('data-seeker-item');
  expect(unknownKey).toBeTruthy();
  await textItem.click({ modifiers:process.platform === 'darwin' ? ['Meta'] : ['Control'] });
  await expect(panel.locator('[data-seeker-info-title="1"]')).toHaveText('Desktop');
  await expect(panel.locator('[data-seeker-info-selected-name="1"]')).toHaveText('2 selected');
  await expect(panel.locator('[data-seeker-info-size="1"]')).toHaveText('≥ 0 bytes');
  await expect(panel.locator('[data-seeker-info-size="1"]')).toHaveAttribute('title',/Known subtotal: 0 bytes; 1 item sizes are unavailable/);
  await expect(seeker.locator('[data-seeker-status-size="1"]')).toHaveText('≥ 0 bytes');
  await expect(seeker.locator('[data-seeker-status-size="1"]')).toHaveAttribute('title',/Known subtotal/);

  const itemsBox = await seeker.locator('[data-seeker-items="1"]').boundingBox();
  await page.mouse.click(itemsBox.x + itemsBox.width - 3, itemsBox.y + itemsBox.height - 3);
  await expect(panel.locator('[data-seeker-info-selected-name="1"]')).toBeHidden();
  await expect(panel.locator('[data-seeker-info-note="1"]')).toHaveText('Select an item to see its details.');

  const keyboardItems = seeker.locator('[data-seeker-item]');
  await keyboardItems.first().focus();
  await page.keyboard.press('Space');
  await expect(keyboardItems.first()).toHaveAttribute('aria-selected','true');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => seeker.evaluate(shell => document.activeElement?.dataset?.seekerItem)).not.toBe(await keyboardItems.first().getAttribute('data-seeker-item'));
  await expect.poll(() => seeker.locator('[data-seeker-item][aria-selected="true"]').count()).toBe(1);
});

test('Bliss98 Seeker R3: menus and submenus remain actionable at viewport edges', async ({ page }) => {
  const win = await openSeeker(page, { width:640, height:720 });
  const seeker = win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker, 'Desktop');
  await win.evaluate(el => { el.style.left='88px'; el.style.top='24px'; el.style.width='520px'; el.style.height='650px'; });
  await page.waitForTimeout(50);

  const fileMenu = await openMenu(seeker, 'File');
  const newItem = fileMenu.locator('.menu-item.has-sub');
  await newItem.hover();
  const submenu = newItem.locator(':scope > .menu-sub');
  await expect(submenu).toBeVisible();
  const submenuBox = await submenu.boundingBox();
  expect(submenuBox.x).toBeGreaterThanOrEqual(0);
  expect(submenuBox.x + submenuBox.width).toBeLessThanOrEqual(640);
  expect(submenuBox.y).toBeGreaterThanOrEqual(0);
  expect(submenuBox.y + submenuBox.height).toBeLessThanOrEqual(720);
  await page.keyboard.press('Escape');
  await expect(submenu).toBeHidden();
  await expect(fileMenu).toBeVisible();
  await expect(newItem).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(submenu).toBeVisible();
  await submenu.getByRole('menuitem', { name:'New Folder', exact:true }).click();
  await expect(seeker.locator('[data-seeker-item^="fs:folder_"]')).toContainText(['New Folder']);

  const viewsToggle = seeker.locator('[data-seeker-views-toggle]');
  await expect(viewsToggle).toHaveText(/Views/);
  await viewsToggle.click();
  const viewsMenu = seeker.locator('.b98-seeker-view-menu');
  await expect(viewsMenu).toBeVisible();
  const viewsBox = await viewsMenu.boundingBox();
  expect(viewsBox.x + viewsBox.width).toBeLessThanOrEqual(640);
  expect(viewsBox.y + viewsBox.height).toBeLessThanOrEqual(720);
  await page.keyboard.press('Escape');
  await expect(viewsMenu).toBeHidden();
  await expect(viewsToggle).toBeFocused();

  const addressToggle = seeker.locator('[data-seeker-address-toggle]');
  await addressToggle.click();
  const addressMenu = seeker.locator('[data-seeker-address-menu="1"]');
  await expect(addressMenu).toBeVisible();
  const addressBox = await addressMenu.boundingBox();
  expect(addressBox.x + addressBox.width).toBeLessThanOrEqual(640);
  expect(addressBox.y + addressBox.height).toBeLessThanOrEqual(720);
  await addressMenu.getByRole('option', { name:'Documents', exact:true }).click();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Documents');

  const settingsMenuItem=page.locator('#startList .menu-item').filter({hasText:'Settings'});
  await openMenu(seeker, 'File');
  const seekerRect=await win.boundingBox();
  await page.mouse.click(seekerRect.x+seekerRect.width+8,seekerRect.y+100);
  await expect(win.locator('.menu-drop')).toBeHidden();
  await page.locator('#startBtn').click();
  await settingsMenuItem.click();
  await expect(page.locator('#win_settings')).toBeVisible();
  await expect(win.locator('.menu-drop')).toBeHidden();
  await page.locator('#task_seeker').click();
  await seeker.locator('[data-seeker-address-toggle]').click();
  await expect(seeker.locator('[data-seeker-address-menu="1"]')).toBeVisible();
  await page.mouse.click(seekerRect.x+seekerRect.width+8,seekerRect.y+100);
  await expect(seeker.locator('[data-seeker-address-menu="1"]')).toBeHidden();
  await page.locator('#startBtn').click();
  await settingsMenuItem.click();
  await expect(seeker.locator('[data-seeker-address-menu="1"]')).toBeHidden();
  await expect(page.locator('#win_settings')).toHaveClass(/active/);
});

test('Bliss98 Seeker R3: Edit selection commands, classic window controls and animated mark', async ({ page }) => {
  const win = await openSeeker(page, { width:1280, height:850, dark:true });
  const seeker = win.locator('[data-seeker-shell="1"]');
  const items = seeker.locator('[data-seeker-item]');
  const editMenu = await openMenu(seeker, 'Edit');
  await editMenu.getByRole('menuitem', { name:/Select All/ }).click();
  await expect(items.first()).toHaveAttribute('aria-selected','true');
  await expect.poll(() => items.evaluateAll(nodes => nodes.every(node => node.getAttribute('aria-selected') === 'true'))).toBe(true);

  const inverseMenu = await openMenu(seeker, 'Edit');
  await inverseMenu.getByRole('menuitem', { name:'Invert Selection', exact:true }).click();
  await expect.poll(() => items.evaluateAll(nodes => nodes.every(node => node.getAttribute('aria-selected') === 'false'))).toBe(true);
  await items.first().focus();
  await page.keyboard.press('Control+a');
  await expect.poll(() => items.evaluateAll(nodes => nodes.every(node => node.getAttribute('aria-selected') === 'true'))).toBe(true);

  const controls = win.locator('.title-controls .b98-window-control');
  await expect(controls).toHaveCount(3);
  for (const control of await controls.all()) {
    const box = await control.boundingBox();
    expect(box.width).toBe(17);
    expect(box.height).toBe(16);
  }
  await expect(win.locator('.title-controls [data-action="max"]')).toHaveCSS('border-radius','0px');
  const mark = win.locator('.b98-seeker-brand img');
  await expect.poll(() => mark.evaluate(image => image.complete && image.naturalWidth)).toBe(1300);
});

test('Bliss98 Seeker R4: Computer and HD project real locations through the Address selector', async ({ page }) => {
  const win = await openSeeker(page, { width:1280, height:900 });
  const seeker = win.locator('[data-seeker-shell="1"]');
  const title = win.locator('.title-left strong');
  await expect(title).toHaveText("I1 Test User's Computer — File Seeker");
  await expect(seeker.locator('[data-seeker-info-icon="1"] img')).toHaveAttribute('src', /computer\.png/);
  await expect(seeker.locator('[data-seeker-items="1"] [data-seeker-item]')).toHaveCount(1);
  await expect(seeker.locator('[data-seeker-status-count="1"]')).toHaveText('1 item');

  const hd = seeker.locator('[data-seeker-item="virtual:computer-hd"]');
  await expect(hd.locator('img')).toHaveAttribute('src', /hd\.png/);
  await hd.dblclick();
  await expect(title).toHaveText('HD — File Seeker');
  await expect(seeker.locator('[data-seeker-breadcrumbs] [aria-current="location"]')).toHaveText('HD');
  const hdChildren = seeker.locator('[data-seeker-items="1"] [data-seeker-item]');
  await expect(hdChildren).toHaveCount(4);
  await expect.poll(() => hdChildren.evaluateAll(nodes => nodes.map(node => node.textContent))).toEqual(['Applications','Documents','Recent Opened','Desktop']);
  for (const [key, icon] of [['applications','applications.png'],['documents','documents.png'],['recent','recents.png'],['desktop','desktop.png']]) {
    await expect(seeker.locator('[data-seeker-item="virtual:' + key + '"] img')).toHaveAttribute('src', new RegExp(icon.replace('.', '\\.')));
  }
  await expect(seeker.locator('[data-seeker-status-count="1"]')).toHaveText('4 items');
  await expect(seeker.locator('[data-seeker-status-size="1"]')).toHaveText('Unknown');

  const addressToggle = seeker.locator('[data-seeker-address-toggle]');
  const addressWell = seeker.locator('.b98-seeker-address-well');
  await addressToggle.click();
  const addressMenu = seeker.locator('[data-seeker-address-menu="1"]');
  const hdOption = addressMenu.getByRole('option', { name:'HD', exact:true });
  await expect(hdOption).toHaveAttribute('aria-selected','true');
  await expect(hdOption).toBeFocused();
  const [menuBox, wellBox] = await Promise.all([addressMenu.boundingBox(), addressWell.boundingBox()]);
  expect(Math.abs(menuBox.x - wellBox.x)).toBeLessThan(1);
  expect(Math.abs(menuBox.width - wellBox.width)).toBeLessThan(1);
  expect(Math.abs(menuBox.y - wellBox.y - wellBox.height - 2)).toBeLessThan(1);
  await page.keyboard.press('ArrowDown');
  await expect(addressMenu.getByRole('option', { name:'Applications', exact:true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title).toHaveText('Applications — File Seeker');
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Applications');

  const goMenu = await openMenu(seeker, 'Go');
  await goMenu.getByRole('menuitem', { name:'Up', exact:true }).click();
  await expect(title).toHaveText('HD — File Seeker');
  await openMenu(seeker, 'Go');
  await page.keyboard.press('Escape');
  await expect(win.locator('.menu-drop')).toBeHidden();
  await expect(win.locator('.b98-seeker-menubar span[data-menu="go"]')).toHaveAttribute('aria-expanded','false');
  await clickPlace(seeker, 'Computer');
  await expect(title).toHaveText("I1 Test User's Computer — File Seeker");
  const computerGo = await openMenu(seeker, 'Go');
  await expect(computerGo.getByRole('menuitem', { name:'Up', exact:true })).toBeDisabled();

  await clickPlace(seeker, 'Recent Opened');
  await expect(seeker.locator('[data-seeker-breadcrumbs] [aria-current="location"]')).toHaveText('Recent Opened');
  await clickPlace(seeker, 'Trash');
  await expect(seeker.locator('[data-seeker-breadcrumbs] [aria-current="location"]')).toHaveText('Trash');
});

test('Bliss98 Seeker R4: New submenu starts closed, opens on deliberate hover or keyboard, and dismisses in order', async ({ page }) => {
  const win = await openSeeker(page, { width:900, height:720 });
  const seeker = win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker, 'Desktop');

  let fileMenu = await openMenu(seeker, 'File');
  let newItem = fileMenu.locator('.menu-item.has-sub');
  let submenu = newItem.locator(':scope > .menu-sub');
  await expect(newItem).toHaveAttribute('aria-expanded','false');
  await expect(submenu).toBeHidden();
  await expect(fileMenu.getByRole('menuitem', { name:/New Window/ })).toBeDisabled();
  await newItem.focus();
  await expect(submenu).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(newItem).toHaveAttribute('aria-expanded','true');
  await expect(submenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(submenu).toBeHidden();
  await expect(newItem).toBeFocused();
  await expect(fileMenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(fileMenu).toBeHidden();
  await expect(win.locator('.b98-seeker-menubar span[data-menu="file"]')).toBeFocused();

  fileMenu = await openMenu(seeker, 'File');
  newItem = fileMenu.locator('.menu-item.has-sub');
  submenu = newItem.locator(':scope > .menu-sub');
  await expect(submenu).toBeHidden();
  await newItem.hover();
  await expect(newItem).toHaveAttribute('aria-expanded','true');
  await expect(submenu).toBeVisible();
  await fileMenu.getByRole('menuitem', { name:'Open', exact:true }).hover();
  await expect(newItem).toHaveAttribute('aria-expanded','false');
  await expect(submenu).toBeHidden();
  await page.locator('[data-seeker-search="1"]').click();
  await expect(fileMenu).toBeHidden();
});

test('Bliss98 Seeker R4: Desktop and Documents share TXT identity; generic reopen resets while restore preserves location', async ({ page }) => {
  const win = await openSeeker(page, { width:1100, height:800 });
  const seeker = win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker, 'Desktop');
  await chooseNewCommand(seeker, 'New Text File');
  const textItem = seeker.locator('[data-seeker-item^="fs:txt_"]').first();
  const id = (await textItem.getAttribute('data-seeker-item')).slice(3);
  await clickPlace(seeker, 'Documents');
  await expect(seeker.locator('[data-seeker-item="fs:' + id + '"]')).toBeVisible();
  const savedBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1') || '{"items":[]}').items);
  expect(savedBefore.filter(item => item.id === id)).toHaveLength(1);

  await win.locator('.title-controls [data-action="min"]').click();
  await expect(win).toBeHidden();
  await page.locator('#task_seeker').click();
  await expect(win).toBeVisible();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Documents');
  await win.locator('.title-controls [data-action="close"]').click();
  await expect(win).toBeHidden();
  await expect(win).toHaveCount(0);
  await page.locator('#startBtn').click();
  await page.locator('#startList .menu-item').filter({hasText:'File Seeker'}).click();
  await expect(win).toBeVisible();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText("I1 Test User's Computer");
  await expect(seeker.locator('[data-seeker-breadcrumbs] [aria-current="location"]')).toHaveText("I1 Test User's Computer");
  const savedAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1') || '{"items":[]}').items);
  expect(savedAfter.filter(item => item.id === id)).toHaveLength(1);
});

test('Bliss98 Seeker R4: shared panel material, elevated menus and readable chrome hold in Light and Dark', async ({ page }) => {
  for (const dark of [false,true]) {
    const win = await openSeeker(page, { width:1100, height:800, dark, animations:true });
    const seeker = win.locator('[data-seeker-shell="1"]');
    const panel = seeker.locator('[data-seeker-info-panel="1"]');
    const content = seeker.locator('.b98-seeker-items');
    const [panelSurface, contentSurface] = await Promise.all([
      panel.evaluate(element => getComputedStyle(element).backgroundColor),
      content.evaluate(element => getComputedStyle(element).backgroundColor),
    ]);
    expect(panelSurface).toBe(contentSurface);
    await expect(seeker.locator('.b98-seeker-status')).toHaveCSS('height','23px');
    expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false);
    expect(await page.evaluate(()=>localStorage.getItem('bliss98_animations'))).toBe('1');
    const mark = win.locator('.b98-seeker-brand img');
    await expect(mark).toHaveCSS('width','28px');
    await expect(mark).toHaveCSS('height','28px');
    await expect(win.locator('.b98-seeker-menubar')).toHaveCSS('height','24px');
    const toolbarIcon = seeker.locator('.b98-seeker-toolbar .b98-toolbar-button svg').first();
    await expect(toolbarIcon).toHaveCSS('width','20px');
    await expect(toolbarIcon).toHaveCSS('height','20px');
    const fileMenu = await openMenu(seeker, 'File');
    await expect(fileMenu).toHaveCSS('border-top-width','1px');
    await expect(fileMenu).toHaveCSS('box-shadow',/1px 1px 0px 0px inset/);
    await page.reload();
  }
});

for (const { animations, reducedMotion, label } of [
  { animations:true, reducedMotion:'no-preference', label:'enabled motion allowed' },
  { animations:true, reducedMotion:'reduce', label:'enabled motion reduced' },
  { animations:false, reducedMotion:'no-preference', label:'disabled motion allowed' },
  { animations:false, reducedMotion:'reduce', label:'disabled motion reduced' },
]) {
  test(`Bliss98 Seeker R4: brand mark honors animation and reduced-motion preferences — ${label}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const win = await openSeeker(page, { animations });
    const mark = win.locator('.b98-seeker-brand');
    await expect(mark).toBeAttached();
    const image = mark.locator('img');
    const shouldShow = animations && reducedMotion !== 'reduce';
    if (shouldShow) {
      await expect(image).toHaveCount(1);
      await expect.poll(() => image.evaluate(node => node.complete && node.naturalWidth)).toBe(1300);
    } else {
      await expect(image).toHaveCount(0);
    }
  });
}

test('Platinum and Bliss X keep their existing Seeker template in Light and Dark', async ({ page }) => {
  for (const system of ['blissos','blissaqua']) {
    for (const dark of [false,true]) {
      const win = await openSeeker(page, { system, dark });
      await expect(win.locator('[data-seeker-shell="1"]')).toBeVisible();
      await expect(win.locator('[data-seeker-shell="1"]')).not.toHaveClass(/bliss98-ui/);
      await expect(win.locator('.seeker-sidebar')).toBeVisible();
      await expect(win.locator('.b98-seeker-menubar')).toHaveCount(0);
      await page.reload();
    }
  }
});

test('Platinum and Bliss X global menus retain click switching and Escape in Light/Dark', async ({ page }) => {
  for (const system of ['blissos','blissaqua']) {
    for (const dark of [false,true]) {
      const win = await openSeeker(page, { system, dark });
      const file = page.locator('#blissosMenubar [data-blissos-menu="file"]');
      const help = page.locator('#blissosMenubar [data-blissos-menu="help"]');
      const drop = page.locator('#blissosMenuDrop');

      await expect(win.locator('[data-seeker-shell="1"]')).toBeVisible();
      await file.click();
      await expect(drop).toBeVisible();
      await expect(file).toHaveClass(/active/);
      await help.click();
      await expect(drop).toBeVisible();
      await expect(file).not.toHaveClass(/active/);
      await expect(help).toHaveClass(/active/);
      await page.keyboard.press('Escape');
      await expect(drop).toBeHidden();
    }
  }
});

test('Bliss98 Seeker R5: four views stay synchronized and preserve selection', async ({ page }) => {
  const win=await openSeeker(page,{width:1180,height:820});
  const seeker=win.locator('[data-seeker-shell="1"]');
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  if(captureDir)mkdirSync(captureDir,{recursive:true});
  await clickPlace(seeker,'Desktop');
  const firstItem=seeker.locator('[data-seeker-item]').first();
  const selectedKey=await firstItem.getAttribute('data-seeker-item');
  await firstItem.click();
  const modes=[
    {id:'large-icons',className:'seeker-items-large-icons',label:'Large Icons'},
    {id:'small-icons',className:'seeker-items-small-icons',label:'Small Icons'},
    {id:'list',className:'seeker-items-list',label:'List'},
    {id:'details',className:'seeker-items-details',label:'Details'},
  ];
  for(const mode of modes){
    await seeker.locator('[data-seeker-views-toggle]').click();
    const option=seeker.locator('[data-seeker-view="'+mode.id+'"]');
    await expect(option).toBeVisible();
    await option.click();
    await expect(seeker.locator('.b98-seeker-items')).toHaveClass(new RegExp(mode.className));
    await expect(seeker.locator('[data-seeker-item="'+selectedKey+'"]')).toHaveAttribute('aria-selected','true');
    if(captureDir)await win.screenshot({path:join(captureDir,'U4-B98-I1-R6-'+mode.id+'.png'),animations:'disabled'});
    await seeker.locator('[data-seeker-views-toggle]').click();
    await expect(seeker.locator('[data-seeker-view="'+mode.id+'"][aria-checked="true"]')).toHaveCount(1);
    await expect(seeker.locator('[data-seeker-views-toggle]')).toHaveAttribute('aria-expanded','true');
    await page.keyboard.press('Escape');
    const viewMenu=await openMenu(seeker,'View');
    const checked= viewMenu.locator('[role="menuitemradio"][aria-checked="true"]');
    await expect(checked).toHaveCount(1);
    await expect(checked).toContainText(mode.label);
    await page.keyboard.press('Escape');
  }
  const nameHeader=seeker.locator('[data-seeker-sort="name"]');
  const nameColumn=nameHeader.locator('xpath=..');
  await expect(nameColumn).toHaveAttribute('aria-sort','ascending');
  await nameHeader.click();
  await expect(nameColumn).toHaveAttribute('aria-sort','descending');
  await expect(seeker.locator('[data-seeker-item="'+selectedKey+'"][aria-selected="true"]')).toBeVisible();
});

test('Bliss98 Seeker R6: Trash Details shows the real path and File > Restore returns the same item', async ({ page }) => {
  const win=await openSeeker(page,{width:1180,height:820});
  const seeker=win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker,'Desktop');
  await chooseNewCommand(seeker,'New Folder');
  const folder=seeker.locator('[data-seeker-item^="fs:folder_"]').filter({hasText:'New Folder'});
  await expect(folder).toBeVisible();
  await folder.dblclick();
  await chooseNewCommand(seeker,'New Text File');
  const item=seeker.locator('[data-seeker-item^="fs:txt_"]').first();
  await expect(item).toBeVisible();
  const key=await item.getAttribute('data-seeker-item');
  await item.click();
  await seeker.locator('.b98-seeker-toolbar [data-seeker-command="delete"]').click();
  await clickPlace(seeker,'Trash');
  await seeker.locator('[data-seeker-views-toggle]').click();
  await seeker.locator('[data-seeker-view="details"]').click();
  const row=seeker.locator('[data-seeker-item="'+key+'"]');
  await expect(row).toBeVisible();
  await expect(seeker.locator('.b98-seeker-table thead')).toContainText('Original Location');
  const locationCell=row.locator('.b98-seeker-location-cell');
  await expect(locationCell).toHaveText('Desktop › New Folder');
  const locationMetrics=await locationCell.evaluate(cell=>{
    const heading=[...cell.closest('table').querySelectorAll('thead th')].find(th=>th.textContent.includes('Original Location'));
    const cellRect=cell.getBoundingClientRect(),headingRect=heading.getBoundingClientRect(),text=cell.querySelector('.b98-seeker-cell-text');
    return {display:getComputedStyle(cell).display,textDisplay:getComputedStyle(text).display,edges:[Math.abs(headingRect.left-cellRect.left),Math.abs(headingRect.right-cellRect.right)],textContained:text.getBoundingClientRect().left>=cellRect.left&&text.getBoundingClientRect().right<=cellRect.right+1};
  });
  expect(locationMetrics.display).toBe('table-cell');
  expect(locationMetrics.textDisplay).toBe('block');
  expect(locationMetrics.edges.every(edge=>edge<=1)).toBe(true);
  expect(locationMetrics.textContained).toBe(true);
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  if(captureDir){mkdirSync(captureDir,{recursive:true});await win.screenshot({path:join(captureDir,'U4-B98-I1-R6-Trash-Details.png'),animations:'disabled'});}
  await row.click();
  const fileMenu=await openMenu(seeker,'File');
  await expect(fileMenu.getByRole('menuitem',{name:'Restore',exact:true})).toBeEnabled();
  await fileMenu.getByRole('menuitem',{name:'Restore',exact:true}).click();
  await expect(row).toHaveCount(0);
  await clickPlace(seeker,'Desktop');
  await seeker.locator('[data-seeker-item^="fs:folder_"]').filter({hasText:'New Folder'}).dblclick();
  await expect(seeker.locator('[data-seeker-item="'+key+'"]').first()).toBeVisible();
});

test('Bliss98 Seeker R6: Empty Trash confirmation cancels safely and confirms once', async ({ page }) => {
  const win=await openSeeker(page,{width:1180,height:820});
  const seeker=win.locator('[data-seeker-shell="1"]');
  await clickPlace(seeker,'Desktop');
  await chooseNewCommand(seeker,'New Text File');
  const item=seeker.locator('[data-seeker-item^="fs:txt_"]').first();
  const key=await item.getAttribute('data-seeker-item');
  await item.click();
  await seeker.locator('.b98-seeker-toolbar [data-seeker-command="delete"]').click();
  await clickPlace(seeker,'Trash');
  const emptyLink=seeker.locator('[data-seeker-trash-empty="1"]');
  await expect(emptyLink).toBeEnabled();
  await emptyLink.click();
  let dialog=page.locator('dialog[data-dialog-presentation="bliss98"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCount(1);
  await expect(dialog.locator('[data-dialog-action="cancel"]')).toBeFocused();
  await emptyLink.evaluate(element=>element.click());
  await expect(page.locator('dialog[data-dialog-presentation="bliss98"]')).toHaveCount(1);
  await dialog.locator('[data-dialog-action="cancel"]').click();
  await expect(dialog).toHaveCount(0);
  await expect(seeker.locator('[data-seeker-item="'+key+'"]')).toBeVisible();
  await emptyLink.click();
  dialog=page.locator('dialog[data-dialog-presentation="bliss98"]');
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  await expect(dialog).toHaveAttribute('role','alertdialog');
  await expect(dialog).not.toHaveAttribute('aria-modal','true');
  await expect(dialog.locator('.b98-universal-dialog-titlebar')).toHaveAttribute('data-drag','1');
  const alertIcon=dialog.locator('.b98-universal-dialog-icon img');
  await expect(alertIcon).toHaveAttribute('src',/assets\/shared\/ui\/alert\.png/);
  await expect.poll(()=>alertIcon.evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(alertIcon).toBeVisible();
  if(captureDir){mkdirSync(captureDir,{recursive:true});await page.screenshot({path:join(captureDir,'U4-B98-I1-R6-Empty-Trash-Universal-Dialog.png'),animations:'disabled'});}
  await expect(page.locator('.b98-trash-confirm-layer, .b98-trash-confirm-dialog')).toHaveCount(0);
  const beforeDrag=await dialog.boundingBox();
  const titlebar=dialog.locator('.b98-universal-dialog-titlebar');
  const titlebarBox=await titlebar.boundingBox();
  await page.mouse.move(titlebarBox.x+titlebarBox.width/2,titlebarBox.y+titlebarBox.height/2);
  await page.mouse.down();
  await page.mouse.move(titlebarBox.x+titlebarBox.width/2+30,titlebarBox.y+titlebarBox.height/2+18,{steps:3});
  await page.mouse.up();
  await expect.poll(async()=>{
    const after=await dialog.boundingBox();
    return Math.abs(after.x-beforeDrag.x)>=20&&Math.abs(after.y-beforeDrag.y)>=10;
  }).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(seeker.locator('[data-seeker-item="'+key+'"]')).toBeVisible();
  await emptyLink.click();
  dialog=page.locator('dialog[data-dialog-presentation="bliss98"]');
  await dialog.locator('[data-dialog-close]').click();
  await expect(dialog).toHaveCount(0);
  await expect(seeker.locator('[data-seeker-item="'+key+'"]')).toBeVisible();
  await emptyLink.click();
  dialog=page.locator('dialog[data-dialog-presentation="bliss98"]');
  await win.locator('.title-controls [data-action="close"]').click();
  await expect(win).toBeHidden();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(id=>JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1')||'{"items":[]}').items.some(saved=>saved.id===id),key.slice(3))).toBe(true);
  await page.locator('#startBtn').click();
  await page.locator('#startList .menu-item').filter({hasText:'File Seeker'}).click();
  const reopenedSeeker=page.locator('#win_seeker [data-seeker-shell="1"]');
  await expect(reopenedSeeker).toBeVisible();
  await clickPlace(reopenedSeeker,'Trash');
  const reopenedEmptyLink=reopenedSeeker.locator('[data-seeker-trash-empty="1"]');
  await reopenedEmptyLink.click();
  dialog=page.locator('dialog[data-dialog-presentation="bliss98"]');
  await dialog.locator('[data-dialog-action="delete"]').click();
  await expect(dialog).toHaveCount(0);
  await expect(reopenedSeeker.locator('[data-seeker-trash-empty-state]')).toBeVisible();
  await expect(reopenedEmptyLink).toBeDisabled();
  await expect(reopenedSeeker.locator('[data-seeker-item="'+key+'"]')).toHaveCount(0);
  const fsItems=await page.evaluate(()=>JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1')||'{"items":[]}').items);
  expect(fsItems.some(saved=>saved.id===key.slice(3))).toBe(false);
});

test('Bliss98 Seeker R6: layout geometry and window containment stay stable across views', async ({ page }) => {
  const win=await openSeekerWithManyFiles(page,{count:40,width:1280,height:900});
  const seeker=win.locator('[data-seeker-shell="1"]');
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  if(captureDir)mkdirSync(captureDir,{recursive:true});
  const capture=async name=>{if(captureDir)await win.screenshot({path:join(captureDir,name),animations:'disabled'});};
  await clickPlace(seeker,'Desktop');
  const initial=await win.boundingBox();
  const setView=async id=>{
    await seeker.locator('[data-seeker-views-toggle]').click();
    await seeker.locator('[data-seeker-view="'+id+'"]').click();
    await expect(seeker.locator('[data-seeker-view="'+id+'"][aria-checked="true"]')).toHaveCount(1);
    await expect(seeker.locator('[data-seeker-views-toggle]')).toHaveAttribute('aria-expanded','false');
    await expect(seeker.locator('.b98-seeker-status')).toBeVisible();
    const rect=await win.boundingBox();
    expect(Math.abs(rect.x-initial.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(rect.y-initial.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(rect.width-initial.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(rect.height-initial.height)).toBeLessThanOrEqual(1);
  };

  await capture('U4-B98-I1-R6-Large-Icons.png');
  await setView('small-icons');
  const compactIcon=await seeker.locator('.seeker-items-small-icons .seeker-item-icon').first().evaluate(node=>({width:node.getBoundingClientRect().width,height:node.getBoundingClientRect().height,flexBasis:getComputedStyle(node).flexBasis}));
  expect(compactIcon).toEqual({width:20,height:20,flexBasis:'20px'});
  await capture('U4-B98-I1-R6-Small-Icons.png');
  await setView('list');
  const listMetrics=await seeker.locator('.b98-seeker-items').evaluate(host=>{
    const rows=getComputedStyle(host).gridTemplateRows.split(' ').length;
    const items=[...host.querySelectorAll('[data-seeker-item]')];
    const first=items[0]?.getBoundingClientRect(),nextColumn=items[rows]?.getBoundingClientRect();
    return {tableCount:host.querySelectorAll('table').length,display:getComputedStyle(host).display,flow:getComputedStyle(host).gridAutoFlow,rowCount:rows,itemCount:items.length,columnsVisible:!!first&&!!nextColumn&&nextColumn.left>first.left+40,iconWidth:items[0]?.querySelector('.seeker-item-icon')?.getBoundingClientRect().width};
  });
  expect(listMetrics.tableCount).toBe(0);
  expect(listMetrics.display).toBe('grid');
  expect(listMetrics.flow).toContain('column');
  expect(listMetrics.itemCount).toBeGreaterThan(listMetrics.rowCount);
  expect(listMetrics.columnsVisible).toBe(true);
  expect(listMetrics.iconWidth).toBe(20);
  await capture('U4-B98-I1-R6-List.png');

  await setView('details');
  const details=seeker.locator('.b98-seeker-items');
  await capture('U4-B98-I1-R6-Details.png');
  const tableMetrics=await details.evaluate(host=>{
    const table=host.querySelector('table'),head=[...table.querySelectorAll('thead th')],cells=[...table.querySelector('tbody tr').children];
    const rows=[...table.querySelectorAll('tbody tr')].map(row=>row.getBoundingClientRect());
    const icon=table.querySelector('.b98-seeker-name-content .seeker-item-icon').getBoundingClientRect();
    const nameCell=cells[0].getBoundingClientRect();
    const longLabel=[...table.querySelectorAll('.b98-file-label')].find(label=>label.textContent.startsWith('R6 geometry item'));
    const labelRect=longLabel.getBoundingClientRect();
    return {rowDisplay:getComputedStyle(table.querySelector('tbody tr')).display,cellDisplays:cells.map(cell=>getComputedStyle(cell).display),columnEdges:head.map((cell,index)=>[Math.abs(cell.getBoundingClientRect().left-cells[index].getBoundingClientRect().left),Math.abs(cell.getBoundingClientRect().right-cells[index].getBoundingClientRect().right)]),rowsDoNotOverlap:rows.every((row,index)=>index===0||row.top>=rows[index-1].bottom-1),iconContained:icon.left>=nameCell.left&&icon.right<=nameCell.right&&icon.top>=nameCell.top&&icon.bottom<=nameCell.bottom,labelContained:labelRect.left>=nameCell.left&&labelRect.right<=nameCell.right+1,longNameNeedsEllipsis:longLabel.scrollWidth>longLabel.clientWidth};
  });
  expect(tableMetrics.rowDisplay).toBe('table-row');
  expect(tableMetrics.cellDisplays.every(display=>display==='table-cell')).toBe(true);
  expect(tableMetrics.columnEdges.every(([left,right])=>left<=1&&right<=1)).toBe(true);
  expect(tableMetrics.rowsDoNotOverlap).toBe(true);
  expect(tableMetrics.iconContained).toBe(true);
  expect(tableMetrics.labelContained).toBe(true);
  expect(tableMetrics.longNameNeedsEllipsis).toBe(true);
  const firstRow=details.locator('tbody tr').first();
  await firstRow.click();
  const selectedKey=await firstRow.getAttribute('data-seeker-item');
  await expect(firstRow).toHaveAttribute('aria-selected','true');
  await capture('U4-B98-I1-R6-Details-Selected.png');
  for(const key of ['name','size','type']){
    const header=seeker.locator('[data-seeker-sort="'+key+'"]');
    const currentDirection=await header.locator('xpath=..').getAttribute('aria-sort');
    const wasActive=currentDirection==='ascending'||currentDirection==='descending';
    const firstDirection=wasActive?(currentDirection==='ascending'?'descending':'ascending'):'ascending';
    await header.click();
    await expect(header.locator('xpath=..')).toHaveAttribute('aria-sort',firstDirection);
    await header.click();
    await expect(header.locator('xpath=..')).toHaveAttribute('aria-sort',firstDirection==='ascending'?'descending':'ascending');
    await expect(seeker.locator('[data-seeker-item="'+selectedKey+'"]').first()).toHaveAttribute('aria-selected','true');
    const rect=await win.boundingBox();
    expect(Math.abs(rect.height-initial.height)).toBeLessThanOrEqual(1);
  }
  const search=seeker.locator('[data-seeker-search="1"]');
  const allRows=await seeker.locator('.b98-seeker-table tbody tr').count();
  expect(allRows).toBeGreaterThan(40);
  await search.fill('R6 fixture 003');
  await expect(seeker.locator('.b98-seeker-table tbody tr')).toHaveCount(1);
  await search.fill('');
  await expect(seeker.locator('.b98-seeker-table tbody tr')).toHaveCount(allRows);
  const resize=win.locator('.resize');
  const resizeBox=await resize.boundingBox();
  await page.mouse.move(resizeBox.x+resizeBox.width-2,resizeBox.y+resizeBox.height-2);
  await page.mouse.down();
  await page.mouse.move(resizeBox.x+resizeBox.width-250,resizeBox.y+resizeBox.height-90,{steps:6});
  await page.mouse.up();
  await expect.poll(async()=>{
    const rect=await win.boundingBox();
    return rect.width<initial.width-100&&rect.height<initial.height-25;
  }).toBe(true);
  const horizontal=await details.evaluate(host=>({clientWidth:host.clientWidth,scrollWidth:host.scrollWidth,tableWidth:host.querySelector('table').getBoundingClientRect().width}));
  expect(horizontal.scrollWidth).toBeGreaterThan(horizontal.clientWidth);
  expect(horizontal.tableWidth).toBeGreaterThan(horizontal.clientWidth);
  const status=await seeker.locator('.b98-seeker-status').boundingBox();
  const winBox=await win.boundingBox();
  expect(status.y+status.height).toBeLessThanOrEqual(winBox.y+winBox.height+1);
  await capture('U4-B98-I1-R6-Details-Narrow.png');

  await page.goto('/');
  await startInstalledSession(page,{system:'bliss98',dark:true,language:'en',displayName:'I1 Dark Geometry User',profileId:'bliss98-i1-r6-dark'});
  const darkIcon=page.locator('#iconGrid .icon[data-app-id="seeker"]');
  await darkIcon.dblclick();
  const darkWin=page.locator('#win_seeker');
  await expect(darkWin).toBeVisible();
  if(captureDir)await darkWin.screenshot({path:join(captureDir,'U4-B98-I1-R6-Bliss98-Dark.png'),animations:'disabled'});
});

test('Bliss98 Seeker R7: Documents view transitions clear list geometry without item overlap', async ({ page }) => {
  const win=await openSeekerWithManyFiles(page,{count:44,width:1280,height:900});
  const seeker=win.locator('[data-seeker-shell="1"]');
  const host=seeker.locator('[data-seeker-items="1"]');
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  if(captureDir)mkdirSync(captureDir,{recursive:true});
  const capture=async name=>{if(captureDir)await win.screenshot({path:join(captureDir,name),animations:'disabled'});};
  const setView=async id=>{
    await seeker.locator('[data-seeker-views-toggle]').click();
    await seeker.locator('[data-seeker-view="'+id+'"]').click();
    await expect(seeker.locator('[data-seeker-view="'+id+'"][aria-checked="true"]')).toHaveCount(1);
  };
  const inspectGeometry=async()=>{
    const metrics=await host.evaluate(container=>{
      const items=[...container.querySelectorAll('.b98-seeker-item')];
      const rect=node=>{const value=node.getBoundingClientRect();return {left:value.left,right:value.right,top:value.top,bottom:value.bottom,height:value.height};};
      const intersects=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
      const visual=items.map(item=>({icon:rect(item.querySelector('.seeker-item-icon')),label:rect(item.querySelector('.seeker-item-label')),item:rect(item)}));
      let crossOverlaps=0,itemOverlaps=0;
      for(let first=0;first<visual.length;first++)for(let second=first+1;second<visual.length;second++){
        if(intersects(visual[first].item,visual[second].item))itemOverlaps++;
        if(intersects(visual[first].icon,visual[second].label)||intersects(visual[first].label,visual[second].icon))crossOverlaps++;
      }
      const longLabel=items.find(item=>item.querySelector('.seeker-item-label')?.textContent.includes('deliberately long name'))?.querySelector('.seeker-item-label');
      return {inlineRows:container.style.gridTemplateRows,count:items.length,itemOverlaps,crossOverlaps,longLabelHeight:longLabel?.getBoundingClientRect().height||0};
    });
    expect(metrics.count).toBeGreaterThan(30);
    expect(metrics.inlineRows).toBe('');
    expect(metrics.itemOverlaps).toBe(0);
    expect(metrics.crossOverlaps).toBe(0);
    expect(metrics.longLabelHeight).toBeGreaterThan(18);
  };

  await clickPlace(seeker,'Documents');
  await setView('large-icons');
  await setView('details');
  await setView('large-icons');
  await inspectGeometry();
  await capture('U4-B98-I1-R7-Large-After-Details.png');

  const selected=host.locator('[data-seeker-item]').first();
  await selected.click();
  const selectedKey=await selected.getAttribute('data-seeker-item');
  await expect(selected).toHaveAttribute('aria-selected','true');
  const beforeResize=await win.boundingBox();
  const resize=win.locator('.resize');
  const resizeBox=await resize.boundingBox();
  await page.mouse.move(resizeBox.x+resizeBox.width-2,resizeBox.y+resizeBox.height-2);
  await page.mouse.down();
  await page.mouse.move(resizeBox.x+resizeBox.width-180,resizeBox.y+resizeBox.height-70,{steps:5});
  await page.mouse.up();
  await expect.poll(async()=>{const after=await win.boundingBox();return after.width<beforeResize.width-100&&after.height<beforeResize.height-30;}).toBe(true);
  await setView('list');
  await expect(host.locator('[data-seeker-item="'+selectedKey+'"]')).toHaveAttribute('aria-selected','true');
  await setView('details');
  await setView('small-icons');
  await setView('large-icons');
  await expect(host.locator('[data-seeker-item="'+selectedKey+'"]')).toHaveAttribute('aria-selected','true');
  await inspectGeometry();
});

test('Bliss98 Seeker R7: Empty Trash uses canonical Light/Dark titlebars and leaves other themes unchanged', async ({ page }) => {
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  for(const dark of [false,true]){
    const win=await openSeeker(page,{system:'bliss98',dark,width:1180,height:820});
    const seeker=win.locator('[data-seeker-shell="1"]');
    await clickPlace(seeker,'Desktop');
    await chooseNewCommand(seeker,'New Text File');
    const item=seeker.locator('[data-seeker-item^="fs:txt_"]').first();
    await item.click();
    await seeker.locator('.b98-seeker-toolbar [data-seeker-command="delete"]').click();
    await clickPlace(seeker,'Trash');
    const emptyLink=seeker.locator('[data-seeker-trash-empty="1"]');
    await expect(emptyLink).toBeEnabled();
    await emptyLink.click();
    const dialog=page.locator('dialog[data-dialog-presentation="bliss98"]');
    await expect(dialog).toBeVisible();
    const titlebar=dialog.locator('.b98-universal-dialog-titlebar');
    const close=titlebar.locator('[data-dialog-close]');
    const metrics=await dialog.evaluate(node=>{
      const titlebar=node.querySelector('.b98-universal-dialog-titlebar'),close=titlebar.querySelector('[data-dialog-close]'),footer=node.querySelector('footer'),buttons=[...footer.querySelectorAll('button')],dialogRect=node.getBoundingClientRect(),footerRect=footer.getBoundingClientRect(),icon=node.querySelector('.b98-universal-dialog-icon img').getBoundingClientRect(),message=node.querySelector('.b98-universal-dialog-content p').getBoundingClientRect();
      const buttonRect=buttons.length?{left:buttons[0].getBoundingClientRect().left,right:buttons[buttons.length-1].getBoundingClientRect().right}:null;
      const closeRect=close.getBoundingClientRect();
      return {surface:getComputedStyle(node).backgroundColor,titlebarClass:titlebar.className,titlebarBackground:getComputedStyle(titlebar).backgroundImage,ownerActive:titlebar.dataset.ownerActive,closeClass:close.className,closeSize:[closeRect.width,closeRect.height],centered:!!buttonRect&&Math.abs((buttonRect.left+buttonRect.right)/2-(footerRect.left+footerRect.right)/2)<=2,iconMessageAligned:Math.abs((icon.top+icon.bottom)/2-(message.top+message.bottom)/2)<=4,focusStyle:getComputedStyle(document.activeElement).outlineStyle,actions:buttons.map(button=>button.textContent.trim()),dialogWidth:dialogRect.width};
    });
    expect(metrics.titlebarClass.split(/\s+/)).toContain('titlebar');
    expect(metrics.titlebarBackground).toContain('linear-gradient');
    expect(metrics.titlebarBackground).not.toContain('repeating-linear-gradient');
    expect(metrics.ownerActive).toBe('1');
    expect(metrics.closeClass.split(/\s+/)).toContain('b98-window-control');
    expect(metrics.closeSize).toEqual([17,16]);
    expect(metrics.centered).toBe(true);
    expect(metrics.iconMessageAligned).toBe(true);
    expect(metrics.focusStyle).toBe('dotted');
    expect(metrics.actions).toEqual(['Yes','No']);
    await expect(dialog.locator('[data-dialog-action="cancel"]')).toBeFocused();
    expect(metrics.surface).toBe(dark?'rgb(48, 48, 48)':'rgb(233, 233, 233)');
    const activeBackground=metrics.titlebarBackground;
    await win.evaluate(owner=>{owner.classList.remove('active');owner.dataset.active='0';},null);
    await expect.poll(()=>titlebar.getAttribute('data-owner-active')).toBe('0');
    const inactiveBackground=await titlebar.evaluate(node=>getComputedStyle(node).backgroundImage);
    expect(inactiveBackground).not.toBe(activeBackground);
    await win.evaluate(owner=>{owner.classList.add('active');owner.dataset.active='1';},null);
    await expect.poll(()=>titlebar.getAttribute('data-owner-active')).toBe('1');
    if(captureDir){mkdirSync(captureDir,{recursive:true});await page.screenshot({path:join(captureDir,dark?'U4-B98-I1-R7-Empty-Trash-Dark.png':'U4-B98-I1-R7-Empty-Trash-Light.png'),animations:'disabled'});}
    await dialog.locator('[data-dialog-action="cancel"]').click();
    await page.goto('/');
  }

  for(const system of ['blissos','blissaqua']){
    await page.goto('/');
    await startInstalledSession(page,{system,dark:false,language:'en',displayName:'I1 R7 Dialog User',profileId:'bliss98-i1-r7-'+system});
    await page.evaluate(()=>window.BlissDialogs.open({type:'destructive',title:'Dialog isolation check',message:'The existing themed dialog presentation remains active.',icon:'./assets/shared/ui/alert.png'}));
    const dialog=page.locator('dialog[data-dialog-presentation="platinum"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveClass(/platinum-ui/);
    await expect(dialog).not.toHaveClass(/b98-universal-dialog/);
    await expect(dialog.locator('.b98-universal-dialog-titlebar, .b98-button, .b98-window-control')).toHaveCount(0);
    await expect(dialog.locator('.pui-button')).toHaveCount(2);
    await dialog.locator('[data-dialog-action="cancel"]').click();
  }
});


test('Bliss98 Seeker R8: Pixel Classic toolbar states, Views menu, accent, and narrow containment', async ({ page }) => {
  const captureDir=process.env.BLISS_CAPTURE_DIR;
  if(captureDir)mkdirSync(captureDir,{recursive:true});
  const capture=async (name, target=null)=>{
    if(!captureDir)return;
    await (target||win).screenshot({path:join(captureDir,name),animations:'disabled'});
  };
  let win=await openSeeker(page,{width:1280,height:900});
  let seeker=win.locator('[data-seeker-shell="1"]');
  let toolbar=seeker.locator('.b98-seeker-toolbar');
  let views=toolbar.locator('[data-seeker-views-toggle]');
  const commands=toolbar.locator('[data-seeker-command]');
  await expect(commands).toHaveCount(9);
  expect(await commands.evaluateAll(nodes=>nodes.map(node=>node.dataset.seekerCommand))).toEqual(['back','forward','up','cut','copy','paste','undo','delete','properties']);
  await expect(views).toHaveCount(1);
  const iconSourceReport=await page.evaluate(async iconCases=>{
    const response=await fetch('./assets/themes/bliss98/icons/seeker-toolbar/glyph-manifest.json');
    if(!response.ok) throw new Error(`Icon manifest HTTP ${response.status}`);
    const manifest=await response.json();
    const sortedPairs=record=>Object.keys(record).sort().map(key=>[key,record[key]]);
    const shapeSignature=parent=>[...parent.children].map(node=>[node.localName,sortedPairs(Object.fromEntries([...node.attributes].map(attr=>[attr.name,attr.value])))]);
    const results=[];
    for(const {command,record} of iconCases){
      const svg=document.querySelector(`#win_seeker [data-seeker-command="${command}"] .b98-seeker-toolbar-glyph`);
      if(!svg) throw new Error(`Missing rendered glyph for ${command}`);
      const use=svg.querySelector('use');
      const href=use?.getAttribute('href')||'';
      const entry=manifest.commands[record];
      const sourceUrl=new URL(href,location.href);
      if(sourceUrl.pathname.split('/').pop()!==entry.filename) throw new Error(`${command} references ${sourceUrl.pathname}, expected ${entry.filename}`);
      const assetResponse=await fetch(sourceUrl.pathname);
      if(!assetResponse.ok) throw new Error(`${command} asset HTTP ${assetResponse.status}`);
      const xml=new DOMParser().parseFromString(await assetResponse.text(),'image/svg+xml');
      const source=xml.querySelector('#icon');
      if(!source) throw new Error(`${entry.filename} has no #icon geometry`);
      const expected=entry.nodes.map(([tag,attrs])=>[tag,sortedPairs(attrs)]);
      const actual=shapeSignature(source);
      const bounds=use.getBBox();
      results.push({command,filename:entry.filename,href,geometryMatches:JSON.stringify(actual)===JSON.stringify(expected),stroke:source.getAttribute('stroke'),strokeWidth:source.getAttribute('stroke-width'),viewBox:xml.documentElement.getAttribute('viewBox'),renderedBounds:{width:bounds.width,height:bounds.height}});
    }
    return results;
  },[
    {command:'back',record:'Back'},{command:'forward',record:'Forward'},{command:'up',record:'Up'},
    {command:'cut',record:'Cut'},{command:'copy',record:'Copy'},{command:'paste',record:'Paste'},
    {command:'undo',record:'Undo'},{command:'delete',record:'Delete'},{command:'properties',record:'Properties'}
  ]);
  expect(iconSourceReport).toHaveLength(9);
  for(const icon of iconSourceReport){
    expect(icon.geometryMatches,`${icon.command} geometry matches ${icon.filename}`).toBe(true);
    expect(icon.stroke).toBe('currentColor');
    expect(icon.strokeWidth).toBe('1.65');
    expect(icon.viewBox).toBe('0 0 24 24');
    expect(icon.renderedBounds.width,`${icon.command} rendered width`).toBeGreaterThan(0);
    expect(icon.renderedBounds.height,`${icon.command} rendered height`).toBeGreaterThan(0);
  }
  const initialMetrics=await toolbar.evaluate(node=>{
    const button=node.querySelector('.b98-toolbar-button'),icon=button.querySelector('.b98-toolbar-icon svg'),label=button.querySelector('.b98-toolbar-label'),rect=button.getBoundingClientRect();
    const grid=node.querySelector('.b98-toolbar-view-grid');
    return {height:rect.height,minWidth:getComputedStyle(button).minWidth,iconWidth:getComputedStyle(icon).width,labelSize:getComputedStyle(label).fontSize,gap:getComputedStyle(button).gap,gridWidth:getComputedStyle(grid).width,gridGap:getComputedStyle(grid).gap,tiles:grid.children.length};
  });
  expect(initialMetrics).toEqual({height:46,minWidth:'56px',iconWidth:'20px',labelSize:'11px',gap:'4px',gridWidth:'17px',gridGap:'3px',tiles:4});
  const viewTiles=views.locator('.b98-toolbar-view-tile');
  await expect(viewTiles).toHaveCount(4);
  await capture('U4-B98-I1-R8-Normal-Light.png');
  await capture('U4-B98-I1-R8-Toolbar-Light-Disabled.png',toolbar);
  const back=toolbar.locator('[data-seeker-command="back"]');
  await expect(back).toBeDisabled();
  await back.hover();
  const disabledColor=await back.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).color);
  const disabledStyle=await back.evaluate(node=>({boxShadow:getComputedStyle(node).boxShadow,background:getComputedStyle(node).backgroundColor,border:getComputedStyle(node).borderTopColor}));
  expect(disabledStyle).toEqual({boxShadow:'none',background:'rgba(0, 0, 0, 0)',border:'rgba(0, 0, 0, 0)'});
  expect(disabledColor).toBe(await back.evaluate(node=>getComputedStyle(node).color));
  expect(await back.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).filter)).not.toBe('none');
  await capture('U4-B98-I1-R8-Disabled-Light.png');

  await page.locator('#startBtn').click();
  await page.locator('#startList .menu-item').filter({hasText:'Settings'}).click();
  const settings=page.locator('#win_settings');
  await expect(settings).toBeVisible();
  await settings.locator('[role="tab"][data-tab="appearance"]').click();
  await settings.locator('[data-set-bliss98-accent="teal"]').click();
  const expectedAccent=await page.evaluate(()=>{
    const probe=document.createElement('span');
    probe.style.color=getComputedStyle(document.body).getPropertyValue('--bliss98-accent').trim();
    document.body.append(probe);
    const value=getComputedStyle(probe).color;
    probe.remove();
    return value;
  });
  await settings.locator('.title-controls [data-action="close"]').click();
  await page.locator('#task_seeker').click();
  await clickPlace(seeker,'Applications');
  await expect(back).toBeEnabled();
  await capture('U4-B98-I1-R8-Normal-Enabled-Light.png');
  await capture('U4-B98-I1-R8-Toolbar-Light-Normal.png',toolbar);
  await capture('U4-B98-I1-R8-Views-Detail-Light-Normal.png',views);
  await back.hover();
  const backAccent=await back.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).color);
  expect(backAccent).toBe(expectedAccent);
  await capture('U4-B98-I1-R8-Hover-Light.png');
  await capture('U4-B98-I1-R8-Toolbar-Light-Hover.png',toolbar);
  const backBox=await back.boundingBox();
  await page.mouse.move(backBox.x+backBox.width/2,backBox.y+backBox.height/2);
  await page.mouse.down();
  const backPressedTransform=await back.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).transform);
  expect(backPressedTransform).not.toBe('none');
  await capture('U4-B98-I1-R8-Pressed-Light-Back.png');
  await capture('U4-B98-I1-R8-Toolbar-Light-Pressed-Back.png',toolbar);
  await page.mouse.up();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toContainText('Computer');

  const forward=toolbar.locator('[data-seeker-command="forward"]');
  await expect(forward).toBeEnabled();
  await forward.hover();
  expect(await forward.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).color)).toBe(expectedAccent);
  const forwardBox=await forward.boundingBox();
  await page.mouse.move(forwardBox.x+forwardBox.width/2,forwardBox.y+forwardBox.height/2);
  await page.mouse.down();
  expect(await forward.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).transform)).not.toBe('none');
  await capture('U4-B98-I1-R8-Pressed-Light-Forward.png');
  await page.mouse.up();
  await expect(seeker.locator('[data-seeker-info-title="1"]')).toHaveText('Applications');

  const normalTileColor=await viewTiles.first().evaluate(node=>getComputedStyle(node).backgroundColor);
  const normalChevronColor=await views.locator('.b98-toolbar-icon > svg').evaluate(node=>getComputedStyle(node).color);
  await capture('U4-B98-I1-R8-Views-Detail-Light-Normal.png',views);
  await views.hover();
  const accentTileColor=await viewTiles.first().evaluate(node=>getComputedStyle(node).backgroundColor);
  expect(accentTileColor).not.toBe(normalTileColor);
  expect(await views.locator('.b98-toolbar-icon > svg').evaluate(node=>getComputedStyle(node).color)).toBe(normalChevronColor);
  expect(await views.locator('.b98-toolbar-view-grid').evaluate(node=>getComputedStyle(node).filter)).toBe('none');
  expect(await viewTiles.first().evaluate(node=>getComputedStyle(node).boxShadow)).toContain('inset');
  await capture('U4-B98-I1-R8-Views-Detail-Light-Hover.png',views);
  await capture('U4-B98-I1-R8-Toolbar-Light-Views-Hover.png',toolbar);
  await views.focus();
  await page.keyboard.press('Enter');
  const viewMenu=seeker.locator('.b98-seeker-view-menu');
  await expect(viewMenu).toBeVisible();
  await expect(views).toHaveAttribute('aria-expanded','true');
  expect(await views.locator('.b98-toolbar-icon').evaluate(node=>getComputedStyle(node).transform)).not.toBe('none');
  await capture('U4-B98-I1-R8-Pressed-Light.png');
  await capture('U4-B98-I1-R8-Views-Detail-Light-Pressed.png',views);
  await capture('U4-B98-I1-R8-Toolbar-Light-Views-Pressed.png',toolbar);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(viewMenu).toBeHidden();
  await expect(seeker.locator('.b98-seeker-items')).toHaveClass(/seeker-items-small-icons/);
  await expect(views).toHaveAttribute('aria-expanded','false');
  await views.click();
  await expect(viewMenu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewMenu).toBeHidden();
  await expect(views).toBeFocused();

  const wideRect=await win.boundingBox();
  const resize=win.locator('.resize');
  const resizeBox=await resize.boundingBox();
  await page.mouse.move(resizeBox.x+resizeBox.width-2,resizeBox.y+resizeBox.height-2);
  await page.mouse.down();
  await page.mouse.move(wideRect.x+420,resizeBox.y+resizeBox.height-2,{steps:6});
  await page.mouse.up();
  await expect.poll(async()=>Math.round((await win.boundingBox()).width)).toBeGreaterThan(400);
  await expect.poll(async()=>Math.round((await win.boundingBox()).width)).toBeLessThan(440);
  const titlebar=win.locator('.titlebar');
  const titlebarBox=await titlebar.boundingBox();
  await page.mouse.move(titlebarBox.x+titlebarBox.width/2,titlebarBox.y+titlebarBox.height/2);
  await page.mouse.down();
  await page.mouse.move(titlebarBox.x+titlebarBox.width/2-140,titlebarBox.y+titlebarBox.height/2,{steps:4});
  await page.mouse.up();
  await page.setViewportSize({width:440,height:844});
  await expect(win).toBeVisible();
  const narrow=await toolbar.evaluate(node=>({clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,windowWidth:node.closest('#win_seeker').getBoundingClientRect().width,viewportWidth:innerWidth,documentWidth:document.documentElement.scrollWidth}));
  expect(narrow.windowWidth).toBeLessThanOrEqual(narrow.viewportWidth);
  expect(narrow.documentWidth).toBeLessThanOrEqual(narrow.viewportWidth);
  expect(narrow.clientWidth).toBeLessThan(narrow.scrollWidth);
  await page.setViewportSize({width:900,height:900});
  const smallRect=await win.boundingBox();
  const smallHandle=await resize.boundingBox();
  await page.mouse.move(smallHandle.x+smallHandle.width-2,smallHandle.y+smallHandle.height-2);
  await page.mouse.down();
  await page.mouse.move(smallRect.x+760,smallHandle.y+smallHandle.height-2,{steps:6});
  await page.mouse.up();
  await expect.poll(async()=>Math.round((await win.boundingBox()).width)).toBeGreaterThan(750);
  await expect.poll(async()=>Math.round((await win.boundingBox()).width)).toBeLessThan(770);

  win=await openSeeker(page,{system:'bliss98',dark:true,width:1180,height:820});
  seeker=win.locator('[data-seeker-shell="1"]');
  toolbar=seeker.locator('.b98-seeker-toolbar');
  views=toolbar.locator('[data-seeker-views-toggle]');
  await expect(views.locator('.b98-toolbar-view-tile')).toHaveCount(4);
  await capture('U4-B98-I1-R8-Normal-Dark.png');
  await capture('U4-B98-I1-R8-Toolbar-Dark-Disabled.png',toolbar);
  const darkTiles=await views.locator('.b98-toolbar-view-tile').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).backgroundColor));
  expect(new Set(darkTiles).size).toBe(1);
  const darkBack=toolbar.locator('[data-seeker-command="back"]');
  await expect(darkBack).toBeDisabled();
  await darkBack.hover();
  await capture('U4-B98-I1-R8-Disabled-Dark.png');
  await clickPlace(seeker,'Applications');
  await expect(darkBack).toBeEnabled();
  await capture('U4-B98-I1-R8-Normal-Enabled-Dark.png');
  await capture('U4-B98-I1-R8-Toolbar-Dark-Normal.png',toolbar);
  await capture('U4-B98-I1-R8-Views-Detail-Dark-Normal.png',views);
  const darkChevronColor=await views.locator('.b98-toolbar-icon > svg').evaluate(node=>getComputedStyle(node).color);
  await views.hover();
  expect(await views.locator('.b98-toolbar-icon > svg').evaluate(node=>getComputedStyle(node).color)).toBe(darkChevronColor);
  expect(await views.locator('.b98-toolbar-view-grid').evaluate(node=>getComputedStyle(node).filter)).toBe('none');
  expect(await views.locator('.b98-toolbar-view-tile').first().evaluate(node=>getComputedStyle(node).boxShadow)).toContain('inset');
  await capture('U4-B98-I1-R8-Hover-Dark.png');
  await capture('U4-B98-I1-R8-Toolbar-Dark-Hover.png',toolbar);
  await capture('U4-B98-I1-R8-Views-Detail-Dark-Hover.png',views);
  await views.click();
  await expect(views).toHaveAttribute('aria-expanded','true');
  await capture('U4-B98-I1-R8-Pressed-Dark.png');
  await capture('U4-B98-I1-R8-Views-Detail-Dark-Pressed.png',views);
  await capture('U4-B98-I1-R8-Toolbar-Dark-Views-Pressed.png',toolbar);
  await page.keyboard.press('Escape');
  await expect(views).toHaveAttribute('aria-expanded','false');
});

test('Bliss98 P4 final Address/Search refinement: Light/Dark geometry, dropdown and live search', async ({ page }) => {
  const captureDir = process.env.BLISS_CAPTURE_DIR;
  if (captureDir) mkdirSync(captureDir, { recursive:true });

  for (const dark of [false, true]) {
    const mode = dark ? 'Dark' : 'Light';
    const win = await openSeeker(page, { dark, width:1100, height:760 });
    const seeker = win.locator('[data-seeker-shell="1"]');
    const addressButton = seeker.locator('[data-seeker-address-toggle]');
    const triangle = addressButton.locator('.b98-address-dropdown-triangle');
    const addressWell = seeker.locator('.b98-seeker-address-well');
    const searchBox = seeker.locator('.b98-seeker-search');
    const search = seeker.locator('[data-seeker-search="1"]');
    const searchIcon = searchBox.locator('.b98-seeker-search-icon');

    await expect(addressButton).toBeVisible();
    await expect(triangle).toBeVisible();
    const triangleMetrics = await triangle.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return { width:rect.width, height:rect.height, fill:style.backgroundColor, shape:style.clipPath };
    });
    expect(triangleMetrics).toEqual({ width:7, height:4, fill:dark?'rgb(232, 232, 232)':'rgb(17, 17, 17)', shape:'polygon(0px 0px, 100% 0px, 50% 100%)' });
    const buttonMetrics = await addressButton.evaluate(node => {
      const rect=node.getBoundingClientRect();
      return { width:rect.width, height:rect.height, borderTop:getComputedStyle(node).borderTopStyle };
    });
    expect(buttonMetrics).toEqual({ width:21, height:21, borderTop:'solid' });

    const iconReport = await searchIcon.evaluate(async node => {
      const use=node.querySelector('use');
      const href=use?.getAttribute('href')||'';
      const url=new URL(href,location.href);
      const response=await fetch(url.href);
      if(!response.ok) throw new Error(`Search SVG HTTP ${response.status}`);
      const xml=new DOMParser().parseFromString(await response.text(),'image/svg+xml');
      const root=xml.documentElement;
      const geometry=xml.querySelector('#icon');
      const rendered=use.getBBox();
      return {
        href, width:getComputedStyle(node).width, height:getComputedStyle(node).height,
        color:getComputedStyle(node).color, viewBox:root.getAttribute('viewBox'),
        stroke:root.getAttribute('stroke'), strokeWidth:root.getAttribute('stroke-width'),
        geometry:geometry ? [...geometry.children].map(child=>child.localName) : [],
        geometryFill:geometry?.getAttribute('fill'), geometryStroke:geometry?.getAttribute('stroke'),
        renderedBounds:{width:rendered.width,height:rendered.height},
        sourceReady:!!geometry && geometry.children.length===2,
      };
    });
    expect(iconReport.href).toContain('/assets/themes/bliss98/icons/seeker-toolbar/search.svg#icon');
    expect(iconReport.width).toBe('16px');
    expect(iconReport.height).toBe('16px');
    expect(iconReport.color).toBe(dark?'rgb(176, 176, 176)':'rgb(80, 80, 80)');
    expect(iconReport.viewBox).toBe('0 0 24 24');
    expect(iconReport.stroke).toBe('currentColor');
    expect(iconReport.strokeWidth).toBe('1.65');
    expect(iconReport.geometry).toEqual(['path','circle']);
    expect(iconReport.geometryFill).toBe('none');
    expect(iconReport.geometryStroke).toBe('currentColor');
    expect(iconReport.renderedBounds.width).toBeGreaterThan(0);
    expect(iconReport.renderedBounds.height).toBeGreaterThan(0);
    expect(iconReport.sourceReady).toBe(true);

    if (captureDir) {
      await addressWell.screenshot({ path:join(captureDir,`U4-B98-P4-Address-${mode}.png`), animations:'disabled' });
      await searchBox.screenshot({ path:join(captureDir,`U4-B98-P4-Search-${mode}.png`), animations:'disabled' });
    }

    await addressButton.click();
    const addressMenu=seeker.locator('[data-seeker-address-menu="1"]');
    await expect(addressButton).toHaveAttribute('aria-expanded','true');
    await expect(addressMenu).toBeVisible();
    if (captureDir) await addressMenu.screenshot({ path:join(captureDir,`U4-B98-P4-Address-Dropdown-${mode}.png`), animations:'disabled' });
    await addressButton.click();
    await expect(addressMenu).toBeHidden();
    await expect(addressButton).toHaveAttribute('aria-expanded','false');

    await search.fill('zz-no-file-matches');
    await expect(seeker.locator('.b98-seeker-empty')).toBeVisible();
    await search.fill('');
    await expect(seeker.locator('[data-seeker-item]').first()).toBeVisible();
  }
});
