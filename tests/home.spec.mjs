import { expect, test } from '@playwright/test';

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
    const login = page.locator('#login');
    await login.getByRole('button', { name:'Bliss Aqua', exact:true }).click();
    await login.getByLabel('Name:', { exact:true }).fill('Preference Test');
    await login.getByRole('button', { name:'Enter', exact:true }).click();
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
  await expect(page).toHaveTitle('BLISS 98');
  await expect(page.locator('#login')).toBeVisible();
});

test('Aqua Dock folder opens the same Seeker at its folder', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name:'Bliss Aqua', exact:true }).click();
  await login.getByLabel('Name:', { exact:true }).fill('Dock Folder Test');
  await login.getByRole('button', { name:'Enter', exact:true }).click();
  const mediaPlayer = page.locator('#windows > #win_mediaplayer');
  await expect(mediaPlayer).toBeVisible();
  await mediaPlayer.locator('.mp-app-titlebar .title-controls [data-action="min"]').click();
  await expect(mediaPlayer).toBeHidden();
  await page.locator('#desktopArea').click({ button:'right', position:{ x:100, y:100 } });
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
    const login = page.locator('#login');
    await login.getByRole('button', { name:'Bliss Aqua', exact:true }).click();
    await login.getByLabel('Name:', { exact:true }).fill('Layer Test');
    await login.getByRole('button', { name:'Enter', exact:true }).click();
    await page.locator('#blissosDock [data-ref-id="seeker"]').click();
    const seeker = page.locator('#windows > #win_seeker');
    await expect(seeker).toBeVisible();
    await seeker.evaluate(el => { el.style.left='180px'; el.style.top='0px'; el.style.width='1090px'; el.style.height='700px'; });
    const before = await seeker.boundingBox();
    await page.locator('#desktopArea').click({ button:'right', position:{ x:100, y:100 } });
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
    const login = page.locator('#login');
    await login.getByRole('button', { name:'Bliss Aqua', exact:true }).click();
    await login.getByLabel('Name:', { exact:true }).fill('Visible Rename Test');
    await login.getByRole('button', { name:'Enter', exact:true }).click();
    await page.locator('#desktopArea').click({ button:'right', position:{ x:100, y:100 } });
    await page.locator(`#ctxMenu [data-ctx-action="${action}"]`).click();
    const icon = page.locator(`#iconGrid .icon[data-item-type="${kind}"]`).last();
    await expect(icon.locator('.icon-rename-input')).toBeFocused();
  });
}

test('Bliss98 Start separates main actions and submenu arrows', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  await page.locator('#login').getByRole('button', { name:'Bliss98', exact:true }).click();
  await page.locator('#login').getByLabel('Name:', { exact:true }).fill('Start Test');
  await page.locator('#login').getByRole('button', { name:'Enter', exact:true }).click();
  const start = page.locator('#startMenu');
  const open = async () => { await page.locator('#startBtn').click(); await expect(start).toBeVisible(); };
  await open();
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
  await page.locator('#login').getByRole('button', { name:'Bliss98', exact:true }).click();
  await page.locator('#login').getByLabel('Name:', { exact:true }).fill('Submenu Test');
  await page.locator('#login').getByRole('button', { name:'Enter', exact:true }).click();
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
  await panel.locator('.start-sub-item').last().focus();
  expect(await panel.locator('.start-sub-item').last().evaluate(el => {
    const r=el.getBoundingClientRect(), p=el.parentElement.getBoundingClientRect();
    const hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    return r.top >= p.top && r.bottom <= p.bottom && hit?.closest('.start-sub-item') === el;
  })).toBe(true);
});

test('iCal keeps its calendar and navigation through Settings language changes', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('Lifecycle Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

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
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('Lifecycle Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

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
  const before = await audio.evaluate(el => ({ src: el.currentSrc, time: el.currentTime, volume: el.volume }));
  await page.evaluate(() => { window.__lifecycleAudio = document.querySelector('#mpAudio'); });

  await dock.locator('[data-dock-win-id="settings"]').click();
  const settings = page.locator('#win_settings');
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="pt"]').click();
  const afterPortuguese = await audio.evaluate(el => ({ same: el === window.__lifecycleAudio, src: el.currentSrc, time: el.currentTime, paused: el.paused, volume: el.volume }));
  expect(afterPortuguese.same).toBe(true);
  expect(afterPortuguese.src).toBe(before.src);
  expect(afterPortuguese.time).toBeGreaterThanOrEqual(before.time);
  expect(afterPortuguese.paused).toBe(false);
  expect(afterPortuguese.volume).toBe(before.volume);
  await expect(player.locator('[data-mp-action="prev"]')).toHaveAttribute('title', 'Anterior');
  await dock.locator('[data-dock-win-id="mediaplayer"]').click();
  await player.locator('[data-mp-action="toggle"]').click();
  await expect.poll(() => audio.evaluate(el => el.paused)).toBe(true);
  const pausedTime = await audio.evaluate(el => el.currentTime);

  await dock.locator('[data-dock-win-id="settings"]').click();
  await settings.locator('[data-settings-open="language"]').click();
  await settings.locator('[data-set-lang="en"]').click();
  const afterEnglish = await audio.evaluate(el => ({ same: el === window.__lifecycleAudio, src: el.currentSrc, time: el.currentTime, paused: el.paused, volume: el.volume }));
  expect(afterEnglish.same).toBe(true);
  expect(afterEnglish.src).toBe(before.src);
  expect(Math.abs(afterEnglish.time - pausedTime)).toBeLessThan(0.1);
  expect(afterEnglish.paused).toBe(true);
  expect(afterEnglish.volume).toBe(before.volume);
  await expect(player.locator('[data-mp-action="prev"]')).toHaveAttribute('title', 'Prev');
  await dock.locator('[data-dock-win-id="mediaplayer"]').click();
  await player.locator('[data-mp-action="toggle"]').click();
  await expect.poll(() => audio.evaluate(el => el.paused)).toBe(false);
});

test('a local login opens Game Center Home from the desktop', async ({ page, context, baseURL }) => {
  const playerName = 'BLISS Smoke Test';

  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByLabel('Name:', { exact: true }).fill(playerName);
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const desktop = page.locator('#desktop');
  await expect(desktop).toBeVisible();
  await expect(login).toBeHidden();
  await desktop.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();

  const gameCenter = desktop.locator('#win_games');
  const home = gameCenter.getByRole('region', { name: 'Home', exact: true });
  await expect(gameCenter.getByRole('tab', { name: 'Home', selected: true })).toBeVisible();
  await expect(home.getByRole('heading', { name: playerName, exact: true })).toBeVisible();
  await expect(home.getByText('No games played yet', { exact: true })).toBeVisible();
});

test('All Games shows the baseline catalog and opens Minesweeper in its own window', async ({ page, context, baseURL }) => {
  const expectedGameIds = [
    'alien-hominid', 'antbuster', 'bowman-2', 'doom', 'dope-skate', 'happy-wheels-demo',
    'line-rider-beta-2', 'minesweeper', 'nz-portable', 'sewer-skater', 'snake', 'vice-city',
  ];

  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Smoke Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await page.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();

  const gameCenter = page.locator('#win_games');
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  await expect(catalog.getByRole('button')).toHaveCount(expectedGameIds.length);
  for (const id of expectedGameIds) {
    await expect(catalog.locator(`button[data-game-id="${id}"]`)).toBeVisible();
  }

  await catalog.getByRole('button', { name: 'Minesweeper', exact: true }).click();
  await expect(page.locator('#win_minesweeper.game-window-independent')).toBeVisible();
});

test('Games opens after switching the desktop between BlissOS, Bliss98 and Aqua', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'BlissOS', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Smoke Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const desktop = page.locator('#desktop');
  const body = page.locator('body');
  const gameCenter = desktop.locator('#win_games');
  const dockGames = desktop.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true });
  const closeGameCenter = gameCenter.locator('[data-action="close"]');

  await expect(desktop).toBeVisible();
  await expect(body).toHaveAttribute('data-theme', 'blissos');
  await expect(body).toHaveAttribute('data-blissos-style', 'classic');
  await dockGames.click();
  await expect(gameCenter).toBeVisible();
  await closeGameCenter.click();
  await expect(gameCenter).toHaveCount(0);

  await desktop.getByRole('button', { name: 'BlissOS', exact: true }).click();
  const appleMenu = page.locator('#blissosAppleMenu');
  await appleMenu.locator('.has-submenu').hover();
  await appleMenu.locator('[data-blissos-settings-tab="system"]').click();

  const osSettings = desktop.locator('#settingsOsTheme');
  await osSettings.getByRole('button', { name: 'Bliss 98', exact: true }).click();
  await expect(body).toHaveAttribute('data-theme', 'bliss98');
  await expect(desktop).toBeVisible();
  await desktop.locator('#startBtn').click();
  await page.locator('#startMenu').getByText('Games', { exact: true }).click();
  await expect(gameCenter).toBeVisible();
  await closeGameCenter.click();
  await expect(gameCenter).toHaveCount(0);

  await osSettings.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await expect(body).toHaveAttribute('data-theme', 'blissos');
  await expect(body).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(desktop).toBeVisible();
  await dockGames.click();
  await expect(gameCenter).toBeVisible();
});

test('Aqua restores the same Minesweeper window from the Dock', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Functional Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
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
  const login = page.locator('#login');
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Functional Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await page.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();

  const gameCenter = page.locator('#win_games');
  const home = gameCenter.getByRole('region', { name: 'Home', exact: true });
  const allGames = gameCenter.getByRole('tab', { name: 'All Games', exact: true });
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  const entries = catalog.getByRole('button');
  await expect(home).toBeVisible();
  await allGames.click();
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expect(entries).toHaveCount(12);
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
  const login = page.locator('#login');
  await login.getByRole('button', { name: theme, exact:true }).click();
  await login.getByLabel('Name:', { exact:true }).fill('Desktop Layout Test');
  await login.getByRole('button', { name:'Enter', exact:true }).click();
  await expect(page.locator('#desktop')).toBeVisible();
}

async function organizeDesktopForLayout(page){
  const area = page.locator('#desktopArea');
  const box = await area.boundingBox();
  await area.click({ button:'right', position:{ x:Math.floor(box.width / 2), y:Math.floor(box.height / 2) } });
  await page.locator('#ctxMenu [data-ctx-action="arrange"]').click();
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
  { theme:'BlissOS', rightAligned:true },
  { theme:'Bliss Aqua', rightAligned:true }
]){
  test(`Desktop icons stay in ordered columns across viewport changes in ${theme}`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width:1440, height:900 });
    await enterDesktopForLayout(page, context, baseURL, theme);
    await organizeDesktopForLayout(page);
    const wide = await expectDesktopLayoutFits(page, rightAligned);
    const order = wide.icons.slice().sort((a,b) => a.id.localeCompare(b.id)).map(icon => icon.id);
    if(theme === 'Bliss Aqua'){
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
  await enterDesktopForLayout(page, context, baseURL, 'Bliss Aqua');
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
  await osSettings.getByRole('button', { name:'Bliss 98', exact:true }).click();
  await expectDesktopLayoutFits(page, false, false);
  await osSettings.getByRole('button', { name:'Bliss Aqua', exact:true }).click();
  const returned = await expectDesktopLayoutFits(page, true, false);
  expect(returned.icons.find(item => item.id === id)).toEqual(moved);
  expect(await page.evaluate(() => localStorage.getItem('bliss98_icon_positions_blissaqua'))).toBe(saved);
});

test('Desktop free drag recovers its saved position after resize', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width:1440, height:900 });
  await enterDesktopForLayout(page, context, baseURL, 'Bliss Aqua');
  await organizeDesktopForLayout(page);
  await page.locator('#desktopArea').click({ button:'right', position:{ x:20, y:20 } });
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
  { theme:'BlissOS', stepX:104, stepY:100 },
  { theme:'Bliss Aqua', stepX:102, stepY:94 }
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
    if(theme === 'Bliss Aqua') expect(new Set(layout.icons.map(item => item.y)).size).toBe(7);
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
    if(theme === 'Bliss Aqua') expect(styles.artOutline).toBe('solid');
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

async function openGameCenterFromDock(page) {
  await page.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();
  const gameCenter = page.locator('#win_games');
  await expect(gameCenter).toBeVisible();
  return gameCenter;
}

test('Aqua closes Minesweeper and reopens one active window', async ({ page, context, baseURL }) => {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Window Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const gameCenter = await openGameCenterFromDock(page);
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
  const login = page.locator('#login');
  const username = login.getByLabel('Name:', { exact: true });
  const enter = login.getByRole('button', { name: 'Enter', exact: true });
  await login.getByRole('button', { name: 'BlissOS', exact: true }).click();
  await username.fill(playerName);
  await enter.click();

  const gameCenter = await openGameCenterFromDock(page);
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
  await expect(username).toHaveValue(playerName);
  await enter.click();
  await openGameCenterFromDock(page);
  await expect(gameCenter.getByRole('heading', { name: playerName, exact: true })).toBeVisible();
  await recentTab.click();
  await expect(recent.getByRole('button')).toHaveCount(1);
  await expect(recentMinesweeper).toBeVisible();
});

test('Aqua Minesweeper geometry stays invariant across color and focus states', async ({ page, context, baseURL }) => {
  const tolerance = 0.1; // CSS px. Allow subpixel rounding while detecting layout changes.
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Geometry Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const gameCenter = await openGameCenterFromDock(page);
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
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Geometry Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const gameCenter = await openGameCenterFromDock(page);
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

for (const { theme, loginName } of [{ theme: 'Aqua', loginName: 'Bliss Aqua' }, { theme: '98', loginName: 'Bliss98' }]) {
  test(`Bliss ${theme} game cleanup fits both games and keeps Game Center felt`, async ({ page, context, baseURL }) => {
    test.setTimeout(90_000);
    await blockExternalTraffic(context, baseURL);
    await page.setViewportSize({ width: 800, height: 650 });
    for (const dark of [false, true]) {
      await page.goto('/');
      const login = page.locator('#login');
      await login.getByRole('button', { name: loginName, exact: true }).click();
      const toggle = login.locator('#loginDarkMode');
      if ((await toggle.getAttribute('aria-pressed')) !== String(dark)) await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', String(dark));
      await login.getByLabel('Name:', { exact: true }).fill('BLISS Cleanup Test');
      await login.getByRole('button', { name: 'Enter', exact: true }).click();
      const body = page.locator('body');
      await expect(body).toHaveAttribute('data-theme', theme === 'Aqua' ? 'blissos' : 'bliss98');
      if (theme === 'Aqua') {
        await openGameCenterFromDock(page);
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

test('Aqua Settings Gear reflects the controls of all 12 registered games', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Settings Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const gameCenter = await openGameCenterFromDock(page);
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
    snake: [],
    minesweeper: ['difficulty', 'separator', 'new'],
  };
  await expect(catalog.getByRole('button')).toHaveCount(Object.keys(menus).length);

  for (const [id, expected] of Object.entries(menus)) {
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

test('Platinum game chrome follows v1.5 in Light/Dark and Active/Inactive', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  await blockExternalTraffic(context, baseURL);
  const layouts = [];
  for (const mode of ['classic', 'dark']) {
    const dark = mode === 'dark';
    await page.goto('/');
    const login = page.locator('#login');
    await login.getByRole('button', { name: 'BlissOS', exact: true }).click();
    const darkToggle = login.locator('#loginDarkMode');
    if ((await darkToggle.getAttribute('aria-pressed')) !== String(dark)) await darkToggle.click();
    await login.getByLabel('Name:', { exact: true }).fill('BLISS Platinum Test');
    await login.getByRole('button', { name: 'Enter', exact: true }).click();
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

    const gameCenter = await openGameCenterFromDock(page);
    await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
    const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
    await catalog.locator('button[data-game-id="minesweeper"]').click();
    const mine = page.locator('#win_minesweeper');
    await expect(mine).toBeVisible();
    await expect(mine).not.toHaveClass(/\banim-open\b/);
    await expect(mine.locator('.statusbar')).toBeHidden();
    await expect(gameCenter.locator('.games-header')).toBeVisible();

    for (const active of [true, false]) {
      if (!active) await openGameCenterFromDock(page);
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
        return {
          frame: [rect(bar).top - rect(frame).top, rect(content).left - rect(frame).left,
            rect(frame).right - rect(content).right, rect(frame).bottom - rect(content).bottom],
          barHeight: rect(bar).height,
          buttons: [close, min, max].map(node => rect(node).width),
          closeInset: rect(close).left - rect(bar).left,
          rightInset: rect(bar).right - rect(max).right,
          rightAlignment: rect(content).right - rect(max).right,
          controlGap: rect(max).left - rect(min).right,
          stripeGap: parseFloat(stripes.left) - (rect(close).right - rect(bar).left),
          stripeEnd: parseFloat(stripes.right),
          titleOffset: (rect(bar).left + rect(bar).right - rect(title).left - rect(title).right) / 2,
          titleBorders: [titleStyle.borderLeftWidth, titleStyle.borderRightWidth],
          colors: [getComputedStyle(frame).backgroundColor, getComputedStyle(bar).backgroundColor,
            titleStyle.backgroundColor],
          stripeGradient: stripes.backgroundImage,
          stripeOpacity: stripes.opacity,
          contentOutline: getComputedStyle(content).outlineWidth,
          topShadow: getComputedStyle(bar).boxShadow,
        };
      });
      const { colors, stripeGradient, titleOffset, ...geometry } = chrome;
      expect(geometry).toEqual({
        frame: [1, 3.5, 3.5, 3.5], barHeight: 22, buttons: [16, 16, 16],
        closeInset: 3.5, rightInset: 2.5, rightAlignment: 0, controlGap: 5,
        stripeGap: 4, stripeEnd: 48, titleBorders: ['0px', '0px'],
        stripeOpacity: '0.7', contentOutline: '1px', topShadow: 'none',
      });
      expect(Math.abs(titleOffset)).toBeLessThanOrEqual(0.1);
      const titleColor = dark
        ? (active ? 'rgb(83, 86, 91)' : 'rgb(72, 75, 80)')
        : (active ? 'rgb(195, 196, 197)' : 'rgb(213, 214, 215)');
      expect(colors).toEqual([dark ? 'rgb(63, 65, 69)' : 'rgb(200, 200, 200)', titleColor, titleColor]);
      expect(stripeGradient).toContain('1.5px');
      expect(stripeGradient).toContain('3px');
      layouts.push(geometry);
    }

    await page.locator('#blissosDock button[data-dock-win-id="minesweeper"]').click();
    for (const [action, asset, size] of [
      ['close', 'close', [282, 284]], ['min', 'minimize', [281, 281]], ['max', 'maximize', [279, 276]],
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

test('Bliss98 D.2 game chrome applies the approved frame without moving gameplay', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  await blockExternalTraffic(context, baseURL);
  for (const dark of [false, true]) {
    await page.goto('/');
    const login = page.locator('#login');
    await login.getByRole('button', { name: 'Bliss98', exact: true }).click();
    const toggle = login.locator('#loginDarkMode');
    if ((await toggle.getAttribute('aria-pressed')) !== String(dark)) await toggle.click();
    await login.getByLabel('Name:', { exact: true }).fill('BLISS D.2 Test');
    await login.getByRole('button', { name: 'Enter', exact: true }).click();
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
    const order = await controls.locator('.wctl').evaluateAll(nodes => nodes.map(node => node.dataset.action));
    expect(order).toEqual(['min','max','close']);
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
    await controls.locator('[data-action="min"]').click();
    await expect(mine).toBeHidden();
    await tasks.getByText('Minesweeper',{exact:true}).click();
    await expect(mine).toBeVisible();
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

test('Platinum chrome stays scoped during live switches to Aqua and Bliss98', async ({ page, context, baseURL }) => {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'BlissOS', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Platinum Scope Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const gameCenter = await openGameCenterFromDock(page);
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
  await expect(page.locator('#win_settings .title-controls [data-action="close"]')).not.toHaveCSS('background-image', /game-window-close\.png/);
  await osSettings.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await expect(mine).toHaveClass(/\baqua-game-window-v2\b/);
  await expect(titlebar).toHaveCSS('height', '28.5px');
  await expect(close).not.toHaveCSS('background-image', /game-window-close\.png/);
  await expect(mine.locator('.frame > .content')).toHaveCSS('background-image', 'none');
  await expect(mine.locator('[data-aqua-game-settings]')).toBeVisible();
  await expect(mine.locator('.platinum-native-toolbar')).toHaveCount(0);
  await expect(mine.locator('.mine-header .mine-controls [data-mine-setting="difficulty"]')).toHaveCount(1);
  expect(await mine.evaluate((element, original) => element === original, originalWindow)).toBe(true);

  await osSettings.getByRole('button', { name: 'Bliss 98', exact: true }).click();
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
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Compact Dock Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const gameCenter = await openGameCenterFromDock(page);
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
  const login = mobilePage.locator('#login');
  await login.getByRole('button', { name: 'Bliss98', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Mobile Minesweeper Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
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

for (const theme of ['Bliss98', 'BlissOS', 'Bliss Aqua']) {
  test(`${theme} restores the same Seeker window inside a smaller viewport`, async ({ page, context, baseURL }) => {
    await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', socket => socket.close());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const login = page.locator('#login');
    await login.getByRole('button', { name: theme, exact: true }).click();
    await login.getByLabel('Name:', { exact: true }).fill('Window Restore Test');
    await login.getByRole('button', { name: 'Enter', exact: true }).click();

    const dockItem = page.locator('#blissosDock button[data-ref-id="seeker"]');
    if (theme === 'Bliss98') await page.locator('#iconGrid .icon[data-app-id="seeker"]').dblclick();
    else await dockItem.click();
    const win = page.locator('#windows > #win_seeker');
    await expect(win).toBeVisible();
    const original = await win.elementHandle();
    expect((await win.boundingBox()).width).toBeGreaterThan(800);
    await win.locator('[data-action="min"]').first().click();
    await expect(win).toBeHidden();

    await page.setViewportSize({ width: 800, height: 600 });
    if (theme === 'Bliss98') await page.locator('#task_seeker').click();
    else await dockItem.click();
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
