import { expect, test } from '@playwright/test';
import { installS51Diagnostics, markS51DiagnosticStep } from './s51-diagnostics.mjs';
import { startInstalledSession } from './helpers/system-session.mjs';

installS51Diagnostics(test);

test.beforeEach(async ({ context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
});

test('Aqua keeps unavailable app preferences without showing the app', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  let unavailable = false;
  await context.route('**/assets/js/bliss98.bundle.js*', async route => {
    const response = await route.fetch();
    let body = await response.text();
    if(unavailable){
      const withoutArt = body.replace(/^\s*\{ id:'art', titleKey:'app.art'.*\r?\n/m, '');
      expect(withoutArt.length).toBeLessThan(body.length);
      body = withoutArt;
    }
    await route.fulfill({ response, body });
  });
  const enterAqua = async () => {
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Preference Test' });
    await expect(page.locator('#blissosDock')).toBeVisible();
  };
  const saved = () => page.evaluate(() => ({
    dock:JSON.parse(localStorage.getItem('bliss98_dock_items')),
    launchpad:JSON.parse(localStorage.getItem('bliss98_aqua_launchpad_v1')),
  }));
  await enterAqua();
  await page.evaluate(() => {
    localStorage.setItem('bliss98_dock_items', JSON.stringify([
      { type:'app', refId:'seeker' }, { type:'app', refId:'art' },
      { type:'app', refId:'music' }, { type:'trash', refId:'trash' },
    ]));
    localStorage.setItem('bliss98_aqua_launchpad_v1', JSON.stringify({
      version:1, order:['folder:probe','seeker'],
      folders:[{ id:'probe', name:'Fixture', items:['art','music'] }], page:0, openFolderId:'',
    }));
  });
  await enterAqua();
  await page.locator('#blissosDock [data-aqua-launchpad="1"]').click();
  await expect(page.locator('[data-lp-folder="probe"]')).toBeVisible();
  expect((await saved()).launchpad.folders.find(folder => folder.id === 'probe').items).toEqual(['art','music']);

  unavailable = true;
  await enterAqua();
  await expect(page.locator('#blissosDock [data-ref-id="art"]')).toHaveCount(0);
  await page.locator('#blissosDock [data-aqua-launchpad="1"]').click();
  await expect(page.locator('[data-lp-folder="probe"]')).toBeVisible();
  await expect(page.locator('[data-lp-id="art"]')).toHaveCount(0);
  let state = await saved();
  expect(state.dock.map(item => item.refId)).toContain('art');
  expect(state.launchpad.order[0]).toBe('folder:probe');
  expect(state.launchpad.folders.find(folder => folder.id === 'probe').items).toEqual(['art','music']);

  await page.locator('.aqua-launchpad-panel').click({ button:'right', position:{ x:20, y:20 } });
  await page.locator('[data-lp-context-action="arrange"]').click();
  const arrangedOrder = (await saved()).launchpad.order;
  expect(arrangedOrder).toContain('folder:probe');
  expect((await saved()).launchpad.folders.find(folder => folder.id === 'probe').items).toEqual(['art','music']);

  await page.keyboard.press('Escape');
  await expect(page.locator('#aquaLaunchpad')).toBeHidden();
  await page.locator('#blissosDock [data-ref-id="music"]').click({ button:'right' });
  await page.locator('#ctxMenu [data-ctx-action="removeDock"]').click();
  state = await saved();
  expect(state.dock.map(item => item.refId)).toContain('art');
  expect(state.dock.map(item => item.refId)).not.toContain('music');
  await page.reload();
  state = await saved();
  expect(state.launchpad.folders.find(folder => folder.id === 'probe').items).toEqual(['art','music']);

  unavailable = false;
  await enterAqua();
  await expect(page.locator('#blissosDock [data-ref-id="art"]')).toBeVisible();
  await expect(page.locator('#blissosDock [data-ref-id="music"]')).toHaveCount(0);
  await page.locator('#blissosDock [data-aqua-launchpad="1"]').click();
  await expect(page.locator('[data-lp-folder="probe"]')).toBeVisible();
  await page.locator('[data-lp-folder="probe"]').click();
  await expect(page.locator('[data-lp-id="art"][data-lp-folder-parent="probe"]')).toBeVisible();
  state = await saved();
  expect(state.dock.map(item => item.refId)).toEqual(['seeker','art','trash']);
  expect(state.launchpad.order).toEqual(arrangedOrder);
  expect(state.launchpad.folders.find(folder => folder.id === 'probe').items).toEqual(['art','music']);
});

test('BLISS loads its home page', async ({ page, baseURL }) => {
  await page.context().route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('BlissOS — BLISS®');
  await expect(page.locator('#bliss-installer')).toBeVisible();
  await expect(page.locator('#systemLogin')).toBeHidden();
});

test('official system names render in Installer and Settings EN/PT without changing theme IDs', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page).toHaveTitle('BlissOS — BLISS®');
  await expect(page.locator('meta[name="application-name"]')).toHaveAttribute('content', 'BlissOS');
  await expect(page.locator('#bliss-installer')).toBeVisible();
  await expect(page.locator('#installerWindowTitle')).toHaveText('BlissOS Installer');

  const expectedNames = [
    ['bliss98', 'Bliss98'],
    ['blissos', 'Bliss Platinum'],
    ['blissaqua', 'Bliss X'],
  ];
  const checkButtonsFit = async locator => {
    const result = await locator.evaluateAll(buttons => {
      const rects = buttons.map(button => {
        const rect = button.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width, clientWidth: button.clientWidth, scrollWidth: button.scrollWidth };
      });
      return {
        fits: rects.every(rect => rect.scrollWidth <= rect.clientWidth + 1),
        noOverlap: rects.every((rect, index) => rects.slice(index + 1).every(other => rect.right <= other.left + 1 || other.right <= rect.left + 1)),
        inViewport: rects.every(rect => rect.left >= 0 && rect.right <= innerWidth),
      };
    });
    expect(result).toEqual({ fits: true, noOverlap: true, inViewport: true });
  };

  await page.locator('#installerName').fill('Naming Test');
  await page.locator('#installerNext').click();
  await page.locator('#installerNext').click();
  const installerSystems = page.locator('#installerSystemChoices');
  await expect(installerSystems).toBeVisible();
  const installerButtons = installerSystems.locator('button[data-installer-system-choice]');
  await checkButtonsFit(installerButtons);
  for (const [themeId, label] of expectedNames) {
    const button = installerSystems.getByRole('radio', { name:new RegExp(label) });
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveAttribute('aria-checked', 'true');
    await expect(button).toHaveAttribute('data-installer-system-choice', themeId);
  }

  await page.setViewportSize({ width: 1280, height: 800 });
  const login = await startInstalledSession(page, { system:'blissaqua', displayName:'Naming Test' });
  const profilesBeforeSettings = await page.evaluate(() => localStorage.getItem('bliss98_os_profiles'));
  const platformMenuButton = page.locator('#blissosMenubar [data-blissos-menu="apple"]');
  const aboutMenuLabel = page.locator('#blissosAppleMenu [data-blissos-action="about"] .menu-label');
  await platformMenuButton.click();
  await expect(aboutMenuLabel).toHaveText('About BlissOS');
  await platformMenuButton.click();
  await page.locator('#blissosDock button[data-dock-win-id="settings"]').click();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(settings.locator('.statusbar')).toContainText('BlissOS');
  await expect(settings.locator('.statusbar')).not.toContainText('BLISS 98');
  const openSettingsSection = async tabId => {
    const tile = settings.locator('[data-settings-open="' + tabId + '"]');
    if (!(await tile.isVisible())) await settings.locator('[data-settings-show-all="1"]').click();
    await tile.click();
  };
  await openSettingsSection('language');
  await settings.locator('[data-set-lang="pt"]').click();
  const settingsAboutLabel = page.locator('#blissosAppleMenu [data-blissos-action="about"] .menu-label');
  await platformMenuButton.click();
  await expect(settingsAboutLabel).toHaveText('Sobre o BlissOS');
  await platformMenuButton.click();
  await openSettingsSection('system');

  const systemPicker = settings.locator('#settingsOsTheme');
  const settingsButtons = systemPicker.locator('.settings-actions button');
  for (const [, label] of expectedNames) await expect(systemPicker.getByRole('button', { name: label, exact: true })).toBeVisible();
  await expect(systemPicker).not.toContainText(/Bliss Aqua|BlissOS/);
  await checkButtonsFit(settingsButtons);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_os_theme'))).toBe('blissaqua');
  expect(await page.evaluate(() => localStorage.getItem('bliss98_os_profiles'))).toBe(profilesBeforeSettings);
  await openSettingsSection('general');
  await expect(settings.locator('#settingsPanel_general')).toContainText('BlissOS — Build 98.0');
  await openSettingsSection('language');
  await settings.locator('[data-set-lang="en"]').click();
  await openSettingsSection('system');
  for (const [, label] of expectedNames) await expect(systemPicker.getByRole('button', { name: label, exact: true })).toBeVisible();
  await expect(systemPicker).not.toContainText(/Bliss Aqua|BlissOS/);
  await checkButtonsFit(settingsButtons);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_os_theme'))).toBe('blissaqua');
  expect(await page.evaluate(() => localStorage.getItem('bliss98_os_profiles'))).toBe(profilesBeforeSettings);
  await platformMenuButton.click();
  await expect(aboutMenuLabel).toHaveText('About BlissOS');
  await platformMenuButton.click();
});

test('Aqua Dock folder opens the same Seeker at its folder', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Dock Folder Test' });
  const mediaPlayer = page.locator('#windows > #win_mediaplayer');
  await expect(mediaPlayer).toBeVisible();
  await mediaPlayer.locator('.mp-app-titlebar .title-controls [data-action="min"]').click();
  await expect(mediaPlayer).toBeHidden();
  await openDesktopContextMenu(page, { point:{ x:100, y:100 }, action:'newFolder' });
  await page.locator('#ctxMenu [data-ctx-action="newFolder"]').click();
  const folder = page.locator('#iconGrid .icon[data-item-type="folder"]').last();
  await expect(folder).toBeVisible();
  const rename = folder.locator('input');
  if(await rename.count()) await rename.press('Enter');
  const folderId = await folder.getAttribute('data-app-id');
  await folder.click({ button:'right' });
  await page.locator('#ctxMenu [data-ctx-action="addDock"]').click();
  const pin = page.locator(`#blissosDock [data-dock-type="folder"][data-ref-id="${folderId}"]`);
  await expect(pin).toBeVisible();
  const seeker = page.locator('#windows > #win_seeker');
  await pin.click();
  await expect(seeker).toBeVisible();
  const original = await seeker.elementHandle();
  await expect(seeker.locator('[data-seeker-location-name="1"]')).toHaveText('New Folder');
  await page.locator('#win_seeker [data-seeker-open="documents"]').click();
  await expect(seeker.locator('[data-seeker-location-name="1"]')).toHaveText('Documents');
  await pin.click();
  await expect(seeker.locator('[data-seeker-location-name="1"]')).toHaveText('New Folder');
  await pin.click();
  await expect(seeker).toBeVisible();
  await expect(pin).not.toHaveClass(/dock-pressed/);
  await seeker.locator('[data-action="min"]').first().click();
  await expect(seeker).toBeHidden();
  await pin.click();
  await expect(seeker).toBeVisible();
  expect(await seeker.evaluate((el, prior) => el === prior, original)).toBe(true);
  await expect(seeker.locator('[data-seeker-location-name="1"]')).toHaveText('New Folder');
  await expect(pin).not.toHaveClass(/dock-pressed/);
});

for(const { kind, action } of [{ kind:'folder', action:'newFolder' }, { kind:'txt', action:'newTxt' }]){
  test(`Aqua Desktop keeps a covered new ${kind} behind Seeker without focusing rename`, async ({ page, context, baseURL }) => {
    await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', socket => socket.close());
    await page.setViewportSize({ width:1280, height:800 });
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Layer Test' });
    await minimizeLoginAutostartWindows(page);
    await page.locator('#blissosDock [data-ref-id="seeker"]').click();
    const seeker = page.locator('#windows > #win_seeker');
    await expect(seeker).toBeVisible();
    const initial = await seeker.boundingBox();
    const titlebar = await seeker.locator('.frame > .titlebar').boundingBox();
    const desktopArea = await page.locator('#desktopArea').boundingBox();
    expect(initial).not.toBeNull();
    expect(titlebar).not.toBeNull();
    expect(desktopArea).not.toBeNull();
    const dragX = titlebar.x + Math.min(150, titlebar.width - 24);
    const dragY = titlebar.y + titlebar.height / 2;
    await page.mouse.move(dragX, dragY);
    await page.mouse.down();
    await page.mouse.move(dragX + 180 - initial.x, dragY + desktopArea.y - initial.y, { steps:8 });
    await page.mouse.up();
    await expect.poll(async () => {
      const box = await seeker.boundingBox();
      return box && Math.abs(box.x - 180) <= 8 && Math.abs(box.y - desktopArea.y) <= 8;
    }, { message:'Seeker moved through its titlebar drag interaction' }).toBe(true);

    const moved = await seeker.boundingBox();
    const resizeDelta = { x:1090 - moved.width, y:700 - moved.height };
    const resizeX = Math.floor(moved.x + moved.width - 4);
    const resizeY = Math.floor(moved.y + moved.height - 4);
    await page.mouse.move(resizeX, resizeY);
    await page.mouse.down();
    await page.mouse.move(resizeX + resizeDelta.x, resizeY + resizeDelta.y, { steps:12 });
    await page.mouse.up();
    await expect.poll(async () => {
      const box = await seeker.boundingBox();
      return box && Math.abs(box.width - 1090) <= 8 && Math.abs(box.height - 700) <= 8;
    }, { message:'Seeker resized through its southeast window edge' }).toBe(true);
    const before = await seeker.boundingBox();
    await openDesktopContextMenu(page, { point:{ x:100, y:100 }, action });
    await page.locator(`#ctxMenu [data-ctx-action="${action}"]`).click();
    const icon = page.locator(`#iconGrid .icon[data-item-type="${kind}"]`).last();
    await expect(icon).toHaveCount(1);
    const covered = await icon.evaluate(el => {
      const r=el.querySelector(':scope > span').getBoundingClientRect();
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return { hitWindow:!!hit?.closest('#win_seeker'), editor:!!el.querySelector('.icon-rename-input'), focusedEditor:document.activeElement?.classList.contains('icon-rename-input') };
    });
    expect(covered.hitWindow).toBe(true);
    expect(covered.editor).toBe(false);
    expect(covered.focusedEditor).toBe(false);
    expect(await seeker.boundingBox()).toEqual(before);
    await seeker.locator('[data-action="min"]').first().click();
    await expect(seeker).toBeHidden();
    await icon.click({ button:'right' });
    await page.locator('#ctxMenu [data-ctx-action="rename"]').click();
    await expect(icon.locator('.icon-rename-input')).toBeFocused();
  });
}

for(const { kind, action } of [{ kind:'folder', action:'newFolder' }, { kind:'txt', action:'newTxt' }]){
  test(`Aqua Desktop focuses immediate rename for a visible new ${kind}`, async ({ page, context, baseURL }) => {
    await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', socket => socket.close());
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Visible Rename Test' });
    await minimizeLoginAutostartWindows(page);
    await openDesktopContextMenu(page, { action });
    await page.locator(`#ctxMenu [data-ctx-action="${action}"]`).click();
    const icon = page.locator(`#iconGrid .icon[data-item-type="${kind}"]`).last();
    const rename = icon.locator('.icon-rename-input');
    const diagnostic = await icon.evaluate(element => {
      const label = element.querySelector(':scope > span');
      const rect = label?.getBoundingClientRect();
      const stack = rect ? document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) : [];
      const describe = node => node ? `${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}${typeof node.className === 'string' && node.className.trim() ? `.${node.className.trim().split(/\s+/).join('.')}` : ''}` : null;
      return {
        icon:{ x:element.getBoundingClientRect().x, y:element.getBoundingClientRect().y, width:element.getBoundingClientRect().width, height:element.getBoundingClientRect().height, classes:element.className },
        label:rect ? { x:rect.x, y:rect.y, width:rect.width, height:rect.height } : null,
        stack:stack.slice(0, 8).map(describe),
        iconIndex:stack.findIndex(node => element.contains(node)),
        windowIndex:stack.findIndex(node => node.closest?.('.window') && !node.closest('.dock-genie-ghost')),
        renameCount:element.querySelectorAll('.icon-rename-input').length,
        activeElement:describe(document.activeElement),
      };
    });
    await expect(rename, `Immediate rename was not focused. Hit-test: ${JSON.stringify(diagnostic)}`).toBeFocused();
  });
}

async function minimizeLoginAutostartWindows(page){
  const mediaPlayer = page.locator('#windows > #win_mediaplayer');
  await expect(mediaPlayer).toBeVisible({ timeout:5000 });
  const systemMinimize = mediaPlayer.locator('.frame > .titlebar [data-action="min"]');
  const appMinimize = mediaPlayer.locator('.mp-app-titlebar .title-controls [data-action="min"]');
  if(await systemMinimize.isVisible()) await systemMinimize.click();
  else await appMinimize.click();
  await expect(mediaPlayer).toBeHidden();
  await expect(page.locator('#windows .dock-genie-ghost')).toHaveCount(0);
  const music = page.locator('#windows > #win_music');
  if(await music.isVisible().catch(() => false)){
    const musicMinimize = music.locator('.frame > .titlebar [data-action="min"]');
    await expect(musicMinimize).toBeVisible();
    await musicMinimize.click();
    await expect(music).toBeHidden();
    await expect(page.locator('#windows .dock-genie-ghost')).toHaveCount(0);
  }
}

test('Bliss98 Start separates main actions and submenu arrows', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  await startInstalledSession(page, { system:'bliss98', displayName:'Start Test' });
  const start = page.locator('#startMenu');
  const open = async () => { await page.locator('#startBtn').click(); await expect(start).toBeVisible(); };
  await open();
  await expect(start.locator('.start-side')).toHaveText('Bliss98');
  const rows = start.locator('#startList > .menu-item');
  const ids = await rows.evaluateAll(els => els.map(el => el.dataset.startMain || el.textContent.trim()));
  expect(ids.indexOf('games')).toBe(ids.indexOf('settings') + 1);
  const keyboardSettings = start.locator('[data-start-main="settings"]');
  await keyboardSettings.focus();
  await keyboardSettings.press('ArrowRight');
  await expect(keyboardSettings.locator('.start-submenu')).toBeVisible();
  await keyboardSettings.locator('.start-sub-trigger').press('Escape');
  await expect(keyboardSettings.locator('.start-submenu')).toBeHidden();
  for(const id of ['documents','settings','games']){
    const row = start.locator(`[data-start-main="${id}"]`);
    await row.locator('.start-sub-trigger').click();
    await expect(row.locator('.start-submenu')).toBeVisible();
    const appId = id === 'documents' ? 'seeker' : id;
    await expect(page.locator(`#win_${appId}`)).toHaveCount(0);
    await page.keyboard.press('Escape');
    if(!(await start.isVisible())) await open();
    await row.click({ position:{ x:42, y:12 } });
    await expect(page.locator(`#win_${appId}`)).toBeVisible();
    await page.locator(`#win_${appId} [data-action="close"]`).first().click();
    if(id !== 'games') await open();
  }
  await open();
  const games = start.locator('[data-start-main="games"]');
  await games.locator('.start-sub-trigger').click();
  await games.locator('[data-start-game-id="minesweeper"]').click();
  await expect(page.locator('#win_minesweeper')).toBeVisible();
  await expect(start).toBeHidden();
});

test('Bliss98 Start submenus fit short and narrow viewports', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.setViewportSize({ width:700, height:360 });
  await page.goto('/');
  await startInstalledSession(page, { system:'bliss98', displayName:'Submenu Test' });
  await page.locator('#startBtn').click();
  await expect(page.locator('#startMenu')).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  const games = page.locator('#startList [data-start-main="games"]');
  await games.locator('.start-sub-trigger').click();
  const panel = games.locator('.start-submenu');
  const fits = async () => panel.evaluate(el => {
    const r = el.getBoundingClientRect();
    const bar = document.querySelector('#taskbar').getBoundingClientRect();
    return r.left >= 3 && r.right <= innerWidth - 3 && r.top >= 3 && r.bottom <= bar.top - 3;
  });
  await expect.poll(fits).toBe(true);
  const last = panel.locator('[data-start-game-id]').last();
  await last.focus();
  await expect(last).toBeInViewport();
  await page.setViewportSize({ width:430, height:300 });
  await expect.poll(fits).toBe(true);
  await panel.evaluate(el => {
    for(let i=0;i<25;i++){
      const row=document.createElement('div');
      row.className='menu-item start-sub-item';
      row.tabIndex=-1;
      row.textContent=`Temporary ${i}`;
      el.appendChild(row);
    }
  });
  await page.setViewportSize({ width:429, height:299 });
  await expect.poll(fits).toBe(true);
  const lastTemporary = panel.locator('.start-sub-item').last();
  await lastTemporary.focus();
  const lastMetrics = await lastTemporary.evaluate(el => {
    const r=el.getBoundingClientRect(), p=el.parentElement.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    return {
      row:{top:r.top,bottom:r.bottom,height:r.height},
      panel:{top:p.top,bottom:p.bottom,height:p.height,scrollTop:el.parentElement.scrollTop,scrollHeight:el.parentElement.scrollHeight,clientHeight:el.parentElement.clientHeight},
      fullyVisible:r.top >= p.top && r.bottom <= p.bottom,
      hitTarget:hit?.closest('.start-sub-item') === el,
    };
  });
  expect(lastMetrics, JSON.stringify(lastMetrics)).toMatchObject({fullyVisible:true,hitTarget:true});
});

test('iCal keeps its calendar and navigation through Settings language changes', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Lifecycle Test' });

  const dock = page.locator('#blissosDock');
  await dock.locator('[data-dock-win-id="ical"]').click();
  const ical = page.locator('#win_ical');
  await ical.locator('[data-ical-view="month"]').click();
  await ical.locator('[data-ical-action="next"]').click();
  const caption = ical.locator('[data-ical-date-caption]');
  const englishCaption = await caption.textContent();
  await page.evaluate(() => { window.__lifecycleICalRoot = document.querySelector('#win_ical [data-ical-app]'); });

  await dock.locator('[data-dock-win-id="settings"]').click();
  const settings = page.locator('#win_settings');
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="pt"]').click();
  expect(await ical.evaluate(el => el.querySelector('[data-ical-app]') === window.__lifecycleICalRoot)).toBe(true);
  expect(await ical.locator('[data-ical-stage]').evaluate(el => el.children.length)).toBeGreaterThan(0);
  await expect(ical.locator('[data-ical-view="month"]')).toHaveText('Mês');
  const portugueseCaption = await caption.textContent();
  await dock.locator('[data-dock-win-id="ical"]').click();
  await ical.locator('[data-ical-action="next"]').click();
  await expect(caption).not.toHaveText(portugueseCaption);
  await ical.locator('[data-ical-action="prev"]').click();
  await expect(caption).toHaveText(portugueseCaption);

  await dock.locator('[data-dock-win-id="settings"]').click();
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="en"]').click();
  expect(await ical.evaluate(el => el.querySelector('[data-ical-app]') === window.__lifecycleICalRoot)).toBe(true);
  expect(await ical.locator('[data-ical-stage]').evaluate(el => el.children.length)).toBeGreaterThan(0);
  await expect(ical.locator('[data-ical-view="month"]')).toHaveText('Month');
  await expect(caption).toHaveText(englishCaption);
  await dock.locator('[data-dock-win-id="ical"]').click();
  await ical.locator('[data-ical-action="next"]').click();
  await expect(caption).not.toHaveText(englishCaption);
});

test('Media Player keeps its audio session through Settings language changes', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Lifecycle Test' });

  const dock = page.locator('#blissosDock');
  await dock.locator('[data-dock-win-id="mediaplayer"]').click();
  const player = page.locator('#win_mediaplayer');
  const samples = 48000 * 10;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(48000, 24);
  wav.writeUInt32LE(96000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples * 2, 40);
  await player.locator('#mpFileInput').setInputFiles({ name: 'lifecycle.wav', mimeType: 'audio/wav', buffer: wav });
  await player.locator('[data-mp-pick]').last().click();
  const audio = player.locator('#mpAudio');
  await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThan(0.2);
  const volume = player.locator('#mpVol');
  await volume.focus();
  await volume.press('ArrowRight');
  await expect.poll(() => audio.evaluate(el => el.volume)).toBeGreaterThan(0.1);
  const before = await audio.evaluate(el => ({ src: el.currentSrc, time: el.currentTime, volume: el.volume, muted:el.muted }));
  const playerElement = await player.elementHandle();
  const playlistBefore = await player.locator('[data-mp-pick]').allTextContents();
  const trackCountBefore = playlistBefore.length;
  await page.evaluate(() => { window.__lifecycleAudio = document.querySelector('#mpAudio'); });

  await dock.locator('[data-dock-win-id="settings"]').click();
  const settings = page.locator('#win_settings');
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="pt"]').click();
  const afterPortuguese = await audio.evaluate(el => ({ same: el === window.__lifecycleAudio, src: el.currentSrc, time: el.currentTime, paused: el.paused, volume: el.volume, muted:el.muted }));
  expect(afterPortuguese.same).toBe(true);
  expect(afterPortuguese.src).toBe(before.src);
  expect(afterPortuguese.time).toBeGreaterThanOrEqual(before.time);
  expect(afterPortuguese.paused).toBe(false);
  expect(afterPortuguese.volume).toBe(before.volume);
  expect(afterPortuguese.muted).toBe(before.muted);
  expect(await player.evaluate((element, original) => element === original, playerElement)).toBe(true);
  expect(await player.locator('[data-mp-pick]').allTextContents()).toEqual(playlistBefore);
  await expect(player.locator('[data-mp-pick].active .mp-item-title')).toHaveText('lifecycle');
  await expect(player.locator('#mpStats')).toContainText(`${trackCountBefore} músicas`);
  await expect(player.locator('[data-mp-action="prev"]')).toHaveAttribute('title', 'Anterior');
  await dock.locator('[data-dock-win-id="mediaplayer"]').click();
  await player.locator('[data-mp-action="toggle"]').click();
  await expect.poll(() => audio.evaluate(el => el.paused)).toBe(true);
  const pausedTime = await audio.evaluate(el => el.currentTime);

  await dock.locator('[data-dock-win-id="settings"]').click();
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="en"]').click();
  const afterEnglish = await audio.evaluate(el => ({ same: el === window.__lifecycleAudio, src: el.currentSrc, time: el.currentTime, paused: el.paused, volume: el.volume, muted:el.muted }));
  expect(afterEnglish.same).toBe(true);
  expect(afterEnglish.src).toBe(before.src);
  expect(Math.abs(afterEnglish.time - pausedTime)).toBeLessThan(0.1);
  expect(afterEnglish.paused).toBe(true);
  expect(afterEnglish.volume).toBe(before.volume);
  expect(afterEnglish.muted).toBe(before.muted);
  expect(await player.evaluate((element, original) => element === original, playerElement)).toBe(true);
  expect(await player.locator('[data-mp-pick]').allTextContents()).toEqual(playlistBefore);
  await expect(player.locator('[data-mp-pick].active .mp-item-title')).toHaveText('lifecycle');
  await expect(player.locator('#mpStats')).toContainText(`${trackCountBefore} songs`);
  await expect(player.locator('[data-mp-action="prev"]')).toHaveAttribute('title', 'Prev');
  await dock.locator('[data-dock-win-id="mediaplayer"]').click();
  await player.locator('[data-mp-action="toggle"]').click();
  await expect.poll(() => audio.evaluate(el => el.paused)).toBe(false);
});

test('Portuguese labels update in open apps and accessibility controls', async ({ page, context, baseURL }) => {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Disposable i18n Test' });

  const dock = page.locator('#blissosDock');
  const player = page.locator('#win_mediaplayer');
  await dock.locator('[data-dock-win-id="mediaplayer"]').click();
  await expect(player).toBeVisible();
  const playerElement = await player.elementHandle();
  const expectVisiblePlayerLabels = async language => {
    const labels = language === 'pt'
      ? { search:['Buscar', 'Procurar'], source:'Fonte', sources:['Biblioteca', 'Podcasts', 'Reprodução aleatória', 'Rádio', 'Loja de músicas', 'Reproduzidas recentemente', '25 mais tocadas'], columns:['Nome', 'Tempo', 'Artista', 'Álbum'], count:/\d+ músicas?(, .*)?/ }
      : { search:['Search', 'Browse'], source:'Source', sources:['Library', 'Podcasts', 'Party Shuffle', 'Radio', 'Music Store', 'Recently Played', 'Top 25 Most Played'], columns:['Name', 'Time', 'Artist', 'Album'], count:/\d+ songs?(, .*)?/ };
    await expect(player.locator('.mp-search-labels span')).toHaveText(labels.search);
    await expect(player.locator('#mpSearch')).toHaveAttribute('placeholder', labels.search[0]);
    await expect(player.locator('.mp-source-head')).toHaveText(labels.source);
    await expect(player.locator('.mp-source-item span:last-child')).toHaveText(labels.sources);
    for(const [index, text] of labels.columns.entries()) await expect(player.locator('.mp-track-head span').nth(index === 0 ? 0 : index + 1)).toHaveText(text);
    await expect(player.locator('#mpStats')).toHaveText(labels.count);
  };
  await expectVisiblePlayerLabels('en');

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"] button[data-game-id="minesweeper"]').click();
  const minesweeper = page.locator('#win_minesweeper');
  await expect(minesweeper).toBeVisible();
  const minesweeperElement = await minesweeper.elementHandle();

  await dock.locator('[data-dock-win-id="settings"]').click();
  const settings = page.locator('#win_settings');
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="pt"]').click();

  await expectVisiblePlayerLabels('pt');
  await expect(page.locator('#iconGrid .icon[data-app-id="art"] > span')).toHaveText('Artistas');
  await expect(minesweeper.locator('[data-mine-setting="difficulty"] option[value="expert"]')).toHaveText('Especialista');
  await expect(minesweeper.getByText('Pontuação:', { exact: true })).toBeVisible();
  await expect(settings.locator('.settings-tabs')).toHaveAttribute('aria-label', 'Configurações');
  await expect(settings.locator('button[data-tab="performance"]')).toHaveText('Desempenho');
  await expect(settings.locator('.wallpaper-mode-options')).toHaveAttribute('aria-label', 'Modo de exibição');
  await expect(settings.locator('#settingsBlissOSDarkMode span[data-i18n="settings.darkMode.title"]')).toHaveText('Modo Escuro');
  await expect(page.locator('#blissosMenubar')).toHaveAttribute('aria-label', 'Barra de menus do BlissOS');
  await expect(page.locator('#blissosDock')).toHaveAttribute('aria-label', 'Dock do BlissOS');
  await expect(page.locator('#blissosClock')).toHaveAttribute('aria-label', 'Calendário');
  await expect(player.locator('.mp-browse-btn')).toHaveAttribute('aria-label', 'Procurar arquivos de áudio');
  await expect(player.locator('.mp-tool-btn-mini').nth(0)).toHaveAttribute('aria-label', 'Opções de visualização');
  await expect(player.locator('.mp-tool-btn-mini').nth(1)).toHaveAttribute('aria-label', 'Marcar como favorita');
  await expect(player.locator('.mp-tool-btn-mini').nth(2)).toHaveAttribute('aria-label', 'Mais opções');
  const portuguesePlayLabel = await player.evaluate(element => ({
    paused: element.querySelector('#mpAudio').paused,
    title: element.querySelector('[data-mp-action="toggle"]').title,
  }));
  expect(portuguesePlayLabel.title).toBe(portuguesePlayLabel.paused ? 'Reproduzir' : 'Pausar');
  await expect(player.locator('.mp-vol-icon')).toHaveText('Vol.');
  expect(await player.evaluate((element, original) => element === original, playerElement)).toBe(true);
  expect(await minesweeper.evaluate((element, original) => element === original, minesweeperElement)).toBe(true);

  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="en"]').click();
  await expectVisiblePlayerLabels('en');
  await expect(page.locator('#iconGrid .icon[data-app-id="art"] > span')).toHaveText('Artists');
  await expect(player.locator('.mp-browse-btn')).toHaveAttribute('aria-label', 'Browse audio files');
  await expect(minesweeper.locator('[data-mine-setting="difficulty"] option[value="expert"]')).toHaveText('Expert');
  expect(await player.evaluate((element, original) => element === original, playerElement)).toBe(true);
  expect(await minesweeper.evaluate((element, original) => element === original, minesweeperElement)).toBe(true);
});

test('Videos preserves playback through Settings language changes', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Disposable Video Lifecycle Test' });

  const dock = page.locator('#blissosDock');
  await dock.locator('[data-dock-win-id="videos"]').click();
  const videos = page.locator('#win_videos');
  const video = videos.locator('video').first();
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('src', /assets\/media\/videos\/feb\.22\.mp4/);
  await video.evaluate(async element => { await element.play(); });
  await expect.poll(() => video.evaluate(element => element.currentTime)).toBeGreaterThan(0.2);
  await page.evaluate(() => { window.__phase04Video = document.querySelector('#win_videos video'); });

  const settings = page.locator('#win_settings');
  await dock.locator('[data-dock-win-id="settings"]').click();
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="pt"]').click();
  await expect(videos.locator('.videos-link-btn')).toHaveText('Assistir no Youtube');
  const afterPortuguese = await page.evaluate(() => {
    const previous = window.__phase04Video;
    return { same: document.querySelector('#win_videos video') === previous, connected: previous.isConnected, time: previous.currentTime, paused: previous.paused };
  });
  expect(afterPortuguese.same).toBe(true);
  expect(afterPortuguese.connected).toBe(true);
  expect(afterPortuguese.paused).toBe(false);

  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="en"]').click();
  await expect(videos.locator('.videos-link-btn')).toHaveText('Watch on Youtube');
  const afterEnglish = await page.evaluate(() => {
    const previous = window.__phase04Video;
    return { same: document.querySelector('#win_videos video') === previous, connected: previous.isConnected, time: previous.currentTime, paused: previous.paused };
  });
  expect(afterEnglish.same).toBe(true);
  expect(afterEnglish.connected).toBe(true);
  expect(afterEnglish.time).toBeGreaterThanOrEqual(afterPortuguese.time);
  expect(afterEnglish.paused).toBe(false);
});

test('a local login opens Game Center Home from the desktop', async ({ page, context, baseURL }) => {
  const playerName = 'BLISS Smoke Test';

  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = await startInstalledSession(page, { system:'bliss98', dark:false, language:'en', displayName:playerName });

  const desktop = page.locator('#desktop');
  await expect(desktop).toBeVisible();
  await expect(login).toBeHidden();
  await page.locator('#startBtn').click();
  await page.locator('#startMenu [data-start-main="games"] > span:nth-child(2)').click();

  const gameCenter = desktop.locator('#win_games');
  const home = gameCenter.getByRole('region', { name: 'Home', exact: true });
  await expect(gameCenter.getByRole('tab', { name: 'Home', selected: true })).toBeVisible();
  await expect(home.getByRole('heading', { name: playerName, exact: true })).toBeVisible();
  await expect(home.getByText('No games played yet', { exact: true })).toBeVisible();
});

test('All Games shows the baseline catalog and opens Minesweeper in its own window', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = await startInstalledSession(page, { system:'bliss98', dark:false, language:'en', displayName:'BLISS Smoke Test' });
  const gameCenter = await openGameCenterFromSystemUI(page);
  const expectedGameIds = await registeredGameIds(page);
  expect(expectedGameIds).toContain('minesweeper');
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  await expectCatalogMatchesRegistry(page, catalog);
  for (const id of expectedGameIds) {
    await expect(catalog.locator(`button[data-game-id="${id}"]`)).toBeVisible();
  }

  await catalog.getByRole('button', { name: 'Minesweeper', exact: true }).click();
  await expect(page.locator('#win_minesweeper.game-window-independent')).toBeVisible();
});

test('Games opens after switching the desktop between Bliss Platinum, Bliss98 and Bliss X', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissos', dark:false, language:'en', displayName:'BLISS Smoke Test' });

  const desktop = page.locator('#desktop');
  const body = page.locator('body');
  const gameCenter = desktop.locator('#win_games');
  const closeGameCenter = gameCenter.locator('[data-action="close"]');

  await expect(desktop).toBeVisible();
  await expect(body).toHaveAttribute('data-theme', 'blissos');
  await expect(body).toHaveAttribute('data-blissos-style', 'classic');
  await openGameCenterFromSystemUI(page);
  await expect(gameCenter).toBeVisible();
  await closeGameCenter.click();
  await expect(gameCenter).toHaveCount(0);

  await desktop.getByRole('button', { name: 'BlissOS', exact: true }).click();
  const appleMenu = page.locator('#blissosAppleMenu');
  await appleMenu.locator('.has-submenu').hover();
  await appleMenu.locator('[data-blissos-settings-tab="system"]').click();

  const osSettings = desktop.locator('#settingsOsTheme');
  await osSettings.getByRole('button', { name: 'Bliss98', exact: true }).click();
  await expect(body).toHaveAttribute('data-theme', 'bliss98');
  await expect(desktop).toBeVisible();
  await desktop.locator('#startBtn').click();
  await page.locator('#startMenu').getByText('Games', { exact: true }).click();
  await expect(gameCenter).toBeVisible();
  await closeGameCenter.click();
  await expect(gameCenter).toHaveCount(0);

  await osSettings.getByRole('button', { name: 'Bliss X', exact: true }).click();
  await expect(body).toHaveAttribute('data-theme', 'blissos');
  await expect(body).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(desktop).toBeVisible();
  await openGameCenterFromSystemUI(page);
  await expect(gameCenter).toBeVisible();
});

test('Aqua restores the same Minesweeper window from the Dock', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Functional Test' });
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const desktop = page.locator('#desktop');
  const dock = desktop.getByRole('toolbar', { name: 'BlissOS Dock' });
  await dock.getByRole('button', { name: 'Games', exact: true }).click();
  const gameCenter = desktop.locator('#win_games');
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();

  const window = desktop.locator('#win_minesweeper.game-window-independent');
  const dockItem = dock.locator('button[data-dock-win-id="minesweeper"]');
  await expect(window).toBeVisible();
  const originalWindow = await window.elementHandle();

  await window.locator('[data-action="min"]').click();
  await expect(window).toBeHidden();
  await expect(window).toHaveCount(1);
  await expect(dockItem).toHaveClass(/\bminimized\b/);

  await dockItem.click();
  await expect(window).toBeVisible();
  await expect(window).toHaveAttribute('data-active', '1');
  await expect(dockItem).not.toHaveClass(/\bminimized\b/);
  await expect(page.locator('#win_minesweeper')).toHaveCount(1);
  expect(await window.evaluate((element, original) => element === original, originalWindow)).toBe(true);
});

test('Game Center filters All Games by name and restores the catalog when cleared', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = await startInstalledSession(page, { system:'bliss98', dark:false, language:'en', displayName:'BLISS Functional Test' });
  const gameCenter = await openGameCenterFromSystemUI(page);
  const home = gameCenter.getByRole('region', { name: 'Home', exact: true });
  const allGames = gameCenter.getByRole('tab', { name: 'All Games', exact: true });
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  const entries = catalog.getByRole('button');
  await expect(home).toBeVisible();
  await allGames.click();
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expectCatalogMatchesRegistry(page, catalog);
  const originalTitles = await entries.locator('strong').allTextContents();

  const search = gameCenter.getByRole('searchbox', { name: 'Search Games', exact: true });
  await search.fill('Snake');
  const results = gameCenter.locator('[data-games-library-kind="search"]');
  await expect(results.getByRole('button')).toHaveCount(1);
  await expect(results.getByRole('button', { name: 'Snake', exact: true })).toBeVisible();

  await search.clear();
  await expect(results).toHaveCount(0);
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expect(entries.locator('strong')).toHaveText(originalTitles);

  await gameCenter.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(home).toBeVisible();
  await gameCenter.getByRole('button', { name: 'Forward', exact: true }).click();
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expect(entries.locator('strong')).toHaveText(originalTitles);
});

async function blockExternalTraffic(context, baseURL) {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
}

async function enterDesktopForLayout(page, context, baseURL, theme){
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = await startInstalledSession(page, { system:theme === 'Bliss X' ? 'blissaqua' : theme === 'Bliss Platinum' ? 'blissos' : 'bliss98', dark:false, language:'en', displayName:'Desktop Layout Test' });
  await expect(page.locator('#desktop')).toBeVisible();
}

async function organizeDesktopForLayout(page){
  await openDesktopContextMenu(page, { action:'arrange' });
  await page.locator('#ctxMenu [data-ctx-action="arrange"]').click();
}

async function findVisibleBlankDesktopPoint(page, { clearIconSlot = false } = {}){
  return page.locator('#desktopArea').evaluate((element, options) => {
    const clearIconSlot = options.clearIconSlot;
    const rect = element.getBoundingClientRect();
    const windows = Array.from(document.querySelectorAll('#windows > .window')).filter(window => {
      const style = getComputedStyle(window);
      const bounds = window.getBoundingClientRect();
      return !window.classList.contains('hidden') && style.display !== 'none' && style.visibility !== 'hidden' && bounds.width > 0 && bounds.height > 0;
    }).map(window => window.getBoundingClientRect());
    const sampleIcon = document.querySelector('#iconGrid .icon');
    const iconRect = sampleIcon?.getBoundingClientRect() || null;
    const slotWidth = iconRect?.width || 0;
    const slotHeight = iconRect?.height || 0;
    if(clearIconSlot && (!slotWidth || !slotHeight)) return null;
    const candidates = [];
    const columns = 11;
    const rows = 9;
    for(let row=0; row<rows; row++){
      for(let column=0; column<columns; column++){
        const x = rect.width * (column + 0.5) / columns;
        const y = rect.height * (row + 0.5) / rows;
        candidates.push({ x, y, distance:Math.hypot(x - rect.width / 2, y - rect.height / 2) });
      }
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    for(const candidate of candidates){
      const x = Math.round(rect.left + candidate.x);
      const y = Math.round(rect.top + candidate.y);
      const hit = document.elementFromPoint(x, y);
      if(!hit || !element.contains(hit)) continue;
      if(hit.closest('#windows .window, #blissosDock, #taskbar, #startMenu, #ctxMenu, .icon')) continue;
      if(windows.some(window => x >= window.left - 2 && x <= window.right + 2 && y >= window.top - 2 && y <= window.bottom + 2)) continue;
      if(clearIconSlot && windows.some(window => x + slotWidth / 2 + 2 > window.left && x - slotWidth / 2 - 2 < window.right && y + slotHeight / 2 + 2 > window.top && y - slotHeight / 2 - 2 < window.bottom)) continue;
      return { x:candidate.x, y:candidate.y };
    }
    return null;
  }, { clearIconSlot });
}

async function openDesktopContextMenu(page, { point = null, action = null } = {}){
  const desktop = page.locator('#desktopArea');
  await expect(page.locator('#desktop')).toBeVisible();
  // Login opens Music and BLISS Media Player. Wait for any startup window
  // that remains open to finish its deferred reveal before choosing a target.
  for(const windowId of ['win_mediaplayer', 'win_music']){
    const startupWindow = page.locator(`#windows > #${windowId}`);
    if(await startupWindow.count() && !(await startupWindow.evaluate(window => window.classList.contains('hidden')))){
      await expect(startupWindow).toBeVisible();
    }
  }
  await expect(page.locator('#windows > .window.anim-open, #windows > .window.anim-close, #windows > .window.anim-minimize, #windows > .window.anim-restore')).toHaveCount(0);

  const clearIconSlot = !point && (action === 'newTxt' || action === 'newFolder');
  const target = point || await findVisibleBlankDesktopPoint(page, { clearIconSlot });
  expect(target, 'Desktop context menu requires a visible blank target').not.toBeNull();
  const before = await desktop.evaluate((area, options) => {
    const position = options.position;
    const clearIconSlot = options.clearIconSlot;
    const rect = area.getBoundingClientRect();
    const x = Math.round(rect.left + position.x);
    const y = Math.round(rect.top + position.y);
    const stack = document.elementsFromPoint(x, y);
    const hit = stack[0] || null;
    const blocked = hit?.closest('#windows .window, #blissosDock, #taskbar, #startMenu, #ctxMenu, .icon') || null;
    const windows = Array.from(document.querySelectorAll('#windows > .window')).filter(window => {
      const style = getComputedStyle(window);
      const bounds = window.getBoundingClientRect();
      return !window.classList.contains('hidden') && style.display !== 'none' && style.visibility !== 'hidden' && bounds.width > 0 && bounds.height > 0;
    }).map(window => {
      const bounds = window.getBoundingClientRect();
      return { id:window.id, x:bounds.x, y:bounds.y, width:bounds.width, height:bounds.height, zIndex:getComputedStyle(window).zIndex };
    });
    const windowAtPoint = windows.find(window => x >= window.x - 2 && x <= window.x + window.width + 2 && y >= window.y - 2 && y <= window.y + window.height + 2) || null;
    const sampleIcon = document.querySelector('#iconGrid .icon');
    const sampleRect = sampleIcon?.getBoundingClientRect() || null;
    const iconFootprint = sampleRect ? { left:x-sampleRect.width/2-2, right:x+sampleRect.width/2+2, top:y-sampleRect.height/2-2, bottom:y+sampleRect.height/2+2 } : null;
    const windowOverlapsIcon = clearIconSlot && iconFootprint && windows.some(window => iconFootprint.right > window.x && iconFootprint.left < window.x + window.width && iconFootprint.bottom > window.y && iconFootprint.top < window.y + window.height) || false;
    const describe = el => el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}` : null;
    return {
      position,
      clearIconSlot,
      iconFootprint,
      windowOverlapsIcon,
      clientPoint:{ x, y },
      viewport: { width:innerWidth, height:innerHeight },
      desktop: { x:rect.x, y:rect.y, width:rect.width, height:rect.height },
      windows,
      windowAtPoint,
      hitStack: stack.slice(0, 5).map(describe),
      valid: !!hit && area.contains(hit) && !blocked && !windowAtPoint && !windowOverlapsIcon,
      activeElement: describe(document.activeElement),
      openingWindows: Array.from(document.querySelectorAll('#windows > .window.anim-open, #windows > .window.anim-close, #windows > .window.anim-minimize, #windows > .window.anim-restore')).map(describe),
    };
  }, { position:target, clearIconSlot });
  expect(before.valid, `Desktop context-menu hit-test rejected target: ${JSON.stringify(before)}`).toBe(true);

  await page.evaluate(() => {
    const previous = window.__blissDesktopContextProbe;
    if(previous?.handler) document.removeEventListener('contextmenu', previous.handler, true);
    const probe = { events:[], handler:null };
    probe.handler = event => {
      const area = document.querySelector('#desktopArea');
      if(!area?.contains(event.target)) return;
      const menu = document.querySelector('#ctxMenu');
      const describe = el => el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}` : null;
      const item = {
        type:event.type,
        target:describe(event.target),
        clientX:event.clientX,
        clientY:event.clientY,
        button:event.button,
        defaultPrevented:event.defaultPrevented,
        window:event.target.closest?.('.window')?.id || null,
        path:Array.from(event.composedPath()).slice(0, 6).map(describe),
        activeElement:describe(document.activeElement),
      };
      probe.events.push({ phase:'capture', ...item });
      queueMicrotask(() => probe.events.push({ phase:'after-dispatch', ...item, defaultPrevented:event.defaultPrevented, menuClass:menu?.className || null }));
    };
    document.addEventListener('contextmenu', probe.handler, true);
    window.__blissDesktopContextProbe = probe;
  });

  await page.mouse.move(before.clientPoint.x, before.clientPoint.y);
  const pointer = await page.evaluate(({ x, y, clearIconSlot }) => {
    const stack = document.elementsFromPoint(x, y);
    const hit = stack[0] || null;
    const describe = el => el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}` : null;
    const windows = Array.from(document.querySelectorAll('#windows > .window')).filter(window => {
      const style = getComputedStyle(window);
      const bounds = window.getBoundingClientRect();
      return !window.classList.contains('hidden') && style.display !== 'none' && style.visibility !== 'hidden' && bounds.width > 0 && bounds.height > 0;
    }).map(window => {
      const bounds = window.getBoundingClientRect();
      return { id:window.id, x:bounds.x, y:bounds.y, width:bounds.width, height:bounds.height, zIndex:getComputedStyle(window).zIndex };
    });
    const windowAtPoint = windows.find(window => x >= window.x - 2 && x <= window.x + window.width + 2 && y >= window.y - 2 && y <= window.y + window.height + 2) || null;
    const sampleIcon = document.querySelector('#iconGrid .icon');
    const sampleRect = sampleIcon?.getBoundingClientRect() || null;
    const iconFootprint = sampleRect ? { left:x-sampleRect.width/2-2, right:x+sampleRect.width/2+2, top:y-sampleRect.height/2-2, bottom:y+sampleRect.height/2+2 } : null;
    const windowOverlapsIcon = clearIconSlot && iconFootprint && windows.some(window => iconFootprint.right > window.x && iconFootprint.left < window.x + window.width && iconFootprint.bottom > window.y && iconFootprint.top < window.y + window.height) || false;
    const blocked = hit?.closest('#windows .window, #blissosDock, #taskbar, #startMenu, #ctxMenu, .icon') || null;
    const area = document.querySelector('#desktopArea');
    return {
      clientPoint:{ x, y },
      windows,
      windowAtPoint,
      iconFootprint,
      windowOverlapsIcon,
      hitStack:stack.slice(0, 5).map(describe),
      valid:!!hit && area?.contains(hit) && !blocked && !windowAtPoint && !windowOverlapsIcon,
      activeElement:describe(document.activeElement),
    };
  }, { ...before.clientPoint, clearIconSlot });
  expect(pointer.valid, `Desktop context-menu target changed under pointer movement: ${JSON.stringify({ before, pointer })}`).toBe(true);
  await page.mouse.click(before.clientPoint.x, before.clientPoint.y, { button:'right' });
  const menu = page.locator('#ctxMenu');
  const after = await page.evaluate(pointer => {
    const menu = document.querySelector('#ctxMenu');
    const rect = menu?.getBoundingClientRect();
    const active = document.activeElement;
    return {
      events:window.__blissDesktopContextProbe?.events || [],
      pointer,
      menuClass:menu?.className || null,
      menuRect:rect ? { x:rect.x, y:rect.y, width:rect.width, height:rect.height } : null,
      actions:Array.from(menu?.querySelectorAll('[data-ctx-action]') || []).map(item => ({ action:item.dataset.ctxAction, hidden:item.offsetParent === null })),
      activeElement:active ? `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ''}${typeof active.className === 'string' && active.className.trim() ? `.${active.className.trim().split(/\s+/).join('.')}` : ''}` : null,
    };
  }, pointer);
  const diagnostic = JSON.stringify({ before, after });
  await expect(menu, `Desktop context menu did not become visible. Diagnostics: ${diagnostic}`).toBeVisible();
  if(action){
    await expect(menu.locator(`[data-ctx-action="${action}"]`), `Desktop context action ${action} did not become visible. Diagnostics: ${diagnostic}`).toBeVisible();
  }
}

async function desktopLayoutSnapshot(page){
  return page.locator('#iconGrid').evaluate(grid => ({
    width:grid.clientWidth,
    height:grid.clientHeight,
    scrollHeight:grid.scrollHeight,
    icons:Array.from(grid.querySelectorAll('.icon')).map(el => ({
      id:el.dataset.appId,
      x:parseInt(el.style.left, 10),
      y:parseInt(el.style.top, 10),
      width:el.offsetWidth,
      height:el.offsetHeight
    }))
  }));
}

async function expectDesktopLayoutFits(page, rightAligned, checkEdge = true){
  await expect.poll(async () => page.locator('#iconGrid').evaluate(grid => {
    const area = document.querySelector('#desktopArea').getBoundingClientRect();
    return grid.dataset.layoutViewportWidth === String(Math.round(area.width))
      && grid.dataset.layoutViewportHeight === String(Math.round(area.height));
  })).toBe(true);
  const layout = await desktopLayoutSnapshot(page);
  expect(layout.icons.length).toBeGreaterThan(0);
  for(const icon of layout.icons){
    expect(icon.x, icon.id).toBeGreaterThanOrEqual(0);
    expect(icon.x + icon.width, icon.id).toBeLessThanOrEqual(layout.width + 1);
    expect(icon.y, icon.id).toBeGreaterThanOrEqual(0);
    if(icon.y + icon.height > layout.height + 1){
      expect(layout.scrollHeight).toBeGreaterThan(layout.height);
    }
  }
  for(let i=0; i<layout.icons.length; i++){
    for(let j=i+1; j<layout.icons.length; j++){
      const a = layout.icons[i], b = layout.icons[j];
      expect(a.x + a.width <= b.x || b.x + b.width <= a.x
        || a.y + a.height <= b.y || b.y + b.height <= a.y, `${a.id} overlaps ${b.id}`).toBe(true);
    }
  }
  if(checkEdge){
    const first = [...layout.icons].sort((a,b) => a.id.localeCompare(b.id))[0];
    const edge = rightAligned ? layout.width - first.x - first.width : first.x;
    expect(edge).toBeGreaterThanOrEqual(3);
    expect(edge).toBeLessThanOrEqual(8);
  }
  return layout;
}

for(const { theme, rightAligned } of [
  { theme:'Bliss98', rightAligned:false },
  { theme:'Bliss Platinum', rightAligned:true },
  { theme:'Bliss X', rightAligned:true }
]){
  test(`Desktop icons stay in ordered columns across viewport changes in ${theme}`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width:1440, height:900 });
    await enterDesktopForLayout(page, context, baseURL, theme);
    await organizeDesktopForLayout(page);
    const wide = await expectDesktopLayoutFits(page, rightAligned);
    const order = wide.icons.slice().sort((a,b) => a.id.localeCompare(b.id)).map(icon => icon.id);
    if(theme === 'Bliss X'){
      await page.locator('#blissosDock [data-dock-win-id="settings"]').click();
      const settings = page.locator('#win_settings');
      await settings.locator('[data-settings-open="language"]').click();
      await settings.locator('[data-set-lang="pt"]').click();
      expect((await desktopLayoutSnapshot(page)).icons.map(icon => [icon.id, icon.x, icon.y]))
        .toEqual(wide.icons.map(icon => [icon.id, icon.x, icon.y]));
      await settings.locator('[data-settings-open="language"]').click();
      await settings.locator('[data-set-lang="en"]').click();
      expect((await desktopLayoutSnapshot(page)).icons.map(icon => [icon.id, icon.x, icon.y]))
        .toEqual(wide.icons.map(icon => [icon.id, icon.x, icon.y]));
      await settings.locator('.title-controls [data-action="close"]').click();
    }
    for(const size of [{ width:900, height:650 }, { width:900, height:520 }, { width:390, height:320 }, { width:1440, height:900 }]){
      await page.setViewportSize(size);
      const layout = await expectDesktopLayoutFits(page, rightAligned);
      expect(layout.icons.slice().sort((a,b) => a.id.localeCompare(b.id)).map(icon => icon.id)).toEqual(order);
      if(size.width === 390) expect(layout.scrollHeight).toBeGreaterThan(layout.height);
      if(size.width === 1440){
        expect(layout.icons.map(icon => [icon.id, icon.x, icon.y]))
          .toEqual(wide.icons.map(icon => [icon.id, icon.x, icon.y]));
      }
    }
  });
}

test('Desktop manual layout survives resize and Aqua to Bliss98 to Aqua', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width:1440, height:900 });
  await enterDesktopForLayout(page, context, baseURL, 'Bliss X');
  await organizeDesktopForLayout(page);
  const icon = page.locator('#iconGrid .icon').first();
  const id = await icon.getAttribute('data-app-id');
  const box = await icon.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 320, box.y + box.height / 2, { steps:8 });
  await page.mouse.up();
  const wide = await desktopLayoutSnapshot(page);
  const moved = wide.icons.find(item => item.id === id);
  expect(moved.x).toBeLessThan(1000);
  const saved = await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissaqua'));
  expect(JSON.parse(saved)[id]).toEqual({ x:moved.x, y:moved.y });
  expect(await page.evaluate(() => localStorage.getItem('bliss98_desktop_arrange_order_v1_blissaqua'))).toBeNull();

  await page.setViewportSize({ width:900, height:650 });
  const narrow = await expectDesktopLayoutFits(page, true, false);
  expect(narrow.icons.find(item => item.id === id).x).not.toBe(moved.x);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissaqua'))).toBe(saved);
  await page.setViewportSize({ width:1440, height:900 });
  const restored = await expectDesktopLayoutFits(page, true, false);
  expect(restored.icons.find(item => item.id === id)).toEqual(moved);

  await page.locator('#blissosDock [data-dock-win-id="settings"]').click();
  await page.locator('#win_settings [data-settings-open="system"]').click();
  const osSettings = page.locator('#settingsOsTheme');
  await osSettings.getByRole('button', { name:'Bliss98', exact:true }).click();
  await expectDesktopLayoutFits(page, false, false);
  await osSettings.getByRole('button', { name:'Bliss X', exact:true }).click();
  const returned = await expectDesktopLayoutFits(page, true, false);
  expect(returned.icons.find(item => item.id === id)).toEqual(moved);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissaqua'))).toBe(saved);
});

test('Desktop free drag recovers its saved position after resize', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width:1440, height:900 });
  await enterDesktopForLayout(page, context, baseURL, 'Bliss X');
  await organizeDesktopForLayout(page);
  await openDesktopContextMenu(page, { action:'grid' });
  await page.locator('#ctxMenu [data-ctx-action="grid"]').click();
  const icon = page.locator('#iconGrid .icon').first();
  const id = await icon.getAttribute('data-app-id');
  const box = await icon.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 323, box.y + box.height / 2 + 11, { steps:8 });
  await page.mouse.up();
  const moved = (await desktopLayoutSnapshot(page)).icons.find(item => item.id === id);
  const saved = await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissaqua'));
  expect(JSON.parse(saved)[id]).toEqual({ x:moved.x, y:moved.y });
  await page.setViewportSize({ width:900, height:650 });
  const narrow = await expectDesktopLayoutFits(page, true, false);
  expect(narrow.icons.find(item => item.id === id).x).not.toBe(moved.x);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissaqua'))).toBe(saved);
  await page.setViewportSize({ width:1440, height:900 });
  expect((await expectDesktopLayoutFits(page, true, false)).icons.find(item => item.id === id)).toEqual(moved);
});

for(const { theme, stepX, stepY } of [
  { theme:'Bliss98', stepX:106, stepY:101 },
  { theme:'Bliss Platinum', stepX:104, stepY:100 },
  { theme:'Bliss X', stepX:102, stepY:94 }
]){
  test(`Desktop selection and compact grid stay within the cell in ${theme}`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width:1280, height:800 });
    await enterDesktopForLayout(page, context, baseURL, theme);
    await organizeDesktopForLayout(page);
    const layout = await expectDesktopLayoutFits(page, theme !== 'Bliss98');
    const byId = [...layout.icons].sort((a,b) => a.id.localeCompare(b.id));
    expect(byId[1].y - byId[0].y).toBe(stepY);
    const columns = [...new Set(layout.icons.map(item => item.x))].sort((a,b) => a-b);
    expect(columns[1] - columns[0]).toBe(stepX);
    if(theme === 'Bliss X') expect(new Set(layout.icons.map(item => item.y)).size).toBe(7);
    const icon = page.locator('#iconGrid .icon').first();
    await icon.click();
    await expect(icon).toHaveClass(/selected/);
    const styles = await icon.evaluate(el => {
      const art = el.querySelector('.desktop-icon-art');
      const label = el.querySelector('span');
      const cell = getComputedStyle(el);
      const artStyle = getComputedStyle(art);
      const labelStyle = getComputedStyle(label);
      return {
        border:cell.borderColor,
        background:cell.backgroundColor,
        artFilter:artStyle.filter,
        artOutline:artStyle.outlineStyle,
        labelColor:labelStyle.color,
        labelBackground:labelStyle.backgroundColor,
        labelBottom:label.getBoundingClientRect().bottom,
        cellBottom:el.getBoundingClientRect().bottom,
        cellOutline:cell.outlineStyle
      };
    });
    expect(styles.border).toBe('rgba(0, 0, 0, 0)');
    expect(styles.background).toBe('rgba(0, 0, 0, 0)');
    expect(styles.labelColor).toBe('rgb(255, 255, 255)');
    expect(styles.labelBackground).not.toBe('rgba(0, 0, 0, 0)');
    expect(styles.labelBottom).toBeLessThanOrEqual(styles.cellBottom + 1);
    if(theme === 'Bliss98'){
      expect(await icon.locator('span').evaluate(el => getComputedStyle(el).outlineStyle)).toBe('dotted');
      await page.locator('#desktopArea').click({ position:{ x:600, y:20 } });
      await expect(icon).not.toHaveClass(/selected/);
      await icon.click();
      await expect(icon).toHaveClass(/selected/);
    }
    if(theme === 'Bliss X') expect(styles.artOutline).toBe('solid');
    else expect(styles.artFilter).not.toBe('none');
    await icon.focus();
    await expect(icon).toHaveClass(/selected/);
    expect(await icon.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('none');
    await page.keyboard.press('Tab');
    const keyboardIcon = page.locator('#iconGrid .icon:focus-visible');
    await expect(keyboardIcon).toHaveCount(1);
    await expect(keyboardIcon).toHaveClass(/selected/);
    expect(await keyboardIcon.locator('span').evaluate(el => getComputedStyle(el).outlineStyle)).toBe('dotted');
  });
}

async function openAppFromBlissOSMenu(page, appId) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  const item = page.locator('#blissosAppleMenu [data-blissos-open-app="' + appId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function openSettingsTabFromBlissOSMenu(page, tabId) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  await page.locator('#blissosAppleMenu .has-submenu').first().hover();
  const item = page.locator('#blissosAppleMenu [data-blissos-settings-tab="' + tabId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function focusAppFromBlissOSApplicationMenu(page, appId) {
  await page.locator('#blissosAppMenu').click();
  const item = page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="' + appId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function openGameCenterFromSystemUI(page) {
  const body = page.locator('body');
  const theme = await body.getAttribute('data-theme');
  const style = await body.getAttribute('data-blissos-style');
  if(theme === 'blissos' && style === 'classic'){
    await openAppFromBlissOSMenu(page, 'games');
  } else if(theme === 'bliss98'){
    await page.locator('#startBtn').click();
    await page.locator('#startMenu [data-start-main="games"] > span:nth-child(2)').click();
  } else {
    await page.locator('#blissosDock [data-dock-win-id="games"]').click();
  }
  const gameCenter = page.locator('#win_games');
  await expect(gameCenter).toBeVisible();
  return gameCenter;
}

async function registeredGameIds(page) {
  const ids = await page.evaluate(() => getRegisteredGames().map(game => game.id));
  expect(new Set(ids).size).toBe(ids.length);
  return ids.sort();
}

async function expectCatalogMatchesRegistry(page, catalog) {
  const registered = await registeredGameIds(page);
  const rendered = await catalog.locator('[data-game-id]').evaluateAll(items =>
    items.map(item => item.getAttribute('data-game-id')).sort()
  );
  expect(rendered).toEqual(registered);
}

test('Aqua closes Minesweeper and reopens one active window', async ({ page, context, baseURL }) => {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Window Test' });
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  const launchMinesweeper = gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true });
  const windows = page.locator('#win_minesweeper');
  const gameWindow = page.locator('#desktop #win_minesweeper.game-window-independent');

  await launchMinesweeper.click();
  await expect(gameWindow).toBeVisible();
  const originalWindow = await gameWindow.elementHandle();
  await gameWindow.locator('[data-action="close"]').click();
  await expect(windows).toHaveCount(0);

  await launchMinesweeper.click();
  await expect(windows).toHaveCount(1);
  await expect(gameWindow).toBeVisible();
  await expect(gameWindow).toHaveAttribute('data-active', '1');
  expect(await gameWindow.evaluate((element, original) => element !== original, originalWindow)).toBe(true);
});

test('Recently Played keeps a new game after reload for the same user', async ({ page, context, baseURL }) => {
  const playerName = 'BLISS History Test';
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissos', dark:false, language:'en', displayName:playerName });
  const profileId = await page.evaluate(() => window.BlissUserProfile.get().id);

  const gameCenter = await openGameCenterFromSystemUI(page);
  const recentTab = gameCenter.getByRole('tab', { name: 'Recently Played', exact: true });
  const recent = gameCenter.locator('[data-games-library-kind="recently-played"]');
  const recentMinesweeper = recent.getByRole('button', { name: 'Minesweeper', exact: true });
  await recentTab.click();
  await expect(recent.getByText('No games played yet.', { exact: true })).toBeVisible();
  await expect(recent.getByRole('button')).toHaveCount(0);

  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();
  const gameWindow = page.locator('#win_minesweeper.game-window-independent');
  await expect(gameWindow).toBeVisible();
  await gameWindow.locator('[data-action="close"]').click();
  await expect(gameWindow).toHaveCount(0);
  await recentTab.click();
  await expect(recentMinesweeper).toBeVisible();

  await page.reload();
  await expect(page.locator('#systemLogin')).toBeVisible();
  await expect(page.locator('#systemLogin [data-profile-name]').first()).toHaveText(playerName);
  await expect.poll(() => page.evaluate(() => window.BlissUserProfile.get().id)).toBe(profileId);
  await page.locator('#systemLoginProfile').click();
  await openGameCenterFromSystemUI(page);
  await expect(gameCenter.getByRole('heading', { name: playerName, exact: true })).toBeVisible();
  await recentTab.click();
  await expect(recent.getByRole('button')).toHaveCount(1);
  await expect(recentMinesweeper).toBeVisible();
});

test('Aqua Minesweeper geometry stays invariant across color and focus states', async ({ page, context, baseURL }) => {
  const tolerance = 0.1; // CSS px. Allow subpixel rounding while detecting layout changes.
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Geometry Test' });

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();

  const body = page.locator('body');
  const shell = page.locator('#desktop #win_minesweeper.aqua-game-window-v2');
  const measurements = [];
  await expect(body).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(shell).toBeVisible();
  await expect(shell).not.toHaveClass(/\banim-open\b/);

  async function measure(mode, active) {
    await expect(body).toHaveAttribute('data-blissos-mode', mode === 'Light' ? 'classic' : 'dark');
    await expect(shell).toHaveAttribute('data-active', active ? '1' : '0');
    await expect(shell).toBeVisible();
    let dimensions;
    await expect.poll(async () => {
      const frames = await shell.evaluate(async element => {
        const titlebar = element.querySelector(':scope > .frame > .titlebar');
        const gameArea = element.querySelector(':scope > .frame > .content');
        const size = node => {
          const { width, height } = node.getBoundingClientRect();
          return { width, height };
        };
        const samples = [];
        for (let frame = 0; frame < 3; frame++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          samples.push({
            viewport: { width: innerWidth, height: innerHeight },
            fullscreen: Boolean(document.fullscreenElement),
            window: size(element),
            titlebar: size(titlebar),
            gameArea: size(gameArea),
          });
        }
        return samples;
      });
      dimensions = frames[0];
      return frames.every(frame => JSON.stringify(frame) === JSON.stringify(dimensions));
    }, { message: `Geometry should settle in ${mode} ${active ? 'Active' : 'Inactive'}` }).toBe(true);
    measurements.push({ state: `${mode} ${active ? 'Active' : 'Inactive'}`, ...dimensions });
  }

  await measure('Light', true);
  await page.getByRole('button', { name: 'BlissOS', exact: true }).click();
  const appleMenu = page.locator('#blissosAppleMenu');
  await appleMenu.locator('.has-submenu').hover();
  await appleMenu.locator('[data-blissos-settings-tab="appearance"]').click();
  const darkMode = page.locator('#win_settings [data-toggle-blissos-darkmode]');
  await measure('Light', false);
  await darkMode.check();
  await measure('Dark', false);
  await page.locator('#blissosDock button[data-dock-win-id="minesweeper"]').click();
  await measure('Dark', true);

  const details = JSON.stringify(measurements);
  console.log(`Aqua Minesweeper dimensions in CSS px: ${details}`);
  const viewport = measurements[0].viewport;
  for (const sample of measurements) {
    expect(sample.viewport, details).toEqual(viewport);
    expect(sample.fullscreen, details).toBe(false);
  }
  for (const part of ['window', 'titlebar', 'gameArea']) {
    for (const axis of ['width', 'height']) {
      const values = measurements.map(sample => sample[part][axis]);
      expect(Math.min(...values), `${part} ${axis}: ${details}`).toBeGreaterThan(0);
      expect(Math.max(...values) - Math.min(...values), `${part} ${axis}: ${details}`)
        .toBeLessThanOrEqual(tolerance);
    }
  }
});

async function openAquaMinesweeper(page, context, baseURL) {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Geometry Test' });
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();
  const shell = page.locator('#desktop #win_minesweeper.aqua-game-window-v2');
  await expect(shell).toBeVisible();
  await expect(shell).not.toHaveClass(/\banim-open\b|\bfit\b/);
  return shell;
}

test('Aqua Minesweeper resizes and restores its resized window after maximizing', async ({ page, context, baseURL }) => {
  const tolerance = 0.1; // CSS px, as in the color and focus geometry test.
  const shell = await openAquaMinesweeper(page, context, baseURL);
  const before = await shell.boundingBox();
  const titlebar = shell.locator(':scope > .frame > .titlebar');
  const titlebarHeight = (await titlebar.boundingBox()).height;

  // Drag the inside of the southeast resize edge, within the existing 6px hit zone.
  const delta = { x: -32, y: -48 };
  const x = Math.floor(before.x + before.width - 4);
  const y = Math.floor(before.y + before.height - 4);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + delta.x, y + delta.y);
  await page.mouse.up();

  async function expectRect(expected, state) {
    await expect.poll(async () => {
      const actual = await shell.boundingBox();
      return Object.fromEntries(Object.entries(expected).map(([key, value]) => [
        key, Math.abs(actual[key] - value) <= tolerance ? value : actual[key],
      ]));
    }, { message: `${state} rectangle in CSS px` }).toEqual(expected);
  }

  const resized = { ...before, width: before.width + delta.x, height: before.height + delta.y };
  await expectRect(resized, 'Manually resized');
  const zoom = shell.locator('[data-action="max"]');
  await zoom.click();
  await expect(shell).toHaveClass(/\bfit\b/);
  const desktop = await page.locator('#desktopArea').boundingBox();
  const dock = await page.locator('#blissosDock').boundingBox();
  // The window manager fits the desktop width and reserves 2px above the Dock.
  const maximized = {
    x: desktop.x,
    y: desktop.y,
    width: Math.floor(desktop.width),
    height: Math.floor(Math.min(desktop.height, dock.y - desktop.y)) - 2,
  };
  await expectRect(maximized, 'Maximized');
  await zoom.click();
  await expect(shell).not.toHaveClass(/\bfit\b/);
  await expectRect(resized, 'Restored');
  expect(Math.abs((await titlebar.boundingBox()).height - titlebarHeight)).toBeLessThanOrEqual(tolerance);
});

test('Aqua Minesweeper fits a smaller desktop viewport', async ({ page, context, baseURL }) => {
  const viewport = { width: 800, height: 600 };
  await page.setViewportSize(viewport);
  const shell = await openAquaMinesweeper(page, context, baseURL);
  const titlebar = shell.locator(':scope > .frame > .titlebar');
  const content = shell.locator(':scope > .frame > .content');
  await expect(titlebar).toBeInViewport({ ratio: 1 });
  await expect(content).toBeInViewport({ ratio: 1 });
  const layout = await shell.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const desktop = document.querySelector('#desktopArea').getBoundingClientRect();
    return {
      window: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
      desktop: { left: desktop.left, top: desktop.top, right: desktop.right, bottom: desktop.bottom },
      fullscreen: Boolean(document.fullscreenElement),
    };
  });
  const details = `${viewport.width} × ${viewport.height}: ${JSON.stringify(layout)}`;
  expect(layout.fullscreen, details).toBe(false);
  expect(layout.window.left, details).toBeGreaterThanOrEqual(layout.desktop.left);
  expect(layout.window.top, details).toBeGreaterThanOrEqual(layout.desktop.top);
  expect(layout.window.right, details).toBeLessThanOrEqual(layout.desktop.right);
  expect(layout.window.bottom, details).toBeLessThanOrEqual(layout.desktop.bottom);
});

async function expectWholeMineGrid(content, count) {
  const wrap = content.locator('.mine-board-wrap');
  await expect(wrap.locator('.mine-cell')).toHaveCount(count);
  await expect(content).toHaveCSS('scrollbar-width', 'none');
  await expect(wrap).toHaveCSS('scrollbar-width', 'none');
  await expect.poll(() => wrap.evaluate(el => {
    const first = el.querySelector('.mine-cell').getBoundingClientRect();
    const last = el.querySelector('.mine-cell:last-child').getBoundingClientRect();
    const viewport = el.getBoundingClientRect();
    return {
      fits: first.left >= viewport.left - 1 && first.top >= viewport.top - 1 &&
        last.right <= viewport.right + 1 && last.bottom <= viewport.bottom + 1,
      noOverflow: el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
      contentFits: el.closest('.content').scrollHeight <= el.closest('.content').clientHeight + 1,
    };
  })).toEqual({ fits:true, noOverflow:true, contentFits:true });
}

for (const { theme, loginName } of [{ theme: 'Aqua', loginName: 'Bliss X' }, { theme: '98', loginName: 'Bliss98' }]) {
  test(`Bliss ${theme} game cleanup fits both games and keeps Game Center felt`, async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    await blockExternalTraffic(context, baseURL);
    await page.setViewportSize({ width: 800, height: 650 });
    for (const dark of [false, true]) {
      await page.goto('/');
      const login = await startInstalledSession(page, { system:loginName === 'Bliss X' ? 'blissaqua' : 'bliss98', dark, displayName:'BLISS Cleanup Test' });
      const body = page.locator('body');
      await expect(body).toHaveAttribute('data-theme', theme === 'Aqua' ? 'blissos' : 'bliss98');
      if (theme === 'Aqua') {
        await openGameCenterFromSystemUI(page);
      } else {
        await page.locator('#startBtn').click();
        await page.locator('#startMenu').getByText('Games', { exact: true }).click();
      }
      const center = page.locator('#win_games');
      await center.getByRole('tab', { name: 'All Games', exact: true }).click();
      await expect(center.locator('.frame > .content')).toHaveCSS('background-image', /feltro\.jpg/);
      const catalog = center.locator('[data-games-library-kind="all-games"]');

      for (const id of ['minesweeper','snake']) {
        await catalog.locator(`button[data-game-id="${id}"]`).click();
        const game = page.locator(`#win_${id}`);
        const content = game.locator('.frame > .content');
        await expect(content).toBeVisible();
        await expect(content).toHaveCSS('background-image', 'none');
        await expect.poll(() => game.evaluate(el => el.offsetWidth)).toBeLessThanOrEqual(412);
        await expect.poll(() => game.evaluate(el => el.offsetHeight)).toBeLessThanOrEqual(505);
        if (theme === '98') {
          const toolbar = content.locator(':scope > .native-game-toolbar');
          await expect(toolbar).toBeVisible();
          await expect(toolbar).toHaveCSS('justify-content', 'flex-start');
          const controls = await toolbar.evaluate(el => {
            const nodes = [...el.querySelectorAll('button, select')];
            return {
              ids: nodes.map(n => n.dataset.snakeAction || n.dataset.gameRuntimeAction || n.dataset.mineSetting || n.dataset.mineAction),
              ordered: nodes.every((n, i) => !i || n.getBoundingClientRect().left >= nodes[i-1].getBoundingClientRect().right - 1),
              sameRow: Math.max(...nodes.map(n => n.getBoundingClientRect().top)) - Math.min(...nodes.map(n => n.getBoundingClientRect().top)) < 8,
              startsLeft: (nodes[0].closest('label') || nodes[0]).getBoundingClientRect().left - el.getBoundingClientRect().left < 8,
            };
          });
          expect(controls).toEqual({
            ids: id === 'snake' ? ['primary','fullscreen'] : ['difficulty','restart','new'],
            ordered:true, sameRow:true, startsLeft:true,
          });
        }
        const [stats, board] = id === 'snake' ? ['.snake-board-stats','#snakeBoard'] : ['.mine-stats','.mine-board-shell'];
        // Measure untransformed layout; Bliss98's CRT perspective scales top and bottom differently.
        await expect.poll(() => content.evaluate((el, [statsSelector, boardSelector]) => {
          const stats = el.querySelector(statsSelector);
          const board = el.querySelector(boardSelector);
          const layoutTop = node => {
            let top = 0;
            for (; node && node !== el; node = node.offsetParent) top += node.offsetTop;
            return top;
          };
          return {
            gap: Math.abs(layoutTop(stats) + stats.offsetHeight - layoutTop(board)) <= 1,
            width: Math.abs(stats.offsetWidth - board.offsetWidth) <= 1,
          };
        }, [stats, board])).toEqual({ gap: true, width: true });
        if (id === 'snake') {
          await expect(content).toHaveCSS('scrollbar-width','none');
          await expect.poll(() => content.locator('.snake-layout').evaluate(layout =>
            layout.clientHeight - layout.querySelector('.snake-main').offsetHeight
          )).toBeLessThan(16);
          await expect.poll(() => content.evaluate(el => {
            const canvas = el.querySelector('#snakeCanvas');
            const board = el.querySelector('#snakeBoard');
            return {
              overflowX: Math.max(0, el.scrollWidth - el.clientWidth - 1),
              overflowY: Math.max(0, el.scrollHeight - el.clientHeight - 1),
              fitted: canvas.offsetWidth > 80 && canvas.offsetWidth === canvas.offsetHeight && canvas.offsetWidth <= board.offsetWidth,
            };
          })).toEqual({ overflowX: 0, overflowY: 0, fitted: true });
          const expectedTile = theme === 'Aqua'
            ? (dark ? [62,80,100,255] : [173,189,208,255])
            : (dark ? [48,53,61,255] : [168,168,168,255]);
          await expect.poll(() => content.locator('#snakeCanvas').evaluate(canvas =>
            Array.from(canvas.getContext('2d').getImageData(2, 2, 1, 1).data))).toEqual(expectedTile);
          const action = content.locator('[data-snake-action="primary"]');
          await action.click();
          await expect(action).toHaveText('Pause');
          await action.click();
          await expect(action).toHaveText('Resume');
        } else {
          await expect(content.locator('.mine-tagline')).toBeHidden();
          await expect(content.locator('.mine-status-row')).toBeHidden();
          await expect(content.locator('.mine-board-shell')).toHaveCSS('border-bottom-left-radius', theme === 'Aqua' ? '5px' : '0px');
          await expectWholeMineGrid(content, 81);
          await expect.poll(() => content.locator('.mine-board-wrap').evaluate(el =>
            el.clientHeight - el.querySelector('.mine-board').offsetHeight
          )).toBeLessThan(34);
          if (theme === 'Aqua') {
            const gear = game.getByRole('button', { name: 'Game Settings', exact: true });
            await gear.click();
            await expect(game.getByRole('menu').locator('[data-mine-action="new"]')).toBeVisible();
            await gear.click();
          } else {
            await expect(content.locator('[data-mine-action="new"]')).toBeVisible();
          }
          const cell = content.locator('.mine-cell').first();
          await cell.click();
          await expect(cell).toHaveClass(/\brevealed\b/);
          const chooseLevel = async level => {
            if (theme === 'Aqua') {
              const gear = game.getByRole('button', { name: 'Game Settings', exact: true });
              await gear.click();
              await game.locator(`[data-aqua-mine-difficulty="${level}"]`).click();
              if (await game.getByRole('menu').isVisible()) await gear.click();
            } else {
              await content.locator('[data-mine-setting="difficulty"]').selectOption(level);
            }
          };
          await chooseLevel('expert');
          await expectWholeMineGrid(content, 480);
          const last = content.locator('.mine-cell').last();
          await last.click({ button: 'right' });
          await expect(last).toHaveClass(/\bflagged\b/);
          await chooseLevel('beginner');
        }
        await game.locator('.title-controls [data-action="close"]').click();
        await expect(game).toHaveCount(0);
      }
    }
  });
}

test('Aqua Settings Gear reflects registered action contracts', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Settings Test' });

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  const audio = ['volume', 'mute'];
  const menus = {
    doom: [...audio, 'separator', 'touchControls', 'separator', 'credits'],
    'dope-skate': [...audio, 'separator', 'menu'],
    'alien-hominid': audio,
    antbuster: audio,
    'bowman-2': audio,
    'happy-wheels-demo': audio,
    'line-rider-beta-2': audio,
    'sewer-skater': audio,
    'vice-city': ['credits'],
    'nz-portable': ['credits'],
    skifree: ['togglePause', 'restart', 'separator', 'credits'],
    snake: [],
    minesweeper: ['difficulty', 'separator', 'new'],
  };
  await expectCatalogMatchesRegistry(page, catalog);
  const registeredIds = await registeredGameIds(page);

  for (const id of registeredIds) {
    const expected = menus[id] || [];
    await test.step(id, async () => {
      await catalog.locator(`button[data-game-id="${id}"]`).click();
      const shell = page.locator(`#desktop #win_${id}.aqua-game-window-v2`);
      const titlebar = shell.locator(':scope > .frame > .titlebar');
      const gear = titlebar.getByRole('button', { name: 'Game Settings', exact: true });
      const fullscreen = shell.locator('[data-game-runtime-action="fullscreen"]');
      await expect(shell).toBeVisible();
      if (id === 'minesweeper') {
        await expect(fullscreen).toHaveCount(0);
      } else {
        await expect(fullscreen).toHaveCount(1);
        await expect(titlebar.locator('.aqua-game-titlebar-right > [data-game-runtime-action="fullscreen"]')).toBeVisible();
      }

      if (expected.length) {
        await gear.click();
        const panel = titlebar.getByRole('menu');
        await expect(panel).toBeVisible();
        const items = await panel.evaluate(element => Array.from(element.children, item => {
          if (item.localName === 'hr') return 'separator';
          if (item.querySelector('[data-game-audio-slider]')) return 'volume';
          if (item.matches('[data-game-audio-mute]')) return 'mute';
          if (item.querySelector('[data-aqua-mine-difficulty]')) return 'difficulty';
          return item.dataset.gameRuntimeAction || item.dataset.mineAction || item.localName;
        }));
        expect(items).toEqual(expected);
        if (id === 'minesweeper') {
          await expect(panel.getByRole('menuitemradio')).toHaveCount(3);
          await expect(panel.locator('[data-aqua-mine-difficulty="beginner"]')).toHaveAttribute('aria-checked', 'true');
          await expect(panel.locator('[data-mine-action="new"]')).toBeVisible();
        } else {
          await expect(panel.getByRole('heading')).toHaveCount(0);
        }
        await gear.click();
        await expect(panel).toBeHidden();
      } else {
        await expect(gear).toBeHidden();
      }

      await titlebar.locator('[data-action="close"]').click();
      await expect(shell).toHaveCount(0);
    });
  }
});

test('Platinum skeuomorphic game chrome preserves its frame, stripes, colors and conventional minimize control', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  await blockExternalTraffic(context, baseURL);
  const layouts = [];
  for (const mode of ['classic', 'dark']) {
    const dark = mode === 'dark';
    await page.setViewportSize({ width:dark ? 1800 : 1400, height:900 });
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'blissos', dark, displayName:'BLISS Platinum Test' });
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-blissos-style', 'classic');
    await expect(body).toHaveAttribute('data-blissos-mode', mode);

    // Measure layout pixels without the optional desktop-wide CRT perspective transform.
    const root = page.locator('html');
    if (await root.evaluate(element => element.classList.contains('old-crt'))) {
      await page.getByRole('button', { name: 'BlissOS', exact: true }).click();
      const appleMenu = page.locator('#blissosAppleMenu');
      await appleMenu.locator('.has-submenu').hover();
      await appleMenu.locator('[data-blissos-settings-tab="system"]').click();
      const settings = page.locator('#win_settings');
      await settings.locator('[data-set-oldcrt="off"]').click();
      await expect(root).not.toHaveClass(/\bold-crt\b/);
      await settings.locator('.title-controls [data-action="close"]').click();
      await expect(settings).toHaveCount(0);
    }

    const gameCenter = await openGameCenterFromSystemUI(page);
    await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
    const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
    await catalog.locator('button[data-game-id="minesweeper"]').click();
    const mine = page.locator('#win_minesweeper');
    await expect(mine).toBeVisible();
    await expect(mine).not.toHaveClass(/\banim-open\b/);
    const mineTitle = mine.locator('.frame > .titlebar .title-left > strong');
    await expect(mineTitle).toHaveText('Minesweeper');
    const mineTitleFit = await mineTitle.evaluate(node => ({ client: node.clientWidth, scroll: node.scrollWidth }));
    expect(mineTitleFit.scroll).toBeLessThanOrEqual(mineTitleFit.client);
    await expect(mine.locator('.statusbar')).toBeHidden();
    await expect(gameCenter.locator('.games-header')).toBeVisible();
    const moveWindow = async (window, x, y) => {
      const before = await window.boundingBox();
      const titlebar = await window.locator('.frame > .titlebar').boundingBox();
      expect(before).not.toBeNull();
      expect(titlebar).not.toBeNull();
      const startX = titlebar.x + Math.min(150, titlebar.width - 20);
      const startY = titlebar.y + titlebar.height / 2;
      await page.mouse.move(startX, startY);
      await page.mouse.down();
      await page.mouse.move(startX + x - before.x, startY + y - before.y, { steps:8 });
      await page.mouse.up();
      const after = await window.boundingBox();
      expect(after).not.toBeNull();
      expect(Math.abs(after.x - x)).toBeLessThan(8);
      expect(Math.abs(after.y - y)).toBeLessThan(8);
    };

    for (const active of [true, false]) {
      if (!active) {
        const aboutIcon = page.locator('#desktopArea .icon[data-app-id="about"]');
        await expect(aboutIcon).toBeVisible();
        await aboutIcon.dblclick();
        const about = page.locator('#win_about');
        await expect(about).toBeVisible();
        const aboutBounds = await about.boundingBox();
        expect(aboutBounds).not.toBeNull();
        await moveWindow(about, Math.max(20, (dark ? 1800 : 1400) - aboutBounds.width - 18), 92);
        await moveWindow(mine, 12, 92);
        await about.locator('.frame > .titlebar').click({ position:{ x:120, y:10 } });
        const mineBounds = await mine.boundingBox();
        const aboutPlaced = await about.boundingBox();
        expect(mineBounds.x + mineBounds.width).toBeLessThanOrEqual(aboutPlaced.x);
      }
      await expect(mine).toHaveAttribute('data-active', active ? '1' : '0');
      await expect(mine).toBeVisible();
      await expect.poll(() => mine.evaluate(element =>
        [element, element.querySelector('.frame'), element.querySelector('.titlebar')]
          .some(node => node.getAnimations().some(animation => animation.playState === 'running')),
      )).toBe(false);
      const chrome = await mine.evaluate(element => {
        const frame = element.querySelector('.frame');
        const bar = frame.querySelector('.titlebar');
        const title = bar.querySelector('.title-left');
        const content = frame.querySelector('.content');
        const close = bar.querySelector('[data-action="close"]');
        const min = bar.querySelector('[data-action="min"]');
        const max = bar.querySelector('[data-action="max"]');
        const rect = node => node.getBoundingClientRect();
        const titleStyle = getComputedStyle(title);
        const stripes = getComputedStyle(bar, '::before');
        const whiteStripes = getComputedStyle(bar, '::after');
        const windowStyle = getComputedStyle(element);
        return {
          frame: [rect(bar).top - rect(frame).top, rect(content).left - rect(frame).left,
            rect(frame).right - rect(content).right, rect(frame).bottom - rect(content).bottom],
          barHeight: rect(bar).height,
          buttons: [close, min, max].map(node => rect(node).width),
          closeInset: rect(close).left - rect(bar).left,
          minRightInset: rect(bar).right - rect(min).right,
          maxRightInset: rect(bar).right - rect(max).right,
          maxContentAlignment: rect(content).right - rect(max).right,
          controlGap: rect(max).left - rect(min).right,
          stripeGap: parseFloat(stripes.left) - (rect(close).right - rect(bar).left),
          stripeEnd: parseFloat(stripes.right),
          stripeLeft: parseFloat(stripes.left),
          stripeTop: parseFloat(stripes.top),
          stripeHeight: parseFloat(stripes.height),
          whiteStripeLeft: parseFloat(whiteStripes.left),
          whiteStripeRight: parseFloat(whiteStripes.right),
          whiteStripeTop: parseFloat(whiteStripes.top),
          whiteStripeHeight: parseFloat(whiteStripes.height),
          stripeRow: parseFloat(windowStyle.getPropertyValue('--platinum-stripe-row')),
          stripePitch: parseFloat(windowStyle.getPropertyValue('--platinum-stripe-pitch')),
          stripeDarkOffset: parseFloat(windowStyle.getPropertyValue('--platinum-stripe-dark-offset')),
          stripeColors: [
            windowStyle.getPropertyValue('--platinum-stripe-hi').trim(),
            windowStyle.getPropertyValue('--platinum-stripe-lo').trim(),
          ],
          controlOpacity: getComputedStyle(close).opacity,
          titleOffset: (rect(bar).left + rect(bar).right - rect(title).left - rect(title).right) / 2,
          titleBorders: [titleStyle.borderLeftWidth, titleStyle.borderRightWidth],
          colors: [getComputedStyle(frame).backgroundColor, getComputedStyle(bar).backgroundColor,
            titleStyle.backgroundColor],
          stripeGradient: stripes.backgroundImage,
          whiteStripeGradient: whiteStripes.backgroundImage,
          stripeOpacity: stripes.opacity,
          contentOutline: getComputedStyle(content).outlineWidth,
          frameShadow: getComputedStyle(frame).boxShadow,
          topShadow: getComputedStyle(bar).boxShadow,
        };
      });
      const { colors, stripeGradient, whiteStripeGradient, stripeColors, titleOffset, frameShadow, ...geometry } = chrome;
      expect(geometry).toEqual({
        frame: [1, 3.5, 3.5, 3.5], barHeight: 22, buttons: [16, 16, 16],
        closeInset: 3.5, minRightInset: 16, maxRightInset: 0, maxContentAlignment: -2.5, controlGap: 0,
        stripeGap: 5, stripeEnd: 47, stripeLeft: 24.5, stripeTop: 4, stripeHeight: 14,
        whiteStripeLeft: 23.5, whiteStripeRight: 48, whiteStripeTop: 4, whiteStripeHeight: 14,
        stripeRow: 1, stripePitch: 2.333333, stripeDarkOffset: 1,
        controlOpacity: active ? '0.7' : '0.59', titleBorders: ['0px', '0px'],
        stripeOpacity: '1', contentOutline: '2px', topShadow: 'none',
      });
      expect(stripeColors).toEqual(dark ? ['#73767b', '#303237'] : ['#fff', '#96989a']);
      expect(Math.abs(titleOffset)).toBeLessThanOrEqual(0.1);
      expect(frameShadow).toContain('2px 2px 0px 2px');
      const titleColor = dark
        ? (active ? 'rgb(83, 86, 91)' : 'rgb(72, 75, 80)')
        : (active ? 'rgb(195, 196, 197)' : 'rgb(204, 204, 204)');
      expect(colors).toEqual([dark ? 'rgb(63, 65, 69)' : 'rgb(200, 200, 200)', titleColor, titleColor]);
      const transparentLine = 'rgba(0, 0, 0, 0)';
      const whiteLine = dark ? 'rgb(115, 118, 123)' : 'rgb(255, 255, 255)';
      const darkLine = dark ? 'rgb(48, 50, 55)' : 'rgb(150, 152, 154)';
      expect(whiteStripeGradient).toContain(whiteLine + ' 0px');
      expect(stripeGradient).toContain(transparentLine + ' 0px');
      expect(stripeGradient).toContain(darkLine + ' 1px');
      expect(stripeGradient.indexOf(transparentLine)).toBeLessThan(stripeGradient.indexOf(darkLine));
      expect(whiteStripeGradient.indexOf(whiteLine)).toBeLessThan(whiteStripeGradient.indexOf(transparentLine));
      expect(stripeGradient).toContain('2.33333px');
      expect(whiteStripeGradient).toContain('2.33333px');
      expect(geometry.stripeLeft - geometry.whiteStripeLeft).toBe(1);
      expect(geometry.whiteStripeRight - geometry.stripeEnd).toBe(1);
      expect(geometry.stripeHeight / geometry.stripePitch).toBeCloseTo(6, 5);
      if (process.env.BLISS_CAPTURE_DIR) {
        const fs = await import('node:fs');
        const path = await import('node:path');
        fs.mkdirSync(process.env.BLISS_CAPTURE_DIR, { recursive:true });
        const state = `${dark ? 'dark' : 'light'}-${active ? 'active' : 'inactive'}`;
        await mine.screenshot({ path:path.join(process.env.BLISS_CAPTURE_DIR, `platinum-minesweeper-${state}-r4.png`) });
        await mine.locator('.frame > .titlebar').screenshot({ path:path.join(process.env.BLISS_CAPTURE_DIR, `platinum-titlebar-${state}-r4.png`) });
      }
      layouts.push(geometry);
    }

    await focusAppFromBlissOSApplicationMenu(page, 'minesweeper');
    for (const [action, asset, size] of [
      ['close', 'close', [282, 284]], ['max', 'maximize', [279, 276]],
    ]) {
      const button = mine.locator(`.title-controls [data-action="${action}"]`);
      await expect(button).toHaveCSS('image-rendering', 'pixelated');
      const image = await button.evaluate(async element => {
        const url = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)[1];
        const png = new Image();
        png.src = url;
        await png.decode();
        return [new URL(url).pathname, png.naturalWidth, png.naturalHeight];
      });
      expect(image).toEqual([`/assets/themes/blissos/icons/game-window-${asset}.png`, ...size]);
    }
    const min = mine.locator('.title-controls [data-action="min"]');
    await expect(min).toHaveCount(1);
    await expect(min).toHaveCSS('image-rendering', 'pixelated');
    const minimizeIcon = await min.evaluate(async element => {
      const url = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
      if (!url) return null;
      const png = new Image();
      png.src = url;
      await png.decode();
      return new URL(url).pathname;
    });
    expect(minimizeIcon).toBe('/assets/themes/blissos/icons/game-window-minimize.png');
    await expect(mine.locator('.title-controls [data-action="shade"]')).toHaveCount(0);
    const mineToolbar = mine.locator('.frame > .content > .platinum-native-toolbar');
    const difficulty = mineToolbar.locator('[data-mine-setting="difficulty"]');
    await expect(difficulty).toBeVisible();
    await expect(mineToolbar).toHaveCSS('justify-content', 'flex-start');
    const restart = mineToolbar.locator('[data-mine-action="restart"]');
    const newBoard = mineToolbar.locator('[data-mine-action="new"]');
    await expect(restart).toHaveCSS('font-size', '12px');
    await expect(restart).toHaveCSS('min-height', '24px');
    await expect(mine.locator('.mine-status-row')).toBeHidden();
    await expect(mine.locator('.mine-tagline')).toBeHidden();
    await expect(mine.locator('.frame > .content')).toHaveCSS('background-image', 'none');
    await expect(mine.locator('.mine-stats')).toHaveCSS('background-color', dark ? 'rgb(63, 65, 69)' : 'rgb(200, 200, 200)');
    await expect(mine.locator('.mine-board-shell')).toHaveCSS('background-image', 'none');
    await expect(mine.locator('.mine-cell.covered').first()).toHaveCSS('color', dark ? 'rgb(242, 242, 242)' : 'rgb(23, 25, 27)');
    await expect.poll(() => mine.evaluate(element => {
      const stats = element.querySelector('.mine-stats').getBoundingClientRect();
      const board = element.querySelector('.mine-board-shell').getBoundingClientRect();
      return Math.abs(board.top - stats.bottom) + Math.abs(stats.width - board.width);
    })).toBeLessThanOrEqual(1);
    await expect(mine.locator('.frame > .content')).toHaveCSS('border-radius', '0px');
    await expect(difficulty).toHaveCSS('border-radius', '0px');
    await expect(difficulty).toHaveCSS('appearance', 'none');
    await expect.poll(() => mine.evaluate(el => el.offsetWidth)).toBeLessThan(560);
    await expect.poll(() => mine.evaluate(el => el.offsetHeight)).toBeLessThan(570);
    await difficulty.focus();
    await difficulty.press('Tab');
    await expect(restart).toBeFocused();
    await restart.press('Tab');
    await expect(newBoard).toBeFocused();
    await expect(newBoard).toHaveCSS('outline-width', '2px');
    await expectWholeMineGrid(mine.locator('.frame > .content'), 81);
    await difficulty.selectOption('expert');
    await expectWholeMineGrid(mine.locator('.frame > .content'), 480);
    await difficulty.selectOption('beginner');
    await mine.locator('.title-controls [data-action="close"]').click();
    await expect(mine).toHaveCount(0);

    if (dark) {
      await catalog.locator('button[data-game-id="snake"]').click();
      const snake = page.locator('#win_snake');
      const snakeActions = snake.locator('.game-runtime-toolbar [data-game-runtime-action]');
      await expect(snakeActions).toHaveCount(1);
      await expect(snakeActions).toHaveAttribute('data-game-runtime-action', 'fullscreen');
      await expect(snakeActions).toBeVisible();
      await expect(snake.locator('#snakeCanvas')).toBeVisible();
      const primary = snake.locator('.game-runtime-toolbar [data-snake-action="primary"]');
      await expect(primary).toHaveText('Start');
      await expect(snake.locator('[data-snake-action="primary"]')).toHaveCount(1);
      await expect.poll(() => snake.evaluate(el => el.offsetWidth)).toBeLessThan(470);
      await expect.poll(() => snake.evaluate(el => el.offsetHeight)).toBeLessThan(535);
      expect(await primary.evaluate(el => el.parentElement.firstElementChild === el)).toBe(true);
      await primary.click();
      await expect(primary).toHaveText('Pause');
      await primary.click();
      await expect(primary).toHaveText('Resume');
      const content = snake.locator('.frame > .content');
      await expect(content).toHaveCSS('overflow', 'hidden');
      async function expectFittedPanel() {
        await expect.poll(() => content.evaluate(el => {
          const panel = el.querySelector('.snake-main').getBoundingClientRect();
          const score = el.querySelector('.snake-board-stats').getBoundingClientRect();
          const board = el.querySelector('#snakeBoard').getBoundingClientRect();
          const canvas = el.querySelector('#snakeCanvas').getBoundingClientRect();
          const host = el.getBoundingClientRect();
          return {
            noOverflow: el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
            equalWidths: Math.abs(score.width - board.width) <= 1,
            noGap: Math.abs(score.bottom - board.top) <= 1,
            inside: panel.left >= host.left - 1 && panel.right <= host.right + 1 && panel.bottom <= host.bottom + 1,
            square: canvas.width > 80 && Math.abs(canvas.width - canvas.height) <= 1,
            canvasFits: canvas.width <= board.width && canvas.height <= board.height,
          };
        })).toEqual({ noOverflow:true, equalWidths:true, noGap:true, inside:true, square:true, canvasFits:true });
      }
      await expectFittedPanel();
      const prior = await snake.boundingBox();
      const x = Math.floor(prior.x + prior.width - 4);
      const y = Math.floor(prior.y + prior.height - 4);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - 48, y - 85);
      await page.mouse.up();
      await expect.poll(async () => (await snake.boundingBox()).height).toBeLessThan(prior.height - 30);
      await expectFittedPanel();
      await snake.locator('.title-controls [data-action="close"]').click();
      await expect(snake).toHaveCount(0);

      await catalog.locator('button[data-game-id="doom"]').click();
      const doom = page.locator('#win_doom');
      const toolbar = doom.locator('.game-runtime-toolbar');
      await expect(toolbar).toBeVisible();
      const order = await toolbar.evaluate(element => [...element.querySelectorAll(
        '[data-game-audio-slider], [data-game-runtime-action]',
      )].map(node => node.dataset.gameRuntimeAction || 'audio'));
      expect(order).toEqual(['touchControls', 'audio', 'fullscreen', 'credits']);
      await expect(toolbar).toHaveCSS('justify-content', 'flex-start');
      for (const group of ['.game-audio-controls', '.game-player-actions']) {
        await expect(toolbar.locator(group)).toHaveCSS('margin-left', '0px');
      }
      const volume = toolbar.locator('[data-game-audio-slider]');
      await expect(volume).toHaveCSS('appearance', 'none');
      await volume.focus();
      await volume.press('ArrowRight');
      await expect(volume).toHaveAttribute('aria-valuetext', '51%');
      await expect.poll(() => volume.evaluate(el => el.style.getPropertyValue('--game-volume-percent'))).toBe('51%');
      const frame = doom.locator('.doom-player-frame');
      await expect.poll(async () => {
        const { width, height } = await frame.boundingBox();
        return Math.abs(width - height * 4 / 3);
      }).toBeLessThanOrEqual(1);
    }
  }
  expect(layouts).toHaveLength(4);
});

test('Platinum title icons, shared Media Player and custom app surfaces keep their contracts', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const loginAndOpen = async appId => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', socket => socket.close());
    const page = await context.newPage();
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'blissos', dark:false, language:'en', displayName:'U3 Shell R1 Disposable' });
    for (const id of ['mediaplayer', 'music']) {
      const auto = page.locator(`#win_${id}`);
      if (await auto.isVisible().catch(() => false)) {
        await auto.locator('.frame > .titlebar [data-action="close"]').click();
        await expect(auto).toHaveCount(0);
      }
    }
    const icon = page.locator(`#desktopArea .icon[data-app-id="${appId}"]`);
    await expect(icon).toBeVisible();
    await icon.dblclick();
    const window = page.locator(`#win_${appId}`);
    await expect(window).toBeVisible();
    await expect(window).not.toHaveClass(/\banim-open\b/);
    return { context, page, window };
  };

  for (const [appId, expectedIcon] of [['settings', 'system.png'], ['seeker', 'seeker.png']]) {
    const { context, window } = await loginAndOpen(appId);
    const titlebar = window.locator('.frame > .titlebar');
    const host = titlebar.locator('.title-left > .win-title-icon');
    const image = host.locator('img');
    await expect(host).toBeVisible();
    await expect.poll(() => image.evaluate(node => node.complete && node.naturalWidth > 0)).toBe(true);
    await expect(image).toHaveAttribute('src', new RegExp(expectedIcon.replace('.', '\\.')));
    await expect(titlebar.locator('.title-left')).toHaveCSS('gap', '4px');
    await expect(titlebar.locator('.title-left strong')).toHaveCSS('font-weight', '700');
    if (appId === 'seeker') {
      await expect.poll(() => window.locator('[data-seeker-location-icon] img').evaluate(node => node.complete && node.naturalWidth > 0)).toBe(true);
    }
    await context.close();
  }

  const surfaces = [
    ['mediaplayer', '.mp-app-shell', 'shared'],
    ['contact', '.contact-book', 'none'],
    ['ical', '.ical-app', 'shadow'],
  ];
  for (const [appId, surfaceSelector, frameFinish] of surfaces) {
    const { context, page, window } = await loginAndOpen(appId);
    const surface = window.locator(surfaceSelector);
    await expect(surface).toBeVisible();
    const frame = await window.locator('.frame').evaluate(node => {
      const style = getComputedStyle(node);
      return {
        padding: style.padding,
        background: style.backgroundColor,
        borderStyle: style.borderStyle,
        shadow: style.boxShadow,
        radius: style.borderRadius,
      };
    });
    if (frameFinish === 'shared') {
      expect(frame.padding).toBe('1px 3.5px 3.5px');
      expect(frame.background).toBe('rgb(200, 200, 200)');
      expect(frame.shadow).toContain('2px 2px 0px 2px');
      await expect(window.locator('.frame > .content')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
      await expect(window.locator('.mp-app-titlebar')).toBeHidden();
    } else {
      expect(frame.padding).toBe('0px');
      expect(frame.background).toBe('rgba(0, 0, 0, 0)');
    }
    if (frameFinish === 'none') {
      expect(frame.borderStyle).toBe('none');
      expect(frame.shadow).toBe('none');
    } else if (frameFinish === 'shadow') {
      expect(frame.borderStyle).toBe('none');
      expect(frame.radius).toBe('12px 12px 30px 30px');
      expect(frame.shadow).toContain('18px 42px');
    }
    await context.close();
  }
});

test('Bliss98 D.2 game chrome retains conventional minimization without moving gameplay', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  await blockExternalTraffic(context, baseURL);
  for (const dark of [false, true]) {
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'bliss98', dark, displayName:'BLISS D.2 Test' });
    await page.locator('#startBtn').click();
    await page.locator('#startMenu').getByText('Games', { exact: true }).click();
    const center = page.locator('#win_games'), tasks = page.locator('#taskButtons');
    await expect(center.locator('.frame')).not.toHaveCSS('border-top-width', '2px');
    await center.getByRole('tab', { name: 'All Games', exact: true }).click();
    const catalog = center.locator('[data-games-library-kind="all-games"]');
    await catalog.locator('button[data-game-id="minesweeper"]').click();
    const mine = page.locator('#win_minesweeper');
    const title = mine.locator('.frame > .titlebar');
    const controls = title.locator('.title-controls');
    await expect(title).toHaveCSS('height', '21px');
    await expect(controls).toHaveCSS('gap', '2px');
    const frame = mine.locator(':scope > .frame');
    for (const side of ['top','right','bottom','left']) await expect(frame).toHaveCSS('border-'+side+'-width', '2px');
    await expect(frame.locator(':scope > .menubar')).toBeHidden();
    await expect(frame.locator(':scope > .statusbar')).toBeHidden();
    const order = await controls.evaluate(element => {
      const rect = action => element.querySelector(`[data-action="${action}"]`).getBoundingClientRect();
      return { close:rect('close'), min:rect('min'), max:rect('max') };
    });
    await expect(controls.locator('[data-action="shade"]')).toHaveCount(0);
    const activePaint = 'linear-gradient(90deg, rgb(0, 0, 128), rgb(16, 132, 208))';
    const idlePaint = dark
      ? 'linear-gradient(90deg, rgb(68, 74, 84), rgb(115, 124, 134))'
      : 'linear-gradient(90deg, rgb(101, 106, 115), rgb(150, 157, 164))';
    await expect(title).toHaveCSS('background-image', activePaint);
    await expectWholeMineGrid(mine.locator('.content'), 81);
    const max = controls.locator('[data-action="max"]');
    const symbol = await max.evaluate(node => getComputedStyle(node,'::before').maskImage);
    expect(symbol).toContain('data:image/svg+xml');
    await max.click();
    await expect(mine).toHaveClass(/\bfit\b/);
    expect(await max.evaluate(node => getComputedStyle(node,'::before').maskImage)).not.toBe(symbol);
    await max.click();
    await expect(mine).not.toHaveClass(/\bfit\b/);
    const min = controls.locator('[data-action="min"]');
    await min.click();
    await expect(mine).toBeHidden();
    await expect(mine).not.toHaveClass(/\bpui-window-shaded\b/);
    await tasks.getByText('Minesweeper',{exact:true}).click();
    await expect(mine).toBeVisible();
    await expect(mine).not.toHaveClass(/\bpui-window-shaded\b/);
    await expect(mine).toHaveAttribute('data-active','1');

    await tasks.getByText('Games',{exact:true}).click();
    await expect(title).toHaveCSS('background-image', idlePaint);
    await catalog.locator('button[data-game-id="doom"]').click();
    const doom = page.locator('#win_doom');
    await expect(doom.locator('.titlebar')).toHaveCSS('height','21px');
    await expect(doom.locator('.menubar')).toBeHidden();
    await expect(doom.locator('.statusbar')).toBeHidden();
    await expect(doom.locator('.doom-player-frame')).toBeVisible();
    const toolbar = doom.locator('.game-runtime-toolbar');
    const ids = await toolbar.evaluate(el => [...el.querySelectorAll(
      '[data-game-runtime-action], [data-game-audio-mute], [data-game-audio-slider]'
    )].map(node => node.dataset.gameRuntimeAction || (node.hasAttribute('data-game-audio-mute') ? 'mute' : 'volume')));
    expect(ids).toEqual(['touchControls','mute','volume','fullscreen','credits']);
    for (const group of ['.game-audio-controls','.game-player-actions']) {
      await expect(toolbar.locator(group)).toHaveCSS('margin-left','0px');
    }
    await doom.locator('.title-controls [data-action="close"]').click();
    await expect(doom).toHaveCount(0);
  }
});

test('Platinum chrome stays scoped during live switches to Bliss X and Bliss98', async ({ page, context, baseURL }) => {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissos', dark:false, language:'en', displayName:'BLISS Platinum Scope Test' });

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"] button[data-game-id="minesweeper"]').click();
  const mine = page.locator('#win_minesweeper');
  const titlebar = mine.locator('.frame > .titlebar');
  const close = titlebar.locator('[data-action="close"]');
  await expect(close).toHaveCSS('background-image', /game-window-close\.png/);
  await expect(gameCenter.locator('.title-controls [data-action="close"]')).not.toHaveCSS('background-image', /game-window-close\.png/);
  const originalWindow = await mine.elementHandle();

  await page.getByRole('button', { name: 'BlissOS', exact: true }).click();
  const appleMenu = page.locator('#blissosAppleMenu');
  await appleMenu.locator('.has-submenu').hover();
  await appleMenu.locator('[data-blissos-settings-tab="system"]').click();
  const osSettings = page.locator('#settingsOsTheme');
  await expect(page.locator('#win_settings .title-controls [data-action="close"]')).toHaveCSS('background-image', /game-window-close\.png/);
  await osSettings.getByRole('button', { name: 'Bliss X', exact: true }).click();
  await expect(mine).toHaveClass(/\baqua-game-window-v2\b/);
  await expect(titlebar).toHaveCSS('height', '28.5px');
  await expect(close).not.toHaveCSS('background-image', /game-window-close\.png/);
  await expect(mine.locator('.frame > .content')).toHaveCSS('background-image', 'none');
  await expect(mine.locator('[data-aqua-game-settings]')).toBeVisible();
  await expect(mine.locator('.platinum-native-toolbar')).toHaveCount(0);
  await expect(mine.locator('.mine-header .mine-controls [data-mine-setting="difficulty"]')).toHaveCount(1);
  expect(await mine.evaluate((element, original) => element === original, originalWindow)).toBe(true);

  await osSettings.getByRole('button', { name: 'Bliss98', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'bliss98');
  await expect(mine).not.toHaveClass(/\baqua-game-window-v2\b/);
  await expect(close).not.toHaveCSS('background-image', /game-window-close\.png/);
  await expect(mine.locator('.frame > .statusbar')).toBeHidden();
  await expect(titlebar).toHaveCSS('height','21px');
  await expect(mine.locator('[data-mine-setting="difficulty"]')).toBeVisible();
  expect(await mine.evaluate((element, original) => element === original, originalWindow)).toBe(true);
});

test('Aqua compact viewport keeps the Dope Skate Dock item reachable', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 900, height: 650 });
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Compact Dock Test' });

  const gameCenter = await openGameCenterFromSystemUI(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"] button[data-game-id="dope-skate"]').click();
  const gameWindow = page.locator('#windows #win_dope-skate.game-window-independent');
  await expect(gameWindow).toBeVisible();
  const originalWindow = await gameWindow.elementHandle();
  await expect(gameWindow.locator('#skateCanvas')).toBeVisible();
  await gameWindow.locator('[data-skate-action="start"]').first().click();
  await expect(gameWindow.locator('#skateMenuOverlay')).toBeHidden();
  const skateFit = await gameWindow.evaluate(windowElement => {
    const rect = element => {
      const box = element.getBoundingClientRect();
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height };
    };
    const content = rect(windowElement.querySelector('.content'));
    const screen = rect(windowElement.querySelector('.skate-screen'));
    const canvas = rect(windowElement.querySelector('#skateCanvas'));
    return {
      scrollDelta: windowElement.scrollHeight - windowElement.clientHeight,
      content,
      screen,
      canvas,
      screenFitsContent: screen.top >= content.top - 1 && screen.bottom <= content.bottom + 1,
      canvasFitsScreen: canvas.left >= screen.left && canvas.right <= screen.right && canvas.top >= screen.top && canvas.bottom <= screen.bottom,
    };
  });
  console.log(`Aqua Dope Skate 900x650 shell fit: ${JSON.stringify(skateFit)}`);
  expect(skateFit.screenFitsContent).toBe(true);
  expect(skateFit.canvasFitsScreen).toBe(true);

  const dock = page.locator('#blissosDock');
  const baselineDockItems = await dock.locator('.blissos-dock-item').evaluateAll(items =>
    items.map(item => item.dataset.refId || item.dataset.dockWinId || item.title).filter(Boolean));
  await gameWindow.locator('.title-controls [data-action="min"]').click();
  await expect(gameWindow).toBeHidden();
  const dockItems = dock.locator('.blissos-dock-item');
  await expect(dockItems).not.toHaveCount(0);
  const dockFit = await dockItems.evaluateAll(items => items.map(item => {
    const rect = item.getBoundingClientRect();
    return {
      key: item.dataset.refId || item.dataset.dockWinId || item.title,
      visible: getComputedStyle(item).display !== 'none' && getComputedStyle(item).visibility !== 'hidden',
      left: rect.left,
      right: rect.right,
    };
  }));
  const dockEnvelope = await dock.evaluate(element => {
    const rect = node => { const box = node.getBoundingClientRect(); return { left: box.left, right: box.right, width: box.width }; };
    const inner = element.querySelector('.blissos-dock-inner');
    return { dock: rect(element), inner: rect(inner), mid: rect(inner.querySelector('.blissos-dock-mid')), right: rect(inner.querySelector('.blissos-dock-right')), scale: getComputedStyle(element).getPropertyValue('--blissos-dock-scale') };
  });
  expect(dockFit.every(item => item.visible && item.left >= 0 && item.right <= 900), JSON.stringify({ dockEnvelope, fit: dockFit })).toBe(true);
  expect(baselineDockItems.every(key => dockFit.some(item => item.key === key))).toBe(true);
  const gameDockItem = dock.locator('[data-dock-win-id="dope-skate"]');
  await expect(gameDockItem).toBeVisible();
  await gameDockItem.click();
  await expect(gameWindow).toBeVisible();
  expect(await gameWindow.evaluate((element, original) => element === original, originalWindow)).toBe(true);
  await expect(gameWindow).toHaveClass(/\bactive\b/);
});

test('Bliss X Dock fits its glass and icons across viewport and transient app changes', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width:1280, height:800 });
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'BLISS Dock Fit Test' });

  const dock = page.locator('#blissosDock');
  await dock.locator('[data-dock-win-id="settings"]').click();
  const settings = page.locator('#win_settings');
  await expect(settings).toBeVisible();
  await settings.locator('[data-settings-open="dock"]').click();
  const requestedSize = settings.locator('#settingsDockSize');
  await requestedSize.focus();
  await page.keyboard.press('End');
  await expect(requestedSize).toHaveValue('100');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles') || '{}').blissaqua?.dockSize)).toBe(100);
  await settings.locator('[data-action="close"]').click();
  await expect(settings).toBeHidden();

  const measureDock = () => dock.evaluate(element => {
    const inner = element.querySelector('.blissos-dock-inner');
    const tray = inner.querySelector('.aqua-dock-tray-canvas').getBoundingClientRect();
    const transform = new DOMMatrixReadOnly(getComputedStyle(element).transform);
    const items = Array.from(inner.querySelectorAll('.blissos-dock-item')).map(item => {
      const rect = item.querySelector('.dock-icon').getBoundingClientRect();
      const button = item.getBoundingClientRect();
      const hit = document.elementFromPoint(button.left + button.width / 2, button.top + button.height / 2);
      return {
        key:item.dataset.refId || item.dataset.dockWinId || item.title,
        iconLeft:rect.left,
        iconRight:rect.right,
        buttonLeft:button.left,
        buttonRight:button.right,
        clickable:!!hit && hit.closest('.blissos-dock-item') === item,
        visible:getComputedStyle(item).display !== 'none' && getComputedStyle(item).visibility !== 'hidden',
      };
    });
    const innerRect = inner.getBoundingClientRect();
    return {
      viewportWidth:innerWidth,
      scale:Number.parseFloat(getComputedStyle(element).getPropertyValue('--blissos-dock-scale')),
      actualScale:Math.hypot(transform.a, transform.b),
      inner:{ left:innerRect.left, right:innerRect.right, width:innerRect.width, scrollWidth:inner.scrollWidth, clientWidth:inner.clientWidth },
      tray:{ left:tray.left, right:tray.right, width:tray.width },
      items,
      allVisibleAndClickable:items.every(item => item.visible && item.clickable),
      allInsideViewport:items.every(item => item.iconLeft >= 0 && item.iconRight <= innerWidth),
      trayCoversIcons:items.every(item => item.iconLeft >= tray.left - 1 && item.iconRight <= tray.right + 1),
      requestedSize:JSON.parse(localStorage.getItem('bliss98_os_profiles') || '{}').blissaqua?.dockSize,
    };
  });

  const expectDockSettled = async () => {
    await expect.poll(async () => {
      const metrics = await measureDock();
      return Math.abs(metrics.actualScale - metrics.scale) < 0.01;
    }).toBe(true);
  };

  await expectDockSettled();
  const wide = await measureDock();
  expect(wide.requestedSize).toBe(100);
  expect(wide.allVisibleAndClickable, JSON.stringify(wide)).toBe(true);
  expect(wide.allInsideViewport, JSON.stringify(wide)).toBe(true);
  expect(wide.trayCoversIcons, JSON.stringify(wide)).toBe(true);

  await page.setViewportSize({ width:720, height:800 });
  await expect.poll(async () => (await measureDock()).scale).toBeLessThan(wide.scale - 0.01);
  await expectDockSettled();
  let compact = await measureDock();
  expect(compact.allVisibleAndClickable, JSON.stringify(compact)).toBe(true);
  expect(compact.allInsideViewport, JSON.stringify(compact)).toBe(true);
  expect(compact.trayCoversIcons, JSON.stringify(compact)).toBe(true);
  expect(compact.requestedSize).toBe(100);

  const magnifiedItem = dock.locator('.blissos-dock-item').nth(2);
  await magnifiedItem.hover();
  await expect.poll(() => magnifiedItem.locator('.dock-icon').evaluate(icon => {
    const transform = getComputedStyle(icon).transform;
    if(transform === 'none') return 1;
    const matrix = new DOMMatrixReadOnly(transform);
    return Math.hypot(matrix.a, matrix.b);
  })).toBeGreaterThan(1.01);
  compact = await measureDock();
  expect(compact.allVisibleAndClickable, JSON.stringify(compact)).toBe(true);
  expect(compact.allInsideViewport, JSON.stringify(compact)).toBe(true);
  expect(compact.trayCoversIcons, JSON.stringify(compact)).toBe(true);

  await openGameCenterFromSystemUI(page);
  const gameCenter = page.locator('#win_games');
  await gameCenter.getByRole('tab', { name:'All Games', exact:true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"] button[data-game-id="dope-skate"]').click();
  const gameWindow = page.locator('#windows #win_dope-skate.game-window-independent');
  await expect(gameWindow).toBeVisible();
  const temporaryItem = dock.locator('[data-dock-win-id="dope-skate"]');
  await expect(temporaryItem).toBeVisible();
  await expect.poll(async () => (await measureDock()).allInsideViewport).toBe(true);
  compact = await measureDock();
  expect(compact.allVisibleAndClickable, JSON.stringify(compact)).toBe(true);
  expect(compact.trayCoversIcons, JSON.stringify(compact)).toBe(true);

  await gameWindow.locator('.title-controls [data-action="close"]').click();
  await expect(gameWindow).toHaveCount(0);
  await expect(temporaryItem).toHaveCount(0);
  compact = await measureDock();
  expect(compact.allVisibleAndClickable, JSON.stringify(compact)).toBe(true);
  expect(compact.allInsideViewport, JSON.stringify(compact)).toBe(true);
  expect(compact.trayCoversIcons, JSON.stringify(compact)).toBe(true);

  await page.setViewportSize({ width:1280, height:800 });
  await expect.poll(async () => (await measureDock()).scale).toBeGreaterThan(wide.scale - 0.01);
  await expectDockSettled();
  const restored = await measureDock();
  expect(restored.scale).toBeCloseTo(wide.scale, 2);
  expect(restored.requestedSize).toBe(100);
  expect(restored.allVisibleAndClickable, JSON.stringify(restored)).toBe(true);
  expect(restored.allInsideViewport, JSON.stringify(restored)).toBe(true);
  expect(restored.trayCoversIcons, JSON.stringify(restored)).toBe(true);
});

test('Bliss98 mobile Minesweeper keeps Beginner and Expert content accessible', async ({ browser, baseURL }) => {
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
  });
  await blockExternalTraffic(mobileContext, baseURL);
  const mobilePage = await mobileContext.newPage();
  await mobilePage.goto('/');
  const login = await startInstalledSession(mobilePage, { system:'bliss98', dark:false, language:'en', displayName:'BLISS Mobile Minesweeper Test' });
  await mobilePage.locator('#startBtn').click();
  await mobilePage.locator('#startMenu').getByText('Games', { exact: true }).click();
  const gameCenter = mobilePage.locator('#win_games');
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"] button[data-game-id="minesweeper"]').click();
  const gameWindow = mobilePage.locator('#windows #win_minesweeper.game-window-independent.mobile-game');
  await expect(gameWindow).toBeVisible();
  const grid = gameWindow.locator('#mineBoard');
  const difficulty = gameWindow.locator('[data-mine-setting="difficulty"]');
  const newBoard = gameWindow.locator('[data-mine-action="new"]');

  for (const [level, cellCount] of [['beginner', 81], ['expert', 480]]) {
    await difficulty.selectOption(level);
    await expect(grid.locator('[data-mine-cell]')).toHaveCount(cellCount);
    const bounds = await gameWindow.evaluate(windowElement => {
      const rect = element => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
      };
      const viewport = { width: innerWidth, height: innerHeight };
      const cells = [...windowElement.querySelectorAll('#mineBoard [data-mine-cell]')].map(rect);
      const labels = [...windowElement.querySelectorAll('.mine-stats > *')].map(rect);
      const controls = [windowElement.querySelector('[data-mine-setting="difficulty"]'), windowElement.querySelector('[data-mine-action="new"]')].map(rect);
      const fits = box => box.left >= 0 && box.right <= viewport.width && box.top >= 0 && box.bottom <= viewport.height;
      return {
        bodyHasNoViewportScroll: document.body.scrollWidth === viewport.width && document.body.scrollHeight === viewport.height,
        cellsFit: cells.every(fits),
        labelsFit: labels.every(fits),
        controlsFit: controls.every(fits),
        titlebarHeight: windowElement.querySelector('.titlebar').getBoundingClientRect().height,
        titlebarOverflow: getComputedStyle(windowElement.querySelector('.titlebar')).overflow,
      };
    });
    expect(bounds.bodyHasNoViewportScroll).toBe(true);
    expect(bounds.cellsFit).toBe(true);
    expect(bounds.labelsFit).toBe(true);
    expect(bounds.controlsFit).toBe(true);
    expect(bounds.titlebarHeight).toBe(0);
    expect(bounds.titlebarOverflow).toBe('visible');
  }

  const edgeCell = grid.locator('[data-mine-cell]').last();
  await edgeCell.tap();
  await expect(edgeCell).not.toHaveAttribute('aria-label', 'Hidden cell');
  await mobileContext.close();
});

for (const theme of ['Bliss98', 'Bliss Platinum', 'Bliss X']) {
  test(`${theme} restores the same Seeker window inside a smaller viewport`, async ({ page, context, baseURL }) => {
    await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', socket => socket.close());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const login = await startInstalledSession(page, { system:theme === 'Bliss X' ? 'blissaqua' : theme === 'Bliss Platinum' ? 'blissos' : 'bliss98', dark:false, language:'en', displayName:'Window Restore Test' });

    const dockItem = page.locator('#blissosDock button[data-ref-id="seeker"]');
    const openSeeker = async () => {
      if(theme === 'Bliss98') {
        await page.locator('#startBtn').click();
        await page.locator('#startMenu [data-start-main="documents"]').click({ position:{ x:42, y:12 } });
      }
      else if(theme === 'Bliss Platinum') await openAppFromBlissOSMenu(page, 'seeker');
      else await dockItem.click();
    };
    await openSeeker();
    const win = page.locator('#windows > #win_seeker');
    await expect(win).toBeVisible();
    const original = await win.elementHandle();
    expect((await win.boundingBox()).width).toBeGreaterThan(800);
    if (theme === 'Bliss Platinum') {
      await win.locator('[data-action="shade"]').click();
      await expect(win).toHaveClass(/\bpui-window-shaded\b/);
      await expect(win).toBeVisible();
    } else {
      await win.locator('[data-action="min"]').first().click();
      await expect(win).toBeHidden();
    }

    await page.setViewportSize({ width: 800, height: 600 });
    await openSeeker();
    await expect(win).toBeVisible();
    await expect.poll(async () => {
      const rect = await win.boundingBox();
      const area = await page.locator('#desktopArea').boundingBox();
      return rect.x >= area.x && rect.y >= area.y &&
        rect.x + rect.width <= area.x + area.width &&
        rect.y + rect.height <= area.y + area.height;
    }).toBe(true);
    expect(await win.evaluate((element, prior) => element === prior, original)).toBe(true);
    await expect(page.locator('#windows > #win_seeker')).toHaveCount(1);
    await expect(win.locator('[data-seeker-shell]')).toBeVisible();
  });
}

for (const theme of ['Bliss98', 'Bliss Platinum', 'Bliss X']) {
  test(`${theme} keeps a minimized Seeker inside the viewport when reopened from its system menu`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const login = await startInstalledSession(page, { system:theme === 'Bliss X' ? 'blissaqua' : theme === 'Bliss Platinum' ? 'blissos' : 'bliss98', dark:false, language:'en', displayName:'Window Restore Route Test' });
    const openSeekerFromSystemMenu = async () => {
      if (theme === 'Bliss98') {
        await page.locator('#startBtn').click();
        await page.locator('#startMenu [data-start-main="documents"]').click({ position: { x: 42, y: 12 } });
      } else {
        await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
        await page.locator('#blissosAppleMenu [data-blissos-open-app="seeker"]').click();
      }
    };
    await openSeekerFromSystemMenu();
    const win = page.locator('#windows > #win_seeker');
    await expect(win).toBeVisible();
    const original = await win.elementHandle();
    const initialStyle = await win.evaluate(el => ({ left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height }));
    if (theme === 'Bliss Platinum') {
      await win.locator('[data-action="shade"]').click();
      await expect(win).toHaveClass(/\bpui-window-shaded\b/);
    } else {
      await win.locator('[data-action="min"]').first().click();
      await expect(win).toBeHidden();
    }

    await page.setViewportSize({ width: 800, height: 600 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
    const minimizedStyle = await win.evaluate(el => ({ left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height, hidden: el.classList.contains('hidden'), shaded:el.classList.contains('pui-window-shaded') }));
    await openSeekerFromSystemMenu();
    await expect(win).toBeVisible();
    const restoredStyle = await win.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const area = document.querySelector('#desktopArea').getBoundingClientRect();
      return { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height, rect: { x:rect.x, y:rect.y, width:rect.width, height:rect.height }, area: { x:area.x, y:area.y, width:area.width, height:area.height } };
    });
    expect(restoredStyle.rect.x, JSON.stringify({ initialStyle, minimizedStyle, restoredStyle })).toBeGreaterThanOrEqual(restoredStyle.area.x);
    expect(restoredStyle.rect.y).toBeGreaterThanOrEqual(restoredStyle.area.y);
    expect(restoredStyle.rect.x + restoredStyle.rect.width).toBeLessThanOrEqual(restoredStyle.area.x + restoredStyle.area.width + 1);
    expect(restoredStyle.rect.y + restoredStyle.rect.height).toBeLessThanOrEqual(restoredStyle.area.y + restoredStyle.area.height + 1);
    expect(await win.evaluate((element, prior) => element === prior, original)).toBe(true);
    await expect(page.locator('#windows > #win_seeker')).toHaveCount(1);
    await expect(win.locator('[data-seeker-shell]')).toBeVisible();
  });
}

async function enterVfsRecoverySession(page, { reload = false } = {}) {
  if (reload) await page.reload();
  else await page.goto('/');
  const login = await startInstalledSession(page, { system:'bliss98', dark:false, language:'en', displayName:'Phase 07 VFS Recovery Test' });
  await expect(page.locator('#desktop')).toBeVisible();
  // Login schedules the local Media Player autoplay flow, which can reopen
  // its window after an immediate close. Let that one-shot flow settle first.
  await page.waitForTimeout(3500);
  const startupWindowIds = await page.locator('#windows > [id^="win_"]').evaluateAll(windows => windows.map(window => window.id));
  for (const windowId of startupWindowIds) {
    const openWindow = page.locator('#windows > #' + windowId);
    if (await openWindow.isVisible()) {
      const closeControl = windowId === 'win_mediaplayer'
        ? openWindow.locator('.mp-app-titlebar .title-controls [data-action="close"]')
        : openWindow.locator('[data-action="close"]').first();
      await expect(closeControl).toBeVisible();
      await closeControl.click();
      await expect(openWindow).toHaveCount(0);
    }
  }
}

async function createVfsRecoveryText(page, content) {
  const beforeIds = new Set(Object.keys((await readVfsRecoveryState(page)).fs.items || {}));
  await openDesktopContextMenu(page, { action:'newTxt' });
  const create = page.locator('#ctxMenu [data-ctx-action="newTxt"]');
  await expect(create).toBeVisible();
  await create.click();

  const createdIds = Object.keys((await readVfsRecoveryState(page)).fs.items).filter(id => !beforeIds.has(id));
  expect(createdIds).toHaveLength(1);
  const id = createdIds[0];
  const icon = page.locator('#iconGrid .icon[data-app-id="' + id + '"]');
  await expect(icon).toBeVisible();
  const rename = icon.locator('.icon-rename-input');
  if (await rename.count()) await rename.press('Enter');

  await icon.dblclick();
  const win = page.locator('#windows').locator('[id="win_txt_' + id + '"]');
  await expect(win).toBeVisible();
  await expect(win.locator('[data-txt-shell="1"]')).toHaveAttribute('data-bound', '1');
  await win.locator('[data-txt-editor="1"]').fill(content);
  await win.locator('[data-txt-action="save"]').click();
  await expect.poll(() => page.evaluate(({ id: itemId }) => {
    const fs = JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1') || '{}');
    return fs.items?.find(item => item.id === itemId)?.content ?? null;
  }, { id })).toBe(content);
  await win.locator('[data-action="close"]').click();
  await expect(win).toHaveCount(0);
  return id;
}

async function createVfsRecoveryFolder(page) {
  const beforeIds = new Set(Object.keys((await readVfsRecoveryState(page)).fs.items || {}));
  await openDesktopContextMenu(page, { action:'newFolder' });
  const create = page.locator('#ctxMenu [data-ctx-action="newFolder"]');
  await expect(create).toBeVisible();
  await create.click();

  const createdIds = Object.keys((await readVfsRecoveryState(page)).fs.items).filter(id => !beforeIds.has(id));
  expect(createdIds).toHaveLength(1);
  const id = createdIds[0];
  const rename = page.locator('#iconGrid .icon[data-app-id="' + id + '"] .icon-rename-input');
  if (await rename.count()) await rename.press('Enter');
  return id;
}

async function readVfsRecoveryState(page) {
  return page.evaluate(() => {
    const fs = JSON.parse(localStorage.getItem('bliss98_desktop_fs_v1') || '{}');
    return {
      fs: { ...fs, items: Object.fromEntries((fs.items || []).map(item => [item.id, item])) },
      trash: JSON.parse(localStorage.getItem('bliss98_trash') || '[]'),
    };
  });
}

async function openVfsRecoverySeeker(page) {
  await page.locator('#iconGrid .icon[data-app-id="seeker"]').dblclick();
  const seeker = page.locator('#windows > #win_seeker');
  await expect(seeker).toBeVisible();
  await seeker.locator('[data-seeker-open="desktop"]').click();
  return seeker;
}

async function moveDesktopVfsItemToFolder(page, itemId, folderId) {
  const icon = page.locator('#iconGrid .icon[data-app-id="' + itemId + '"]');
  const folder = page.locator('#iconGrid .icon[data-app-id="' + folderId + '"]');
  await expect(icon).toBeVisible();
  await expect(folder).toBeVisible();
  const sourceBox = await icon.boundingBox();
  const targetBox = await folder.boundingBox();
  expect(sourceBox).not.toBeNull();
  expect(targetBox).not.toBeNull();
  const mouse = page.mouse;
  await mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await mouse.down();
  await mouse.move(sourceBox.x + sourceBox.width / 2 + 8, sourceBox.y + sourceBox.height / 2 + 4, { steps: 3 });
  await mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 10 });
  await mouse.up();
  await expect.poll(async () => (await readVfsRecoveryState(page)).fs.items[itemId]?.parentId).toBe(folderId);
}

async function moveDesktopVfsItemToTrash(page, itemId) {
  await page.locator('#iconGrid .icon[data-app-id="' + itemId + '"]').click({ button: 'right' });
  const move = page.locator('#ctxMenu [data-ctx-action="moveTrash"]');
  await expect(move).toBeVisible();
  await move.click();
}

async function moveDesktopVfsItemToTrashByDrag(page, itemId) {
  const source = page.locator('#iconGrid .icon[data-app-id="' + itemId + '"]');
  const trash = page.locator('#iconGrid .icon[data-app-id="trash"]');
  await expect(source).toBeVisible();
  await expect(trash).toBeVisible();
  const from = await source.boundingBox();
  const to = await trash.boundingBox();
  expect(from).not.toBeNull();
  expect(to).not.toBeNull();
  const x = from.x + from.width / 2;
  const y = from.y + from.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 8, y + 4, { steps:3 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps:10 });
  await page.mouse.up();
  await expect.poll(async () => (await readVfsRecoveryState(page)).trash.includes(itemId)).toBe(true);
}


async function restoreVfsSeekerTrashItem(page, seeker, itemId) {
  await seeker.locator('[data-seeker-open="trash"]').click();
  const row = seeker.locator('[data-seeker-item="fs:' + itemId + '"]');
  await expect(row).toBeVisible();
  await row.click({ button: 'right' });
  const restore = page.locator('#ctxMenu [data-ctx-action="restoreTrashItems"]');
  await expect(restore).toBeVisible();
  await expect(restore).toBeEnabled();
  await restore.click();
  await expect(row).toHaveCount(0);
}


test('Bliss Platinum Desktop Trash reuses VFS, updates its icon and stays in bounds', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width:1280, height:800 });
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissos', dark:true, language:'en', displayName:'Platinum Trash Validation' });
  await expect(page.locator('#desktop')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'classic');
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  await page.waitForTimeout(3500);
  const startup = await page.locator('#windows > [id^="win_"]').evaluateAll(nodes => nodes.map(node => node.id));
  for (const id of startup) {
    const win = page.locator('#windows > #' + id);
    if (await win.isVisible()) {
      const close = id === 'win_mediaplayer'
        ? win.locator('.mp-app-titlebar .title-controls [data-action="close"]')
        : win.locator('[data-action="close"]').first();
      if (await close.isVisible()) { await close.click(); await expect(win).toHaveCount(0); }
    }
  }
  const trash = page.locator('#iconGrid .icon[data-app-id="trash"]');
  await expect(trash).toBeVisible();
  await expect(trash).toHaveCount(1);
  await expect(page.locator('#blissosDock')).toBeHidden();
  const image = trash.locator('img');
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && /trash1\.png$/.test(new URL(img.src).pathname))).toBe(true);
  const bounds = async () => trash.evaluate(icon => {
    const b=icon.getBoundingClientRect(), a=document.querySelector('#desktopArea').getBoundingClientRect();
    const grid=document.querySelector('#iconGrid');
    const overlap=[...document.querySelectorAll('#iconGrid .icon:not([data-app-id="trash"])')].some(el=>{
      const r=el.getBoundingClientRect(); return r.width&&r.height&&b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top;
    });
    return {inside:b.left>=a.left&&b.top>=a.top&&b.right<=a.right+.5&&b.bottom<=a.bottom+.5,
      lowerRight:b.left>a.left+a.width*.65&&b.top>a.top+a.height*.55, overlap,
      icon:{left:b.left,top:b.top,right:b.right,bottom:b.bottom},
      area:{left:a.left,top:a.top,right:a.right,bottom:a.bottom,width:a.width,height:a.height},
      grid:{width:grid.clientWidth,height:grid.clientHeight,
        layoutWidth:grid.dataset.layoutViewportWidth,layoutHeight:grid.dataset.layoutViewportHeight,
        left:icon.style.left,top:icon.style.top}};
  });
  const initialBounds=await bounds();
  expect(initialBounds.inside&&initialBounds.lowerRight&&!initialBounds.overlap, JSON.stringify(initialBounds)).toBe(true);
  const savedTrashPositions=await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissos'));
  const waitForDesktopProjection=()=>expect.poll(async () => page.locator('#iconGrid').evaluate(grid => {
    const area=document.querySelector('#desktopArea').getBoundingClientRect();
    return grid.dataset.layoutViewportWidth === String(Math.round(area.width))
      && grid.dataset.layoutViewportHeight === String(Math.round(area.height));
  })).toBe(true);
  await page.setViewportSize({ width:900, height:650 });
  await waitForDesktopProjection();
  const resizedBounds=await bounds();
  expect(resizedBounds.inside&&!resizedBounds.overlap, JSON.stringify(resizedBounds)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissos'))).toBe(savedTrashPositions);
  await page.setViewportSize({ width:1280, height:800 });
  await waitForDesktopProjection();
  const restoredBounds=await bounds();
  expect(restoredBounds.inside&&restoredBounds.lowerRight&&!restoredBounds.overlap, JSON.stringify(restoredBounds)).toBe(true);
  expect(restoredBounds.icon.left).toBe(initialBounds.icon.left);
  expect(restoredBounds.icon.top).toBe(initialBounds.icon.top);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissos'))).toBe(savedTrashPositions);
  await page.setViewportSize({ width:900, height:650 });
  await waitForDesktopProjection();
  await page.setViewportSize({ width:1280, height:800 });
  await waitForDesktopProjection();

  const folder = await createVfsRecoveryFolder(page);
  const file = await createVfsRecoveryText(page, 'Platinum Trash fixture content.');
  await moveDesktopVfsItemToTrashByDrag(page, file);
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && /trash2\.png$/.test(new URL(img.src).pathname))).toBe(true);
  await moveDesktopVfsItemToTrashByDrag(page, folder);
  let saved = await readVfsRecoveryState(page);
  expect(saved.trash).toEqual(expect.arrayContaining([file,folder]));
  expect(saved.fs.items[file]).toMatchObject({id:file,parentId:null,content:'Platinum Trash fixture content.'});
  expect(saved.fs.items[folder]).toMatchObject({id:folder,parentId:null});
  await trash.dblclick();
  const seeker=page.locator('#windows > #win_seeker');
  await expect(seeker).toBeVisible();
  await restoreVfsSeekerTrashItem(page,seeker,file);
  await restoreVfsSeekerTrashItem(page,seeker,folder);
  saved=await readVfsRecoveryState(page);
  expect(saved.trash).not.toContain(file);
  expect(saved.trash).not.toContain(folder);
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && /trash1\.png$/.test(new URL(img.src).pathname))).toBe(true);

  await seeker.locator('[data-action="close"]').click();
  await expect(seeker).toHaveCount(0);
  const discarded = await createVfsRecoveryText(page, 'Platinum Trash empty action fixture.');
  await moveDesktopVfsItemToTrashByDrag(page, discarded);
  await trash.dblclick();
  const empty = seeker.locator('[data-seeker-trash-empty="1"]');
  await expect(empty).toBeEnabled();
  await empty.click();
  await expect.poll(async () => {
    const current = await readVfsRecoveryState(page);
    return !current.trash.includes(discarded) && !current.fs.items[discarded];
  }).toBe(true);
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && /trash1\.png$/.test(new URL(img.src).pathname))).toBe(true);
});

test('Bliss98 restores a saved TXT from Trash after reload with its ID, location, and content', async ({ page }) => {
  test.setTimeout(120_000);
  await enterVfsRecoverySession(page);
  const content = 'Phase 07 standalone recovery content.';
  const fileId = await createVfsRecoveryText(page, content);
  const fileName = (await readVfsRecoveryState(page)).fs.items[fileId].name;
  await moveDesktopVfsItemToTrash(page, fileId);
  const seeker = await openVfsRecoverySeeker(page);

  let saved = await readVfsRecoveryState(page);
  expect(saved.trash).toContain(fileId);
  expect(saved.fs.items[fileId]).toMatchObject({ id: fileId, name: fileName, parentId: null, content });

  await enterVfsRecoverySession(page, { reload: true });
  const restoredSeeker = await openVfsRecoverySeeker(page);
  await restoreVfsSeekerTrashItem(page, restoredSeeker, fileId);

  saved = await readVfsRecoveryState(page);
  expect(saved.trash).not.toContain(fileId);
  expect(saved.fs.items[fileId]).toMatchObject({ id: fileId, name: fileName, parentId: null, content });
  await expect(page.locator('#iconGrid .icon[data-app-id="' + fileId + '"]')).toBeVisible();

  await restoredSeeker.locator('[data-seeker-open="desktop"]').click();
  const restoredFileRow = restoredSeeker.locator('[data-seeker-item="fs:' + fileId + '"]');
  await expect(restoredFileRow).toBeVisible();
  await restoredFileRow.dblclick();
  const fileWindow = page.locator('#windows').locator('[id="win_txt_' + fileId + '"]');
  await expect(fileWindow).toBeVisible();
  await expect(fileWindow.locator('[data-txt-editor="1"]')).toHaveValue(content);
});

test('Bliss98 restores a trashed folder and its three TXT children after reload', async ({ page }) => {
  test.setTimeout(120_000);
  await enterVfsRecoverySession(page);
  const folderId = await createVfsRecoveryFolder(page);
  const folderName = (await readVfsRecoveryState(page)).fs.items[folderId].name;
  const files = [
    { content: 'Recovery document one.' },
    { content: 'Recovery document two.' },
    { content: 'Recovery document three.' },
  ];
  for (const file of files) file.id = await createVfsRecoveryText(page, file.content);

  for (const file of files) {
    await moveDesktopVfsItemToFolder(page, file.id, folderId);
  }

  let saved = await readVfsRecoveryState(page);
  for (const file of files) {
    expect(saved.fs.items[file.id]).toMatchObject({ id: file.id, parentId: folderId, content: file.content });
  }
  const seeker = await openVfsRecoverySeeker(page);
  const desktopFolderRow = seeker.locator('[data-seeker-item="fs:' + folderId + '"]');
  await expect(desktopFolderRow).toBeVisible();
  await desktopFolderRow.dblclick();
  await expect(seeker.locator('[data-seeker-location-name="1"]')).toHaveText(folderName);
  for (const file of files) await expect(seeker.locator('[data-seeker-item="fs:' + file.id + '"]')).toBeVisible();
  await seeker.locator('[data-action="close"]').click();
  await expect(seeker).toHaveCount(0);
  await moveDesktopVfsItemToTrash(page, folderId);
  saved = await readVfsRecoveryState(page);
  expect(saved.trash).toContain(folderId);
  expect(saved.fs.items[folderId]).toMatchObject({ id: folderId, name: folderName, parentId: null });
  for (const file of files) {
    expect(saved.fs.items[file.id]).toMatchObject({ id: file.id, parentId: folderId, content: file.content });
  }

  await enterVfsRecoverySession(page, { reload: true });
  const restoredSeeker = await openVfsRecoverySeeker(page);
  await restoreVfsSeekerTrashItem(page, restoredSeeker, folderId);

  saved = await readVfsRecoveryState(page);
  expect(saved.trash).not.toContain(folderId);
  expect(saved.fs.items[folderId]).toMatchObject({ id: folderId, name: folderName, parentId: null });
  expect(Object.values(saved.fs.items).filter(item => item.parentId === folderId).map(item => item.id).sort())
    .toEqual(files.map(file => file.id).sort());
  for (const file of files) {
    expect(saved.fs.items[file.id]).toMatchObject({ id: file.id, parentId: folderId, content: file.content });
  }

  await restoredSeeker.locator('[data-seeker-open="desktop"]').click();
  await restoredSeeker.locator('[data-seeker-item="fs:' + folderId + '"]').dblclick();
  await expect(restoredSeeker.locator('[data-seeker-location-name="1"]')).toHaveText(folderName);
  for (const file of files) {
    const row = restoredSeeker.locator('[data-seeker-item="fs:' + file.id + '"]');
    await expect(row).toBeVisible();
    await row.dblclick();
    const fileWindow = page.locator('#windows').locator('[id="win_txt_' + file.id + '"]');
    await expect(fileWindow).toBeVisible();
    await expect(fileWindow.locator('[data-txt-editor="1"]')).toHaveValue(file.content);
    await fileWindow.locator('[data-action="close"]').click();
    await expect(fileWindow).toHaveCount(0);
  }
});

test('Media Player visible labels initialize and update in both languages across all systems', async ({ browser, baseURL }) => {
  test.setTimeout(90000);
  const systems = [
    { id:'bliss98', label:'Bliss98' },
    { id:'blissos', label:'Bliss Platinum' },
    { id:'blissaqua', label:'Bliss X' },
  ];
  const expected = {
    en:{ search:['Search', 'Browse'], source:'Source', sources:['Library', 'Podcasts', 'Party Shuffle', 'Radio', 'Music Store', 'Recently Played', 'Top 25 Most Played'], columns:['Name', 'Time', 'Artist', 'Album'] },
    pt:{ search:['Buscar', 'Procurar'], source:'Fonte', sources:['Biblioteca', 'Podcasts', 'Reprodução aleatória', 'Rádio', 'Loja de músicas', 'Reproduzidas recentemente', '25 mais tocadas'], columns:['Nome', 'Tempo', 'Artista', 'Álbum'] },
  };
  const assertLabels = async (player, language) => {
    const labels = expected[language];
    await expect(player.locator('.mp-search-labels span')).toHaveText(labels.search);
    await expect(player.locator('#mpSearch')).toHaveAttribute('placeholder', labels.search[0]);
    await expect(player.locator('.mp-source-head')).toHaveText(labels.source);
    await expect(player.locator('.mp-source-item span:last-child')).toHaveText(labels.sources);
    for(const [index, text] of labels.columns.entries()) await expect(player.locator('.mp-track-head span').nth(index === 0 ? 0 : index + 1)).toHaveText(text);
  };
  const openLanguageSettings = async (page, settings, themeId) => {
    if(themeId === 'bliss98'){
      await page.locator('#startBtn').click();
      const row = page.locator('#startMenu [data-start-main="settings"]');
      await row.locator('.start-sub-trigger').click();
      await row.locator('[data-start-settings-tab="language"]').click();
    } else {
      await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
      const appleMenu = page.locator('#blissosAppleMenu');
      await appleMenu.locator('.has-submenu').hover();
      await appleMenu.locator('[data-blissos-settings-tab="language"]').click();
    }
    await expect(settings).toBeVisible();
  };

  for(const system of systems){
    for(const startupLanguage of ['en', 'pt']){
      const context = await browser.newContext({ viewport:{ width:1280, height:800 } });
      try{
        await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
        await context.routeWebSocket('**/*', socket => socket.close());
        const page = await context.newPage();
        await page.goto('/');
        const login = await startInstalledSession(page, { system:system.id, language:startupLanguage, displayName:'Disposable MP Language Test' });
        const player = page.locator('#windows > #win_mediaplayer');
        if(!await player.isVisible()) await page.locator('#iconGrid .icon[data-app-id="mediaplayer"]').click();
        await expect(player).toBeVisible();
        await assertLabels(player, startupLanguage);

        if(startupLanguage === 'en'){
          const settings = page.locator('#windows > #win_settings');
          await openLanguageSettings(page, settings, system.id);
          await settings.locator('[data-set-lang="pt"]').click();
          await assertLabels(player, 'pt');
          await openLanguageSettings(page, settings, system.id);
          await settings.locator('[data-set-lang="en"]').click();
          await assertLabels(player, 'en');
        }
      }finally{
        await context.close();
      }
    }
  }
});


test('Settings preserve per-system choices across switching and reload', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width:1280, height:800 });
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissaqua', dark:false, language:'en', displayName:'Disposable Settings Profile Test' });
  const settings = page.locator('#windows > #win_settings');
  await page.locator('#blissosDock [data-dock-win-id="settings"]').click();
  await expect(settings).toBeVisible();
  test.setTimeout(90000);
  const openSection = async id => {
    const tile = settings.locator(`[data-settings-open="${id}"]`);
    if(await tile.isVisible()){
      await tile.click();
      return;
    }
    const tab = settings.locator(`.settings-tabs [data-tab="${id}"]`);
    if(await tab.isVisible()){
      await tab.click();
      return;
    }
    const back = settings.locator('[data-settings-nav="back"]');
    if(await back.isVisible()){
      await back.click();
      await expect(tile).toBeVisible();
      await tile.click();
      return;
    }
    const showAll = settings.locator('[data-settings-show-all="1"]');
    if(await showAll.isVisible()){
      await showAll.click();
      await tile.click();
      return;
    }
    throw new Error(`Settings section is unavailable: ${id}`);
  };
  const chooseSystem = async id => {
    await openSection('system');
    await settings.locator(`#settingsOsTheme [data-set-os-theme="${id}"]`).click();
  };
  const readProfiles = () => page.evaluate(() => JSON.parse(localStorage.getItem('bliss98_os_profiles') || '{}'));

  await openSection('language');
  await settings.locator('[data-set-lang="pt"]').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('bliss98_lang'))).toBe('pt');
  await openSection('appearance');
  const aquaDarkMode = settings.locator('[data-toggle-blissos-darkmode]');
  await aquaDarkMode.check();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  await settings.locator('[data-set-wallpaper="galaxy-blue"]').click();
  await expect(settings.locator('[data-set-wallpaper="galaxy-blue"]')).toHaveAttribute('aria-pressed', 'true');
  await openSection('dock');
  const aquaDockSize = settings.locator('#settingsDockSize');
  await aquaDockSize.focus();
  await page.keyboard.press('End');
  await expect(aquaDockSize).toHaveValue('100');
  await page.setViewportSize({ width:720, height:650 });
  await expect(aquaDockSize).toHaveValue('100');
  let profiles = await readProfiles();
  expect(profiles.blissaqua).toMatchObject({ blissosDarkMode:true, wallpaper:'galaxy-blue', dockSize:100 });
  await page.setViewportSize({ width:1280, height:800 });

  await chooseSystem('blissos');
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'classic');
  await openSection('appearance');
  const platinumDarkMode = settings.locator('[data-toggle-blissos-darkmode]');
  await expect(platinumDarkMode).not.toBeChecked();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'classic');
  profiles = await readProfiles();
  expect(profiles.blissos.wallpaper).toBe('bigcat');
  await openSection('dock');
  const platinumDockSize = settings.locator('#settingsDockSize');
  await expect(platinumDockSize).toHaveValue('58');
  await platinumDockSize.focus();
  await page.keyboard.press('End');
  await expect(platinumDockSize).toHaveValue('100');
  profiles = await readProfiles();
  expect(profiles.blissos.dockSize).toBe(100);
  expect(profiles.blissaqua).toMatchObject({ blissosDarkMode:true, wallpaper:'galaxy-blue', dockSize:100 });

  await chooseSystem('bliss98');
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'bliss98');
  await openSection('appearance');
  await expect(page.locator('body')).not.toHaveClass(/\bdark\b/);
  profiles = await readProfiles();
  expect(profiles.bliss98).toMatchObject({ wallpaper:'classic', darkMode:false });
  const bliss98DarkMode = settings.locator('[data-set-darkmode="on"]');
  await bliss98DarkMode.click();
  await expect(page.locator('body')).toHaveClass(/\bdark\b/);
  profiles = await readProfiles();
  expect(profiles.bliss98.darkMode).toBe(true);
  expect(profiles.blissaqua).toMatchObject({ blissosDarkMode:true, wallpaper:'galaxy-blue', dockSize:100 });

  await chooseSystem('blissaqua');
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  await openSection('appearance');
  await expect(settings.locator('[data-toggle-blissos-darkmode]')).toBeChecked();
  await expect(settings.locator('[data-set-wallpaper="galaxy-blue"]')).toHaveAttribute('aria-pressed', 'true');
  await openSection('dock');
  await expect(settings.locator('#settingsDockSize')).toHaveValue('100');
  profiles = await readProfiles();
  expect(profiles.bliss98.darkMode).toBe(true);
  expect(profiles.blissos.dockSize).toBe(100);
  expect(profiles.blissaqua).toMatchObject({ blissosDarkMode:true, wallpaper:'galaxy-blue', dockSize:100 });

  await page.reload();
  const relaunchedLogin = page.locator('#systemLogin');
  await expect(relaunchedLogin).toBeVisible();
  await expect(relaunchedLogin).toHaveAttribute('data-system', 'blissaqua');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('bliss98_lang'))).toBe('pt');
  await page.locator('#systemLoginEnterX').click();
  await expect(relaunchedLogin).toHaveClass(/hidden/);
  await page.locator('#blissosDock [data-dock-win-id="settings"]').click();
  await expect(settings).toBeVisible();
  await openSection('appearance');
  await expect(settings.locator('[data-toggle-blissos-darkmode]')).toBeChecked();
  await expect(settings.locator('[data-set-wallpaper="galaxy-blue"]')).toHaveAttribute('aria-pressed', 'true');
  await openSection('dock');
  await expect(settings.locator('#settingsDockSize')).toHaveValue('100');
});

test('Platinum R4 applies shared frame shadow and stripe refinements while preserving tokens', async ({ page }) => {
  for (const dark of [false, true]) {
    await page.goto('/');
    const login = await startInstalledSession(page, { system:'blissos', dark, displayName:'Disposable Platinum R3' });
    const open = async id => {
      if (id === 'seeker') {
        await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
        await page.locator('#blissosAppleMenu [data-blissos-open-app="seeker"]').click();
      } else {
        const icon = page.locator(`#desktopArea .icon[data-app-id="${id}"]`);
        await expect(icon).toBeVisible();
        await icon.dblclick();
      }
      const window = page.locator(`#win_${id}`);
      await expect(window).toBeVisible();
      await expect(window).not.toHaveClass(/\banim-open\b/);
      return window;
    };
    const settings = await open('settings');
    const inactiveColor = dark ? 'rgb(72, 75, 80)' : 'rgb(204, 204, 204)';
    const activeColor = dark ? 'rgb(83, 86, 91)' : 'rgb(195, 196, 197)';
    await expect(settings.locator(':scope > .frame > .statusbar')).toBeHidden();
    await expect(settings.locator(':scope > .frame > .content')).toHaveCSS('background-color', dark ? 'rgb(48, 50, 55)' : 'rgb(238, 238, 238)');
    const settingsChrome = settings.locator(':scope > .frame > .titlebar');
    await expect(settingsChrome).toHaveCSS('background-color', activeColor);
    const firstPass = await settings.evaluate(window => {
      const frame = window.querySelector(':scope > .frame');
      const bar = window.querySelector(':scope > .frame > .titlebar');
      const control = bar.querySelector('[data-action="close"]');
      const before = getComputedStyle(bar, '::before');
      const after = getComputedStyle(bar, '::after');
      const frameShadow = getComputedStyle(frame).boxShadow;
      return {
        opacity:getComputedStyle(control).opacity,
        frameShadow,
        frameOutline:getComputedStyle(window).getPropertyValue('--platinum-frame-outline').trim(),
        contentOutline:getComputedStyle(frame.querySelector(':scope > .content')).outlineWidth,
        hardShadowOffset:getComputedStyle(window).getPropertyValue('--platinum-hard-shadow-offset').trim(),
        stripe:[before.height, before.backgroundImage, after.height, after.backgroundImage, parseFloat(before.left)-parseFloat(after.left), before.width, after.width],
      };
    });
    expect(firstPass.opacity).toBe('0.7');
    expect(firstPass.frameOutline).toBe('2px');
    expect(firstPass.contentOutline).toBe('2px');
    expect(firstPass.hardShadowOffset).toBe('2px');
    expect(firstPass.frameShadow).toContain('2px 2px 0px 2px');
    expect(firstPass.frameShadow).not.toMatch(/\b[2-9]px\s+[2-9]px\s+[1-9]\d*px/);
    expect(firstPass.stripe[0]).toBe('14px');
    expect(firstPass.stripe[2]).toBe('14px');
    expect(firstPass.stripe[1]).toContain('repeating-linear-gradient');
    expect(firstPass.stripe[3]).toContain('repeating-linear-gradient');
    expect(firstPass.stripe[4]).toBe(1);
    expect(parseFloat(firstPass.stripe[5])).toBeGreaterThan(0);
    expect(parseFloat(firstPass.stripe[6])).toBeGreaterThan(0);
    const activeClose = settings.locator('[data-action="close"]');
    await activeClose.hover();
    await expect(activeClose).toHaveCSS('opacity', '0.78');
    await activeClose.focus();
    await expect(activeClose).toHaveCSS('outline-style', 'solid');
    await page.mouse.move(0, 0);

    const seeker = await open('seeker');
    await expect(settings).toHaveAttribute('data-active', '0');
    await expect(seeker).toHaveAttribute('data-active', '1');
    await expect(settingsChrome).toHaveCSS('background-color', inactiveColor);
    await expect(settings.locator('[data-action="close"]')).toHaveCSS('opacity', '0.59');
    await expect(settings.locator(':scope > .frame > .statusbar')).toBeHidden();
    await page.reload();
  }
});

test('Bliss X Game Center states remain intact and iCal Leather controls follow the same depth pattern', async ({ page, context, baseURL }) => {
  markS51DiagnosticStep(page, 'block external traffic and start Bliss X light login');
  await blockExternalTraffic(context, baseURL);
  const enter = async (theme, dark = false) => {
    markS51DiagnosticStep(page, `login ${theme} ${dark ? 'dark' : 'light'}`);
    await page.goto('/');
    const login = await startInstalledSession(page, { system:theme === 'Bliss X' ? 'blissaqua' : theme === 'Bliss Platinum' ? 'blissos' : 'bliss98', dark, displayName:'Disposable Material Controls' });
    for (const id of ['mediaplayer', 'music']) {
      markS51DiagnosticStep(page, `close automatically opened ${id} before iCal`);
      const auto = page.locator(`#win_${id}`);
      if (await auto.count()) {
        if (await page.locator('body').getAttribute('data-theme') === 'bliss98') {
          await page.locator(`#taskButtons [data-task-id="${id}"]`).click();
        } else {
          await openAppFromBlissOSMenu(page, id);
        }
        await expect(auto).toBeVisible();
        await auto.locator('[data-action="close"]:visible').last().click();
        await expect(auto).toBeHidden();
      }
    }
    const icon = page.locator('#desktopArea .icon[data-app-id="ical"]');
    markS51DiagnosticStep(page, 'open iCal from desktop icon');
    await expect(icon).toBeVisible();
    await icon.dblclick();
    const window = page.locator('#win_ical');
    await expect(window).toBeVisible();
    await expect(window).not.toHaveClass(/\banim-open\b/);
    return window;
  };
  const capture = async (locator, filename) => {
    if (!process.env.BLISS_CAPTURE_DIR) return;
    const fs = await import('node:fs');
    const path = await import('node:path');
    fs.mkdirSync(process.env.BLISS_CAPTURE_DIR, { recursive:true });
    await locator.screenshot({ path:path.join(process.env.BLISS_CAPTURE_DIR, filename) });
  };
  const styleOf = node => {
    const style = getComputedStyle(node);
    return {
      background:style.backgroundColor,
      image:style.backgroundImage,
      border:style.border,
      shadow:style.boxShadow,
      textShadow:style.textShadow,
      color:style.color,
      before:getComputedStyle(node, '::before').content,
      after:getComputedStyle(node, '::after').content,
    };
  };

  const window = await enter('Bliss X');
  markS51DiagnosticStep(page, 'open Game Center through system UI');
  const gameCenter = await openGameCenterFromSystemUI(page);
  const homeTab = gameCenter.locator('.games-nav-tab[data-games-page="home"]');
  const allGamesTab = gameCenter.locator('.games-nav-tab[data-games-page="all-games"]');
  await expect(homeTab).toHaveAttribute('aria-selected', 'true');
  await expect(allGamesTab).toHaveAttribute('aria-selected', 'false');
  const gameCenterNormal = await allGamesTab.evaluate(styleOf);
  const gameCenterSelected = await homeTab.evaluate(styleOf);
  expect(gameCenterNormal.background).toBe('rgba(0, 0, 0, 0)');
  expect(gameCenterNormal.shadow).toBe('none');
  expect(gameCenterNormal.textShadow).toBe('rgba(30, 14, 5, 0.76) 0px 1px 2px');
  expect(gameCenterSelected.background).toBe('rgba(34, 17, 7, 0.36)');
  expect(gameCenterSelected.shadow).toContain('0px 2px 4px 0px inset');
  expect(gameCenterSelected.shadow).toContain('0px 1px 0px 0px inset');
  markS51DiagnosticStep(page, 'Game Center tab hover and pressed states');
  await allGamesTab.hover();
  await expect.poll(() => allGamesTab.evaluate(node => getComputedStyle(node).backgroundColor))
    .toBe('rgba(255, 245, 222, 0.13)');
  expect(await allGamesTab.evaluate(node => getComputedStyle(node).boxShadow)).toBe('none');
  await page.mouse.down();
  await expect(allGamesTab).toHaveAttribute('aria-selected', 'false');
  await expect.poll(() => allGamesTab.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('0px 2px 5px 0px inset');
  const gameCenterPressed = await allGamesTab.evaluate(styleOf);
  expect(gameCenterPressed.shadow).not.toBe(gameCenterSelected.shadow);
  await page.mouse.up();
  await expect(allGamesTab).toHaveAttribute('aria-selected', 'true');
  await page.mouse.move(0, 0);
  await expect.poll(() => allGamesTab.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('0px 2px 4px 0px inset');
  await capture(gameCenter.locator('.games-toolbar'), 'game-center-bliss-x-light-normal-selected.png');
  const gamesSearch = gameCenter.locator('.games-search input');
  await expect(gamesSearch).toBeVisible();
  const gameCenterGroup = await gameCenter.locator('.games-segment-control').evaluate(node => {
    const style = getComputedStyle(node);
    return { border:style.border, shadow:style.boxShadow };
  });
  expect(gameCenterGroup.shadow).toContain('inset');
  markS51DiagnosticStep(page, 'close Game Center and inspect iCal');
  await gameCenter.locator('.title-controls [data-action="close"]').click();
  await expect(gameCenter).toHaveCount(0);
  await expect(window).toBeVisible();

  const header = window.locator('.ical-header');
  const controls = window.locator('.ical-toolbar');
  await expect.poll(() => header.evaluate(node => getComputedStyle(node).backgroundImage)).toContain('ical.png');
  const textureUrl = await header.evaluate(node => {
    const match = getComputedStyle(node).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
    return match ? new URL(match[1], document.baseURI).href : null;
  });
  expect(textureUrl).toContain('/assets/apps/ical/textures/ical.png');
  markS51DiagnosticStep(page, 'decode local iCal texture');
  const texture = await page.evaluate(async url => {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      return { width:image.naturalWidth, height:image.naturalHeight };
    } catch {
      return null;
    }
  }, textureUrl);
  expect(texture).not.toBeNull();
  expect(texture.width).toBeGreaterThan(0);
  const search = controls.locator('.ical-search');
  await expect(search).toBeVisible();
  const searchImage = await search.evaluate(node => getComputedStyle(node).backgroundImage);
  expect(searchImage).toContain('linear-gradient');
  expect(searchImage).toContain('rgb(255, 255, 255)');
  const month = window.locator('[data-ical-view="month"]');
  const day = window.locator('[data-ical-view="day"]');
  await expect(day).toHaveAttribute('aria-selected', 'true');
  await expect(month).toHaveAttribute('aria-selected', 'false');
  await page.mouse.move(0, 0);
  const normalMaterial = await month.evaluate(styleOf);
  expect(normalMaterial.background).toBe('rgba(0, 0, 0, 0)');
  expect(normalMaterial.shadow).toBe('none');
  expect(normalMaterial.image).toContain('linear-gradient');
  const groupShadow = await window.locator('.ical-segment').evaluate(node => getComputedStyle(node).boxShadow);
  expect(groupShadow).toContain('inset');
  await capture(controls, 'ical-bliss-x-light-controls-normal-selected.png');

  markS51DiagnosticStep(page, 'iCal month hover, pressed, and selection states');
  await month.hover();
  await expect.poll(() => month.evaluate(node => getComputedStyle(node).backgroundImage))
    .toContain('rgba(255, 244, 219, 0.13)');
  const hoverMaterial = await month.evaluate(styleOf);
  expect(hoverMaterial.shadow).toBe('none');
  expect(hoverMaterial.image).not.toBe(normalMaterial.image);
  await page.mouse.down();
  await expect(month).toHaveAttribute('aria-selected', 'false');
  await expect.poll(() => month.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('0px 2px 5px 0px inset');
  const pressedMaterial = await month.evaluate(styleOf);
  expect(pressedMaterial.shadow).not.toBe(normalMaterial.shadow);
  expect(pressedMaterial.image).not.toBe(hoverMaterial.image);
  await page.mouse.up();
  await expect(month).toHaveAttribute('aria-selected', 'true');
  await expect(month).toHaveClass(/is-selected/);
  await expect.poll(() => month.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('rgba(43, 26, 10, 0.48)');
  await expect.poll(() => month.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('0px 2px 4px 0px inset');
  await expect(window.locator('[data-ical-date-caption]')).not.toBeEmpty();
  const selectedMaterial = await month.evaluate(styleOf);
  expect(selectedMaterial.background).toBe('rgba(0, 0, 0, 0)');
  expect(selectedMaterial.image).toContain('rgba(65, 39, 16, 0.36)');
  expect(selectedMaterial.image).not.toBe(normalMaterial.image);
  expect(selectedMaterial.shadow).toContain('0px 2px 4px 0px inset');
  expect(selectedMaterial.shadow).toContain('0px 1px 0px 0px inset');
  expect(selectedMaterial.shadow).toContain('rgba(255, 238, 205, 0.22)');
  expect(selectedMaterial.shadow).not.toBe(pressedMaterial.shadow);
  expect(await window.locator('.ical-segment').evaluate(node => getComputedStyle(node).boxShadow)).toBe(groupShadow);
  expect(await window.locator('[data-ical-view]:not([data-ical-view="month"])').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-selected')))).toEqual(['false', 'false', 'false']);
  expect(selectedMaterial.border).toBe(normalMaterial.border);
  await window.locator('[data-ical-action="next"]').click();
  await expect(window.locator('[data-ical-date-caption]')).not.toBeEmpty();
  await capture(controls, 'ical-bliss-x-light-controls-selected.png');

  markS51DiagnosticStep(page, 'reopen iCal in Bliss X dark mode');
  const darkWindow = await enter('Bliss X', true);
  await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', 'dark');
  const darkHeader = darkWindow.locator('.ical-header');
  await expect.poll(() => darkHeader.evaluate(node => getComputedStyle(node).backgroundImage)).toContain('ical.png');
  const darkSearch = darkWindow.locator('.ical-search');
  await expect(darkSearch).toBeVisible();
  const darkSearchImage = await darkSearch.evaluate(node => getComputedStyle(node).backgroundImage);
  expect(darkSearchImage).toContain('linear-gradient');
  expect(darkSearchImage).toContain('rgb(255, 255, 255)');
  const darkMonth = darkWindow.locator('[data-ical-view="month"]');
  const darkDay = darkWindow.locator('[data-ical-view="day"]');
  await expect(darkMonth).toHaveAttribute('aria-selected', 'true');
  await darkDay.click();
  await expect(darkDay).toHaveAttribute('aria-selected', 'true');
  await expect(darkMonth).toHaveAttribute('aria-selected', 'false');
  await page.mouse.move(0, 0);
  await expect.poll(() => darkMonth.evaluate(node => getComputedStyle(node).boxShadow)).toBe('none');
  const darkNormal = await darkMonth.evaluate(styleOf);
  expect(darkNormal.background).toBe('rgba(0, 0, 0, 0)');
  expect(darkNormal.shadow).toBe('none');
  expect(darkNormal.image).toContain('linear-gradient');
  await capture(darkWindow.locator('.ical-toolbar'), 'ical-bliss-x-dark-controls-normal-selected.png');

  await darkMonth.hover();
  await expect.poll(() => darkMonth.evaluate(node => getComputedStyle(node).backgroundImage))
    .toContain('rgba(255, 238, 211, 0.14)');
  const darkHover = await darkMonth.evaluate(styleOf);
  expect(darkHover.shadow).toBe('none');
  expect(darkHover.image).not.toBe(darkNormal.image);
  await page.mouse.down();
  await expect(darkMonth).toHaveAttribute('aria-selected', 'false');
  await expect.poll(() => darkMonth.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('0px 2px 5px 0px inset');
  const darkPressed = await darkMonth.evaluate(styleOf);
  expect(darkPressed.shadow).not.toBe(darkNormal.shadow);
  expect(darkPressed.image).not.toBe(darkHover.image);
  await page.mouse.up();
  await expect(darkMonth).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => darkMonth.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('rgba(20, 13, 8, 0.58)');
  await expect.poll(() => darkMonth.evaluate(node => getComputedStyle(node).boxShadow))
    .toContain('0px 2px 4px 0px inset');
  const darkSelected = await darkMonth.evaluate(styleOf);
  expect(darkSelected.image).toContain('rgba(35, 22, 13, 0.34)');
  expect(darkSelected.image).not.toBe(darkNormal.image);
  expect(darkSelected.shadow).toContain('0px 2px 4px 0px inset');
  expect(darkSelected.shadow).toContain('0px 1px 0px 0px inset');
  expect(darkSelected.shadow).toContain('rgba(255, 231, 200, 0.16)');
  expect(darkSelected.shadow).not.toBe(darkPressed.shadow);
  await darkWindow.locator('[data-ical-action="next"]').click();
  await expect(darkWindow.locator('[data-ical-date-caption]')).not.toBeEmpty();
  await capture(darkWindow.locator('.ical-toolbar'), 'ical-bliss-x-dark-controls-selected.png');

  for (const theme of ['Bliss Platinum', 'Bliss98']) {
    const legacy = await enter(theme);
    const legacyHeader = await legacy.locator('.ical-header').evaluate(node => getComputedStyle(node).backgroundImage);
    expect(legacyHeader).not.toContain('ical.png');
    await page.reload();
  }
});

test('Poetry icons and Media Player session survive live system theme changes', async ({ page, context, baseURL }) => {
  markS51DiagnosticStep(page, 'login to Platinum');
  await blockExternalTraffic(context, baseURL);
  await page.setViewportSize({ width:2500, height:1400 });
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissos', dark:false, language:'en', displayName:'Disposable Theme Cycle' });

  markS51DiagnosticStep(page, 'close auto-opened media windows');
  for (const id of ['mediaplayer', 'music']) {
    const auto = page.locator(`#win_${id}`);
    if (await auto.isVisible().catch(() => false)) {
      await auto.locator('.frame > .titlebar [data-action="close"]').click();
      await expect(auto).toHaveCount(0);
    }
  }
  const playerIcon = page.locator('#desktopArea .icon[data-app-id="mediaplayer"]');
  await expect(playerIcon).toBeVisible();
  markS51DiagnosticStep(page, 'open Media Player from desktop');
  await playerIcon.dblclick();
  const player = page.locator('#win_mediaplayer');
  await expect(player).toBeVisible();
  const samples = 48000 * 60;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(48000, 24);
  wav.writeUInt32LE(96000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples * 2, 40);
  markS51DiagnosticStep(page, 'load disposable audio fixture');
  await player.locator('#mpFileInput').setInputFiles({ name:'theme-cycle.wav', mimeType:'audio/wav', buffer:wav });
  await player.locator('[data-mp-pick]').last().click();
  const audio = player.locator('#mpAudio');
  await expect.poll(() => audio.evaluate(element => element.currentTime)).toBeGreaterThan(0.2);
  await player.locator('#mpVol').focus();
  await player.locator('#mpVol').press('ArrowRight');
  const playerNode = await player.elementHandle();
  const audioNode = await audio.elementHandle();
  await page.evaluate(element => { window.__themeCycleAudio = element; }, audioNode);
  const playlist = await player.locator('[data-mp-pick]').allTextContents();
  const before = await audio.evaluate(element => ({
    src:element.currentSrc, time:element.currentTime, volume:element.volume, paused:element.paused,
  }));
  const beforePlayerVolume = Number(await player.locator('#mpVol').inputValue());
  expect(before.paused).toBe(false);

  const poetryIcon = page.locator('#desktopArea .icon[data-app-id="poetry"]');
  await expect(poetryIcon).toBeVisible();
  markS51DiagnosticStep(page, 'open Poetry icon');
  await poetryIcon.dblclick();
  const poetry = page.locator('#win_poetry');
  await expect(poetry).toBeVisible();
  const poetryNode = await poetry.elementHandle();
  const imagePath = async () => poetry.locator('[data-poem-id] img').first().getAttribute('src');
  const platinumIcon = await imagePath();
  expect(platinumIcon).toContain('/blissos/icons/poetry2.png');
  const positionWindow = async (window, x, y) => {
    const before = await window.boundingBox();
    const titlebar = await window.locator('.frame > .titlebar').boundingBox();
    expect(before).not.toBeNull();
    expect(titlebar).not.toBeNull();
    const startX = titlebar.x + Math.min(150, titlebar.width - 20);
    const startY = titlebar.y + titlebar.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + x - before.x, startY + y - before.y, { steps:8 });
    await page.mouse.up();
    const after = await window.boundingBox();
    expect(after).not.toBeNull();
    expect(Math.abs(after.x - x)).toBeLessThan(8);
    expect(Math.abs(after.y - y)).toBeLessThan(8);
  };
  await positionWindow(poetry, 30, 110);
  await positionWindow(player, 1260, 110);
  const incidentalMusic = page.locator('#win_music');
  if (await incidentalMusic.isVisible().catch(() => false)) {
    await openAppFromBlissOSMenu(page, 'music');
    await incidentalMusic.locator('.frame > .titlebar [data-action="close"]').click();
    await expect(incidentalMusic).toHaveCount(0);
  }
  if (process.env.BLISS_CAPTURE_DIR) {
    const fs = await import('node:fs');
    const path = await import('node:path');
    fs.mkdirSync(process.env.BLISS_CAPTURE_DIR, { recursive:true });
    await page.screenshot({ path:path.join(process.env.BLISS_CAPTURE_DIR, 'platinum-media-player-and-poetry-r3.png') });
  }
  markS51DiagnosticStep(page, 'select poem and record session state');
  await poetry.locator('[data-poem-id]').first().click();
  const readingTitle = await poetry.locator('h2').innerText();
  const readingBody = await poetry.locator('.poem-body').innerText();

  const switchSystem = async (id, bodyTheme, blissosStyle) => {
    markS51DiagnosticStep(page, `switch live theme to ${id}`);
    const settingsIcon = page.locator('#desktopArea .icon[data-app-id="settings"]');
    await expect(settingsIcon).toBeVisible();
    await settingsIcon.dblclick();
    const settings = page.locator('#win_settings');
    await expect(settings).toBeVisible();
    const themePicker = settings.locator('#settingsOsTheme');
    if (!(await themePicker.isVisible())) {
      const systemTile = settings.locator('[data-settings-open="system"]');
      if (!(await systemTile.isVisible())) await settings.locator('[data-settings-show-all="1"]').click();
      await systemTile.click();
    }
    await themePicker.locator(`[data-set-os-theme="${id}"]`).click();
    await expect(page.locator('body')).toHaveAttribute('data-theme', bodyTheme);
    if (blissosStyle) await expect(page.locator('body')).toHaveAttribute('data-blissos-style', blissosStyle);
    await settings.locator('.frame > .titlebar [data-action="close"]').click();
    await expect(settings).toHaveCount(0);
    await expect(poetry).toBeVisible();
    await expect(poetry.locator('h2')).toHaveText(readingTitle);
    await expect(poetry.locator('.poem-body')).toHaveText(readingBody);
    expect(await poetry.evaluate((element, original) => element === original, poetryNode)).toBe(true);
    expect(await player.evaluate((element, original) => element === original, playerNode)).toBe(true);
    const media = await audio.evaluate((element, original) => ({
      same:element === original, src:element.currentSrc, time:element.currentTime,
      volume:element.volume, paused:element.paused,
    }), audioNode);
    const playerVolume = Number(await player.locator('#mpVol').inputValue());
    const masterMultiplier = await page.evaluate(() =>
      window.BlissPlatinumControlStrip?.getMasterMultiplier() ?? 1);
    expect(media.same).toBe(true);
    expect(media.src).toBe(before.src);
    expect(media.time).toBeGreaterThanOrEqual(before.time);
    expect(playerVolume).toBe(beforePlayerVolume);
    expect(media.volume).toBeCloseTo(playerVolume * masterMultiplier, 2);
    expect(media.paused).toBe(false);
    expect(await player.locator('[data-mp-pick]').allTextContents()).toEqual(playlist);
    await poetry.locator('[data-poetry-action="back"]').click();
    await expect.poll(imagePath).toContain(id === 'bliss98' ? '/bliss98/icons/poetry2.png'
      : id === 'blissaqua' ? '/aqua/icons/poetry2.png' : '/blissos/icons/poetry2.png');
    if (process.env.BLISS_CAPTURE_DIR) {
      const fs = await import('node:fs');
      const path = await import('node:path');
      fs.mkdirSync(process.env.BLISS_CAPTURE_DIR, { recursive:true });
      await poetry.screenshot({ path:path.join(process.env.BLISS_CAPTURE_DIR, `poetry-${id}-r3.png`) });
    }
    await poetry.locator('[data-poem-id]').first().click();
    await expect(poetry.locator('h2')).toHaveText(readingTitle);
    return media;
  };

  await switchSystem('blissaqua', 'blissos', 'aqua');
  await switchSystem('bliss98', 'bliss98');
  const finalMedia = await switchSystem('blissos', 'blissos', 'classic');
  expect(finalMedia.time).toBeGreaterThan(before.time);

  await poetry.locator('.frame > .titlebar [data-action="close"]').click();
  await expect(poetry).toHaveCount(0);
  const outerTitlebar = player.locator('.frame > .titlebar');
  await expect(outerTitlebar).toBeVisible();
  const start = await outerTitlebar.boundingBox();
  const playerBeforeDrag = await player.boundingBox();
  expect(start).not.toBeNull();
  expect(playerBeforeDrag).not.toBeNull();
  await page.mouse.move(start.x + 150, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + 230, start.y + start.height / 2 + 35, { steps:8 });
  await page.mouse.up();
  const moved = await player.boundingBox();
  expect(moved).not.toBeNull();
  expect(moved.x).toBeGreaterThan(playerBeforeDrag.x + 40);
  if (process.env.BLISS_CAPTURE_DIR) {
    const fs = await import('node:fs');
    const path = await import('node:path');
    fs.mkdirSync(process.env.BLISS_CAPTURE_DIR, { recursive:true });
    await player.screenshot({ path:path.join(process.env.BLISS_CAPTURE_DIR, 'media-player-platinum-r3.png') });
  }
});

test('Platinum iCal invalid dates use Universal Dialogs and preserve the event form', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = await startInstalledSession(page, { system:'blissos', dark:false, language:'en', displayName:'Dialog Fixture' });
  await openAppFromBlissOSMenu(page, 'ical');
  const ical = page.locator('#windows #win_ical');
  const dialog = page.locator('[data-ical-validation-error]');
  for (const [lang, name] of [['en', 'Error'], ['pt', 'Erro']]) {
    if (lang === 'pt') {
      await openSettingsTabFromBlissOSMenu(page, 'language');
      await page.locator('#win_settings [data-set-lang="pt"]').click();
      await openAppFromBlissOSMenu(page, 'ical');
    }
    await ical.locator('[data-ical-action="new"]').click();
    const form = ical.locator('[data-ical-event-form]');
    await form.locator('[name="title"]').fill('Fixture');
    await form.locator('[name="startDate"]').fill('2026-12-14');
    await form.locator('[name="endDate"]').fill('2026-12-13');
    const submit = form.locator('[type="submit"]');
    await submit.click();
    await expect(dialog).toHaveAccessibleName(name);
    await expect(dialog.getByRole('button', { name: 'OK' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(form.locator('[name="title"]')).toHaveValue('Fixture');
    await expect(submit).toBeFocused();
    if (lang === 'pt') {
      await submit.click();
      await expect(dialog).toBeVisible();
      await page.locator('#blissosAppMenu').click();
      const appMenu = page.locator('#blissosAppMenuDrop');
      await appMenu.locator('[data-blissos-appmenu-app="settings"]').click();
      const settings = page.locator('#windows #win_settings');
      await expect(settings).toBeVisible();
      await expect(settings).toHaveClass(/active/);
      await expect(dialog).toBeVisible();
      const dialogHandle = await dialog.elementHandle();
      const inactiveOwnerStack = await page.evaluate(() => ({
        dialog:Number.parseFloat(getComputedStyle(document.querySelector('[data-ical-validation-error]')).zIndex),
        dialogInline:document.querySelector('[data-ical-validation-error]').style.zIndex,
        settings:Number.parseFloat(getComputedStyle(document.querySelector('#win_settings')).zIndex),
        ownerZ:Number.parseFloat(getComputedStyle(document.querySelector('#win_ical')).zIndex),
      }));
      expect(inactiveOwnerStack.dialog, JSON.stringify(inactiveOwnerStack)).toBeLessThan(inactiveOwnerStack.settings);
      await expect(form.locator('[name="title"]')).toHaveValue('Fixture');
      await expect(form.locator('[name="startDate"]')).toHaveValue('2026-12-14');
      await expect(form.locator('[name="endDate"]')).toHaveValue('2026-12-13');
      await settings.getByRole('button', { name:'Idioma' }).click();
      await settings.locator('[data-set-lang="pt"]').click();
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((node, original) => node === original, dialogHandle)).toBe(true);
      await page.locator('#blissosAppMenu').click();
      await appMenu.locator('[data-blissos-appmenu-app="ical"]').click();
      await expect(ical).toBeVisible();
      await expect(dialog).toBeVisible();
      const icalStack = await page.evaluate(() => ({
        dialog:Number.parseFloat(getComputedStyle(document.querySelector('[data-ical-validation-error]')).zIndex),
        ical:Number.parseFloat(getComputedStyle(document.querySelector('#win_ical')).zIndex),
      }));
      expect(icalStack.dialog, JSON.stringify(icalStack)).toBeGreaterThan(icalStack.ical);
      await expect(form.locator('[name="title"]')).toHaveValue('Fixture');
      await expect(submit).toBeVisible();
      await dialog.getByRole('button', { name:'OK' }).click();
      await expect(dialog).toHaveCount(0);
    } else {
      await form.locator('[data-ical-close-modal]').last().click();
    }
  }
});
